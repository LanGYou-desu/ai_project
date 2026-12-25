# 星落町 · Hoshifuru Hakoniwa

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/hoshifuruHakoniwa)　[在线体验](https://play.langyousaikyo.top/hoshifuruHakoniwa/)

**本地入口**　`index.html`
<!-- /archive-nav -->

一座盛在胡桃木托盘里的纯前端 3D 箱庭小镇。所有地形、建筑、树木、船只、招牌纹理与夜空均由代码实时生成，零外部模型或贴图依赖；你可以环绕缩放观赏，在四个地标视角间漫游，并拖动时间光轨体验从午后海风到星夜灯火的完整昼夜流转。

<picture>
  <source srcset="docs/preview-night.jpg" media="(prefers-color-scheme: dark)" />
  <img src="docs/preview-day.jpg" alt="星落町白昼全景" width="100%" />
</picture>

| 白昼 | 星夜 |
| :---: | :---: |
| ![白昼](docs/preview-day.jpg) | ![星夜](docs/preview-night.jpg) |

<p align="center">
  <img src="docs/preview-mobile.jpg" alt="星落町移动端" width="260" />
</p>

## 快速开始

### 方式一：离线直接打开（推荐）

双击项目根目录的 [`index.html`](index.html)，或拖入浏览器即可运行。该文件已内联全部 CSS、Three.js 与场景脚本，**无需本地服务器，无需联网**，不会发起任何外部资源请求。

建议使用支持 **WebGL2** 且开启硬件加速的现代浏览器；若不支持 WebGL2，页面会显示降级提示。

### 方式二：本地开发与重新构建

需要 Node.js **20.19+**（Vite 8 要求），开发入口为 `dev.html`（支持热更新；也可改用 `npm`）：

```bash
cd scenes3d/hoshifuruHakoniwa
pnpm install
pnpm dev
# 自动打开 http://localhost:5173/dev.html
```

生产构建会经 Vite 打包，并由 `scripts/build-standalone.mjs` 内联全部 CSS 与 JS，覆写根目录 `index.html` 并同时输出到 `dist/index.html`：

```bash
pnpm build
```

## 操作与交互

| 操作 / 按键 | 功能 |
| --- | --- |
| 鼠标拖拽 / 单指拖动 | 环绕观察小镇 |
| 滚轮 / 双指捏合 | 缩放镜头 |
| 顶部 `白昼 / 星夜` 或 `N` | 沿时间轴平滑切换白天或夜晚 |
| `时间流转` 或 `P` / `Space` | 开启或暂停 24 小时自动流动 |
| 时间光轨 | 拖动手动指定一天中的任意时刻 |
| `回到现在` | 同步至设备本地当前时间 |
| `01–04` 按钮或 `1–4` | 切换全景、广场、港湾、山丘四个预设视角 |
| 地标标签 | 点击「时钟塔 / 风见之丘 / 潮汐灯塔」快速聚焦 |
| `Esc` | 中止当前镜头飞行 |

## 场景内容与实现亮点

### 场景内容

- **起伏地形与港湾**：包含坡度高地、台地、石阶、挡土墙、河床、海岸线与潮口，以及木栈桥、吊臂、渔船、回港帆船、浮标、礁石与沙滩泡沫。
- **成组建筑**：钟塔、旅店、公会堂、花店、面包房、水车磨坊、林间茶室、海边茶屋、观测站、风车、灯塔与六角凉亭；木构架、山墙、瓦顶、凸窗、阳台、吊牌与花箱均为程序化组合。
- **完整昼夜与动态生命**：日月轨道、天空渐变、星野、云层、窗光、街灯、船灯、壁灯、篝火与灯塔光束连续联动；风车、水车与钟表指针持续运转，配有往返缆车、巡游热气球、行人、鸟群、炊烟、喷泉、旗帜与飞萤。

### 实现要点

- **技术栈**：Three.js r187 + Vite 8，原生 ES Modules，发布版内联为单文件 HTML。
- **程序化几何与贴图**：地形由高度函数采样为自定义 `BufferGeometry`；瓦片、鹅卵石、草地、木纹、钟面、招牌与窗光由 Canvas 2D 动态绘制。
- **自定义着色器**：水面 Shader 模拟波纹、菲涅尔、日光高光与随时间变化的反射色；灯塔光束、天空穹顶与萤火虫均为自定义 GLSL。
- **合批与夜景层次**：初始化时按材质合批静态建筑与道具以减少 draw call，树木风摆及动态实体保持独立更新；夜景结合低强度 Bloom、自发光与局部点光源，并按桌面/移动端响应式限制像素比与 FOV。

## 目录结构

```text
hoshifuruHakoniwa/
├── index.html                   # 离线双击即开的独立单文件构建
├── dev.html                     # Vite 开发入口（热更新）
├── package.json
├── vite.config.js
├── scripts/
│   └── build-standalone.mjs     # 将 CSS / JS 内联进 index.html
├── docs/                        # README 预览图（白昼 / 星夜 / 移动端）
└── src/
    ├── main.js                  # 渲染循环、相机、时间轴与交互
    ├── environment.js           # 天空、日月、云层、灯光与昼夜响应
    ├── materials.js             # 材质库
    ├── textures.js              # Canvas 2D 程序化纹理
    ├── utils.js                 # 通用辅助与随机工具
    ├── water.js                 # 水面/河流 Shader 与几何
    ├── style.css                # HUD、玻璃层与响应式样式
    └── world/
        ├── index.js             # 场景编排与动态更新
        ├── terrain.js           # 地形、道路、石桥、瀑布与海岸
        ├── buildings.js         # 房屋与地标建筑
        ├── nature.js            # 树木、灌木、花丛与草丛
        ├── props.js             # 码头、船只、人物、缆车、气球与街具
        ├── effects.js           # 炊烟、鸟群与萤火虫
        └── optimize.js          # 静态几何合批
```

## 测试与验证

本项目为纯静态前端 3D 场景，未纳入仓库自动化测试清单。修改源码后可通过构建并手工验收检查完整性：

```bash
cd scenes3d/hoshifuruHakoniwa
pnpm build
```

构建后使用浏览器通过 `file://` 直接打开根目录 `index.html`，验证昼夜切换、时间轴拖动、四个地标机位及控制台无报错。

## 说明与许可

- 天气固定为「晴 · 微风」，时间文案与昼夜主题随场景时刻自动变化。
- 可在独立目录中直接通过 `index.html` 运行，不依赖同级其他项目。
- 依赖 Three.js（MIT License）与 Vite（MIT License）；全部场景几何、贴图与着色器均为代码生成，仅供学习与演示。
