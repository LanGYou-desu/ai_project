# 浮光庭 · Aether Garden

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[庭园与光影](https://langyousaikyo.top/?category=three&section=%E5%BA%AD%E5%9B%AD%E4%B8%8E%E5%85%89%E5%BD%B1#works)　[作品页](https://langyousaikyo.top/#work/aetherGarden)　[在线体验](https://play.langyousaikyo.top/aetherGarden/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一座悬在云海与星野之间的 3D 观星花园。由三座主浮岛、一座高处孤岛、星晷观星台、月洞门、观云亭、风铃祠、瀑布与云桥组成；全部地形、建筑、植物、云层、星图与灯笼纹理均由代码实时生成，无外部模型或图片素材，最终打包为可离线双击打开的独立 `index.html`。

<picture>
  <source srcset="docs/preview-night.jpg" media="(prefers-color-scheme: dark)" />
  <img src="docs/preview-day.jpg" alt="浮光庭白昼全景" width="100%" />
</picture>

| 白昼 | 星夜 |
| :---: | :---: |
| ![白昼](docs/preview-day.jpg) | ![星夜](docs/preview-night.jpg) |

<p align="center">
  <img src="docs/preview-mobile.jpg" alt="浮光庭移动端" width="260" />
</p>

## 快速开始

### 离线直接打开（推荐）

双击项目根目录的 [`index.html`](index.html)，或拖入浏览器即可运行。该文件已内联全部 CSS、Three.js 与场景脚本，**无需本地服务器，也无需联网**（已在 Edge / Chromium 的 `file://` 环境验证，零网络请求）。

建议使用支持 **WebGL2** 并开启硬件加速的现代桌面或移动端浏览器；不支持 WebGL2 时页面会显示降级提示。

### 本地开发与重新构建

需要 Node.js **20.19+**（Vite 8 要求），开发入口为 `dev.html`（支持热更新）：

```bash
cd scenes3d/aetherGarden
pnpm install
pnpm dev
# 自动打开 http://localhost:5173/dev.html
```

生产构建会重新打包，并由 `scripts/build-standalone.mjs` 将 CSS 与 JS 内联，覆写根目录 `index.html` 并输出到 `dist/index.html`：

```bash
pnpm build
```

## 操作与交互

| 操作 / 按键 | 功能 |
| --- | --- |
| 鼠标拖拽 / 单指拖动 | 环绕观察浮岛 |
| 滚轮 / 双指捏合 | 缩放镜头 |
| 顶部 `白昼 / 星夜` 或 `N` | 在白昼与星夜之间切换 |
| `云上时流` 或 `P` / `Space` | 开启或暂停 24 小时自动流转 |
| 时间轨道 | 拖动到一天中的任意时刻 |
| `回到此刻` | 将场景同步到设备本地时间 |
| `01 云台` `02 星晷` `03 落瀑` `04 长桥` 或 `1–4` | 切换四个预设观察视角 |
| 地标标签 | 聚焦星晷台、落云瀑或听风亭 |
| `Esc` | 中止当前镜头飞行 |

## 场景内容与实现亮点

### 场景内容

- **浮空岛群**：程序化生成的不规则岛体、倒悬岩壁、岩层、藤蔓、悬石与晶体矿脉，以及高处托着红色小神社的浮空孤岛。
- **星晷台**：水池中央的铜制浑天仪，三层环轨以不同速度旋转，中心晶体在夜间呼吸发光；池面含波纹、莲花与踏石。
- **建筑与路径**：月洞门、木构观云亭、风铃祠、石灯笼、拱石、护栏、绳索云桥、石阶与观景台。
- **四季植物**：云松、樱树、枫树、冷杉、柳树、竹林、灌木、苔石、草本与花丛，樱树冠会持续飘落花瓣。
- **天空与夜间生命**：渐变天穹、日月方向光、星野、极光、层叠云海、低垂月牙，以及入夜后出现的萤火虫、愿灯、青色晶脉与灯笼光效。
- **动态细节**：巡航飞艇、盘旋鹤群、旋转浑天仪、流动瀑布、池水涟漪、漂移云层与风铃摆动。

### 实现要点

- **技术栈**：Three.js r187 + Vite 8，原生 ES Modules。
- **无缝浮岛几何**：顶面以极坐标网格与高度函数生成，岛底由逐层收缩的岩壁环构成，顶面与倒悬岩壁共用边缘顶点以消除接缝。
- **程序化纹理与着色器**：树叶、云、星图、瓦片、石纹、水面与灯笼贴图均由 Canvas 2D 动态绘制；天空、极光、星点、月亮、瀑布与池水（菲涅尔、日光高光与微波纹）使用自定义 GLSL。
- **静态合批优化**：初始化时将静态建筑、植物与地形细节按材质和几何属性合并以降低 draw call；动态元素保留独立更新。
- **连续昼夜与响应式适配**：光源、雾、天空、云色、灯笼自发光与水色随时间连续过渡；移动端自动限制像素比并拉远镜头。

## 目录结构

```text
aetherGarden/
├── index.html                   # 离线双击即开的独立单文件构建
├── dev.html                     # Vite 开发入口
├── package.json
├── vite.config.js
├── scripts/
│   └── build-standalone.mjs     # 将 CSS / JS 内联进 index.html
├── docs/                        # README 预览图（白昼 / 星夜 / 移动端）
└── src/
    ├── main.js                  # 渲染循环、时间轴、镜头与 UI
    ├── style.css                # HUD、玻璃面板与响应式布局
    ├── core/
    │   ├── utils.js
    │   ├── textures.js          # Canvas 2D 程序化纹理
    │   └── materials.js
    └── world/
        ├── index.js             # 场景编排与动态更新
        ├── environment.js       # 天穹、日月、云海、极光与灯光
        ├── islands.js           # 浮空岛生成器
        ├── garden.js            # 星晷台、月门、水池、瀑布、桥梁与路径
        ├── flora.js             # 云松、樱树、枫树、竹林与地被
        ├── architecture.js      # 星晷、亭、祠、月洞门与绳桥
        ├── dynamics.js          # 飞艇、鹤群、萤火、愿灯与花瓣
        ├── optimize.js          # 静态几何合批
        └── water.js             # 池水与瀑布 Shader
```

## 测试与验证

本项目为纯静态前端 3D 场景，未纳入仓库自动化测试清单。修改源码后可通过构建与本地手动验证检查完整性：

```bash
cd scenes3d/aetherGarden
pnpm build
```

构建完成后直接在浏览器中通过 `file://` 打开根目录 `index.html`，检查白昼/星夜切换、时间轴拖动、四个预设机位以及无控制台报错。

## 说明与许可

- 天气固定为「晴 · 高空微风」，场景时刻与文案随昼夜连续变化。
- 推荐在独立目录中打开运行，无需安装依赖即可直接访问 `index.html`。
- 依赖 Three.js（MIT License）与 Vite（MIT License）；项目内全部场景几何、纹理与着色器均为原创代码生成，仅供学习与演示交流。
