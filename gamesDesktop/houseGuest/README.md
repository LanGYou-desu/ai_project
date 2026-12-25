# THE HOUSE GUEST · 桌灵房客

<!-- archive-nav -->
[总目录](../../README.md)　[桌面游戏](../README.md)　[桌面叙事](https://langyousaikyo.top/?category=desktop&section=%E6%A1%8C%E9%9D%A2%E5%8F%99%E4%BA%8B#works)　[作品页](https://langyousaikyo.top/#work/houseGuest)

**本地入口**　`python main.py`
<!-- /archive-nav -->

一款结合“桌面悬浮角色”与“真实文件系统操作”的叙事解谜游戏。程序在桌面显示一只透明悬浮小幽灵「咕噜」，同时在项目目录下创建受限的模拟系统文件夹 `vfsystem/`；玩家需通过真实资源管理器与命令行查找线索、解码密文、移动或创建文件，由后台轮询判定进度，推进 12 章主线与多结局剧情。

- **类型**：桌面悬浮叙事解谜（真实本地文件交互）
- **技术栈**：Python 3.10+ 标准库（tkinter 透明悬浮层 + Windows SAPI 语音 + 程序化音效，零第三方依赖）
- **内容体量**：12 章四幕主线 · 3 个常规结局 + 1 个隐藏结局 · 12 颗收集彩蛋 · 通关后陪伴模式

## 核心特性与玩法

- **桌面悬浮层与观测台**：Windows 下以无边框置顶透明窗口呈现小幽灵「咕噜」、对话气泡、任务卡与输入框，配套控制台窗口作为事件观测台；在无 tkinter 或非 Windows 环境下可自动/手动切换为纯文本模式（`--no-gui`）。
- **受限模拟系统目录 `vfsystem/`**：结构仿照 Windows 系统盘（`Windows`、`Program Files`、`Users`、`Logs`、`$Recycle.Bin`、`System Volume Information`、`ProgramData`、`Recovery`、`Temp`），系统目录与文件保留英文命名、隐藏属性（`attrib +h`）及伪造历史时间戳，用户笔记与信件使用中文。
- **真实文件操作判定**：程序后台每 1.5 秒轮询 `vfsystem/`，检测你在资源管理器或命令行中读取、新建、移动、删除文件的真实动作并推进剧情。
- **内置密码工具箱**：支持 ROT13、凯撒、Base64、摩斯、十六进制等解码辅助命令。
- **本地记忆与多结局**：角色可读取本地存档中的启动次数与游玩时长进行互动；集齐藏在 12 章中的隐藏彩蛋文件并拖入 `$Recycle.Bin` 可解锁隐藏结局；通关后进入日常陪伴与小游戏模式。

## 快速开始

### 运行环境要求

- Python 3.10+（零第三方依赖，无需 `pip install`）
- 完整体验（透明悬浮窗 + 中文语音）需 Windows + Python 内置 `tkinter`；系统不支持透明抠图（如 Linux/X11）时会自动退化为右下角紧凑面板，无图形界面或未安装 `tkinter` 时自动退化为纯文本模式

### 启动方式

Windows 一键启动：

```bat
start.bat
```

命令行启动与常用参数：

```bash
cd gamesDesktop/houseGuest
python main.py                 # 正常启动（首次回车默认称呼「主人」）
python main.py --name 阿明     # 指定房客名称
python main.py --reset         # 重置进度并重建 vfsystem/
python main.py --no-tts        # 关闭 Windows 语音合成
python main.py --no-gui        # 强制使用纯文本界面（适合服务器或非 Windows）
```

## 使用指南与操作说明

### 基本流程

1. 启动后在屏幕右下角看到悬浮角色「咕噜」、底部任务卡与输入框，控制台同步显示对话与系统事件。
2. 点击任务卡「打开位置」直接跳转到 `vfsystem/` 对应目录，在资源管理器或命令行（如 `dir /a`、`type`、`findstr`、`move`）中完成任务。
3. 需要查看隐藏系统目录（`System Volume Information`、`ProgramData`、`Recovery`）或彩蛋文件时，在资源管理器勾选「查看 → 隐藏的项目」。
4. 任务完成后后台会自动判定并推进章节；第 12 章选定结局后，按提示操作 `ghost.sys`（复制到桌面 / 复制到 `Temp` / 删除）即可触发对应结局。

### 常用交互命令

| 输入命令 | 作用 |
| --- | --- |
| `提示` | 获取当前章节提示（也可点击任务卡「提示」按钮） |
| `解码 rot13 <内容>` | ROT13 解码 |
| `解码 base64 <内容>` | Base64 解码 |
| `解码 摩斯 <内容>` | 摩斯电码解码 |
| `解码 hex <内容>` | 十六进制解码 |
| `解码 caesar:3 <内容>` | 指定偏移量的凯撒解码 |
| `解码 auto <内容>` | 自动依次尝试常见编码 |
| `你知道什么` | 查看角色掌握的本地游玩统计（来自 `save/game.json`） |
| `玩` / `反应` | 启动记忆小游戏 / 反应测试 |
| `help` / `quit` | 纯文本模式（`--no-gui`）下查看命令 / 退出游戏 |

### 彩蛋与卡关提示

12 章中各藏有一颗隐藏文件 `eggN.txt`（内容为「咕噜彩蛋」），找到后拖入 `vfsystem\$Recycle.Bin` 即算收集。

<details>
<summary>展开查看（轻微剧透）</summary>

- **第 1 章**：答案位于 `boot.ini` 第一行（`[boot loader]`）。
- **第 3 章**：三位密码按 `Calculator → ChatRoom → MusicBox` 顺序拼接为 `396`，写入 `Windows\System32\passport.txt`。
- **第 5 章**：将 `$Recycle.Bin` 中的碎片按**文件大小**从小到大排序，连读每片首字得到「别进深处」。
- **第 6 章 / 第 11 章**：`virus.zip.txt` 的 Base64 需连续解**两层**；`truth.txt` 的 ROT13 需连续解**两次**。
- **第 7 章 → 第 8 章**：三封旧信按 `guest_1 → guest_2 → guest_3` 顺序，取每封信正文每段首字（不含署名行）连读得「深夜勿入夜」，即为第 8 章通行证内容，写入 `System Volume Information\passport.txt`。
- **隐藏结局**：集齐全部 12 颗彩蛋后，在终章选择「带它走」。

</details>

## 安全边界与数据/隐私

- **本地文件读写范围**：
  - 程序**严格只读写**项目目录下的 `vfsystem/`（模拟系统）与 `save/`（存档 `save/game.json`，原子写入），**绝不触碰**真实系统目录、注册表、开机启动项或其他任何磁盘路径。
  - 所有进出 `vfsystem/` 的路径都会经过规范化校验，拒绝 `..`、绝对路径、盘符（`C:`）与 UNC 路径（越界即抛出 `ValueError`）。
  - 玩家输入名称经严格清洗（移除非法文件名字符、控制字符与 Windows 保留设备名，截断至 24 字符）后再用于 `Users\<名称>\`。
  - 设置隐藏属性通过 `attrib` 参数列表调用（不经 `cmd /c`），无命令注入风险。
- **联网与凭证**：完全离线运行，不发起任何网络请求，无需账号或凭证；角色提及的启动次数与累计时长均仅读取本地 `save/game.json`。
- **本地语音**：调用 Windows 自带 SAPI（PowerShell 子进程），不可用时自动静默降级为纯文字且不反复重试。
- **退出与清理**：关闭悬浮窗/控制台窗口或在纯文本模式输入 `quit` 退出。删除 `save/` 可重置进度，删除 `vfsystem/` 可重装模拟系统，删除整个 `houseGuest/` 目录即彻底清理无残留。

## 目录结构

```text
houseGuest/
├── main.py              # 主入口（单实例检查、章节状态机、观测台与界面切换）
├── start.bat            # Windows 一键启动脚本
├── run_tests.bat        # Windows 一键运行测试脚本
├── game/
│   ├── ciphers.py       # 密码工具箱（ROT13 / 凯撒 / Base64 / 摩斯 / hex / 异或 / 自动解码）
│   ├── systemdir.py     # vfsystem/ 构建器（路径约束、隐藏属性与伪造时间戳）
│   ├── story.py         # 12 章剧情、3+1 结局与陪伴模式文案
│   ├── state.py         # 存档与本地统计（save/game.json，原子写入）
│   ├── tracker.py       # 目录轮询、文件操作判定与彩蛋检测
│   ├── ghost.py         # 角色对话、提示与解码指令处理
│   ├── overlay.py       # tkinter 透明桌面悬浮层
│   ├── console_ui.py    # 纯文本降级界面
│   ├── tts.py           # Windows SAPI 语音封装
│   └── audiofx.py       # 程序化音效
├── tools/
│   └── smoke.py         # 界面冒烟测试（使用临时目录，不修改正式存档）
├── tests/               # 12 个测试模块（共 127 项单元测试）
├── vfsystem/            # 【运行时生成】虚拟系统目录（已加入 .gitignore）
└── save/                # 【运行时生成】本地存档目录（已加入 .gitignore）
```

## 测试与验证

项目内运行（当前 **127 项测试**全部通过，完全离线且不依赖真实桌面）：

```bash
cd gamesDesktop/houseGuest
python -m unittest discover -s tests -p "test_*.py"
# Windows 也可直接双击 run_tests.bat
```

界面冒烟脚本（使用临时目录，不影响正式存档）：

```bash
python tools/smoke.py             # 图形界面冒烟
python tools/smoke.py --console   # 纯文本界面冒烟（无需 tkinter）
python tools/smoke.py --keep      # 保留临时目录供事后检查
```

仓库根目录统一测试调度器：

```bash
npm test -- houseGuest
```

测试分布：

| 测试文件 | 项数 | 覆盖内容 |
| --- | ---: | --- |
| `test_ciphers.py` | 7 | ROT13 / 凯撒 / Base64 / 摩斯 / hex / 异或 / 频率分析 |
| `test_console_ui.py` | 12 | 纯文本界面任务卡、序号选择、结局动作与定时器 |
| `test_game_flow.py` | 11 | 无头整局流程、答题推进、第 7→8 章谜题、结局触发与重置 |
| `test_ghost.py` | 20 | 提示按章推进、解码命令与本地统计台词 |
| `test_overlay.py` | 11 | 窗口几何、粒子生命周期与关闭后回调清理（无 tkinter 时跳过） |
| `test_puzzles.py` | 7 | 各章线索与答案一致性、路径均落在 `vfsystem/` 内 |
| `test_security.py` | 14 | 路径越界拒绝、玩家名清洗、`attrib` 不经 shell |
| `test_state.py` | 11 | 存档原子写入、并发与损坏文件兜底 |
| `test_story.py` | 10 | 12 章数据完整性、3+1 结局、12 颗彩蛋与密文可解性 |
| `test_systemdir.py` | 6 | 虚拟系统结构、时间戳、隐藏属性与覆写 |
| `test_tracker.py` | 15 | 目录差异检测、各类文件目标、彩蛋判定与观测器重启 |
| `test_walkthrough.py` | 3 | 无头全流程通关与三种主结局可达性 |
