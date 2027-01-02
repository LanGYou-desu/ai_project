using System.ComponentModel;
using System.Diagnostics;

namespace GameBreak;

// Launches or activates a user-selected desktop application (.exe) during game downtime.
internal sealed class AppWindow : IBreakTarget
{
    private readonly string appPath;
    private readonly string appArgs;
    private readonly bool closeOnReturn;
    private readonly bool allowMinimize;
    private readonly CancellationTokenSource stop = new();
    private readonly TaskCompletionSource launchDone = new(TaskCreationOptions.RunContinuationsAsynchronously);

    private nint handle;
    private int targetPid;
    private bool started;
    private volatile bool dismissed;
    private int disposed;

    public AppWindow(string appPath, string appArgs = "", bool closeOnReturn = false, bool allowMinimize = true)
    {
        this.appPath = Preferences.NormalizeAppPath(appPath) ?? throw new ArgumentException("无效的应用路径");
        this.appArgs = Preferences.NormalizeAppArgs(appArgs);
        this.closeOnReturn = closeOnReturn;
        this.allowMinimize = allowMinimize;
    }

    public bool Owned => handle != 0 && Windows.IsWindow(handle) &&
        Windows.GetWindowThreadProcessId(handle, out int pid) != 0 && pid == targetPid;

    public nint Handle => Owned ? handle : 0;

    public async Task Open(nint game, int port = Integration.Port, Func<string, ProcessStartInfo>? launch = null)
    {
        if (started || dismissed) return;
        started = true;
        try
        {
            if (!File.Exists(appPath))
                throw new FileNotFoundException("未找到指定的应用软件，请重新选择路径：\n" + appPath);

            // Reuse an existing visible window of the same application to avoid duplicate launches.
            var existing = Windows.AppWindows(appPath);
            if (existing.Count > 0)
            {
                Attach(existing[0]);
                if (dismissed) return;
                if (!await Windows.Focus(handle, game, stop.Token, allowMinimize) && game != 0 && Owned)
                    throw new IOException("已切换到应用，但 Windows 未切换前台窗口。建议使用无边框窗口模式。");
                return;
            }

            var before = new HashSet<nint>(existing);
            Process? process = null;
            try
            {
                var info = launch != null
                    ? launch(appPath)
                    : new ProcessStartInfo(appPath)
                    {
                        Arguments = appArgs,
                        WorkingDirectory = Path.GetDirectoryName(appPath) ?? "",
                        UseShellExecute = false
                    };
                process = Process.Start(info);
            }
            catch (Win32Exception ex) when (ex.NativeErrorCode == 740)
            {
                throw new IOException("目标应用需要管理员权限，无法由当前普通权限的 GameBreak 启动。");
            }

            int? launchedPid = null;
            try { launchedPid = process?.Id; } catch { }

            using (process)
            {
                var time = Stopwatch.StartNew();
                TimeSpan? dismissedAt = null;
                while (time.Elapsed < TimeSpan.FromSeconds(10))
                {
                    if (dismissed)
                    {
                        dismissedAt ??= time.Elapsed;
                        if (time.Elapsed - dismissedAt.Value >= TimeSpan.FromMilliseconds(2000))
                            break;
                    }

                    var candidates = Windows.AppWindows(appPath, launchedPid);
                    var found = candidates.FirstOrDefault(w => !before.Contains(w));
                    if (found == 0 && candidates.Count > 0)
                        found = candidates[0];

                    if (found != 0)
                    {
                        Attach(found);
                        if (dismissed) return;
                        if (!await Windows.Focus(handle, game, stop.Token, allowMinimize) && game != 0 && Owned)
                            throw new IOException("应用已打开，但 Windows 未切换前台窗口。建议使用无边框窗口模式。");
                        return;
                    }
                    await Task.Delay(60);
                }
            }

            if (!dismissed)
                throw new TimeoutException("已启动应用，但未检测到可见窗口。请检查应用是否隐藏在托盘中。");
        }
        catch (OperationCanceledException) when (dismissed) { }
        finally
        {
            launchDone.TrySetResult();
        }
    }

    private void Attach(nint window)
    {
        handle = window;
        Windows.GetWindowThreadProcessId(window, out targetPid);
    }

    public void CancelOpen()
    {
        dismissed = true;
        try { stop.Cancel(); } catch (ObjectDisposedException) { }
    }

    public async Task<bool> Close()
    {
        CancelOpen();
        if (started) await launchDone.Task;
        try
        {
            if (!Owned)
            {
                handle = 0;
                DisposeCts();
                return true;
            }

            if (!closeOnReturn)
            {
                Windows.Minimize(handle);
                handle = 0;
                DisposeCts();
                return true;
            }

            const uint WmClose = 0x0010;
            Windows.PostMessage(handle, WmClose, 0, 0);
            var deadline = Stopwatch.StartNew();
            while (deadline.Elapsed < TimeSpan.FromSeconds(2.5))
            {
                if (!Owned || !Windows.IsWindowVisible(handle))
                {
                    handle = 0;
                    DisposeCts();
                    return true;
                }
                await Task.Delay(120);
            }

            // If the window stayed visible (e.g. unsaved changes prompt), leave handle tracked for manual retry.
            return !Owned || !Windows.IsWindowVisible(handle);
        }
        finally
        {
            if (!Owned) DisposeCts();
        }
    }

    private void DisposeCts()
    {
        if (Interlocked.Exchange(ref disposed, 1) == 0)
            stop.Dispose();
    }
}
