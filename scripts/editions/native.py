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
      ecoArk='通水处架水车接力输水，养分不足时停转|index.html css/style.css js/main.js js/view.js js/shared/sim.js',
      soundArchaeology='框选录音估算基频，按检测频率带通试听|index.html css/style.css js/audio-lab.js js/app.js',
      lingua='按字形编辑距离比较分支，查看共有词相似度|css/style.css js/treeview.js js/main.js',
      lastBroadcast='求援区会再次回电，两轮内接力改变救援结果|css/style.css js/main.js js/shared/engine.js',
      loom='放大织物查看浮线转折、纤维捻向和交错阴影|index.html css/style.css js/app.js js/fabric.js',
      netime='从摘录找重复词，点击筛查共同线索并写入笔记|index.html css/style.css js/app.js js/puzzle.js',
      unlit='按 R 探测五个方向，听取墙距和通路|index.html js/render.js css/style.css js/main.js js/shared/engine.js',
      synapse='查看训练集误判，按预测偏差逐点定位|index.html css/style.css js/main.js js/render.js js/shared/rng.js js/shared/trainer.js',
      inkSaga='首领蓄势时完美书写或触发相生，截招并加盾|public/index.html public/css/main.css public/js/main.js public/js/game/battle.js',
      outlawCity='停稳接送三类乘客，按舒适度、车损和时效收取小费|js/missions.js js/render3d.js js/police.js js/main.js',
      HollowSignal='按住 Q 收窄光束，靠定向杂音判断聆听者距离|index.html src/engine/Player.js src/game/Game.js',
      viceBayHorizon='午夜赛穿过霓虹门，弯道控速和直道提速可加时',
      neonVice='追兵失去视线后分路搜索，观察车灯避开路口')
group('gamesDesktop',
      desktopSiege='冲刺反弹三枚弹幕后释放环形穿透弹|lib/engine.js public/game.js',
      devsaga='输入 focus 挑战一次通过，卡住时逐条查看提示|game/engine.py',
      shellQuest='用 compare 对照两个文本文件，按行追查差异|lib/commands.js',
      theVanished='按关系人标注支持和矛盾证据，点摘录回看原件|public/app.js',
      houseGuest='发送「留声」给下一章留言，重听房客的回音|game/ghost.py game/story.py',
      pukeyPilot='本地策略按目标、酒量风险和重复手牌调整留牌')
group('scenes3d',
      carShowroom='切换四种漆面，沿车身巡光查看曲面反射|index.html',
      hakoniwaTown='跟随行人穿过坡道，近看钟亭和阁楼|index.html js/main.js js/vehicles.js js/dynamics.js js/town.js test/run.js',
      tokyoCelCity='切换站台近景，看列车进站和滑门启闭|index.html',
      aetherGarden='观察云鳐沿浮岛滑翔，翼面和尾节随气流起伏|index.html src/world/index.js',
      hoshifuruHakoniwa='双线缆车沿索道穿过钢桁架和黄铜导轮|index.html src/world/index.js src/world/props.js',
      hakureiShrine='门下三股注连绳与五串折纸随风错落摆动|src/world.js',
      stillwater='池畔增加金属高椅、踏板和分色救生圈|src/scene/world.ts src/main.ts',
      rainMart='雨棚下的单车装上编篮、辐条和闪烁尾灯|src/main.js src/store.js start.html',
      naiwaModel='拖动双臂摆姿势，挥手眨眼并定格拍照')
group('webApps',
      cyberAcademy='输入 review next 轮换复习错题和未完成测验|js/core.js js/docs.js README.md',
      personalOs='在文件侧栏固定常用目录并在本机保留|src/apps/Files.svelte src/drivers/disk-http.ts',
      historyReader='选取任意两章并排对读，比较访问数并跳回原章|public/js/app.js')
group('devTools',
      aiCompiler='右键标签跨文件预览替换，应用后逐文件撤销|public/editor.js',
      shitMover='status --report 输出只读 JSON 核对报告|shitmover/cli.py')
group('webArt',
      lumenBay='潮位与风力牵动航标、渡轮和水面灯影|js/scene.js',
      imaginedWeather='切换四个时段推演气温、能见度和天色|app.js',
      bikeArt='三款单车新增挡泥板、后架和随骑行轻晃的皮包|bike0931/pelican-bike.html bike1017/emma-bike.html bike1017/pelican-bike.html',
      stellarPost='串联星信后自动巡游，按信件长短停留|assets/js/app.js')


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
