from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from shitmover.state import StateError, StateStore, UidStateStore


class StateStoreTest(unittest.TestCase):
    def test_unreadable_history_does_not_become_empty(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "state.json"
            for content in (b"{", b"\xff", b'{"processed":[]}', b"{}"):
                path.write_bytes(content)
                with self.assertRaises(StateError):
                    StateStore(path)
                self.assertEqual(path.read_bytes(), content)

    def test_failed_replace_leaves_disk_and_live_indexes_untouched(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "state.json"
            store = StateStore(path)
            store.mark("A", {"aid": 1})
            with patch("shitmover.state.os.replace", side_effect=PermissionError):
                with self.assertRaises(StateError):
                    store.mark("A", {"aid": 2})
            self.assertEqual(store.records(), StateStore(path).records())
            self.assertEqual(store.find_processed("B", 1), "A")
            self.assertIsNone(store.find_processed("B", 2))
            self.assertEqual(list(path.parent.iterdir()), [path])

    def test_legacy_records_with_shared_aid_and_changed_aid(self):
        with tempfile.TemporaryDirectory() as temp:
            store = StateStore(Path(temp) / "state.json")
            store.mark("1:old", {"aid": "11", "scope": "1"})
            store.mark("new", {"aid": 11, "uids": [2]})
            uid = UidStateStore(store, [1, 2])
            self.assertEqual(uid.remaining_uids("old"), {2})
            self.assertEqual(uid.remaining_uids("other", 11), set())
            store.mark("1:old", {"aid": 12, "scope": "1"})
            self.assertEqual(uid.remaining_uids("other", 11), {1})
            self.assertEqual(store.find_processed("other", 11), "new")

    def test_marks_by_bvid_and_aid(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "state.json"
            store = StateStore(path)
            store.mark(
                "BVold",
                {"aid": 123456, "title": "旧视频", "status": "done"},
            )

            reloaded = StateStore(path)
            self.assertTrue(reloaded.is_processed("BVold"))
            self.assertTrue(reloaded.is_processed_video("BVold", 123456))
            self.assertTrue(reloaded.is_processed_video("BVnew", 123456))
            self.assertEqual(reloaded.find_processed("BVnew", 123456), "BVold")
            self.assertFalse(reloaded.is_processed_video("BVnew", 999999))

    def test_partial_record_is_still_treated_as_processed(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "state.json"
            store = StateStore(path)
            store.mark(
                "BVpartial",
                {"aid": 888, "status": "partial", "first_rpid": "1"},
            )

            reloaded = StateStore(path)
            self.assertTrue(reloaded.is_processed_video("BVpartial", 888))


class UidStateStoreTest(unittest.TestCase):
    def test_records_are_per_uid_and_persisted(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "uid_state.json"
            store = StateStore(path)
            first = UidStateStore(store, [111])

            first.mark("BVuid", {"aid": 123, "status": "done"})

            self.assertTrue(first.is_processed_video("BVuid", 123))
            self.assertFalse(UidStateStore(store, [222]).is_processed_video("BVuid"))
            partial = UidStateStore(store, [111, 222])
            self.assertFalse(partial.is_processed_video("BVuid"))
            self.assertEqual(partial.remaining_uids("BVuid", 123), {222})
            self.assertEqual(first.get("BVuid")["status"], "done")

            UidStateStore(store, [222]).mark(
                "BVuid", {"aid": 123, "status": "done"}
            )
            reloaded = UidStateStore(StateStore(path), [111, 222])
            self.assertTrue(reloaded.is_processed_video("BVnew", 123))
            self.assertFalse(UidStateStore(StateStore(path), [333]).is_processed_video("BVuid"))

    def test_legacy_scope_record_is_still_recognized(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            store = StateStore(Path(temp) / "uid_state.json")
            store.mark(
                "111:BVlegacy",
                {"bvid": "BVlegacy", "scope": "111,222", "aid": 9},
            )

            self.assertTrue(UidStateStore(store, [111]).is_processed_video("BVlegacy"))
            self.assertTrue(UidStateStore(store, [222]).is_processed_video("BVlegacy"))
            self.assertFalse(UidStateStore(store, [333]).is_processed_video("BVlegacy"))

    def test_main_and_uid_state_are_separate(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            main = StateStore(Path(temp) / "state.json")
            main.mark("BVmain", {"aid": 1, "status": "done"})
            uid_state = UidStateStore(
                StateStore(Path(temp) / "uid_state.json"), [111]
            )
            uid_state.mark("BVuid", {"aid": 2, "status": "done"})

            self.assertTrue(main.is_processed_video("BVmain"))
            self.assertFalse(main.is_processed_video("BVuid"))
            self.assertTrue(uid_state.is_processed_video("BVuid", 2))
            self.assertFalse(uid_state.is_processed_video("BVmain"))


if __name__ == "__main__":
    unittest.main()
