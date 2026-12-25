# 本地运行示例

[返回总目录](../README.md) · 这里保留常用启动脚本和测试示例。每段命令从仓库根目录开始，依赖版本、完整项目列表和最新操作见各分类指南。

## 🎮 gamesWeb

### netime（NETIME · 网络时光机）
```bash
cd gamesWeb/netime
.\start.bat                # 打开游戏（需要 Chrome / Edge）
node tests/run.js          # 运行单元测试（需要 Node.js）
```

纯前端零依赖，双击 `index.html` 即玩；`node tests/run.js` 可跑 测试（含 headless 全通关）。

### soundArchaeology（LAB-7 · 声音考古学）
```bash
cd gamesWeb/soundArchaeology
.\start.bat                # 或直接双击 index.html（Chrome / Edge）
node tests/run.js          # 单元测试
node tests/verify-audio.js # 音频内容验证（倒放相关性 / 频带功率）
```

纯前端零依赖，所有素材（含语音 WAV）base64 内嵌，无需联网。⚠️ 请佩戴耳机游玩。

### lingua（LINGUA · 语言演化博物馆）
```bash
cd gamesWeb/lingua
node test/run.js          # 单元测试
```

双击 `index.html` 即玩：生成一门语言 → 拖动时间轴看 1000 年演化（三次分裂 / 两波借词）→ 点词追踪词源 / 对照同源词 → 导出档案 / 分享种子复现同一门语言。纯前端零依赖。

### lastBroadcast（LASTBROADCAST · 最后的广播）
```bash
cd gamesWeb/lastBroadcast
node test/run.js          # 单元测试
```

双击 `index.html` 即玩：末日电台值班 24 小时，选歌 / 播报 / 接来电（含点歌联动）/ 回应信号，9 种结局 + 结局图鉴。纯前端零依赖，音乐为 Web Audio 程序化合成，建议佩戴耳机。

### ecoArk（ECO-ARK · 生态方舟）
```bash
cd gamesWeb/ecoArk
.\start.bat               # 或直接双击 index.html（Chrome / Edge）
node test/run.js          # 单元测试（含确定性 / 生态平衡 / 剧情目标回归）
```

微观生态重建模拟器（约 1 小时通关）：在 84×54 的培养皿星球上涂抹物种、重建食物网，应对干旱 / 冰期 / 陨石 / 入侵藤蔓。6 章剧情 + 沙盒模式 + 21 种物种 + 13 条生态学知识卡 + 12 项成就 + 种子存档重放。纯前端零依赖，引擎全确定性（同种子同操作 → 相同演化）。

### unlit（UNLIT · 无光之城）
```bash
cd gamesWeb/unlit
.\start.bat                # 打开 index.html（务必佩戴耳机）
node test\run.js           # 单元测试（含脚本化全流程通关）
```

**戴上耳机，屏幕几乎全黑。** 你是一个三个月前失去视力的人，今天是你重学日常的第一天：用白杖回声"看"路（Space）、听信号音独自过两条马路、摸盲文数字呼梯、摸钱币结账、听水开的声音做饭……6 章剧情约 40–60 分钟，通关解锁 10 张助盲知识卡。纯前端零依赖，所有声音由 Web Audio 实时合成；按 Tab 可在"沉浸/辅助"模式间切换，按 N 有语音导航。

### synapse（SYNAPSE · 神经织造）
```bash
cd gamesWeb/synapse
.\start.bat                # 或直接双击 index.html（Chrome / Edge）
node test/run.js           # 单元测试（引擎 / 梯度校验 / 收敛 / 确定性）
node test/smoke-ui.js      # 前端冒烟测试
```

手搓神经网络的活体教学沙盒：画布拖拽连线搭网络，调权重/偏置/激活，实时看损失曲线与决策边界成形；5 个数据集（XOR/双月/螺旋/手写数字/井字棋）从入门打到对战，训练场五张挑战卡等你通关。

### inkSaga（INK-SAGA · 墨战·天书纪）
```bash
cd gamesWeb/inkSaga
.\start.bat          # 一键启动（http://127.0.0.1:7337）
node test\run.js     # 单元测试
```

