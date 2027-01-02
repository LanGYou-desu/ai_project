using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

using Microsoft.Win32;

[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: AssemblyProduct("GameBreak 游戏间歇助手")]
[assembly: AssemblyTitle("GameBreak 游戏间歇助手安装向导")]

static class Engine
{
    internal const string Name="GameBreak 游戏间歇助手";
    internal const string Key=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\GameBreak";
    internal const string Marker=".gamebreak-install";
    internal const string Id="GameBreak/F33B35BA-1D16-45AB-85ED-CA14B8958964";
    internal static string Local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);

    internal static string Desktop=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),Name+".lnk");
    internal static string Menu=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),Name+".lnk");
    internal static readonly string[] Files={"GameBreak.exe","Uninstall.exe","README.md",Marker};
    internal static string Registered
    {
        get { return (string)Registry.GetValue(@"HKEY_CURRENT_USER\"+Key,"InstallLocation",null); }
    }
    internal static bool Ours(string path)
    {
        if(string.IsNullOrEmpty(path))return false;
        string file=Path.Combine(path,Marker);
        return File.Exists(file) && File.ReadAllText(file)==Id;
    }
    internal static bool Same(string a,string b)
    {
        return string.Equals(a,b,StringComparison.OrdinalIgnoreCase);
    }
    internal static bool Busy()
    {
        Mutex m;
        if(!Mutex.TryOpenExisting(@"Local\CS2Bili_38730",out m))return false;
        m.Dispose();return true;
    }
    internal static void Shortcut(string link,string dest,bool create)
    {
        if(!create && !File.Exists(link)) return;
        object shellObj=null, shortcutObj=null;
        try
        {
            shellObj=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell",true));
            dynamic shell=shellObj;
            shortcutObj=shell.CreateShortcut(link);
            dynamic shortcut=shortcutObj;
            if(File.Exists(link) && !Same((string)shortcut.TargetPath,dest))
            {
                if(!create)return;
                throw new IOException("同名快捷方式已存在，请先改名。\n"+link);
            }
            if(!create){File.Delete(link);return;}
            shortcut.TargetPath=dest;
            shortcut.IconLocation=dest+",0";
            shortcut.Description=Name;
            shortcut.WorkingDirectory=Path.GetDirectoryName(dest);
            shortcut.Save();
        }
        finally
        {
            if(shortcutObj!=null && Marshal.IsComObject(shortcutObj)) Marshal.FinalReleaseComObject(shortcutObj);
            if(shellObj!=null && Marshal.IsComObject(shellObj)) Marshal.FinalReleaseComObject(shellObj);
        }
    }
    internal static void Run(string dir)
    {
        Process.Start(new ProcessStartInfo(Path.Combine(dir,Files[0])) { WorkingDirectory=dir });
    }
}

#if !REMOVE
sealed class Install
{
    internal string Dir;
    internal bool Desktop=true, Menu=true, Run=false;
    internal Install()
    {
        var old=Engine.Registered;
        Dir=Engine.Ours(old)?old:Path.Combine(Engine.Local,"Programs","GameBreak");
        if(Engine.Ours(old))
        {
            Desktop=File.Exists(Engine.Desktop);
            Menu=File.Exists(Engine.Menu);
        }
    }
    internal void Validate()
    {
        var value=Dir.Trim();
        if(value.Length<4 || !Path.IsPathRooted(value) || value[1]!=':' || value[2]!='\\' ||
            value.Substring(2).Contains(":")) throw new IOException("请选择本机磁盘上的独立安装目录。");
        Dir=Path.GetFullPath(value).TrimEnd('\\');
        if(Dir.Length<4 || Dir.Length>210 || Dir.EndsWith(".") || Dir.EndsWith(" "))
            throw new IOException("请选择有效的安装目录。");
        if(Engine.Busy())throw new IOException("请先从系统托盘退出 GameBreak 或 CS2Bili，再重试。");
        var old=Engine.Registered;
        if(Engine.Ours(old) && !Engine.Same(old,Dir))throw new IOException("已安装在其他位置。请在原目录更新，或先卸载。\n"+old);
        if(File.Exists(Dir) || (Directory.Exists(Dir) && Directory.GetFileSystemEntries(Dir).Length!=0 &&
             !(Engine.Ours(Dir) && Engine.Same(Dir,old))))
            throw new IOException("该目录已有其他文件。请选择空目录，或新建一个 GameBreak 文件夹。");

    }
    static void Extract(string name,string target,int start,int end,Action<int,string> report)
    {
        using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var output=new FileStream(target,FileMode.CreateNew,FileAccess.Write))
        {
            if(s==null)throw new IOException("安装包缺少文件："+name);
            var buffer=new byte[1024*512];
            int n,previous=-1;
            while((n=s.Read(buffer,0,buffer.Length))!=0)
            {
                output.Write(buffer,0,n);
                int percent=start+(int)((end-start)*s.Position/s.Length);
                if(previous!=percent)report(percent,"正在安装游戏助手与独立运行环境…");
                previous=percent;
            }
            if(output.Length==0 || output.Length!=s.Length)throw new IOException("安装包不完整。");
        }
    }
    internal void Apply(Action<int,string> report)
    {
        Validate();
        bool existed=Directory.Exists(Dir);
        var undo=new Stack<Action>();
        var stage=Path.Combine(Dir,".stage-"+Guid.NewGuid().ToString("N"));
        try
        {
            report(2,"正在检查安装目录…");
            Directory.CreateDirectory(stage);
            Extract("App",Path.Combine(stage,Engine.Files[0]),5,72,report);
            Extract("Remove",Path.Combine(stage,Engine.Files[1]),72,74,report);
            Extract("Guide",Path.Combine(stage,Engine.Files[2]),74,76,report);
            File.WriteAllText(Path.Combine(stage,Engine.Marker),Engine.Id);
            foreach(var name in Engine.Files)
            {
                string dest=Path.Combine(Dir,name);
                string backup=Path.Combine(stage,name+".bak");
                if(File.Exists(dest))
                {
                    File.Move(dest,backup);
                    undo.Push(delegate { File.Move(backup,dest); });
                }
                File.Move(Path.Combine(stage,name),dest);
                undo.Push(delegate { File.Delete(dest); });
            }
            report(87,"正在配置快捷方式…");
            string app=Path.Combine(Dir,Engine.Files[0]);
            Backup(Engine.Desktop,undo);
            Engine.Shortcut(Engine.Desktop,app,Desktop);
            Backup(Engine.Menu,undo);
            Engine.Shortcut(Engine.Menu,app,Menu);
            report(95,"正在注册卸载程序…");
            using(var key=Registry.CurrentUser.CreateSubKey(Engine.Key))
            {
                var values=new Dictionary<string,object>();
                foreach(var name in key.GetValueNames())values[name]=key.GetValue(name);
                undo.Push(delegate {
                    if(values.Count==0) Registry.CurrentUser.DeleteSubKey(Engine.Key,false);
                    else using(var old=Registry.CurrentUser.CreateSubKey(Engine.Key))
                        foreach(var item in values)old.SetValue(item.Key,item.Value);
                });
                string cmd="\""+Path.Combine(Dir,Engine.Files[1])+"\"";
                key.SetValue("DisplayName",Engine.Name);
                key.SetValue("Publisher","GameBreak");
                key.SetValue("DisplayVersion","1.0.0");
                key.SetValue("DisplayIcon",app+",0");
                key.SetValue("InstallLocation",Dir);
                key.SetValue("InstallDate",DateTime.Now.ToString("yyyyMMdd"));
                key.SetValue("UninstallString",cmd);
                key.SetValue("QuietUninstallString",cmd+" /S");
                key.SetValue("EstimatedSize",(int)(new FileInfo(app).Length/1024));
                key.SetValue("NoModify",1);key.SetValue("NoRepair",1);
            }
            undo.Clear();
            report(100,"安装完成");
        }
        catch
        {
            bool safe=true;
            while(undo.Count>0)try{undo.Pop()();}catch{safe=false;}
            if(!safe)throw new IOException("部分文件未能还原，已保留备份目录。\n"+stage);
            Clean(stage);
            if(!existed)try{Directory.Delete(Dir);}catch{}
            throw;
        }
        Clean(stage);
    }
    static void Backup(string file,Stack<Action> undo)
    {
        var bytes=File.Exists(file)?File.ReadAllBytes(file):null;
        undo.Push(delegate { if(bytes==null)File.Delete(file);else File.WriteAllBytes(file,bytes); });
    }
    static void Clean(string stage)
    {
        try
        {
            foreach(var name in Engine.Files)
            {
                File.Delete(Path.Combine(stage,name));
                File.Delete(Path.Combine(stage,name+".bak"));
            }
            Directory.Delete(stage);
        }
        catch(IOException){}
        catch(UnauthorizedAccessException){}
    }
}
#endif
