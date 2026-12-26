from __future__ import annotations

import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Event
from unittest.mock import Mock, patch

from shitmover.api import BiliApi
from shitmover.limits import RateLimitError, VideoRateLimiter


class VideoRateTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "video_rate.sqlite3"
        self.limit = VideoRateLimiter(self.path)
        self.now = 119.0
        clock = patch("shitmover.limits.time.time", side_effect=lambda: self.now)
        clock.start()
        self.addCleanup(clock.stop)

    def advance(self, seconds):
        self.now += seconds

    def test_rolling_window_survives_restart_and_minute_boundary(self):
        for aid in (1, 2, 3):
            self.limit.wait_for_slot(aid)
            self.advance(5)
        with patch("shitmover.limits.time.sleep", side_effect=self.advance) as sleep:
            VideoRateLimiter(self.path).wait_for_slot(4)
        sleep.assert_called_once_with(45)
        self.assertEqual(self.now, 179)
        self.assertEqual(self.limit._try_reserve(5), 5)

    def test_reply_refreshes_only_its_video_and_lower_setting_is_respected(self):
        for aid in (1, 2, 3, 1):
            self.assertEqual(self.limit._try_reserve(aid), 0)
            self.advance(10)
        self.assertEqual(self.limit._try_reserve(4), 30)
        self.assertEqual(VideoRateLimiter(self.path, 1)._try_reserve(4), 50)

    def test_concurrent_requests_cannot_all_take_last_slot(self):
        def reserve(aid):
            return VideoRateLimiter(self.path)._try_reserve(aid)

        with ThreadPoolExecutor(max_workers=6) as pool:
            delays = list(pool.map(reserve, range(1, 7)))
        self.assertEqual(sorted(delays), [0, 0, 0, 60, 60, 60])

    def test_stop_interrupts_wait_without_claiming_a_slot(self):
        stop = Event()
        limit = VideoRateLimiter(self.path, 1)
        limit.wait_for_slot(1)
        with patch.object(stop, "wait", side_effect=lambda _: stop.set()):
            with self.assertRaises(KeyboardInterrupt):
                limit.wait_for_slot(2, stop)
        self.assertEqual(limit._try_reserve(2), 60)

    def test_corrupt_database_does_not_let_a_request_through(self):
        self.path.write_bytes(b"not a database")
        with self.assertRaises(RateLimitError):
            self.limit.wait_for_slot(1)

    def test_real_post_path_waits_before_dispatch_and_read_does_not_consume(self):
        page = Mock()
        page.evaluate.return_value = {"status": 200, "data": {"code": 0, "data": {"rpid": 1}}}
        api = BiliApi(page, limiter=self.limit)
        api.nav()
        self.assertFalse(self.path.exists())
        with (
            patch.object(api, "get_csrf", return_value="test"),
            patch.object(api, "_ensure_wbi", return_value=("a", "b")),
            patch("shitmover.api.sign", side_effect=lambda params, *_: params),
            patch("shitmover.limits.time.sleep", side_effect=self.advance) as sleep,
        ):
            for aid in (1, 2, 3, 2, 4):
                api.post_comment(aid, "@test", at_map={"test": 123})
        sleep.assert_called_once_with(60)
        self.assertEqual(page.evaluate.call_count, 6)


if __name__ == "__main__":
    unittest.main()
