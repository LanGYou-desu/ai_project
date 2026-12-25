# 雨夜便利店 · Rain Mart

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/rainMart)　[在线体验](https://play.langyousaikyo.top/rainMart/)

**本地入口**　`start.html`
<!-- /archive-nav -->

三渲二（Cel-Shaded）风格的雨夜日式便利店「星降るマート」街角微缩模型。纯全屏画布呈现、无冗余 UI；整条街的建筑、店内陈设与街道道具均为真实 3D 几何建模，所有招牌与材质贴图由 Canvas 2D 运行时程序化生成，零外部素材、零网络请求，支持完全离线浏览。

## 快速开始

提供三种离线运行方式（建议使用支持 **WebGL** 并开启硬件加速的现代浏览器）：

### 方式一：单文件离线双击

直接双击 [`start.html`](start.html) 即可在浏览器中打开。脚本、样式与 Three.js 依赖已全部内联，在 `file://` 协议下可直接运行。

### 方式二：Windows 一键启动

双击 [`start.bat`](start.bat)：若本机已安装 Node.js，会启动本地静态服务并打开 `http://127.0.0.1:4173/`；否则自动回退至单文件版 `start.html`。

### 方式三：手动启动源码版

源码版入口 `index.html` 使用 ES Module + importmap，需通过 HTTP 服务访问（不可直接双击）：

```bash
cd scenes3d/rainMart
npm start   # 等价于 node serve.mjs，监听 127.0.0.1:4173
```

## 操作与交互

| 操作 | 效果 |
| --- | --- |
| 左键拖拽 / 单指拖动 | 环绕旋转观察街角 |
| 滚轮 / 双指捏合 | 推近或拉远镜头（带最近 / 最远距离限制） |
| 双击画面 | 恢复初始默认视角 |
| 调整浏览器窗口 | 自动重新取景并按宽高比自适应 FOV |

> 已关闭相机平移以保持微缩底座稳定构图，拖拽时光标会切换为抓取状态。

## 场景内容与实现亮点

### 场景内容

- **便利店外观**：招牌灯箱、竖招牌、OPEN 灯牌、带程序化雨痕与水膜反光的整面玻璃幕墙、雨棚、地垫、海报、空调外机、屋顶设备与护栏。
- **店内陈设**：实例化成排货架与商品、饮料冷柜、杂志架、收银台与 POS 屏、冒蒸汽的关东煮、热食柜、咖啡机、烟柜、冰淇淋柜、购物篮、通道吊牌、促销岛与地面导视。
- **街景与邻家小巷**：自动贩卖机、电线杆与变压器、路灯、红绿灯、自行车、伞架、垃圾桶、护栏、路牌、邮筒、长椅与猫、后巷服务区、停靠轻型小货车，以及带暖帘与木檐的街角咖啡店。
- **雨夜天气与湿地**：3,600 条 GPU 雨丝、檐口滴水、地面水花、水洼涟漪与低空薄雾；雨棚与咖啡店深檐下自动避雨，湿润路面反射霓虹与街灯。

### 实现要点

- **三渲二渲染**：四阶 cel ramp 卡通渐变材质搭配几何描边、接触阴影、ACES 色调映射、软阴影与指数雾，兼具手绘色块质感与雨夜体积感。
- **全程序化贴图**：招牌、海报、货架商品、杂志、地砖与玻璃雨痕全部由 `src/textures.js` 经 Canvas 2D 绘制，不依赖任何外部图片。
- **避雨逻辑**：雨丝按便利店雨棚和咖啡店屋檐的遮蔽区域跳过绘制，在檐口单独生成滴水与水花。
- **完全离线**：本地化 `vendor/three.module.js` 与 `OrbitControls.js`，源码版与单文件版均不发起网络请求。

## 目录结构

```text
rainMart/
├── start.html              # 离线双击即开的单文件构建（全部内联）
├── index.html              # 源码版页面入口（importmap 指向本地 vendor）
├── start.bat               # Windows 一键启动（本地服务优先，失败回退 start.html）
├── serve.mjs               # 零依赖本地静态服务器（127.0.0.1:4173）
├── build.mjs               # 单文件离线版打包脚本（esbuild）
├── package.json            # npm start / build 入口
├── styles.css              # 全屏画布、暗角与淡入样式
├── src/
│   ├── main.js             # 渲染器、相机、灯光、轨道控制与主循环
│   ├── world.js            # 微缩底座、路面铺装、人行道与环境反射贴图
│   ├── store.js            # 便利店建筑、门面与店内陈设
│   ├── props.js            # 街角咖啡店、小巷、街道家具与停靠车辆
│   ├── effects.js          # 雨丝、檐口滴水、水花、涟漪与薄雾
│   ├── textures.js         # 全部 Canvas 2D 程序化贴图
│   └── utils.js            # 三渲二材质、描边、自发光与接触阴影工具
└── vendor/
    ├── three.module.js     # 本地化 Three.js ES Module
    └── OrbitControls.js    # 轨道相机控制
```

## 测试与验证

本项目为纯静态 3D 场景，未配置自动化测试。修改源码后可重新打包离线单文件并在浏览器中手工验证：

```bash
cd scenes3d/rainMart
npm ci
npm run build
```

完成后分别验证 `npm start`（`http://127.0.0.1:4173/`）与直接双击 `start.html`，确认雨丝避雨、水面反射、环绕缩放交互及控制台无报错。

## 说明与许可

- 本项目完全离线运行，零外部网络请求。
- 依赖 Three.js（MIT License）与 esbuild（开发打包用，MIT License）；全部场景几何、着色器与贴图均为原创代码生成，仅供学习与演示。