全世界第一款「用笔写字来战斗」的汉字书写战斗史诗：天启七年纸镇的字都醒了，你握起秃狼毫笔——**你写的每一个字都是刀**。鼠标亲手写出敌人头顶的目标字即触发字诀（火焚/冰缓/雷链/盾御…）。271 字词库 + 114 双字词 + 78 成语 + 20 诗词 + 15 章剧情 + 6 结局 + 4 大模式 + 文房四宝装备 + 49 成就；识别引擎与水墨美术、音效全部程序化生成，零素材零依赖。

### loom（LOOM · 织机编程）
```bash
cd gamesWeb/loom
.\start.bat          # 一键打开工作室（或直接双击 index.html）
node test\run.js     # 单元测试（引擎 / DSL / 纹样库 / 渲染像素验证）
node test\smoke-ui.js # 界面冒烟测试
node tools\render-png.js all preview   # 12 个纹样导出 PNG
```

写一份**织造程序**，让 1804 年的打孔卡片织机把它变成布：`threading` 决定每根经线穿在哪片综框，`tieup` 决定每根踏杆抬起哪些综框，`treadling` 决定每一纬踩哪根踏杆；也可以跳过这三样，直接写 `liftplan` —— 那就是打孔卡片本身。程序跑起来就是一块写实织物（纱线有粗细明暗、经浮点带投影），同时给出打孔卡片链、织机俯视动画（开口→投梭→打纬）和织工看的四象限织造图。

引擎会从织物矩阵**反推组织**：先求最小循环，再判定规则组织（平纹 / 斜纹 / 缎纹，给出枚数与飞数）、方块棋盘家族（方平 / 横条 / 纵条 / 格纹）与镜像斜纹（人字纹），最后和内置纹样库精确比对；同时给出浮长直方图、经纬面比例、结构风险提醒，以及由纱线直径推导出的克重与织物覆盖率。勾上「手绘提花」还能直接在布面上涂改，松手时程序被自动改写 —— 画布就是代码。

### outlawCity（OUTLAW CITY · 亡命都市 3D）
```bash
cd gamesWeb/outlawCity
# 直接双击 index.html 即可游玩（需浏览器支持 WebGL），或 npx serve .
node test/run.js        # 断言（数学 / 任务状态机 / 输入映射 / 渲染循环冒烟）
```

GTA 风格的纯前端第三人称 3D 开放世界：立体楼房、湖泊水面、街灯与远景雾效，昼夜循环 + 动态光照 + 实时阴影；驾驶、枪战、警察追捕与通缉星级、任务系统、HUD 与小地图。零依赖，双击即玩。

### HollowSignal（THE HOLLOW SIGNAL · 空洞信号）
```bash
cd gamesWeb/HollowSignal
npm install
npm start          # 启动本地服务器并打开 http://127.0.0.1:4173
npm test           # 浏览器冒烟测试（需要 Edge / Chromium）
```

约 30–50 分钟的第一人称心理恐怖短篇：下潜到俄勒冈州奥里森湖水面下的废弃研究站，沿四章线性关卡收集十二份档案，听完妹妹留下的最后一段磁带，并在两个不可逆的结局之间做出选择。内置简体中文剧情、界面与字幕；建议戴耳机，在关灯后游玩。

## 🖥 gamesDesktop

### devsaga（DEVSAGA · 程序员模拟器）
```bash
cd gamesDesktop/devsaga
python main.py --web       # 网页版（浏览器打开 http://127.0.0.1:8766）
python main.py             # 终端版（主菜单）
python main.py --bot       # 机器人 10 场景全通关演示
python -m unittest discover -s tests -p "test_*.py"   # 单元测试
```

Windows 下可直接双击 `启动DevSaga.bat`，选择网页版 / 终端版 / 机器人演示 / 算法判题。需要 Python 3.10+，零第三方依赖。

### shellQuest（ARCHIVE-7 · 真实文件历险）
```bash
cd gamesDesktop/shellQuest
.\start.bat               # 一键启动（自动生成真实沙盒世界并打开浏览器）
node test/run.js          # 测试（世界确定性 / 沙盒安全 / 全流程通关）
```

首次启动在 `world/` 生成约 60 个真实文件（txt / log / hex / tar），游戏内终端**真实执行**受限命令（白名单 + 只读 + 路径锁定）逐层解谜：藏头诗、登记表推理、base64、rot13、凯撒、XOR、tar 归档、grep 定位……3 幕 13 个口令，40–60 分钟。你甚至可以退出游戏用资源管理器直接翻看这个世界。

