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
      ecoArk='从水边开渠灌溉，断流后可回填改道|index.html css/style.css js/main.js js/view.js js/shared/sim.js',
      soundArchaeology='框选声波测量有效值、过零率并循环试听|index.html css/style.css js/audio-lab.js js/app.js',
      lingua='拖动年代尺，试听同源词的演变|css/style.css js/treeview.js js/main.js',
      lastBroadcast='切换三区中继，在电量与救援覆盖间取舍|css/style.css js/main.js js/shared/engine.js',
      loom='旋转织纹、修补浮线并逐步撤销|index.html css/style.css js/app.js',
      netime='跨年代检索证据，按时间串联并写入笔记|index.html css/style.css js/app.js js/puzzle.js',
      unlit='标记位置后按 B，沿可通行路线听声返程|index.html js/render.js css/style.css js/main.js js/shared/engine.js',
      synapse='保存网络快照，对比训练差值并回退|index.html css/style.css js/main.js js/render.js js/shared/rng.js js/shared/trainer.js',
      inkSaga='连续相生蓄积墨潮，震退敌群并回血|public/index.html public/css/main.css public/js/main.js public/js/game/battle.js',
      outlawCity='借建筑避开巡逻视线，下车藏身加快脱逃|js/missions.js js/render3d.js js/police.js js/main.js',
      HollowSignal='按 G 投掷螺帽，用落点声响引开聆听者|index.html src/engine/Player.js src/game/Game.js',
      viceBayHorizon='跟车蓄积氮气，体验差角转向与快艇双机联动',
      neonVice='利用街区遮挡甩开追兵，切断视线逐星脱逃')
group('gamesDesktop',
      desktopSiege='冲刺反弹首领弹幕，命中弹幕后冷却减半|lib/engine.js public/game.js',
      devsaga='逐题复盘独立解题、提示和跳过记录|game/engine.py',
      shellQuest='用 note 记线索，按编号回到现场|lib/commands.js',
      theVanished='从证据摘录提取时间，按钟点对照原件|public/app.js',
      houseGuest='发送「手记 内容」记录发现，用「线索册」回看|game/ghost.py game/story.py',
      pukeyPilot='多词筛选对局记录，回车逐条定位')
group('scenes3d',
      carShowroom='环形灯棚下切换昼夜与轮组拆解视角|index.html',
      hakoniwaTown='沿曲折河道观察新渡船和沿岸车流|js/vehicles.js js/dynamics.js test/run.js',
      tokyoCelCity='单轨列车进站，观察站台引导线与悬挂牌|index.html',
      aetherGarden='跟随拼布热气球俯瞰浮岛与池塘|index.html src/world/index.js',
      hoshifuruHakoniwa='双桨飞艇巡港，夜幕降临时亮起舷窗|index.html src/world/index.js src/world/props.js',
      hakureiShrine='绘马架前的玻璃风铃随风摆动|src/world.js',
      stillwater='深水区出发台、踏面与水下扶梯|src/scene/world.ts src/main.ts',
      rainMart='灯箱照亮雨棚下的罐装饮料售货机|src/main.js src/store.js start.html',
      naiwaModel='调整莲花开合，切换模型材质与剖切高度')
group('webApps',
      cyberAcademy='输入 review plan 按错题安排复习|js/core.js js/docs.js README.md',
      personalOs='用 Alt 和方向键前进、后退或返回上级|src/apps/Files.svelte src/drivers/disk-http.ts',
      historyReader='高亮正文命中，回车逐章跳转|public/js/app.js')
group('devTools',
      aiCompiler='右键标签与上次保存的内容对照|public/editor.js',
      shitMover='status --audit 检查本地重复或缺失记录|shitmover/cli.py')
group('webArt',
      lumenBay='看渡轮穿过港湾，烟迹与倒影随潮漂移|js/scene.js',
      imaginedWeather='调节两场天气的比例，混合读数与色谱|app.js',
      bikeArt='三辆单车重绘牙盘、齿轮和传动链|bike0931/pelican-bike.html bike1017/emma-bike.html bike1017/pelican-bike.html',
      stellarPost='选星连出自己的星图，随时撤销重画|assets/js/app.js')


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
