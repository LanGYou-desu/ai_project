using System.Collections.Concurrent;
using System.Diagnostics;
using System.Text.Json;

namespace GameBreak;

internal interface IBreakTarget
{
    bool Owned { get; }
    nint Handle { get; }
    Task Open(nint game, int port = Integration.Port, Func<string, ProcessStartInfo>? launch = null);
    void CancelOpen();
    Task<bool> Close();
}

// Bind only a newly created Edge window. A temporary title on localhost
// distinguishes it from unrelated windows opened at the same time.
internal sealed class BrowserWindow : IBreakTarget
{
    private readonly string url;
    private readonly string host;
    private readonly string? bareHost;
    private int[]? initialTab;
    private readonly bool allowMinimize;

    public BrowserWindow(string address = Preferences.Bili, bool allowMinimize = true)
    {
        this.allowMinimize = allowMinimize;
        url = Preferences.Normalize(address) ?? throw new ArgumentException("无效网址");
        host = new Uri(url).Host;
        bareHost = host.StartsWith("www.", StringComparison.OrdinalIgnoreCase) && host.Length > 4
            ? host[4..]
            : null;
    }

    private static readonly ConcurrentDictionary<string, BrowserWindow> openings = new();
    private readonly string marker = "GameBreak-" + Guid.NewGuid().ToString("N");
    private readonly TaskCompletionSource<bool> ready = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly CancellationTokenSource stop = new();
    private nint handle;
    private volatile bool dismissed;
    private readonly TaskCompletionSource launchDone = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private bool started;
    private int disposed;

    public bool Owned => Windows.BelongsTo(handle, "msedge") && Windows.GetProp(handle, marker) == 1;
    public nint Handle => Owned ? handle : 0;

    public static async Task<LocalResponse> Landing(string path, CancellationToken ct)
    {
        var parts = path.Split('/');
        if (parts.Length is not (3 or 4) || parts.Length == 4 && parts[3] != "ready" ||
            !openings.TryGetValue(parts[2], out var window))
        {
            return new LocalResponse(404);
        }
        if (parts.Length == 4)
        {
            using var waitCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            waitCts.CancelAfter(TimeSpan.FromSeconds(15));
            bool ok = await window.ready.Task.WaitAsync(waitCts.Token);
            // A restored tab or a second fetch must not open a second homepage.
            bool first = openings.TryRemove(parts[2], out _);
            return new LocalResponse(200, "text/plain; charset=utf-8",
                ok && first && !window.dismissed ? "go" : "stop", NoStore: true);
        }
        var html = $$"""
            <!doctype html><meta charset="utf-8"><title>{{window.marker}}</title>
            <style>body{background:#171b25;color:white;font:18px system-ui;text-align:center;padding-top:30vh}</style>
            <body>正在打开网页…
            <script>
            fetch(location.pathname+'/ready').then(r=>r.text()).catch(()=>'stop').then(v=>{
              if(v==='go') location.replace({{JsonSerializer.Serialize(window.url)}});
              else document.body.textContent='本次切换已取消，可以关闭此页。';
            });
            </script>
            """;
        return new LocalResponse(200, "text/html; charset=utf-8", html, NoStore: true);
    }

    public async Task Open(nint game, int port = Integration.Port, Func<string, ProcessStartInfo>? launch = null)
    {
        if (started || dismissed) return;
        started = true;
        openings[marker] = this;
        try
        {
            var old = Windows.EdgeWindows();
            var address = $"http://127.0.0.1:{port}/open/{marker}";
            using var process = Process.Start((launch ?? Edge.LaunchInfo)(address));
            var time = Stopwatch.StartNew();
            TimeSpan? dismissedAt = null;
            while (time.Elapsed < TimeSpan.FromSeconds(12))
            {
                if (dismissed)
                {
                    dismissedAt ??= time.Elapsed;
                    // Give Edge a short grace window to appear so a late window is still caught and closed,
                    // without stalling Close()/Quit() for the full 12 seconds.
                    if (time.Elapsed - dismissedAt.Value >= TimeSpan.FromMilliseconds(2500))
                        break;
                }

                var found = Windows.EdgeWindows().FirstOrDefault(w => !old.Contains(w) &&
                    Windows.Title(w).Contains(marker, StringComparison.Ordinal));
                if (found != 0)
                {
                    if (!Windows.SetProp(found, marker, 1)) throw new IOException("无法标记 Edge 窗口，请使用相同权限启动程序和 Edge。");
                    handle = found;
                    if (dismissed) return;
                    // The local marker identifies the exact tab even if the site changes its title.
                    try
                    {
                        initialTab = await Task.Run(() => FindInitialTabRuntimeId(found, marker))
                            .WaitAsync(TimeSpan.FromMilliseconds(900), stop.Token);
                    }
                    catch (Exception e) when (e is not OperationCanceledException) { }
                    if (dismissed) return;
                    ready.TrySetResult(true);
                    if (!await Windows.Focus(found, game, stop.Token, allowMinimize) && game != 0 && Owned)
                        throw new IOException("网页已打开，但 Windows 未切换前台窗口。建议使用无边框窗口模式。");
                    return;
                }
                await Task.Delay(60);
            }
            if (!dismissed) throw new TimeoutException("未找到插件新开的 Edge 窗口。请检查 Edge 是否允许打开新窗口。");
        }
        catch (OperationCanceledException) when (dismissed) { }
        finally
        {
            ready.TrySetResult(false);
            launchDone.TrySetResult();
            // The title can be visible before the page's fetch reaches the local server.
            _ = Expire();
        }
    }

