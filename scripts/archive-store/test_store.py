import hashlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from zipfile import ZipFile

import store


class StoreTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        base = Path(tmp.name).resolve()
        self.public = base / "downloads"
        self.public.mkdir()
        self.root = base / "store"
        (self.root / "pending").mkdir(parents=True)
        self.catalog = base / "catalog.json"
        ctx = patch.multiple(store, ROOT=self.root, PUBLIC=self.public, CATALOG=self.catalog)
        ctx.start()
        self.addCleanup(ctx.stop)
        self.package = self.public / ("abc-full-" + hashlib.sha256(b"payload").hexdigest()[:12] + ".zip")
        self.package.write_bytes(b"payload")
        self.catalog.write_text(json.dumps({"works": [
            {"download": self.package.name, "downloadHash": store.digest(self.package)}
        ]}))
        self.old = self.collection(b"old")
        self.live = self.collection(b"live")

    def collection(self, image):
        data = io.BytesIO()
        with ZipFile(data, "w") as z:
            z.writestr("covers/a.webp", image)
            z.writestr("packages/webgames/" + self.package.name, self.package.read_bytes())
            z.writestr("index.html", "offline")
        sha = hashlib.sha256(data.getvalue()).hexdigest()
        p = self.public / ("LanGYou-Archive-1-full-" + sha[:12] + ".zip")
        p.write_bytes(data.getvalue())
        p.with_suffix(".sha256").write_text(sha + "  " + p.name)
        return p

    def test_lossless_and_restore(self):
        sha = store.index(self.live.name)
        self.assertTrue(store.obj(store.digest(self.package)).samefile(self.package))
        with patch.object(store, "check_http") as check:
            store.retire(self.live.name, sha)
            self.assertEqual(check.call_count, 2)
        self.assertFalse(self.old.exists())
        self.assertTrue(self.live.exists())
        store.restore(self.old.name)
        self.assertEqual(store.digest(self.old), store.sidecar(self.old.name))
        self.assertEqual(store.index(self.live.name), sha)

    def test_failed_cutover_restores_physical_zip(self):
        sha = store.index(self.live.name)
        with patch.object(store, "check_http", side_effect=[None, ValueError("network")]):
            with self.assertRaisesRegex(ValueError, "network"):
                store.retire(self.live.name, sha)
        self.assertEqual(store.digest(self.old), store.sidecar(self.old.name))
        self.assertTrue(self.live.exists())

    def test_wrong_package_and_catalog_are_rejected(self):
        self.catalog.write_text('{"works":[]}')
        with self.assertRaisesRegex(ValueError, "active catalog"):
            store.index(self.live.name)
        self.assertTrue(self.old.exists() and self.live.exists())
        bad = self.public / "bad-full-000000000000.zip"
        bad.write_bytes(b"unverified")
        with self.assertRaises(ValueError):
            store.index_package(bad)


if __name__ == "__main__":
    unittest.main()
