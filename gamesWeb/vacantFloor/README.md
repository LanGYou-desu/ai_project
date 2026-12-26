# 空层 · Vacant Floor

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[叙事解谜](https://langyousaikyo.top/?category=webgames&section=%E5%8F%99%E4%BA%8B%E8%A7%A3%E8%B0%9C#works)　[作品页](https://langyousaikyo.top/#work/vacantFloor)　[在线体验](https://play.langyousaikyo.top/vacantFloor/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一九九八年，槐荫里七号楼拆了。二十年后，你从母亲的遗物中找到一把钥匙，回到那条漏雨的走廊。墙上的寻人启事写着你的小名。

![七号楼走廊，实机画面](preview.jpg)

## 启动

用开启硬件加速的新版 Edge 或 Chrome 打开 [index.html](index.html)。只复制这一个文件就能离线游玩，无需安装依赖或启动服务器。建议戴耳机，先调低音量。游戏含突然音效、灯光闪烁与追逐，可在设置中关闭闪烁和行走晃动。

## 走出七号楼

- 第一次从七楼出发，沿走廊走到尽头，在「下楼」标志下按 E。记住房门、灯、窗户和杂物的位置。
- 再次进入走廊时，**一切如常就下楼，发现异常就原路返回**。靠近并面向门，按 E 确认。走错会退回一层。墙上永远写着七楼，左上角才是实际楼层。
- 调查停电通知、红伞和值班电话。三段记忆决定你在一楼见到什么。最后一次响铃是来电，想听旧留言请在之前调查电话。
- 两扇门都打不开时，去接 703 与 704 之间的电话。有人追来时，把手电照向她，沿走廊中间后退。靠近出发的门时可以直接按 E，不用转身。

每次新游戏会从七种环境异常中抽取三种，再加上一段固定的最后遭遇。自动保存当前楼层、异常顺序、记忆和误判次数。继续游戏从这一层入口开始。通关清除本局进度。存档只写入本地浏览器的 localStorage，禁用存储、移动文件或更换浏览器可能导致无法续玩。

## 操作

| 动作 | 键鼠 | 触屏 |
| --- | --- | --- |
| 移动 | WASD，按住 Shift 快走 | 左侧摇杆 |
| 观察 | 鼠标或方向键，Q 回头 | 拖动右侧画面 |
| 调查、开门 | E | 互动 |
| 手电开关 | F | 手电 |
| 暂停 | Esc 或 P | 右上角暂停 |

浏览器拒绝锁定鼠标时，可按住鼠标拖动视角。设置中可以调整亮度、音量和转向灵敏度。手机建议横屏。

## 开发和验证

[shell.html](shell.html) 使用分文件源码。修改后在本目录执行以下命令，使用 Node.js 18 或更新版本重新生成离线入口并运行测试。

```sh
node build.js
node test/run.js
```

在仓库根目录执行 `npm test -- vacantFloor` 也可以运行 32 项检查。另有浏览器回归测试，需本机 Edge 与 playwright-core。可在仓库根目录用 PowerShell 复用网站已装好的依赖。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node gamesWeb/vacantFloor/test/browser.js
```

浏览器测试在离线模式下使用键盘移动和互动，长距离巡查通过设置相机位置加速，检查物品、误判、读档、追逐失败、逃脱和两种结局。模拟触屏检查入口、手电、旋转屏幕和暂停，未覆盖手机真机性能。

| 模块 | 职责 |
| --- | --- |
| `js/story.js` | 事件抽取、楼层判定、存档验证、碰撞和追逐速度 |
| `js/models.js`、`js/hall.js` | 合批几何、立体道具、告示贴图、场景变化 |
| `js/world.js`、`js/light.js` | 第一人称相机、倒影渲染、手电、雨窗和雾 |
| `js/audio.js` | Web Audio 合成雨声、敲门、铃声和追逐声 |
| `js/game.js`、`css/style.css` | 输入、界面、叙事流程和本地存档 |

## 素材

标题画面与材质图集由内置 ImageGen 工具生成，见[生成提示词](assets/prompts.md)。实机走廊、人物和道具由程序构建，运行时不发起网络请求。单文件构建脚本沿用仓库中 cloudRail 的方式并加入图片内嵌。随附的 Three.js 遵循 [MIT 许可](vendor/three-LICENSE.txt)，许可文本也已嵌入离线版。
