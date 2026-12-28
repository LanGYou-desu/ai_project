"""Build static runtime archives from the reviewed Git index, including binary assets."""
import json
import re
import subprocess
import zipfile
from argparse import ArgumentParser
from pathlib import Path

from catalog import ROOT, FOLDERS, require


def indexed_files(source):
    records = subprocess.check_output(['git','ls-files','--stage','-z','--','.'],cwd=source)
    with subprocess.Popen(['git','cat-file','--batch'],cwd=source,stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE) as proc:
        for record in records.split(b'\0'):
            if not record:
                continue
            meta, raw = record.split(b'\t',1)
            mode, oid, stage = meta.split()
            key = raw.decode()
            require(mode in (b'100644', b'100755') and stage==b'0', key)
            parts = Path(key).parts
            require(not any(x.startswith('.') or x.lower() in {
                'node_modules','__pycache__','storage','auth.json','users.json',
                'secrets.json','credentials.json','id_rsa','id_ed25519'
            } for x in parts), key)
            require(Path(key).suffix.lower() not in {'.pem','.key','.pfx','.pyc','.log'},key)
            proc.stdin.write(oid+b'\n')
            proc.stdin.flush()
            obj, kind, size = proc.stdout.readline().split()
            require(obj==oid and kind==b'blob', key)
            payload = proc.stdout.read(int(size))
            require(len(payload)==int(size) and proc.stdout.read(1)==b'\n', key)
            require(not payload.startswith(b'version https://git-lfs.github.com/spec/v1'),key)
            yield key, payload
        proc.stdin.close()
        require(proc.wait()==0, '读取 Git 索引失败')


def playable(key):
    # Only maintenance files are omitted from the web mirror. The ZIP preserves them.
    file = Path(key)
    return (file.parts[0] not in {'test','tests','scripts','docs'} and
            key not in {'build.js','server.js','package.json','package-lock.json'} and
            file.suffix.lower() not in {'.py','.bat','.ps1','.sh','.md'})


parser = ArgumentParser()
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
out = args.out.resolve()
(out/'downloads').mkdir(parents=True, exist_ok=True)
data = json.loads((ROOT/'website/data/projects.json').read_text('utf8'))
for w in data['works']:
    name = w['id']
    runtime = w.get('runtimeDownload') or w['download']
    if not re.fullmatch(r'[a-zA-Z0-9]+-archive-\d+\.zip', runtime):
        continue
    require(runtime.startswith(name+'-') and w['demo'] == name+'/', name)
    folder = FOLDERS[w['category']][0]
    source = ROOT / folder / name
    zip_path = out/'downloads'/runtime
    with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for key,raw in indexed_files(source):
            if key=='README.md':
                raw = raw.replace(b'](../../README.md)',b'](https://github.com/LanGYou-desu/ai_project)')
                raw = raw.replace(b'](../README.md)',f'](https://github.com/LanGYou-desu/ai_project/tree/main/{folder})'.encode())
            z.writestr(zipfile.ZipInfo(name+'/'+key),raw,compress_type=zipfile.ZIP_DEFLATED)
            if playable(key):
                dest = out/'play'/name/key
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(raw)
    with zipfile.ZipFile(zip_path) as z:
        require(z.testzip() is None, name)
        require({name+'/index.html',name+'/README.md'}<=set(z.namelist()), '缺少入口或说明 '+name)
    size = zip_path.stat().st_size
    w['download'] = runtime
    for stale in ('downloadHash','packageFiles'):
        w.pop(stale,None)
    w['downloadSize'] = f'{size/1048576:.1f} MB' if size>=1048576 else f'{round(size/1024)} KB'
    print(name, w['downloadSize'])
(out/'projects.json').write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
