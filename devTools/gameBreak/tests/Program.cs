using GameBreak;
using Switch = GameBreak.Switch;
using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text;
using Windows.Graphics.Imaging;

static void Check(bool condition, string label)
{
    if (!condition) throw new Exception("FAIL " + label);
    Console.WriteLine("PASS " + label);
}

if (args.Contains("--standin"))
{
    using var form = new Form { Text = args.Contains("--app-target") ? "GameBreak 应用切换测试" : "GameBreak 窗口切换测试",
        Width = 700, Height = 360, BackColor = Color.FromArgb(32, 32, 42) };
    using var label = new Label { Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter,
        Text = "战斗报告", Font = new Font("Microsoft YaHei", 36, FontStyle.Bold), ForeColor = Color.White };
    form.Controls.Add(label);
    using var cover = new Form { Text = "GameBreak 遮挡测试", ShowInTaskbar = false, StartPosition = FormStartPosition.Manual };
    using var repaint = new System.Windows.Forms.Timer { Interval = 250 };
    int ticks = 0;
    repaint.Tick += (_, _) =>
    {
        if (args.Contains("--cover") && ++ticks == 12) { cover.Bounds = form.Bounds; cover.Show(form); }
        label.Text = args.Contains("--pubg")
            ? cover.Visible ? "队伍排名" : ticks < 5 ? "等待救援" : "你已被淘汰"
            : (args.Contains("--cover") ? !cover.Visible : form.ContainsFocus) ? "战斗报告" : "购买阶段";
        label.BackColor = label.BackColor == Color.Black ? Color.DarkSlateGray : Color.Black;
    };
    if (!args.Contains("--app-target")) repaint.Start();
    var initial = new System.Windows.Forms.Timer { Interval = 100 };
    initial.Tick += (_, _) =>
    {
        initial.Stop();
        form.Show();
        form.Activate();
    };
    initial.Start();
    var timeout = new System.Windows.Forms.Timer { Interval = 25000 };
    timeout.Tick += (_, _) => form.Close();
    timeout.Start();
    Application.Run(form);
    return;
}

Console.WriteLine("CS2 cfg = " + Integration.Locate());
var directory = Directory.CreateTempSubdirectory("GameBreakTest-").FullName;
var settings = Path.Combine(directory, "settings.json");
var choices = new Preferences
{
    Url = Preferences.Douyin,
    Custom = "https://example.org/videos",
    Enabled = [Game.PUBG, Game.Valorant]
};
choices.Save(settings);
var saved = Preferences.Load(settings);
Check(saved.Url == Preferences.Douyin && saved.Custom == choices.Custom && saved.Enabled.SequenceEqual(choices.Enabled) &&
    saved.Target == TargetKind.Web, "settings survive restart");
(choices with { Url = choices.Custom }).Save(settings);
Check(Preferences.Load(settings).Url == choices.Custom, "switch back to custom URL");

// App preferences persistence & validation
var appChoices = choices with
{
    Target = TargetKind.App,
    AppPath = Environment.ProcessPath!,
    AppArgs = "--standin --app-target",
    CloseAppOnReturn = true
};
appChoices.Save(settings);
var savedApp = Preferences.Load(settings);
Check(savedApp.Target == TargetKind.App && savedApp.AppPath == appChoices.AppPath &&
    savedApp.AppArgs == "--standin --app-target" && savedApp.CloseAppOnReturn &&
    savedApp.Label == Path.GetFileNameWithoutExtension(appChoices.AppPath), "app settings survive restart");

(choices with { Target = TargetKind.App, AppPath = "" }).Save(settings);
Check(Preferences.Load(settings).Target == TargetKind.Web, "empty app path falls back to web target");

Check(Preferences.NormalizeAppPath("  \"C:\\Windows\\notepad.exe\"  ") == @"C:\Windows\notepad.exe", "normalize quoted exe path");
foreach (var badApp in new[] { "", "notepad.exe", @"C:\Windows\win.ini", "C:\\bad\npath.exe", "relative\\app.exe" })
    Check(Preferences.NormalizeAppPath(badApp) == null, "reject invalid app path: " + badApp);

