# 目录维护与发布

[作品总览](../README.md) · [网站](../website/README.md) · [历史增强版构建](editions/README.md)

## 收录项目

1. 根据用户的主要操作选目录。以关卡为主的三维游戏放在 `gamesWeb`，以观察、漫游和模型为主的作品放在 `scenes3d`。本机程序按用途放入 `gamesDesktop` 或 `devTools`。生产与学习应用放在 `webApps`，视听与绘画装置放在 `webArt`。
2. 新目录用简短的 camelCase 名称，已发布项目保持原有大小写。每个项目提供一级标题、体验介绍、启动方式和验证步骤。需要额外权限、外部账号、本机目录或第三方素材时，在项目说明中标明。
3. 更新 [作品清单](../website/data/projects.json)。`id` 对应项目文件夹，`category` 决定一级目录，`section` 是分类内的主题。优先使用已有主题。保留原有编号，新作品追加唯一的 `order`。浏览器入口填 `id/`，本机作品的 `demo` 填 `null`。下载包使用新版本文件名。
4. 默认打开 `index.html`。其他入口在 [catalog.py](catalog.py) 的 `ENTRY` 登记。运行下列命令并检查差异。生成器管理总目录和六份分类 README，在项目说明中只更新 `archive-nav` 标记之间的导航。酒局领航员直接链接独立仓库。

```sh
npm run catalog:write
npm run catalog:check
git diff --stat
```

## 测试和构建

- `npm test -- tideHaven wayHome` 按目录短名选择项目。可在 [test-all.js](test-all.js) 登记更多套件。根目录调度器不安装项目依赖。
- `npm run test:fast` 跳过耗时套件。`npm test` 运行登记表中的全部可用项目。未检出独立的 PukeyPilot 时，批量测试与构建会跳过它。
- `npm run build:all` 运行各项目声明的 npm 构建脚本，还会检查本地存在且已恢复依赖的 PukeyPilot。使用独立 `build.js` 的作品按项目文档先生成 HTML。
- 浏览器验收使用 Edge 和 `playwright-core`。可复用网站依赖。PowerShell 下在根目录运行 `$env:NODE_PATH = (Resolve-Path website/node_modules).Path`，然后执行 `node gamesWeb/tideHaven/test/browser.js`。

## 分支与上线

`codex/archive-exhibition` 用于集成和验证。发布前比较远端分支，确认 `main` 能快进，若有分叉则先审查差异。只提交本次涉及的文件，保留独立仓库和其他人的工作区状态。

对文件名以 `-archive-版本号.zip` 结尾的静态作品，先按文件暂存并复核改动，在仓库根目录运行 `python scripts/package-static.py --out .deploy/catalog`。脚本按 Git 索引枚举路径，读取工作区中的内容。确认没有意外的未暂存改动。比较输出的 `projects.json` 和站点清单，核实大小后同步。

前端作品的网页目录只发布运行所需的文件，ZIP 可另外包含源码、项目说明、测试与许可。先验证下载包可解压、无本机凭证、入口可用。先部署新资源和包，再更新索引。核对线上分类、主题链接、封面、试玩和下载，保留旧包与上个版本的索引以便回滚。

换行和二进制文件规则见 [.gitattributes](../.gitattributes)。运行时数据库、工作区、虚拟磁盘、依赖缓存、登录配置和部署密钥都留在本机。不要在仓库根目录启动面向公网的静态文件服务。

使用 `node scripts/catalog-smoke.mjs .deploy/catalog` 检查两种屏宽下的目录操作和静态作品加载。加 `--live` 检查已发布版本。
