using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.Win32;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace GameBreak;

internal static class Integration
{
    public const string FileName = "gamestate_integration_cs2bili.cfg";
    public const int Port = 38730;
    public const string Route = "/cs2bili";

    public static string? Locate()
    {
        var root = Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string;
        if (string.IsNullOrWhiteSpace(root)) return null;
        var libraries = new List<string> { root };
        var vdf = Path.Combine(root, "steamapps", "libraryfolders.vdf");
        if (File.Exists(vdf))
            foreach (Match m in Regex.Matches(File.ReadAllText(vdf), @"""path""\s+""([^""]+)"""))
                libraries.Add(m.Groups[1].Value.Replace(@"\\", @"\"));
        foreach (var library in libraries)
        {
            var game = Path.Combine(library, "steamapps", "common", "Counter-Strike Global Offensive", "game");
            var cfg = Path.Combine(game, "csgo", "cfg");
            if (Directory.Exists(cfg) && File.Exists(Path.Combine(game, "bin", "win64", "cs2.exe")))
                return Path.GetFullPath(cfg);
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
            var existing = Regex.Match(contents, @"""token""\s+""([0-9A-F]{32})""").Groups[1].Value;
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

    public static IWebHost Listen(string token, Action<Snapshot> receive, int port = Port)
    {
        var server = new WebHostBuilder().UseKestrel(k =>
        {
            k.Listen(IPAddress.Loopback, port);
            k.Limits.MaxRequestBodySize = 128 * 1024;
            k.AddServerHeader = false;
        }).Configure(app => app.Run(async ctx =>
        {
            var req = ctx.Request;
            if (HttpMethods.IsGet(req.Method) && req.Path.StartsWithSegments("/open"))
            {
                await BrowserWindow.Landing(ctx);
                return;
            }
            if (req.Path != Route || !HttpMethods.IsPost(req.Method))
            {
                ctx.Response.StatusCode = 404;
                return;
            }
            Snapshot? data;
            try
            {
                data = await JsonSerializer.DeserializeAsync<Snapshot>(req.Body, Snapshot.Json, ctx.RequestAborted);
            }
            catch (JsonException)
            {
                ctx.Response.StatusCode = 400;
                return;
            }
            if (data?.Auth?.Token != token)
            {
                ctx.Response.StatusCode = 403;
                return;
            }
            receive(data);
            ctx.Response.StatusCode = 200;
        })).Build();
        server.Start();
        return server;
    }
}