File.WriteAllText(settings, "invalid");
Check(Preferences.Load(settings).Url == Preferences.Bili, "damaged settings use default");
File.Delete(settings);

var (token, created) = Integration.Install(directory);
Check(created && Integration.Install(directory) == (token, false), "install twice");
var file = Path.Combine(directory, Integration.FileName);
var contents = File.ReadAllText(file);
File.AppendAllText(file, "// unrelated");
try { Integration.Remove(directory, token); } catch (IOException) { }
Check(File.Exists(file), "keep modified configuration");
File.WriteAllText(file, contents);
Integration.Remove(directory, token);
Directory.Delete(directory);

var state = new GameState();
var result = Switch.None;
using var host = Integration.Listen(token, data => result = state.Update(data), 0);
var address = new Uri($"http://127.0.0.1:{host.Port}");
using var http = new HttpClient { BaseAddress = address };
async Task<HttpStatusCode> Post(string data) =>
    (await http.PostAsync(Integration.Route, new StringContent(data, Encoding.UTF8, "application/json"))).StatusCode;
Check(await Post("{}") == HttpStatusCode.Forbidden, "no token");
Check(await Post("{") == HttpStatusCode.BadRequest, "bad JSON");
Check((await http.GetAsync(Integration.Route)).StatusCode == HttpStatusCode.NotFound, "GET on CS2 route rejected");
Check((await http.GetAsync("/open/missing")).StatusCode == HttpStatusCode.NotFound, "missing Edge marker");

// Verify HTTP/1.1 chunked transfer, Expect: 100-continue, and 413 body limit on LocalServer
{
    using var tcp = new TcpClient();
    await tcp.ConnectAsync(IPAddress.Loopback, host.Port);
    using var stream = tcp.GetStream();
    var body = $$$"""{"auth":{"token":"{{{token}}}"}}""";
    var raw = $"POST {Integration.Route} HTTP/1.1\r\nHost: 127.0.0.1\r\nTransfer-Encoding: chunked\r\nExpect: 100-continue\r\nConnection: close\r\n\r\n";
    await stream.WriteAsync(Encoding.ASCII.GetBytes(raw));
    var buf = new byte[512];
    int n = await stream.ReadAsync(buf);
    var firstReply = Encoding.ASCII.GetString(buf, 0, n);
    Check(firstReply.StartsWith("HTTP/1.1 100 Continue"), "Expect 100-continue handled");
    var chunk = $"{body.Length:X}\r\n{body}\r\n0\r\n\r\n";
    await stream.WriteAsync(Encoding.UTF8.GetBytes(chunk));
    n = await stream.ReadAsync(buf);
    var secondReply = Encoding.ASCII.GetString(buf, 0, n);
    Check(secondReply.StartsWith("HTTP/1.1 200 OK"), "chunked transfer handled");
}
{
    var huge = new string('a', LocalServer.MaxBodySize + 10);
    using var req = new HttpRequestMessage(HttpMethod.Post, Integration.Route)
    {
        Content = new StringContent(huge, Encoding.UTF8, "application/json")
    };
    using var resp = await http.SendAsync(req);
    Check(resp.StatusCode == HttpStatusCode.RequestEntityTooLarge, "reject oversized request body");
}

var cancelled = new BrowserWindow();
string? landing = null;
await cancelled.Open(0, address.Port, url =>
{
    landing = url;
    cancelled.CancelOpen();
    throw new OperationCanceledException();
});
Check(await cancelled.Close() && landing != null, "cancel before Edge starts");
Check(await http.GetStringAsync(landing + "/ready") == "stop", "late Edge cannot navigate after cancellation");
Check((await http.GetAsync(landing + "/ready")).StatusCode == HttpStatusCode.NotFound, "one-use landing");
await cancelled.Open(0, address.Port, url => throw new Exception("cancelled launch revived"));

