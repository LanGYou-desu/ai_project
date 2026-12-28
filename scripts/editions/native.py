"""Only approved code and generated bundles may replace entries in a clean export."""
import hashlib
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
PROJECTS = {}


def group(folder, **specs):
    for key, value in specs.items():
        label, *files = value.split('|')
        PROJECTS[key] = ROOT/folder/key, label, files[0].split() if files else []


group('gamesWeb',
      ecoArk='渠上修建蓄水池，断流时自动供水最多六个月|index.html css/style.css js/main.js js/view.js js/shared/sim.js js/shared/savefile.js',
      soundArchaeology='框选录音估算基频，按检测频率带通试听|index.html css/style.css js/audio-lab.js js/app.js',
      lingua='跨语系对照词形，交换年代、筛选变化，收藏和分享保留对照位置|css/style.css js/treeview.js js/main.js js/shared/storage.js',
      lastBroadcast='收到求援回电时，可用 12 精力手摇发电一次，在结局中回顾救援|css/style.css js/main.js js/shared/engine.js js/shared/storage.js test/engine.test.js',
      loom='连续绘制对称提花，逐行错针，撤销或重做织面变换|index.html css/style.css js/app.js js/fabric.js',
      netime='从上次线索页继续调查，按内容与来源检索笔记，误删可撤销|index.html css/style.css js/app.js js/puzzle.js',
      unlit='按 R 探测五个方向，听取墙距和通路|index.html js/render.js css/style.css js/main.js js/shared/engine.js',
      synapse='查看训练集误判，按预测偏差逐点定位|index.html css/style.css js/main.js js/render.js js/shared/rng.js js/shared/trainer.js',
      inkSaga='六位首领各有破印字，完美破印延长两秒，书写相生积蓄墨潮|public/js/save.js public/js/game/enemies.js public/index.html public/css/main.css public/js/main.js public/js/game/battle.js',
      outlawCity='步行、倒退和横移时膝踝联动，载客按舒适度收取小费|js/missions.js js/render3d.js js/police.js js/main.js test/run.js',
      HollowSignal='手电增添滚花调焦环，按住 Q 收窄光束|index.html src/engine/Player.js src/game/Game.js',
      viceBayHorizon='快艇直线提速滑航，空格压下调节板急转',
      neonVice='拉手刹漂移蓄能，松开手刹回正给油获得出弯加速')
group('gamesDesktop',
      desktopSiege='观察红色预警线，冲刺截断 EXE 突袭或反弹弹幕|lib/engine.js public/game.js test/run.js',
      devsaga='切换算法题自动保留草稿，点击侧栏回看已通过的题目|game/engine.py game/webui.py web/app.js web/style.css',
      shellQuest='对照文件、补全命令，连续输入时按顺序执行并保留草稿|lib/commands.js server.js public/app.js public/style.css',
      theVanished='案件板按已读证据更新，摘录与关系标记随当前案件保存|public/app.js public/style.css lib/engine.js test/run.js',
      houseGuest='给下一章留声，拖动房客看表情变化，长手记点击翻页|game/ghost.py game/story.py game/overlay.py tests/test_ghost.py tests/test_overlay.py',
      pukeyPilot='本地策略按目标、酒量风险和重复手牌调整留牌')
group('scenes3d',
      carShowroom='拆开轮组近看打孔制动盘、卡钳和轮毂螺栓|index.html',
      hakoniwaTown='在港口看帆船与往返渡船，双指缩放，沿七条步行路线逛小镇|index.html style.css js/main.js js/vehicles.js js/dynamics.js js/town.js test/run.js',
      tokyoCelCity='切换湾岸摩天轮和站台近景，观察桁架与列车滑门|index.html',
      aetherGarden='轻点锦池水面引来游鱼，跟随云鳐切换伴飞视角|src/main.js src/style.css dev.html index.html src/world/index.js src/world/garden.js src/world/water.js',
      hoshifuruHakoniwa='跟随缆车进站开门，再点缆车换乘对向车厢|src/main.js src/style.css dev.html index.html src/world/index.js src/world/props.js',
      hakureiShrine='重绘 64×64 像素灵梦，沿参道近看樱花、瓦当和手水舍|src/world.js src/main.js src/style.css src/shrine.js src/nature.js src/reimu.js src/reimuArt.js preview.png preview-character.png README.md',
      stillwater='仰泳标志旗横跨泳池，池畔设救生高椅和浮圈|src/scene/world.ts src/main.ts',
      rainMart='走近长椅摸摸店猫，观察眨眼与摆尾，再去售货机取饮料|styles.css src/main.js src/store.js src/props.js start.html',
      naiwaModel='调整姿势，近看莲瓣渐色、花蕊和叶面露珠')
