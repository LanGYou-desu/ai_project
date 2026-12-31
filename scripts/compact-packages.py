"""Compact verified full ZIPs without changing run files or requiring a custom extractor."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED


def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def plan(work, hashes):
    # Compare complete paths and SHA-256, never file sizes or ZIP CRC alone.
    run = {k[4:]: h for k, h in hashes.items() if k.startswith("run/")}
    folder = {"webgames": "gamesWeb", "apps": "webApps"}.get(work["category"])
    prefix = f"source/{folder}/{work['id']}/"

    source = {k[len(prefix):]: h for k, h in hashes.items() if k.startswith(prefix)}
    if (folder and "index.html" in run and "README.md" in run
            and run.keys() == source.keys() and "README.source.md" not in run
            and not any(k.startswith("source/") and not k.startswith(prefix) for k in hashes)
            and all(run[k] == source[k] for k in run if k != "README.md")):
        mapping = {prefix + k: "run/" + k for k in run}
        if run["README.md"] != source["README.md"]:
            mapping[prefix + "README.md"] = "run/README.source.md"
        return mapping, ("双击 run/index.html 离线使用。run/ 同时包含完整源码、素材和测试。\r\n"
                         "开发前可复制一份 run/。如有 README.source.md，它是原始源码说明。")
    # This historical installer is an optional build output, never an input to the app.
    if work["id"] == "aiCompiler":
        key = "release/AI编译器 Setup 1.0.0.exe"
        old = "source/devTools/aiCompiler/" + key
        if old in hashes and hashes[old] == run.get(key):
            return {old: "run/" + key}, ("请按 source/devTools/aiCompiler/README.md 从源码启动。\r\n"
                                         "旧版安装程序仅供存档，保留在 run/release/ 中。")
    return {}, ""


def compact(folder, work):
    name = work["id"]
    if not re.fullmatch(re.escape(name) + r"-full-[0-9a-f]{12}\.zip", work["download"]) or not name.isalnum():
        raise ValueError(name)
    src = folder / work["download"]
    if sha(src) != work["downloadHash"]:
        raise ValueError(f"Package checksum mismatch: {name}")
    tmp = folder / (name + ".compact.partial")
    root = name + "/"
    with ZipFile(src) as original:
        files = {x.filename.removeprefix(root): x for x in original.infolist()}
        if "SOURCE-MAP.json" in files:
            return
        manifest = "SHA256SUMS.txt"
        hashes = {line[66:]: line[:64] for line in original.read(files[manifest]).decode().splitlines()}
        mapping, note = plan(work, hashes)
        if not mapping:
            return
        if len(files) != len(original.infolist()) or set(files) != set(hashes) | {manifest}:
            raise ValueError(f"Unexpected members: {name}")
        output = {}
        with ZipFile(tmp, "w") as archive:
            def put(key, data, mode=0o100644 << 16):
                if key in output:
                    raise ValueError(key)
                info = ZipInfo(root + key)
                info.create_system = 3
                info.external_attr = mode
                archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
                output[key] = hashlib.sha256(data).hexdigest()

            for key, info in files.items():
                if key == manifest:
                    continue
                data = original.read(info)
                if hashlib.sha256(data).hexdigest() != hashes[key]:
                    raise ValueError(key)
                if key in mapping and mapping[key] in files:
                    continue
                if key != "START-HERE.txt":
                    put(mapping.get(key, key), data, info.external_attr)
            title = work.get("subtitle") or work["title"]
            put("START-HERE.txt", (title + " · LanGYou Archive\r\n\r\n请完整解压。\r\n" + note +
                "\r\nSOURCE-MAP.json 记录原始源码路径与包内路径的对应关系。\r\n").encode("utf-8-sig"))
            put("SOURCE-MAP.json", json.dumps(mapping, ensure_ascii=False, indent=2, sort_keys=True).encode())
            put(manifest, "".join(f"{v}  {k}\n" for k, v in sorted(output.items())).encode())
    with ZipFile(tmp) as check:
        for key, expected in output.items():
            if hashlib.sha256(check.read(root + key)).hexdigest() != expected:
                raise ValueError(key)
        for key, expected in hashes.items():
            if key != "START-HERE.txt" and output.get(mapping.get(key, key)) != expected:
                raise ValueError(f"Lost content: {key}")
    size = tmp.stat().st_size
    if size >= src.stat().st_size:
        tmp.unlink()
        return
    checksum = sha(tmp)
    dest = folder / f"{name}-full-{checksum[:12]}.zip"
    tmp.replace(dest)
    work.update(download=dest.name, downloadHash=checksum,
                downloadSize=f"{size/1048576:.1f} MB" if size >= 1048576 else f"{round(size/1024)} KB")
    print(name, src.stat().st_size, size, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    stage = parser.parse_args().out
    path = stage / "projects.json"
    catalog = json.loads(path.read_bytes())
    for work in catalog["works"]:
        compact(stage / "downloads", work)
    temp = stage / "projects.compact.tmp"
    temp.write_bytes((json.dumps(catalog, ensure_ascii=False, indent=2) + "\n").encode())
    temp.replace(path)
