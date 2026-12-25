# AO TAI TRAIL · 鳌太线

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[户外探索](https://langyousaikyo.top/?category=webgames&section=%E6%88%B7%E5%A4%96%E6%8E%A2%E7%B4%A2#works)　[作品页](https://langyousaikyo.top/#work/aoTaiTrail)　[在线体验](https://play.langyousaikyo.top/aoTaiTrail/)

**本地入口**　`aoTaiTrail.html`
<!-- /archive-nav -->

基于真实公开高程数据的秦岭主脊徒步搜救游戏。

## 运行

[合并版《绝境档案》](../fieldArchive/fieldArchive.html) 包含潜渊和两个湖心的下潜彩蛋。双击 [aoTaiTrail.html](./aoTaiTrail.html) 即可在支持 WebGL 的浏览器中离线游玩。这个文件可单独拷贝。多文件入口为 [index.html](./index.html)，修改源码后在本目录运行 `node build.js` 重新打包。不同浏览器或文件路径可能使用各自的本地存档。

## 模式

- **剧情模式**：六章搜救线，从鳌山开始，经主脊东段到拔仙台一带。每章包含电台调谐、现场物证、交接抉择和不同结局。
- **自由探索**：连续的 DEM 地形窗口，六处山脊观察点和五处林地与湖泊观景点，共 11 条观察记录。可切换全景或局部地形图、标记目标和调整天气。

从“自由探索”选择“林地与湖畔观景点”，可直接切换至冷杉林缘、太白红杉林、风剪林线、大爷海或二爷海。

## 真实路线地名

路线册按公开路线记录整理了塘口村龙王河口、药棚、2900营地、盆景园、白起庙、鳌山大梁、鳌山导航架、西跑马梁、药王庙、麦秸岭、水窝子营地、飞机梁、2800营地、金字塔、西塬垭口、九重石海、太白梁、东塬、万仙阵、雷公庙、东跑马梁、二爷海、大爷海、拔仙台、文公庙和下板寺。游戏内自由探索的“M”地形手记可以打开完整地名册。

## 操作

默认以约 1.64 米的眼高进入第一人称。移动鼠标或使用方向键环顾，滚轮变焦，L 释放或恢复指针，V 切换第一与第三人称。P 进入全景模式，暂停行走和资源消耗。点击“保存 360° 全景图”可导出 3072 × 1536 的等距柱状投影 JPEG。按 P 或 Esc 返回。

WASD 移动，Shift 快走，空格顶风稳步，F 转向目标，E 调查，M 打开手记，1 使用热饮，2 使用口粮，Esc 暂停。移动端提供触控按钮。

## 手持仪和背风坡

第一人称按 J 抬起手持仪，移动端可在暂停菜单中打开。上方显示朝向和目标偏角，剖面图沿视线的水平方向采样 90 米，坡度取前方 12 米的高差。仪器还显示脚下地表、累计爬升和风力。M 地形图的青色线条记录最近的脚印。剧情跨章后会清空本段足迹。

游戏中的风由北向南吹。迎风侧在 24、60、115 米处的高程决定遮蔽程度。碎石和灌丛会影响步速与体力。剧情中每章接收电台后可取一次补给，选择保温内胆恢复 8 点热量并保温 55 秒，或选择恢复体力并获得一份口粮。暂不领取可以在交接前返回电台。

地表细节、装备位置、风向和风险值供游戏使用。若帧率持续较低，游戏会自动调整交互画面的分辨率，全景导出尺寸保持不变。

## 风险和结局

陡坡冲刺可能失足，长时间赶路可能过劳倒地。剧情模式还需管理热量，合并版的湖中久留可能溺亡。预警会显示危险值和对应操作。死亡后可重试本段或观景点。故事与风险参数均为游戏创作，不可用于现实行动。

## 地形与边界

场景底图取自 Copernicus WorldDEM-30 的 30 米级 DSM 栅格，随本项目降采样为游戏网格。地图窗口覆盖鳌山至太白山主脊附近的连续地形，剧情点从栅格采样高程。剧情分段，地名用于标识场景，营地、道路及任务物件没有逐一实测定位。

植被分区使用 ESA WorldCover 2021 v200 的 N33E105 地块，裁剪并压缩了 6720 × 2187 个约 10 米的分类像元。大爷海和二爷海岸线按水体像元拟合，在岸边对较粗的高程网格做平滑过渡。水位、岸线和小尺度岩块有误差。

林地按海拔过渡。冷杉林参考每公顷 1156 株、树高 10–18 米，太白红杉林参考每公顷 494 株、树高 8–12 米。接近林线时树高和密度逐渐下降，陡坡会进一步减密。草甸参考 30–50 厘米的草层高度，石海保留大片裸岩。单株的位置、物种、高度、草丛疏密和季相都是模拟值。近处用立体草叶、枝条和树干，远处逐步切换到草簇、树冠和地表着色。

鳌太线位于自然保护区核心区域，未经批准穿越被禁止。游戏中的搜救剧情为原创虚构，不能用于现实导航或户外决策。

## 参考

- [宝鸡市农业农村局：太白山自然保护区非法穿越警示](https://nyncj.baoji.gov.cn/col4165/col4170/202510/t20251016_1219276.html)
- [神秘园：绝望的12天](https://www.bilibili.com/list/87670515?bvid=BV15RsnzYEYv&oid=115428655369457)
- [Copernicus DEM](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)
- [公开鳌太线路与地名记录](https://www.8264.com/youji/2401095.html)
- [鳌太线 GPS 实测海拔记录](https://blog.sina.com.cn/s/blog_a6c0fca10101fyy.html)
- [秦岭垂直景观带与鳌太地貌说明](https://bjsc.net.cn/bjsc/kdbjkx/kdbjkxwwmxd/wwmxdycwz/wwmxdycdqkj/202603/t20260331_174985.html)

- [《太白山志》植被与森林章节](https://dfz.shaanxi.gov.cn/zslm/fzzlk/xbsxsz/szdylpdf/201411/P020240923636224295524.pdf#page=120)
- [中国植被志 · 太白红杉林](https://www.nsii.org.cn/2017/chinavegetaion.php?vid=36)
- [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221) 依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 使用，已裁剪及重新编码。

> © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium

修改后的高程数据标注为

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

## 测试

运行 `node test/run.js` 检查 123 项逻辑断言。打包后可运行 `node test/panorama.mjs`，使用仓库 website 的 playwright-core 与本机 Edge 检查离线版第一人称、全景导出、地块往返一致性和湖岸视角。