group('webApps',
      cyberAcademy='输入 review next 轮换复习错题和未完成测验|js/core.js js/docs.js css/style.css README.md',
      personalOs='像素桌面、日夜壁纸、文件管理与磁盘备份|'
                 'index.html server.js vite.config.ts scripts/disk-sync.ts README.md DISK.md '
                 'server/disk-server.mjs server/disk-server.d.mts server/image-store.mjs '
                 'server/static-server.mjs server/static-server.d.mts '
                 'src/App.svelte src/app.css src/state.svelte.ts src/drivers/disk-http.ts '
                 'src/apps/About.svelte src/apps/Contact.svelte src/apps/Files.svelte src/apps/Music.svelte '
                 'src/apps/Notepad.svelte src/apps/Projects.svelte src/apps/Settings.svelte src/apps/TaskMgr.svelte '
                 'src/apps/Terminal.svelte src/apps/registry.ts src/kernel/disk/fsck.ts src/kernel/events.ts '
                 'src/kernel/kernel.ts src/kernel/router.ts src/kernel/terminal/commands.ts src/kernel/wm.ts '
                 'src/services/installer.ts src/services/session.ts src/services/theme.ts '
                 'src/shell/BootScreen.svelte src/shell/ContextMenu.svelte src/shell/DeskClock.svelte '
                 'src/shell/Desktop.svelte src/shell/Dock.svelte src/shell/Launcher.svelte src/shell/LoginScreen.svelte '
                 'src/shell/MenuBar.svelte src/shell/OffScreen.svelte src/shell/Toasts.svelte '
                 'src/shell/WindowFrame.svelte src/shell/viewport.ts src/ui/AppIcon.svelte src/ui/app-icons.ts '
                 'tests/disk-server.test.ts tests/editor.test.ts tests/installer.test.ts tests/kernel.test.ts '
                 'tests/services.test.ts tests/static-server.test.ts tests/ui.test.ts tests/wm.test.ts '
                 'public/favicon.svg public/manifest.webmanifest public/sw.js public/lake.webp public/night.webp',
      historyReader='选取任意两章并排对读，比较访问数并跳回原章|public/js/app.js public/css/style.css')
group('devTools',
      aiCompiler='标签按顺序保存，新建文件遇到重名时保留原件|public/editor.js public/explorer.js main.js preload.js',
      shitMover='status --report 同时标出编号重复的双方和无效分段|shitmover/cli.py tests/test_cli_helpers.py')
group('webArt',
      lumenBay='轻点渡轮亮起桅灯，观察三道船尾水纹和随风飘动的信号旗|js/scene.js',
      imaginedWeather='沿气温曲线查看四个时段，也可按比例交汇两份档案|app.js',
      bikeArt='从三幅动态插画中选片，放大看轮圈、碟片与交叉辐条|index.html bike0931/pelican-bike.html bike1017/emma-bike.html bike1017/pelican-bike.html',
      stellarPost='沿编号星图自动巡游，手动切换上一封与下一封星信|assets/js/app.js')


for key in ('ecoArk','lingua','lastBroadcast','unlit','inkSaga','netime'):
    paths = PROJECTS[key][2]
    paths.append(('public/' if key == 'inkSaga' else '')+'css/horizon.svg')
    if 'index.html' not in paths and key != 'inkSaga':
        paths.append('index.html')


def shrine(dist):
    html = (dist/'index.html').read_text('utf8')
    for ext, tag, template in [
        ('css', r'<link rel="stylesheet" crossorigin href="/assets/[^"]+">', '<style>{}</style>'),
        ('js', r'<script type="module" crossorigin src="/assets/[^"]+"></script>', '<script type="module">{}</script>')
    ]:
        asset, = (dist/'assets').glob('*.'+ext)
        value = asset.read_text('utf8')
        assert '</script' not in value.lower()
        html, count = re.subn(tag, lambda _: template.format(value), html)
        assert count == 1
    return html.encode()


def prepare(name, demo):
    root, label, paths = PROJECTS[name]
    files = {p: (root/p).read_bytes() for p in paths}
    web = {}
    stale = ()
    if name == 'pukeyPilot':
        dll = root/'bin/Release/net9.0-windows10.0.19041.0/PukeyPilot.dll'
        assert dll.stat().st_mtime >= (root/'Program.cs').stat().st_mtime
        files['Mods/PukeyPilot/PukeyPilot.dll'] = dll.read_bytes()
    elif name == 'stellarPost':
        with tempfile.TemporaryDirectory() as temp:
            preview = Path(temp)/'preview.html'
            subprocess.run(['node',str(root/'preview.mjs'),str(preview)],check=True)
            web['index.html'] = preview.read_bytes()
    elif name == 'hakureiShrine':
        files['hakureiShrine.html'] = web['index.html'] = shrine(root/'dist')
    elif name == 'rainMart':
        web['index.html'] = files['start.html']
    elif name in ('personalOs','stillwater','aetherGarden','hoshifuruHakoniwa'):
        dist = root/'dist'
        stale = (name+'/dist/assets/index-',name+'/dist/assets/dev-')
        for path in [*dist.glob('*.html'),*dist.glob('assets/*.js'),*dist.glob('assets/*.css')]:
            rel = path.relative_to(dist).as_posix()
            value = path.read_bytes()
            if name == 'stillwater':
                value = value.replace(b'url(/assets/', b'url(./').replace(b'"/assets/',b'"./assets/').replace(b'\x60/bake/gi',b'\x60./bake/gi')
            files['dist/'+rel] = value
            if name in ('personalOs','stillwater'):
                web[rel] = value
        if name == 'personalOs':
            # Keep the clean export's seed images. Never read the working disk or its backups.
            for rel in ('favicon.svg', 'manifest.webmanifest', 'sw.js', 'lake.webp', 'night.webp'):
                web[rel] = files['dist/'+rel] = files['public/'+rel]
        if name in ('aetherGarden','hoshifuruHakoniwa'):
            web['index.html'] = files['index.html']
    elif demo:
        web = {key.removeprefix('public/'): value for key, value in files.items() if not key.endswith(".md") and not key.startswith("test/")}
    prefix = '' if name in ('rainMart','stellarPost','pukeyPilot') else name+'/'
    return {prefix+p:v for p,v in files.items()}, web, stale


def refresh(html, web):
    for key, data in web.items():
        if not key.endswith(('.js','.css')):
            continue
        # Keep revalidation separate from the offline download and inline bundles.
        version = hashlib.sha256(data).hexdigest()[:10]
        html = re.sub(rb'((?:src|href)="(?:\./)?'+re.escape(key.encode())+rb')(\?[^"]*)?"',
                      lambda m: m[1] + b'?v=' + version.encode() + b'"', html)
    return html
