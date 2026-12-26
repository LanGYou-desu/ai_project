from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from shitmover.config import ConfigError, load_config, parse_config

try:
    import gui
except ModuleNotFoundError as exc:
    if exc.name not in {"tkinter", "_tkinter"}:
        raise
    gui = None


class ConfigBoundsTest(unittest.TestCase):
    def test_rate_is_per_minute_and_defaults_to_three(self):
        self.assertEqual(parse_config({}, Path("config.json")).videos_per_minute, 3)
        for key, value in [
            ("videos_per_minute", 0),
            ("videos_per_minute", 4),
            ("videos_per_minute", True),
            ("videos_per_minute", 1.5),
            ("post_delay_seconds", -1),
            ("request_delay_seconds", "nan"),
            ("keywords", "   "),
        ]:
            with self.subTest(key=key, value=value), self.assertRaises(ConfigError):
                parse_config({key: value}, Path("config.json"))


@unittest.skipUnless(gui, "未安装 Tk")
class GuiSettingsTest(unittest.TestCase):
    def test_settings_preview_and_save_preserve_names_and_private_options(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "config.json"
            raw = {"friends": [{"mid": 11, "name": "旧昵称"}], "custom": 7}
            cfg = parse_config(raw, path)
            fields = {k: str(getattr(cfg, k)) for k in gui.NUMBERS}
            fields.update(
                keywords="音乐，音乐, 美食",
                percent="12.5",
                sort="最新",
                friends="11,22",
                uids="33",
                videos_per_minute="2",
                include_replies=True,
                headless=False,
            )
            data, preview = gui.build_settings(raw, fields, path)
            self.assertFalse(path.exists())
            self.assertEqual(preview.min_at_ratio, 0.125)
            self.assertEqual(preview.keywords, ["音乐", "美食"])
            self.assertEqual(preview.comment_sort, "new")
            self.assertEqual(preview.videos_per_minute, 2)
            self.assertEqual(data["friends"], [{"mid": 11, "name": "旧昵称"}, 22])
            self.assertNotIn("uids", data)
            gui.write_json_atomic(path, data)
            self.assertEqual(load_config(path), preview)
            self.assertEqual(gui.read_settings(path)["custom"], 7)


if __name__ == "__main__":
    unittest.main()
