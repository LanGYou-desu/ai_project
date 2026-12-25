# 提瓦特·体素图志 · Teyvat Atlas

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[体素沙盘](https://langyousaikyo.top/?category=three&section=%E4%BD%93%E7%B4%A0%E6%B2%99%E7%9B%98#works)　[作品页](https://langyousaikyo.top/#work/teyvatAtlas)　[在线体验](https://play.langyousaikyo.top/teyvatAtlas/)

**本地入口**　`index.html`
<!-- /archive-nav -->

《原神》静态地理体素沙盘（非官方二创）。基于 7.3.0 公开地图快照重构提瓦特大陆与 6 张独立地图，七座模型共由 191,068 个体素方块组成，支持离线浏览、地名检索、无标注 PNG 截图与 glTF 2.0（GLB）3D 模型导出。

![提瓦特大陆](preview.jpg)

## 快速开始

完整解压目录后，直接用支持 **WebGL** 的现代浏览器双击打开 [`index.html`](index.html) 即可运行。

- 浏览、地名搜索与图片/GLB 导出全部支持**完全离线**，无需本地服务器。
- 首次载入需构建体素网格，推荐在桌面浏览器中开启硬件加速。

### 批量导出全部 7 张地图 GLB（可选）

使用 Node.js 18+ 可一次将七张地图导出为静态 glTF 2.0 二进制文件（若目标目录已有同名文件会自动退出以防覆盖）：

```bash
cd scenes3d/teyvatAtlas
node tools/export-all.js ./GLB
```

## 操作与交互

| 操作 / 按键 | 功能 |
| --- | --- |
| 左键拖动 / 单指拖动 | 平移地图 |
| 右键拖动 / `Shift` + 拖动 | 旋转与倾斜视角 |
| 滚轮 / 双击 / 双指捏合扭转 | 缩放、快速放大、旋转与俯仰 |
| 底栏地名（如「蒙德」「璃月」） | 聚焦至对应城市近景 |
| 正北罗盘 | 切换至正北俯视图 |
| `Home` / `Esc` | 恢复当前地图全景视角 |
| 放大镜图标或 `/` | 打开 65 个地表分区检索面板，输入地名回车定位首个结果（如「新基捷城」「如翼之峰」「赤王陵」「渊下宫」「霜月」） |
| 右上角地图名称 | 切换提瓦特大陆与 6 张独立地图 |
| `L` | 显示或隐藏地名标注 |
| 右侧下载按钮 | 保存当前视角无标注 PNG，或导出当前整张地图的 GLB 模型 |

![蒙德城与龙脊雪山](mondstadt.jpg)

## 场景内容与实现亮点

### 收录范围

| 地图 | 可检索地名 | 方块数 | 代表观赏地点 |
| --- | ---: | ---: | --- |
| 提瓦特大陆 | 301 | 121,357 | 蒙德、璃月、稻妻、须弥、枫丹、纳塔、挪德卡莱、至冬 |
| 渊下宫 | 7 | 9,339 | 大日御舆、常夜灵庙 |
| 层岩巨渊·地下矿区 | 8 | 11,525 | 巨渊主矿区、无名遗迹 |
| 旧日之海 | 6 | 5,602 | 雅努斯之门、卡皮托林山 |
| 远古圣山 | 4 | 3,588 | 分流识海、聚火祭验所 |
| 空之神殿 | 5 | 21,653 | 柱殿中央区、麓阳书院 |
| 霜月 | 11 | 18,004 | 月之暗面、月之高地、月荡海 |

![璃月港](liyue.jpg)

![至冬的新基捷城](north.jpg)

### 实现要点与 3D 模型导出

- **数据与程序化重构**：`data/world.js` 压缩存储高程与地貌编码、地名和坐标；`js/model.js` 基于固定随机种子重建地表、植被与微缩建筑，确保浏览器渲染与命令行导出的网格完全一致。
- **正交分区实例化与海岸渲染**：`js/view.js` 使用正交相机、分区实例化网格与海岸距离场表现海陆过渡。
- **GLB 导出说明**：`js/export.js` 输出带顶点色的 glTF 2.0 文件，按地块区域归组且底座单独成组；在 Blender 中可通过「文件 → 导入 → glTF 2.0」并切至材质预览查看色彩（网页海岸渐变、标注与灯光不随模型导出；大陆模型约 33 MB、140 万+ 三角面，导入时请留意内存占用）。
- **从原始快照重建数据（可选）**：日常浏览无需执行；如需从本地 7.3.0 快照重建地形编码，需 Python + NumPy + SciPy + Pillow 并运行 `python tools/build_terrain.py 路径/genshin-map-data/data --output world-new.js`。

## 目录结构

```text
teyvatAtlas/
├── index.html              # 页面入口（可离线双击打开）
├── preview.jpg             # 预览图：提瓦特大陆
├── mondstadt.jpg           # 预览图：蒙德城与龙脊雪山
├── liyue.jpg               # 预览图：璃月港
├── north.jpg               # 预览图：至冬新基捷城
├── css/
│   └── atlas.css           # 地图面板、检索栏与标注样式
├── data/
│   └── world.js            # 压缩高程/地貌编码、342 个地名与坐标
├── js/
│   ├── model.js            # 确定性地表、植被与建筑生成器
│   ├── view.js             # 正交相机、分区实例化与海岸距离场渲染
│   ├── controls.js         # 搜索、地图切换、屏幕标注与镜头控制
│   └── export.js           # 静态 glTF 2.0 (GLB) 导出器
├── tools/
│   ├── export-all.js       # 批量导出全部 7 张地图 GLB
│   └── build_terrain.py    # 从原始 7.3.0 地图快照重建 world.js
├── vendor/
│   ├── three.min.js        # 本地化 Three.js r160
│   └── three-LICENSE.txt   # Three.js MIT 许可
└── test/
    ├── run.js              # 零依赖 Node 单元测试（22 项）
    └── browser.js          # 可选 Playwright 浏览器验证脚本
```

## 测试与验证

本项目已登记在仓库统一测试清单中，零依赖单元测试共 22 项，覆盖地名索引、方位、地形、可复现性以及 GLB 顶点与三角形索引：

```bash
# 仓库根目录
npm test -- teyvatAtlas

# 或在项目目录直接运行
cd scenes3d/teyvatAtlas
node test/run.js
```

可选浏览器测试需环境提供 `playwright-core` 与 Edge（设置 `BROWSER_CHANNEL=chrome` 可改用 Chrome）：

```bash
node test/browser.js
```

## 说明与许可

- **数据来源与精度限制**：地图目录依据 [genshin-map-data 地图清单](https://github.com/kxxoling/genshin-map-data/blob/main/data/maps.json)（2026-12-21 采集的 [7.3.0 地图快照](https://github.com/kxxoling/genshin-map-data/blob/main/data/teyvat/meta.json)），版本范围参考 [《原神》7.3 更新说明](https://ys.mihoyo.com/main/news/detail/168367) 与 [7.2 至冬新区域公告](https://ys.mihoyo.com/main/news/detail/167205)。地形与海岸按低缩放色彩与微缩比例重构，非实际测绘海拔；6 张独立地图各自采用独立比例，未收录限时活动地图、全部洞窟楼层、室内空间与采集点，且不会自动同步新版本。
- **版权与许可**：地名与世界设定相关权利归米哈游等原权利人所有，本作品与官方无隶属关系；地理数据参考 [kxxoling/genshin-map-data](https://github.com/kxxoling/genshin-map-data)（许可范围见原仓库）；内置 Three.js r160 遵循 [MIT 许可](vendor/three-LICENSE.txt)。
