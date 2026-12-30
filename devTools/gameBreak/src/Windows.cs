using Microsoft.Win32;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Windows.Automation;

namespace GameBreak;

internal static class Edge
{
    public static ProcessStartInfo LaunchInfo(string address)
    {
        const string app = @"\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe";
        var paths = new[]
        {
            Registry.GetValue("HKEY_CURRENT_USER" + app, "", null) as string,
            Registry.GetValue("HKEY_LOCAL_MACHINE" + app, "", null) as string,
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86),
                @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
                @"Microsoft\Edge\Application\msedge.exe"),
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                @"Microsoft\Edge\Application\msedge.exe")
        };
        var path = paths.FirstOrDefault(File.Exists) ?? throw new FileNotFoundException("未找到 Microsoft Edge。");
        var info = new ProcessStartInfo(path) { UseShellExecute = false };
        var profile = LastProfile();
        if (profile != null) info.ArgumentList.Add("--profile-directory=" + profile);
        info.ArgumentList.Add("--new-window");
        info.ArgumentList.Add(address);
        return info;
    }

    // Let Edge select its normal profile if the preference file is busy or unavailable.
    private static string? LastProfile()
    {
        var root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            @"Microsoft\Edge\User Data");
        try
        {
            using var file = File.Open(Path.Combine(root, "Local State"), FileMode.Open,
                FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var state = JsonDocument.Parse(file);
            if (state.RootElement.TryGetProperty("profile", out var profiles) &&
                profiles.TryGetProperty("last_used", out var last) && last.GetString() is { Length: > 0 } name &&
                name == Path.GetFileName(name) && name is not ("." or ".." or "Guest Profile" or "System Profile") &&
                Directory.Exists(Path.Combine(root, name))) return name;
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or JsonException or InvalidOperationException) { }
        return null;
    }
}

internal static class Windows
{
    private delegate bool Visitor(nint window, nint arg);
    [DllImport("user32.dll")] private static extern bool EnumWindows(Visitor visitor, nint arg);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(nint window);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(nint window, out int pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(nint window, StringBuilder text, int size);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(nint window, StringBuilder text, int size);
    [DllImport("user32.dll")] public static extern nint GetForegroundWindow();
    [DllImport("user32.dll")] private static extern bool IsIconic(nint window);
    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(nint window, int command);
    [DllImport("user32.dll")] private static extern bool SetForegroundWindow(nint window);
    [DllImport("user32.dll")] private static extern bool IsHungAppWindow(nint window);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(nint window, nint after, int x, int y, int width, int height, uint flags);

    public static bool BelongsTo(nint window, string name)
    {
        if (window == 0 || !IsWindowVisible(window) || GetWindowThreadProcessId(window, out int pid) == 0)
            return false;
        try
        {
            using var process = Process.GetProcessById(pid);
            return process.ProcessName.Equals(name, StringComparison.OrdinalIgnoreCase);
        }
        catch (Exception e) when (e is ArgumentException or InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            return false;
        }
    }

    public static nint Game(string processName = "cs2")
    {
        var foreground = GetForegroundWindow();
        if (BelongsTo(foreground, processName)) return foreground;
        foreach (var process in Process.GetProcessesByName(processName))
        {
            using (process)
            {
                try { if (process.MainWindowHandle != 0) return process.MainWindowHandle; }
                catch (InvalidOperationException) { }
            }
        }
        return 0;
    }

    public static HashSet<nint> EdgeWindows()
    {
        var set = new HashSet<nint>();
        var name = new StringBuilder(128);
        EnumWindows((w, _) =>
        {
            if (IsWindowVisible(w) && GetClassName(w, name, name.Capacity) > 0 &&
                name.ToString() == "Chrome_WidgetWin_1" && BelongsTo(w, "msedge")) set.Add(w);
            return true;
        }, 0);
        return set;
    }

    public static string Title(nint window)
    {
        var title = new StringBuilder(1024);
        GetWindowText(window, title, title.Capacity);
        return title.ToString();
    }

    public static bool IsBili(string text) => text.Contains("哔哩哔哩") ||
        text.Contains("bilibili", StringComparison.OrdinalIgnoreCase) || text.Contains("哔哩直播");

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern bool SetProp(nint window, string key, nint value);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern nint GetProp(nint window, string key);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern nint RemoveProp(nint window, string key);
    [DllImport("user32.dll")] public static extern bool PostMessage(nint window, uint message, nint wParam, nint lParam);

    public static async Task<bool> Focus(nint target, nint source, CancellationToken stop, bool allowMinimize = true)
    {
        const int Restore = 9, Minimize = 6;
        if (target == 0 || target == source) return false;
        GetWindowThreadProcessId(source, out int sourcePid);
        GetWindowThreadProcessId(target, out int targetPid);
        for (var attempt = 0; attempt < 10; attempt++)
        {
            stop.ThrowIfCancellationRequested();
            if (!IsWindowVisible(target) || GetWindowThreadProcessId(target, out int pid) == 0 ||
                pid != targetPid) return false;
            if (!IsIconic(target) && GetForegroundWindow() == target) return true;
            if (IsIconic(target)) ShowWindowAsync(target, Restore);
            SetForegroundWindow(target);
            if (attempt == 3 && source != 0 && GetForegroundWindow() == source)
            {
                // Raise the new window without minimizing a game whose HUD is being captured.
                const uint NoMoveOrResizeAsync = 0x0001 | 0x0002 | 0x4000;
                SetWindowPos(target, 0, 0, 0, 0, 0, NoMoveOrResizeAsync);
            }
            if (attempt is 1 or 5 && GetForegroundWindow() != target && !IsHungAppWindow(target))
            {
                using var budget = CancellationTokenSource.CreateLinkedTokenSource(stop);
                budget.CancelAfter(450);
                var activation = budget.Token;
                try
                {
                    await Task.Run(() =>
                    {
                        var element = AutomationElement.FromHandle(target);
                        if (element.Current.ProcessId != targetPid || activation.IsCancellationRequested) return;
                        if (attempt == 5 && BelongsTo(target, "msedge"))
                        {
                            var tab = BrowserWindow.Tabs(target).FirstOrDefault(t =>
                                t.TryGetCurrentPattern(SelectionItemPattern.Pattern, out var selection) &&
                                ((SelectionItemPattern)selection).Current.IsSelected);
                            if (tab != null && !activation.IsCancellationRequested)
                                tab.SetFocus();
                        }
                        if (!activation.IsCancellationRequested) element.SetFocus();
                    }, activation).WaitAsync(activation);
                }
                catch (OperationCanceledException) when (!stop.IsCancellationRequested) { }
                catch (Exception e) when (e is not OperationCanceledException) { }
            }
            await Task.Delay(100, stop);
            // If foreground activation was denied, put the target immediately behind
            // the known source, then minimize only that source, never a third app.
            if (allowMinimize && attempt is 1 or 5 && source != 0 && GetForegroundWindow() == source &&
                !IsIconic(target) && GetWindowThreadProcessId(source, out int currentPid) != 0 &&
                currentPid == sourcePid)
            {
                const uint NoSizeMoveActivateAsync = 0x0001 | 0x0002 | 0x0010 | 0x4000;
                if (SetWindowPos(target, source, 0, 0, 0, 0, NoSizeMoveActivateAsync))
                    ShowWindowAsync(source, Minimize);
            }
        }
        return GetForegroundWindow() == target;
    }
}
