# GameBreak · 游戏间歇助手

<!-- archive-nav -->
[总目录](../../README.md)　[开发工具](../README.md)　[游戏辅助](https://langyousaikyo.top/?category=tools&section=%E6%B8%B8%E6%88%8F%E8%BE%85%E5%8A%A9#works)　[作品页](https://langyousaikyo.top/#work/gameBreak)

**本地入口**　`GameBreak-Setup.exe`
<!-- /archive-nav -->

游戏角色死亡后，用本机 Microsoft Edge 打开选定网页，或切换到自定义路径的本地应用软件。回到游戏时，程序会关闭它打开的网页（或最小化/关闭所选应用），同时尝试把原游戏窗口切回前台。

## 安装和使用

在 Windows 10 2004 或更新的 x64 系统上，双击 **GameBreak-Setup.exe**，选择“立即安装”。默认目录为 %LOCALAPPDATA%\Programs\GameBreak。“自定义安装”可以更改目录，设置桌面、开始菜单快捷方式和安装后启动。安装包内含 .NET 8 桌面运行环境，使用网页功能需有 Microsoft Edge。

安装界面沿用 CKS-WMS 模板。安装和点击“立即体验”时，附加勾选项会在桌面生成对应名称的 .txt 提醒文件。已有同名文件会被保留。

1. 点击“立即体验”，或双击 **GameBreak.exe**。默认启用三个游戏，默认站点为哔哩哔哩。程序不设置开机自启。
2. 左键或右键点击任务栏通知区域中的 **GameBreak** 图标。图标可能在向上箭头里。
3. 打开 **死亡后打开** 菜单：
   - **网页模式**：选择 **哔哩哔哩**、**抖音** 或 **设置自定义网址…**。可填完整 HTTP 或 HTTPS 网址，也可直接输入域名。
   - **应用软件模式**：选择 **选择应用软件…**，浏览或输入本机 `.exe` 完整路径，可选填写启动参数，并决定返回游戏时是**仅最小化**（默认，避免丢失未保存内容）还是**尝试关闭该应用**。若该应用已在运行，会优先直接切到现有窗口，避免重复多开。
   - 保存后从下次切换起生效；在预设站点、自定义网址和应用软件之间切换时，各自配置都会保留。
4. 在 **启用游戏** 中勾选要使用的游戏。无畏契约与 PUBG 推荐使用 **无边框窗口**，游戏切到后台时应保持渲染，不能最小化。若启动时未检测到 CS2，可在菜单中点击 **重新检测 CS2 配置**。
5. 启动游戏。若首次运行时 CS2 已经打开，请重启 CS2 加载配置。三个游戏、Edge 及自定义应用建议都使用普通权限运行。

**Ctrl + Alt + F9** 可手动切换。在已启用的游戏前台按一次打开目标网页或应用，再按一次收起/关闭并返回原游戏。若快捷键被占用，托盘菜单会显示提示。也可在菜单中选择 **关闭网页并返回游戏**（应用模式下显示为 **收起/关闭应用并返回游戏**）。暂停自动切换、禁用当前游戏或退出程序时会尝试收起或关闭本次目标。

## 自动切换时机

| 游戏 | 打开网页 | 关闭网页并切回 |
| --- | --- | --- |
| CS2 | 回合制比赛中本人的血量归零或累计死亡数增加 | 下一回合冻结购买阶段，或错过冻结阶段后识别到新回合 |
| 无畏契约（实验性） | 连续识别到战斗报告（或造成/受到伤害面板）、观战提示；自动避开死斗重生与暮蝶自复活窗口 | 识别到购买/选购阶段、按 B 打开商店、攻防互换、加时赛、复活提示或比赛结束 |
| PUBG（实验性） | 组队模式连续识别到本人被淘汰或观战队友提示；倒地、等待救援或使用自救型除颤器时不触发 | 识别到全队结算（大吉大利/下次好运/离开比赛）、真正登机跳伞/重返战场或新局倒计时（蓝色晶片登记后仍等待飞机时不提前切回） |

如果淘汰时就显示全队/单排结算，优先处理结算，避免刚打开网页或应用就关掉。识别时会自动过滤左下角聊天框（无畏契约）和右上角击杀播报区域以减少误判。不会自动开始新一局、退出对局或发出游戏按键。

## 识别与限制

- CS2 读取 Game State Integration 数据。程序兼容旧版 CS2Bili 的配置和本地端口。自动定位 Steam 目录，首次启动时在游戏的 game\csgo\cfg 中新增 gamestate_integration_cs2bili.cfg。没有找到 CS2 时仍可使用其他游戏。
- 无畏契约和 PUBG 分别匹配 VALORANT-Win64-Shipping.exe 和 TslGame.exe。程序通过 Windows Graphics Capture 捕获对应游戏窗口，用 Windows OCR 在本机识别提示。系统可能显示捕获边框。程序不保存截图或识别文本，不上传画面，不注入游戏进程，也不读取游戏内存。
- 两款游戏的识别规则按简体中文界面设计，兼容部分英文提示。已用模拟窗口验证。画质、语言、界面改版、观战模式、聊天内容、独占全屏或后台画面停止更新都可能引起误判或漏判。未在真实对局中验证。遇到问题可按快捷键返回，或取消勾选该游戏。
- 程序使用 Edge 最近使用的个人资料。登录状态以这份资料为准。新窗口短暂显示本地中转页，用来识别本次创建的窗口。
- 专用窗口的初始标签及能根据标题识别为同站点的标签会被关闭。请勿将重要页面移入专用窗口，也不要在初始标签中编辑未保存的内容。自定义站点另开的标签、拖到其他窗口的页面、关闭确认弹窗或 Edge 接口变化可能导致视频继续播放。可从托盘重试并检查浏览器。
- Windows 可能限制前台切换。若切换失败，请使用 Alt + Tab。识别不到文字时，检查游戏是否仍在渲染、是否启用了无边框窗口，以及 Windows 是否已安装中文 OCR。
- 站点、应用路径与游戏选择保存在 %LOCALAPPDATA%\GameBreak\settings.json。网址与路径以明文保存在本机，避免填写带有凭据或访问令牌的链接或参数。本地服务只监听 127.0.0.1:38730，CS2 请求由随机令牌（常量时间校验）验证。

## 退出与卸载

普通退出保留设置和 CS2 配置。若需清除 CS2 配置，先在托盘选择 **移除 CS2 配置并退出**。安装版可在 Windows 的“已安装的应用”里卸载，也可运行安装目录的 **Uninstall.exe**。卸载保留个人设置和自行添加的文件，并自动清理临时卸载副本。新旧版不能同时运行。

## 构建与测试

编译需要 .NET SDK 8 或更高版本和 Windows 自带的 .NET Framework 4.x 编译器。下列第一条命令在项目根目录生成独立安装包，第二条命令生成仅依赖 .NET 8 桌面运行时的便携版（不再依赖 ASP.NET Core 或 WPF 运行时）。安装向导窗体和按钮适配自本机提供的 CKS-WMS 安装程序，图标和插画由 installer/Art.cs 生成。

~~~powershell
.\installer\build.ps1
dotnet publish .\src\GameBreak.csproj -c Release -o .\release
dotnet run --project .\tests\Checks.csproj
~~~

退出托盘程序后执行打包自检。使用临时配置，不写入游戏目录，退出码 0 表示成功。

~~~powershell
(Start-Process .\GameBreak.exe -ArgumentList '--check' -WindowStyle Hidden -Wait -PassThru).ExitCode
~~~

以下测试分别启动模拟游戏窗口，验证遮挡时的文字识别。

~~~powershell
dotnet run --project .\tests\Checks.csproj -- --switch --ocr
dotnet run --project .\tests\Checks.csproj -- --switch --ocr --pubg
~~~

以下可选测试会真实打开本机 Edge，分别使用本地测试网页、哔哩哔哩和抖音。每条命令测试一个站点。

~~~powershell
dotnet run --project .\tests\Checks.csproj -- --edge --switch --custom
dotnet run --project .\tests\Checks.csproj -- --edge --switch
dotnet run --project .\tests\Checks.csproj -- --edge --switch --douyin
~~~
