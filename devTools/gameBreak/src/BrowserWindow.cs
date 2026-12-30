using Microsoft.AspNetCore.Http;
using System.Collections.Concurrent;
using System.Diagnostics;
using System.Windows.Automation;

namespace GameBreak;

// Bind only a newly created Edge window. A temporary title on localhost
// distinguishes it from unrelated windows opened at the same time.
internal sealed class BrowserWindow
{
    private readonly string url;
    private int[]? initialTab;
    private readonly bool allowMinimize;
    public BrowserWindow(string address = Preferences.Bili, bool allowMinimize = true)
    {
        this.allowMinimize = allowMinimize;
        url = Preferences.Normalize(address) ?? throw new ArgumentException("无效网址");
    }
    private static readonly ConcurrentDictionary<string, BrowserWindow> openings = new();
    private readonly string marker = "GameBreak-" + Guid.NewGuid().ToString("N");
    private readonly TaskCompletionSource<bool> ready = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly CancellationTokenSource stop = new();
    private nint handle;
    private volatile bool dismissed;
    private readonly TaskCompletionSource launchDone = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private bool started;

    public bool Owned => Windows.BelongsTo(handle, "msedge") && Windows.GetProp(handle, marker) == 1;
    public nint Handle => Owned ? handle : 0;

    public static async Task Landing(HttpContext ctx)
    {
        var parts = ctx.Request.Path.Value!.Split('/');
        if (parts.Length is not (3 or 4) || parts.Length == 4 && parts[3] != "ready" ||
            !openings.TryGetValue(parts[2], out var window))
        {
            ctx.Response.StatusCode = 404;
            return;
        }
        ctx.Response.Headers.CacheControl = "no-store";
        ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
        if (parts.Length == 4)
        {
            bool ok = await window.ready.Task.WaitAsync(ctx.RequestAborted);
            // A restored tab or a second fetch must not open a second homepage.
            bool first = openings.TryRemove(parts[2], out _);
            await ctx.Response.WriteAsync(ok && first && !window.dismissed ? "go" : "stop");
            return;
        }
        ctx.Response.ContentType = "text/html; charset=utf-8";
        await ctx.Response.WriteAsync($$"""
            <!doctype html><meta charset="utf-8"><title>{{window.marker}}</title>
            <style>body{background:#171b25;color:white;font:18px system-ui;text-align:center;padding-top:30vh}</style>
            <body>正在打开网页…
            <script>
            fetch(location.pathname+'/ready').then(r=>r.text()).catch(()=>'stop').then(v=>{
              if(v==='go') location.replace({{System.Text.Json.JsonSerializer.Serialize(window.url)}});
              else document.body.textContent='本次切换已取消，可以关闭此页。';
            });
            </script>
            """);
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
            while (time.Elapsed < TimeSpan.FromSeconds(12))
            {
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
                        initialTab = await Task.Run(() => Tabs(found).FirstOrDefault(
                            t => t.Current.Name.Contains(marker))?.GetRuntimeId()).WaitAsync(TimeSpan.FromMilliseconds(900), stop.Token);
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
            // The title can be visible before the page's fetch reaches Kestrel.
            _ = Expire();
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
        stop.Cancel();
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
                    return true;
                }
                if (Owned) await Task.Delay(180, token);
            }
        }
        catch (OperationCanceledException) when (timeout.IsCancellationRequested) { }
        // Retain ownership on failure so the user can retry from the tray.
        return !Owned;
    }

    private bool IsOurPage(string title)
    {
        if (title.Contains(marker)) return true;
        var host = new Uri(url).Host;
        if (host == "bilibili.com" || host.EndsWith(".bilibili.com")) return Windows.IsBili(title);
        if (host == "douyin.com" || host.EndsWith(".douyin.com"))
            return title.Contains("抖音") || title.Contains("douyin", StringComparison.OrdinalIgnoreCase);
        return title.Contains(host, StringComparison.OrdinalIgnoreCase);
    }

    private bool IsInitial(AutomationElement tab) =>
        initialTab != null && tab.GetRuntimeId().SequenceEqual(initialTab);

    private bool Matches(AutomationElement tab) => IsOurPage(tab.Current.Name) || IsInitial(tab);

    internal static List<AutomationElement> Tabs(nint handle)
    {
        var root = AutomationElement.FromHandle(handle);
        int pid = root.Current.ProcessId;
        // Edge also exposes in-page ARIA tabs under the browser process ID.
        var tabType = new AndCondition(
            new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.TabItem),
            new PropertyCondition(AutomationElement.ClassNameProperty, "EdgeTab"),
            new PropertyCondition(AutomationElement.ProcessIdProperty, pid));
        return root.FindAll(TreeScope.Descendants, tabType).Cast<AutomationElement>().ToList();
    }

    // Never infer ownership of all tabs from the active tab's window title.
    private bool CloseTabs(CancellationToken token)
    {
        try
        {
            if (!Owned) return true;
            var tabs = Tabs(handle);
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
                const uint WM_CLOSE = 0x0010;
                Windows.PostMessage(handle, WM_CLOSE, 0, 0);
                return false;
            }
            if (ours.Count == tabs.Count) ours.RemoveAt(0);
            foreach (var tab in ours)
            {
                if (!Owned) return true;
                var buttons = tab.FindAll(TreeScope.Descendants,
                    new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Button));
                foreach (AutomationElement button in buttons)
                {
                    var text = button.Current.Name;
                    if ((text.Contains("关闭标签") || text.Contains("关闭选项卡") || text == "关闭" ||
                        text.StartsWith("Close tab", StringComparison.OrdinalIgnoreCase) || text == "Close") &&
                        button.TryGetCurrentPattern(InvokePattern.Pattern, out var action))
                    {
                        if (!Owned || !Matches(tab)) return false;
                        token.ThrowIfCancellationRequested();
                        ((InvokePattern)action).Invoke();
                        break;
                    }
                }
            }
            return false;
        }
        catch (Exception e) when (e is ElementNotAvailableException or InvalidOperationException or
            System.Runtime.InteropServices.COMException or ArgumentException)
        {
            return !Owned;
        }
    }
}