### theVanished（THE VANISHED · 桌面悬疑事件）
```bash
cd gamesDesktop/theVanished
.\start.bat               # 一键启动（真实时间线自动开始）
node test/run.js          # 测试（时间线 / 计分 / 结局 / 服务器）
```

同事林薇深夜失踪。约 40 分钟里，线索通过**真实的 Windows Toast 通知**、**真实写入 `evidence/` 目录的证据文件**与模拟聊天陆续送达；3 个检查点 + 注意力计分 → 5 种结局。可在界面右上角切换 4x/8x/16x 倍速。

### desktopSiege（DESKTOP SIEGE · 桌面保卫战）
```bash
cd gamesDesktop/desktopSiege
.\start.bat               # 一键启动（自动扫描你的磁盘并打开浏览器）
node test/run.js          # 测试（扫描 / 波次确定性 / 引擎逻辑 / 服务器）
```

启动时扫描你的桌面 / 文档 / 下载 / 图片与系统进程，把**真实文件名**变成敌人：exe 冲锋、pdf 重甲、zip 分裂、jpg 治疗，Boss 以你磁盘上最大的文件命名。WASD 移动 + 鼠标射击，20 波 + 4 Boss + 无尽模式，一局 30–60 分钟。每台电脑的战场独一无二。

### houseGuest（HOUSE GUEST · 桌灵·房客）
```bash
cd gamesDesktop/houseGuest
python main.py                                     # 正常启动（首次自动生成 vfsystem\ 虚拟系统）
python -m unittest discover -s tests -t .          # 单元测试（或双击 run_tests.bat）
```

启动后透明幽灵「咕噜」飘在桌面右下角（可拖拽、会说话、会整蛊）：它布置任务，你用**真实的资源管理器 / cmd** 在 `vfsystem\`（仿真实 Windows 的虚拟 C 盘）里找文件、解密码（摩斯/Base64/ROT13/藏头诗）、移动/新建/删除真实文件，后台每 1.5 秒检测你的真实操作。12 章四幕主线 + 3 种结局 + 1 个隐藏结局（集齐 12 颗彩蛋），通关后还有陪伴模式。纯 Python 零第三方依赖，不联网。

## 🏞 scenes3d

### carShowroom（3D CAR · 跑车展厅）
```bash
cd scenes3d/carShowroom
.\start.bat          # 一键启动（http://127.0.0.1:8080，需本机 Node.js）
node test/run.js     # 断言（服务器安全 / 真起 HTTP / 渲染逻辑 / 解析真实 GLB）
```

基于 Three.js 的 Ferrari 458 交互式 3D 车展：51 个部件逐一精细定做 PBR 材质（清漆车漆/透射玻璃/碳纤维/皮革），8 种车身涂装 + 3 种轮毂配色，夜景大灯、行驶跑圈、4 个快捷视角，摄影棚级环境反射（PMREM）。模型、引擎、解码器全部打包在项目内，离线可用。

### hakoniwaTown（HAKONIWA TOWN · 箱庭小镇）
```bash
cd scenes3d/hakoniwaTown
.\run.bat               # 或 python -m http.server 8080，打开 http://localhost:8080
node test/run.js        # 断言（程序化生成确定性 / 几何不变量 / 渲染循环）
```

程序化高低错落岛屿小镇：中央台地 + 神社丘陵 + 城堡山 + 海角灯塔，湖泊河流入海；昼夜循环（入夜亮灯、灯塔光束、摩天轮彩灯、萤火虫、水灯、烟花）、小车队与空中飞艇、数百株实例化花草与全程序化纹理。Three.js r158 本地化，支持 `file://` 直接打开。

### hakureiShrine（博麗神社 · 幻想郷の小さな社）
```bash
# 方式一：直接双击 scenes3d/hakureiShrine/hakureiShrine.html（单文件离线版）
# 方式二：源码开发版
cd scenes3d/hakureiShrine
.\run.bat            # 或 pnpm install && pnpm dev
pnpm build           # 生产构建（Vite）
```

无 UI 的三渲二微缩场景：完整的正方形博麗神社庭院——本殿/鸟居/手水舍/绘马架/石灯笼与 Q 版像素灵梦（扫地、起跳、推落叶），像一件可以拖拽、旋转、缩放欣赏的收藏级立体模型。Three.js 0.186 + Vite，所有贴图由 Canvas 程序化生成，无外部图片依赖；单文件版约 663 KB，离线可用。