// Verify cancelling while waiting for a window finishes within grace period (not 12s).
{
    var fastCancel = new BrowserWindow();
    var sw = Stopwatch.StartNew();
    var opening = fastCancel.Open(0, address.Port, _ => new ProcessStartInfo("cmd.exe", "/c exit 0")
    {
        UseShellExecute = false,
        CreateNoWindow = true
    });
    await Task.Delay(150);
    bool closedFast = await fastCancel.Close();
    await opening;
    sw.Stop();
    Check(closedFast && sw.Elapsed < TimeSpan.FromSeconds(5), $"cancel during launch exits promptly ({sw.ElapsedMilliseconds}ms)");
}

// Verify expanded site title matching in BrowserWindow
Check(new BrowserWindow("https://www.youtube.com/").IsOurPage("Funny Cat - YouTube"), "match YouTube title");
Check(new BrowserWindow("https://www.twitch.tv/").IsOurPage("Tournament - Twitch"), "match Twitch title");
Check(new BrowserWindow("https://www.huya.com/").IsOurPage("虎牙直播"), "match Huya title");
Check(new BrowserWindow("https://www.example.org/").IsOurPage("Welcome - example.org"), "match bare custom host");
Check(!new BrowserWindow("https://www.youtube.com/").IsOurPage("about:blank"), "do not match unrelated tab");

// Verify WindowReader 4K -> 1080p downscaling
{
    using var big = new SoftwareBitmap(BitmapPixelFormat.Bgra8, 3840, 2160, BitmapAlphaMode.Premultiplied);
    using var scaled = WindowReader.DownscaleIfNeeded(big, 1920, 1200);
    Check(scaled.PixelWidth == 1920 && scaled.PixelHeight == 1080, "downscale 4K bitmap to 1080p");
    using var small = new SoftwareBitmap(BitmapPixelFormat.Bgra8, 1280, 720, BitmapAlphaMode.Premultiplied);
    var same = WindowReader.DownscaleIfNeeded(small, 1920, 1200);
    Check(ReferenceEquals(same, small), "keep 720p bitmap unchanged");
}

// Verify AppWindow lifecycle (launch -> minimize -> reuse existing -> close) + Windows.ProcessName + UiAutomation
{
    var priorFocus = GameBreak.Windows.GetForegroundWindow();
    var appTarget = new AppWindow(Environment.ProcessPath!, "--standin --app-target", closeOnReturn: false, allowMinimize: false);
    nint appHwnd = 0;
    try
    {
        await appTarget.Open(0);
        appHwnd = appTarget.Handle;
        Check(appTarget.Owned && appHwnd != 0, "AppWindow launched and attached");
        Check(GameBreak.Windows.ProcessName(appHwnd)?.Equals("Checks", StringComparison.OrdinalIgnoreCase) == true,
            "fast Windows.ProcessName matches");
        GameBreak.Windows.GetWindowThreadProcessId(appHwnd, out int appPid);
        Check(UiAutomation.TryFocus(appHwnd, appPid, false, CancellationToken.None), "native COM UiAutomation.TryFocus");

        Check(await appTarget.Close(), "AppWindow minimize mode returns true");
        for (int i = 0; i < 20 && !GameBreak.Windows.IsIconic(appHwnd); i++) await Task.Delay(50);
        Check(GameBreak.Windows.IsIconic(appHwnd), "AppWindow minimized instead of killed");

        // Re-open same exe path: should attach to existing minimized window and close it when closeOnReturn=true.
        int launches = 0;
        var appClose = new AppWindow(Environment.ProcessPath!, "--standin --app-target", closeOnReturn: true, allowMinimize: false);
        await appClose.Open(0, launch: _ => { launches++; throw new Exception("should reuse existing window"); });
        Check(launches == 0 && appClose.Handle == appHwnd, "AppWindow reused existing minimized window");
        Check(await appClose.Close(), "AppWindow closeOnReturn closed target window");
        Check(!GameBreak.Windows.IsWindowVisible(appHwnd), "AppWindow target window is gone");
    }
    finally
    {
        if (appHwnd != 0 && GameBreak.Windows.IsWindow(appHwnd))
            GameBreak.Windows.PostMessage(appHwnd, 0x0010, 0, 0);
        await GameBreak.Windows.Focus(priorFocus, 0, default);
    }
}

