# 奶蛙 3D 建模 · Naiwa Model

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[模型鉴赏](https://langyousaikyo.top/?category=three&section=%E6%A8%A1%E5%9E%8B%E9%89%B4%E8%B5%8F#works)　[作品页](https://langyousaikyo.top/#work/naiwaModel)　[在线体验](https://play.langyousaikyo.top/naiwaModel/)

**本地入口**　`exports/naiwa.glb`
<!-- /archive-nav -->

依据官方三视图以 Python 参数化脚本重建的**奶蛙** 3D 模型资产，包含展示用 glTF 2.0 成品、Blender 源文件、120 mm 水密 3D 打印件、棚拍渲染图与配套网页查看器源码（注：奶蛙为独立网络形象，与奶龙无关）。

![奶蛙主渲染](renders/hero.png)

## 快速开始

### 查看与使用成品资产

可直接离线打开以下交付物：

| 文件 | 说明 |
| --- | --- |
| [`exports/naiwa.glb`](exports/naiwa.glb) | glTF 2.0 成品，含材质与顶点色，可直接导入引擎或浏览器预览器 |
| [`model/naiwa.blend`](model/naiwa.blend) | Blender 4.5 源文件，含摄影棚灯光与相机 |
| [`exports/naiwa_print.stl`](exports/naiwa_print.stl) | 120 mm 高水密打印件，可直接切片打印 |
| [`renders/hero.png`](renders/hero.png) | 1600 × 2000 主视觉渲染 |
| [`renders/model_sheet.png`](renders/model_sheet.png) | 正 / 侧 / 背三视图版式（单张见 [`front`](renders/front.png) / [`side`](renders/side.png) / [`back`](renders/back.png)） |
| [`renders/face.png`](renders/face.png) | 面部特写 |
| [`renders/turntable.gif`](renders/turntable.gif) | 360° 转台预览 |

### 从脚本重建与重渲染

需要 **Blender 4.5+**（建议开启 Cycles OptiX）与 Python，在项目目录运行：

```powershell
# 1. 重建模型、保存 blend、导出 GLB
blender -b --factory-startup --python scripts/build_naiwa.py

# 2. 渲染主图 / 特写 / 三视图
blender -b model/naiwa.blend --python scripts/render_final.py -- --views hero,face,sheet

# 3. 渲染转台动画（EEVEE，36 帧）
blender -b model/naiwa.blend --python scripts/render_final.py -- --views turntable

# 4. 合成白底、三视图版式与 GIF
python scripts/postprocess.py

# 5. 生成 120 mm 水密打印 STL
blender -b --factory-startup --python scripts/make_print.py
```

## 操作与交互

通过在线页面或配套 WebGL2 查看器（`gallery.html` / `viewer.mjs`，基于 Three.js，建议开启浏览器硬件加速）检视模型时，支持以下交互控制：

| 操作 / 控件 | 效果 |
| --- | --- |
| 鼠标左键拖拽 / 单指拖动 | 环绕旋转观察模型 |
| 滚轮 / 双指捏合 | 缩放视角 |
| 抬臂幅度 / 莲花开合 / 水平剖切滑杆 | 调整姿态、莲花开合程度与剖切高度 |
| 原色 / 白模 / 线框 | 切换着色与网格疏密检查模式 |
| 荷叶底座 / 挥手 / 自动旋转 | 开关底座显示、挥手眨眼动画与转台旋转 |
| 复位 / 拍照 | 恢复默认姿态与镜头 / 导出当前视角 PNG |

![三视图](renders/model_sheet.png)

## 场景内容与实现亮点

### 造型要点

- **金黄梨形躯干**：窄肩、收腰、大肚，头身一体无明显颈线；配色为金黄渐变（`#F9B60A → #EE9C00`）、奶白肚皮（`#E7D0AB`）、深棕三指手（`#6E5B49`）与棕黄三趾脚（`#B58D63`）。
- **顶点色大肚皮**：将肚皮颜色直接写入躯干顶点 `FLOAT_COLOR`（导出为 glTF `COLOR_0`），不做贴片几何，正面呈饱满椭圆并自然收进腹侧。
- **五官与短肢**：绿色压扁球眼球配黑色扁瞳孔与白色高光；闭嘴微笑为沿面部射线投影采样的曲线细管；四肢为独立光滑体插接躯干，避免布尔并集褶皱。

### 程序化建模流程与规格

1. **躯干轮廓**：以 Catmull-Rom 曲线定义「高度 → 半径」梨形轮廓并旋转封闭，再按高度做 Y 向压扁与前移。
2. **体素重构**：4.5 mm 体素重网格并平滑，获得均匀无接缝的有机曲面。
3. **棚拍与输出**：Cycles + OptiX 柔光棚拍渲染静态图，EEVEE 渲染 36 帧转台。

| 规格项 | 数值 |
| --- | --- |
| 展示尺寸 | 1.30 单位高（约 1.30 m 玩具比例） |
| 显示网格 | 485,360 顶点 / 970,608 三角面 |
| 打印件尺寸 | 69.8 × 53.3 × 120.0 mm |
| 打印网格 | 791,048 三角面，0 条 non-manifold 边，单一封闭壳体 |
| 材质与贴图 | 7 种材质，无外部贴图（颜色来自材质与顶点色） |

> 模型偏高模以保持腿脚圆润；若用于移动端实时渲染，可在引擎中对 GLB 做约 0.35 比例的 Decimate 减面至 30 万面左右。

## 目录结构

```text
naiwaModel/
├── gallery.html              # 造型研究室展示页模板
├── viewer.mjs                # Three.js 交互查看器源码
├── exports/
│   ├── naiwa.glb             # 展示用 glTF 2.0 模型
│   └── naiwa_print.stl       # 120 mm 水密打印件
├── model/
│   └── naiwa.blend           # Blender 4.5 源文件
├── renders/                  # 主视觉、三视图、特写与 360° 转台图
├── refs/                     # 官方参考图及局部裁切
├── scripts/
│   ├── build_naiwa.py        # 参数化建模与 GLB 导出脚本
│   ├── render_final.py       # Cycles / EEVEE 渲染脚本
│   ├── postprocess.py        # 白底合成、三视图排版与 GIF 生成
│   └── make_print.py         # 水密 3D 打印网格生成脚本
└── video/                    # 4K60 衍生短片与制作工程
```

## 测试与验证

本项目为 3D 模型资产与 Blender 脚本工程，无 Node 自动化测试套件。修改建模脚本后可通过重新生成并人工复核以下各项来验证：

- 运行 `scripts/build_naiwa.py` 与 `scripts/make_print.py`，确认生成的 `exports/naiwa.glb` 材质与顶点色正常、`exports/naiwa_print.stl` 保持 0 条 non-manifold 边且为单一封闭壳体。
- 运行 `scripts/render_final.py` 与 `scripts/postprocess.py` 检查三视图比例与表面平滑度。

## 说明与许可

- 本项目为依据参考图（[`refs/official_turnaround.png`](refs/official_turnaround.png)）制作的同人 3D 建模练习，非官方出品；角色与参考图版权归原作者所有，请勿用于商业用途。
- 项目目录历经 `新建文件夹` → `naiwa-3d` → `naiwaModel` 规范化命名。
