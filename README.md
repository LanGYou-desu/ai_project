# LanGYou Archive

**51 部作品** · 42 部可在浏览器中打开 · 9 部需在本机运行 · 6 个分类 · 19 个主题

[进入档案馆](https://langyousaikyo.top/#works)　[最近收录](https://langyousaikyo.top/?sort=new#works)　[启动示例](docs/QUICKSTART.md)　[网站开发](website/README.md)　[维护指南](scripts/README.md)

## 从哪里开始

- 想玩一局短挑战，试试[午夜清台](gamesWeb/midnightBreak/README.md)的练球模式。喜欢长故事，可以从[归途](gamesWeb/wayHome/README.md)任选一条路线。
- 想慢慢看一处风景，坐上[山线慢车](scenes3d/alpineLoop/README.md)，或去[浮光庭](scenes3d/aetherGarden/README.md)的锦池唤鱼。
- 想做一件能带走的作品，用[陶然制器](webApps/taoRan/README.md)导出陶器模型，或在[山外](webArt/shanWai/README.md)保存一幅山水画。

## 项目地图

| 分类与源码 | 数量 | 主题 | 站内目录 |
| --- | ---: | --- | --- |
| [网页游戏 · gamesWeb](gamesWeb/README.md) | 21 | 叙事解谜、创作与学习、模拟经营、驾驶飞行、户外探索、体育竞技 | [浏览](https://langyousaikyo.top/?category=webgames#works) |
| [桌面游戏 · gamesDesktop](gamesDesktop/README.md) | 6 | 编程与终端、桌面叙事、策略与推演 | [浏览](https://langyousaikyo.top/?category=desktop#works) |
| [三维世界 · scenes3d](scenes3d/README.md) | 12 | 模型鉴赏、城镇漫游、庭园与光影、体素沙盘 | [浏览](https://langyousaikyo.top/?category=three#works) |
| [网页应用 · webApps](webApps/README.md) | 4 | 学习与阅读、创作与工作台 | [浏览](https://langyousaikyo.top/?category=apps#works) |
| [开发工具 · devTools](devTools/README.md) | 2 | 代码编辑、内容管理 | [浏览](https://langyousaikyo.top/?category=tools#works) |
| [生成艺术 · webArt](webArt/README.md) | 6 | 动画与声音、风景与文字 | [浏览](https://langyousaikyo.top/?category=art#works) |

## 在本机运行

先点分类，再打开项目指南。单文件作品可以直接打开表中的 HTML。带本地资源的作品请完整解压，保留同级目录。Node.js、Python、.NET 和浏览器依赖按各项目说明安装。

```sh
npm run catalog:check
npm test -- tideHaven lingua
npm run test:fast
```

第一条命令只检查目录和文档，需要 Python 3.10 或更高版本。后两条使用根目录测试调度器。静态场景的画面与交互需另做浏览器检查。

## 仓库与发布

- [main](https://github.com/LanGYou-desu/ai_project/tree/main) 收录已发布版本。[codex/archive-exhibition](https://github.com/LanGYou-desu/ai_project/tree/codex/archive-exhibition) 用于集成与上线验证。两个分支都使用这份导航。
- [酒局领航员](https://github.com/LanGYou-desu/PukeyPilot) 在独立仓库维护，计入桌面分类。[绝境档案](gamesWeb/fieldArchive/README.md) 是鳌太线与潜渊的合并版，单独计为一个可玩入口。
- [网站](website/README.md) 与 [构建脚本](scripts/README.md) 属于维护工具，不计入作品数。用户投稿和手记由网站单独管理。
- [作品清单](website/data/projects.json) 记录分类、主题和发布地址。各项目素材和第三方库的使用条件见随附说明与许可。
