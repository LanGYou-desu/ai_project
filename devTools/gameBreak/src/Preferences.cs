using System.Text.Json;

namespace GameBreak;

internal enum Game { CS2, Valorant, PUBG }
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
    public string Url { get; init; } = Bili;
    public string Custom { get; init; } = "";
    public Game[] Enabled { get; init; } = Enum.GetValues<Game>();
    public string Label => Url switch { Bili => "哔哩哔哩", Douyin => "抖音", _ => new Uri(Url).Host };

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

    public static Preferences Load(string? settingsPath = null)
    {
        var path = settingsPath ?? FilePath;
        if (!File.Exists(path)) return new();
        try
        {
            var p = JsonSerializer.Deserialize<Preferences>(File.ReadAllText(path));
            if (p != null) return p with { Url = Normalize(p.Url) ?? Bili, Custom = Normalize(p.Custom) ?? "",
                Enabled = p.Enabled?.Where(g => Enum.IsDefined(g)).Distinct().ToArray() ?? Enum.GetValues<Game>() };
        }
        catch (Exception e) when (e is JsonException or IOException or UnauthorizedAccessException) { }
        return new();
    }

    public void Save(string? settingsPath = null)
    {
        var path = settingsPath ?? FilePath;
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path + ".tmp", JsonSerializer.Serialize(this, new JsonSerializerOptions { WriteIndented = true }));
        File.Move(path + ".tmp", path, true);
    }

    public static string? AskUrl(string current)
    {
        using var dialog = new Form
        {
            Text = "GameBreak · 自定义站点", ClientSize = new Size(490, 168),
            FormBorderStyle = FormBorderStyle.FixedDialog, MaximizeBox = false, MinimizeBox = false,
            StartPosition = FormStartPosition.CenterScreen, AutoScaleMode = AutoScaleMode.Dpi
        };
        var box = new TextBox { Left = 18, Top = 45, Width = 454, Text = current, PlaceholderText = "https://example.com/" };
        var note = new Label { Left = 18, Top = 81, Width = 454, Text = "网址保存在本机。请勿填写包含登录凭据的链接。" };
        var save = new Button { Text = "保存并使用", Left = 260, Top = 120, Width = 112, Height = 30 };
        var cancel = new Button { Text = "取消", DialogResult = DialogResult.Cancel, Left = 382, Top = 120, Width = 90, Height = 30 };
        dialog.Controls.AddRange([box, new Label { Left = 18, Top = 16, Width = 450, Text = "死亡后打开的网址（下次打开网页时生效）" }, note, save, cancel]);
        dialog.AcceptButton = save;
        dialog.CancelButton = cancel;
        save.Click += (_, _) =>
        {
            if (Normalize(box.Text) != null) dialog.DialogResult = DialogResult.OK;
            else { note.ForeColor = Color.Firebrick; note.Text = "请输入有效的 HTTP 或 HTTPS 网址。"; }
        };
        return dialog.ShowDialog() == DialogResult.OK ? Normalize(box.Text) : null;
    }
}
