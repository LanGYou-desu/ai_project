# LanGYou Archive 作品扩展构建指南

[返回维护指南](../README.md) · [37 项本体更新说明](NATIVE.md) · [打开线上作品索引](https://langyousaikyo.top/#works)

本目录用于为已归档作品生成扩展包（含支线剧情、取景面板、驾驶挑战与工具扩展），并提供离线与线上自动化验收脚本。

## 扩展内容概览

- **网页作品面板**：进入对应网页作品后，点击右侧扩展标签或按 `F1` 即可打开。
  - **18 个支线面板**：各包含三段剧情题与一项可重玩小挑战（点击面板顶部第二个标签开始），使用独立存档，不影响主线进度。
  - **10 个取景面板**：各提供三条自评构图任务、四种色调滤镜、构图辅助线与画面导出。
  - **驾驶挑战**：在对应驾驶作品中直接触发并保存本机最佳成绩。
- **本机与独立扩展**：《桌灵·房客》《酒局领航员》与《自动搬史程序》的独立扩展位于下载包根目录的 `Archive-<项目ID>.html`。《程序员模拟器》使用网页版入口，《AI 编译器》使用源码启动脚本；下载包中原有的独立安装程序与 Steam 游戏文件不参与重打包编译。

| 作品 | 扩展入口 / 挑战 | 扩展内容说明 |
| --- | --- | --- |
| [网络时光机](https://langyousaikyo.top/#work/netime) | 丢失的回帖 + 旧网拼图 | 按 UTC 时间将跨时区论坛帖子重新排序。 |
| [声音考古学](https://langyousaikyo.top/#work/soundArchaeology) | 第七卷空带 + 磁带倒带 | 辨听音高并倒序复现四段磁带录音。 |
| [语言演化博物馆](https://langyousaikyo.top/#work/lingua) | 岛语漂流 + 方言工坊 | 重排音变规则顺序，推导五个目标词形。 |
| [最后的广播](https://langyousaikyo.top/#work/lastBroadcast) | 停电前的三分钟 + 深夜调度 | 结合来电与干扰预报，在电量与听众之间完成十二轮调度。 |
| [生态方舟](https://langyousaikyo.top/#work/ecoArk) | 雨季之后 + 越冬牧场 | 在狐群捕食与寒潮之间维持草场与野兔平衡。 |
| [无光之城](https://langyousaikyo.top/#work/unlit) | 回声走廊 + 听声寻路 | 依据左右声道回声复现路径，支持切换文字提示模式。 |
| [神经织造](https://langyousaikyo.top/#work/synapse) | 失控的感知机 + 点亮感知机 | 调整两个权重与一个偏置，使 25 个采样点全部正确分类。 |
| [墨战·天书纪](https://langyousaikyo.top/#work/inkSaga) | 残卷补字 + 拆字剑阵 | 按部件空间顺序组合五个目标汉字。 |
| [织机编程](https://langyousaikyo.top/#work/loom) | 织一封密信 + 双面提花 | 翻转经纬线，以最少梭数还原样稿。 |
| [亡命都市 3D](https://langyousaikyo.top/#work/outlawCity) | 港口计时赛 + 街巷抄近道 | 在燃油预算内完成收货并绕开拥堵格抵达码头。 |
| [空洞信号](https://langyousaikyo.top/#work/HollowSignal) | 水下回线 + 潜航浮标 | 在氧气耗尽前沿可通行网格回收两枚信标。 |
| [程序员模拟器](https://langyousaikyo.top/#work/devsaga) | 周五上线夜 + 迭代排班 | 根据后续需求与回退风险平衡交付进度与系统稳定性。 |
| [真实文件历险](https://langyousaikyo.top/#work/shellQuest) | 遗失的路径 + 目录快递 | 在虚拟目录间取送四个文件并记录最少移动步数。 |
| [桌面悬疑事件](https://langyousaikyo.top/#work/theVanished) | 失踪前七分钟 + 门禁校时 | 校正多设备时钟偏差，还原六条证据的真实顺序。 |
| [桌面保卫战](https://langyousaikyo.top/#work/desktopSiege) | 第零波防线 + 双线守城 | 预判来袭方向，在左右双翼间分配十二轮维修资源。 |
| [桌灵·房客](https://langyousaikyo.top/#work/houseGuest) | 幽灵便签 + 房客寻物 | 在三个房间内归还物品；源码版支持给咕噜发送「今日便签」。 |
| [跑车展厅](https://langyousaikyo.top/#work/carShowroom) | 车身光谱 | 捕捉穿过车门的侧面高光线、车头低角度双灯轮廓与三分之一构图轮毂。 |
| [箱庭小镇](https://langyousaikyo.top/#work/hakoniwaTown) | 云上邮路 | 高位俯瞰全岛轮廓、寻找通往岛边的小路，并记录入夜天色变化。 |
| [博丽神社](https://langyousaikyo.top/#work/hakureiShrine) | 参道四时 | 以鸟居参道为中线构图、观察屋檐侧影，并从高处对照庭院与山林边界。 |
| [天空都市 東京](https://langyousaikyo.top/#work/tokyoCelCity) | 东京慢车 | 寻找楼宇间狭长水道、将街道消失点置于九宫格交点，并捕捉远山剪影。 |
| [奶蛙 3D 建模](https://langyousaikyo.top/#work/naiwaModel) | 造型研究室 | 按需加载 GLB，支持旋转缩放、原色/白模/线框切换与截图，保留静态图与转台。 |
| [雨夜便利店](https://langyousaikyo.top/#work/rainMart) | 零点观景台 | 对角构图红色邮筒与招牌、低角度观察檐下滴雨，并在斑马线侧寻找灯牌倒影。 |
| [室内泳池](https://langyousaikyo.top/#work/stillwater) | 静水光廊 | 沿泳道捕捉拱顶对称轴、贴近水面观察折射直线与横穿大厅的窗光。 |
| [浮光庭](https://langyousaikyo.top/#work/aetherGarden) | 浮岛来信 | 透过月洞门框取远岛、沿瀑布俯看云海，并令观云亭屋顶与天际线重叠。 |
| [星落町](https://langyousaikyo.top/#work/hoshifuruHakoniwa) | 星落末班车 | 同框风车与钟塔、守候缆车驶过轨道交点，并从灯塔侧记录入夜灯火。 |
| [赛博安全学院](https://langyousaikyo.top/#work/cyberAcademy) | 数据守门人 + 授权审阅 | 按最小权限原则配置六份申请并核对多选与漏选数。 |
| [历史朗读者](https://langyousaikyo.top/#work/historyReader) | 阅读札记 | 预览章节、自动遮蔽链接与邮箱，并导出纯文本。 |
| [我的个人操作系统](https://langyousaikyo.top/#work/personalOs) | 桌面便笺 | 在浏览器本地自动保存便笺并支持导出文本。 |
| [AI 编译器](https://langyousaikyo.top/#work/aiCompiler) | 待办定位 | 在源码版扫描 `TODO`、`FIXME`、`HACK` 标记并跳转到对应行号（原安装程序保持不变）。 |
| [自动搬史程序](https://langyousaikyo.top/#work/shitMover) | 本地统计 | 导入本地运行记录，汇总状态与提及比例并导出脱敏统计。 |
| [骑行绘本](https://langyousaikyo.top/#work/bikeArt) | 放映控制 | 在任意一部 SVG 作品中暂停、重播或拖动至前 60 秒任意时刻。 |
| [光湾市](https://langyousaikyo.top/#work/lumenBay) | 海岸放映机 | 记录清晨首位路人、黄昏海面与夜景最高灯火，支持自动昼夜轮播。 |
| [臆候局](https://langyousaikyo.top/#work/imaginedWeather) | 灵感天气 | 组合气象意象与感受草稿，一键填入装置或下载留存。 |
| [星海邮局](https://langyousaikyo.top/#work/stellarPost) | 星信起笔 | 按场景与收件人起草星信，支持编辑、填入与本地保存（不自动投递）。 |
| [霓虹罪城](https://langyousaikyo.top/#work/neonVice) | 无碰撞高速连击 | 上车持续高速行驶，减速或碰撞后结算并保存本机最佳连击。 |
| [罪恶湾地平线](https://langyousaikyo.top/#work/viceBayHorizon) | 45 秒里程挑战 | 驾车触发限时里程赛并可切换双主角；同步重做角色、棕榈树与傍晚光照。 |
| [酒局领航员](https://langyousaikyo.top/#work/pukeyPilot) | 桌边推演 + 凑点练习 | 四手各三张牌并含一次翻倍机会，独立运行，无需安装原游戏。 |

## 构建与验证

全部命令从仓库根目录执行。运行前需具备 Python 3、Node.js、本地 Edge 及 `website/` 的 Playwright 依赖（可用 `BROWSER_PATH` 指定自定义 Chromium）。请基于审核通过的原始导出构建，切勿对已注入扩展脚本的 HTML 重复构建。

### 输入与输出约定

- `--base`：默认指向不入库的 `website/storage`，其中 `play/<id>/` 为原始静态演示，`packages/<id>.zip` 为干净下载包。基础素材、独立 PukeyPilot 制品与运行期数据不提交至 Git。
- `--overrides` / `--pilot`：基线使用 `--overrides` 指定 `rainMart` 与 `stellarPost` 原版 ZIP；脚本会按 `native.py` 文件清单从各项目源码和构建产物更新页面。`PukeyPilot` 原版 ZIP 通过 `--pilot` 传入，校验摘要后仅更新主程序集并保留独立练习。
- `--out`：默认输出至本机忽略的构建目录。产出的 `play/` 为增量文件，部署时与基础目录合并；仅分发清单中列出的下载包，并用生成的 `projects.json` 更新站点索引（账号、投稿、手记与运行目录不参与构建）。
- **封面与插画图集**：`projects.json` 中的 `plate` 记录图集名及从左上按行计数的 `0..3` 索引；五张首页精选沿用独立插画，详情原图由 `cover` 字段指定。

### 完整构建与验证命令（PowerShell）

```powershell
npm ci --prefix gamesWeb/viceBayHorizon
npm run build --prefix gamesWeb/viceBayHorizon
node gamesWeb/neonVice/test/run.js
node gamesWeb/viceBayHorizon/test/vehicles.mjs
foreach ($scene in 'aetherGarden','hoshifuruHakoniwa','stillwater','hakureiShrine','rainMart') {
  npm run build --prefix "scenes3d/$scene"
}
Push-Location webApps/personalOs
node_modules/.bin/vite.cmd build --base=./
Pop-Location
dotnet build gamesDesktop/pukeyPilot/PukeyPilot.csproj --no-restore -c Release
node scripts/editions/native-test.cjs
python scripts/editions/landscapes.py
python scripts/editions/build.py
node scripts/editions/offline.mjs
node scripts/editions/rounds.mjs
node scripts/editions/smoke.mjs --drive
npm test --prefix website
```

- `offline.mjs`：隔离测试下载包扩展，使用合成记录与编辑器替身，不自动安装软件或连接真实游戏。
- `rounds.mjs`：依据界面提示自动完成 18 项随机挑战（听觉关卡切换至文字模式）。
- `smoke.mjs`：检查 28 个在线入口、支线、工具与取景导出；加 `--live` 复查公开站，也可追加作品 ID 限定范围。
