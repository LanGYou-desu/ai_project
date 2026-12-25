# 山线慢车 · Alpine Loop

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/alpineLoop)　[在线体验](https://play.langyousaikyo.top/alpineLoop/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一列四节红色小火车，绕湖一圈约两分钟。从松湾大桥出发，经过花溪小镇的站台、雪岭湖边的木屋和风车原的麦田，再回到桥上。

![松湾大桥](preview.jpg)

## 乘车

解压整个目录，双击 [index.html](index.html)。使用支持 WebGL 的浏览器，推荐开启硬件加速。无需安装依赖或启动本地服务器，运行期间无需联网。

| 操作 | 效果 |
| --- | --- |
| 点底部景点或按 1–4 | 跳到对应位置并恢复默认构图 |
| 播放按钮或空格 | 暂停或继续整座场景 |
| 点倍速 | 在 1×、2×、0.5× 间循环 |
| 右下角机位菜单或 C | 随车航拍、靠窗座位、司机视角、沿线定机、自动运镜 |
| 拖动、滚轮或双指、双击 | 环顾、缩放、还原。拖动或缩放可接管自动运镜 |
| 太阳图标或 T | 晴昼、落日、星夜 |
| 相机图标或 P | 暂停取景，选择原图或带景点印章的 PNG 明信片，关闭后恢复原来的行车状态 |
| H / Esc | 隐藏界面 / 关闭弹窗或恢复界面 |
| 问号键 | 打开乘车指南 |

![车窗视角](window.jpg)

试试在松湾大桥切到靠窗座位，等帆船经过窗台。再按 2 和 T，看傍晚亮起灯的花溪小镇。

![花溪小镇的落日](sunset.jpg)

## 代码结构

- `js/line.js` 用四段直线和四段相切圆弧描述环线。轨枕、轮轴、机位共用同一里程坐标，半径 28 米，全长约 496 米。
- `js/scenery.js` 用固定随机种子生成地貌，用 Three.js 实例化网格分区绘制方块。风车、船、热气球和雪花使用同一场景时钟。
- `js/train.js` 根据每节车厢两组轮轴的位置计算车体中心与朝向。
- `js/cabin.js` 用独立正交相机渲染车窗、橘猫和驾驶台。
- `js/ride.js` 管理透视相机、阴影、天空、灯光和列车运行。
- `js/main.js` 和 `css/style.css` 管理交互、横竖屏布局与明信片排版。图片直接在浏览器内生成。
- `vendor/` 随附 Three.js r160 及 [MIT 许可](vendor/three-LICENSE.txt)。

## 验证

项目目录运行 `node test/run.js`，或在仓库根目录运行 `npm test -- alpineLoop`。共 19 项，覆盖线路几何、里程、运镜、体素数据、车厢与光照。

浏览器测试可选，需测试环境提供 `playwright-core` 和 Edge。运行 `node test/browser.js`，也可用环境变量 `BROWSER_CHANNEL=chrome` 指定 Chrome。测试断网加载、交互、两种 PNG 下载、四种移动视口，以及沿线 192 帧的画面取样。画面取样检查大面积纯色遮挡，不能排除每一帧的局部穿模。

## 灵感

多机位旅行和自动运镜参考 [The Golden Line](https://github.com/StarKnightt/golden-line)，随车观景参考 [Coast](https://github.com/invertedworld/coast)。环湖线路、体素场景、列车、车内陈设、界面与明信片均为本项目独立设计实现。