async Task Frame(string label, int hp, Switch expected = Switch.None, string phase = "live",
    int round = 1, string player = "123", string match = "live", int deaths = 0, string team = "CT",
    long timestamp = 0, string mode = "competitive")
{
    var data = $$$"""
    {
      "auth":{"token":"{{{token}}}"},
      "provider":{"steamid":"123","appid":730,"timestamp":{{{timestamp}}}},
      "player":{"steamid":"{{{player}}}","team":"{{{team}}}","state":{"health":{{{hp}}}},"match_stats":{"deaths":{{{deaths}}}}},
      "map":{"name":"de_dust2","mode":"{{{mode}}}","round":{{{round}}},"phase":"{{{match}}}"},
      "round":{"phase":"{{{phase}}}"}
    }
    """;
    Check(await Post(data) == HttpStatusCode.OK && result == expected, label);
}
await Frame("warmup", 100, match:"warmup");
await Frame("already dead at startup", 0);
await Frame("spawn", 100, phase:"freezetime");
await Frame("live", 80);
await Frame("other player's death", 0, player:"456");
await Frame("local death", 0, Switch.Web);
await Frame("duplicate", 0);
await Frame("spectate teammate", 100, player:"456");
await Frame("score advances during over", 0, phase:"over", round:2);
await Frame("buy time before player update", 0, Switch.Game, "freezetime", 2, "456");
await Frame("repeated buy time", 100, phase:"freezetime", round:2);
await Frame("death count update", 0, Switch.Web, round:2, deaths:1);
await Frame("missed buy time", 100, Switch.Game, round:3, deaths:1);
await Frame("last death of round", 0, Switch.Web, "over", 4);
await Frame("match end", 0, Switch.Dismiss, match:"gameover");
await Frame("restart", 100);
await Frame("spectator", 0, team:"SPECTATOR");
await Frame("new player", 100);
await Frame("stats fallback", 100, Switch.Web, deaths:1);
await Frame("delayed health update", 100, deaths:1);
await Frame("halftime", 0, match:"intermission");
await Frame("second half", 100, Switch.Game, "freezetime", 12);
await Frame("second half live", 100, round:12, timestamp:10);
await Frame("second half death", 0, Switch.Web, round:12, timestamp:11);
await Frame("same-round stale positive HP", 100, round:12, timestamp:11);
await Frame("no double open after HP rebound", 0, round:12, timestamp:12);
await Frame("late freeze packet", 100, phase:"freezetime", round:12, timestamp:9);
await Frame("real next freeze", 100, Switch.Game, "freezetime", 13, timestamp:15);
await Frame("stale over after new round", 0, phase:"over", round:13, timestamp:14);
await Frame("live again", 100, round:13, timestamp:16);
await Frame("new death", 0, Switch.Web, round:13, timestamp:17);
await Frame("spectator in title case", 0, Switch.Dismiss, round:13, team:"Spectator", timestamp:18);
await Frame("deathmatch spawn", 100, mode:"deathmatch");
await Frame("deathmatch death", 0, mode:"deathmatch");
await Frame("manual break before death sample", 100);
state.ManualBreak();
await Frame("manual break returns on buy", 100, Switch.Game, "freezetime", 2);

Check(Preferences.Normalize("douyin.com") == "https://douyin.com/", "default HTTPS");
Check(Preferences.Normalize("https://example.org/test?x=3#ok") == "https://example.org/test?x=3#ok", "preserve custom path");
foreach (var invalid in new[]{"file:///c:/test", "javascript:alert(1)", "ftp://example.org", "https://a:b@example.com", "", "http://127.0.0.1:38730/"})
    Check(Preferences.Normalize(invalid) == null, "reject invalid or private URL");
