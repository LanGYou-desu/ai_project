# DevSaga · 程序员模拟器

<!-- archive-nav -->
[总目录](../../README.md)　[桌面游戏](../README.md)　[编程与终端](https://langyousaikyo.top/?category=desktop&section=%E7%BC%96%E7%A8%8B%E4%B8%8E%E7%BB%88%E7%AB%AF#works)　[作品页](https://langyousaikyo.top/#work/devsaga)

**本地入口**　`python main.py`
<!-- /archive-nav -->

一款以程序员职场排障为主线的教学型养成游戏，内置 11 种模拟开发环境、79 个排障与编程任务、33 道课后测验、51 篇知识手册及多结局剧情。支持网页工作台、经典终端、内置机器人、代码判题、TCP 远程接入与 Gym 风格强化学习接口。

- **类型**：程序员职场养成 / 排障模拟与学习
- **技术栈**：Python 3.10+ 标准库（零第三方依赖）+ 原生 HTML/CSS/JS（网页工作台）
- **交互模式**：网页工作台（推荐）、ANSI 终端、自动化机器人与 RL 环境

## 核心特性与玩法

- **11 大模拟开发环境与专属工作台**：涵盖终端、Git、调试、SQL、运维、算法、网络、Docker、CI/CD、前端与安全；网页版为每个场景提供独立实时状态面板（终端工作台、容器控制台、安全运营中心、算法判题工作台等）。
- **边玩边学体系**：51 篇分类知识手册（12 类）、11 场景课后测验（共 33 题）以及实时知识点查看（`learn`）。
- **算法竞技场**：内置 15 道经典算法题（哈希、双指针、动态规划、递归、二分、滑动窗口等），提供语法高亮编辑器与受限判题沙箱。
- **多结局与养成系统**：通过职场小剧场与剧情抉择积累技术力（tech）、沟通力（comm）、冒险精神（risk）三条属性，结合通关数触发 5 种结局；包含职级晋升、绩效 XP、咖啡能量、15 个成就与三档难度（简单 / 标准 / 地狱）。
- **人机双生态**：同一套引擎通过 `HumanIO` / `ScriptIO` 同时支持人类游玩、内置机器人演示（`--bot`）、外部解答判题（`--grade`）、TCP JSON 接入（`--serve`）和 Gym 风格强化学习环境（`DevSagaEnv`）。

## 快速开始

### 运行环境要求

- Python 3.10+（零第三方依赖，无需 `pip install`）
- 网页版需现代浏览器（默认监听 `http://127.0.0.1:8766`）
- Windows 支持一键批处理启动器 `启动DevSaga.bat`；macOS / Linux 可直接使用 `python3 main.py`

### 启动方式

Windows 一键启动器（双击 `启动DevSaga.bat`）：

```text
[1] Play in browser  （网页版，推荐）
[2] Play in terminal （经典终端版）
[3] 机器人演示（通关全部场景）
[4] 算法判题（提交解答文件）
[5] 创建桌面快捷方式（在桌面生成 DevSaga.lnk）
[0] 退出
```

命令行启动：

```bash
cd gamesDesktop/devsaga
python main.py               # 进入终端主菜单
python main.py --web         # 启动网页版（默认端口 8766 并自动打开浏览器）
python main.py --web 8766    # 指定端口启动网页版
python main.py --bot         # 机器人演示全场景通关
python main.py --demo        # 机器人流式输出演示
```

## 使用指南与操作说明

### 场景与工作台一览

| 场景 ID | 场景名称 | 模拟环境 | 难度 | 任务数 | 核心知识点 |
| --- | --- | --- | --- | --- | --- |
| `terminal_master` | 终端老兵 | Linux Shell | 1 星 | 6 | `find` / `grep` / `tail` / 重定向 / `chmod` / 管道 |
| `git_quest` | Git 时空冒险 | Git | 2 星 | 7 | `log` / `show` / `revert` / `reflog` / `cherry-pick` / `stash` / `merge` |
| `debug_detective` | 调试侦探 | 代码推理与单步调试 | 2 星 | 8 | 7 类常见 Bug 定位与单步调试 |
| `sql_rescue` | 数据库救援 | 迷你 SQL 引擎 | 2 星 | 6 | `SELECT` / `WHERE` / `JOIN` / `GROUP BY` / `UPDATE` |
| `sysadmin_er` | 系统急救 | 服务器监控 | 2 星 | 6 | `top` / `kill` / `df` / `du` / `systemctl` / `netstat` |
| `algo_arena` | 算法竞技场 | 算法判题沙箱 | 3 星 | 15 | 哈希 / 双指针 / DP / 递归 / 二分 / 滑动窗口 |
| `network_sleuth` | 网络侦探 | 网络诊断 | 2 星 | 6 | `ping` / DNS / `curl` / `iptables` / `tcpdump` |
| `container_storm` | 容器风暴 | Docker | 2 星 | 6 | `ps` / `logs` / `inspect` / `update --memory` / `network` |
| `pipeline_deploy` | 发布流水线 | CI/CD | 2 星 | 6 | `build` / `test` / `lint` 门禁、蓝绿发布、`rollback` |
| `frontend_magic` | 前端魔法屋 | 浏览器调试 | 2 星 | 6 | DOM / JS 错误 / 事件绑定 / 盒模型 / 性能 |
| `security_fortress` | 安全防线 | 安全审计 | 2 星 | 7 | 日志溯源 / SQLi / XSS / 弱口令 / 防火墙 |

### 游戏内常用命令与快捷键

| 命令 / 快捷键 | 适用环境 | 说明 |
| --- | --- | --- |
| `help` | 通用 | 查看当前场景可用命令手册 |
| `hint` | 通用 | 获取当前任务提示（受难度阈值限制） |
| `learn` | 通用 | 查看当前任务对应的核心知识点 |
| `skip` | 通用 | 跳过当前任务 |
| `coffee` | 通用 | 恢复咖啡能量 |
| `exit` | 终端版 | 保存进度并退出当前场景 |
| `↑` / `↓`、`Ctrl+L` | 网页终端 | 浏览命令历史、清空终端屏幕 |
| `Tab`、`Ctrl+Enter` | 网页算法编辑器 | 缩进、提交当前解答判题 |

### 难度与结局规则

- **难度档位**：`简单`（失败 1 次即给提示、每 2 步耗 1 能量、XP×1.5）、`标准`、`地狱`（失败 5 次才提示、步数上限 60、每步耗 2 能量、XP×1.2）。
- **5 种结局**：依据通关数量与属性（技术力 / 沟通力 / 冒险精神）结算为「技术掌舵人」「创业合伙人」「独立开发者」「稳定打工人」或「实习生」。

### 自动化、判题与强化学习接口

```bash
# 1. 内置机器人（可指定单个场景 ID）
python main.py --bot
python main.py --bot terminal_master

# 2. 判题模式（提交 Python 解答或命令脚本）
python main.py --grade algo_arena solution.py
python main.py --grade terminal_master script.txt

# 3. TCP JSON 机器接口（逐行 JSON：reset / step / observe）
python main.py --serve 8765
python examples/ai_client.py

# 4. Q-learning 强化学习演示
python examples/rl_demo.py 300
```

Python 代码调用 Gym 风格环境：

```python
from game.env import DevSagaEnv

env = DevSagaEnv("terminal_master")
obs = env.reset()
out, reward, done, info = env.step("ls")
```

> 说明：`main.py` 启动时会自动将标准输出切换为 UTF-8；直接运行 `examples/*.py` 时，Windows GBK 控制台可先执行 `set PYTHONUTF8=1`。更多架构设计见 [docs/DESIGN.md](docs/DESIGN.md)。

## 安全边界与数据/隐私

- **本地文件读写范围**：
  - 游戏内所有文件系统、Git、数据库、Docker、CI/CD 与网络操作均在内存虚拟环境中模拟，**不会修改本机真实文件、仓库或系统服务**。
  - 唯一持久化读写文件为用户主目录下的 `~/.devsaga/save.json`（采用“临时文件 + 原子替换”写入；若存档损坏或格式异常，自动安全回退到默认档案）。
  - 仅在用户主动选择启动器菜单 `[5]` 时，会在桌面创建 `DevSaga.lnk` 快捷方式。
- **联网与凭证**：完全离线运行，不连接任何外网服务，无需账号或 API 密钥。网页工作台（默认 `127.0.0.1:8766`）与 TCP 接口（`--serve`）仅用于本地交互。
- **代码判题与接口安全**：
  - **算法判题沙箱**：AST 静态检查禁用危险导入与 `__import__` / `getattr` 等逃逸原语，结合 `python -I` 隔离进程、2 秒超时、stdin/stdout 截断、随机 nonce 标记与 `ast.literal_eval` 解析，防止伪造通过结果。
  - **WebUI 与请求防护**：静态文件严格限定在 `web/` 内防止路径穿越；`/api/code/run` 校验题目 ID 来自内置题库，拒绝越界写文件；请求体上限为 WebUI 1MB、TCP 单行 64KB。
- **退出与清理**：终端版输入 `exit` 保存退出；网页版关闭后台服务端小窗或在终端按 `Ctrl+C` 停止服务。删除 `~/.devsaga/save.json` 可重置存档；删除 `devsaga/` 目录（及可选创建的桌面 `DevSaga.lnk`）即可彻底卸载。

## 目录结构

```text
devsaga/
├── main.py                  # 主入口（菜单 / --web / --bot / --grade / --serve / --demo 等）
├── 启动DevSaga.bat          # Windows 一键启动器
├── docs/
│   └── DESIGN.md            # 设计与扩展文档
├── web/
│   ├── index.html           # 网页工作台页面
│   ├── app.js               # 前端交互、终端仿真与编辑器逻辑
│   └── style.css            # 工作台样式
├── game/
│   ├── engine.py            # 核心引擎（档案、存档、成就、事件、抉择、结局、难度）
│   ├── terminal.py          # ANSI 终端界面渲染
│   ├── parser.py            # 安全命令分词器
│   ├── sandbox.py           # 算法判题沙箱
│   ├── lessons.py           # 51 篇知识手册与 33 道课后测验
│   ├── webui.py             # 网页版后端（本地 HTTP 与 JSON API）
│   ├── bot.py               # 内置机器人驱动
│   ├── serve.py             # TCP JSON 机器接口
│   ├── env.py               # Gym 风格强化学习环境
│   └── scenarios/           # 11 个独立开发环境模拟器及基类
├── examples/
│   ├── ai_client.py         # TCP 外部客户端示例
│   └── rl_demo.py           # Q-learning 演示脚本
└── tests/                   # 6 个测试模块（共 85 项单元测试）
```

## 测试与验证

项目内运行（当前 **85 项测试**全部通过）：

```bash
cd gamesDesktop/devsaga
python -m unittest discover -s tests -p "test_*.py"
# 如需查看详细用例列表可加 -v
python -m unittest discover -s tests -p "test_*.py" -v
```

仓库根目录统一测试调度器：

```bash
npm test -- devsaga
```

覆盖范围：沙箱安全与逃逸防护、迷你 SQL 引擎与虚拟文件系统、全部 11 个场景参考脚本通关、15 道算法题判题、课后测验、难度与多结局结算、11 套网页工作台 API（含路径穿越/请求体上限/越界写防护），以及存档原子写入与损坏兜底。