### tokyoCelCity（天空都市 東京 · Celestial Metropolis）
```powershell
# 直接双击 scenes3d/tokyoCelCity/index.html 即玩，或双击 start.bat
```

单文件、零依赖的三渲二程序化东京市：2,400 m × 2,400 m 的都市在几秒内实时生成（道路 → 街区 → 运河/公园 → 路灯/电线 → 郊区/山峦，带进度条），数千栋建筑与远山；白昼 / 黄昏 / 夜三段时刻一键切换，四个预设机位（全景/街区/地标/天际线）与自动巡航；支持 WASD+QE 飞行、双击聚焦、H 隐藏界面。Three.js r159 完整内联在一个 HTML 里，无需联网。

### naiwaModel（奶蛙 NAIWA · 3D 建模）
```powershell
# 交付物（已入库）：exports/naiwa.glb（GLB）、exports/naiwa_print.stl（120mm 打印件）、renders/（成品图）
# 重建（需要 Blender 4.5+，建议开启 Cycles OptiX）
cd scenes3d/naiwaModel
blender -b --factory-startup --python scripts/build_naiwa.py     # 重建模型 + 导出 GLB
blender -b model/naiwa.blend --python scripts/render_final.py -- --views hero,face,sheet
python scripts/postprocess.py                                    # 合成三视图 / 转台 GIF
blender -b --factory-startup --python scripts/make_print.py      # 120 mm 水密 STL
```

依据官方三视图程序化重建的「奶蛙」3D 形象：Catmull-Rom 梨形躯干 + 体素重网格 + 顶点色奶白肚皮，全流程 Python 脚本化生成，含 GLB / 水密 STL / 主视觉 / 三视图 / 360° 转台全套交付物。

### rainMart（星降るマート · 雨夜便利店）
```bash
cd scenes3d/rainMart
.\start.bat             # 一键启动（http://127.0.0.1:4173；无 Node 时自动打开单文件版）
# 或直接双击 start.html（单文件离线版，file:// 可用）
```

三渲二雨夜便利店街角微缩模型：便利店、邻家咖啡店与小巷、街景道具全几何建模；3600 条 GPU 雨丝、檐口滴水、水花与涟漪、低空薄雾，玻璃雨痕与湿地霓虹反光，雨棚下的街道会自动避雨。纯 canvas 全屏渲染、无任何 UI；Three.js 本地化，源码模块版与单文件版均可离线运行。

### stillwater（STILLWATER · 室内泳池建筑漫游）
```bash
cd scenes3d/stillwater
.\start.bat             # 一键启动（自动安装依赖并打开 http://127.0.0.1:5173）
npm run dev             # 手动启动
npm run build           # 生产构建（tsc --noEmit + vite build）
npm run shots:final     # 截图验证（需先启动 dev server）
```

单场景 PV 质感的室内泳池建筑漫游 Demo：24m × 52m 拱顶泳池大厅、瓷砖着色器、水面折射与 72×48×112 烘焙 GI 体积；开场电影式运镜后进入自由漫游与摄影模式（曝光 / 焦距 / 保存 PNG）。全部几何与细节程序化生成，仅字体来自 Fontsource。

### hoshifuruHakoniwa（星落町 · Hoshifuru Hakoniwa）
```bash
cd scenes3d/hoshifuruHakoniwa
# 直接双击 index.html（单文件离线版），或：
pnpm install && pnpm dev
pnpm build          # 重新生成内联单文件
```

「星落町」是一座盛在胡桃木托盘里的 3D 箱庭小镇：钟塔、旅店、公会堂、花店、面包房、水车磨坊、林间茶室、海边茶屋、观测站、风车、灯塔与六角凉亭；完整昼夜、潮汐、缆车、热气球、帆船与时间光轨。所有地形、建筑、树木、船只、招牌纹理与夜空都由代码实时生成。

### aetherGarden（浮光庭 · Aether Garden）
```bash
cd scenes3d/aetherGarden
# 直接双击 index.html（单文件离线版），或：
pnpm install && pnpm dev
pnpm build          # 重新生成内联单文件
```

