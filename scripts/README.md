# 目录维护与发布指南

[返回仓库总目录](../README.md) · [档案馆网站源码](../website/README.md) · [作品扩展构建](editions/README.md)

本目录收录用于维护 LanGYou Archive 作品索引、批量测试、统一构建、静态打包与上线抽检的自动化脚本。

## 脚本一览

| 脚本 | 作用 | 运行示例 |
| --- | --- | --- |
| `catalog.py` | 校验并生成总 `README.md`、六份分类 `README.md` 及各项目 `archive-nav` 导航块 | `npm run catalog:check` / `npm run catalog:write` |
| `test-all.js` | 仓库级测试总调度器，按登记表运行各项目自有测试并汇总结果 | `npm test -- tideHaven` / `npm run test:fast` |
| `build-all.js` | 执行各项目声明的构建脚本（含已检出的本地 PukeyPilot） | `npm run build:all` |
| `package-static.py` | 按 Git 索引打包 `-archive-<版本>.zip` 静态作品并生成增量发布目录 | `python scripts/package-static.py --out .deploy/catalog` |
| `catalog-smoke.mjs` | 基于 Edge + Playwright 验证移动端/桌面端目录筛选与静态作品加载 | `node scripts/catalog-smoke.mjs .deploy/catalog` |
| `editions/` | 历史扩展版与支线/取景面板构建及验收脚本 | 见 [editions/README.md](editions/README.md) |

## 收录新项目流程

1. **确定归档分类**：
   - 以玩法关卡为主的网页/三维游戏放入 `gamesWeb/`；
   - 以观察、漫游和模型展示为主的三维作品放入 `scenes3d/`；
   - 依赖本地系统的桌面游戏与效率工具分别放入 `gamesDesktop/` 或 `devTools/`；
   - 学习、阅读与工作台类应用放入 `webApps/`；
   - 视听与生成式绘画装置放入 `webArt/`。
2. **目录命名与文档规范**：新项目采用简短的 `camelCase` 目录名（已发布项目保持既有大小写）。项目内须提供清晰的 `README.md`（一级标题、导语、启动方式、操作与验证步骤），涉及本地目录读写、外部账号、特殊权限或第三方素材许可时须明确标注。
3. **登记作品清单**：更新 [website/data/projects.json](../website/data/projects.json)。`id` 须与目录名一致，`category` 决定一级目录，`section` 优先复用已有主题，`order` 全局唯一递增。支持浏览器试玩的作品 `demo` 填 `id/`，纯本机作品填 `null`，下载包使用新版本文件名。
4. **同步导航与校验**：默认入口为 `index.html`，非默认入口需在 [catalog.py](catalog.py) 的 `ENTRY` 字典中登记。完成后执行下列命令并检查差异（生成器负责总目录、六份分类目录与项目 README 中的 `archive-nav` 标记区间，独立仓库的酒局领航员直接外链）：

```sh
npm run catalog:write
npm run catalog:check
git diff --stat
```

## 测试与构建

- **定向测试**：`npm test -- tideHaven wayHome` 按项目短名或分类路径选择测试；新增自动化测试套件可在 [test-all.js](test-all.js) 注册。根目录调度器不会自动安装子项目依赖。
- **全量与快速测试**：`npm run test:fast` 跳过耗时较长的套件；`npm test` 运行登记表中的全部可用项目（未检出独立仓库 PukeyPilot 时自动跳过）。
- **统一构建**：`npm run build:all` 触发各项目声明的 npm 构建脚本；使用独立 `build.js` 的单文件作品请按对应项目文档手动重新生成 HTML。
- **浏览器验收**：使用本地 Edge 与 `playwright-core`（可复用 `website/node_modules`）。PowerShell 示例：

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node gamesWeb/tideHaven/test/browser.js
```

## 分支管理与上线发布

- **分支与提交纪律**：`codex/archive-exhibition` 用于集成与预发布验证。发布前比对远端分支，确认 `main` 可快进合并；若存在分叉须先审查差异。每次提交仅暂存本次任务涉及的文件，保留独立仓库和其他未完成的工作区改动。
- **静态作品打包**：对文件名匹配 `*-archive-<版本>.zip` 的静态作品，先按文件暂存并复核改动，再在仓库根目录执行：

```sh
python scripts/package-static.py --out .deploy/catalog
```

  脚本仅枚举 Git 索引内路径并读取工作区内容，请确认无意外未暂存改动；随后比对生成的 `projects.json` 与线上清单并核实包体积。
- **发布检查清单**：在线试玩目录仅部署运行所需文件，ZIP 下载包可包含源码、说明、测试与许可。上线前确认下载包可完整解压、不含本机凭证且入口正常；先部署新静态资源与下载包，再更新站点索引，并保留旧版本包与索引用于回滚。
- **仓库卫生**：换行与二进制规则由 [.gitattributes](../.gitattributes) 统一约束。运行期数据库、工作区、虚拟磁盘、依赖缓存、登录态与部署密钥一律留在本机，切勿在仓库根目录面向公网启动静态文件服务。
- **上线抽检**：使用 `node scripts/catalog-smoke.mjs .deploy/catalog` 在窄屏与宽屏下验证分类、主题、搜索与静态作品加载；附加 `--live` 参数可直接抽检线上站点。
