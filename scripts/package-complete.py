"""Assemble full downloads from an approved release snapshot, never a live working tree."""
from argparse import ArgumentParser
import hashlib
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
FOLDERS = dict(webgames='gamesWeb', desktop='gamesDesktop', three='scenes3d',
               apps='webApps', tools='devTools', art='webArt')
EXTRA = {'fieldArchive': ['aoTaiTrail', 'caveEcho']}


def check(valid, message):
    if not valid:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def safe(key):
    parts = key.split('/')
    check(not any(x in {'', '.', '..', '.deploy', '.git', 'node_modules', '.ssh',
                        'storage', '__pycache__', 'auth.json', 'users.json', '.npmrc'} or
                  x.startswith('.env') and x != '.env.example' for x in key.lower().split('/')), key)
    check(not re.search(r'[\\:\x00-\x1f]|\.(pem|pfx|key|pyc|log)$', key, re.I), key)
    check(all(x == x.rstrip(' .') for x in parts), key)


def assemble(snapshot, prefix, names, work, args):
    wid = work['id']
    check(re.fullmatch('[a-zA-Z0-9]+', wid), wid)
    folder = FOLDERS[work['category']]
    runtime = work.get('runtimeDownload') or work['download']
    safe(runtime)
    original = snapshot.read(prefix+'packages/'+folder+'/'+runtime)
    art = (args.covers/(wid+'.webp')).read_bytes()
    thumb = (args.covers/(wid+'-416.webp')).read_bytes()
    output = args.out/'downloads'
    temp = output/(wid+'.partial')
    manifest = {}
    seen = set()
    with ZipFile(temp,'w') as target:
        def add(key, data, mode=0o644):
            safe(key)
            check(key.casefold() not in seen, '重复路径 '+key)
            seen.add(key.casefold())
            check(not data.startswith(b'version https://git-lfs.github.com/spec/v1'), '缺少 LFS 资源 '+key)
            manifest[key] = digest(data)
            info = ZipInfo(wid+'/'+key)
            info.create_system = 3
            info.external_attr = (0o100000 | (mode & 0o777 or 0o644)) << 16
            target.writestr(info, data, compress_type=ZIP_DEFLATED)
        with ZipFile(BytesIO(original)) as z:
            for item in z.infolist():
                if not item.is_dir():
                    add('run/'+item.filename.removeprefix(wid+'/'), z.read(item), item.external_attr >> 16)
        run_count = len(manifest)
        check(run_count, wid+' 缺少运行版')
        for project in [wid, *EXTRA.get(wid, [])]:
            src = prefix+'source/'+folder+'/'+project+'/'
            check(src+'README.md' in names, '缺少项目说明 '+project)
            for name in sorted(n for n in names if n.startswith(src)):
                entry = snapshot.getinfo(name)
                if not entry.is_dir():
                    add('source/'+folder+'/'+project+'/'+name[len(src):], snapshot.read(entry), entry.external_attr >> 16)
        source_count = len(manifest)-run_count
        add('cover.webp',art)
        intro = [
            work.get('subtitle') or work['title'], 'LanGYou Archive · 完整作品包', '',
            '先完整解压，保留子目录。run/ 内是原发布版，共 %d 个文件。' % run_count,
            '源码、素材、测试与构建说明见 source/%s/%s/，共 %d 个文件。' % (folder,wid,source_count),
            '优先阅读 run/ 内的运行说明或项目 README.md。部分项目需要安装依赖、外部软件或本地服务器。',
            '两套目录相互独立，不要混合覆盖。SHA256SUMS.txt 列出了各文件的校验值。']
        if wid in EXTRA:
            intro.append('合辑重建需要的两个子项目已一并收录在 source/gamesWeb/ 下。')
        if wid == 'aiCompiler':
            intro.append('旧安装程序仅供存档，请从源码启动以使用对应版本。')
        add('START-HERE.txt', ('\r\n'.join(intro)+'\r\n').encode('utf-8-sig'))
        sums = ''.join(value+'  '+key+'\n' for key,value in sorted(manifest.items())).encode()
        add('SHA256SUMS.txt', sums)

    with ZipFile(temp) as z:
        check(len(z.infolist()) == len(manifest), wid)
        for key,value in manifest.items():
            check(digest(z.read(wid+'/'+key)) == value, wid+'/'+key)
    sha = hashlib.file_digest(temp.open('rb'), 'sha256').hexdigest()
    name = wid+'-full-'+sha[:12]+'.zip'
    dest = output/name
    temp.replace(dest)
    size = dest.stat().st_size
    work.setdefault('preview',work.get('cover'))
    work.update(cover='/assets/folio/'+wid+'.webp', coverSmall='/assets/folio/'+wid+'-416.webp',
                plate=None, runtimeDownload=runtime, download=name, downloadHash=sha,
                downloadSize=f'{size/1048576:.1f} MB' if size>=1048576 else f'{round(size/1024)} KB',
                packageFiles={'run':run_count, 'source':source_count})
    return dict(id=wid, runtime=digest(original), files=len(manifest), contents=digest(sums),
                download=name, bytes=size, sha256=sha, thumbnail=digest(thumb))


def main():
    parser = ArgumentParser()
    parser.add_argument('--bundle',type=Path,required=True)
    parser.add_argument('--sha256',required=True,help='Trusted digest of the approved release ZIP')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--catalog',type=Path,default=ROOT/'website/data/projects.json')
    parser.add_argument('--covers',type=Path,default=ROOT/'website/public/assets/folio')
    args = parser.parse_args()
    with args.bundle.open('rb') as f:
        check(hashlib.file_digest(f,'sha256').hexdigest()==args.sha256, '发布快照校验失败')
    catalog = json.loads(args.catalog.read_bytes())
    (args.out/'downloads').mkdir(parents=True,exist_ok=True)
    with ZipFile(args.bundle) as z:
        names = set(z.namelist())
        check(len(names)==len(z.infolist()), '快照中有重复路径')
        prefix, = {n.split('/')[0]+'/' for n in names}
        report = [assemble(z,prefix,names,w,args) for w in catalog['works']]
    check(len({row['id'] for row in report}) == len(report), '重复作品')
    for filename, data in [('projects.json',catalog),('packages.json',report)]:
        (args.out/filename).write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
    print('Verified',len(report),'packages,',sum(r['files'] for r in report),'files,',sum(r['bytes'] for r in report),'bytes')


if __name__ == '__main__':
    main()