「浮光庭」是一座悬在云海与星野之间的观星花园：三座主浮岛、星晷台、月洞门、观云亭、风铃祠、瀑布与云桥；白昼安静，入夜后星星、极光、月牙、萤火与愿灯依次出现。所有地形、植物、云层与星图均由代码实时生成，无外部模型或图片素材。

### pocketIsles（POCKET ISLES · 掌心屿）

双击 [scenes3d/pocketIsles/index.html](../scenes3d/pocketIsles/index.html) 进入体素小岛。拖动旋转、滚轮或双指缩放，点「搭建」添加彩色方块。「AI 手势」可选，授权后在浏览器内识别张手、握拳和捏合。运行 `npm test -- pocketIsles` 验证场景、编辑历史和手势判定。

### alpineLoop（ALPINE LOOP · 山线慢车）

双击 [scenes3d/alpineLoop/index.html](../scenes3d/alpineLoop/index.html) 乘坐环湖慢车。点击景点跳转，按 C 切换机位，按 T 选择晴昼、落日或星夜，按 P 保存沿途照片和带景点印章的明信片。运行 `npm test -- alpineLoop` 验证线路、车厢和场景。

### teyvatAtlas（TEYVAT VOXEL ATLAS · 提瓦特·体素图志）

双击 [scenes3d/teyvatAtlas/index.html](../scenes3d/teyvatAtlas/index.html) 浏览大陆和六张独立地图。按 `/` 查看分区或搜索地点，右键拖动旋转，滚轮缩放。右侧下载按钮可导出本层 GLB 或无标注 PNG。地形和建筑经过艺术化简。运行 `npm test -- teyvatAtlas` 验证地名、地形和模型。

## 🌐 webApps

### cyberAcademy（CYBER ACADEMY · 赛博安全学院）
```powershell
cd webApps/cyberAcademy
.\start.ps1          # 自动：生成练习素材 → 启动游戏+靶场 → 打开浏览器
node test/audit.js   # 断言，分散在 8 个测试文件（见项目 README）
```

或手动启动：`node server.js`（游戏 http://localhost:8080，靶场 http://127.0.0.1:8090）；只想玩网页版可直接双击 `index.html`（纯前端零依赖）。

### historyReader（HISTORY READER · 历史朗读者）
```bash
cd webApps/historyReader
npm install             # 首次安装（仅 sql.js）
.\start.bat             # 或 node server.js，打开 http://localhost:8769
npm test                # 单元测试（安全边界 / 叙事 / 上传归一化）
```

把你的浏览器历史变成一首关于今天的小说：自动检测 Chrome / Edge 的 SQLite 历史数据库，按行为节奏（专注/寻找/漂移/切换）分章生成文学叙事；历史不可用时支持上传 JSON。所有数据只在本地处理，不上传任何服务器。

### personalOs（我的个人操作系统）
```bash
cd webApps/personalOs
npm install             # 首次安装依赖
.\start.bat             # 或 npm run dev（开发模式，http://localhost:5180）
npm test                # 测试（Vitest：内核 / 磁盘 / 终端 / 窗口管理 / PWA）
npm run build           # 构建 + 生成种子磁盘镜像
npm start               # 生产模式：静态产物 + 磁盘 API
```

把个人网站做成一"台可以开机、可以折腾的电脑"：桌面 + 菜单栏 + Dock + 启动器（Ctrl/Cmd+K）、可拖拽八向缩放的窗口、九个应用（关于我 / 项目 / 联系 / 文件 / 终端 / 音乐 / 系统设置 / 任务管理器 / 记事本）、真终端（30+ 命令、重定向、Tab 补全）与 chiptune 音乐播放器；外加一块 256 KiB 的虚拟磁盘（FAT-lite 文件系统，镜像就是 `disk/disk.img`，可从浏览器真实读写）。玻璃拟态外观、明暗双主题、PWA 离线外壳、移动端适配。需要 Node 20+。

### taoRan（TAORAN STUDIO · 陶然制器）

双击 [webApps/taoRan/index.html](../webApps/taoRan/index.html) 打开陶艺工作台。左右拖动器身塑形，拖动空白处旋转，选釉色、加纹饰和落款。藏品架保存在本机，可导出 PNG、GLB 或 JSON 工程。运行 `npm test -- taoRan` 验证器型、网格和工程读写。

