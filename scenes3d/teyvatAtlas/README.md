# 提瓦特 · 体素图志

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[体素沙盘](https://langyousaikyo.top/?category=three&section=%E4%BD%93%E7%B4%A0%E6%B2%99%E7%9B%98#works)　[作品页](https://langyousaikyo.top/#work/teyvatAtlas)　[在线体验](https://play.langyousaikyo.top/teyvatAtlas/)

**本地入口**　`index.html`
<!-- /archive-nav -->

《原神》静态地理沙盘，非官方二创。收录 7.3.0 公开地图快照中的提瓦特大陆和 6 张独立地图。七个模型由 191,068 个方块组成。

![提瓦特大陆](preview.jpg)

## 从全景到近景

完整解压目录，用开启 WebGL 的浏览器打开 [index.html](index.html)。浏览、搜索和导出都可离线使用。首次加载需要构建体素网格，推荐在桌面浏览器中开启硬件加速。

1. 点击底栏的「蒙德」「璃月」等地名查看城市近景。点击正北罗盘切到俯视图，按 Home 或 Esc 恢复当前地图的全景。
2. 点击放大镜或按 `/` 查看大陆的 65 个地表分区。按区域筛选或输入地名，回车可打开首个结果。试试「新基捷城」「如翼之峰」「赤王陵」「渊下宫」「霜月」。
3. 拖动平移，滚轮缩放，双击放大。按住右键或 Shift 拖动可以旋转和倾斜。触屏支持单指平移、双指缩放、扭转和上下滑动。
4. 点击右上角的地图名称切换独立地图。按 L 可显示或隐藏标注。右侧下载按钮可保存当前视角的无标注 PNG，或导出当前整张地图的 GLB。

![蒙德城与龙脊雪山](mondstadt.jpg)

## 收录范围

| 地图 | 可检索地名 | 方块数 | 观赏地点 |
| --- | ---: | ---: | --- |
| 提瓦特大陆 | 301 | 121,357 | 蒙德、璃月、稻妻、须弥、枫丹、纳塔、挪德卡莱、至冬 |
| 渊下宫 | 7 | 9,339 | 大日御舆、常夜灵庙 |
| 层岩巨渊·地下矿区 | 8 | 11,525 | 巨渊主矿区、无名遗迹 |
| 旧日之海 | 6 | 5,602 | 雅努斯之门、卡皮托林山 |
| 远古圣山 | 4 | 3,588 | 分流识海、聚火祭验所 |
| 空之神殿 | 5 | 21,653 | 柱殿中央区、麓阳书院 |
| 霜月 | 11 | 18,004 | 月之暗面、月之高地、月荡海 |

地图目录依据 [genshin-map-data 地图清单](https://github.com/kxxoling/genshin-map-data/blob/main/data/maps.json)，采用 2026 年 12 月 21 日采集的 [7.3.0 地图快照](https://github.com/kxxoling/genshin-map-data/blob/main/data/teyvat/meta.json)。版本范围参考 [《原神》7.3 版本更新说明](https://ys.mihoyo.com/main/news/detail/168367) 和 [7.2 至冬新区域公告](https://ys.mihoyo.com/main/news/detail/167205)。

**精度与限制**　地图将公开地点的定位框中心换算为模型坐标，从低缩放级别的地形颜色估计海岸轮廓。模型没有实际测绘海拔，山谷、港口、树林和建筑按微缩景观重构。狭窄水道、小岛、道路和城区都有简化。342 个地名指可检索的位置，只有部分地点有专门设计的建筑。六张独立地图各用自己的比例。未收录限时活动地图、全部洞窟楼层、室内空间和采集点。项目不会自动同步新版。

![璃月港](liyue.jpg)

![至冬的新基捷城](north.jpg)

## 3D 模型

导出的 GLB 使用顶点颜色，按地块所属区域归组，底座单独成组。可在 Blender 中使用「文件 → 导入 → glTF 2.0」打开，切换到材质预览查看颜色。网页的海岸渐变、标注和灯光不随模型导出。大陆模型约 33 MB，含 140 万以上三角面，导入时请留意内存占用。

如需一次导出七张地图，可在项目目录用 Node.js 18 或更高版本运行以下命令。目标目录中有同名文件时会退出，避免覆盖。

```sh
node tools/export-all.js ./GLB
```

## 项目结构与验证

- `data/world.js` 保存压缩的高程与地貌编码、地名和坐标。地图原始瓦片未随项目分发。
- `js/model.js` 生成地表、植物与建筑。固定随机种子保证浏览器和命令行导出一致。
- `js/view.js` 用正交相机、分区实例化和海岸距离场渲染。
- `js/controls.js` 管理搜索、地图目录、屏幕标注和镜头操作。
- `js/export.js` 写入静态 glTF 2.0 二进制文件。
- `tools/build_terrain.py` 用于从本地 7.3.0 数据快照重新生成网格。需要 Python、NumPy、SciPy 和 Pillow，运行 `python tools/build_terrain.py 路径/genshin-map-data/data --output world-new.js`。其他快照需重新校准投影和颜色阈值。日常浏览无需此步骤。
- `vendor/` 随附 Three.js r160 及其 [MIT 许可](vendor/three-LICENSE.txt)。

在项目目录执行 `node test/run.js`，或在仓库根目录执行 `npm test -- teyvatAtlas`。22 项检查涵盖地名索引、方位、地形、可复现性、GLB 顶点和三角形索引。另有浏览器测试 `node test/browser.js`，需要测试环境提供 playwright-core 和 Edge。设置 BROWSER_CHANNEL 为 chrome 可改用 Chrome。

地名与世界设定的相关权利归米哈游等原权利人所有。地理数据参考 [kxxoling/genshin-map-data](https://github.com/kxxoling/genshin-map-data) 收录的公开地图资料，数据许可范围见该仓库说明。本作品与官方无隶属关系。
