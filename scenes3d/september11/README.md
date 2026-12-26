# 九月十一日 · September 11, 2001

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[历史重建](https://langyousaikyo.top/?category=three&section=%E5%8E%86%E5%8F%B2%E9%87%8D%E5%BB%BA#works)　[作品页](https://langyousaikyo.top/#work/september11)　[在线体验](https://play.langyousaikyo.top/september11/)

**本地入口**　`index.html`
<!-- /archive-nav -->

从哈德逊河望向曼哈顿下城，以 112 秒重演纽约当地时间 08:30 至 10:30 的两个小时。画面包含飞机撞击、火灾与楼宇倒塌。打开时停在清晨，默认静音，按空格或点播放开始。

![哈德逊河岸的双塔与渡轮](preview.jpg)

## 离线观看

双击 [index.html](index.html) 即可运行。可以单独复制这个文件，用开启硬件加速的新版 Edge 或 Chrome 打开。仅手动打开外部史料链接时需要网络。

| 操作 | 鼠标或触屏 | 键盘 |
| --- | --- | --- |
| 播放、暂停、片尾重播 | 左下角播放键 | 空格 |
| 切换章节 | 选择时间标记或左右箭头 | 1–8 或左右键 |
| 调整进度 | 拖动时间轴 | 聚焦滑块后使用方向键 |
| 调整速度 | 点击倍速，在 1、1.5、2 和 0.5 倍之间循环 | |
| 切换机位 | 右上角相机菜单 | C |
| 环视与推拉 | 拖动，滚轮或双指缩放 | |
| 恢复当前机位 | 双击画面或菜单内重置 | R |
| 环境声、隐藏界面、全屏 | 扬声器、眼睛、全屏按钮 | M、H、F |
| 史料与说明 | 书本按钮 | I 打开，Esc 关闭 |

河岸全景适合从头观看。双塔近景可以观察立面与设备层，高空远眺展示滨水建筑群，塔顶俯瞰可以查看天线支架、屋顶机组和南塔观景台。镜头在各自机位附近旋转，不支持进入建筑内部。

![塔顶俯瞰，北塔广播天线和南塔观景台](rooftops.jpg)

## 时间与重建范围

时间采用美国东部夏令时间（EDT）。六个事件节点按[国家九一一纪念馆与博物馆的纪念顺序](https://www.911memorial.org/plan-your-own-911-anniversary-observance)标注到分钟。08:30 和 10:30 为开场及尾声。各段时长经过压缩，撞击和倒塌镜头会短暂停留在事件发生的那一分钟。

| 当地时间 | 事件 | 呈现 |
| --- | --- | --- |
| 08:46 | 美国航空 11 号航班撞入北塔 | 纽约三维场景 |
| 09:03 | 联合航空 175 号航班撞入南塔 | 纽约三维场景 |
| 09:37 | 美国航空 77 号航班撞入五角大楼 | 同期字幕 |
| 09:59 | 南塔倒塌 | 纽约三维场景 |
| 10:03 | 联合航空 93 号航班在宾夕法尼亚州坠毁 | 同期字幕 |
| 10:28 | 北塔倒塌 | 纽约三维场景 |

事件叙述参考[纪念馆时间线](https://timeline.911memorial.org/timeline/10681)和[历史背景资料](https://911memorial.org/sites/default/files/inline-files/2023%20Backgrounder.pdf#page=9)。全程保持纽约视角。建筑周边布局、飞行姿态、烟火、碎片和倒塌为程序化示意，环境声由浏览器即时合成。作品未使用灾难现场影像、录音或受害者肖像，不能用于工程分析或现场取证。

## 建模与开发

双塔屋面分别为 417 和 415 米，北塔另有约 110 米的广播天线，参照 [NIST 建筑资料](https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=101194)。按[外墙结构资料](https://www.nist.gov/system/files/documents/2017/05/09/WTC_total__rept.pdf)在每面布置 59 根独立建模的竖柱，另有倒角、底部分叉柱和设备层百叶。屋面细节和周围街区是近似模型。四座世界金融中心大楼的屋冠与中间的冬园参考[建筑资料](https://wirednewyork.com/wfc/)。

开发入口为 [shell.html](shell.html)。[manhattan.js](js/manhattan.js) 合并建筑网格，[optics.js](js/optics.js) 处理外墙、光影、空气透视和河面。[timeline.js](js/timeline.js) 将播放秒数映射到当地时间，[motion.js](js/motion.js) 按播放位置重算飞机、渡轮、烟尘和倒塌状态。[view.js](js/view.js)、[sound.js](js/sound.js) 和 [ui.js](js/ui.js) 分别管理镜头与渲染、环境音、界面与输入。

在仓库根目录用 Node.js 18 或更新版本构建和测试。核心测试包含 35 项断言，覆盖事件顺序、倒带、模型几何、粒子可复现性和独立页面构建。

```sh
node scenes3d/september11/build.js
npm test -- september11
```

使用网站项目已安装的 Playwright 依赖和本机 Edge 执行离线浏览器验收。在仓库根目录运行以下 PowerShell 命令。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node scenes3d/september11/test/browser.js
```

本地 Three.js 和构建器沿用同仓库的云山巨城项目。[Three.js MIT 许可](vendor/three-LICENSE.txt) 已随单文件入口保留。
