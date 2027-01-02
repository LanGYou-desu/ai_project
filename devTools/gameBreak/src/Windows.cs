using Microsoft.Win32;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;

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
    private const uint ProcessQueryLimitedInformation = 0x1000;
    private const int SwMinimize = 6;
    private const int SwRestore = 9;
    private const int GwlExStyle = -20;
    private const long WsExToolWindow = 0x00000080L;

    private delegate bool Visitor(nint window, nint arg);
    [DllImport("user32.dll")] private static extern bool EnumWindows(Visitor visitor, nint arg);
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(nint window);
    [DllImport("user32.dll")] public static extern bool IsWindow(nint window);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(nint window, out int pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetWindowText(nint window, StringBuilder text, int size);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] private static extern int GetClassName(nint window, StringBuilder text, int size);
    [DllImport("user32.dll")] public static extern nint GetForegroundWindow();
    [DllImport("user32.dll")] public static extern bool IsIconic(nint window);
    [DllImport("user32.dll")] private static extern bool ShowWindowAsync(nint window, int command);
    [DllImport("user32.dll")] public static extern bool SetForegroundWindow(nint window);
    [DllImport("user32.dll")] private static extern bool IsHungAppWindow(nint window);
    [DllImport("user32.dll")] private static extern bool SetWindowPos(nint window, nint after, int x, int y, int width, int height, uint flags);
    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] private static extern nint GetWindowLongPtr(nint window, int index);
    [DllImport("user32.dll")] private static extern nint GetWindow(nint window, uint cmd);
    [DllImport("kernel32.dll", SetLastError = true)] private static extern nint OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool QueryFullProcessImageName(nint process, int flags, StringBuilder path, ref int size);
    [DllImport("kernel32.dll")] private static extern bool CloseHandle(nint handle);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern bool SetProp(nint window, string key, nint value);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern nint GetProp(nint window, string key);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern nint RemoveProp(nint window, string key);
    [DllImport("user32.dll")] public static extern bool PostMessage(nint window, uint message, nint wParam, nint lParam);

    public static void Minimize(nint window)
    {
        if (window != 0 && IsWindow(window) && IsWindowVisible(window) && !IsIconic(window))
            ShowWindowAsync(window, SwMinimize);
    }

    public static string? ProcessImagePath(int pid)
    {
        if (pid <= 0) return null;
        var handle = OpenProcess(ProcessQueryLimitedInformation, false, pid);
        if (handle == 0) return null;
        try
        {
            var sb = new StringBuilder(1024);
            int size = sb.Capacity;
            if (QueryFullProcessImageName(handle, 0, sb, ref size) && size > 0)
                return sb.ToString(0, size);
            return null;
        }
        finally { CloseHandle(handle); }
    }

    public static string? ProcessName(nint window)
    {
        if (window == 0 || !IsWindowVisible(window) || GetWindowThreadProcessId(window, out int pid) == 0)
            return null;
        var path = ProcessImagePath(pid);
        if (path != null) return Path.GetFileNameWithoutExtension(path);
        // Fallback for anti-cheat protected processes that strip OpenProcess handles.
        try
        {
            using var process = Process.GetProcessById(pid);
            return process.ProcessName;
        }
        catch (Exception e) when (e is ArgumentException or InvalidOperationException or System.ComponentModel.Win32Exception)
        {
            return null;
        }
    }

    public static bool BelongsTo(nint window, string name) =>
        ProcessName(window) is { } actual && actual.Equals(name, StringComparison.OrdinalIgnoreCase);

    public static bool IsAppTopLevelWindow(nint window)
    {
        if (window == 0 || !IsWindowVisible(window)) return false;
        const uint GwOwner = 4;
        if (GetWindow(window, GwOwner) != 0) return false;
        if (((long)GetWindowLongPtr(window, GwlExStyle) & WsExToolWindow) != 0) return false;
        return Title(window).Length > 0;
    }

    public static List<nint> AppWindows(string exePath, int? targetPid = null)
    {
        var fullTarget = Path.GetFullPath(exePath);
        var targetDir = Path.GetDirectoryName(fullTarget);
        var targetName = Path.GetFileNameWithoutExtension(fullTarget);
        var exact = new List<nint>();
        var secondary = new List<nint>();

        EnumWindows((w, _) =>
        {
            if (!IsAppTopLevelWindow(w)) return true;
            if (GetWindowThreadProcessId(w, out int pid) == 0) return true;
            if (targetPid.HasValue && pid == targetPid.Value)
            {
                exact.Add(w);
                return true;
            }
            var image = ProcessImagePath(pid);
            if (image != null)
            {
                if (image.Equals(fullTarget, StringComparison.OrdinalIgnoreCase))
                {
                    exact.Add(w);
                    return true;
                }
                if (Path.GetFileNameWithoutExtension(image).Equals(targetName, StringComparison.OrdinalIgnoreCase))
                {
                    secondary.Add(w);
                    return true;
                }
                if (!string.IsNullOrEmpty(targetDir) &&
                    image.StartsWith(targetDir + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
                {
                    secondary.Add(w);
                }
            }
            return true;
        }, 0);

        exact.AddRange(secondary);
        return exact;
    }

    public static nint Game(string processName = "cs2")
    {
        var foreground = GetForegroundWindow();
        if (BelongsTo(foreground, processName)) return foreground;
        nint found = 0;
        foreach (var process in Process.GetProcessesByName(processName))
        {
            using (process)
            {
                if (found != 0) continue;
                try { if (process.MainWindowHandle != 0) found = process.MainWindowHandle; }
                catch (InvalidOperationException) { }
            }
        }
        return found;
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

    public static async Task<bool> Focus(nint target, nint source, CancellationToken stop, bool allowMinimize = true)
    {
        if (target == 0 || target == source) return false;
        GetWindowThreadProcessId(source, out int sourcePid);
        GetWindowThreadProcessId(target, out int targetPid);
        for (var attempt = 0; attempt < 15; attempt++)
        {
            stop.ThrowIfCancellationRequested();
            if (!IsWindowVisible(target) || GetWindowThreadProcessId(target, out int pid) == 0 ||
                pid != targetPid) return false;
            if (!IsIconic(target) && GetForegroundWindow() == target) return true;
            if (IsIconic(target)) ShowWindowAsync(target, SwRestore);
            SetForegroundWindow(target);
            if (attempt == 4 && source != 0 && GetForegroundWindow() == source)
            {
                // Raise the new window without minimizing a game whose HUD is being captured.
                const uint NoMoveOrResizeAsync = 0x0001 | 0x0002 | 0x4000;
                SetWindowPos(target, 0, 0, 0, 0, 0, NoMoveOrResizeAsync);
            }
            if (attempt is 2 or 8 && GetForegroundWindow() != target && !IsHungAppWindow(target))
            {
                using var budget = CancellationTokenSource.CreateLinkedTokenSource(stop);
                budget.CancelAfter(450);
                var activation = budget.Token;
                bool isEdge = attempt == 8 && BelongsTo(target, "msedge");
                try
                {
                    await Task.Run(() => UiAutomation.TryFocus(target, targetPid, isEdge, activation), activation)
                        .WaitAsync(activation);
                }
                catch (OperationCanceledException) when (!stop.IsCancellationRequested) { }
                catch (Exception e) when (e is not OperationCanceledException) { }
            }
            await Task.Delay(60, stop);
            // If foreground activation was denied, put the target immediately behind
            // the known source, then minimize only that source, never a third app.
            if (allowMinimize && attempt is 2 or 8 && source != 0 && GetForegroundWindow() == source &&
                !IsIconic(target) && GetWindowThreadProcessId(source, out int currentPid) != 0 &&
                currentPid == sourcePid)
            {
                const uint NoSizeMoveActivateAsync = 0x0001 | 0x0002 | 0x0010 | 0x4000;
                if (SetWindowPos(target, source, 0, 0, 0, 0, NoSizeMoveActivateAsync))
                    ShowWindowAsync(source, SwMinimize);
            }
        }
        return GetForegroundWindow() == target;
    }
}
