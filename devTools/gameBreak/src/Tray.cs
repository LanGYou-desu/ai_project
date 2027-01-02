using System.Runtime.InteropServices;
using System.Security.Cryptography;

namespace GameBreak;

internal sealed class Hotkey : Control
{
    [DllImport("user32.dll")] private static extern bool RegisterHotKey(nint window, int id, uint modifiers, uint key);
    [DllImport("user32.dll")] private static extern bool UnregisterHotKey(nint window, int id);
    public event Action? Pressed;
    public bool Register() => RegisterHotKey(Handle, 1, 0x4003, (uint)Keys.F9);
    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x0312 && m.WParam == 1) Pressed?.Invoke();
        else base.WndProc(ref m);
    }
    protected override void OnHandleDestroyed(EventArgs e)
    {
        UnregisterHotKey(Handle, 1);
        base.OnHandleDestroyed(e);
    }
}

internal sealed class Tray : ApplicationContext
{
    private readonly NotifyIcon icon = new() { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath) ?? SystemIcons.Application };
    private readonly Hotkey dispatcher = new();
    private LocalServer server;
    private readonly GameState state = new();
    private readonly System.Windows.Forms.Timer timer = new() { Interval = 800 };
    private readonly ToolStripMenuItem status = new() { Enabled = false };
    private readonly ToolStripMenuItem pause = new("暂停自动切换") { CheckOnClick = true };
    private readonly ToolStripMenuItem sites = new("死亡后打开");
    private readonly ToolStripMenuItem games = new("启用游戏");
    private readonly ToolStripMenuItem returnItem = new("关闭网页并返回游戏");
    private readonly ToolStripMenuItem removeCs2Item = new("移除 CS2 配置并退出");
    private string? directory;
    private string token;
    private Preferences prefs;
    private IBreakTarget? target;
    private Task? pendingReturn;
    private CancellationTokenSource? returning;
    private Game? active, watching;
    private nint gameWindow, watched;
    private ScreenState? screen;
    private WindowReader? reader;
    private Task? scan;
    private int epoch;
    private long lastCs, retryAfter, lastText;
    private bool warned;
    private volatile bool exiting;

    public Tray(string? directory, bool quiet = false)
    {
        prefs = quiet ? new() : Preferences.Load();
        this.directory = directory;
        bool created = false;
        string? configWarning = null;
        token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        if (directory != null)
        {
            try { (token, created) = Integration.Install(directory); }
            catch (Exception e) when (!quiet && e is IOException or UnauthorizedAccessException)
            {
                this.directory = null;
                configWarning = "CS2 配置未能安装，其他游戏仍可用。" + e.Message;
            }
        }
        _ = dispatcher.Handle;
        try
        {
            server = StartServer(token);
        }
        catch
        {
            if (created && directory != null) Integration.Remove(directory, token);
            throw;
        }

        var menu = new ContextMenuStrip();
        menu.Opening += (_, _) => UpdateActionMenuItems();
        menu.Items.AddRange(new ToolStripItem[] { status, new ToolStripSeparator(), sites, games, pause });
        pause.CheckedChanged += (_, _) => RunSafe(async () =>
        {
            state.Reset();
            await Return(false);
            SetStatus(pause.Checked ? "已暂停" : "等待游戏");
        });
        returnItem.Click += (_, _) => RunSafe(() => Return(true));
        menu.Items.Add(returnItem);
        menu.Items.Add(new ToolStripSeparator());
        removeCs2Item.Click += (_, _) => RunSafe(() => Quit(true));
        menu.Items.Add(removeCs2Item);
        menu.Items.Add("退出", null, (_, _) => RunSafe(() => Quit(false)));
        RefreshMenus();
        icon.ContextMenuStrip = menu;
        icon.MouseUp += (_, e) =>
        {
            if (e.Button == MouseButtons.Left && !exiting)
            {
                Windows.SetForegroundWindow(dispatcher.Handle);
                menu.Show(Cursor.Position);
            }
        };
        SetStatus("等待游戏");
        if (quiet) return;
        icon.Visible = true;
        dispatcher.Pressed += Toggle;
        var registered = dispatcher.Register();
        var hint = new ToolStripMenuItem(registered ? "手动切换   Ctrl + Alt + F9" : "快捷键已被占用")
            { Enabled = false };
        menu.Items.Insert(1, hint);
        timer.Tick += (_, _) =>
        {
            if (scan == null || scan.IsCompleted) scan = Tick();
        };
        timer.Start();
        var readyTarget = prefs.Target == TargetKind.App && !string.IsNullOrEmpty(prefs.AppPath)
            ? $"应用「{prefs.Label}」"
            : prefs.Label;
        Notify(configWarning ?? (created && Windows.Game() != 0 ? "首次安装请重启 CS2。" :
            $"已就绪，死亡后打开{readyTarget}。点击托盘图标可更改站点、应用和游戏。"));
    }

    private LocalServer StartServer(string authToken) =>
        Integration.Listen(authToken, data =>
        {
            if (!exiting && !dispatcher.IsDisposed) dispatcher.BeginInvoke(() => Receive(data));
        });

    private void RunSafe(Func<Task> action)
    {
        _ = RunSafeCore(action);
    }

    private async Task RunSafeCore(Func<Task> action)
    {
        try { await action(); }
        catch (Exception e) { Notify(e.Message); }
    }

    private void UpdateActionMenuItems()
    {
        bool hasTarget = target != null;
        returnItem.Enabled = hasTarget;
        returnItem.Text = target is AppWindow
            ? (prefs.CloseAppOnReturn ? "关闭应用并返回游戏" : "收起应用并返回游戏")
            : "关闭网页并返回游戏";
        removeCs2Item.Visible = directory != null;
    }

    private void RefreshMenus()
    {
        var prefix = prefs.Target == TargetKind.App && !string.IsNullOrEmpty(prefs.AppPath) ? "应用 · " : "";
        sites.Text = "死亡后打开 · " + prefix + prefs.Label;
        sites.DropDownItems.Clear();

        void AddSite(string title, string address)
        {
            var item = new ToolStripMenuItem(title) { Checked = prefs.Target == TargetKind.Web && prefs.Url == address };
            item.Click += (_, _) => Save(prefs with { Target = TargetKind.Web, Url = address });
            sites.DropDownItems.Add(item);
        }

        AddSite("哔哩哔哩", Preferences.Bili);
        AddSite("抖音", Preferences.Douyin);
        if (prefs.Custom is not ("" or Preferences.Bili or Preferences.Douyin))
            AddSite("自定义网页 · " + new Uri(prefs.Custom).Host, prefs.Custom);
        sites.DropDownItems.Add("设置自定义网址…", null, (_, _) =>
        {
            var url = Preferences.AskUrl(prefs.Custom);
            if (url != null) Save(prefs with { Target = TargetKind.Web, Url = url, Custom = url });
        });

        sites.DropDownItems.Add(new ToolStripSeparator());

        if (!string.IsNullOrEmpty(prefs.AppPath))
        {
            var appItem = new ToolStripMenuItem("应用软件 · " + prefs.AppName)
            {
                Checked = prefs.Target == TargetKind.App,
                ToolTipText = prefs.AppPath
            };
            appItem.Click += (_, _) => Save(prefs with { Target = TargetKind.App });
            sites.DropDownItems.Add(appItem);
        }
        sites.DropDownItems.Add("选择应用软件…", null, (_, _) =>
        {
            var picked = Preferences.AskApp(prefs.AppPath, prefs.AppArgs, prefs.CloseAppOnReturn);
            if (picked != null)
            {
                Save(prefs with
                {
                    Target = TargetKind.App,
                    AppPath = picked.Value.Path,
                    AppArgs = picked.Value.Args,
                    CloseAppOnReturn = picked.Value.CloseOnReturn
                });
            }
        });

        games.DropDownItems.Clear();
        foreach (var game in Enum.GetValues<Game>())
        {
            var available = game != Game.CS2 || directory != null;
            var suffix = !available ? "（未连接配置）" : game == Game.CS2 ? " · 游戏状态" : " · 窗口识别";
            var item = new ToolStripMenuItem(game.Label() + suffix)
                { Checked = available && prefs.Enabled.Contains(game), Enabled = available };
            item.Click += (_, _) => RunSafe(async () =>
            {
                var enabled = item.Checked ? prefs.Enabled.Where(g => g != game) : prefs.Enabled.Append(game);
                if (!Save(prefs with { Enabled = enabled.ToArray() })) return;
                if (game == Game.CS2) { state.Reset(); lastCs = 0; }
                if (active == game) await Return(false);
            });
            games.DropDownItems.Add(item);
        }
        if (directory == null)
        {
            games.DropDownItems.Add(new ToolStripSeparator());
            games.DropDownItems.Add("重新检测 CS2 配置", null, (_, _) => RetryCs2Config());
        }
        UpdateActionMenuItems();
    }

    private void RetryCs2Config()
    {
        var found = Integration.Locate();
        if (found == null)
        {
            Notify("仍未检测到 CS2 安装目录，请确认 Steam 与 CS2 已安装。");
            return;
        }
        try
        {
            var (newToken, created) = Integration.Install(found);
            if (newToken != token)
            {
                server.Dispose();
                token = newToken;
                server = StartServer(token);
            }
            directory = found;
            RefreshMenus();
            Notify(created && Windows.Game() != 0 ? "CS2 配置已安装，请重启 CS2 生效。" : "CS2 配置已连接。");
        }
        catch (Exception e)
        {
            Notify("CS2 配置未能安装：" + e.Message);
        }
    }

    private bool Save(Preferences updated)
    {
        try { updated.Save(); }
        catch (Exception e) { Notify("无法保存设置：" + e.Message); return false; }
        prefs = updated;
        dispatcher.BeginInvoke(RefreshMenus);
        return true;
    }

    private void SetStatus(string text)
    {
        if (exiting || status.Text == text) return;
        status.Text = text;
        var tip = "GameBreak · " + text;
        icon.Text = tip.Length <= 63 ? tip : tip[..63];
    }

    private void Notify(string message)
    {
        if (icon.Visible && !exiting) icon.ShowBalloonTip(4000, "GameBreak · 游戏间歇助手", message, ToolTipIcon.Info);
    }

    private Game? ForegroundGame(nint hwnd)
    {
        var name = Windows.ProcessName(hwnd);
        if (name == null) return null;
        foreach (var game in prefs.Enabled)
            if (name.Equals(game.ProcessName(), StringComparison.OrdinalIgnoreCase)) return game;
        return null;
    }

    private void Toggle() => RunSafe(async () =>
    {
        if (exiting) return;
        if (active != null) { await Return(true); return; }
        if (pause.Checked) return;
        var window = Windows.GetForegroundWindow();
        if (ForegroundGame(window) is Game game)
        {
            if (game == Game.CS2) state.ManualBreak();
            await Open(game, window);
        }
    });

    private void Receive(Snapshot data) => RunSafe(async () =>
    {
        if (exiting || pause.Checked || !prefs.Enabled.Contains(Game.CS2) ||
            active is not (null or Game.CS2)) return;
        lastCs = Environment.TickCount64;
        var action = state.Update(data);
        if (action == Switch.Web) await Open(Game.CS2, Windows.Game());
        if (action is Switch.Game or Switch.Dismiss && active == Game.CS2)
            await Return(action == Switch.Game);
    });

    private void ReleaseReader()
    {
        reader?.Dispose();
        reader = null;
        screen = null;
        watched = 0;
        watching = null;
        lastText = 0;
    }

    private async Task Tick()
    {
        try
        {
            if (pause.Checked || exiting || active is Game disabled && !prefs.Enabled.Contains(disabled))
            {
                ReleaseReader();
                return;
            }
            if (pendingReturn is { IsCompleted: false }) return;
            var now = Environment.TickCount64;
            if (active is Game g && !Windows.BelongsTo(gameWindow, g.ProcessName()))
            {
                state.Reset();
                await Return(false);
                ReleaseReader();
                return;
            }
            if (lastCs != 0 && now - lastCs > 15000 && active != Game.CS2)
            {
                lastCs = 0;
                state.Reset();
            }
            var hwnd = active != null ? gameWindow : Windows.GetForegroundWindow();
            var game = active ?? ForegroundGame(hwnd);
            if (game is null or Game.CS2)
            {
                ReleaseReader();
                SetStatus(active == Game.CS2 ? "CS2 · 等待下一回合" : lastCs > 0 ? "CS2 · 已连接" : "等待游戏");
                return;
            }
            if (watched != hwnd || watching != game || reader?.IsClosed == true) ReleaseReader();
            if (now < retryAfter) return;
            if (reader == null)
            {
                reader = new WindowReader(hwnd);
                screen = new ScreenState(game.Value);
                watched = hwnd;
                watching = game;
                lastText = now;
            }
            var version = epoch;
            var result = await reader.ReadFrame();
            if (version != epoch || exiting || pause.Checked || !prefs.Enabled.Contains(game.Value)) return;
            var name = game.Value.Label();
            if (result is { IsEmpty: false })
            {
                lastText = now;
                warned = false;
            }
            if (now - lastText > 10000)
            {
                SetStatus(name + " · 暂未识别到文字");
                if (!warned && active != null)
                {
                    warned = true;
                    Notify("游戏画面可能已暂停更新。按 Ctrl + Alt + F9 可切回游戏。");
                }
                return;
            }
            SetStatus(name + (active == null ? " · 窗口识别中" : " · 等待返回"));
            if (result == null || active == null && Windows.GetForegroundWindow() != hwnd) return;
            var action = screen!.Update(result, active != null);
            if (action == Switch.Game) await Return(true);
            // Continue scanning while target starts so a short round can cancel navigation.
            if (action == Switch.Web) _ = Open(game.Value, hwnd);
        }
        catch (Exception e)
        {
            ReleaseReader();
            retryAfter = Environment.TickCount64 + 12000;
            SetStatus("识别暂不可用 · 可手动切换");
            if (!warned) Notify("窗口识别失败，请使用无边框窗口或快捷键。" + e.Message);
            warned = true;
        }
    }

    private IBreakTarget CreateTarget(Game game)
    {
        bool allowMinimize = game == Game.CS2;
        if (prefs.Target == TargetKind.App && !string.IsNullOrEmpty(prefs.AppPath))
            return new AppWindow(prefs.AppPath, prefs.AppArgs, prefs.CloseAppOnReturn, allowMinimize);
        return new BrowserWindow(prefs.Url, allowMinimize);
    }

    private async Task Open(Game game, nint hwnd)
    {
        if (exiting || pause.Checked || active != null || pendingReturn is { IsCompleted: false } ||
            !Windows.BelongsTo(hwnd, game.ProcessName())) return;
        ++epoch;
        active = game;
        gameWindow = hwnd;
        IBreakTarget current;
        try { current = CreateTarget(game); }
        catch (Exception e)
        {
            active = null;
            gameWindow = 0;
            Notify(e.Message);
            return;
        }
        target = current;
        try { await current.Open(hwnd); }
        catch (Exception e)
        {
            if (target == current && !current.Owned)
            {
                target = null;
                active = null;
                gameWindow = 0;
            }
            Notify(e.Message);
        }
    }

    private Task Return(bool focus)
    {
        ++epoch;
        if (pendingReturn is { IsCompleted: false }) return pendingReturn;
        if (target == null) return Task.CompletedTask;
        return pendingReturn = ReturnCore(target, focus);
    }

    private async Task ReturnCore(IBreakTarget current, bool focus)
    {
        screen?.Suppress();
        var window = current.Handle;
        bool deferMinimize = focus && current is AppWindow && !prefs.CloseAppOnReturn;
        Task<bool>? closing = null;
        if (deferMinimize) current.CancelOpen();
        else closing = current.Close();
        try
        {
            if (focus && active is Game game && Windows.BelongsTo(gameWindow, game.ProcessName()))
            {
                returning?.Dispose();
                returning = new CancellationTokenSource();
                if (!await Windows.Focus(gameWindow, window, returning.Token))
                    Notify("前台切换受阻，请按 Alt+Tab 返回游戏。");
            }
        }
        catch (OperationCanceledException) { }
        catch (Exception e) { Notify(e.Message); }
        try
        {
            closing ??= current.Close();
            if (await closing)
            {
                target = null;
                active = null;
                gameWindow = 0;
            }
            else Notify(current is AppWindow
                ? "未能确认应用已关闭，请检查该应用，或使用托盘菜单重试。"
                : "未能确认网页已关闭，请检查 Edge，或使用托盘菜单重试。");
        }
        catch (Exception e) { Notify(e.Message); }
    }

    private async Task Quit(bool remove)
    {
        if (exiting) return;
        exiting = true;
        timer.Stop();
        try { returning?.Cancel(); } catch (ObjectDisposedException) { }
        await Return(false);
        if (scan != null) await scan;
        if (remove && directory != null)
        {
            try { Integration.Remove(directory, token); }
            catch (Exception e) { MessageBox.Show(e.Message, "GameBreak"); }
        }
        ExitThread();
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            exiting = true;
            timer.Dispose();
            ReleaseReader();
            icon.Visible = false;
            icon.ContextMenuStrip?.Dispose();
            icon.Dispose();
            server.Dispose();
            dispatcher.Dispose();
            returning?.Dispose();
        }
        base.Dispose(disposing);
    }
}
