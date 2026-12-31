import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import release_cleanup as cleanup


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(data, encoding="utf8")
    return path


class ReleaseCleanupTest(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.stage = self.root / ".deploy/full1"
        self.tmp = write(self.stage / "static/play/game/index.html", "test")
        self.archive = write(self.stage / "delta.tar", "transport")
        self.private = write(self.stage / "check/.env", "keep")
        self.download = write(self.stage / "downloads/game-full-0123456789ab.zip", "game")
        self.rows = [dict(id="game", download=self.download.name, downloadHash=cleanup.digest(self.download))]
        for path in ("website/data/projects.json", ".deploy/full1/projects.json"):
            write(self.root / path, json.dumps(dict(works=self.rows)))
        write(self.stage / "checks.sha256", "manifest")
        checksum = hashlib.sha256(b"bundle").hexdigest()
        self.name = f"LanGYou-Archive-1-full-{checksum[:12]}.zip"
        self.bundle = write(self.stage / "downloads" / self.name, "bundle")
        write(self.bundle.with_suffix(".sha256"), checksum + "  " + self.name)
        cleanup.record(self.stage)

    @patch("release_cleanup.remote", return_value={})
    def test_preview_change_and_retry(self, remote):
        late = write(self.stage / "static/new.txt", "new")
        write(self.tmp, "changed after recording")
        cleanup.finish(self.stage, self.name, False)
        self.assertTrue(self.archive.exists())
        for _ in range(2):
            cleanup.finish(self.stage, self.name, True)
            self.assertFalse(self.archive.exists())
            for path in (late, self.tmp, self.download, self.bundle, self.private):
                self.assertTrue(path.exists())

    @patch("release_cleanup.remote", side_effect=RuntimeError("failed deployment"))
    def test_failed_upload_or_corrupt_download(self, remote):
        with self.assertRaisesRegex(RuntimeError, "failed deployment"):
            cleanup.finish(self.stage, self.name, True)
        write(self.download, "corrupt")
        with self.assertRaisesRegex(RuntimeError, "Bad package"):
            cleanup.finish(self.stage, self.name, True)
        remote.assert_called_once()
        self.assertTrue(self.archive.exists() and self.tmp.exists())

    def test_remote_rollback_and_live_paths(self):
        base = self.root / "server"
        stage = base / "backup-archive1-test"
        write(stage / "previous.json", '{"works":[{"id":"old"}]}')
        for name in ("play/old/index.html", "play/game/index.html", "downloads/one.zip"):
            write(base / name, "live")
            write(stage / name, "live")
        write(stage / "downloads/other.zip", "unique")
        write(stage / "delta.tar", "changed")
        files = cleanup.remote_plan(stage, base, self.rows, {"delta.tar": "bad"})
        self.assertEqual(cleanup.remove(stage, files, True)["files"], 2)
        self.assertTrue((stage / "play/old/index.html").exists())
        self.assertTrue((stage / "downloads/other.zip").exists())
        self.assertTrue((stage / "delta.tar").exists())
        self.assertTrue((base / "play/game/index.html").exists())
        self.assertTrue((base / "downloads/one.zip").exists())

    @patch("release_cleanup.remote", return_value={"old_bundle_verified": False})
    def test_previous_release_keeps_unverified_files(self, remote):
        old = self.stage.parent / "full1-before/downloads"
        duplicate = write(old / self.download.name, "game")
        unique = write(old / "older.zip", "older")
        bundle = write(old / self.name, "bundle")
        cleanup.save(self.stage.parent / "last-cleanup.json", dict(
            stage=old.parent.name, bundle=self.name, hash=cleanup.digest(bundle)))
        cleanup.finish(self.stage, self.name, True)
        self.assertFalse(duplicate.exists())
        self.assertTrue(unique.exists() and bundle.exists() and self.download.exists())

    @patch("release_cleanup.remote")
    def test_repacked_version_requires_matching_server_copy(self, remote):
        old = self.stage.parent / "full1-before/downloads"
        prior = write(old / "game-full-123456789abc.zip", "original")
        modified = write(old / "other-full-123456789abc.zip", "original")
        rows = [dict(id=p.stem, download=p.name, downloadHash=cleanup.digest(p))
                for p in (prior, modified)]
        cleanup.save(old.parent / "projects.json", {"works": rows})
        bundle = write(old / self.name, "bundle")
        cleanup.save(self.stage.parent / "last-cleanup.json", dict(
            stage=old.parent.name, bundle=self.name, hash=cleanup.digest(bundle)))
        remote.return_value = {"old_bundle_verified": True, "verified_previous":
                               {row["download"]: row["downloadHash"] for row in rows}}
        write(modified, "local edits")
        cleanup.finish(self.stage, self.name, True)
        self.assertFalse(prior.exists())
        self.assertTrue(modified.exists() and self.download.exists())

    def test_link_to_source_is_skipped(self):
        source = write(self.root / "src/index.html", "original")
        try:
            (self.stage / "check/link").symlink_to(source.parent, target_is_directory=True)
        except OSError:
            self.skipTest("Symlink creation unavailable")
        self.assertFalse(any("link" in p.parts for p in cleanup.scratch(self.stage)))


if __name__ == "__main__":
    unittest.main()
