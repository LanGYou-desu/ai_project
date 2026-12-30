using Microsoft.AspNetCore.Hosting;

namespace GameBreak;

internal static class Program
{
    [STAThread]
    private static int Main(string[] args)
    {
        ApplicationConfiguration.Initialize();
        using var single = new Mutex(true, @"Local\CS2Bili_38730", out var first);
        if (!first)
        {
            if (args is ["--check"]) return 1;
            MessageBox.Show("程序已在运行，请在任务栏托盘中查看。", "GameBreak");
            return 1;
        }
        try
        {
            if (args is ["--check"]) return Check();
            using var tray = new Tray(Integration.Locate());
            Application.Run(tray);
            return 0;
        }
        catch (Exception ex)
        {
            if (args is not ["--check"])
                MessageBox.Show(ex.GetBaseException().Message, "GameBreak 启动失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    // Exercise the packaged WinForms app and HTTP endpoint without changing CS2.
    private static int Check()
    {
        var dir = Directory.CreateTempSubdirectory("GameBreak-");
        try
        {
            using var tray = new Tray(dir.FullName, quiet: true);
            using var timer = new System.Windows.Forms.Timer { Interval = 100 };
            int code = 1;
            timer.Tick += async (_, _) =>
            {
                timer.Stop();
                try
                {
                    using var client = new HttpClient { Timeout = TimeSpan.FromSeconds(3) };
                    var (token, _) = Integration.Install(dir.FullName);
                    using var payload = new StringContent($$"""{"auth":{"token":"{{token}}"} }""");
                    using var response = await client.PostAsync($"http://127.0.0.1:{Integration.Port}{Integration.Route}", payload);
                    if (response.IsSuccessStatusCode && File.Exists(Edge.LaunchInfo(Preferences.Bili).FileName))
                        code = 0;
                }
                catch (Exception) { code = 1; }
                finally { tray.ExitThread(); }
            };
            timer.Start();
            Application.Run(tray);
            return code;
        }
        finally
        {
            File.Delete(Path.Combine(dir.FullName, Integration.FileName));
            dir.Delete();
        }
    }
}
