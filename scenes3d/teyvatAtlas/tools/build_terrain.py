"""Rebuild the height fields from a local 7.3.0 genshin-map-data/data snapshot.

Requires numpy, scipy and Pillow. Reads map tiles for numerical terrain classification.
The generated JS contains only grid codes, place names and coordinates.
"""

import argparse
import base64
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, distance_transform_edt, label
from scipy.spatial import cKDTree

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("data", type=Path)
parser.add_argument(
    "--output",
    type=Path,
    default=Path(__file__).resolve().parents[1] / "data" / "world.js",
)
args = parser.parse_args()
maps = json.loads((args.data / "maps.json").read_bytes())
slugs = [
    "teyvat",
    "enkanomiya",
    "chasm-underground",
    "sea-of-bygone-eras",
    "ancient-sacred-mountain",
    "temple-of-space",
    "frostmoon",
]
if [m["slug"] for m in maps] != slugs:
    raise ValueError(
        "Unexpected map list. Check layer IDs and projections before rebuilding."
    )


def read(m, file):
    return json.loads((args.data / m / (file + ".json")).read_bytes())


def grid(m):
    d = read(m, "meta")
    n = -d["minZoom"]
    w, h = [int(i / 2**n) for i in d["totalSize"]]
    data = np.zeros((h, w, 4), np.uint8)
    if d["gameVersion"] != "7.3.0":
        raise ValueError("Check source version before using 7.3 terrain rules")
    for col, row in np.ndindex(w // 256, h // 256):
        if m == "teyvat" and (col in (0, 8) or row in (0, 7)):
            continue
        tile = args.data / m / "tiles" / f"{col}_{row}_N{n}.webp"
        x, y, _ = tile.stem.split("_")
        x = int(x) * 256
        y = int(y) * 256
        data[y : y + 256, x : x + 256] = np.asarray(Image.open(tile).convert("RGBA"))
    return data


def places(arr):
    for item in arr:
        left, top, right, bottom = item["bounds"]
        yield item["name"], (left + right) / 2, (top + bottom) / 2
        yield from places(item.get("children", []))


out = []
for mi, item in enumerate(maps):
    m = item["slug"]
    d = read(m, "meta")
    ox, oy = d["origin"]
    k = 2 ** (-d["minZoom"])
    a = grid(m)
    roots = read(m, "locations")
    step = [2, 1, 1, 1, 1, 3, 5][mi]
    r, g, b = np.moveaxis(a[:, :, :3].astype("float32"), 2, 0)
    visible = (g > 45) | (r > 52)
    if mi == 0:
        sea = ((r < g * 0.68) & (b > g * 0.957)) | ((r < g * 0.44) & (b > g * 0.87))
        sea[:740] &= ((r < g * 0.62) | (b > g * 1.29))[:740]
        # Ignore the map border over water, but retain the narrow desert passage into Natlan.
        margin = distance_transform_edt(visible)
        edge = (margin < 12) & ~((margin >= 3) & (r > 83) & (b < g * 0.91))
        valid = visible & ~sea & ~edge
        valid &= ~((r < 68) & (g < 76) & (b < 84) & (r > 35) & (r < g) & (g < b))
        valid[:740] &= ~((r < g * 0.56) & (b > g * 1.17))[:740]
    elif mi == 1:
        valid = (g > 74) & (r > 43)
    elif mi == 2:
        valid = g > 58
    elif mi == 3:
        valid = (g > 80) & (r > 42)
    elif mi == 4:
        valid = (g > 63) & (r > g * 0.78) & (r > 88)
    elif mi == 5:
        valid = (g > 75) & ((b < g + 7) | (r < g * 0.8) | (r > g * 1.02))
    else:
        valid = (
            (g > 73)
            & (r > g * 0.66)
            & (distance_transform_edt(visible) > 24)
            & (b < g * 1.37)
        )
    y, x = np.where(visible)
    left, top = x.min() - 10, y.min() - 10
    right, bottom = x.max() + 10, y.max() + 10
    ys, xs = np.mgrid[top:bottom:step, left:right:step]
    h, w = ys.shape
    points = []
    for area in roots:
        for i, (name, x, y) in enumerate(places([area])):
            u = ((x + ox) / k - left) / step
            v = ((y + oy) / k - top) / step
            points.append(
                [
                    name,
                    round(u - w // 2, 1),
                    round(v - h // 2, 1),
                    area.get("areaId", 0),
                    area["name"] if i else "",
                ]
            )
    terrain = blur(valid.astype("float32"), max(0.62, step * 0.46))[ys, xs] > 0.46
    labels, num = label(terrain)
    terrain &= np.bincount(labels.ravel())[labels] >= (4 if not mi else 9)
    dist = distance_transform_edt(terrain)
    rng = np.random.default_rng(304 + mi)

    def noise(s):
        n = blur(rng.normal(size=dist.shape), s)
        return n / n.std()

    alt = 1.1 + np.minimum(dist, 15) * 0.45 + noise(4) * 1.32 + noise(1) * 0.31
    if not mi:
        near = cKDTree([[p[1], p[2]] for p in points]).query(
            np.stack([(xs - left) / step - w // 2, (ys - top) / step - h // 2], axis=-1)
        )[1]
        areas = np.array([p[3] for p in points])[near]
        alt += np.where((areas == 4) & (xs < 1220), -1, 0)
        alt += np.where(areas == 16, 1, 0)
        alt += np.where((areas == 8) & (ys < 1054), 4, 0)
        for px, py, height, radius in [
            (1512, 1098, 22, 36),
            (1070, 653, 25, 44),
            (1318, 550, 26, 48),
            (1370, 1117, 18, 46),
            (1740, 1329, 14, 26),
            (837, 1351, 18, 45),
            (1133, 1224, 18, 53),
            (1178, 535, 13, 45),
            (1491, 936, 13, 28),
            (934, 624, 11, 42),
            (1218, 564, 10, 26),
            (1440, 1210, 13, 27),
            (1298, 1079, 14, 28),
            (845, 778, 15, 32),
            (1402, 1168, 12, 23),
            (1149, 926, 7, 26),
            (917, 1251, 11, 22),
            (1326, 1258, 11, 25),
        ]:
            alt += height * np.maximum(0, 1 - np.hypot(xs - px, ys - py) / radius)
        # Keep the lake around Mondstadt island and open harbour water around Liyue.
        lake = np.hypot((xs - 1517) / 1.16, ys - 1026)
        terrain[(lake > 17) & (lake < 25)] = False
        terrain[(xs > 1452) & (ys > 1200) & (np.hypot(xs - 1464, ys - 1214) < 15)] = (
            False
        )
        # Small outcrops and island saddles lost on downsampling.
        for px, py, radius in [
            (1732, 1334, 7),
            (1602, 1404, 6),
            (1664, 1405, 5),
            (1514, 1186, 3),
            (1452, 1080, 3),
            (1340, 1035, 4),
        ]:
            mask = np.hypot(xs - px, ys - py) < radius
            terrain[mask] = True
            alt[mask] = np.maximum(alt[mask], 2)
        for x, y, R in [
            (1355, 1212, 41),
            (1133, 1224, 31),
            (834, 1352, 29),
            (924, 823, 19),
        ]:
            rr = np.hypot(xs - x, ys - y) / R
            alt += (rr < 1) * (
                np.sin(rr * 3.14159) * 7 - 11 * np.maximum(1 - rr * 1.65, 0)
            )
    else:
        areas = np.full(dist.shape, mi + 16)
        alt = alt * 1.4 + np.minimum(9, dist / 4)
        if mi == 6:
            alt += noise(8) * 2
        if mi == 5:
            alt = 4.5 + np.minimum(10, dist * 0.46) + noise(7) * 1.23
        if mi == 2:
            alt = 5 + dist * 0.19 + 3 * noise(5) + np.abs(r[ys, xs] - 110) * 0.14
        if mi == 4:
            alt *= 1.27
    # Reserve terraces for miniatures.
    for name, x, y, area, parent in points:
        if (
            mi == 0
            and name
            in "马斯克礁 刺梨岩 杜南纳前进站 叮铃哐啷蛋卷工坊 遗珑埠 翘英庄 望舒客栈 甘金岛 平海砦 浅濑神社 越石村 鹰翔海滩 低语森林 千来神祠 影向山 踏鞴砂 古茶树坡 奔狼领 赤璋城垣 地中之盐 欧庇克莱歌剧院 贝洛沃迪港 芒索斯山东麓 「流泉之众」".split()
        ):
            mask = (
                np.hypot(
                    (xs - left) / step - w // 2 - x, (ys - top) / step - h // 2 - y
                )
                < 2.4
            )
            terrain[mask] = True
            alt[mask] = np.maximum(2, alt[mask])
        if mi == 0 and name in "层岩巨渊 杜南纳深坑 达马山 安饶之野".split():
            radial = np.hypot(
                (xs - left) / step - w // 2 - x, (ys - top) / step - h // 2 - y
            )
            if name == "层岩巨渊":
                alt[radial < 6] = 1
            elif name == "安饶之野":
                alt[radial < 4] = 10
            elif name == "杜南纳深坑":
                terrain[radial < 5] = False
            else:
                alt[radial < 4] = 8
        if (
            name
            in "蒙德城 璃月港 稻妻城 枫丹廷 须弥城 圣火竞技场 那夏镇 至冬宫 新基捷城 赤王陵 大日御舆 卡皮托林山 柱殿中央区 无名遗迹 聚火祭验所 伊比尼伯龙之眼".split()
        ):
            rad = [9, 8, 5, 6, 8, 11, 8][mi]
            mask = (
                np.hypot(
                    (xs - left) / step - w // 2 - x, (ys - top) / step - h // 2 - y
                )
                < rad
            )
            base = round(np.median(alt[mask]))
            terrain[mask] = True
            alt[mask] = max(3, base)
            if name == "蒙德城":
                alt[mask] = 4
    elevation = np.clip(np.rint(alt), 1, 44).astype(int)
    cover = np.where(terrain, elevation * 32 + areas, 0)
    assert cover.max() < 65535
    # row-major run length encoding of elevation/biome pairs
    arr = cover.ravel()
    starts = np.where(np.r_[True, arr[1:] != arr[:-1]])[0]
    runs = []
    for beg, n in zip(starts, np.diff(np.r_[starts, len(arr)])):
        while n > 0:
            runs.extend([min(255, n), arr[beg] % 256, arr[beg] // 256])
            n -= 255
    out.append(
        dict(
            name=item["name"],
            w=w,
            h=h,
            points=points,
            grid=base64.b64encode(bytes(runs)).decode(),
        )
    )
    print(
        m,
        w,
        h,
        len(points),
        terrain.sum(),
        len(runs),
        [(p[0], p[1:3]) for p in points if abs(p[1]) > w / 2 or abs(p[2]) > h / 2],
    )
args.output.write_text(
    "const WorldData="
    + json.dumps(out, ensure_ascii=False, separators=(",", ":"))
    + ';\nif(typeof module!=="undefined")module.exports=WorldData;\n',
    encoding="utf-8",
)