foreach (var cue in new[] {"队伍排名 #3", "比赛将在 39 秒后开始", "按 F 跳伞", "召回成功", "DEPLOY PARACHUTE"})
{
    var pubg = new ScreenState(Game.PUBG);
    Check(Enumerable.Range(0, 3).All(_ => pubg.Update("你被击倒 等待救援", false) == Switch.None), "no trigger for knock");
    Check(pubg.Update("您已被淘汰", false) == Switch.None && pubg.Update("观 战 中", false) == Switch.Web, "confirmed death");
    Check(pubg.Update("正在观战", true) == Switch.None && pubg.Update(cue, true) == Switch.Game, "return for " + cue);
}
var val = new ScreenState(Game.Valorant);
var knock = new ScreenState(Game.PUBG);
Check(Enumerable.Range(0, 4).All(_ => knock.Update("您被 玩家 用步枪 击倒 观战中", false) == Switch.None), "PUBG knock with player name");
Check(Enumerable.Range(0, 4).All(_ => knock.Update("KNOCKED DOWN SPECTATING", false) == Switch.None), "PUBG English knock");
Check(Enumerable.Range(0, 4).All(_ => knock.Update("图像设置 恢复默认 死亡回放", false) == Switch.None), "ignore settings screen");
Check(Enumerable.Range(0, 4).All(_ => knock.Update("队伍排名 你已被淘汰", false) == Switch.None), "no flash on immediate settlement");
Check(val.Update("战斗报告", false) == Switch.None && val.Update("战 斗 报 告", false) == Switch.Web, "Valorant death");
Check(val.Update("购买阶段 战斗报告", true) == Switch.Game, "buy phase overrides previous death");
Check(val.Update("战斗报告", false) == Switch.None && val.Update("战斗报告", false) == Switch.None, "no repeat after return");

// Realistic Valorant HUD scenarios & ROI filtering
{
    var v = new ScreenState(Game.Valorant);
    // Bottom-left chat box saying "战斗报告" must be ignored.
    var chatNoise = new OcrFrame([new OcrLineBox("队友: 战斗报告 我打了他140", 0.02f, 0.70f, 0.20f, 0.04f)]);
    Check(Enumerable.Range(0, 3).All(_ => v.Update(chatNoise, false) == Switch.None), "Valorant ignores bottom-left chat noise");
    // Top-right kill feed must be ignored.
    var killFeed = new OcrFrame([new OcrLineBox("观战中 [狂徒] 玩家B", 0.76f, 0.06f, 0.20f, 0.04f)]);
    Check(Enumerable.Range(0, 3).All(_ => v.Update(killFeed, false) == Switch.None), "Valorant ignores top-right kill feed");
    // Clove self-revive window & deathmatch respawn must hold without switching.
    Check(Enumerable.Range(0, 3).All(_ => v.Update("战斗报告 唯我独尊 按X复活", false) == Switch.None), "Valorant holds for Clove self-revive");
    Check(Enumerable.Range(0, 3).All(_ => v.Update("战斗报告 重生倒计时 2", false) == Switch.None), "Valorant holds for deathmatch respawn");
    // Combat Report panel on right-center (even without header, via 造成伤害 + 受到伤害) triggers Switch.Web.
    var combatPanel = new OcrFrame([
        new OcrLineBox("造成伤害 120", 0.74f, 0.42f, 0.16f, 0.04f),
        new OcrLineBox("受到伤害 150", 0.74f, 0.48f, 0.16f, 0.04f)
    ]);
    Check(v.Update(combatPanel, false) == Switch.None && v.Update(combatPanel, false) == Switch.Web, "Valorant Combat Report damage pair triggers");
    // Real CN return cues: 选购阶段 / 按B打开商店 / 攻防互换 / 正在复活
    foreach (var cue in new[] { "选购阶段", "按 B 打开商店", "攻防互换", "正在复活", "SWITCH SIDES" })
        Check(v.Update(cue, true) == Switch.Game, "Valorant return cue: " + cue);
}

