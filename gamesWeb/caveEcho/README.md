# CAVE ECHO · 潜渊

双击 [合并版《绝境档案》](../fieldArchive/fieldArchive.html) 可选篇并体验湖底彩蛋。独立洞潜版为 [caveEcho.html](./caveEcho.html)。使用本地 Three.js，游玩无需联网。首页的水下档案馆可阅读历史摘要、查看来源和回看校订过的展签。

## 地图和故事

| 选段 | 事件资料 | 原创调查 |
| --- | --- | --- |
| 雅各布井 | [1983 年事故年报，第 11 页](https://caves.org/wp-content/uploads/2021/10/November_84_ACA83.pdf#page=11) | 从同步波形核实共用气源记录 |
| 迪翁泉 | [夏布利洞穴俱乐部记录，第 71 页](https://www.scchablis.com/Site/Club/Publications/pdf.php?id=CROTS%2FCY.pdf#page=71) | 两张同深度的采样卡和反复升降的剖面 |
| 鹰巢下游 | [2013 年警方通报](https://www.hernandosheriff.org/applications/pressreleases/PressReleases/20131226_Diving%20Accident%20-%20Double%20Drowning.pdf) | 修复一张水边的合影 |
| 鹰巢上游 | [2016 年警方通报](https://www.hernandosheriff.org/applications/pressreleases/pressreleases/20161017_Two_More_Divers_Die_in_Eagles_Nest_Dive_Area.pdf) | 校对两台设备之间的时间差 |
| 鹰巢洛克伍德 | [NSS-CDS 洞穴测绘图](https://floridacaves.com/eaglesmap2.pdf) | 复核原图中标有问号的测绘注记 |

题材参考神秘园的[雅各布井](https://www.bilibili.com/list/87670515?bvid=BV1STtueTEEL&oid=113136032024976)、[迪翁泉](https://www.bilibili.com/video/BV15DQ3YFE4q/)和[鹰巢天坑](https://www.bilibili.com/list/87670515?bvid=BV1qtCbYbE2r&oid=113729559595681)。历史背景与模拟任务分开呈现。角色、照片、音轨、记录仪、设备故障和分支均为创作，所选洞道不表示遇难路线。

## 操作与装备

直接移鼠标环视，L 释放或恢复指针，G 回正。W/S 沿测线进退，A/D 横移，空格/C 上下，Shift 加速，Z 轻踢，J 抬腕，E 调查，F 强光，B 备灯，X 声呐，Q 留线标，R 备用气源，T 提前折返，M 地图和记录，Esc 释放鼠标或暂停。手机可用暂停菜单切换装备状态。

选择均衡装具、长续航灯组或扩展气组。每条测线包含三件记录和一次可选调查，读完三件后转身，再按 W 返回。返航结算可校订展签。扬沙云会暂留，浑水会增强强光反射。主灯和备灯分别耗电，余气随水深和运动状态变化。腕表 BAR EQ 为游戏余量的换算值。未模拟配气和减压。

## 地形和限制

雅各布井参考 [Zara Environmental 报告图 4](https://watershedassociation.org/wp-content/uploads/2020/04/Zara2011_JWFinalReport.pdf)。迪翁泉使用 [E. Le Guen 1979 年纵剖图](https://www.scchablis.com/Site/Speleo/Invent/89/pdf.php?id=Fosse_Dionne_topo1.pdf)，缺失的左右方向用平面投影表示。鹰巢的三条路线从入口大厅选段开始，洛克伍德与下游共享前段。线路按公开图人工取样，测点间插值，鹰巢高宽比为估计。岩面、碎石、扬沙、视程和气量均为模拟值。不可用于实际导航、潜水训练或风险判断。

## 测试

运行 `node build.js` 重新打包独立版。运行 `node test/run.js` 检查 142 项断言。运行 `node test/offline.mjs` 使用 Edge 和 website 的 playwright-core 离线测试五条路线的交互和结局。
