# ShitMover · B 站自动搬史程序

<!-- archive-nav -->
[总目录](../../README.md)　[开发工具](../README.md)　[内容管理](https://langyousaikyo.top/?category=tools&section=%E5%86%85%E5%AE%B9%E7%AE%A1%E7%90%86#works)　[作品页](https://langyousaikyo.top/#work/shitMover)

**本地入口**　`python shit_mover.py --help`
<!-- /archive-nav -->

自动按关键词检索 B 站视频，抽样统计评论区中 **@ 好友** 的比例，筛选出严格高于阈值的视频并在评论区自动 @ 好友（或仅 @ 指定的 UID）。评论正文**只包含 `@`**，不附带标题、链接或额外文案；目标超过单条上限（默认 10 人）时自动分块，并从第 2 条起回复自己的首条评论继续 @。提供 Tkinter 图形界面（`图形界面.bat` / `gui.py`）、一键交互脚本（`一键搬史.bat`）与完整命令行接口。

> **合规与风险提示**：仅用于个人、少量、且经过好友同意的分享。批量 @ 或高频发评可能违反 B 站社区规范并触发账号风控限制。首次使用务必先通过 `scan` 与 `--dry-run`（或图形界面的「扫描」「预览」）确认筛选效果，并保留默认限速与发布间隔。

## 核心特性

- **按目标数量自动翻页**：持续按关键词翻页搜索并去重，直到找满 `max_posts_per_run` 个符合条件的视频或搜索结果耗尽（每关键词硬上限 50 页）。
- **评论抽样筛选**：支持热门（`hot`）或最新（`new`）评论及可选计入楼中楼，按「带 @ 评论数 / 实际抽样评论数」估算比例，严格大于 `min_at_ratio` 才入选。
- **纯 @ 自动分块与实时昵称解析**：启动时按 UID 实时解析当前昵称（遇到同名好友自动报错防 @ 错人）；单条最多 @ 10 人，超额自动回复自己的首条评论；发布后输出每条评论的 `#reply{rpid}` 跳转链接。
- **三种交互方式**：
  - **图形界面**：双击 `图形界面.bat` 或运行 `python gui.py`，可视化配置参数、扫描、预览与确认发布。
  - **一键启动脚本**：双击 `一键搬史.bat`，交互选择全部好友或指定 UID、设置本次次数，并在结束后可选继续搬史。
  - **完整 CLI**：支持 `login`、`scan`、`run`、`run --uid`、`send`、`status` 等子命令与细粒度参数。
- **双轨去重与全局滚动限速**：主模式（`data/state.json`）与指定用户模式（`data/uid_state.json`）独立去重，支持 `partial` 中断续传状态识别；所有入口共享基于 `data/video_rate.sqlite3` 的滚动 60 秒视频限速（`videos_per_minute`）。

## 快速开始

### 运行环境要求

- Python 3.10+（Tkinter 图形界面使用 Python 标准库）
- Playwright（`playwright>=1.40.0`）及 Chromium 浏览器内核

安装依赖：

```powershell
cd devTools/shitMover
python -m pip install -r requirements.txt
python -m playwright install chromium
```

如本机已安装 Playwright Chromium，可跳过最后一步。

### 方式一：图形界面启动（推荐）

双击 `图形界面.bat`，或命令行运行：

```powershell
python gui.py
```

首次使用可直接在界面内填写关键词与好友 UID、点击「保存配置」生成 `config.json`，随后依次点击「登录」→「扫描 / 预览」→「发布…」。详细说明见下文「图形界面」。

### 方式二：命令行与一键脚本启动

1. 参考 `config.example.json` 创建或编辑 `config.json`（填写关键词、阈值、好友 UID 等）：

```json
{
  "keywords": ["抽象", "搞笑"],
  "min_at_ratio": 0.05,
  "max_posts_per_run": 2,
  "videos_per_minute": 3,
  "friends": [123456789, 987654321]
}
```

`friends` 可直接填整数 UID，也可写 `{"mid": 123456789, "name": "兜底昵称"}`（`name` 仅在实时解析失败时兜底）。

2. 首次登录一次（弹出浏览器扫码或账号登录，成功后自动保存会话至 `browser_profile/`）：

```powershell
python shit_mover.py login
```

3. 先扫描与预览发布计划（均不会实际发评论）：

```powershell
python shit_mover.py scan
python shit_mover.py run --dry-run
```

4. 正式发布（二选一）：
   - **一键交互脚本**：双击 `一键搬史.bat`，选择 `[1] 全部好友` 或 `[2] 指定 UID`，输入本次最高次数（回车沿用 `config.json`），脚本以输入次数作为确认自动附带 `--yes` 执行；正常结束后可选择 `[1] 继续搬史` 或 `[2] 结束程序`，若触发风控（退出码 `4`）或出错则直接终止。
   - **命令行**：

```powershell
# 正常模式：@ config.json 中的全部好友（默认需输入 y 确认）
python shit_mover.py run

# 指定用户模式：只 @ 指定 UID，使用独立去重记录，不写入主记录
python shit_mover.py run --uid "123456,789012"
```

## 图形界面

双击 `图形界面.bat` 或运行 `python gui.py` 启动 Tkinter 桌面界面（与命令行、`一键搬史.bat` 完全兼容且共享登录态与限速数据）：

1. 填写关键词与好友 UID，或切换到「指定 UID」填写本次临时目标（多个值用逗号分隔）。
2. 调整本次视频数、每分钟视频数（1–3）、评论间隔、请求间隔、每条 @ 人数与采样方式。界面中的比例使用**百分数**（例如填 `5` 表示严格大于 5%，对应 `config.json` 的 `0.05`）。
3. 点击「登录」完成登录，再点击「扫描」查看筛选结果或「预览」查看具体评论（两者均不发布）。
4. 点击「发布…」后，程序会弹出确认窗口供核对视频与每条评论——**即使配置里关闭了命令行确认，图形界面仍强制要求确认**。发布中途点击「停止」会取消后续操作（已发出的评论请求无法撤回）。

界面中修改的参数立即对当前窗口生效；只有点击「保存配置」才会写入 `config.json`，且不会保存临时「指定 UID」。首次使用时可直接通过界面生成 `config.json`。

### 每分钟视频数（`videos_per_minute` / `limits.py`）

- 默认限制在**任意连续 60 秒内最多在 3 个不同视频下 @**（可调为 `1`、`2` 或 `3`）。达到上限后，第 4 个视频会自动等待至最早记录过期后再发送。
- 同一视频的分段回复仅计为 1 个视频，并以该视频最近一次尝试发送的时间计算；不设小时或每日额度。
- 图形界面、命令行、手动 `send` 与一键启动共同读写本项目的 `data/video_rate.sqlite3`，重启程序或传入 `--force` **均不会重置**限速记录。
- 限速在发送前登记视频 AID 与时间戳，请求超时或失败也会暂时占位；「扫描」和「预览」不占位。该规则仅约束本地程序，无法保证平台不会触发风控。

## 使用指南与操作说明

### 命令行子命令与常用参数

| 命令 | 说明 |
| --- | --- |
| `python shit_mover.py login` | 打开有头浏览器登录并保存会话到 `browser_profile/` |
| `python shit_mover.py scan` | 仅检索、抽样统计并打印候选结果（默认校验登录状态） |
| `python shit_mover.py run` | 检索筛选并 @ `config.json` 里的全部好友 |
| `python shit_mover.py run --uid UID` | 检索筛选并只 @ 指定 UID（独立去重，不写入主记录） |
| `python shit_mover.py send <视频> --uid UID` | 跳过搜索，直接向指定 BVID/视频链接发送纯 @ 评论 |
| `python shit_mover.py status` | 查看主已发送记录（`data/state.json`） |

| 常用参数 | 说明 |
| --- | --- |
| `--config PATH` | 指定配置文件路径，默认 `config.json` |
| `--keyword 抽象,搞笑` | 临时覆盖搜索关键词，可重复指定 |
| `--posts N` | 临时覆盖本次最高搬史次数（`max_posts_per_run`） |
| `--dry-run` | 只展示发布计划，不实际发评论 |
| `--yes` | 跳过命令行发布前 `y` 确认 |
| `--force` | 仅用于确认需重试时绕过对应模式的去重记录（正常勿用） |
| `--headless` / `--headful` | 临时切换无头/有头浏览器（`login` 始终有头） |
| `--guest` | `scan` 专用：跳过登录检查（未登录 B 站通常仅返 3 条评论，仅作调试） |
| `--uid UID` | `run` / `send` 指定目标 UID，可逗号分隔或重复传入 |

常用示例：

```powershell
python shit_mover.py scan --keyword 抽象,搞笑
python shit_mover.py run --posts 1 --dry-run
python shit_mover.py run --posts 1 --yes
python shit_mover.py run --uid "123456,789012" --posts 2 --dry-run
python shit_mover.py send BV1xx411c7mD --uid 123456 --dry-run
python shit_mover.py send "https://www.bilibili.com/video/BV1xx411c7mD/" --uid "123456,789012" --yes
```

### 指定用户模式（`run --uid`）与手动单发（`send`）

- **`run --uid`**：使用与正常模式一致的搜索、抽样与数量规则，但不读取 `friends`，也不读写主去重文件 `data/state.json`（`status` 不显示）。改用 `data/uid_state.json` 按 UID 独立去重：多个目标 UID 时自动过滤已收过该视频的人，仅 @ 尚未收到的人，全部收过才跳过该视频。
- **`send`**：跳过搜索直接指定 BVID 或完整视频链接与 `--uid`（必填），不读写 `data/state.json`，也不占用 `max_posts_per_run`；即使该视频此前已搬运过仍会按本次指定 UID 发送，请确认后执行。

### 配置文件字段说明（`config.json`）

| 字段 | 默认值（示例） | 说明 |
| --- | --- | --- |
| `keywords` | `["抽象"]` | 搜索关键词列表 |
| `search_pages` | `0` | 单关键词最多翻页数；`0` 为自动翻页直至找满或耗尽（硬上限 50 页） |
| `min_at_ratio` | `0.05` | @ 比例阈值（`0.05` 即 5%，严格大于才入选） |
| `sample_pages` | `3` | 单视频抽样评论页数（每页 20 条） |
| `comment_sort` | `"hot"` | 评论排序：`hot`（热门）或 `new`（最新） |
| `include_replies` | `false` | 是否将楼中楼回复计入分子与分母 |
| `friends` | `[]` | 好友 UID 列表（整数或 `{"mid": ..., "name": ...}`） |
| `comment_template` | `""` | 默认留空，确保首条评论仅包含 `@` |
| `reply_suffix` | `""` | 默认留空，确保后续分段回复仅包含 `@` |
| `mentions_per_comment` | `10` | 单条评论 @ 人数（1–10） |
| `max_comment_length` | `1000` | 单条评论最大字符数（上限 1000） |
| `max_posts_per_run` | `2` | 本次搜索目标与最高发布视频数 |
| `videos_per_minute` | `3` | 滚动 60 秒内允许 @ 的不同视频数（1–3） |
| `post_delay_seconds` | `10` | 发评基础间隔秒数（执行 ±15% 随机抖动） |
| `request_delay_seconds` | `0.8` | 搜索与读取评论的基础请求间隔秒数 |
| `require_confirm` | `true` | 命令行 `run` 发布前是否要求输入 `y` 确认 |
| `headless` | `false` | 是否无头运行浏览器（`login` 始终有头） |
| `profile_dir` | `"browser_profile"` | 持久化浏览器登录状态目录（相对配置文件） |
| `state_file` | `"data/state.json"` | 主去重记录路径（相对配置文件） |
| `log_file` | `"data/run.log"` | 运行日志路径（相对配置文件） |
| `login_timeout_seconds` | `300` | 等待手动登录的超时秒数 |

### 筛选与分段机制补充

- **@ 比例计算**：抽样评论中若 `content.members` 非空（B 站正式 @）或文本含 `@` 即计为带 @ 评论，属于抽样估算而非全量统计。
- **超过 10 人分块**：例如 25 名目标、每条 10 人时，第 1 条发 `@1..@10`，第 2 条回复第 1 条发 `@11..@20`，第 3 条继续回复第 1 条发 `@21..@25`。
- **实现说明**：全程在 Playwright 持久化浏览器上下文中通过页面内 `fetch` 调用接口并自动携带 Cookie 与 WBI 签名（`shitmover/wbi.py`），通过 `at_name_to_mid` 提交 `@` 映射，不依赖易变的前端 Shadow DOM 选择器。

### 常见问题

- **提示未登录 / `-101` 或只统计到 3 条评论**：Cookie 过期或未登录，重新执行 `python shit_mover.py login`（不要依赖 `--guest`）。
- **触发风控 `-352` / `12015` / `HTTP 412`**：程序会立即中止并避免继续重试。请暂停 10–30 分钟以上，将单次目标降到 2–5 个视频、`sample_pages` 降至 1–2、`request_delay_seconds` 调高至 2–3 秒，先在浏览器手动访问 B 站完成验证后再试。
- **评论区关闭 / `12002`**：程序自动跳过并继续搜索。
- **浏览器启动提示目录被占用**：关闭残留的 Chromium 窗口，或删除/重命名 `browser_profile/` 后重新登录。

## 安全边界与数据/隐私

- **本地文件读写范围**：仅读写项目目录下的 `config.json`、`browser_profile/` 与 `data/` 目录内文件（`state.json`、`uid_state.json`、`video_rate.sqlite3`、`run.log`），以上运行时数据均已加入 `.gitignore`。
- **联网范围**：通过 Playwright Chromium 访问 B 站页面及官方接口（搜索、拉取评论、解析用户昵称、发表评论），不向任何第三方服务器发送数据。
- **凭证存放位置**：`browser_profile/` 持久化保存 Chromium 登录会话，**等同于 B 站账号 Cookie，切勿分享、打包或提交到仓库**；`config.json` 含好友 UID 列表，亦请妥善保存在本机。
- **去重状态与 `partial` 容错**：
  - `data/state.json` 为主去重记录（同时按 BVID 与 AID 匹配，`done` 与 `partial` 均视为已处理，切勿误删）；`data/uid_state.json` 为指定用户模式独立去重记录（删除可重置该模式去重）；`data/run.log` 记录完整运行日志与评论跳转链接。
  - 状态为 `partial` 表示首条评论已发出但后续分段回复中断。全部好友模式默认跳过该视频，避免重复发首条评论；指定 UID 模式只将已返回评论编号的分段中的用户记为已发送，下次遇到该视频时只 @ 剩余用户（旧记录保持原样）。若去重文件无法读取或保存，程序会直接停止，请先人工核对已有评论并检查文件。
- **退出与清理**：图形界面点击「停止」可取消后续任务并关闭窗口；命令行按 `Ctrl+C` 停止（已发出的评论请求无法撤回）。删除 `browser_profile/` 即退出登录并清除本机 Cookie；删除 `data/video_rate.sqlite3` 将清空本地限速计数；删除整个 `shitMover/` 目录即彻底清理。

## 目录结构

```text
shitMover/
├── 图形界面.bat             # Windows 图形界面入口
├── gui.py                   # Tkinter 图形界面（参数配置、扫描、预览、确认发布与日志）
├── 一键搬史.bat             # Windows 一键交互启动脚本
├── launch.py                # 一键启动逻辑（选模式、设次数/UID、可选继续运行）
├── shit_mover.py            # CLI 主入口
├── config.example.json      # 配置文件模板
├── requirements.txt         # Python 依赖清单（playwright）
├── shitmover/
│   ├── __init__.py
│   ├── api.py               # 浏览器上下文内 B 站 API 调用
│   ├── cli.py               # 命令行解析、登录与浏览器会话管理
│   ├── config.py            # 配置加载与参数校验
│   ├── limits.py            # 共享滚动 60 秒视频限速（SQLite）
│   ├── message.py           # 评论分块与 @ 昵称映射
│   ├── runner.py            # 搜索、筛选与发布主流程
│   ├── state.py             # 主去重与指定 UID 去重状态管理
│   └── wbi.py               # B 站 WBI 接口签名
├── tests/                   # 10 个测试模块（共 61 项单元测试）
├── config.json              # 【本机配置】实际运行配置（已加入 .gitignore）
├── browser_profile/         # 【运行时生成】浏览器登录态 / Cookie（已加入 .gitignore）
└── data/                    # 【运行时生成】state.json / uid_state.json / video_rate.sqlite3 / run.log
```

## 测试与验证

项目内运行（当前 **61 项测试**全部通过，完全离线不访问 B 站）：

```powershell
cd devTools/shitMover
python -m unittest discover -s tests -p "test_*.py"
```

仓库根目录统一测试调度器：

```bash
npm test -- shitMover
```

覆盖范围：配置加载校验（`test_config.py`）、评论分块与重名校验（`test_message.py`）、WBI 签名（`test_wbi.py`）、滚动 60 秒限速（`test_limits.py`）、主去重与 `partial`/UID 去重状态（`test_state.py`）、API/CLI 辅助函数（`test_api_helpers.py`、`test_cli_helpers.py`）、主流程编排（`test_runner.py`）、一键启动器（`test_launch.py`）与图形界面逻辑（`test_gui.py`）。
