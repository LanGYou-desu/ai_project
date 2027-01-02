using System.Text.Json;
using System.Text.Json.Serialization;

namespace GameBreak;

internal enum Game { CS2, Valorant, PUBG }

[JsonConverter(typeof(JsonStringEnumConverter))]
internal enum TargetKind { Web, App }

internal static class Games
{
    public static string Label(this Game game) => game switch
    {
        Game.Valorant => "无畏契约",
        _ => game.ToString()
    };
    public static string ProcessName(this Game game) => game switch
    {
        Game.Valorant => "VALORANT-Win64-Shipping",
        Game.PUBG => "TslGame",
        _ => "cs2"
    };
}

internal record Preferences
{
    public const string Bili = "https://www.bilibili.com/";
    public const string Douyin = "https://www.douyin.com/";

    private static readonly JsonSerializerOptions WriteJson = new() { WriteIndented = true };

    public TargetKind Target { get; init; } = TargetKind.Web;
    public string Url { get; init; } = Bili;
    public string Custom { get; init; } = "";
    public string AppPath { get; init; } = "";
    public string AppArgs { get; init; } = "";
    public bool CloseAppOnReturn { get; init; }
    public Game[] Enabled { get; init; } = Enum.GetValues<Game>();

    [JsonIgnore]
    public string AppName => string.IsNullOrEmpty(AppPath)
        ? ""
        : Path.GetFileNameWithoutExtension(AppPath);

    [JsonIgnore]
    public string Label => Target == TargetKind.App && !string.IsNullOrEmpty(AppPath)
        ? AppName
        : Url switch { Bili => "哔哩哔哩", Douyin => "抖音", _ => new Uri(Url).Host };

