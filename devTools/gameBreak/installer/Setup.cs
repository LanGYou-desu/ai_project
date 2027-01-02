using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace GameBreakSetup
{
    static class InstallEngine
    {
        public static void Install(string target, bool desktop, bool menu, Action<int,string> progress)
        {
            var job = new global::Install { Dir = target, Desktop = desktop, Menu = menu };
            job.Apply(progress);
        }
        public static void CreateOptionalMarkerFiles(string[] names)
        {
            string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            if (!Directory.Exists(desktop)) return;
            foreach (var name in names)
            {
                try
                {
                    using (var file = new FileStream(Path.Combine(desktop, name+".txt"), FileMode.CreateNew, FileAccess.Write))
                    using (var writer = new StreamWriter(file, Encoding.UTF8))
                        writer.WriteLine("您刚刚在安装时未取消勾选「"+name+"」。");
                }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
        }
        public static void LaunchApp(string dir)
        {
            if (!Engine.Busy()) Engine.Run(dir);
        }
    }

    static class Program
    {
        [DllImport("user32.dll")] static extern bool SetProcessDPIAware();

        [STAThread]
        static int Main(string[] args)
        {
            bool silent = false;
            foreach (var arg in args)
                if (Engine.Same(arg, "/S") || Engine.Same(arg, "-S") || Engine.Same(arg, "--silent")) silent=true;
            try
            {
                using (var guard = new Mutex(false, @"Local\GameBreakSetup"))
                {
                    if (!guard.WaitOne(0)) throw new IOException("另一个安装程序正在运行。");
                    SetProcessDPIAware();
                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);
                    var job = new Install();
                    foreach (var arg in args)
                    {
                        if (arg.StartsWith("/D=",StringComparison.OrdinalIgnoreCase)) job.Dir = arg.Substring(3);
                        if (Engine.Same(arg,"/NOLINK")) job.Desktop = job.Menu = false;
                        if (Engine.Same(arg,"/RUN")) job.Run = true;
                    }
                    if (silent)
                    {
                        job.Apply(delegate { });
                        if (job.Run) InstallEngine.LaunchApp(job.Dir);
                    }
                    else using (var window = new InstallerForm(job.Dir, job.Desktop, job.Menu)) Application.Run(window);
                    return 0;
                }
            }
            catch (Exception e)
            {
                if (!silent) MessageBox.Show(e.Message,"GameBreak",MessageBoxButtons.OK,MessageBoxIcon.Error);
                return 1;
            }
        }
    }
}
