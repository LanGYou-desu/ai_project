"""ShitMover 桌面界面，复用命令行的扫描、登录和发布流程。"""

from __future__ import annotations

import json
import logging
import queue
import re
import threading
import tkinter as tk
from pathlib import Path
from tkinter import messagebox, ttk
from tkinter.scrolledtext import ScrolledText

from shitmover.api import RiskControl
from shitmover.cli import _parse_uids, browser_session, ensure_login, setup_logging
from shitmover.config import DEFAULTS, Config, ConfigError, parse_config
from shitmover.limits import MAX_VIDEOS
from shitmover.runner import run_post, run_scan
from shitmover.state import StateStore, UidStateStore, write_json_atomic

CONFIG = Path(__file__).resolve().with_name("config.json")
NUMBERS = {
    "max_posts_per_run": "本次视频数",
    "videos_per_minute": "每分钟视频数",
    "sample_pages": "评论采样页数",
    "search_pages": "搜索页数  ·  0 自动",
    "post_delay_seconds": "评论间隔（秒）",
    "request_delay_seconds": "请求间隔（秒）",
    "mentions_per_comment": "每条 @ 人数",
}
SORTS = {"热门": "hot", "最新": "new"}
BG, INK, MUTED, ACCENT = "#eff3f8", "#162b45", "#50657c", "#1263ce"
FONT = "Microsoft YaHei UI"


def read_settings(path: Path) -> dict:
    if not path.exists():
        return DEFAULTS.copy()
    raw = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(raw, dict):
        raise ConfigError("配置文件顶层必须是 JSON 对象")
    return raw


def build_settings(raw: dict, fields: dict, path: Path) -> tuple[dict, Config]:
    data = raw.copy()
    data["keywords"] = re.split(r"[,，\n]+", fields["keywords"])
    data["comment_sort"] = SORTS[fields["sort"]]
    for key in ("include_replies", "headless"):
        data[key] = fields[key]
    try:
        data["min_at_ratio"] = float(fields["percent"]) / 100
    except ValueError as exc:
        raise ConfigError("@ 比例请填写 0 到 100 的数字") from exc
    for key in NUMBERS:
        data[key] = fields[key]
    mids = _parse_uids([fields["friends"]]) if fields["friends"].strip() else []
    # 保留带 name 等扩展字段的好友配置。
    old = {int(f["mid"]): f for f in raw.get("friends") or [] if isinstance(f, dict)}
    data["friends"] = [old.get(mid, mid) for mid in mids]
    cfg = parse_config(data, path)
    for key in (*NUMBERS, "keywords"):
        data[key] = getattr(cfg, key)
    return data, cfg


class LogStream:
    def __init__(self, events: queue.Queue):
        self.events = events

    def write(self, text: str) -> None:
        if text.strip():
            self.events.put(("log", text.rstrip()))

    def flush(self) -> None:
        pass


