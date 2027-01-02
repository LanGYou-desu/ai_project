"""Build gallery editions from the approved static exports and clean ZIPs.
Run from the repository root. Only generated artifacts in the output tree are
written. Never walk a user's runtime, personal files, or private project data.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import zipfile
import native

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).parent
READ = lambda path: path.read_text(encoding="utf-8")
CATALOG = ROOT/'website/data/projects.json'
TOOLS = dict(historyReader='阅读札记', aiCompiler='待办定位', shitMover='本地统计',
             personalOs='桌面便笺', stellarPost='星信起笔', imaginedWeather='灵感天气', bikeArt='放映控制')
MODEL_PASS = set('hakoniwaTown outlawCity viceBayHorizon HollowSignal tokyoCelCity carShowroom aetherGarden hoshifuruHakoniwa hakureiShrine rainMart stillwater naiwaModel neonVice inkSaga loom synapse bikeArt soundArchaeology netime lastBroadcast unlit lingua ecoArk devsaga shellQuest theVanished desktopSiege houseGuest cyberAcademy historyReader personalOs aiCompiler shitMover lumenBay imaginedWeather stellarPost pukeyPilot'.split())
REVISED = set('ecoArk neonVice viceBayHorizon desktopSiege aetherGarden hoshifuruHakoniwa rainMart hakoniwaTown inkSaga'.split())
FIELD = {'aoTaiTrail', 'caveEcho', 'fieldArchive'}
DRIVES = {'neonVice':'无碰撞高速连击', 'viceBayHorizon':'45 秒里程挑战'}
STANDALONE = {'pukeyPilot','houseGuest','shitMover'}
SCENES = json.loads(READ(HERE/'scenes.json'))


def read_stories():
    stories = {}
    for line in READ(HERE/'stories.txt').splitlines():
        fields = line.split('|')
        if len(fields) == 3:
            name, title, ending = fields
            stories[name] = dict(title=title, ending=ending, puzzles=[])
        else:
            assert len(fields) == 5 and len(set(fields[1:4])) == 3
            stories[name]['puzzles'].append(fields)
    assert all(len(d['puzzles']) == 3 for d in stories.values())
    return stories


STORIES = read_stories()
ROUNDS = json.loads(READ(HERE/'rounds.json'))
assert ROUNDS.keys() == STORIES.keys()


def extension(name):
    settings = dict(id=name, standalone=name in STANDALONE)
    if name in SCENES:
        kind = 'viewfinder'
        title, *prompts = SCENES[name]
        settings.update(title=title, tab='取景', prompts=prompts)
    elif name in STORIES:
        kind = 'story'
        settings.update(tab='支线', round=ROUNDS[name], **STORIES[name])
    else:
        kind = 'tools'
        settings.update(title=TOOLS[name], tab=TOOLS[name][-2:])
    code = READ(HERE/'panel.js') + '\n' + READ(HERE/(kind+'.js'))
    if name in ROUNDS:
        code += '\n' + READ(HERE/'round.js') + '\n' + READ(HERE/(ROUNDS[name][0]+'.js'))
    options = json.dumps(settings, ensure_ascii=False)
    js = f"(()=>{{\n{code}\ninstallEdition({options},{kind});\n}})();"
    assert '</script' not in js.lower()
    return settings, js


def attach(raw, code, external=''):
    text = raw.decode('utf-8')
    if 'renderer.setAnimationLoop(function ()' in text and 'let firstFrame = true;' in text:
        text = text.replace('let firstFrame = true;', '''window.addEventListener('archive:capture', () => renderer.render(scene, camera));
    let firstFrame = true;''')
    end = text.lower().rfind('</body>')
    if end < 0:
        end = len(text)
    tag = '<script src="'+external+'"></script>' if external else '<script>\n'+code+'\n</script>'
    return (text[:end] + tag + '\n' + text[end:]).encode()


def companion(config, code):
    base = ('<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>'+config['title']+'</title><body style="background:#08141c;color:#e9d8b5;'
            'font:18px system-ui;margin:10vw">点击右侧标签重新打开「'+config['title']+'」。</body></html>')
    return attach(base.encode(), code)


def expand_zip(zpath, target, name, config, code, changes, stale):
    with zipfile.ZipFile(zpath) as source, zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as out:
        has_prefix = any(i.filename.startswith(name + '/') for i in source.infolist())
        prefix = name + '/' if has_prefix else ''
        changes = {prefix + k.removeprefix(name + '/'): v for k, v in changes.items()}
        for item in source.infolist():
            path = item.filename
            if '..' in path.split('/') or path.startswith('/') or path.endswith(('.env','.pem')):
                raise ValueError(path)
            if path.startswith(stale) and path not in changes and path.endswith(('.js','.css')):
                continue
            data = changes.pop(path) if path in changes else source.read(item)
            if path.endswith('.html') and (path.endswith('index.html') or
                                         name in ('bikeArt','hakureiShrine') or
                                         path.endswith('start.html')):
                data = attach(data, code)
                if name == 'bikeArt':
                    data = data.replace('无 JavaScript'.encode(), '放映控制'.encode())
            out.writestr(item,data)
        for path, data in changes.items():
            approved_member = (path.startswith(prefix)
                               and path.removeprefix(prefix) in native.PROJECTS[name][2])
            if not approved_member and '/dist/' not in path and not path.endswith('/css/horizon.svg'):
                raise ValueError('Unexpected missing member: '+path)
            out.writestr(path, data)
        if name in STANDALONE:
            out.writestr('Archive-'+name+'.html',companion(config,code))
        if name == 'naiwaModel':
            out.writestr('naiwaModel/gallery.html',attach((ROOT/'scenes3d/naiwaModel/gallery.html').read_bytes(),code))
            out.write(target.parent.parent/'play/naiwaModel/viewer.js','naiwaModel/viewer.js')
            out.write(ROOT/'gamesWeb/viceBayHorizon/node_modules/three/LICENSE','naiwaModel/THREE-LICENSE.txt')
        if name == 'aiCompiler':
            out.writestr('Archive-README.txt','保存版本对照、跨标签查找、光标记忆及待办定位位于更新后的源码版。运行启动.bat 使用，旧版安装程序不包含此扩展。')


def field_edition(dest, name, package):
    # The combined HTML embeds both chapters, including the lake transitions.
    root = ROOT/'gamesWeb'
    html = (root/name/(name+'.html')).read_bytes()
    playable = dest/'play'/name
    playable.mkdir(parents=True, exist_ok=True)
    (playable/'index.html').write_bytes(html)
    with zipfile.ZipFile(package, 'w', zipfile.ZIP_DEFLATED) as archive:
        archive.writestr(name+'.html', html)
        archive.writestr('THREE-LICENSE.txt', (root/'aoTaiTrail/lib/THREE-LICENSE.txt').read_bytes())
        chapters = sorted(FIELD) if name == 'fieldArchive' else [name]
        for chapter in chapters:
            guide = READ(root/chapter/'README.md').split('## 测试')[0].split('## 开发')[0]
            guide = re.sub(r'多文件入口为.*?重新打包。', '', guide)
            guide = guide.replace('../fieldArchive/fieldArchive.html',
                                  'fieldArchive.html' if name == 'fieldArchive' else 'https://play.langyousaikyo.top/fieldArchive/')
            if name == 'fieldArchive':
                for game in FIELD - {name}:
                    guide = guide.replace('../'+game+'/README.md', game+'.md')
                    guide = guide.replace('./'+game+'.html', 'https://play.langyousaikyo.top/'+game+'/')
            archive.writestr(chapter+'.md', guide)


def build(args):
    catalog = json.loads(READ(CATALOG))
    dest = args.out
    packages = dest/'downloads'
    packages.mkdir(exist_ok=True,parents=True)
    if not args.ids or FIELD.intersection(args.ids):
        subprocess.run(['node', str(ROOT/'gamesWeb/fieldArchive/build.js')], check=True)
    for work in catalog['works']:
        name = work['id']
        if args.ids and name not in args.ids:
            continue
        if re.fullmatch(r'[a-zA-Z0-9]+-archive-\d+\.zip', work.get('runtimeDownload') or work['download']):
            if args.ids:
                raise SystemExit(f'{name}: use scripts/package-static.py for static archives')
            continue
        suffix = '-model.zip' if name in MODEL_PASS else '-revive.zip' if name in REVISED else '-finish.zip'
        if name == 'aiCompiler':
            suffix = '-r2-model.zip'
        elif name in {'rainMart','aetherGarden','lingua','lastBroadcast'}:
            suffix = '-r4-model.zip'
        elif name in {'hakoniwaTown','outlawCity','loom','netime'}:
            suffix = '-r3-model.zip'
        package = packages/(name+suffix)
        if name in FIELD:
            package = packages/(name+'-field-v2.zip')
            field_edition(dest, name, package)
        elif name in DRIVES:
            project = ROOT/'gamesWeb'/name
            source = project/'dist' if name=='viceBayHorizon' else project
            playable = dest/'play'/name
            with zipfile.ZipFile(package,'w',zipfile.ZIP_DEFLATED) as z:
                for part in (['index.html','assets'] if source != project else ['index.html','css','js']):
                    entry = source/part
                    for file in sorted(entry.rglob('*')) if entry.is_dir() else [entry]:
                        if not file.is_file():
                            continue
                        assert file.suffix in ['.js','.html','.css']
                        rel = file.relative_to(source)
                        (playable/rel).parent.mkdir(parents=True,exist_ok=True)
                        shutil.copyfile(file,playable/rel)
                        z.write(file,rel)
                if name=='viceBayHorizon':
                    z.writestr('运行说明.txt','需要 WebGL 2 和键鼠。在解压后的目录运行 python -m http.server 8080 --bind 127.0.0.1，然后打开 http://127.0.0.1:8080/ 。')
                    z.write(project/'node_modules/three/LICENSE','THREE-LICENSE.txt')
                else:
                    # Cache-bust hosted scripts while keeping the offline ZIP paths intact.
                    scripts = {p.relative_to(project).as_posix(): p.read_bytes()
                               for p in (project/'js').rglob('*.js')}
                    (playable/'index.html').write_bytes(native.refresh((project/'index.html').read_bytes(),scripts))
                    z.write(project/'README.md','README.md')
        else:
            config, code = extension(name)
            changes, web, stale = native.prepare(name, work["demo"])
            if work['demo']:
                src = args.base/'play'/name
                out = dest/'play'/name
                out.mkdir(exist_ok=True,parents=True)
                (out/'archive-edition.js').write_text(code,encoding='utf-8')
                source = src/'index.html'
                if (args.overrides/(name+'.html')).exists():
                    source = args.overrides/(name+'.html')
                html = web.pop('index.html') if 'index.html' in web else source.read_bytes()
                if name=='personalOs':
                    html=html.replace(b'<html ',b'<html data-disk="static" ',1)
                if name=='HollowSignal':
                    # Refresh the two dependent module imports when the gameplay code changes.
                    for parent, child, link in [('src/game/Game.js','src/engine/Player.js','../engine/Player.js'),
                                                ('src/main.js','src/game/Game.js','./game/Game.js')]:
                        source_js=web[parent] if parent in web else READ(src/parent).encode()
                        assert link.encode() in source_js
                        web[parent]=source_js.replace(link.encode(),link.encode()+b'?v='+hashlib.sha256(web[child]).hexdigest()[:10].encode())
                for path, data in web.items():
                    if path.endswith('.html'):
                        continue
                    (out/path).parent.mkdir(exist_ok=True, parents=True)
                    (out/path).write_bytes(data)
                if name=='naiwaModel':
                    project = ROOT/'scenes3d/naiwaModel'
                    html = (project/'gallery.html').read_bytes().replace(b'renders/',b'assets/')
                    shutil.copyfile(project/'exports/naiwa.glb',out/'naiwa.glb')
                    subprocess.run(['node',str(HERE/'bundle-model.cjs'),str(out/'viewer.js')],check=True,cwd=ROOT)
                    web['viewer.js']=(out/'viewer.js').read_bytes()
                if name=='inkSaga':
                    # The hosted demo has local saves only. Keep the offline server build intact.
                    (out/'js').mkdir(exist_ok=True)
                    for script in ('save','main'):
                        rel = 'js/'+script+'.js'
                        original = web[rel].decode('utf8') if rel in web else READ(src/rel)
                        code_static = original.replace("typeof fetch === 'function'", "window.INK_SYNC && typeof fetch === 'function'").replace(
                            "typeof fetch !== 'function'", "!window.INK_SYNC || typeof fetch !== 'function'")
                        if script == 'main':
                            code_static = code_static.replace("fetch('/api/save'", "window.INK_SYNC && fetch('/api/save'")
                        (out/rel).write_text(code_static,encoding='utf8')
                        web[rel] = (out/rel).read_bytes()
                if name=='bikeArt':
                    html = html.replace('无 JavaScript'.encode(), '放映控制'.encode())
                panel = 'archive-edition.js?v=' + hashlib.sha256(code.encode()).hexdigest()[:10]
                (out/'index.html').write_bytes(attach(native.refresh(html, web),code,'./'+panel))
                if name=='bikeArt':
                    for rel, data in web.items():
                        if not rel.endswith('.html'):
                            continue
                        path=out/rel
                        path.parent.mkdir(exist_ok=True)
                        path.write_bytes(attach(data,code,'../'+panel))
            if name=='pukeyPilot':
                zpath=args.pilot
                assert hashlib.sha256(zpath.read_bytes()).hexdigest()=='0b96b7b762fe815d8b2ece73706ae1aa929d41568d055f0e4b9768997298b81a'
            else:
                zpath=args.base/'packages'/(name+'.zip')
                if (args.overrides/(name+'.zip')).exists():
                    zpath=args.overrides/(name+'.zip')
            if name == 'stellarPost':
                # Ship only the explicitly enumerated app files, never the live mailbox.
                with zipfile.ZipFile(package, 'w', zipfile.ZIP_DEFLATED) as mail:
                    for rel, data in changes.items():
                        mail.writestr(rel, attach(data, code) if rel == 'index.html' else data)
                    mail.writestr('data/wishes.json', '[]')
            else:
                expand_zip(zpath,package,name,config,code,changes,stale)
        if name not in FIELD:
            work["edition"] = native.PROJECTS[name][1]
        if name == 'aiCompiler':
            work['edition'] += ' · 请使用源码启动脚本'
        with zipfile.ZipFile(package) as z:
            assert z.testzip() is None
        work['download'] = work['runtimeDownload'] = package.name
        work.pop('packageFiles',None)
        work.pop('downloadHash',None)
        n=package.stat().st_size
        work['downloadSize'] = f'{n/1048576:.1f} MB' if n >= 1048576 else f'{round(n/1024)} KB'
        print(name,work['downloadSize'])
    (dest/'projects.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',type=Path,default=ROOT/'website/storage')
    parser.add_argument('--out',type=Path,default=ROOT/'.deploy/finish')
    parser.add_argument('--overrides',type=Path,default=ROOT/'.deploy/season/original')
    parser.add_argument('--pilot',type=Path,default=ROOT/'gamesDesktop/pukeyPilot/artifacts/v1.0.0/PukeyPilot-v1.0.0-win-x64.zip')
    parser.add_argument('ids',nargs='*')
    build(parser.parse_args())
