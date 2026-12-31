"""Index published ZIPs and retire only byte-verified historical copies. Linux, Python 3.11+."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import tempfile
import zipfile

ROOT = Path("/var/lib/langyou-archive")
PUBLIC = Path("/opt/langyou/downloads")
CATALOG = Path("/opt/langyou/app/data/projects.json")
BUNDLE = re.compile(r"LanGYou-Archive-(\d+)-full-([a-f0-9]{12})\.zip")
PACKAGE = re.compile(r"[a-zA-Z0-9]+-full-([a-f0-9]{12})\.zip")
CHUNK = 1024 * 1024


def require(ok, msg):
    if not ok:
        raise ValueError(str(msg))


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def regular(p):
    return p.is_file() and p.resolve() == p


def obj(key):
    require(re.fullmatch("[0-9a-f]{64}", key), key)
    return ROOT / "objects" / key[:2] / key


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists():
        require(regular(path) and path.read_bytes() == data, path)
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as out:
        out.write(data)
        out.flush()
        os.fsync(out.fileno())
    os.chmod(out.name, 0o444)
    os.replace(out.name, path)


def index_package(path):
    match = PACKAGE.fullmatch(path.name)
    require(match and regular(path), path)
    key = digest(path)
    require(key.startswith(match[1]), path)
    dest = obj(key)
    dest.parent.mkdir(parents=True, exist_ok=True)
    # Create a root-owned immutable copy once. Atomically replace the public file
    # with a hard link to it, preserving the original mtime for Nginx validators.
    if not dest.exists():
        info = path.stat()
        with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as out:
            with path.open("rb") as src:
                shutil.copyfileobj(src, out, CHUNK)
            out.flush()
            os.fsync(out.fileno())
        tmp = Path(out.name)
        require(digest(tmp) == key, path)
        tmp.chmod(0o444)
        os.utime(tmp, ns=(info.st_atime_ns, info.st_mtime_ns))
        tmp.replace(dest)
    require(regular(dest), dest)
    if not dest.samefile(path):
        require(digest(dest) == key and digest(path) == key, path)
        with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
            link = Path(tmp) / "link"
            os.link(dest, link)
            link.replace(path)
    return key


def sidecar(name):
    match = BUNDLE.fullmatch(name)
    require(match, name)
    path = (PUBLIC / name).with_suffix(".sha256")
    require(regular(path), path)
    fields = path.read_text().split()
    require(len(fields) == 2 and fields[1] == name and re.fullmatch("[0-9a-f]{64}", fields[0])
            and fields[0].startswith(match[2]), path)
    return fields[0]


def manifest(name):
    require(BUNDLE.fullmatch(name), name)
    return ROOT / "manifests" / (name + ".json")


def stream(doc, out=None):
    check = hashlib.sha256()
    size = 0
    for part in doc["parts"]:
        path = obj(part["sha"])
        require(regular(path) and path.stat().st_size == part["size"], path)
        size += part["size"]
        with path.open("rb") as f:
            while data := f.read(CHUNK):
                check.update(data)
                if out:
                    out.write(data)
    require(size == doc["size"] and check.hexdigest() == doc["sha"], "Reconstruction failed")


def index_bundle(path, packages):
    name = path.name
    expected = sidecar(name)
    require(regular(path) and digest(path) == expected, path)
    parts, seen = [], set()
    # The outer ZIP stores the per-work ZIPs verbatim. Keep all other bytes
    # exactly, including local headers, artwork, offsets and central directory.
    with path.open("rb") as raw, zipfile.ZipFile(path) as archive:
        def frame(end):
            length = end - raw.tell()
            require(0 < length <= 64 * CHUNK, "Unexpected ZIP layout")
            data = raw.read(length)
            key = hashlib.sha256(data).hexdigest()
            save(obj(key), data)
            parts.append(dict(sha=key, size=length))

        for member in sorted(archive.infolist(), key=lambda i: i.header_offset):
            if not member.filename.endswith(".zip"):
                continue
            leaf = Path(member.filename).name
            require(member.compress_type == zipfile.ZIP_STORED and not member.flag_bits & 1
                    and leaf in packages and leaf not in seen, leaf)
            seen.add(leaf)
            key = packages[leaf]
            require(member.file_size == obj(key).stat().st_size, leaf)
            pos = raw.tell()
            raw.seek(member.header_offset)
            header = raw.read(30)
            raw.seek(pos)
            require(header.startswith(b"PK\x03\x04"), leaf)
            start = member.header_offset + 30 + sum(struct.unpack_from("<HH", header, 26))
            frame(start)
            parts.append(dict(sha=key, size=member.file_size, package=leaf))
            raw.seek(member.file_size, 1)
        frame(path.stat().st_size)
    require(len(seen) == int(BUNDLE.fullmatch(name)[1]), name)
    doc = dict(version=1, size=path.stat().st_size, sha=expected, mtime=int(path.stat().st_mtime), parts=parts)
    stream(doc)
    save(manifest(name), json.dumps(doc, sort_keys=True, indent=2).encode())
    return doc


def read(name):
    doc = json.loads(manifest(name).read_bytes())
    require(doc["version"] == 1 and doc["sha"] == sidecar(name), name)
    return doc


def index(current):
    require(BUNDLE.fullmatch(current) and regular(PUBLIC / current), current)
    packages = {p.name: index_package(p) for p in PUBLIC.glob("*-full-*.zip") if PACKAGE.fullmatch(p.name)}
    for path in sorted(PUBLIC.glob("LanGYou-Archive-*-full-*.zip")):
        if BUNDLE.fullmatch(path.name):
            index_bundle(path, packages)
            print("Indexed", path.name, flush=True)
    live = {w["download"]: w["downloadHash"] for w in json.loads(CATALOG.read_bytes())["works"]}
    require(live == {p["package"]: p["sha"] for p in read(current)["parts"] if "package" in p},
            "Collection does not match active catalog")
    return digest(CATALOG)


def check_http(name, doc, direct):
    args = ["curl", "--silent", "--show-error", "--fail", "--max-time", "240",
            "--noproxy", "*", "-H", "Host: langyousaikyo.top"]
    if direct:
        args += ["--unix-socket", "/run/langyou-archive.sock"]
    url = "http://127.0.0.1/downloads/" + name
    headers = subprocess.check_output(args + ["-I", url]).lower()
    require(f'content-length: {doc["size"]}'.encode() in headers and
            f'etag: "{doc["mtime"]:x}-{doc["size"]:x}"'.encode() in headers, name)
    start = doc["parts"][0]["size"] - 8
    boundary = subprocess.check_output(args + ["--range", f"{start}-{start+15}", "--max-filesize", "16", url])
    expected = obj(doc["parts"][0]["sha"]).read_bytes()[-8:]
    with obj(doc["parts"][1]["sha"]).open("rb") as f:
        expected += f.read(8)
    require(boundary == expected, "Range mismatch")
    with subprocess.Popen(args + [url], stdout=subprocess.PIPE) as proc:
        actual = hashlib.file_digest(proc.stdout, "sha256").hexdigest()
        require(proc.wait() == 0 and actual == doc["sha"], "HTTP checksum failed: " + name)


def retire(current, catalog_sha):
    freed = 0
    for path in sorted(PUBLIC.glob("LanGYou-Archive-*-full-*.zip")):
        if path.name == current or not BUNDLE.fullmatch(path.name):
            continue
        doc = read(path.name)
        check_http(path.name, doc, True)
        require(regular(path) and digest(path) == doc["sha"] and digest(CATALOG) == catalog_sha, path)
        backup = ROOT / "pending" / path.name
        require(not backup.exists(), backup)
        path.rename(backup)
        try:
            check_http(path.name, doc, False)
            require(digest(CATALOG) == catalog_sha, "Catalog changed")
        except BaseException:
            backup.rename(path)
            raise
        if backup.stat().st_nlink == 1:
            info = backup.stat()
            freed += info.st_blocks * 512 if hasattr(info, "st_blocks") else info.st_size
        backup.unlink()
        print("Verified through Nginx", path.name, flush=True)
    print(json.dumps({"archive_bytes": freed}))


def restore(name):
    doc = read(name)
    path = PUBLIC / name
    if path.exists():
        require(regular(path) and digest(path) == doc["sha"], path)
        return
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        output = Path(temp) / name
        with output.open("wb") as f:
            stream(doc, f)
            f.flush()
            os.fsync(f.fileno())
        output.chmod(0o644)
        os.utime(output, (doc["mtime"], doc["mtime"]))
        os.link(output, path)


def main():
    import fcntl
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("index", "migrate", "audit", "restore"))
    parser.add_argument("name", nargs="?")
    args = parser.parse_args()
    os.umask(0o022)
    ROOT.mkdir(exist_ok=True)
    require(ROOT.resolve() == ROOT and PUBLIC.resolve() == PUBLIC
            and ROOT.stat().st_dev == PUBLIC.stat().st_dev, "Store requires a shared local filesystem")
    pending = ROOT / "pending"
    pending.mkdir(mode=0o700, exist_ok=True)
    with (ROOT / "lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        # A killed migration may have left a verified original in pending.
        for p in pending.glob("*.zip"):
            require(regular(p) and digest(p) == sidecar(p.name) and not (PUBLIC / p.name).exists(), p)
            p.rename(PUBLIC / p.name)
        if args.action == "audit":
            for m in sorted((ROOT / "manifests").glob("*.zip.json")):
                doc = read(m.stem)
                stream(doc)
                print("OK", m.stem, doc["size"])
        elif args.action == "restore":
            require(args.name, "Pass a collection filename")
            restore(args.name)
        else:
            require(args.name, "Pass the current collection filename")
            catalog_sha = index(args.name)
            if args.action == "migrate":
                retire(args.name, catalog_sha)


if __name__ == "__main__":
    main()