    private static readonly string FilePath = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "GameBreak", "settings.json");

    public static string? Normalize(string? input)
    {
        var s = input?.Trim();
        if (string.IsNullOrEmpty(s) || s.Length > 4096 || s.Any(char.IsControl) || s.Contains('\\')) return null;
        if (!s.Contains("://")) s = "https://" + s;
        if (!Uri.TryCreate(s, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https") ||
            uri.UserInfo.Length > 0 || string.IsNullOrEmpty(uri.Host) || uri.HostNameType == UriHostNameType.Basic ||
            uri.IsLoopback && uri.Port == Integration.Port) return null;
        return uri.AbsoluteUri;
    }

    public static string? NormalizeAppPath(string? input)
    {
        var s = input?.Trim().Trim('"').Trim();
        if (string.IsNullOrEmpty(s) || s.Length > 4096 || s.Any(char.IsControl)) return null;
        if (!Path.IsPathRooted(s)) return null;
        try
        {
            var full = Path.GetFullPath(s);
            if (!full.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) return null;
            return full;
        }
        catch (Exception e) when (e is ArgumentException or NotSupportedException or PathTooLongException)
        {
            return null;
        }
    }

    public static string NormalizeAppArgs(string? input)
    {
        var s = input?.Trim() ?? "";
        if (s.Length > 2048 || s.Any(char.IsControl)) return "";
        return s;
    }

    public static Preferences Load(string? settingsPath = null)
    {
        var path = settingsPath ?? FilePath;
        if (!File.Exists(path)) return new();
        try
        {
            var p = JsonSerializer.Deserialize<Preferences>(File.ReadAllText(path));
            if (p != null)
            {
                var url = Normalize(p.Url) ?? Bili;
                var custom = Normalize(p.Custom) ?? "";
                var appPath = NormalizeAppPath(p.AppPath) ?? "";
                var appArgs = NormalizeAppArgs(p.AppArgs);
                var target = Enum.IsDefined(p.Target) && (p.Target != TargetKind.App || !string.IsNullOrEmpty(appPath))
                    ? p.Target
                    : TargetKind.Web;
                var enabled = p.Enabled?.Where(g => Enum.IsDefined(g)).Distinct().ToArray() ?? Enum.GetValues<Game>();
                return p with
                {
                    Target = target,
                    Url = url,
                    Custom = custom,
                    AppPath = appPath,
                    AppArgs = appArgs,
                    Enabled = enabled
                };
            }
        }
        catch (Exception e) when (e is JsonException or IOException or UnauthorizedAccessException) { }
        return new();
    }

    public void Save(string? settingsPath = null)
    {
        var path = settingsPath ?? FilePath;
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var temp = path + ".tmp";
        File.WriteAllText(temp, JsonSerializer.Serialize(this, WriteJson));
        File.Move(temp, path, true);
    }

    private static Icon? AppIcon()
    {
        try { return Icon.ExtractAssociatedIcon(Application.ExecutablePath); }
        catch { return null; }
    }

    public static string? AskUrl(string current)
    {
        using var icon = AppIcon();
        using var dialog = new Form
        {
            Text = "GameBreak · 自定义站点",
            Icon = icon,
            ClientSize = new Size(490, 168),
            FormBorderStyle = FormBorderStyle.FixedDialog,
            MaximizeBox = false,
            MinimizeBox = false,
            StartPosition = FormStartPosition.CenterScreen,
            AutoScaleMode = AutoScaleMode.Dpi
        };
        var box = new TextBox { Left = 18, Top = 45, Width = 454, Text = current, PlaceholderText = "https://example.com/" };
        var note = new Label { Left = 18, Top = 81, Width = 454, Text = "网址保存在本机。请勿填写包含登录凭据的链接。" };
        var save = new Button { Text = "保存并使用", Left = 260, Top = 120, Width = 112, Height = 30 };
        var cancel = new Button { Text = "取消", DialogResult = DialogResult.Cancel, Left = 382, Top = 120, Width = 90, Height = 30 };
        dialog.Controls.AddRange([box, new Label { Left = 18, Top = 16, Width = 450, Text = "死亡后打开的网址（下次切换时生效）" }, note, save, cancel]);
        dialog.AcceptButton = save;
        dialog.CancelButton = cancel;
        dialog.Shown += (_, _) => { box.Focus(); box.SelectAll(); };
        save.Click += (_, _) =>
        {
            if (Normalize(box.Text) != null) dialog.DialogResult = DialogResult.OK;
            else { note.ForeColor = Color.Firebrick; note.Text = "请输入有效的 HTTP 或 HTTPS 网址。"; }
        };
        return dialog.ShowDialog() == DialogResult.OK ? Normalize(box.Text) : null;
    }

    public static (string Path, string Args, bool CloseOnReturn)? AskApp(string currentPath, string currentArgs, bool currentClose)
    {
        using var icon = AppIcon();
        using var dialog = new Form
        {
            Text = "GameBreak · 自定义应用软件",
            Icon = icon,
            ClientSize = new Size(520, 268),
            FormBorderStyle = FormBorderStyle.FixedDialog,
            MaximizeBox = false,
            MinimizeBox = false,
            StartPosition = FormStartPosition.CenterScreen,
            AutoScaleMode = AutoScaleMode.Dpi
        };

        var pathLabel = new Label { Left = 18, Top = 16, Width = 480, Text = "死亡后打开的应用软件路径（.exe，支持直接粘贴路径或点击浏览）" };
        var pathBox = new TextBox { Left = 18, Top = 42, Width = 390, Text = currentPath, PlaceholderText = @"C:\Path\To\App.exe" };
        var browse = new Button { Text = "浏览…", Left = 416, Top = 40, Width = 86, Height = 27 };

        var argsLabel = new Label { Left = 18, Top = 82, Width = 480, Text = "启动参数（可选，通常留空）" };
        var argsBox = new TextBox { Left = 18, Top = 106, Width = 484, Text = currentArgs, PlaceholderText = "可留空，按需填写命令行参数" };

        var closeCheck = new CheckBox
        {
            Left = 18,
            Top = 146,
            Width = 484,
            Checked = currentClose,
            Text = "返回游戏时尝试关闭该应用（未勾选则仅最小化，避免丢失未保存内容）"
        };

        var note = new Label { Left = 18, Top = 180, Width = 484, Height = 24, Text = "若该应用已在运行，会优先直接切到它的窗口，避免重复多开。" };
        var save = new Button { Text = "保存并使用", Left = 290, Top = 218, Width = 112, Height = 30 };
        var cancel = new Button { Text = "取消", DialogResult = DialogResult.Cancel, Left = 412, Top = 218, Width = 90, Height = 30 };

        browse.Click += (_, _) =>
        {
            using var picker = new OpenFileDialog
            {
                Title = "选择死亡后打开的应用软件",
                Filter = "应用程序 (*.exe)|*.exe|所有文件 (*.*)|*.*",
                DereferenceLinks = true,
                CheckFileExists = true
            };
            var existing = NormalizeAppPath(pathBox.Text);
            if (existing != null && Directory.Exists(Path.GetDirectoryName(existing)))
                picker.InitialDirectory = Path.GetDirectoryName(existing);
            if (picker.ShowDialog(dialog) == DialogResult.OK)
                pathBox.Text = picker.FileName;
        };

        save.Click += (_, _) =>
        {
            var normalized = NormalizeAppPath(pathBox.Text);
            if (normalized == null)
            {
                note.ForeColor = Color.Firebrick;
                note.Text = "请输入有效的本机 .exe 应用程序完整路径。";
                return;
            }
            if (!File.Exists(normalized))
            {
                note.ForeColor = Color.Firebrick;
                note.Text = "找不到该文件，请检查路径是否正确。";
                return;
            }
            if (argsBox.Text.Length > 2048 || argsBox.Text.Any(char.IsControl))
            {
                note.ForeColor = Color.Firebrick;
                note.Text = "启动参数包含非法控制字符或长度超限。";
                return;
            }
            dialog.DialogResult = DialogResult.OK;
        };

        dialog.Controls.AddRange([pathLabel, pathBox, browse, argsLabel, argsBox, closeCheck, note, save, cancel]);
        dialog.AcceptButton = save;
        dialog.CancelButton = cancel;
        dialog.Shown += (_, _) => { pathBox.Focus(); pathBox.SelectAll(); };

        if (dialog.ShowDialog() != DialogResult.OK) return null;
        return (NormalizeAppPath(pathBox.Text)!, NormalizeAppArgs(argsBox.Text), closeCheck.Checked);
    }
}