// Realistic PUBG HUD scenarios & ROI filtering
{
    var p = new ScreenState(Game.PUBG);
    // Top-right kill feed saying someone got knocked must NOT suppress your own centered elimination.
    var elimWithKillFeed = new OcrFrame([
        new OcrLineBox("玩家A 使用 M416 击倒了 玩家B", 0.72f, 0.08f, 0.24f, 0.04f),
        new OcrLineBox("您已被淘汰", 0.40f, 0.44f, 0.20f, 0.06f)
    ]);
    Check(p.Update(elimWithKillFeed, false) == Switch.None && p.Update(elimWithKillFeed, false) == Switch.Web,
        "PUBG kill feed knock does not block own elimination");
    // Blue chip registered is NOT respawned yet — stay in web/app while waiting for recall plane.
    Check(p.Update("蓝色晶片已成功登记 稍后即将乘上飞机", true) == Switch.None, "PUBG blue chip registration does not prematurely return");
    // Actual redeploy / eject from recall plane triggers return.
    Check(p.Update("按 F 键离开 离开飞机", true) == Switch.Game, "PUBG recall plane eject triggers return");

    // Self-AED / solo & full-squad settlement must NOT open web/app.
    var p2 = new ScreenState(Game.PUBG);
    Check(Enumerable.Range(0, 3).All(_ => p2.Update("按 F 使用自救型除颤器", false) == Switch.None), "PUBG self-AED does not trigger");
    Check(Enumerable.Range(0, 3).All(_ => p2.Update("下次好运 排名 #12 离开比赛 死亡回放", false) == Switch.None), "PUBG solo/wipe settlement does not flash");
    Check(Enumerable.Range(0, 3).All(_ => p2.Update("BETTER LUCK NEXT TIME RETURN TO LOBBY DEATH CAM", false) == Switch.None), "PUBG EN settlement does not flash");
    // Top-right kill feed player name must NOT trigger false death.
    var fakeFeed = new OcrFrame([new OcrLineBox("您已被淘汰 [M416] 玩家C", 0.72f, 0.08f, 0.24f, 0.04f)]);
    Check(Enumerable.Range(0, 3).All(_ => p2.Update(fakeFeed, false) == Switch.None), "PUBG ignores top-right kill feed");
}