class App:
    def __init__(self, root: tk.Tk, path: Path = CONFIG):
        self.root, self.path = root, path
        self.raw = read_settings(path)
        cfg = parse_config(self.raw, path)
        self.events = queue.Queue()
        self.stop = threading.Event()
        self.busy = self.closing = False
        self.controls = []
        self.vars = {}
        root.title("ShitMover  ·  B 站视频分享")
        root.configure(bg=BG)
        root.minsize(900, 630)
        style = ttk.Style(root)
        style.theme_use("clam")
        style.configure(".", font=(FONT, 10))
        style.configure("TFrame", background="white")
        style.configure("TLabel", background="white", foreground=INK)
        style.configure("TEntry", padding=5, bordercolor="#cfdae6", fieldbackground="white")
        style.configure("TCombobox", padding=4, bordercolor="#cfdae6")
        style.map("TCombobox", fieldbackground=[("readonly", "white")])
        style.configure(
            "TButton", padding=(10, 7), borderwidth=0, foreground=INK, background="#e6eef8"
        )
        style.map("TButton", background=[("active", "#d6e5fb")])
        style.configure("Primary.TButton", foreground="white", background=ACCENT)
        style.map("Primary.TButton", background=[("disabled", "#9ab2d0"), ("active", "#0b50af")])
        for kind in ("TCheckbutton", "TRadiobutton"):
            style.configure(kind, background="white", foreground=INK)
            style.map(kind, background=[("active", "white")])
        root.columnconfigure(1, weight=1)
        root.rowconfigure(1, weight=1)
        tk.Label(
            root, text="ShitMover    /    视频分享", bg=BG, fg=INK, font=(FONT, 16, "bold")
        ).grid(row=0, column=0, padx=20, pady=14, sticky="w")
        self.status = tk.StringVar(value="就绪")
        tk.Label(root, textvariable=self.status, bg=BG, fg=ACCENT, font=(FONT, 11, "bold")).grid(
            row=0, column=1, sticky="e", padx=22
        )

        form = ttk.Frame(root, padding=18)
        form.grid(row=1, column=0, sticky="nsew", padx=(20, 12), pady=(0, 20))
        for col in range(2):
            form.columnconfigure(col, weight=1, uniform="field")
        self.heading(form, "搜索与发布", 0)
        self.field(
            form, 1, 0, "keywords", "关键词  ·  多个用逗号分隔", "，".join(cfg.keywords), span=2
        )
        self.field(form, 3, 0, "percent", "@ 比例大于（%）", f"{cfg.min_at_ratio * 100:.12g}")
        self.field(
            form,
            3,
            1,
            "sort",
            "评论排序",
            "热门" if cfg.comment_sort == "hot" else "最新",
            list(SORTS),
        )
        for i, (key, label) in enumerate(NUMBERS.items()):
            opts = list(range(1, MAX_VIDEOS + 1)) if key == "videos_per_minute" else None
            self.field(form, 5 + i // 2 * 2, i % 2, key, label, getattr(cfg, key), opts)
        for row, col, key, label in [
            (12, 1, "include_replies", "统计楼中楼"),
            (13, 0, "headless", "隐藏浏览器"),
        ]:
            self.vars[key] = tk.BooleanVar(value=getattr(cfg, key))
            check = ttk.Checkbutton(form, variable=self.vars[key], text=label)
            check.grid(row=row, column=col, sticky="w", padx=5, pady=4)
            self.controls.append(check)
        save = ttk.Button(form, text="保存配置", command=self.save)
        save.grid(row=13, column=1, sticky="ew", padx=5, pady=(14, 0))
        self.controls.append(save)
        ttk.Label(form, text="未保存的更改仅在本窗口生效", foreground=MUTED).grid(
            row=14, column=0, columnspan=2, sticky="w", padx=5, pady=(14, 0)
        )

        right = ttk.Frame(root, padding=18)
        right.grid(row=1, column=1, sticky="nsew", padx=(0, 20), pady=(0, 20))
        right.columnconfigure(0, weight=1)
        right.rowconfigure(7, weight=1)
        self.heading(right, "分享对象", 0)
        self.mode = tk.StringVar(value="friends")
        modes = ttk.Frame(right)
        modes.grid(row=1, column=0, sticky="w", pady=(6, 0))
        for key, label in [("friends", "全部好友"), ("uids", "指定 UID（仅本次）")]:
            button = ttk.Radiobutton(
                modes, text=label, variable=self.mode, value=key, command=self.sync_mode
            )
            button.pack(side="left", padx=5)
            self.controls.append(button)
        self.friends = self.field(
            right,
            2,
            0,
            "friends",
            "好友 UID  ·  多个用逗号分隔",
            ", ".join(str(f.mid) for f in cfg.friends),
        )
        self.uids = self.field(right, 4, 0, "uids", "本次指定 UID  ·  独立去重，不保存到配置", "")
        self.sync_mode()
        bar = ttk.Frame(right)
        bar.grid(row=6, column=0, sticky="ew", pady=14)
        for action, label in [
            ("login", "登录"),
            ("scan", "扫描"),
            ("preview", "预览"),
            ("run", "发布…"),
        ]:
            button = ttk.Button(
                bar,
                text=label,
                width=6,
                command=lambda a=action: self.start(a),
                style="Primary.TButton" if action == "run" else "TButton",
            )
            button.pack(side="left", expand=True, fill="x", padx=3)
            self.controls.append(button)
        self.cancel = ttk.Button(
            bar, text="停止", width=5, command=self.cancel_task, state="disabled"
        )
        self.cancel.pack(side="left", expand=True, fill="x", padx=3)
        self.log = ScrolledText(
            right,
            width=54,
            height=10,
            wrap="word",
            font=(FONT, 10),
            bg="#122338",
            fg="#deedff",
            relief="flat",
            padx=14,
            pady=12,
            spacing3=4,
        )
        self.log.grid(row=7, column=0, sticky="nsew", padx=4)
        self.write(
            "运行日志\n\n扫描和预览不会发送评论，正式发布前会再次确认。\n每 60 秒最多在 3 个不同视频下 @，同一视频的回复合并计数。"
        )
        root.protocol("WM_DELETE_WINDOW", self.close)
        root.after(80, self.poll)

    @staticmethod
    def heading(frame, text, row):
        ttk.Label(frame, text=text, font=(FONT, 12, "bold")).grid(
            row=row, column=0, sticky="w", padx=4
        )

    def field(self, parent, row, col, key, label, value, options=None, span=1):
        self.vars[key] = var = tk.StringVar(value=value)
        ttk.Label(parent, text=label, foreground=MUTED).grid(
            row=row, column=col, columnspan=span, sticky="w", padx=5, pady=(9, 3)
        )
        widget = (
            ttk.Combobox(parent, values=options, textvariable=var, state="readonly", width=15)
            if options
            else ttk.Entry(parent, textvariable=var, width=16)
        )
        widget.grid(row=row + 1, column=col, columnspan=span, sticky="ew", padx=5)
        self.controls.append(widget)
        return widget

    def sync_mode(self):
        for key, widget in [("friends", self.friends), ("uids", self.uids)]:
            widget.state(["!disabled" if self.mode.get() == key else "disabled"])

    def write(self, text):
        self.log.configure(state="normal")
        self.log.insert("end", text + "\n")
        self.log.see("end")
        self.log.configure(state="disabled")

    def settings(self):
        return build_settings(self.raw, {k: v.get() for k, v in self.vars.items()}, self.path)

    def save(self):
        try:
            data, _ = self.settings()
            if read_settings(self.path) != self.raw:
                raise ConfigError("配置文件已被外部修改，请重新打开界面后再保存。")
            write_json_atomic(self.path, data)
            self.raw = data
            self.write("已保存配置到 " + str(self.path))
        except (ValueError, OSError) as exc:
            messagebox.showerror("保存失败", str(exc))

    def set_busy(self, busy):
        self.busy = busy
        for widget in self.controls:
            widget.state(["disabled" if busy else "!disabled"])
        if not busy:
            self.sync_mode()
        self.cancel.state(["!disabled" if busy else "disabled"])

    def start(self, action):
        if self.busy:
            return
        try:
            _, cfg = self.settings()
            uids = None
            if action != "login" and self.mode.get() == "uids":
                uids = _parse_uids([self.vars["uids"].get()])
            elif action in ("preview", "run"):
                cfg.validate_for_posting()
        except ValueError as exc:
            messagebox.showerror("请检查参数", str(exc))
            return
        self.stop.clear()
        self.set_busy(True)
        self.status.set(
            {"login": "正在登录", "scan": "正在扫描", "preview": "正在预览", "run": "准备发布"}[
                action
            ]
        )
        self.write(f"\n{self.status.get()}  ·  每分钟最多 {cfg.videos_per_minute} 个视频")
        threading.Thread(target=self.worker, args=(action, cfg, uids), daemon=True).start()

    def confirm(self, prompt, preview):
        reply = queue.Queue()
        self.events.put(("confirm", (prompt, preview, reply)))
        return reply.get() and not self.stop.is_set()

    def review(self, prompt, preview):
        dialog = tk.Toplevel(self.root, bg="white")
        dialog.title("核对发布计划")
        dialog.transient(self.root)
        dialog.geometry(f"+{self.root.winfo_rootx() + 70}+{self.root.winfo_rooty() + 65}")
        ttk.Label(dialog, text=prompt, font=(FONT, 12, "bold")).pack(padx=18, pady=14, anchor="w")
        body = ScrolledText(
            dialog,
            width=66,
            height=15,
            wrap="word",
            font=(FONT, 10),
            padx=12,
            pady=8,
            bg=BG,
            relief="flat",
            fg=INK,
        )
        body.pack(fill="both", expand=True, padx=18)
        body.insert("end", preview.strip())
        body.configure(state="disabled")
        approved = False

        def approve():
            nonlocal approved
            approved = True
            dialog.destroy()

        ttk.Button(dialog, text="确认发布", command=approve, style="Primary.TButton").pack(
            side="right", padx=18, pady=14
        )
        ttk.Button(dialog, text="取消", command=dialog.destroy).pack(side="right")
        dialog.bind("<Escape>", lambda _: dialog.destroy())
        dialog.grab_set()
        self.root.wait_window(dialog)
        return approved

    def worker(self, action, cfg, uids):
        result = "已完成"
        stream = LogStream(self.events)
        logger = logging.getLogger("shitmover")
        handler = logging.StreamHandler(stream)
        try:
            setup_logging(cfg)
            logger.addHandler(handler)
            if action == "login":
                cfg.headless = False
            with browser_session(cfg, cfg.headless, self.stop) as (context, _, api):
                ensure_login(context, api, cfg)
                if action == "scan":
                    state = (
                        UidStateStore(StateStore(cfg.state_file.with_name("uid_state.json")), uids)
                        if uids
                        else StateStore(cfg.state_file)
                    )
                    run_scan(api, cfg, state)
                elif action in ("preview", "run"):
                    code = run_post(
                        api,
                        cfg,
                        uids=uids,
                        dry_run=action == "preview",
                        confirm=self.confirm,
                        show_preview=stream.write,
                    )
                    if code:
                        result = "有评论发布失败"
        except KeyboardInterrupt:
            result = "已停止"
        except RiskControl as exc:
            result = "触发风控，已停止"
            stream.write(str(exc))
        except Exception as exc:
            result = "运行失败"
            stream.write(str(exc))
        finally:
            logger.removeHandler(handler)
            handler.close()
            self.events.put(("done", result))

    def poll(self):
        while not self.events.empty():
            kind, item = self.events.get_nowait()
            if kind == "log":
                self.write(item)
            elif kind == "confirm":
                prompt, preview, reply = item
                self.status.set("等待确认")
                approved = not self.stop.is_set() and self.review(prompt, preview)
                self.status.set("正在发布" if approved else "已取消")
                reply.put(approved)
            elif kind == "done":
                if self.closing:
                    self.root.destroy()
                    return
                self.set_busy(False)
                if self.status.get() == "已取消" and item == "已完成":
                    item = "已取消"
                self.status.set(item)
                self.write(item)
        self.root.after(80, self.poll)

    def cancel_task(self):
        self.stop.set()
        self.status.set("正在停止")
        self.write("已请求停止，等待当前操作结束。")

    def close(self):
        if self.busy:
            self.closing = True
            self.cancel_task()
        else:
            self.root.destroy()


if __name__ == "__main__":
    window = tk.Tk()
    try:
        App(window)
    except (OSError, ValueError) as error:
        window.withdraw()
        messagebox.showerror("读取配置失败", str(error))
        window.destroy()
    else:
        window.mainloop()
