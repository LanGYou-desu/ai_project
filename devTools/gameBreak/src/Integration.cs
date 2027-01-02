using Microsoft.Win32;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace GameBreak;

internal static partial class Integration
{
    public const string FileName = "gamestate_integration_cs2bili.cfg";
    public const int Port = 38730;
    public const string Route = "/cs2bili";

    [GeneratedRegex(@"""path""\s+""([^""]+)""")]
    private static partial Regex LibraryPathRegex();

    [GeneratedRegex(@"""token""\s+""([0-9A-F]{32})""")]
    private static partial Regex TokenRegex();

    public static string? Locate()
    {
        var roots = new[]
        {
            Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string,
            Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath", null) as string,
            Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Valve\Steam", "InstallPath", null) as string
        };

        var libraries = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var root in roots)
        {
            if (string.IsNullOrWhiteSpace(root)) continue;
            libraries.Add(root);
            var vdf = Path.Combine(root, "steamapps", "libraryfolders.vdf");
            try
            {
                if (File.Exists(vdf))
                {
                    foreach (Match m in LibraryPathRegex().Matches(File.ReadAllText(vdf)))
                        libraries.Add(m.Groups[1].Value.Replace(@"\\", @"\"));
                }
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }

        foreach (var library in libraries)
        {
            try
            {
                var game = Path.Combine(library, "steamapps", "common", "Counter-Strike Global Offensive", "game");
                var cfg = Path.Combine(game, "csgo", "cfg");
                if (Directory.Exists(cfg) && File.Exists(Path.Combine(game, "bin", "win64", "cs2.exe")))
                    return Path.GetFullPath(cfg);
            }
            catch (Exception e) when (e is IOException or UnauthorizedAccessException or ArgumentException) { }
        }
        return null;
    }

    private static string Template(string token) => $$"""
        "CS2Bili v1"
        {
            "uri"       "http://127.0.0.1:{{Port}}{{Route}}"
            "timeout"   "3.0"
            "buffer"    "0.0"
            "throttle"  "0.1"
            "heartbeat" "2.0"
            "auth"
            {
                "token" "{{token}}"
            }
            "data"
            {
                "provider"           "1"
                "map"                "1"
                "round"              "1"
                "player_id"          "1"
                "player_state"       "1"
                "player_match_stats" "1"
            }
        }
        """;

    public static (string Token, bool Created) Install(string directory)
    {
        string path = Path.Combine(directory, FileName);
        if (File.Exists(path))
        {
            var contents = File.ReadAllText(path);
            var existing = TokenRegex().Match(contents).Groups[1].Value;
            if (existing.Length != 32 || contents.ReplaceLineEndings() != Template(existing).ReplaceLineEndings())
                throw new IOException("发现内容不同的同名配置，已保留原文件。请先将它改名或移走。\n" + path);
            return (existing, false);
        }
        string token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
        using var output = new FileStream(path, FileMode.CreateNew);
        output.Write(Encoding.ASCII.GetBytes(Template(token)));
        return (token, true);
    }

    public static void Remove(string directory, string token)
    {
        string path = Path.Combine(directory, FileName);
        if (!File.Exists(path)) return;
        if (File.ReadAllText(path).ReplaceLineEndings() != Template(token).ReplaceLineEndings())
            throw new IOException("配置已被修改，未删除。\n" + path);
        File.Delete(path);
    }

    private static bool TokenEquals(string? candidate, byte[] expectedBytes)
    {
        if (string.IsNullOrEmpty(candidate)) return false;
        var candidateBytes = Encoding.UTF8.GetBytes(candidate);
        return candidateBytes.Length == expectedBytes.Length &&
            CryptographicOperations.FixedTimeEquals(candidateBytes, expectedBytes);
    }

    public static LocalServer Listen(string token, Action<Snapshot> receive, int port = Port)
    {
        var expectedToken = Encoding.UTF8.GetBytes(token);
        return new LocalServer(port, async (req, ct) =>
        {
            if (req.Method.Equals("GET", StringComparison.OrdinalIgnoreCase) &&
                req.Path.StartsWith("/open/", StringComparison.Ordinal))
            {
                return await BrowserWindow.Landing(req.Path, ct);
            }
            if (req.Path != Route || !req.Method.Equals("POST", StringComparison.OrdinalIgnoreCase))
            {
                return new LocalResponse(404);
            }
            Snapshot? data;
            try
            {
                data = JsonSerializer.Deserialize<Snapshot>(req.Body, Snapshot.Json);
            }
            catch (JsonException)
            {
                return new LocalResponse(400);
            }
            if (!TokenEquals(data?.Auth?.Token, expectedToken))
            {
                return new LocalResponse(403);
            }
            receive(data!);
            return new LocalResponse(200);
        });
    }
}