if (args.Contains("--edge") || args.Contains("--switch"))
{
    var before = GameBreak.Windows.EdgeWindows();
    var active = GameBreak.Windows.GetForegroundWindow();
    using var standin = args.Contains("--switch") ? Process.Start(Environment.ProcessPath!,
        args.Contains("--ocr") ? "--standin --cover" + (args.Contains("--pubg") ? " --pubg" : "") : "--standin") : null;
    nint game = 0;
    if (standin != null)
    {
        for (int i = 0; i < 40 && game == 0; i++)
        {
            await Task.Delay(100);
            standin.Refresh();
            game = standin.MainWindowHandle;
        }
        Console.WriteLine($"Window = {game}, title = {standin.MainWindowTitle}, foreground = {GameBreak.Windows.GetForegroundWindow()}");
        Console.WriteLine("Stand-in foreground = " + await GameBreak.Windows.Focus(game, 0, default));
        if (args.Contains("--ocr"))
        {
            try
            {
                using var reader = new WindowReader(game);
                var screen = new ScreenState(args.Contains("--pubg") ? Game.PUBG : Game.Valorant);
                bool waiting = false;
                for (int i = 0; i < 20; i++)
                {
                    await Task.Delay(300);
                    var page = await reader.ReadFrame();
                    if (page == null) continue;
                    Console.WriteLine(page.FullText);
                    var action = screen.Update(page, waiting);
                    if (action == Switch.Web)
                    {
                        Check(true, "Windows capture and OCR");
                        waiting = true;
                    }
                    if (action == Switch.Game && waiting)
                    {
                        Check(true, "return cue behind covering window");
                        return;
                    }
                }
                throw new Exception("OCR failed");
            }
            finally { standin.CloseMainWindow(); }
        }
        if (!args.Contains("--edge"))
        {
            standin.CloseMainWindow();
            return;
        }
    }
    bool custom = args.Contains("--custom");
    using var example = custom ? new LocalServer(0, (_, _) =>
        Task.FromResult(new LocalResponse(200, "text/html; charset=utf-8", "<!doctype html><title>Example test site</title>"))) : null;
    var dest = example != null
        ? $"http://127.0.0.1:{example.Port}/"
        : (args.Contains("--douyin") ? Preferences.Douyin : Preferences.Bili);
    bool Loaded(string title) => custom ? title.Contains("Example test site") :
        dest == Preferences.Douyin ? title.Contains("抖音") || title.Contains("douyin") : GameBreak.Windows.IsBili(title);
    var window = new BrowserWindow(dest, false);
    int launches = 0;
    bool loaded = false;
    bool focused = false;
    bool returned = false;
    try
    {
        await window.Open(game, address.Port, uri =>
        {
            launches++;
            var info = Edge.LaunchInfo(uri);
            if (args.Contains("--mixed")) info.ArgumentList.Add("about:blank");
            return info;
        });
        await window.Open(game, address.Port, uri => throw new Exception("Duplicate launch"));
        Check(launches == 1, "launch once");
        Check(window.Owned && !before.Contains(window.Handle), "dedicated Edge window");
        for (int i = 0; i < 50 && !Loaded(GameBreak.Windows.Title(window.Handle)); i++) await Task.Delay(200);
        Check(Loaded(GameBreak.Windows.Title(window.Handle)), "selected site loaded");
        loaded = true;
        focused = window.Handle == GameBreak.Windows.GetForegroundWindow();
        await Task.Delay(800);
        if (standin != null && custom)
        {
            using var reader = new WindowReader(game);
            var screen = new ScreenState(Game.Valorant);
            bool detected = false;
            for (int i = 0; i < 8 && !detected; i++)
            {
                await Task.Delay(260);
                if (await reader.Read() is string text) { Console.WriteLine(text); detected = screen.Update(text, true) == Switch.Game; }
            }
            Check(detected, "background OCR with Edge in front");
        }
        if (args.Contains("--mixed"))
        {
            var tabs = BrowserWindow.Tabs(window.Handle);
            try { Check(tabs.Count == 2, "one site tab and one blank tab"); }
            finally { foreach (var t in tabs) t.Dispose(); }
        }
    }
    finally
    {
        var handle = window.Handle;
        var closing = window.Close();
        if (standin != null)
        {
            returned = await GameBreak.Windows.Focus(game, handle, default);
            Console.WriteLine("Stand-in restored = " + returned);
        }
        bool closed = await closing;
        if (standin != null)
        {
            returned &= GameBreak.Windows.GetForegroundWindow() == game;
            standin.CloseMainWindow();
        }
        await GameBreak.Windows.Focus(active, 0, default);
        if (args.Contains("--mixed") && handle != 0 && loaded)
        {
            var tabs = BrowserWindow.Tabs(handle);
            bool preserved;
            try { preserved = tabs.Count == 1 && tabs[0].Name.Contains("about:blank"); }
            finally { foreach (var t in tabs) t.Dispose(); }
            if (preserved)
                GameBreak.Windows.PostMessage(handle, 0x0010, 0, 0);
            Check(preserved, "closed only selected site tabs and kept blank tab");
            Check(closed, "closure confirmed");
        }
        else if (loaded) Check(closed && !GameBreak.Windows.EdgeWindows().Contains(handle), "close test window");
        Check(before.IsSubsetOf(GameBreak.Windows.EdgeWindows()), "preserve other Edge windows");
    }
    Check(focused, "Edge foreground");
    if (standin != null) Check(returned, "stand-in foreground restored");
}
