# 沉星仪 · Starfall Vault

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[叙事解谜](https://langyousaikyo.top/?category=webgames&section=%E5%8F%99%E4%BA%8B%E8%A7%A3%E8%B0%9C#works)　[作品页](https://langyousaikyo.top/#work/starfallVault)　[在线体验](https://play.langyousaikyo.top/starfallVault/)

**本地入口**　`index.html`
<!-- /archive-nav -->

1894 年，北冕号失踪后的第七夜。潮水把姐姐的沉星仪送回灯塔。还原她出海时的天空，找出礁群中的航道，决定如何回应迷雾里的求救信号。

双击 [index.html](./index.html) 即可离线游玩。推荐开启硬件加速的新版 Edge 或 Chrome，精细画质需要 WebGL 2 和浮点颜色缓冲支持。游戏是单场景机械解谜短篇，包含四道机关和一章分支抉择。通关后可重选结局。

![游戏开始画面](./preview.jpg)

## 操作

- **环视与检查**　拖动空白处旋转镜头，滚轮或左下方加减键缩放。准星键恢复初始视角，三角键切换到俯视。按 V 进入或退出观赏模式。
- **星环**　拖动圆环、轻点一格或使用侧栏箭头。红宝石指向的位置是当前读数。按 1、2、3 选环，方向键转动，确认后机盖打开。
- **机芯**　点击镶红宝石的主轮会顺时针转动，侧栏左箭头可反转。轮盘之间按日志中的规则联动。小轮是随动装饰，传动采用谜题规则，未做刚体碰撞模拟。
- **星图**　按线索点击星位。点错不会清空已发现的路线。可逐步撤回。
- **灯语**　轻点晶石发短闪，按住至少 350 毫秒发长闪。也可用两个按钮录入。
- **日志与设置**　书本图标能翻阅已发现的航海日志。每个机关最多有三级提示。菜单中可以切换画质、进入全屏或重新开始。小屏幕上任务区可以上下滚动。

首次操作后播放舱内环境声与机械音效。进度、画质和静音设置自动保存在当前浏览器的 localStorage 中。私密窗口、文件路径变化、浏览器清理或存储限制可能导致进度不可用。

![机芯近景](./interior.jpg)

## 源码与构建

- `shell.html` 和 `css/vault.css` 为分文件开发入口和界面样式。
- `js/atelier.js` 生成金属划痕、木纹、表盘、海图及环境反射。`js/model.js` 建立工作台与仪器的几何结构，控制开盖、机芯移动与灯语反馈。
- `js/renderer.js` 负责镜头、拾取、阴影、屏幕空间环境光遮蔽、景深及色调映射。
- `js/logic.js` 提供机关规则和存档校验，`js/story.js` 存放叙事和提示，`js/game.js` 处理输入、界面、声音与进度。
- `vendor/` 内的 Three.js 与改编的 RoundedBoxGeometry 按 [MIT 许可](./vendor/three-LICENSE.txt) 使用。两段非音乐音效由 Sound 生成，保存在 `audio/`。
- `index.html` 为生成的单文件发行版，已内嵌脚本、样式、许可和音频。修改源码后在本目录用 Node.js 18 或更新版本重新生成。

```sh
node build.js
node test/run.js
```

15 项自动检查覆盖全部 512 种齿轮组合、错解、撤回、两条结局、存档校验和离线包一致性。在仓库根目录也可执行 `npm test -- starfallVault`。

可选的 `node test/browser.js` 需要本地可用的 playwright-core 和 Edge。该测试在断网的浏览器上下文中打开单文件，实际拖动星环、操作齿轮、点星、长按晶石，验证结局与刷新续玩。可用 BROWSER_CHANNEL 指定已安装的 Chromium 浏览器通道。