## 🧰 devTools

### aiCompiler（AI COMPILER · AI 编译器）
```bash
cd devTools/aiCompiler
npm install          # 首次安装依赖（含 Electron）
npm start            # 或直接双击 启动.bat
npm test             # 单元测试（node --test）
```

首次打开后到「设置」页填写 OpenAI 兼容接口（如 DeepSeek）的地址 / 密钥 / 模型，即可让 AI 模拟运行编辑器中的代码，还支持 AI 提问、生成代码、代码解释、错误自动修复、Markdown 预览等功能。

### shitMover（自动搬史程序 · B 站）
```powershell
cd devTools/shitMover
python -m pip install -r requirements.txt
python -m playwright install chromium     # 首次运行前安装浏览器
python shit_mover.py login                # 扫码登录一次，登录态存入 browser_profile/
python shit_mover.py scan                 # 只检索、统计 @ 比例，不发布
python shit_mover.py run --dry-run        # 预览完整发布计划
python -m unittest discover -s tests -p "test_*.py"   # 单元测试
```

自动检索 B 站视频、统计评论区 @ 好友比例，按阈值筛选后自动在评论区 @ 好友（单条最多 10 人、自动分块、默认去重）；支持指定 UID 模式与 `一键搬史.bat`。评论只包含 @，请仅用于少量、经好友同意的分享。

## 🎨 webArt

### bikeArt（BIKE ART · 骑车）
```bash
# 直接双击 webArt/bikeArt/index.html（作品索引页）
# 或双击其中任意作品文件：bike0931/pelican-bike.html 等
```

三张单文件 SVG 动画小画：海边的鹈鹕 · 骑单车 / 骑车的鹈鹕 / 艾玛骑车。纯 SVG + SMIL，零脚本、零依赖、离线可用。

### lumenBay（光湾市 · LUMEN BAY）
```bash
# 直接双击 webArt/lumenBay/index.html（file:// 可用）
# 或起静态服务器：python -m http.server 8000 → http://localhost:8000
```

一座会呼吸的像素海港：清晨 / 黄昏 / 夜景三套光照、天气、生活节奏与生成式配乐；`1` / `2` / `3` 切换时刻，`M` 静音，点击行人打招呼、移动鼠标搅动海风。画面与声音全部由 Canvas 2D + Web Audio 实时生成，无图片 / 音频素材、无第三方库、无构建步骤。

### imaginedWeather（臆候局 · The Bureau of Imagined Weather）
```bash
cd webArt/imaginedWeather
npm start           # 打开 http://127.0.0.1:4173
```

「臆候局」是一个虚构的气象机构，也是一件可以直接在浏览器里体验的生成式数字装置：写下一段感受，它从雾 / 雨 / 雪 / 雷暴 / 光晕 / 风 / 余烬七个气候家族中推断出一场天气，生成名称、云图、读数、体感与一段观察记录；轻触玻璃可以扰动天气，打开声场能听见 Web Audio 实时合成的空气、雨声与和声，还可以导出 1200 × 1600 的标本卡。

### stellarPost（星海邮局 · STELLAR POST）
```bash
cd webArt/stellarPost
.\start.bat            # 一键启动并打开 http://127.0.0.1:5177/
# 或：node server.js --no-open
```

把想说的话寄给夜空：写下 80 字以内的一句话，它会在 Canvas 星图里变成一颗星；鼠标靠近时星星让开、与光标连成星座线，悬停或 Tab 聚焦即可读信。零第三方依赖、零构建，服务端渲染星图（关掉 JS 也能读），数据落盘为 `data/wishes.json`，仅监听本机。

### koiMelody（KOI MELODY · 听鲤）

双击 [webArt/koiMelody/index.html](../webArt/koiMelody/index.html) 打开荷塘。点按或拖动水面弹奏，选曲后可跟着涟漪合奏。按 R 录制自己的演奏，再按一次结束。运行 `npm test -- koiMelody` 验证鱼群、录音和导出。

### shanWai（SHANWAI · 山外）

双击 [webArt/shanWai/index.html](../webArt/shanWai/index.html) 即可作画。拖动日月、轻触湖面，打开「调景」调整山势、云雾和松林。点击爱心收藏构图，导出时可选择是否保留题字。运行 `node scripts/test-all.js shanWai` 验证构图和收藏数据。
