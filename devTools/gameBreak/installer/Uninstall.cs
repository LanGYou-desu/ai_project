using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class Uninstall
{
    static void DeleteWithRetry(string path)
    {
        for(int i=0;i<10;i++)
        {
            if(!File.Exists(path)) return;
            try { File.Delete(path); return; }
            catch(IOException) { if(i==9) throw; Thread.Sleep(100); }
            catch(UnauthorizedAccessException) { if(i==9) throw; Thread.Sleep(100); }
        }
    }

    static void ScheduleSelfDelete(string path)
    {
        try
        {
            var psi=new ProcessStartInfo("cmd.exe","/c ping -n 2 127.0.0.1 >nul & del /f /q \""+path+"\"")
            {
                WorkingDirectory=Path.GetTempPath(),
                UseShellExecute=false,
                CreateNoWindow=true,
                WindowStyle=ProcessWindowStyle.Hidden
            };
            Process.Start(psi);
        }
        catch { }
    }

    [STAThread]
    static int Main(string[] args)
    {
        bool silent=Array.Exists(args,x=>Engine.Same(x,"/S"));
        bool isTempWorker=false;
        try
        {
            var dir=Engine.Registered;
            if(!Engine.Ours(dir))throw new IOException("找不到有效的 GameBreak 安装记录。");
            var installed=Path.Combine(dir,Engine.Files[1]);
            if(Engine.Same(Application.ExecutablePath,installed))
            {
                if(Engine.Busy())throw new IOException("请先从系统托盘退出 GameBreak，再卸载。");
                if(!silent && MessageBox.Show("确定卸载 GameBreak 吗？\n\n将移除程序和快捷方式，保留个人设置及 CS2 配置。\n如需移除 CS2 配置，请先使用托盘菜单中的“移除 CS2 配置并退出”。",
                    "卸载 GameBreak",MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)return 0;
                var temp=Path.Combine(Path.GetTempPath(),"GameBreak-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(installed,temp,false);
                Process.Start(new ProcessStartInfo(temp,"/finish "+Process.GetCurrentProcess().Id+(silent?" /S":""))
                    {WorkingDirectory=Path.GetTempPath(),UseShellExecute=false});
                return 0;
            }
            if(args.Length<2 || args[0]!="/finish")return 2;
            isTempWorker=true;
            try { using(var p=Process.GetProcessById(int.Parse(args[1])))p.WaitForExit(5000); }
            catch(ArgumentException){}
            using(var mutex=new Mutex(false,@"Local\GameBreakSetup"))
            {
                if(!mutex.WaitOne(0) || Engine.Busy()) throw new IOException("程序仍在运行，请退出后重试。");
                if(!Engine.Same(dir,Engine.Registered) || !Engine.Ours(dir))return 2;
                string app=Path.Combine(dir,Engine.Files[0]);
                Engine.Shortcut(Engine.Desktop,app,false);
                Engine.Shortcut(Engine.Menu,app,false);
                foreach(string name in Engine.Files)DeleteWithRetry(Path.Combine(dir,name));
                Registry.CurrentUser.DeleteSubKey(Engine.Key,false);
                try{Directory.Delete(dir);}catch(IOException){}
            }
            if(!silent)MessageBox.Show("GameBreak 已卸载。","GameBreak",MessageBoxButtons.OK,MessageBoxIcon.Information);
            return 0;
        }
        catch(Exception e)
        {
            if(!silent)MessageBox.Show(e.Message,"卸载失败",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            return 1;
        }
        finally
        {
            if(isTempWorker) ScheduleSelfDelete(Application.ExecutablePath);
        }
    }
}