    private static int[]? FindInitialTabRuntimeId(nint found, string marker)
    {
        var tabs = UiAutomation.FindEdgeTabs(found);
        try
        {
            foreach (var tab in tabs)
            {
                if (tab.Name.Contains(marker, StringComparison.Ordinal))
                {
                    var id = tab.GetRuntimeId();
                    return id.Length > 0 ? id : null;
                }
            }
            return null;
        }
        finally
        {
            foreach (var tab in tabs) tab.Dispose();
        }
    }

    private async Task Expire()
    {
        await Task.Delay(15000);
        openings.TryRemove(marker, out _);
    }

    public void CancelOpen()
    {
        dismissed = true;
        try { stop.Cancel(); } catch (ObjectDisposedException) { }
        ready.TrySetResult(false);
    }

    public async Task<bool> Close()
    {
        CancelOpen();
        // Edge can create the window after the next round has already begun.
        if (started) await launchDone.Task;
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(3));
        try
        {
            for (var attempt = 0; attempt < 9 && Owned; attempt++)
            {
                var token = timeout.Token;
                bool clear = await Task.Run(() => CloseTabs(token), token).WaitAsync(token);
                if (clear)
                {
                    if (Owned) Windows.RemoveProp(handle, marker);
                    DisposeCts();
                    return true;
                }
                if (Owned) await Task.Delay(180, token);
            }
        }
        catch (OperationCanceledException) when (timeout.IsCancellationRequested) { }
        // Retain ownership on failure so the user can retry from the tray.
        if (!Owned)
        {
            DisposeCts();
            return true;
        }
        return false;
    }

    private void DisposeCts()
    {
        if (Interlocked.Exchange(ref disposed, 1) == 0)
            stop.Dispose();
    }

    internal bool IsOurPage(string title)
    {
        if (title.Contains(marker, StringComparison.Ordinal)) return true;
        if (HostMatches("bilibili.com")) return Windows.IsBili(title);
        if (HostMatches("douyin.com"))
            return title.Contains("抖音") || title.Contains("douyin", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("youtube.com") || HostMatches("youtu.be"))
            return title.Contains("YouTube", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("twitch.tv"))
            return title.Contains("Twitch", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("huya.com"))
            return title.Contains("虎牙") || title.Contains("huya", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("douyu.com"))
            return title.Contains("斗鱼") || title.Contains("douyu", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("kuaishou.com"))
            return title.Contains("快手") || title.Contains("kuaishou", StringComparison.OrdinalIgnoreCase);
        if (HostMatches("xiaohongshu.com"))
            return title.Contains("小红书") || title.Contains("xiaohongshu", StringComparison.OrdinalIgnoreCase);
        if (title.Contains(host, StringComparison.OrdinalIgnoreCase)) return true;
        return bareHost != null && title.Contains(bareHost, StringComparison.OrdinalIgnoreCase);
    }

    private bool HostMatches(string domain) =>
        host.Equals(domain, StringComparison.OrdinalIgnoreCase) ||
        host.EndsWith("." + domain, StringComparison.OrdinalIgnoreCase);

    private bool IsInitial(UiAutomation.UiElement tab) =>
        initialTab is { Length: > 0 } && tab.GetRuntimeId() is { Length: > 0 } id && id.SequenceEqual(initialTab);

    private bool Matches(UiAutomation.UiElement tab) => IsOurPage(tab.Name) || IsInitial(tab);

    internal static List<UiAutomation.UiElement> Tabs(nint handle) => UiAutomation.FindEdgeTabs(handle);

    // Never infer ownership of all tabs from the active tab's window title.
    private bool CloseTabs(CancellationToken token)
    {
        List<UiAutomation.UiElement>? tabs = null;
        try
        {
            if (!Owned) return true;
            tabs = Tabs(handle);
            if (tabs.Count == 0) return false;
            var ours = tabs.Where(Matches).ToList();
            if (ours.Count == 0)
            {
                // With no tab identity, a custom site's title may not contain its hostname.
                // Never report an unverified close as a success.
                return initialTab != null && !IsOurPage(Windows.Title(handle));
            }
            // Closing Edge's last tab may open a replacement New Tab page.
            // Close the window only when its sole tab and its title both match.
            if (tabs.Count == 1 && Owned && (IsInitial(tabs[0]) || IsOurPage(Windows.Title(handle))))
            {
                token.ThrowIfCancellationRequested();
                const uint WmClose = 0x0010;
                Windows.PostMessage(handle, WmClose, 0, 0);
                return false;
            }
            if (ours.Count == tabs.Count) ours.RemoveAt(0);
            foreach (var tab in ours)
            {
                if (!Owned) return true;
                var buttons = tab.FindButtons();
                try
                {
                    foreach (var button in buttons)
                    {
                        var text = button.Name;
                        if (IsCloseTabButton(text))
                        {
                            if (!Owned || !Matches(tab)) return false;
                            token.ThrowIfCancellationRequested();
                            if (button.TryInvoke()) break;
                        }
                    }
                }
                finally
                {
                    foreach (var button in buttons) button.Dispose();
                }
            }
            return false;
        }
        catch (Exception e) when (e is InvalidOperationException or System.Runtime.InteropServices.COMException or ArgumentException)
        {
            return !Owned;
        }
        finally
        {
            if (tabs != null)
                foreach (var tab in tabs) tab.Dispose();
        }
    }

    private static bool IsCloseTabButton(string text) =>
        text.Contains("关闭标签") || text.Contains("关闭选项卡") || text == "关闭" ||
        text.Contains("關閉索引標籤") || text.Contains("關閉分頁") || text == "關閉" ||
        text.StartsWith("Close tab", StringComparison.OrdinalIgnoreCase) || text == "Close";
}
