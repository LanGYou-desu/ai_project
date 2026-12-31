"""Record disposable release files, then reclaim them after verified publication."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import urllib.request


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def regular(path):
    """Do not traverse symlinks, junctions, or other Windows reparse points."""
    if not path.exists() or path.is_symlink() or path.resolve() != path.absolute():
        return False
    return not getattr(path.lstat(), "st_file_attributes", 0) & 1024


def save(path, data):
    tmp = path.with_name(path.name + ".tmp")
    with tmp.open("x", encoding="utf8") as out:
        json.dump(data, out, indent=2)
    tmp.replace(path)


def catalog(path):
    rows = json.loads(path.read_bytes())["works"]
    require(rows and len({w["id"] for w in rows}) == len(rows), "Invalid catalog")
    for row in rows:
        require(re.fullmatch(r"[a-zA-Z0-9]+-full-[a-f0-9]{12}\.zip", row["download"])
                and re.fullmatch(r"[a-f0-9]{64}", row["downloadHash"]), "Invalid package")
    return rows


def verify_packages(folder, rows, bundle, checksum):
    for name, expected in [(w["download"], w["downloadHash"]) for w in rows] + [
        (bundle, checksum)
    ]:
        path = folder / name
        require(regular(path) and digest(path) == expected, f"Bad package: {name}")


def scratch(stage):
    # Never derive deletion paths from the saved JSON or scan the workspace for junk.
    for name in ("delta.tar", "delta.tgz", "snapshot.zip"):
        path = stage / name
        if regular(path) and path.is_file():
            yield path
    for name in ("static", "check", "scratch"):
        folder = stage / name
        if not regular(folder) or not folder.is_dir():
            continue
        for directory, dirs, files in os.walk(folder):
            base = Path(directory)
            dirs[:] = [s for s in dirs if not s.startswith(".") and
                       s.lower() not in {"storage", "node_modules", "backup", "saves"} and regular(base / s)]
            for filename in files:
                p = base / filename
                if (not filename.startswith(".") and filename.lower() not in
                        {"auth.json", "users.json", "credentials.json", "secrets.json"} and
                        p.suffix.lower() not in {".pem", ".key", ".pfx"} and regular(p) and p.is_file()):
                    yield p


def fingerprint(path):
    s = path.stat()
    return [s.st_size, s.st_mtime_ns, digest(path)]


def record(stage):
    files = {p.relative_to(stage).as_posix(): fingerprint(p) for p in scratch(stage)}
    save(stage / "cleanup-plan.json", {"catalog": digest(stage / "projects.json"),
                                      "checks": digest(stage / "checks.sha256"), "files": files})
    print("Recorded temporary files:", len(files))


def remove(root, files, apply):
    count = size = 0
    parents = set()
    for p, expected in files.items():
        if not regular(p) or not p.is_file() or not p.is_relative_to(root) or digest(p) != expected:
            continue
        info = p.stat()
        if apply:
            p.unlink()
        count += 1
        if info.st_nlink == 1:
            size += info.st_size
        parent = p.parent
        while parent != root:
            parents.add(parent)
            parent = parent.parent
    if apply:
        for folder in sorted(parents, key=lambda p: -len(p.parts)):
            if regular(folder) and not any(folder.iterdir()):
                folder.rmdir()
    return {"files": count, "bytes": size}


def remote_plan(stage, base, rows, archive_hash):
    previous = json.loads((stage / "previous.json").read_bytes())["works"]
    old_ids = {w["id"] for w in previous}
    new_ids = {w["id"] for w in rows} - old_ids
    files = {}
    # A swapped play directory may contain the only runnable rollback copy.
    for name, live in (("downloads", base / "downloads"), ("public", base / "app/public"),
                       ("thumbs", base / "app/public/assets/folio"), ("play", base / "play")):
        folder = stage / name
        if not regular(folder):
            continue
        for directory, dirs, names in os.walk(folder):
            parent = Path(directory)
            dirs[:] = [s for s in dirs if regular(parent / s)]
            for item in names:
                source = parent / item
                rel = source.relative_to(folder)
                if name == "play" and rel.parts[0] not in new_ids:
                    continue
                target = live / rel
                if regular(source) and source.is_file() and regular(target) and target.is_file():
                    files[source] = digest(target)
    for name in ("delta.tar", "delta.tgz"):
        if name in archive_hash:
            files[stage / name] = archive_hash[name]
    return files


def server(job, apply):
    base = Path("/opt/langyou")
    current = base / "app/data/projects.json"
    require(digest(current) == job["catalog"], "Live catalog differs")
    rows = catalog(current)
    with urllib.request.urlopen("http://127.0.0.1:3000/api/works", timeout=15) as response:
        public = {w["id"]: w for w in json.load(response)["works"]}
    for w in rows:
        require(public[w["id"]]["downloadUrl"].endswith("/" + w["download"]), "Live API differs")
    candidates = [p for p in base.glob("backup-archive*-*")
                  if re.fullmatch(r"backup-archive\d+-[\w-]+", p.name) and regular(p)
                  and regular(p / "projects.json") and digest(p / "projects.json") == job["catalog"]
                  and regular(p / "checks.sha256") and digest(p / "checks.sha256") == job["checks"]]
    require(len(candidates) == 1, "No unique matching server staging directory")
    stage = candidates[0]
    require(stage.stat().st_uid == 0 and not stage.stat().st_mode & 0o022, "Unsafe staging directory")
    verify_packages(base / "downloads", rows, job["bundle"], job["hash"])
    files = remote_plan(stage, base, rows, job["archives"])
    require(digest(current) == job["catalog"], "Another deployment started")
    result = remove(stage, files, apply)
    previous = job.get("previous")
    if previous:
        old = base / "downloads" / previous["bundle"]
        result["old_bundle_verified"] = regular(old) and digest(old) == previous["hash"]
        # A repacked project changes its filename. Keep the original public URL and
        # retire the local duplicate only if the rollback catalog and file agree.
        prior = stage / "previous.json"
        if result["old_bundle_verified"] and regular(prior):
            current_names = {w["download"] for w in rows}
            verified = {}
            for work in catalog(prior):
                name = work["download"]
                path = base / "downloads" / name
                if name not in current_names and regular(path) and digest(path) == work["downloadHash"]:
                    verified[name] = work["downloadHash"]
            result["verified_previous"] = verified
    # Only after confirming the previous physical copy. The storage manager
    # verifies the complete HTTP response before releasing each older ZIP.
    manager = Path("/usr/local/lib/langyou-archive/store.py")
    if apply and regular(manager):
        require(manager.stat().st_uid == 0 and not manager.stat().st_mode & 0o022,
                "Unsafe archive manager permissions")
        run = subprocess.run(["nice", "-n", "12", "python3", "-B", str(manager),
                              "migrate", job["bundle"]], stdout=subprocess.PIPE,
                             check=True, text=True)
        result["archive_bytes"] = json.loads(run.stdout.splitlines()[-1])["archive_bytes"]
    print(json.dumps(result))


def remote(deploy, job, apply):
    config = json.loads((deploy / "cleanup-ssh.json").read_bytes())
    key = Path.home() / ".ssh" / config["identity"]
    require(key.parent == Path.home() / ".ssh" and key.is_file(), "Missing SSH identity")
    require(re.fullmatch(r"[\w.-]+@[\w.-]+", config["target"]), "Bad SSH target")
    cmd = ["ssh", "-o", "BatchMode=yes", "-o", "ConnectTimeout=15", "-i", str(key),
           config["target"], "python3 -B -"]
    source = Path(__file__).read_text("utf8")
    code = f"__name__ = 'cleanup_worker'\n{source}\nserver({job!r}, {apply!r})\n"
    result = subprocess.run(cmd, input=code.encode(), stdout=subprocess.PIPE, timeout=600, check=True)
    return json.loads(result.stdout)


def previous_release(deploy, stage):
    receipt = deploy / "last-cleanup.json"
    if not regular(receipt):
        return None
    item = json.loads(receipt.read_bytes())
    require(re.fullmatch(r"full\d+(?:-[\w-]+)?", item["stage"]) and
            re.fullmatch(r"LanGYou-Archive-\d+-full-[a-f0-9]{12}\.zip", item["bundle"]) and
            re.fullmatch(r"[a-f0-9]{64}", item["hash"]), "Invalid cleanup receipt")
    if item["stage"] != stage.name and regular(deploy / item["stage"] / "downloads"):
        return item
    return None


def finish(stage, bundle, apply):
    deploy = stage.parent
    plan = json.loads((stage / "cleanup-plan.json").read_bytes())
    require(digest(stage / "projects.json") == plan["catalog"] ==
            digest(deploy.parent / "website/data/projects.json"), "Release changed after packaging")
    require(digest(stage / "checks.sha256") == plan["checks"], "Staging manifest changed")
    rows = catalog(stage / "projects.json")
    require(re.fullmatch(r"LanGYou-Archive-\d+-full-[a-f0-9]{12}\.zip", bundle), "Invalid bundle")
    package = stage / "downloads" / bundle
    checksum = package.with_suffix(".sha256").read_text().split()
    require(len(checksum) == 2 and checksum[1] == bundle and
            bundle == f"LanGYou-Archive-{len(rows)}-full-{checksum[0][:12]}.zip", "Wrong bundle")
    verify_packages(stage / "downloads", rows, bundle, checksum[0])
    previous = previous_release(deploy, stage)
    job = {"catalog": plan["catalog"], "checks": plan["checks"], "bundle": bundle,
           "hash": checksum[0], "archives": {k: v[2] for k, v in plan["files"].items()
                                           if k in ("delta.tar", "delta.tgz")}}
    job["previous"] = previous
    result = remote(deploy, job, apply)
    print("Server:", result)
    require(digest(stage / "projects.json") == plan["catalog"], "Concurrent build")
    files = {}
    for p in scratch(stage):
        expected = plan["files"].get(p.relative_to(stage).as_posix())
        if expected and fingerprint(p) == expected:
            files[p] = expected[2]
    print("Local:", remove(stage, files, apply))
    if previous:
        old = deploy / previous["stage"] / "downloads"
        copies = {old / w["download"]: w["downloadHash"] for w in rows}
        if result.get("old_bundle_verified"):
            prior = old.parent / "projects.json"
            if regular(prior):
                verified = result.get("verified_previous", {})
                for work in catalog(prior):
                    name = work["download"]
                    if verified.get(name) == work["downloadHash"]:
                        copies[old / name] = work["downloadHash"]
            archive = old / previous["bundle"]
            copies[archive] = previous["hash"]
            sidecar = archive.with_suffix(".sha256")
            if regular(sidecar) and sidecar.read_text().split() == [previous["hash"], archive.name]:
                copies[sidecar] = digest(sidecar)
        print("Previous duplicates:", remove(old, copies, apply))
    if apply:
        save(deploy / "last-cleanup.json", {"stage": stage.name, "bundle": bundle, "hash": checksum[0]})


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", type=Path)
    parser.add_argument("bundle", nargs="?")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--record", action="store_true")
    mode.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    stage = args.stage.absolute()
    root = Path(__file__).resolve().parents[1]
    require(stage.parent == root / ".deploy" and re.fullmatch(r"full\d+(?:-[\w-]+)?", stage.name)
            and regular(stage) and stage.is_dir(), "Expected a local .deploy/fullN release directory")
    if args.record:
        record(stage)
    else:
        require(args.bundle, "Pass the published collection ZIP filename")
        finish(stage, args.bundle, args.apply)


if __name__ == "__main__":
    main()
