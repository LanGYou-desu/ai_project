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
      soundArchaeology='六案全轨频谱、选段复听与可还原的证据记录|README.md index.html css/style.css js/audio-lab.js js/app.js js/spectrogram.js js/synth.js tests/run.js',
      lingua='沿语系图追溯千年词形，预演自定义词根和部落分裂，对照两个年代的词表|README.md css/style.css js/treeview.js js/main.js js/shared/storage.js js/shared/world.js js/glyphs.js test/glyphs.test.js scripts/verify.js test/treeview.test.js test/world.test.js test/app.smoke.test.js',
      lastBroadcast='调频接听城市来电，在停播前修复三座中继台|README.md css/style.css js/main.js js/shared/engine.js js/shared/storage.js test/engine.test.js',
      loom='绘制循环花版，调色后逐纬投梭，点布面反查织造程序|index.html README.md css/style.css js/app.js js/fabric.js js/shared/dsl.js js/loomview.js js/draftview.js js/punchcards.js test/run.js',
      netime='从五个年代的网页和源码中提取证据，追寻电台，回到 1995 年查收回信|index.html README.md css/style.css js/app.js js/puzzle.js js/engine.js tests/story.test.js',
      unlit='按 R 探测五个方向，听取墙距和通路|index.html js/render.js css/style.css js/main.js js/shared/engine.js',
      synapse='绘制样本，观察各层响应，用训练快照对照决策边界|index.html README.md css/style.css js/main.js js/render.js js/shared/rng.js js/shared/trainer.js test/run.js test/smoke-ui.js',
      inkSaga='六位首领各有破印字，完美破印延长两秒，书写相生积蓄墨潮|public/js/save.js public/js/game/enemies.js public/index.html public/css/main.css public/js/main.js public/js/game/battle.js',
      outlawCity='落日大道，驾驶跑车穿过棕榈街区和霓虹高架|index.html README.md css/style.css lib/three.min.js js/utils.js js/config.js js/input.js js/audio.js js/combat.js js/ai.js js/district.js js/garage.js js/workshop.js js/hud.js js/map.js js/entities.js js/missions.js js/render3d.js js/police.js js/main.js test/run.js',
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
      carShowroom='在摩德纳工位换漆拆轮，坐进驾驶席调速试车|index.html README.md preview.png server.js',
      hakoniwaTown='潮汐钟港，沿海岸环游钟楼、码头和灯塔，跟随居民切换视角|index.html README.md style.css vendor/three.min.js mascot.svg js/workshop.js js/main.js js/dynamics.js js/town.js js/terrain.js test/run.js test/stub.js',
      tokyoCelCity='在樱川线看列车过桥，切换站台、东京塔、摩天轮和昼夜|index.html README.md',
      aetherGarden='轻点锦池水面引来游鱼，跟随云鳐切换伴飞视角|src/main.js src/style.css dev.html index.html src/world/index.js src/world/garden.js src/world/water.js',
      hoshifuruHakoniwa='跟随缆车进站开门，再点缆车换乘对向车厢|src/main.js src/style.css dev.html index.html src/world/index.js src/world/props.js',
      hakureiShrine='重绘 64×64 像素灵梦，沿参道近看樱花、瓦当和手水舍|src/world.js src/main.js src/style.css src/shrine.js src/nature.js src/reimu.js src/reimuArt.js preview.png preview-character.png README.md',
      stillwater='仰泳标志旗横跨泳池，池畔设救生高椅和浮圈|src/scene/world.ts src/main.ts',
      rainMart='转动雨夜街角，摸摸店猫、取汽水、穿过自动门进店|index.html styles.css src/main.js src/store.js src/props.js src/utils.js src/textures.js src/world.js src/effects.js vendor/three.module.js build.mjs package.json package-lock.json serve.mjs start.html README.md',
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
      aiCompiler='标签按顺序保存，新建文件遇到重名时保留原件|'
                 'README.md main.js preload.js server.js '
                 'public/index.html public/style.css public/assistant.js public/editor.js '
                 'public/explorer.js public/markdown-core.js public/markdown.js '
                 'public/output.js public/preview.js public/settings.js '
                 'test/frontend-core.test.js test/security.test.js',
      shitMover='status --report 同时标出编号重复的双方和无效分段|shitmover/cli.py tests/test_cli_helpers.py')
group('webArt',
      lumenBay='切换海港晨昏与夜色，点亮渡轮、向行人打招呼|index.html css/style.css js/app.js js/scene.js js/palettes.js js/audio.js README.md',
      imaginedWeather='在山湖观测七种天气，收藏、交汇并导出标本卡|index.html README.md styles.css app.js weather.js data.js assets/preview.png assets/preview-archive.png',
      bikeArt='在海岸、雪岭、夜城中切换车速、按铃，保存骑行插画|index.html README.md bike0931/pelican-bike.html bike1017/emma-bike.html bike1017/pelican-bike.html ride.html ride.js build.mjs',
      stellarPost='沿星图读信、搜索和投递，巡游夜空|index.html README.md assets/js/app.js assets/css/style.css assets/favicon.svg server.js preview.mjs start.bat start.ps1 .gitignore')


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
    stale = ("hakoniwaTown/js/vehicles.js", "hakoniwaTown/js/util.js") if name == "hakoniwaTown" else ()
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
    elif demo and name=='bikeArt':
        web={k:v for k,v in files.items() if k.endswith('.html') and k!='ride.html'}
    elif demo:
        web = {key.removeprefix('public/'): value for key, value in files.items() if not key.endswith(".md") and not key.startswith("test/") and not (name in ("netime","soundArchaeology") and key.startswith("tests/")) and not (name=="carShowroom" and key in ("server.js","preview.png"))}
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
