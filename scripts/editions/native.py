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
      ecoArk='蓄水消耗土壤养分，保湿六个月|index.html css/style.css js/main.js js/view.js js/shared/sim.js',
      soundArchaeology='标记 A、B 两点，循环回放录音|index.html css/style.css js/audio-lab.js js/app.js',
      lingua='固定语言样本，对照历代词形|css/style.css js/treeview.js js/main.js',
      lastBroadcast='连播曲序影响听众希望值|css/style.css js/main.js js/shared/engine.js',
      loom='手绘纹样支持双向和四向镜像|index.html css/style.css js/app.js',
      netime='笔记可回访取证网页|index.html css/style.css js/app.js js/puzzle.js',
      unlit='Shift+B 标记位置，B 听返程方位|index.html css/style.css js/main.js js/shared/engine.js',
      synapse='回到损失最低的网络继续训练|index.html css/style.css js/main.js js/render.js',
      inkSaga='五行相生连招增伤并回盾|public/index.html public/css/main.css public/js/main.js public/js/game/battle.js',
      outlawCity='出租车按时送达和车况决定小费|js/missions.js js/render3d.js',
      HollowSignal='蹲伏时按住 Shift 屏息潜行|index.html src/engine/Player.js',
      viceBayHorizon='重塑五款汽车和快艇，漂移补充氮气',
      neonVice='手刹转弯保留横向惯性')
group('gamesDesktop',
      desktopSiege='空格冲刺穿过弹幕|lib/engine.js public/game.js',
      devsaga='连续独立解题恢复精力|game/engine.py',
      shellQuest='mark 记住目录，jump 返回|lib/commands.js',
      theVanished='钉住证据并在核验时对照|public/app.js',
      houseGuest='回顾当前任务和已读提示|game/ghost.py game/story.py',
      pukeyPilot='对局日志实时过滤与暂停滚动')
group('scenes3d',
      carShowroom='拆解轮组观察装配结构|index.html',
      hakoniwaTown='重塑小镇客货车车身和轮毂|js/vehicles.js',
      tokyoCelCity='单轨列车减速进站与停靠|index.html',
      aetherGarden='池中锦鲤分节摆尾|index.html src/world/index.js',
      hoshifuruHakoniwa='双轨缆车与分层吊舱|index.html src/world/index.js src/world/props.js',
      hakureiShrine='手水舍动态水流与涟漪|src/world.js',
      stillwater='立体扶梯与踏板|src/scene/world.ts',
      rainMart='雨伞架与可开合玻璃门|src/main.js src/store.js start.html',
      naiwaModel='荷叶底座与实时剖切')
group('webApps',
      cyberAcademy='review 检索课程与未完成进度|js/core.js js/docs.js README.md',
      personalOs='文件管理器 Ctrl+F 筛选当前目录|src/apps/Files.svelte',
      historyReader='按正文或时间检索章节|public/js/app.js')
group('devTools',
      aiCompiler='Alt+F3 跨标签查找选中文本并保留光标|public/editor.js',
      shitMover='status 支持 --summary 和 --only|shitmover/cli.py')
group('webArt',
      lumenBay='帆船随时间航行，水面映出帆影|js/scene.js',
      imaginedWeather='从档案交汇两场天气|app.js',
      bikeArt='随轮转动的胎纹、刹车盘和反光片|bike0931/pelican-bike.html bike1017/emma-bike.html bike1017/pelican-bike.html',
      stellarPost='星信连线与方向键寻星|assets/js/app.js')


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
        web = {key.removeprefix('public/'): value for key, value in files.items() if not key.endswith(".md")}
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
