"""Generate the archive navigation from the same catalog as the website."""
import argparse
import json
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://langyousaikyo.top'
REPO = 'https://github.com/LanGYou-desu/ai_project'
PILOT = 'https://github.com/LanGYou-desu/PukeyPilot'
FOLDERS = {
    'webgames': ('gamesWeb', '从故事、驾驶到经营，按想玩的方式选一部作品。'),
    'desktop': ('gamesDesktop', '部分作品会创建本机文件、读取目录或发送通知。先看各自的运行范围和退出方法。'),
    'three': ('scenes3d', '可旋转的模型、能走进去的微缩景观和体素沙盘。浏览器作品建议开启硬件加速。'),
    'apps': ('webApps', '按使用目的选择学习、阅读、虚拟桌面或制器工具。涉及本地资料时先用示例文件。'),
    'tools': ('devTools', '编辑代码或整理内容。首次运行使用空白工作区或预演模式，凭证只放在本机。'),
    'art': ('webArt', '用光影、声音和文字创作。需要音频的作品会在第一次操作后启用声音。'),
}
# The command is relative to the project directory. Static works use index.html.
ENTRY = {
    'aoTaiTrail': 'aoTaiTrail.html', 'caveEcho': 'caveEcho.html', 'fieldArchive': 'fieldArchive.html',
    'inkSaga': 'node server.js', 'HollowSignal': 'npm ci → npm start',
    'viceBayHorizon': 'npm ci → npm run dev -- --host 127.0.0.1',
    'devsaga': 'python main.py', 'houseGuest': 'python main.py', 'pukeyPilot': 'Windows x64 · 见独立安装指南',
    'shellQuest': 'node server.js', 'theVanished': 'node server.js', 'desktopSiege': 'node server.js',
    'carShowroom': 'node server.js', 'hakureiShrine': 'hakureiShrine.html', 'rainMart': 'start.html',
    'naiwaModel': 'exports/naiwa.glb', 'stillwater': 'npm ci → npm run dev -- --host 127.0.0.1',
    'cyberAcademy': 'node server.js --no-lab', 'historyReader': 'npm ci → npm start',
    'personalOs': 'npm ci → npm run dev', 'aiCompiler': 'npm ci → npm start',
    'shitMover': 'python shit_mover.py --help', 'imaginedWeather': 'npm start', 'stellarPost': 'node server.js',
}
LABEL = {'rainMart':'雨夜便利店','hakureiShrine':'博丽神社','tokyoCelCity':'东京城景','bikeArt':'骑行绘本'}
START = '<!-- archive-nav -->'
END = '<!-- /archive-nav -->'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def generate(write):
    data = json.loads((ROOT / 'website/data/projects.json').read_text('utf8'))
    works = data['works']
    groups = {cat['id']: cat['cn'] for cat in data['categories']}
    require(set(groups) == set(FOLDERS), '分类与目录映射不一致')
    for key in ('id', 'order', 'download'):
        require(len({w[key] for w in works}) == len(works), '重复字段 ' + key)
    require(all(w['category'] in groups for w in works), '未登记的一级分类')
    count = len(works)
    online = sum(bool(w['demo']) for w in works)
    topics = {(w['category'], w['section']) for w in works}
    root = ['# LanGYou Archive', '',
            f'**{count} 部作品** · {online} 部可在浏览器中打开 · {count-online} 部需在本机运行 · {len(groups)} 个分类 · {len(topics)} 个主题', '',
            f'[进入档案馆]({SITE}/#works)　[最近收录]({SITE}/?sort=new#works)　[启动示例](docs/QUICKSTART.md)　[网站开发](website/README.md)　[维护指南](scripts/README.md)', '',
            '## 从哪里开始', '',
            '- 想玩一局短挑战，试试[午夜清台](gamesWeb/midnightBreak/README.md)的练球模式。喜欢长故事，可以从[归途](gamesWeb/wayHome/README.md)任选一条路线。',
            '- 想慢慢看一处风景，坐上[山线慢车](scenes3d/alpineLoop/README.md)，或去[浮光庭](scenes3d/aetherGarden/README.md)的锦池唤鱼。',
            '- 想做一件能带走的作品，用[陶然制器](webApps/taoRan/README.md)导出陶器模型，或在[山外](webArt/shanWai/README.md)保存一幅山水画。', '',
            '## 项目地图', '', '| 分类与源码 | 数量 | 主题 | 站内目录 |', '| --- | ---: | --- | --- |']
    files = {}
    for cat, title in groups.items():
        folder, intro = FOLDERS[cat]
        path = ROOT / folder
        url = f'{SITE}/?category={cat}'
        items = [w for w in works if w['category'] == cat]
        keys = {w['id'] for w in items}
        sections = list(dict.fromkeys(w['section'] for w in items))
        require(all(sections), f'{folder} 有空主题')
        for d in path.iterdir():
            if d.is_dir() and not d.name.startswith('.') and d.name != 'node_modules':
                require(d.name in keys, f'目录尚未登记 {d}')
        root.append(f'| [{title} · {folder}]({folder}/README.md) | {len(items)} | {"、".join(sections)} | [浏览]({url}#works) |')
        doc = [f'# {title} · {len(items)} 部作品', '', f'[返回总目录](../README.md)　[在线浏览]({url}#works)', '', intro, '',
               '表中入口相对于各自目录。以箭头分隔的命令请依次执行，安装步骤通常只需执行一次。', '']
        for section in sections:
            topic = f'{url}&section={quote(section)}#works'
            doc += [f'## {section}', '', f'[筛选此主题]({topic})', '', '| 项目指南 | 体验 | 本地入口 | 在线 |', '| --- | --- | --- | --- |']
            for w in items:
                if w['section'] != section:
                    continue
                i = w['id']
                name = LABEL.get(i, w['subtitle'] or w['title'])
                entry = ENTRY.get(i,'index.html')
                detail = f'{SITE}/#work/{i}'
                play = data['meta']['playBase'].rstrip('/') + '/' + i + '/'
                require(w['demo'] in (None, i+'/'), '试玩路径异常 '+i)
                dest = f'[打开]({play})' if w['demo'] else f'[下载页]({detail})'
                guide = PILOT if i == 'pukeyPilot' else f'{i}/README.md'
                doc.append(f'| [{name}]({guide}) | {w["tagline"]} | `{entry}` | {dest} |')
                if i == 'pukeyPilot':
                    continue
                project = path / i
                readme = project / 'README.md'
                for token in entry.split():
                    if token.endswith(('.html','.glb','.js','.py')):
                        require((project/token).is_file(), f'{i} 缺少入口 {token}')
                if entry.startswith('npm'):
                    scripts = json.loads((project/'package.json').read_text('utf8'))['scripts']
                    require(('dev' if 'run dev' in entry else 'start') in scripts, '缺少命令 '+i)
                    if 'npm ci' in entry:
                        require((project/'package-lock.json').is_file(), '缺少锁文件 '+i)
                source = readme.read_text('utf-8-sig')
                links = f'[总目录](../../README.md)　[{title}](../README.md)　[{section}]({topic})　[作品页]({detail})'
                if w['demo']:
                    links += f'　[在线体验]({play})'
                nav = f'{START}\n{links}\n\n**本地入口**　`{entry}`\n{END}'
                if START in source:
                    left, rest = source.split(START)
                    _, right = rest.split(END)
                    files[readme] = left + nav + right
                else:
                    heading, body = source.split('\n', 1)
                    require(heading.startswith('# '), str(readme))
                    files[readme] = heading + '\n\n' + nav + '\n\n' + body.lstrip('\n')
            doc.append('')
        if cat == 'desktop':
            doc += [f'[酒局领航员]({PILOT}) 使用独立 Git 仓库。请从该仓库查阅版本要求与安装说明。', '']
        files[path/'README.md'] = '\n'.join(doc)
    root += ['', '## 在本机运行', '',
             '先点分类，再打开项目指南。单文件作品可以直接打开表中的 HTML。带本地资源的作品请完整解压，保留同级目录。Node.js、Python、.NET 和浏览器依赖按各项目说明安装。',
             '', '```sh', 'npm run catalog:check', 'npm test -- tideHaven lingua', 'npm run test:fast', '```', '',
             '第一条命令只检查目录和文档，需要 Python 3.10 或更高版本。后两条使用根目录测试调度器。静态场景的画面与交互需另做浏览器检查。', '',
             '## 仓库与发布', '',
             f'- [main]({REPO}/tree/main) 收录已发布版本。[codex/archive-exhibition]({REPO}/tree/codex/archive-exhibition) 用于集成与上线验证。两个分支都使用这份导航。',
             f'- [酒局领航员]({PILOT}) 在独立仓库维护，计入桌面分类。[绝境档案](gamesWeb/fieldArchive/README.md) 是鳌太线与潜渊的合并版，单独计为一个可玩入口。',
             '- [网站](website/README.md) 与 [构建脚本](scripts/README.md) 属于维护工具，不计入作品数。用户投稿和手记由网站单独管理。',
             '- [作品清单](website/data/projects.json) 记录分类、主题和发布地址。各项目素材和第三方库的使用条件见随附说明与许可。', '']
    files[ROOT/'README.md'] = '\n'.join(root)
    changed = []
    for path, content in files.items():
        if path.exists() and path.read_text('utf8') == content:
            continue
        changed.append(path.relative_to(ROOT).as_posix())
        if write:
            path.write_bytes(content.encode())
    if changed and not write:
        raise SystemExit('请运行 npm run catalog:write 更新导航\n' + '\n'.join(changed))
    print(f'{count} works / {online} playable / {len(groups)} categories / {len(topics)} topics / {len(files)} documents / {len(changed)} updated')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--write', action='store_true')
    generate(parser.parse_args().write)
