"""运行状态存储，防止重复评论。"""

from __future__ import annotations

import json
import os
from contextlib import suppress
from datetime import datetime
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Any, Iterator


class StateError(RuntimeError):
    """无法可靠读取或保存去重记录。"""


def write_json_atomic(path: Path, data: dict[str, Any]) -> None:
    """先在同一目录写完临时文件，再替换原文件。"""
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = None
    try:
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", dir=path.parent, delete=False
        ) as stream:
            temp = Path(stream.name)
            stream.write(json.dumps(data, ensure_ascii=False, indent=2))
            stream.write("\n")
        os.replace(temp, path)
    finally:
        if temp is not None:
            with suppress(OSError):
                temp.unlink(missing_ok=True)


def _aid(value: Any) -> int | None:
    try:
        number = int(value)
    except (TypeError, ValueError, OverflowError):
        return None
    return number if number > 0 else None


def _record_bvid(key: str, record: dict[str, Any]) -> str:
    # 旧版指定 UID 记录的 key 形如 "123:BV1xx..."。
    return str(record.get("bvid") or "").strip() or key.rsplit(":", 1)[-1]


class StateStore:
    def __init__(self, path: Path):
        self.path = path
        self.data: dict[str, Any] = {"processed": {}}
        self._load()
        self._by_aid: dict[int, list[str]] = {}
        self._aliases: dict[str, list[str]] = {}
        self._build_indexes()

    def _load(self) -> None:
        try:
            raw = json.loads(self.path.read_text(encoding="utf-8-sig"))
        except FileNotFoundError:
            return
        except (ValueError, OSError) as exc:
            raise StateError(f"无法读取去重记录 {self.path}，请先检查或恢复文件：{exc}") from exc
        if not isinstance(raw, dict) or not isinstance(raw.get("processed"), dict):
            raise StateError(f"去重记录 {self.path} 格式错误，processed 必须是对象")
        self.data = raw

    def _build_indexes(self) -> None:
        self._by_aid.clear()
        self._aliases.clear()
        for key, record in self.data["processed"].items():
            if isinstance(record, dict):
                self._index(key, record)

    def _index(self, key: str, record: dict[str, Any]) -> None:
        aid = _aid(record.get("aid"))
        if aid is not None:
            self._by_aid.setdefault(aid, []).append(key)
        bvid = _record_bvid(key, record)
        if bvid != key:
            self._aliases.setdefault(bvid, []).append(key)

    def matching_records(self, bvid: str, aid: int | None = None) -> Iterator[dict[str, Any]]:
        """按 BVID、旧版组合键和 AID 查找，保留同一视频的多条历史记录。"""
        keys = [bvid, *self._aliases.get(bvid, ())]
        target = _aid(aid)
        if target is not None:
            keys.extend(self._by_aid.get(target, ()))
        for key in dict.fromkeys(keys):
            record = self.get(key)
            if record is not None:
                yield record

    def _save(self, data: dict[str, Any]) -> None:
        try:
            write_json_atomic(self.path, data)
        except (OSError, ValueError, TypeError) as exc:
            raise StateError(
                f"无法保存去重记录 {self.path}，请先核对已发布的评论再重试：{exc}"
            ) from exc

    def is_processed(self, bvid: str) -> bool:
        return bvid in self.data["processed"]

    def find_processed(self, bvid: str, aid: int | None = None) -> str | None:
        """返回已搬运记录的 BVID；同时按 AID 兜底匹配。"""
        if bvid in self.data["processed"]:
            return bvid
        target = _aid(aid)
        matches = self._by_aid.get(target) if target is not None else None
        return matches[0] if matches else None

    def is_processed_video(self, bvid: str, aid: int | None = None) -> bool:
        return self.find_processed(bvid, aid) is not None

    def get(self, bvid: str) -> dict[str, Any] | None:
        record = self.data["processed"].get(bvid)
        return record if isinstance(record, dict) else None

    def mark(self, bvid: str, record: dict[str, Any]) -> None:
        record = dict(record)
        record["updated_at"] = datetime.now().isoformat(timespec="seconds")
        old = self.get(bvid)
        data = {**self.data, "processed": {**self.data["processed"], bvid: record}}
        self._save(data)
        self.data = data
        if old is None:
            self._index(bvid, record)
        elif (old.get("aid"), old.get("bvid")) != (record.get("aid"), record.get("bvid")):
            # 仅在已有记录更换标识时重建，保持 AID 匹配的原始顺序。
            self._build_indexes()

    def records(self) -> dict[str, Any]:
        return dict(self.data["processed"])


class UidStateStore:
    """按 UID 分别记录指定用户模式的已发送视频。

    仅当所有目标 UID 都已收到该视频时，才跳过整个视频。
    """

    def __init__(self, store: StateStore, uids: list[int]):
        self.store = store
        self.uids = sorted({int(uid) for uid in uids})
        self.uid_set = set(self.uids)
        if not self.uid_set:
            raise ValueError("UID 列表不能为空")

    @staticmethod
    def _record_uids(record: Any) -> set[int]:
        if not isinstance(record, dict):
            return set()
        result: set[int] = set()
        raw = record.get("uids")
        if isinstance(raw, (list, tuple, set)):
            for value in raw:
                try:
                    result.add(int(value))
                except (TypeError, ValueError, OverflowError):
                    continue
        if result:
            return result

        # 兼容旧版按 UID 组合保存的 scope 字段。
        scope = str(record.get("scope") or "")
        for part in scope.split(","):
            try:
                result.add(int(part.strip()))
            except (TypeError, ValueError):
                continue
        return result

    def remaining_uids(self, bvid: str, aid: int | None = None) -> set[int]:
        remaining = self.uid_set.copy()
        for record in self.store.matching_records(bvid, aid):
            remaining.difference_update(self._record_uids(record))
            if not remaining:
                break
        return remaining

    def find_processed(self, bvid: str, aid: int | None = None) -> str | None:
        # 只有目标 UID 全部收过时，才算整个视频处理完成；否则由发布流程
        # 过滤掉已收过的 UID，只 @ 剩余用户。
        if not self.remaining_uids(bvid, aid):
            return bvid
        return None

    def is_processed(self, bvid: str) -> bool:
        return self.find_processed(bvid) is not None

    def is_processed_video(self, bvid: str, aid: int | None = None) -> bool:
        return self.find_processed(bvid, aid) is not None

    def get(self, bvid: str) -> dict[str, Any] | None:
        for record in self.store.matching_records(bvid):
            if self.uid_set & self._record_uids(record):
                return record
        return None

    def mark(self, bvid: str, record: dict[str, Any]) -> None:
        # 发布中断时，只记录接口已返回 rpid 的分段所包含的 UID。
        if "chunks" in record:
            merged = {
                uid
                for chunk in record["chunks"]
                if chunk.get("rpid")
                for uid in chunk["mentions"]
                if uid in self.uid_set
            }
        else:
            merged = self.uid_set.copy()
        for old in self.store.matching_records(bvid, record.get("aid")):
            merged.update(self._record_uids(old))

        new_record = dict(record)
        new_record["bvid"] = bvid
        new_record["uids"] = sorted(merged)
        new_record.pop("scope", None)
        self.store.mark(bvid, new_record)
