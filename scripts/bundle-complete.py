"""Bundle verified per-work archives and a fully offline illustrated directory."""
import argparse
import hashlib
import html
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo

parser = argparse.ArgumentParser()
parser.add_argument('--out', required=True, type=Path)
parser.add_argument('--covers', type=Path, default=Path('website/public/assets/folio'))
args = parser.parse_args()
catalog = json.loads((args.out/'projects.json').read_bytes())
works = catalog['works']
cats = catalog['categories']
esc = html.escape
document = ["""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>LanGYou Archive · 作品总览</title>
<style>*{box-sizing:border-box}body{margin:auto;padding:4vw;max-width:1390px;background:#faf9ee;color:#172b4b;font:16px/1.65 system-ui,sans-serif}
h1{font-size:clamp(32px,5vw,66px);line-height:1.1;margin:20px 0}nav{display:flex;flex-wrap:wrap;gap:12px}a{color:inherit}h2{padding-top:1em;border-bottom:2px solid}
section{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:20px}article{display:flex;flex-direction:column;overflow:hidden;background:#fffef9;border:2px solid;border-radius:4px;box-shadow:4px 4px #1c315833}
img{width:100%;aspect-ratio:16/9;object-fit:cover;border-bottom:2px solid}h3{margin:12px 14px 0}article p{margin:6px 14px 16px;flex:1;font-size:14px}
article a,nav a{align-self:start;text-decoration:none;font-weight:bold;padding:4px 12px;border:2px solid;border-radius:3px;box-shadow:2px 2px;background:#fcce53}article a{margin:0 14px 16px}a:hover{background:#ffe294}</style>
<header>◆　LanGYou Archive　/　离线作品集<h1>作品目录</h1>
<p>将总包完整解压后，点击作品包并解压到本地。先读 START-HERE.txt，再按说明使用运行版或源码。部分作品需另装依赖或软件。</p></header><nav>"""]
for c in cats:
    document.append(f'<a href="#{esc(c["id"])}">{esc(c["cn"])}</a>')
document.append('</nav>')
sums=[]
file = args.out/'collection.partial'
with ZipFile(file,'w') as z:
    def put(key,data):
        info=ZipInfo('LanGYou-Archive/'+key)
        info.create_system=3
        z.writestr(info,data)
        sums.append(hashlib.sha256(data).hexdigest()+'  '+key+'\n')
    for c in cats:
        group=[w for w in works if w['category']==c['id']]
        document.append(f'<h2 id="{esc(c["id"])}">{esc(c["cn"])} · {len(group)}</h2><section>')
        for w in group:
            filename=w['download']
            if Path(filename).name!=filename or not w['id'].isalnum() or not c['id'].isalnum():
                raise ValueError(filename)
            raw=(args.out/'downloads'/filename).read_bytes()
            if hashlib.sha256(raw).hexdigest()!=w['downloadHash']:
                raise ValueError(filename)
            key='packages/'+c['id']+'/'+filename
            thumb='covers/'+w['id']+'.webp'
            put(key,raw)
            put(thumb,(args.covers/(w['id']+'-416.webp')).read_bytes())
            document.append(f'<article><img loading="lazy" alt="" src="{thumb}"><h3>{esc(w["subtitle"] or w["title"])}</h3><p>{esc(w["tagline"])}</p><a href="{esc(key)}">作品包 · {esc(w["downloadSize"])}</a></article>')
        document.append('</section>')
    put('index.html',''.join(document).encode())
    put('SHA256SUMS.txt',''.join(sums).encode())
with ZipFile(file) as z:
    if len(z.namelist())!=len(works)*2+2 or z.testzip() is not None:
        raise ValueError('作品总包校验失败')
with file.open('rb') as stream:
    sha=hashlib.file_digest(stream,'sha256').hexdigest()
dest=args.out/'downloads'/f'LanGYou-Archive-{len(works)}-full-{sha[:12]}.zip'
file.replace(dest)
dest.with_suffix('.sha256').write_bytes((sha+'  '+dest.name+'\n').encode())
print(dest.name,sha,dest.stat().st_size)