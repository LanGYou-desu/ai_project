# 室内泳池 · STILLWATER

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[庭园与光影](https://langyousaikyo.top/?category=three&section=%E5%BA%AD%E5%9B%AD%E4%B8%8E%E5%85%89%E5%BD%B1#works)　[作品页](https://langyousaikyo.top/#work/stillwater)　[在线体验](https://play.langyousaikyo.top/stillwater/)

**本地入口**　`npm ci → npm run dev -- --host 127.0.0.1`
<!-- /archive-nav -->

一个单场景、PV 预告片质感的室内泳池建筑漫游 Demo。**STILLWATER** 将一座带有阈限空间氛围的市政浴场构建为完整连续的 3D 空间——长条瓷砖泳池、桶形拱顶大厅、高侧窗斜射光束、红色泳圈图腾、蓝色螺旋滑梯以及静静漂浮在深色水面上的救生圈。开场以一段电影感运镜切入，随后将同一台镜头无缝交给你，进行自由漫游与摄影模式取景。

![STILLWATER 标题画面](preview/title.jpg)

![长泳池全景](preview/hero.jpg)

| 入口墙面 | 柱廊回廊 |
| :---: | :---: |
| ![入口墙面](preview/back.jpg) | ![柱廊回廊](preview/arcade.jpg) |

![红色泳圈图腾](preview/rings.jpg)

## 快速开始

### 环境要求

- 需要 **Node.js 20.19+** 或 **22.12+**。
- 需要支持 **WebGL2** 并开启硬件加速的桌面浏览器（面向桌面高分屏设计，无移动端布局）。
- 烘焙好的 GI 体积数据已随仓库包含在 `public/bake/` 中，直接运行无需重新烘焙。

### 方式一：Windows 一键启动

双击项目根目录的 [`start.bat`](start.bat)。脚本会自动检查 Node.js / npm、首次运行时安装依赖、复用已在 5173 端口运行的实例，并启动 Vite 与默认浏览器。请保持终端窗口开启，按 `Ctrl+C` 停止服务。

### 方式二：命令行手动启动（Windows / macOS / Linux）

```bash
cd scenes3d/stillwater
npm install
npm run dev
```

启动后访问 `http://127.0.0.1:5173`。

### 生产构建与本地预览

```bash
npm run build
npm run preview   # http://127.0.0.1:4173
```

构建过程会自动从 `public/bake/` 复制 GI 体积数据；Vite 对 Three.js 产物的 chunk 体积提示属于预期现象，并非错误。

## 操作与交互

| 阶段 | 按键 / 操作 | 功能 |
| --- | --- | --- |
| 标题页 | `Enter` / 点击 **ENTER THE BATHS** | 开始开场运镜影片 |
| 开场影片 | `Esc` / `Space` | 跳过影片 |
| 结尾卡片 | 点击 **DRIFT FREELY** | 进入自由漫游模式 |
| 自由漫游 | 点击画布 | 捕获鼠标指针 |
| 自由漫游 | `WASD` + 鼠标 | 移动与环顾视角 |
| 自由漫游 | `Shift` | 加速移动 |
| 自由漫游 | `R` | 重播开场运镜影片 |
| 自由漫游 | `P` | 进入摄影模式（Photo Mode） |
| 自由漫游 | `M` | 开关环境音效 |
| 摄影模式 | `↑` / `↓` | 调节曝光（Exposure） |
| 摄影模式 | `[` / `]` | 调节焦距（Focal Length） |
| 摄影模式 | `S` | 保存当前画面为 PNG |
| 摄影模式 | `P` | 退出摄影模式 |

> 场景内 HUD 会同步展示上述键位提示；声音由程序化 WebAudio 实时合成，推荐佩戴耳机体验。

## 场景内容与实现亮点

### 空间与视觉表现

- **完整连续建筑空间**：24 m × 52 m 室内大厅，包含长条主泳池、瓷砖池岸、拱廊柱列、拱形高窗、带饰带/挂钟/珐琅徽章的入口墙面、桶形拱顶天窗以及远端玻璃幕墙后的前厅。
- **自定义瓷砖着色器**：在世界空间下基于瓷砖网格重建几何法线与勾缝，叠加宽范围矩形面光高光、柔和环境反射与烘焙 GI，整体反射平滑温润、呈现真实陶瓷釉面质感而无碎砖噪点闪烁。
- **全屏水体合成**：基于深度的水体吸收、折射场景颜色、平面反射、菲涅尔效应、水面微光、漂移 Voronoi 焦散以及克制的池岸/接触泡沫；透过深青色水体仍能清晰辨认池底、水下阶梯与蓝色池底灯。
- **离线烘焙 GI 与解析直光**：在离线阶段烘焙 `72 × 48 × 112` 的 `RGBA16F` 3D GI 体积（160 spp，4 次弹射）并降噪，供瓷砖、漆面与水体着色器采样；解析矩形面光、壁灯、灯槽灯带与远端窗光负责直接光照与高光。
- **空气感与后处理**：解析大气层叠加深度雾、桶形拱顶主光柱、倾斜高侧窗丁达尔光束与柔和 Bloom；最终通道执行电影感色调映射（Filmic Tonemapping）、FXAA、胶片颗粒与暗角。
- **全程序化资产**：全部几何体、贴花、植物剪影、标识与太阳均由代码生成，无外部模型或贴图文件（仅打包了两套字体家族）。

### HDR 前向渲染管线

`src/render/post.ts` 与 `src/shaders/post.ts` 实现了自定义 HDR 前向管线：

1. 将场景渲染至 HDR 目标，结合平面反射、烘焙 GI、直接光照与环境贴图。
2. 基于场景颜色与反射缓冲执行全屏水体合成。
3. 叠加解析大气雾与体积光束通道。
4. 在最终通道完成 Bloom、电影感色调映射、FXAA、胶片颗粒与暗角输出。

> 环境立方体贴图（Cubemap）在加载 GI 体积后于大厅中心实时捕获，使镀铬、塑料与釉面反射能准确呈现室内真实色温。

### 重新烘焙 GI（可选）

仓库已附带高质量烘焙产物，仅在修改建筑几何、自发光材质或灯光布局后才需要重新烘焙：

```bash
# 多进程高质量烘焙（拆分 Z 切片并行渲染、合并降噪并写入 public/bake/gi.json 与 gi.bin）
npm run bake:parallel -- --dims=72x48x112 --spp=160 --bounces=4 --workers=24 --out=gi

# 快速单进程预览烘焙
npm run bake -- --preview
```

参考基准烘焙在 RTX 4070 Laptop 上以 24 worker 耗时约 12 分钟；运行时始终读取 `public/bake/gi.json` 与 `gi.bin`（`RGBA16F` 半精度浮点辐射度，`alpha = 1`）。

## 目录结构

```text
stillwater/
├── start.bat                  # Windows 一键启动脚本
├── index.html                 # DOM 界面：标题页、影片、HUD、摄影模式、结尾卡片
├── package.json
├── tsconfig.json
├── vite.config.ts
├── src/
│   ├── main.ts                # 应用入口、模式切换、输入与时间轴
│   ├── style.css              # 界面与排版样式
│   ├── scene/                 # 程序化空间、几何构建器、灯光与常量
│   ├── shaders/               # 瓷砖 / 漆面 / 金属 / 塑料 / 滑梯 / 自发光 / 后处理 GLSL
│   ├── render/                # 材质库、HDR 后处理管线、环境贴图与 GI 烘焙加载器
│   └── game/                  # 电影运镜相机、自由漫游控制器与程序化音频
├── scripts/                   # GI 烘焙驱动、自动化截图与 UI 校验脚本
├── public/
│   └── bake/
│       ├── gi.bin             # 离线烘焙 3D GI 体积二进制数据
│       └── gi.json            # GI 体积元数据
├── preview/                   # README 精选截图（title / hero / back / arcade / rings）
└── references/                # 氛围参考图（仅作视觉灵感，不参与渲染）
```

## 测试与验证

本项目未纳入仓库根目录的统一快测清单，内置独立的 Playwright 自动化截图与 UI 交互验证脚本。在 5173 端口运行开发服务后（端口空闲时截图脚本也会自动拉起 Vite），可执行：

```bash
cd scenes3d/stillwater
npm run shots:final   # 7 个预设视角，DPR 2，输出至 shots/final/
npm run ui            # 校验标题页、开场影片、结尾卡片、HUD、摄影模式与静音
npm run ui:controls   # 校验影片重播、摄影模式曝光/焦距调节与标签恢复
```

`npm run shots` 也支持按名称指定视角（`hero`、`low`、`arcade`、`far`、`back`、`entrance`、`rings`）及参数 `--dpr=2 --out=shots/final`。

## 说明与许可

- **运行目标**：面向桌面端 WebGL2 高分屏环境（已在 RTX 4070 Laptop + Edge 无头模式下完成 `1600 × 900` 实时验证与 DPR 2 的 `3200 × 1800` 高清抓帧）。
- **加载方式**：无运行时场景流式加载，整座浴场为单一场景，唯一异步读取的资源为 GI 体积数据。
- **项目定位**：面向视觉探索与 PV 级实时表现的可交互原型，不包含存档、联机或移动端适配；`references/` 中的四张图像仅作氛围灵感参考。
- **技术致谢**：Three.js · Vite · TypeScript · Playwright · Fontsource（Cormorant Garamond、IBM Plex Mono）。
