# 鳌太线 · AO TAI TRAIL

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[户外探索](https://langyousaikyo.top/?category=webgames&section=%E6%88%B7%E5%A4%96%E6%8E%A2%E7%B4%A2#works)　[作品页](https://langyousaikyo.top/#work/aoTaiTrail)　[在线体验](https://play.langyousaikyo.top/aoTaiTrail/)

**本地入口**　`aoTaiTrail.html`
<!-- /archive-nav -->

基于真实公开高程数据与地表覆被数据构建的秦岭主脊徒步搜救 3D 游戏。

## 运行方式

双击 [aoTaiTrail.html](./aoTaiTrail.html) 即可在支持 WebGL 的浏览器中离线游玩，该单文件可单独拷贝分发。如需体验双篇合一及湖心下潜彩蛋，可打开 [合并版《绝境档案》](../fieldArchive/fieldArchive.html)。

多文件入口为 [index.html](./index.html)，修改源码后在本目录运行 `node build.js` 重新打包。不同浏览器或文件路径可能使用各自的本地存档。

## 游戏模式

- **剧情模式**：六章搜救线，自鳌山起步，沿秦岭主脊东段行至拔仙台一带。每章包含电台调谐、现场物证、交接抉择与多分支结局。
- **自由探索**：连续 DEM 地形窗口，涵盖 6 处山脊观察点与 5 处林地/湖畔观景点，共 11 条观察记录；支持切换全景或局部地形图、标记目标与调节天气。

在「自由探索」中选择「林地与湖畔观景点」，可直达冷杉林缘、太白红杉林、风剪林线、大爷海或二爷海。

## 真实路线地名

路线册依公开路线记录整理，涵盖塘口村龙王河口、药棚、2900 营地、盆景园、白起庙、鳌山大梁、鳌山导航架、西跑马梁、药王庙、麦秸岭、水窝子营地、飞机梁、2800 营地、金字塔、西塬垭口、九重石海、太白梁、东塬、万仙阵、雷公庙、东跑马梁、二爷海、大爷海、拔仙台、文公庙与下板寺。自由探索中按 `M` 打开地形手记即可查阅完整地名册。

## 操作说明

默认以约 1.64 米眼高进入第一人称，移动端提供对应触控按钮。

| 操作 | 按键 |
| --- | --- |
| 环顾四周 | 移动鼠标或方向键 |
| 变焦 | 鼠标滚轮 |
| 释放 / 恢复鼠标锁定 | `L` |
| 切换第一 / 第三人称 | `V` |
| 移动 / 快走 / 顶风稳步 | `W A S D` / `Shift` / `Space` |
| 转向目标 / 调查互动 | `F` / `E` |
| 抬起手持仪（第一人称） | `J`（移动端在暂停菜单开启） |
| 打开地形手记与地名册 | `M` |
| 使用热饮 / 口粮 | `1` / `2` |
| 进入 / 退出 360° 全景拍摄 | `P`（`Esc` 亦可退出） |
| 暂停 / 返回 | `Esc` |

进入 `P` 全景模式后行走与资源消耗暂停，点击「保存 360° 全景图」可导出 3072 × 1536 等距柱状投影 JPEG。

## 手持仪与背风坡

- **手持仪**：上方显示朝向与目标偏角，剖面图沿视线水平方向采样 90 米，坡度取前方 12 米高差；同时读出脚下地表、累计爬升与风力。`M` 地形图中的青色线条记录近期足迹，剧情跨章后清空本段足迹。
- **风场与补给**：风由北向南吹，迎风侧 24、60、115 米处高程决定背风遮蔽程度；碎石与灌丛会影响步速与体力。剧情每章接收电台后可领取一次补给——选择保温内胆恢复 8 点热量并保温 55 秒，或选择恢复体力并获得一份口粮；暂不领取可在交接前返回电台。
- **自适应分辨率**：若帧率持续偏低，游戏会自动降低交互画面渲染分辨率，但全景导出尺寸保持不变。

## 风险与结局

陡坡冲刺可能失足，长时间赶路可能过劳倒地；剧情模式还需管理热量，合并版中在冰湖久留可能溺亡。预警会提示危险值与应对操作，失败后可重试本段或当前观景点。所有故事与风险参数均为游戏创作，不可用于现实行动。

## 地形与数据说明

- **高程底图**：取自 Copernicus WorldDEM-30（30 米级 DSM 栅格）并降采样为游戏网格，覆盖鳌山至太白山主脊连续地形，剧情点自栅格采样高程；营地、道路与任务物件未逐一实测定位。
- **植被与水体**：植被分区采用 ESA WorldCover 2021 v200（N33E105 地块），裁剪压缩为 6720 × 2187 个约 10 米分类像元；大爷海与二爷海岸线按水体像元拟合，岸边对高程网格做平滑过渡，水位、岸线与小尺度岩块存在误差。
- **林带模拟**：冷杉林参考每公顷 1156 株、树高 10–18 米，太白红杉林参考每公顷 494 株、树高 8–12 米；临近林线及陡坡区域树高与密度渐降。草甸参考 30–50 厘米草层高度，石海保留大片裸岩。单株位置、物种、高度与季相均为模拟值，按视距分级呈现立体枝叶与地表着色。
- **合规提示**：鳌太线位于自然保护区核心区域，未经批准穿越被明令禁止。本作搜救剧情为原创虚构，严禁用于现实导航或户外决策。

## 参考资料

- [宝鸡市农业农村局：太白山自然保护区非法穿越警示](https://nyncj.baoji.gov.cn/col4165/col4170/202510/t20251016_1219276.html)
- [神秘园：绝望的12天](https://www.bilibili.com/list/87670515?bvid=BV15RsnzYEYv&oid=115428655369457)
- [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)
- [公开鳌太线路与地名记录](https://www.8264.com/youji/2401095.html)
- [鳌太线 GPS 实测海拔记录](https://blog.sina.com.cn/s/blog_a6c0fca10101fyy.html)
- [秦岭垂直景观带与鳌太地貌说明](https://bjsc.net.cn/bjsc/kdbjkx/kdbjkxwwmxd/wwmxdycwz/wwmxdycdqkj/202603/t20260331_174985.html)
- [《太白山志》植被与森林章节](https://dfz.shaanxi.gov.cn/zslm/fzzlk/xbsxsz/szdylpdf/201411/P020240923636224295524.pdf#page=120)
- [中国植被志 · 太白红杉林](https://www.nsii.org.cn/2017/chinavegetaion.php?vid=36)
- [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221) 依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，已裁剪及重新编码：

> © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium

修改后的高程数据标注为：

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## 测试

### 项目结构

```text
aoTaiTrail/
├── aoTaiTrail.html        # 单文件离线发行版
├── index.html             # 多文件开发入口
├── build.js               # 单文件打包脚本
├── css/style.css          # 界面与 HUD 样式
├── js/                    # DEM、植被、生态、风场、手持仪、湖泊、引擎与 UI 模块
├── lib/                   # 本地 Three.js 与 THREE-LICENSE.txt
└── test/
    ├── run.js             # 123 项逻辑断言测试
    └── panorama.mjs       # Edge + playwright-core 离线端到端验证
```

### 构建与校验命令

在本目录运行打包与测试：

```bash
node build.js
node test/run.js
```

在仓库根目录运行逻辑测试：

```bash
npm test -- aoTaiTrail
```

打包后可运行离线浏览器测试（依赖仓库 `website` 内的 `playwright-core` 与本机 Edge），校验第一人称操作、360° 全景导出、地块往返一致性与湖岸视角：

```bash
node test/panorama.mjs
```
