"""Package the static archive series using only files in the Git index."""
import json
import re
import subprocess
import zipfile
from argparse import ArgumentParser
from pathlib import Path

from catalog import ROOT, FOLDERS, require

parser = ArgumentParser()
parser.add_argument('--out', type=Path, required=True)
args = parser.parse_args()
out = args.out.resolve()
(out/'downloads').mkdir(parents=True, exist_ok=True)
data = json.loads((ROOT/'website/data/projects.json').read_text('utf8'))
for w in data['works']:
    if not re.fullmatch(r'[a-zA-Z0-9]+-archive-\d+\.zip', w['download']):
        continue
    name = w['id']
    require(w['download'].startswith(name+'-') and w['demo'] == name+'/', name)
    folder = FOLDERS[w['category']][0]
    source = ROOT / folder / name
    entries = subprocess.check_output(['git','ls-files','-z','--','.'],cwd=source).decode().split('\0')
    require('index.html' in entries and 'README.md' in entries, 'Stage project files first: '+name)
    zip_path = out / 'downloads' / w['download']
    with zipfile.ZipFile(zip_path,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for key in sorted(filter(None, entries)):
            path = source / key
            require(path.is_file() and source in path.resolve().parents, key)
            require(key == 'package.json' or path.suffix.lower() in {'.html','.js','.css','.txt','.md','.jpg','.png','.svg','.woff2','.mp3','.py'},key)
            require(not any(x.startswith('.') or x=='node_modules' for x in Path(key).parts),key)
            raw = path.read_bytes()
            if key=='README.md':
                raw = raw.replace(b'](../../README.md)',b'](https://github.com/LanGYou-desu/ai_project)')
                raw = raw.replace(b'](../README.md)',f'](https://github.com/LanGYou-desu/ai_project/tree/main/{folder})'.encode())
            z.writestr(zipfile.ZipInfo(name+'/'+key),raw,compress_type=zipfile.ZIP_DEFLATED)
            if key=='index.html' or (not (source/'build.js').exists() and (
                    key.split('/')[0] in {'js','vendor','css','data','assets'} or path.suffix=='.svg')):
                dest = out/'play'/name/key
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(raw)
    with zipfile.ZipFile(zip_path) as z:
        require(z.testzip() is None, name)
    size = zip_path.stat().st_size
    w['downloadSize'] = f'{size/1048576:.1f} MB' if size>=1048576 else f'{round(size/1024)} KB'
    print(name, w['downloadSize'])
(out/'projects.json').write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
