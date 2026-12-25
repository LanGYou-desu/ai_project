# 3D 跑车展厅 · Ferrari 458

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[模型鉴赏](https://langyousaikyo.top/?category=three&section=%E6%A8%A1%E5%9E%8B%E9%89%B4%E8%B5%8F#works)　[作品页](https://langyousaikyo.top/#work/carShowroom)　[在线体验](https://play.langyousaikyo.top/carShowroom/)

**本地入口**　`node server.js`
<!-- /archive-nav -->

基于 **Three.js r160** 的交互式 3D 车展应用。采用高精度 **Ferrari 458 Italia** 车辆模型（`ferrari.glb`，含 51 个网格部件、58 个节点、17 种材质），配合自定义 PBR 材质、摄影棚级环境反射、夜景照明与环形行驶动画，提供沉浸式看车体验。模型、引擎与 DRACO 解码器均已本地化，支持完全离线运行。

![效果预览](preview.png)

## 快速开始

### 方式一：离线本地服务（推荐）

需要本机已安装 [Node.js](https://nodejs.org)（仅用于启动零依赖本地静态服务）。

Windows 用户可直接双击项目内的 [`start.bat`](start.bat)，浏览器会自动打开 `http://127.0.0.1:8080`，全程无需联网。

也可以在项目目录打开终端手动启动：

```bash
cd scenes3d/carShowroom
node server.js            # 默认 8080，端口被占用时自动尝试 8081~8089
```

如需自定义端口：

```bash
PORT=9000 node server.js  # Windows CMD：set PORT=9000 && node server.js
```

### 方式二：直接打开（需联网）

联网状态下可直接双击 [`index.html`](index.html)（`file://` 协议），页面会自动回退至 CDN 加载 Three.js 与车辆模型。

### 浏览器与图形支持

- 推荐使用 Chrome / Edge / Firefox（108+）并开启硬件加速。
- 优先使用 WebGL2；浏览器不支持时 Three.js r160 会自动回退到 WebGL1。
- 若无法创建 WebGL 上下文，页面会给出明确提示而非黑屏。

## 操作与交互

| 操作 / 按钮 | 效果 |
| --- | --- |
| 左键拖拽 | 旋转视角 |
| 滚轮 | 缩放镜头 |
| 右键拖拽 | 平移视角 |
| 自动旋转 | 开关车展转台式镜头环绕 |
| 夜景 | 开关夜景光照（大灯聚光、尾灯、氛围灯与路灯联动） |
| 行驶 / 停车 | 启动或停止绕半径 8.5 米环形公路行驶（含前轮转向与跟拍） |
| 重置视角 | 回到默认全景视角 |
| 前45° / 侧面 / 尾部 / 全景 | 平滑飞行切换至四个预设视角 |

## 场景内容与实现亮点

### 展厅特性

- **高精度车辆与自定义 PBR 材质**：`ferrari.glb` 的 51 个网格部件全部重映射为 `MeshPhysicalMaterial` 等自定义材质，涵盖清漆车漆（clearcoat）、玻璃折射（transmission）、镀铬、碳纤维、皮革与橡胶。
- **涂装与轮毂定制**：内置 8 种车身涂装（罗索红、竞速黄、深海蓝、珍珠白、曜石黑、银灰、荧光绿、落日橙）与 3 种轮毂配色（亮银、曜黑、金色）。
- **摄影棚与夜景光照**：使用 PMREM + `RoomEnvironment` 生成 HDR 环境反射（烘焙后立即释放中间资源），结合 PCF 软阴影、ACES 电影色调映射与渐变天空穹顶；切入夜景后同步点亮大灯、尾灯与路灯。
- **真实行驶动态**：沿环形跑道加速行驶，车轮按线速度与轮径自转，前轮随弯道方向转向，摄像机平滑跟拍。
- **资源回退与状态反馈**：内置加载进度条、错误重试与三级回退策略（本地模型 + 本地解码器 → CDN 模型 + 本地解码器 → CDN 模型 + CDN 解码器）。

### 技术栈与本地服务器安全（`server.js`）

- **前端技术**：Three.js r160（`vendor/three.module.js`）、`GLTFLoader` + `DRACOLoader`（解码 `KHR_draco_mesh_compression`）、原生 ES Modules，零第三方运行时依赖。
- **安全边界**：`server.js` 仅监听 `127.0.0.1`，先 `decodeURIComponent` 再经 `path.relative` 校验路径，任何目录穿越（`../`、`%2e%2e%2f`、`..%5c`、`C:` 等）一律返回 403；禁止目录列举（404）；拦截 `server.js`、`start.bat` 及点文件（含尾部点变体，403）；仅允许 `GET / HEAD`（其余 405），拒绝超大请求体（413）；所有响应附带 `X-Content-Type-Options: nosniff` 且不泄露绝对路径。

### 自定义与调试

- **修改涂装 / 轮毂与行驶参数**：编辑 `index.html` 中 `<script type="module">` 顶部的模块级常量 `PAINTS`、`RIMS`、`DRIVE_R`（8.5）、`DRIVE_MAX_SPEED`（2.4）与 `STEER_MAX`（0.3）。
- **更换车辆模型**：替换项目根目录的 `.glb` 文件（默认 `ferrari.glb`，对应常量 `LOCAL_GLB`，回退列表见 `GLB_REMOTE`）；若新模型部件命名不同，可在 `resolveMaterialKey()` 的 `SPECIAL_KEYS` / `MATERIAL_KEYS` 与 `main()` 中的 `MAT_KEYS` 补充映射。
- **控制台调试钩子**：支持查看 `window.__car`、`window.__carDebug` 与调用 `__carStats()` 获取显存及绘制统计。

## 目录结构

```text
carShowroom/
├── index.html                  # 入口页面（UI 与全部前端逻辑）
├── server.js                   # 零依赖本地静态服务器（带路径穿越防护）
├── start.bat                   # Windows 一键启动脚本
├── preview.png                 # 效果预览图
├── ferrari.glb                 # Ferrari 458 车辆模型（1.68 MB，DRACO 压缩）
├── test/
│   └── run.js                  # 零依赖四层测试脚本（node test/run.js）
├── vendor/                     # 本地化 Three.js r160 引擎与加载器
│   ├── package.json            # 声明 type:module 供 Node 工具无警告导入
│   ├── three.module.js
│   ├── OrbitControls.js
│   ├── GLTFLoader.js
│   ├── DRACOLoader.js
│   ├── RoomEnvironment.js
│   └── draco/                  # DRACO 解码器（wasm + wrapper + js 兜底）
└── utils/
    └── BufferGeometryUtils.js  # GLTFLoader 依赖工具（toTrianglesDrawMode）
```

## 测试与验证

本项目已登记在仓库统一测试清单中，零依赖、不联网，可通过以下任一命令运行：

```bash
# 仓库根目录
npm test -- carShowroom

# 或在项目目录直接运行
cd scenes3d/carShowroom
node test/run.js
```

预期输出「通过 150 项，失败 0 项」，测试覆盖四层：

| 层级 | 验证内容 |
| --- | --- |
| `server.js` 纯函数 | URL 路径解析、各类穿越变体（`../`、`%2e%2e`、`..%5c`、`C:`、空字节、超长 URL）拒绝，以及服务器自身文件与点文件防护 |
| 真实 HTTP | 使用 `PORT=0` 启动真实服务，校验 200、MIME（含 `.wasm`）、`HEAD`、403、404、400、405、413 及错误响应不泄露路径 |
| 前端纯逻辑 | 抽取 `index.html` 内联模块在 Node 浏览器桩中执行，校验涂装表、加载回退计划、尺寸退化、行驶转向数学、材质映射及 WebGL 缺失提示 |
| 真实模型与文档 | 解析 `ferrari.glb` 核对 51 个网格 / 17 种材质的完整映射，并校验 README 关键说明与实现一致 |

## 说明与许可

- 本项目纯本地运行，不采集或上传任何用户数据（联网直开模式仅从 CDN 拉取 Three.js 与模型文件）。
- 车辆模型来源于 [Three.js](https://threejs.org/) 官方示例资产 `ferrari.glb`，仅用于学习与演示，请勿用于商业发行。
- Three.js 引擎遵循 MIT License；本项目代码可供学习与参考。
