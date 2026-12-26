"""同一项目的所有发布入口共享最近 60 秒内的视频记录。"""

from __future__ import annotations

import logging
import sqlite3
import time
from contextlib import closing
from pathlib import Path
from threading import Event

logger = logging.getLogger("shitmover")
WINDOW_SECONDS = 60
MAX_VIDEOS = 3
DEFAULT_PATH = Path(__file__).resolve().parents[1] / "data" / "video_rate.sqlite3"


class RateLimitError(RuntimeError):
    """本地限速记录不可用，不能确认是否允许发送。"""


class VideoRateLimiter:
    def __init__(self, path: Path = DEFAULT_PATH, max_videos: int = MAX_VIDEOS):
        if not 1 <= max_videos <= MAX_VIDEOS:
            raise ValueError(f"每分钟视频数必须在 1 到 {MAX_VIDEOS} 之间")
        self.path = path
        self.max_videos = max_videos

    def wait_for_slot(self, aid: int, stop: Event | None = None) -> None:
        while True:
            if stop is not None and stop.is_set():
                raise KeyboardInterrupt
            delay = self._try_reserve(aid)
            if delay <= 0:
                return
            logger.info(
                "已达到 %d 秒内 %d 个视频的上限，等待 %.1f 秒后重新检查",
                WINDOW_SECONDS,
                self.max_videos,
                delay,
            )
            # 等待期间释放数据库锁；其他进程可能先占用空位。
            if stop is None:
                time.sleep(delay)
            else:
                stop.wait(delay)

    def _try_reserve(self, aid: int) -> float:
        """在同一事务内检查并登记发送尝试，未取得空位时返回等待秒数。"""
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with closing(sqlite3.connect(self.path)) as db, db:
                db.execute("BEGIN IMMEDIATE")
                db.execute(
                    "CREATE TABLE IF NOT EXISTS recent_videos "
                    "(aid INTEGER PRIMARY KEY, last_at REAL NOT NULL)"
                )
                now = time.time()
                db.execute("DELETE FROM recent_videos WHERE last_at <= ?", (now - WINDOW_SECONDS,))
                recent = dict(db.execute("SELECT aid, last_at FROM recent_videos"))
                if aid not in recent and len(recent) >= self.max_videos:
                    oldest = sorted(recent.values())[-self.max_videos]
                    return oldest + WINDOW_SECONDS - now

                # 同一视频的回复刷新最近发送时间，不占用另一个视频名额。
                db.execute("INSERT OR REPLACE INTO recent_videos VALUES (?, ?)", (aid, now))
                return 0
        except (OSError, sqlite3.Error) as exc:
            raise RateLimitError(f"无法读写限速记录 {self.path}，已停止发布：{exc}") from exc
