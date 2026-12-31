# 目录维护与发布指南

[返回仓库总目录](../README.md) · [档案馆网站源码](../website/README.md) · [作品扩展构建](editions/README.md)

本目录收录用于维护 LanGYou Archive 作品索引、批量测试、统一构建、静态打包与上线抽检的自动化脚本。

## 脚本一览

| 脚本 | 作用 | 运行示例 |
| --- | --- | --- |
| `catalog.py` | 校验并生成总 `README.md`、六份分类 `README.md` 及各项目 `archive-nav` 导航块 | `npm run catalog:check` / `npm run catalog:write` |
| `test-all.js` | 仓库级测试总调度器，按登记表运行各项目自有测试并汇总结果 | `npm test -- tideHaven` / `npm run test:fast` |
| `test-entries.cjs` | 用本地资源检查所有可试玩作品的加载、脚本错误与窄屏切换 | `npm run test:entries` / `npm run test:entries -- taoRan cloudRail` |
| `build-all.js` | 执行各项目声明的构建脚本（含已检出的本地 PukeyPilot） | `npm run build:all` |
| `package-static.py` | 按 Git 索引打包 `-archive-<版本>.zip` 静态作品并生成增量发布目录 | `python scripts/package-static.py --out .deploy/catalog` |
| `package-complete.py` | 使用已校验的发布快照重建全部作品，保留每个运行文件与对应源码 | 见下方完整包流程 |
| `bundle-complete.py` | 按分类合并独立包和离线封面索引 | 见下方完整包流程 |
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
- **入口检查**：先安装 `website` 依赖和各构建项目依赖，运行 `npm run build:all` 后再执行 `npm run test:entries`。脚本通过 Playwright 拦截请求，只读取本地项目资源。Windows 默认使用 Edge，其他平台默认使用 Chrome，也可设置 `BROWSER_PATH`。该检查覆盖页面加载、脚本异常与窗口缩放，具体玩法和视觉效果仍需单独验收。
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

  脚本从 Git 索引读取已复核的文件内容，未暂存的素材不会自动收录。运行版 ZIP 保留子目录与任意后缀的素材，试玩镜像略过测试和维护脚本。该目录用于中间产物。
- **发布检查清单**：在线试玩目录仅部署运行所需文件，ZIP 下载包可包含源码、说明、测试与许可。上线前确认下载包可完整解压、不含本机凭证且入口正常；先部署新静态资源与下载包，再更新站点索引，并保留旧版本包与索引用于回滚。
- **仓库卫生**：换行与二进制规则由 [.gitattributes](../.gitattributes) 统一约束。运行期数据库、工作区、虚拟磁盘、依赖缓存、登录态与部署密钥一律留在本机，切勿在仓库根目录面向公网启动静态文件服务。
- **上线抽检**：使用 `node scripts/catalog-smoke.mjs .deploy/catalog` 在窄屏与宽屏下验证分类、主题、搜索与静态作品加载；附加 `--live` 参数可直接抽检线上站点。


## 重建完整作品包

使用 Python 3.11 或更高版本。准备已经审核的发布快照，顶层为一个目录，其中 `packages/分类目录/运行包名.zip` 与 `source/分类目录/作品 ID/` 须来自同一版本。运行包名取自 `runtimeDownload` 或初始的 `download`。源码中应包含重建所需的模型、贴图、音频、字库、脚本、许可及构建配置。独立仓库也需随快照收录。发布前检查新文件、未跟踪资源与本机隐私资料。

以下命令以 59 部作品的原始发布快照为例。更换快照时同步更换可信校验值。

```sh
python scripts/package-complete.py --bundle .deploy/full59/LanGYou-Archive-59-20261227.zip --sha256 c0fad6de1aeea0f683ed773406ab56d120351489290feb9773733fa835695953 --out .deploy/complete
python scripts/compact-packages.py --out .deploy/complete
python scripts/bundle-complete.py --out .deploy/complete
```

每部作品独立打包运行版、对应源码、封面和校验清单。`fieldArchive` 的重建需要另外两部作品，跨项目依赖登记在 `EXTRA` 中。解压核验后的内容摘要和文件总数保存在 `packages.json`。总包内的 `index.html` 在解压后可以离线打开。先部署封面与版本化的下载文件并逐项验收，再切换完整包流程生成的 `projects.json`。保留原索引与旧下载供回滚。

### 无损精简下载包

在生成独立包后、生成合集前运行 `compact-packages.py`。脚本只合并目录结构一致、除说明文档外逐文件校验值完全相同的网页游戏。玩家仍可双击 `run/index.html`，开发者在同一目录中可找到全部源码和素材。`README.source.md` 保留不同的源码说明。AI 编译器的历史安装程序只保留在 `run/release/`。原始路径对应关系见各精简包的 `SOURCE-MAP.json`。

发布时使用精简后生成的 `projects.json`，按文件名差异上传所有变化的包。旧版本的公开下载继续保留。旧包的本地副本只有在与新版完全一致或与服务器上的回滚版本核验一致后才会清理。

## 发布后清理

线上存储按[作品存储与历史下载](archive-store/README.md)管理。最新合集保留完整 ZIP，旧合集经验证后改用共享对象和清单提供相同的下载内容。清理结果中的 `archive_bytes` 单独统计释放的历史合集副本大小。

本机发布脚本已在生成增量包和确认 GitHub 正式发布后分别调用 `scripts/release_cleanup.py`。新版本沿用这两个钩子。为每次发布创建独立的 `.deploy/fullN` 或 `.deploy/fullN-批次` 目录，临时测试和构建输出放在该目录的 `check/`、`scratch/` 或 `static/` 下。SSH 目标与本机密钥文件名保存在 Git 忽略的 `.deploy/cleanup-ssh.json` 中。

1. 增量包生成完毕后、上传前执行 `python scripts/release_cleanup.py <发布目录> --record`。保留生成的清单，失败重试时沿用原清单。
2. 确认所有上传目标和线上验收通过后，发布脚本执行 `python scripts/release_cleanup.py <发布目录> <合集ZIP文件名> --apply`。去掉 `--apply` 可只读预览。清理失败时直接重试这一阶段。
3. 脚本核对本地和服务器的项目清单、独立包与合集校验值，以及线上作品接口。服务器只处理唯一匹配的暂存目录，保留旧索引和用于回滚的试玩文件。本地只清理已登记且未改动的中间文件。上次发布目录中与本次完全相同的独立包、经服务器再次核实的旧合集副本也会被移除。

不会清空共享的 `output/`、`.preview-test/`、用户存储或公开下载目录。执行 `python -B scripts/test_release_cleanup.py` 可在临时目录中测试清理规则。
