# 潜渊 · CAVE ECHO

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[户外探索](https://langyousaikyo.top/?category=webgames&section=%E6%88%B7%E5%A4%96%E6%8E%A2%E7%B4%A2#works)　[作品页](https://langyousaikyo.top/#work/caveEcho)　[在线体验](https://play.langyousaikyo.top/caveEcho/)

**本地入口**　`caveEcho.html`
<!-- /archive-nav -->

基于公开洞穴测绘资料制作的第一人称 3D 洞穴潜水探索与调查游戏，内置本地 Three.js，游玩无需联网。

双击 [caveEcho.html](./caveEcho.html) 即可离线游玩独立洞潜版；双击 [合并版《绝境档案》](../fieldArchive/fieldArchive.html) 可选篇并体验湖底彩蛋。首页「水下档案馆」支持阅读历史摘要、查阅来源并回看已校订的展签。

旧版剧情存档可通过「继续」迁移至新版：首次继续时自动将旧测线里程换算到新洞穴中心线，保留已读记录、装备状态与线标。离线版移动文件路径后，浏览器可能启用另一份本地存档。

## 七处洞穴的自由探索

共设 **55 个测站**。探索时可跳过目标、探入岔路或原路折返，也可按 `M` 改选追踪目标；回到起点交回记录后，已归档测站会累计保留。每张地图含一篇原创调查手记，在首次记录、过半与全部集齐时分段解锁。湖底彩蛋与普通探索使用独立存档。

| 洞穴 | 测站 | 地图范围 |
| --- | ---: | --- |
| 雅各布井 | 6 | 井口、层间转折与第五层。B 洞起点约在入口后 350 英尺，超出本作约 93 米选段，见[得州地下水研究资料](https://gato-docs.its.txst.edu/jcr%3A5a40e6c9-3a70-429c-ac7a-5f781390e369/Technical_and_Educational_Assistance_to_Groundwater_Conversation_Districts_in_Texas.pdf#page=68) |
| 迪翁泉 | 6 | 斜坡、深槽、上升井与第二狭口，按纵剖面建模 |
| 鹰巢天坑 | 13 | 上游、下游、洛克伍德与超级大厅共用同一张地图 |
| 魔鬼洞 | 7 | [USGS 剖面图 2](https://pubs.usgs.gov/of/1988/0093/report.pdf#page=7) 上部选段，含布朗室与阿克里深裂隙（横向宽度为估计）；题材参考[神秘园 · 魔鬼洞](https://www.bilibili.com/list/87670515?bvid=BV1seFHeFE8L&oid=113904260747114) |
| 魔鬼眼泉系 | 10 | [佛州洞图](https://www.floridacaves.com/Devil1.pdf) 的双入口、地下墓穴、钥匙孔、快线与大室 |
| 小魔鬼洞 | 6 | [同幅图左下角独立洞系](https://www.floridacaves.com/Devil1.pdf)，含入口侧室与限制段旁路 |
| 康维克特泉 | 7 | [1997 年测线图](https://www.floridacaves.com/convictstickmap.pdf) 的双环、西线与南线；缺少纵剖面，采用统一模拟水层并仅显示相对高差 |

## 五卷剧情调查

| 选段 | 事件资料 | 原创调查 |
| --- | --- | --- |
| 雅各布井 | [1983 年事故年报，第 11 页](https://caves.org/wp-content/uploads/2021/10/November_84_ACA83.pdf#page=11) | 从同步波形核实共用气源记录 |
| 迪翁泉 | [夏布利洞穴俱乐部记录，第 71 页](https://www.scchablis.com/Site/Club/Publications/pdf.php?id=CROTS%2FCY.pdf#page=71) | 两张同深度的采样卡和反复升降的剖面 |
| 鹰巢下游 | [2013 年警方通报](https://www.hernandosheriff.org/applications/pressreleases/PressReleases/20131226_Diving%20Accident%20-%20Double%20Drowning.pdf) | 修复一张水边的合影 |
| 鹰巢上游 | [2016 年警方通报](https://www.hernandosheriff.org/applications/pressreleases/pressreleases/20161017_Two_More_Divers_Die_in_Eagles_Nest_Dive_Area.pdf) | 校对两台设备之间的时间差 |
| 鹰巢洛克伍德 | [NSS-CDS 洞穴测绘图](https://floridacaves.com/eaglesmap2.pdf) | 复核原图中标有问号的测绘注记 |

题材参考神秘园的[雅各布井](https://www.bilibili.com/list/87670515?bvid=BV1STtueTEEL&oid=113136032024976)、[迪翁泉](https://www.bilibili.com/video/BV15DQ3YFE4q/)与[鹰巢天坑](https://www.bilibili.com/list/87670515?bvid=BV1qtCbYbE2r&oid=113729559595681)。历史背景与模拟任务分开呈现；角色、照片、音轨、记录仪、设备故障与剧情分支均为创作，所选洞道不表示遇难路线。

## 操作与装备

| 操作 | 按键 |
| --- | --- |
| 环顾四周 | 移动鼠标 |
| 释放 / 恢复鼠标锁定 | `L` |
| 朝向下一处转折 | `G` |
| 沿视线进退 / 左右横移 | `W S` / `A D` |
| 上浮 / 下潜 | `Space` / `C` |
| 加速游动 / 轻踢减沙 | `Shift` / `Z` |
| 抬腕查看装备表 | `J` |
| 调查互动 | `E` |
| 主灯强光 / 切换备灯 | `F` / `B` |
| 启动声呐扫描 | `X` |
| 放置线标 / 备用气源 | `Q` / `R` |
| 提前折返 | `T` |
| 打开地图与记录 | `M` |
| 释放鼠标 / 暂停菜单 | `Esc` |

手机端可通过暂停菜单切换装备状态。

- **装备配置**：下潜前可选「均衡装具」「长续航灯组」或「扩展气组」。主灯与备灯分别耗电，余气随水深与运动负荷变化；腕表 `BAR EQ` 为游戏余量换算值，未模拟配气与减压。
- **调查与返航**：每条测线含三件记录与一次可选调查，读完三件后起点自动标记，可自行转向游回或按 `G` 确认方向，返航结算后可校订展签。
- **风险模拟**：参考[美国洞穴学会事故年报](https://caves.org/wp-content/uploads/2021/10/ACA-50.pdf#page=116)等资料；连续撞岩、狭缝受困、浑水迷失、力竭昏迷与气源耗尽均可导致模拟死亡。预警百分比仅作游戏危险提示，无医学意义，失败后可在同模式重试。

## 声呐与返航

- 按 `X` 启动 6 秒声呐后按 `J` 抬腕查看（触屏可点下方圆盘）。腕表向视线前方扫描 49 个方向，黄线指示正前方，橙色回波提示岩壁距离不足 1 米；鹰巢扫描范围 28 米，其余选段为 12 米。
- `M` 地图中的虚线显示近期实际游迹。贴底推进会扬起泥沙并在浑水中增强强光反射，按 `Z` 轻踢可减少扰动；泥雾在原地缓慢散开，折返时仍可能受影响。
- HUD 与腕表 `HOME` 依起点测线距离、当前水深、体力负荷与轻踢状态估算返程消耗（不计绕路、停留及后续流速深度变化，备用气源另计）。按 `B` 在主灯与窄光束备灯间切换；所有仪表读数均为游戏模拟。

## 地形与限制

- **测绘参考**：雅各布井参考 [Zara Environmental 报告图 4](https://watershedassociation.org/wp-content/uploads/2020/04/Zara2011_JWFinalReport.pdf)；迪翁泉参考 [E. Le Guen 1979 年纵剖图](https://www.scchablis.com/Site/Speleo/Invent/89/pdf.php?id=Fosse_Dionne_topo1.pdf)（缺失的左右方向以平面投影表达）；鹰巢三条路线自入口大厅起步，洛克伍德与下游共享前段。
- **建模说明**：线路按公开图人工取样并在测点间插值，未标注的洞高、宽度与深度依剖面或相邻测点估算；岩面、碎石、扬沙、视程与气量均为模拟值。
- **安全声明**：本作不可用于任何实际导航、潜水训练或水下风险判断。

## 测试

### 项目结构

```text
caveEcho/
├── caveEcho.html          # 单文件离线发行版
├── index.html             # 多文件开发入口
├── build.js               # 单文件打包脚本
├── css/style.css          # 界面、档案馆与 HUD 样式
├── js/                    # 洞穴拓扑、测绘数据、潜水物理、声呐装备、渲染与 UI 模块
├── lib/                   # 本地 Three.js 与 THREE-LICENSE.txt
└── test/
    ├── run.js             # 442 项逻辑断言测试
    └── offline.mjs        # Edge + playwright-core 离线端到端测试
```

### 构建与校验命令

在本目录重新打包并运行逻辑测试：

```bash
node build.js
node test/run.js
```

在仓库根目录运行逻辑测试：

```bash
npm test -- caveEcho
```

运行离线浏览器测试（使用本机 Edge 与仓库 `website` 的 `playwright-core`，验证五条路线交互与结局）：

```bash
node test/offline.mjs
```
