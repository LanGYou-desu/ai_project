# 全项目本地启动与测试速查

[返回仓库总目录](../README.md) · [档案馆维护指南](../scripts/README.md)

本文档汇总各项目的本地启动与自动化测试命令。所有命令默认从仓库根目录出发；完整玩法、按键说明、前置依赖与安全边界请参阅各项目目录下的 `README.md`。

快速跳转：[网页游戏（33）](#网页游戏gamesweb) · [桌面游戏（6）](#桌面游戏gamesdesktop) · [三维世界（16）](#三维世界scenes3d) · [网页应用（4）](#网页应用webapps) · [开发工具（3）](#开发工具devtools) · [生成艺术（9）](#生成艺术webart)

---

## 网页游戏（`gamesWeb/`）

### daySea · 昼海行纪

保留资源目录，双击 [index.html](../gamesWeb/daySea/index.html) 离线游玩。点击地标或用 WASD 航行，Shift 乘风，E 交互，M 海图，J 日志，B 船舱。详见[航海指南](../gamesWeb/daySea/README.md)。

```bash
npm test -- daySea
node gamesWeb/daySea/test/browser.js
```

### lanternFin · 灯鳍洄游

双击 [index.html](../gamesWeb/lanternFin/index.html) 离线游玩。WASD 游动，空格放灯波，Shift 冲刺，M 看海图，Esc 暂停和改装。也支持触控。详见[洄游指南](../gamesWeb/lanternFin/README.md)。

```bash
node gamesWeb/lanternFin/build.js
npm test -- lanternFin
node gamesWeb/lanternFin/test/browser.js
```

### antlerRail · 候春列车

双击 [index.html](../gamesWeb/antlerRail/index.html) 离线游玩。A / D 行走，W / S 换层，E 调查，F 翻票，G 引路，M 乘车，B 进出街区，J 查看手账或街区风俗册，H 查看 8K 全景。详见[旅行指南](../gamesWeb/antlerRail/README.md)。

```bash
npm test -- antlerRail
node gamesWeb/antlerRail/test/browser.js
node gamesWeb/antlerRail/test/walk.js
```

### windFolio · 风迹绘卷

保留项目目录，双击 [index.html](../gamesWeb/windFolio/index.html) 离线启程。WASD 移动，E 交谈或上下船，G 引路，M 海图，J 手记。详见[旅行指南](../gamesWeb/windFolio/README.md)。

```bash
npm test -- windFolio
node gamesWeb/windFolio/test/browser.js
```

### sunHart · 负日之鹿

双击 [index.html](../gamesWeb/sunHart/index.html) 离线游玩。WASD 行走，G 引路，F 切换日月，E 交互，M 看星图，J 翻阅见闻。详见[旅人手册](../gamesWeb/sunHart/README.md)。

```bash
node gamesWeb/sunHart/build.js
npm test -- sunHart
```

### saltWake · 蜃海邮差

双击 [index.html](../gamesWeb/saltWake/index.html) 离线游玩。F 巡航，A / D 转向，E 进入回潮镜，M 打开航图，J 翻阅邮袋。详见[驾驶手册](../gamesWeb/saltWake/README.md)。

```bash
node gamesWeb/saltWake/build.js
npm test -- saltWake
```

### ebbLight · 逆潮灯塔

双击 [index.html](../gamesWeb/ebbLight/index.html) 离线游玩。按 R 调谐收报机，F 举起望远镜，E 核对船只，H 请求提示。详见[值班手册](../gamesWeb/ebbLight/README.md)。

```bash
node gamesWeb/ebbLight/build.js
npm test -- ebbLight
```

### prismChime · 琉光音匣

双击 [index.html](../gamesWeb/prismChime/index.html) 离线游玩。拖动金色手柄或按 Q / E 旋转光学元件，让光束照亮音铃。详见[操作说明](../gamesWeb/prismChime/README.md)。

```bash
node gamesWeb/prismChime/build.js
npm test -- prismChime
```

### mossBastion · 苔堡守卫

双击 [index.html](../gamesWeb/mossBastion/index.html) 离线游玩。点圆形地基建塔，按空格迎战，用数字键 1、2 施放陨火和冰封。详见[防守手册](../gamesWeb/mossBastion/README.md)。

```bash
node gamesWeb/mossBastion/build.js
npm test -- mossBastion
```

### pineAngler · 松湖垂钓

双击 [index.html](../gamesWeb/pineAngler/index.html) 离线游玩。点水面抛竿，看到提竿提示就按空格，收线时注意红蓝两区。详见[钓鱼手册](../gamesWeb/pineAngler/README.md)。

```bash
node gamesWeb/pineAngler/build.js
npm test -- pineAngler
```

### cloudRail · 云上列车

双击 [index.html](../gamesWeb/cloudRail/index.html) 即可离线游玩。点击或拖动浮空岛铁轨与齿轮，接通十五座车站的邮路。详见[项目指南](../gamesWeb/cloudRail/README.md)。

```bash
node gamesWeb/cloudRail/build.js
npm test -- cloudRail
```

### vacantFloor · 空层

双击 [index.html](../gamesWeb/vacantFloor/index.html) 即可离线游玩。用 WASD 移动、鼠标转向、E 互动、F 开关手电。详见[项目指南](../gamesWeb/vacantFloor/README.md)。

```bash
node gamesWeb/vacantFloor/build.js
npm test -- vacantFloor
```

### netime · 网络时光机

```bash
cd gamesWeb/netime
.\start.bat                # 一键启动（或直接双击 index.html）
node tests/run.js          # 单元测试（含 headless 全通关）
```

纯前端零依赖，双击 `index.html` 即玩；根目录快捷测试：`npm test -- netime`。

### soundArchaeology · LAB-7 声音考古学

```bash
cd gamesWeb/soundArchaeology
.\start.bat                # 或直接双击 index.html
node tests/run.js          # 单元测试
node tests/verify-audio.js # 音频内容校验
```

纯前端零依赖，音频素材已内嵌，无需联网；建议佩戴耳机。根目录测试：`npm test -- soundArchaeology`。

### lingua · 语言演化博物馆

```bash
cd gamesWeb/lingua
node test/run.js           # 单元测试
```

纯前端零依赖，直接双击 `index.html` 即可游玩。根目录测试：`npm test -- lingua`。

### lastBroadcast · 最后的广播

```bash
cd gamesWeb/lastBroadcast
node test/run.js           # 单元测试
```

纯前端零依赖，直接双击 `index.html` 即可游玩（Web Audio 实时合成配乐，建议佩戴耳机）。根目录测试：`npm test -- lastBroadcast`。

### ecoArk · 生态方舟

```bash
cd gamesWeb/ecoArk
.\start.bat                # 或直接双击 index.html
node test/run.js           # 单元测试（含确定性与剧情目标回归）
```

纯前端零依赖微观生态模拟，直接双击 `index.html` 即可运行。根目录测试：`npm test -- ecoArk`。

### unlit · 无光之城

```bash
cd gamesWeb/unlit
.\start.bat                # 或直接双击 index.html（务必佩戴耳机）
node test/run.js           # 单元测试（含全流程通关）
node test/smoke-browser.js # 浏览器冒烟测试
```

纯前端零依赖听觉叙事作品，建议佩戴耳机，按 `Tab` 切换沉浸/辅助模式。根目录测试：`npm test -- unlit`。

### synapse · 神经织造

```bash
cd gamesWeb/synapse
.\start.bat                # 或直接双击 index.html
node test/run.js           # 单元测试（引擎 / 梯度校验 / 收敛）
node test/smoke-ui.js      # 前端冒烟测试
```

纯前端零依赖交互式神经网络教学沙盒。根目录测试：`npm test -- synapse`。

### inkSaga · 墨战·天书纪

```bash
cd gamesWeb/inkSaga
.\start.bat                # 一键启动（或 node server.js，访问 http://127.0.0.1:7337）
node test/run.js           # 单元测试
```

汉字手写战斗作品，本地服务由 Node.js 驱动，零第三方依赖。根目录测试：`npm test -- inkSaga`。

### loom · 织机编程

```bash
cd gamesWeb/loom
.\start.bat                # 或直接双击 index.html
node test/run.js           # 单元测试（引擎 / DSL / 纹样库 / 像素校验）
node test/smoke-ui.js      # 界面冒烟测试
node tools/render-png.js all preview
```

纯前端零依赖打孔卡片织造编程工作室。根目录测试：`npm test -- loom`。

### outlawCity · 亡命都市 3D

```bash
cd gamesWeb/outlawCity
# 直接双击 index.html（需开启浏览器 WebGL）或运行静态服务器
node test/run.js           # 单元测试（数学 / 任务状态机 / 渲染冒烟）
```

纯前端零依赖第三人称 3D 开放世界。根目录测试：`npm test -- outlawCity`。

### HollowSignal · 空洞信号

```bash
cd gamesWeb/HollowSignal
npm ci
npm start                  # 启动本地服务并打开 http://127.0.0.1:4173
npm test                   # 浏览器冒烟测试（需 Edge / Chromium）
```

第一人称 WebGL2 心理恐怖短篇，建议佩戴耳机。根目录测试：`npm test -- HollowSignal`。

### neonVice · 霓虹罪城

```bash
cd gamesWeb/neonVice
# 直接双击 index.html 即可离线游玩
node test/run.js           # 单元测试
```

纯前端零依赖俯视角霓虹雨夜驾驶与剧情作品。根目录测试：`npm test -- neonVice`。

### viceBayHorizon · 罪恶湾地平线

```bash
cd gamesWeb/viceBayHorizon
npm ci
npm run dev -- --host 127.0.0.1
npm run build              # 类型检查与生产构建
```

基于 TypeScript、Three.js 与 Vite 的双主角 3D 海湾驾驶冒险。根目录构建校验：`npm test -- viceBayHorizon`。

### aoTaiTrail · 鳌太线

```bash
cd gamesWeb/aoTaiTrail
# 直接双击 aoTaiTrail.html 离线游玩（需 WebGL）
node test/run.js           # 单元测试
```

真实高程数据驱动的高海拔风雪搜救作品。根目录测试：`npm test -- aoTaiTrail`。

### caveEcho · 潜渊

```bash
cd gamesWeb/caveEcho
# 直接双击 caveEcho.html 离线游玩（需 WebGL）
node test/run.js           # 单元测试
```

七处洞穴自由探索与五卷水下调查档案。根目录测试：`npm test -- caveEcho`。

### fieldArchive · 绝境档案

```bash
# 直接双击 gamesWeb/fieldArchive/fieldArchive.html 离线游玩
node gamesWeb/fieldArchive/build.js    # 重建各篇与合并版
node gamesWeb/fieldArchive/test.mjs    # Edge 离线浏览器验证
```

《鳌太线》与《潜渊》合并发行版，包含专属「湖底回声」过渡彩蛋。

### midnightBreak · 午夜清台

```bash
cd gamesWeb/midnightBreak
# 直接双击 index.html 离线游玩（需 WebGL）
node build.js              # 修改源码后重建单文件版
node test/run.js           # 单元测试
```

十二局故事台球、本地双人对局与自由练球模式。根目录测试：`npm test -- midnightBreak`。

### ringfallPatrol · 环影低飞

```bash
cd gamesWeb/ringfallPatrol
# 直接双击 index.html 离线游玩（需 WebGL）
node build.js              # 修改源码后重建单文件版
node test/run.js           # 单元测试
```

低空双发侦察机峡谷飞行与扫描任务。根目录测试：`npm test -- ringfallPatrol`。

### starfallVault · 沉星仪

```bash
cd gamesWeb/starfallVault
# 直接双击 index.html 离线游玩（需 WebGL）
node build.js              # 修改源码后重建单文件版
node test/run.js           # 单元测试
```

灯塔工作台机械齿轮与星图解谜。根目录测试：`npm test -- starfallVault`。

### tideHaven · 潮汐镇

```bash
cd gamesWeb/tideHaven
# 直接双击 index.html 离线游玩（需 WebGL）
node build.js              # 修改源码后重建单文件版
node test/run.js           # 单元测试
```

十八天六角海岛重建与灯塔修复模拟经营。根目录测试：`npm test -- tideHaven`。

### wayHome · 归途 · 第十三张车票

```bash
cd gamesWeb/wayHome
# 直接双击 index.html 离线游玩
node build.js              # 修改源码后重建单文件版
node test/run.js           # 单元测试
```

四条独立路线与共同终章汇合的多线叙事合集。根目录测试：`npm test -- wayHome`。

---

## 桌面游戏（`gamesDesktop/`）

### devsaga · 程序员模拟器

```bash
cd gamesDesktop/devsaga
python main.py --web       # 网页版（http://127.0.0.1:8766）
python main.py             # 终端版
python main.py --bot       # 机器人 10 场景全通关演示
python -m unittest discover -s tests -p "test_*.py"
```

Windows 可双击 `启动DevSaga.bat`。需要 Python 3.10+，零第三方依赖。根目录测试：`npm test -- devsaga`。

### shellQuest · ARCHIVE-7 真实文件历险

```bash
cd gamesDesktop/shellQuest
.\start.bat                # 一键生成真实沙盒目录并启动（或 node server.js）
node test/run.js           # 单元测试（确定性 / 沙盒安全 / 全通关）
```

在隔离的 `world/` 目录中以受限白名单命令真实解谜。根目录测试：`npm test -- shellQuest`。

### theVanished · 桌面悬疑事件

```bash
cd gamesDesktop/theVanished
.\start.bat                # 一键启动（或 node server.js）
node test/run.js           # 单元测试
```

结合真实 Windows Toast 通知与本地 `evidence/` 文件的实时桌面悬疑剧。根目录测试：`npm test -- theVanished`。

### desktopSiege · 桌面保卫战

```bash
cd gamesDesktop/desktopSiege
.\start.bat                # 一键启动（或 node server.js）
node test/run.js           # 单元测试
```

只读扫描本地目录文件名与进程列表生成独一无二的波次战场。根目录测试：`npm test -- desktopSiege`。

### houseGuest · 桌灵·房客

```bash
cd gamesDesktop/houseGuest
python main.py             # 启动桌灵并在首次运行时生成 vfsystem/
python -m unittest discover -s tests -t .
```

需要 Python 3.10+，纯标准库零依赖、不联网。根目录测试：`npm test -- houseGuest`。

### pukeyPilot · 酒局领航员

独立 Git 仓库维护：[LanGYou-desu/PukeyPilot](https://github.com/LanGYou-desu/PukeyPilot)（Windows x64 / .NET，详见独立仓库安装说明）。

---

## 三维世界（`scenes3d/`）

### abyssAtlas · 来自深渊 · 奈落图志

双击 [index.html](../scenes3d/abyssAtlas/index.html) 即可离线浏览。按 `M` 切换纵横等比例剖面，数字键 `0`–`7` 与方向键切换层级与地貌，空格启停自动导览。详见[项目指南](../scenes3d/abyssAtlas/README.md)。

```bash
node scenes3d/abyssAtlas/build.js
npm test -- abyssAtlas
```

### stillBonsai · 寸山

双击 [index.html](../scenes3d/stillBonsai/index.html) 离线打开。拖动环绕掌叶枫，切换四季和盆釉，点选枝叶修剪，导出横竖版 5K 壁纸。详见[项目指南](../scenes3d/stillBonsai/README.md)。

```bash
node scenes3d/stillBonsai/build.js
npm test -- stillBonsai
```

### cloudCitadel · 云山巨城

双击 [index.html](../scenes3d/cloudCitadel/index.html) 离线游览。支持随云舟巡览六处景致、自由飞行与夕照/月夜/晴岚时刻切换。详见[项目指南](../scenes3d/cloudCitadel/README.md)。

```bash
node scenes3d/cloudCitadel/build.js
npm test -- cloudCitadel
```

### september11 · 九月十一日

双击 [index.html](../scenes3d/september11/index.html) 离线观看。空格播放或暂停，L 切换并固定地点，C 切换机位，A 恢复自动转场。按 4 跳到五角大楼，按 6 跳到宾州林地。含撞击、坠毁和倒塌画面。详见[重建范围与资料来源](../scenes3d/september11/README.md)。

```bash
node scenes3d/september11/build.js
npm test -- september11
```

### carShowroom · 跑车展厅

```bash
cd scenes3d/carShowroom
.\start.bat                # 一键启动（或 node server.js，访问 http://127.0.0.1:8080）
node test/run.js           # 单元测试
```

离线 Three.js Ferrari 458 交互式 PBR 展厅。根目录测试：`npm test -- carShowroom`。

### hakoniwaTown · 箱庭小镇

```bash
cd scenes3d/hakoniwaTown
.\run.bat                  # 或直接双击 index.html / 起本地静态服务
node test/run.js           # 单元测试
```

程序化浮岛小镇，完整昼夜循环与交通动效，支持离线运行。根目录测试：`npm test -- hakoniwaTown`。

### hakureiShrine · 博丽神社

```bash
# 方式一：直接双击 scenes3d/hakureiShrine/hakureiShrine.html（单文件离线版）
# 方式二：开发源码模式
cd scenes3d/hakureiShrine
.\run.bat                  # 或 pnpm install && pnpm dev
pnpm build                 # 生产构建
```

无 UI 三渲二微缩博丽神社庭院与 Q 版像素灵梦。

### tokyoCelCity · 天空都市 東京

```bash
# 直接双击 scenes3d/tokyoCelCity/index.html 或 .\start.bat
```

单文件零依赖三渲二程序化都市，内联 Three.js r159。

### naiwaModel · 奶蛙 3D 建模

```powershell
# 成品交付物位于 exports/naiwa.glb、exports/naiwa_print.stl、renders/
# 如需脚本重建（需 Blender 4.5+）：
cd scenes3d/naiwaModel
blender -b --factory-startup --python scripts/build_naiwa.py
blender -b model/naiwa.blend --python scripts/render_final.py -- --views hero,face,sheet
python scripts/postprocess.py
blender -b --factory-startup --python scripts/make_print.py
```

全流程 Python 脚本化重建的「奶蛙」3D 角色模型与打印件交付包。

### rainMart · 雨夜便利店

```bash
cd scenes3d/rainMart
.\start.bat                # 启动 http://127.0.0.1:4173（无 Node 时回退单文件版）
# 或直接双击 start.html（单文件离线版）
```

三渲二雨夜便利店街角微缩模型，离线可用。

### stillwater · 室内泳池

```bash
cd scenes3d/stillwater
.\start.bat                # Windows 一键安装并启动（http://127.0.0.1:5173）
npm ci
npm run dev -- --host 127.0.0.1
npm run build              # 类型检查与生产构建
```

基于烘焙 GI 与自定义着色器的 PV 质感室内泳池建筑漫游。

### hoshifuruHakoniwa · 星落町

```bash
cd scenes3d/hoshifuruHakoniwa
# 直接双击 index.html（单文件离线版），或源码开发：
pnpm install
pnpm dev
pnpm build
```

全程序化生成的胡桃木托盘 3D 箱庭小镇。

### aetherGarden · 浮光庭

```bash
cd scenes3d/aetherGarden
# 直接双击 index.html（单文件离线版），或源码开发：
pnpm install
pnpm dev
pnpm build
```

云海与星野之间的程序化观星浮岛花园。

### pocketIsles · 掌心屿

```bash
cd scenes3d/pocketIsles
# 直接双击 index.html 离线游玩（AI 手势模式需摄像头授权）
node test/run.js           # 单元测试
```

可搭建、可导出且支持可选手势交互的体素小岛。根目录测试：`npm test -- pocketIsles`。

### alpineLoop · 山线慢车

```bash
cd scenes3d/alpineLoop
# 直接双击 index.html 离线体验
node test/run.js           # 单元测试
```

环湖微缩小火车漫游与明信片摄影模式。根目录测试：`npm test -- alpineLoop`。

### teyvatAtlas · 提瓦特 · 体素图志

```bash
cd scenes3d/teyvatAtlas
# 直接双击 index.html 离线浏览
node test/run.js           # 单元测试
```

多地图体素地理沙盘，支持地名搜索与 GLB / PNG 导出。根目录测试：`npm test -- teyvatAtlas`。

---

## 网页应用（`webApps/`）

### cyberAcademy · 赛博安全学院

```powershell
cd webApps/cyberAcademy
.\start.ps1                # 生成练习素材并启动游戏 + 本地靶场
node server.js --no-lab    # 仅启动前端课程服务（或直接双击 index.html）
node test/audit.js         # 审计断言（共 8 套测试见项目 README）
```

根目录测试：`npm test -- cyberAcademy`。

### historyReader · 历史朗读者

```bash
cd webApps/historyReader
npm ci
.\start.bat                # 或 npm start（访问 http://localhost:8769）
npm test                   # 单元测试
```

仅在本地读取浏览器历史或上传的 JSON 生成叙事短篇，数据不离机。根目录测试：`npm test -- historyReader`。

### personalOs · 我的个人操作系统

```bash
cd webApps/personalOs
npm ci
npm run dev                # 开发模式（http://localhost:5180）
npm test                   # Vitest 单元测试
npm run build              # 构建前端并生成种子虚拟磁盘
npm start                  # 生产模式
```

需要 Node.js 20+，含真实可读写 256 KiB 虚拟磁盘与九个桌面应用。根目录测试：`npm test -- personalOs`。

### generateNaiwa · 奶蛙工坊

打开 [index.html](../webApps/generateNaiwa/index.html)，选一张示例图或拖入本地照片，点击「开始变身」。导出 PNG 或 GIF 后可清空图片。离开页面会取消处理并释放临时图片。根目录运行 `npm test -- generateNaiwa` 检查像素重排。

### taoRan · 陶然制器

```bash
cd webApps/taoRan
# 直接双击 index.html 打开离线陶艺工作台
node test/run.js           # 单元测试
```

支持拉坯塑形、选釉施纹、落款与 GLB / PNG / JSON 导出。根目录测试：`npm test -- taoRan`。

---

## 开发工具（`devTools/`）

### gameBreak · 游戏间歇助手

从[作品页](https://langyousaikyo.top/#work/gameBreak)下载完整包并解压，在 Windows 10 2004 及以上的 x64 系统中运行 `run/GameBreak-Setup.exe`。安装包自带 .NET 8 运行环境，网页功能需要 Microsoft Edge。仓库仅含源码，构建方法及窗口识别限制见[使用说明](../devTools/gameBreak/README.md)。

```bash
npm test -- gameBreak
```

### aiCompiler · AI 编译器

```bash
cd devTools/aiCompiler
npm ci
npm start                  # 或双击 启动.bat
npm test                   # 单元测试
```

Electron + Monaco 桌面编辑器，接入 OpenAI 兼容接口流式模拟运行与辅助编程。根目录测试：`npm test -- aiCompiler`。

### shitMover · 自动搬史程序（B 站）

```powershell
cd devTools/shitMover
python -m pip install -r requirements.txt
python -m playwright install chromium
python shit_mover.py login               # 扫码登录并本地保存登录态
python shit_mover.py scan                # 仅检索统计，不发布
python shit_mover.py run --dry-run       # 预演发布计划
python -m unittest discover -s tests -p "test_*.py"
```

同时提供图形界面（`图形界面.bat` / `python gui.py`）与一键脚本（`一键搬史.bat`）。根目录测试：`npm test -- shitMover`。

---

## 生成艺术（`webArt/`）

### auroraLoom · 极光织夜

双击 [index.html](../webArt/auroraLoom/index.html) 离线打开。选一种颜色划过夜空，点击湖面激起涟漪，按 S 保存 5K 壁纸。详见[绘制指南](../webArt/auroraLoom/README.md)。

```bash
node webArt/auroraLoom/build.js
npm test -- auroraLoom
```

### tideCarver · 潮汐刻岛

双击 [index.html](../webArt/tideCarver/index.html) 离线打开。拖动画出陆地或水道，选择两处深水规划航线，按 S 导出 5K 壁纸。详见[海图指南](../webArt/tideCarver/README.md)。

```bash
node webArt/tideCarver/build.js
npm test -- tideCarver
```

### windInBloom · 风过花野

双击 [index.html](../webArt/windInBloom/index.html) 离线欣赏。移动指针带起风，双击放大，用右上角下载按钮导出当前取景或 5K 全幅 PNG。详见[作品指南](../webArt/windInBloom/README.md)。

```bash
node webArt/windInBloom/build.js
npm test -- windInBloom
```

### bikeArt · 骑行绘本

```bash
# 直接双击 webArt/bikeArt/index.html，或打开 bike0931/、bike1017/ 下任意单文件 HTML
```

三幅零脚本、零依赖的纯 SVG + SMIL 动画插画。

### lumenBay · 光湾市

```bash
# 直接双击 webArt/lumenBay/index.html（或起本地静态服务）
```

Canvas 2D 与 Web Audio 实时生成的像素海港，支持清晨 / 黄昏 / 夜景三段时刻。

### imaginedWeather · 臆候局

```bash
cd webArt/imaginedWeather
npm start                  # 启动 http://127.0.0.1:4173
```

将文字感受转化为气候读数、动态云图、实时声场与可导出标本卡的生成装置。

### stellarPost · 星海邮局

```bash
cd webArt/stellarPost
.\start.bat                # 启动 http://127.0.0.1:5177（或 node server.js --no-open）
```

零第三方依赖本地星图邮局，数据落盘至 `data/wishes.json`，仅监听本机。

### koiMelody · 听鲤

```bash
cd webArt/koiMelody
# 直接双击 index.html 体验交互式荷塘演奏
node test/run.js           # 单元测试
```

根目录测试：`npm test -- koiMelody`。

### shanWai · 山外

```bash
cd webArt/shanWai
# 直接双击 index.html 体验交互式水墨山水创作
node test/run.js           # 单元测试
```

根目录测试：`npm test -- shanWai`。
