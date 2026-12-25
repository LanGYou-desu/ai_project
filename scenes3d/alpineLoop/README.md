# 山线慢车 · Alpine Loop

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/alpineLoop)　[在线体验](https://play.langyousaikyo.top/alpineLoop/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一列四节红色小火车，绕湖一圈约两分钟。从松湾大桥出发，途经花溪小镇的站台、雪岭湖边的木屋与风车原的麦田，再回到桥上；支持多机位随车观景、昼夜切换与明信片导出。

![松湾大桥](preview.jpg)

## 快速开始

解压完整目录后，直接双击 [`index.html`](index.html) 即可离线运行。

- 无需安装依赖，无需启动本地服务器，运行期间不发起网络请求。
- 需要支持 **WebGL** 的现代浏览器，推荐开启硬件加速以获得流畅帧率。

## 操作与交互

| 操作 / 按键 | 效果 |
| --- | --- |
| 点击底部景点或按 `1–4` | 跳转至对应站点并恢复默认构图 |
| 播放按钮或 `Space` | 暂停或继续整座场景 |
| 点击倍速 | 在 `1×`、`2×`、`0.5×` 间循环切换 |
| 右下角机位菜单或 `C` | 切换随车航拍、靠窗座位、司机视角、沿线定机、自动运镜 |
| 拖动 / 滚轮或双指 / 双击 | 环顾、缩放、还原视角（拖动或缩放会接管自动运镜） |
| 太阳图标或 `T` | 在晴昼、落日、星夜之间切换 |
| 相机图标或 `P` | 暂停取景，导出原图或带景点印章的 PNG 明信片，关闭后恢复行车状态 |
| `H` / `Esc` | 隐藏界面 / 关闭弹窗或恢复界面 |
| `?` | 打开乘车指南 |

![车窗视角](window.jpg)

可以在松湾大桥切换至靠窗座位等待帆船驶过窗台，再按 `2` 和 `T` 观赏傍晚亮灯的花溪小镇。

![花溪小镇的落日](sunset.jpg)

## 场景内容与实现亮点

- **统一里程环线**：`js/line.js` 使用四段直线与四段相切圆弧描述全长约 496 米、弯道半径 28 米的闭合环线，轨枕、轮轴与沿线机位共用同一里程坐标。
- **实例化体素地貌**：`js/scenery.js` 使用固定随机种子生成环湖地形与四季景点，借助 Three.js 实例化网格分区绘制方块；风车、帆船、热气球与飘雪共享同一场景时钟。
- **双轮轴车体运动**：`js/train.js` 根据每节车厢前后两组轮轴在环线上的采样位置实时求解车体中心与朝向，过弯自然贴合轨道。
- **独立正交车厢前景**：`js/cabin.js` 以独立正交相机渲染车窗、橘猫与驾驶台，实现靠窗与司机视角的前景层次。
- **光影与明信片排版**：`js/ride.js`、`js/main.js` 与 `css/style.css` 管理透视相机、软阴影、昼夜天空、横竖屏自适应以及纯前端 PNG 明信片渲染。

## 目录结构

```text
alpineLoop/
├── index.html                # 页面入口（可离线双击打开）
├── preview.jpg               # 预览图：松湾大桥
├── window.jpg                # 预览图：车窗视角
├── sunset.jpg                # 预览图：花溪小镇落日
├── css/
│   └── style.css             # 界面与横竖屏布局样式
├── js/
│   ├── line.js               # 环线几何与里程坐标系统
│   ├── scenery.js            # 程序化体素地貌与沿线动态元素
│   ├── train.js              # 四节列车轮轴与车体姿态
│   ├── cabin.js              # 正交前景车厢（车窗、橘猫、驾驶台）
│   ├── ride.js               # 透视相机、阴影、天空光照与列车调度
│   └── main.js               # 交互控制、机位切换与明信片导出
├── vendor/
│   ├── three.min.js          # 本地化 Three.js r160
│   └── three-LICENSE.txt     # Three.js MIT 许可
└── test/
    ├── run.js                # 零依赖 Node 单元测试（19 项）
    └── browser.js            # 可选浏览器端到端与画面取样测试
```

## 测试与验证

本项目已接入仓库统一测试脚本，在仓库根目录或项目目录均可运行零依赖单元测试（共 19 项，覆盖线路几何、里程、运镜、体素数据、车厢与光照）：

```bash
# 仓库根目录
npm test -- alpineLoop

# 或在项目目录直接运行
cd scenes3d/alpineLoop
node test/run.js
```

可选浏览器测试需环境提供 `playwright-core` 与本机 Edge（可通过 `BROWSER_CHANNEL=chrome` 指定 Chrome），验证断网加载、交互、两种 PNG 导出、四种移动视口以及沿线 192 帧画面取样（检查大面积纯色遮挡）：

```bash
node test/browser.js
```

## 说明与许可

- 多机位旅行与自动运镜灵感参考 [The Golden Line](https://github.com/StarKnightt/golden-line)，随车观景参考 [Coast](https://github.com/invertedworld/coast)；环湖线路、体素场景、列车、车内陈设、界面与明信片均为本项目独立设计与实现。
- 内置 Three.js r160 遵循 [MIT 许可](vendor/three-LICENSE.txt)。
