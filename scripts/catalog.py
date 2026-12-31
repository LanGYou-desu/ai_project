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
    'webgames': ('gamesWeb', '涵盖叙事解谜、创作学习、模拟经营、驾驶飞行、户外探索与体育竞技，按想玩的方式挑一部直接开局。'),
    'desktop': ('gamesDesktop', '与真实本地文件系统、终端或系统通知联动的桌面互动作品。运行前请先阅读各自的权限边界与退出方式。'),
    'three': ('scenes3d', '可旋转鉴赏的三维模型、能步入其中的箱庭景观与体素沙盘。浏览器作品建议开启硬件加速以获得流畅帧率。'),
    'apps': ('webApps', '面向学习、阅读、虚拟桌面、图像处理与三维造型的实用网页应用。涉及本地资料读取时建议先用内置示例体验。'),
    'tools': ('devTools', '面向日常开发、内容整理与游戏辅助的桌面工具。首次运行建议使用空白工作区或预演模式，个人凭证仅保留在本机。'),
    'art': ('webArt', '以 SVG、Canvas 与 Web Audio 驱动的生成式视觉与声音装置。含声场的作品会在首次点击后激活音频。'),
}
# The command is relative to the project directory. Static works use index.html.
ENTRY = {
    'gameBreak': 'GameBreak-Setup.exe',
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
LABEL = {'rainMart': '雨夜便利店', 'hakureiShrine': '博丽神社', 'tokyoCelCity': '东京城景', 'bikeArt': '骑行绘本'}
SHOWCASE_IDS = ('aoTaiTrail', 'HollowSignal', 'outlawCity', 'aetherGarden', 'stillwater', 'taoRan')
START = '<!-- archive-nav -->'
END = '<!-- /archive-nav -->'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def render_showcase(works_by_id, play_base):
    rows = []
    for offset in range(0, len(SHOWCASE_IDS), 3):
        chunk = SHOWCASE_IDS[offset:offset + 3]
        cells = []
        for wid in chunk:
            w = works_by_id[wid]
            folder = FOLDERS[w['category']][0]
            cover = f'website/public/assets/folio/{wid}.webp'
            require((ROOT / cover).is_file(), f'缺少展示封面 {cover}')
            name = LABEL.get(wid, w['subtitle'] or w['title'])
            play = f'{play_base}/{wid}/'
            guide = f'{folder}/{wid}/README.md'
            cell = (
                f'<td width="33%" align="center" valign="top">'
                f'<a href="{guide}"><img src="{cover}" alt="{name}" width="280"></a><br>'
                f'<strong><a href="{guide}">{name}</a></strong><br>'
                f'<sub>{w["tagline"]}</sub><br>'
                f'<a href="{play}">在线体验</a> · <a href="{guide}">项目指南</a>'
                f'</td>'
            )
            cells.append(cell)
        rows.append('  <tr>\n    ' + '\n    '.join(cells) + '\n  </tr>')
    return '<table>\n' + '\n'.join(rows) + '\n</table>'


def generate(write):
    data = json.loads((ROOT / 'website/data/projects.json').read_text('utf8'))
    works = data['works']
    works_by_id = {w['id']: w for w in works}
    groups = {cat['id']: cat['cn'] for cat in data['categories']}
    require(set(groups) == set(FOLDERS), '分类与目录映射不一致')
    for key in ('id', 'order', 'download'):
        require(len({w[key] for w in works}) == len(works), '重复字段 ' + key)
    require(all(w['category'] in groups for w in works), '未登记的一级分类')
    play_base = data['meta']['playBase'].rstrip('/')
    count = len(works)
    online = sum(bool(w['demo']) for w in works)
    local_only = count - online
    topics = {(w['category'], w['section']) for w in works}
    assertions = sum(int(w.get('tests') or 0) for w in works)

    root = [
        '# LanGYou Archive',
        '',
        '> 可玩的世界与公开手记 —— 收录网页游戏、桌面交互、三维景观、实用工具与生成艺术的独立作品合集。',
        '',
        f'**{count} 部作品** · **{online} 部浏览器直玩** · **{local_only} 部本机运行** · **{len(groups)} 大分类** · **{len(topics)} 个主题** · **{assertions:,} 项自动化断言**',
        '',
        f'[下载 71 部作品全量包]({SITE}/downloads/LanGYou-Archive-71-full-e83a65aec386.zip) · [SHA-256]({SITE}/downloads/LanGYou-Archive-71-full-e83a65aec386.sha256) · [GitHub 发布页]({REPO}/releases/tag/archive-71-20261231)', '',
        f'[进入线上档案馆]({SITE}/#works) · [最近收录]({SITE}/?sort=new#works) · [全部快速启动示例](docs/QUICKSTART.md) · [档案馆网站源码](website/README.md) · [维护与发布指南](scripts/README.md)',
        '',
        '## 精选作品橱窗',
        '',
        render_showcase(works_by_id, play_base),
        '',
        '## 从哪里开始',
        '',
        '- **想来一局轻快挑战**：打开 [午夜清台](gamesWeb/midnightBreak/README.md) 体验十二局台球与练球模式，或在 [潮汐镇](gamesWeb/tideHaven/README.md) 规划十八天海岛重建。',
        '- **想沉浸在长篇故事**：进入 [归途 · 第十三张车票](gamesWeb/wayHome/README.md) 任选四条路线之一，或戴上耳机体验 [无光之城](gamesWeb/unlit/README.md) 与 [空洞信号](gamesWeb/HollowSignal/README.md)。',
        '- **想放空看一处风景**：乘上 [山线慢车](scenes3d/alpineLoop/README.md) 环湖观景，去 [浮光庭](scenes3d/aetherGarden/README.md) 锦池唤鱼，或步入 [室内泳池](scenes3d/stillwater/README.md) 的静谧光影。',
        '- **想亲手做点可带走的东西**：用 [奶蛙工坊](webApps/generateNaiwa/README.md) 重排照片像素，用 [陶然制器](webApps/taoRan/README.md) 拉坯导出 GLB 陶器，在 [织机编程](gamesWeb/loom/README.md) 编写提花程序，或在 [山外](webArt/shanWai/README.md) 创作并保存山水画。',
        '- **想体验跨出浏览器的玩法**：在 [真实文件历险](gamesDesktop/shellQuest/README.md) 用真实命令破解目录谜题，或让 [桌灵·房客](gamesDesktop/houseGuest/README.md) 住进你的虚拟 C 盘。',
        '',
        '## 项目地图',
        '',
        '| 分类与源码目录 | 作品数 | 运行方式 | 涵盖主题 | 在线目录 |',
        '| --- | ---: | --- | --- | --- |',
    ]

    # Keep the public API and the generated navigation on the same inventory.
    require(len(groups) == len(data['categories']), '重复的分类标识')
    require(all(type(w.get('tests')) is int and w['tests'] >= 0 for w in works), '断言数必须为非负整数')
    require(all(isinstance(w.get('desktop'), bool) and w['desktop'] != bool(w['demo']) for w in works), '启动方式冲突')
    data['stats'].update(works=count, categories=len(groups), assertions=assertions,
                         suites=sum(w['tests'] > 0 for w in works))
    files = {ROOT / 'website/data/projects.json': json.dumps(data, ensure_ascii=False, indent=2) + '\n'}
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
        cat_online = sum(bool(w['demo']) for w in items)
        cat_local = len(items) - cat_online
        if cat_online and cat_local:
            mode_text = f'{cat_online} 在线 / {cat_local} 本机'
        elif cat_online:
            mode_text = '全部支持在线'
        else:
            mode_text = '全部本机运行'
        root.append(
            f'| [{title} · `{folder}/`]({folder}/README.md) | {len(items)} | {mode_text} | {"、".join(sections)} | [浏览]({url}#works) |'
        )

        section_links = ' · '.join(f'[{s}](#{s})' for s in sections)
        doc = [
            f'# {title} · {len(items)} 部作品',
            '',
            f'[返回总目录](../README.md) · [在线浏览]({url}#works) · [启动速查](../docs/QUICKSTART.md)',
            '',
            f'> {intro}',
            '',
            f'**本类统计**：共 {len(items)} 部（{mode_text}） · **主题跳转**：{section_links}',
            '',
            '表中「本地入口」均相对于对应项目目录。以 `→` 分隔的命令请按顺序执行，依赖安装步骤通常只需执行一次。',
            '',
        ]
        for section in sections:
            topic = f'{url}&section={quote(section)}#works'
            doc += [
                f'## {section}',
                '',
                f'[在档案馆筛选此主题]({topic})',
                '',
                '| 项目指南 | 一句话介绍 | 技术栈 | 本地入口 | 体验 |',
                '| --- | --- | --- | --- | --- |',
            ]
            for w in items:
                if w['section'] != section:
                    continue
                i = w['id']
                name = LABEL.get(i, w['subtitle'] or w['title'])
                entry = ENTRY.get(i, 'index.html')
                detail = f'{SITE}/#work/{i}'
                play = play_base + '/' + i + '/'
                require(w['demo'] in (None, i + '/'), '试玩路径异常 ' + i)
                dest = f'[在线体验]({play})' if w['demo'] else f'[作品详情]({detail})'
                guide = PILOT if i == 'pukeyPilot' else f'{i}/README.md'
                tech = ' · '.join(w.get('tech') or []) or '原生 Web'
                doc.append(f'| [{name}]({guide}) | {w["tagline"]} | {tech} | `{entry}` | {dest} |')
                if i == 'pukeyPilot':
                    continue
                project = path / i
                readme = project / 'README.md'
                for token in entry.split():
                    if token.endswith(('.html', '.glb', '.js', '.py')):
                        require((project / token).is_file(), f'{i} 缺少入口 {token}')
                if entry.startswith('npm'):
                    scripts = json.loads((project / 'package.json').read_text('utf8'))['scripts']
                    require(('dev' if 'run dev' in entry else 'start') in scripts, '缺少命令 ' + i)
                    if 'npm ci' in entry:
                        require((project / 'package-lock.json').is_file(), '缺少锁文件 ' + i)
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
            doc += [
                f'> 注：[酒局领航员]({PILOT}) 在独立 Git 仓库维护，版本适配与安装步骤请以该仓库为准。',
                '',
            ]
        files[path / 'README.md'] = '\n'.join(doc)

    root += [
        '',
        '## 仓库结构',
        '',
        '```text',
        'ai_project/',
        f'├── gamesWeb/       # 网页游戏（{sum(w["category"] == "webgames" for w in works)} 部：叙事解谜、创作学习、经营、驾驶、探索、竞技）',
        f'├── gamesDesktop/   # 桌面游戏（{sum(w["category"] == "desktop" for w in works)} 部：含真实文件系统、系统通知与独立仓库 PukeyPilot）',
        f'├── scenes3d/       # 三维世界（{sum(w["category"] == "three" for w in works)} 部：Three.js 景观、微缩箱庭、体素沙盘与 Blender 模型）',
        f'├── webApps/        # 网页应用（{sum(w["category"] == "apps" for w in works)} 部：安全学院、历史朗读、个人 OS、陶艺与图像工作台）',
        f'├── devTools/       # 开发工具（{sum(w["category"] == "tools" for w in works)} 部：AI 模拟运行编辑器、B 站评论整理与游戏间歇助手）',
        f'├── webArt/         # 生成艺术（{sum(w["category"] == "art" for w in works)} 部：SVG 动画、像素海港、气象装置、星海与水墨）',
        '├── website/        # 线上档案馆网站源码、作品清单（data/projects.json）与封面资源',
        '├── scripts/        # 目录导航生成、全仓库测试/构建调度、静态打包与扩展构建脚本',
        '└── docs/           # 全项目本地启动命令速查（QUICKSTART.md）',
        '```',
        '',
        '## 在本机运行与验证',
        '',
        '每个项目均可独立运行，先从上方分类目录进入对应项目指南，或直接查阅 [全项目启动速查](docs/QUICKSTART.md)：',
        '',
        '1. **纯静态作品**：直接用现代浏览器（推荐 Edge / Chrome，3D 场景请开启硬件加速）双击入口 `.html`；含外部资源目录的作品请完整解压并保留同级文件结构。',
        '2. **Node.js / Vite 项目**：按各项目说明在项目目录执行 `npm ci`（或 `npm install`）后运行 `npm start` / `npm run dev`（推荐 Node.js 18+，部分项目需 Node.js 20+）。',
        '3. **Python / .NET 项目**：Python 作品需 Python 3.10+；独立仓库的酒局领航员需 Windows x64 与 .NET 环境。',
        '',
        '仓库根目录提供统一的文档校验、批量测试与构建命令：',
        '',
        '```sh',
        'npm run catalog:check          # 校验作品清单、目录映射与全部 README 导航（需 Python 3.10+）',
        'npm run catalog:write          # 根据 website/data/projects.json 同步总目录、分类页与项目导航',
        'npm test -- tideHaven lingua   # 按目录名运行指定项目的自动化测试',
        'npm run test:fast              # 运行全仓库快速测试集（跳过耗时较长的套件）',
        'npm run build:all              # 执行各项目声明的构建脚本',
        '```',
        '',
        '静态场景的视觉与交互验收需另外进行浏览器检查，详见 [维护与发布指南](scripts/README.md)。',
        '',
        '## 仓库与发布说明',
        '',
        f'- **分支约定**：[`main`]({REPO}/tree/main) 保存已发布版本，[`codex/archive-exhibition`]({REPO}/tree/codex/archive-exhibition) 用于集成与上线验证，两条分支共享本套目录导航。',
        f'- **特殊收录**：[酒局领航员]({PILOT}) 在独立仓库维护并计入桌面游戏分类；[绝境档案](gamesWeb/fieldArchive/README.md) 为《鳌太线》与《潜渊》的合并发行版，单独计为一个可玩入口。',
        '- **配套基础设施**：[网站源码](website/README.md) 与 [维护脚本](scripts/README.md) 属于归档与发布工具，不计入作品总数；用户投稿与公开手记由线上站点独立管理。',
        '- **元数据与许可**：所有作品的分类、主题、标签和发布地址统一登记在 [website/data/projects.json](website/data/projects.json)。各项目使用的素材与第三方开源库许可详见对应项目目录内的说明文件。',
        '',
    ]

    files[ROOT / 'README.md'] = '\n'.join(root)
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
