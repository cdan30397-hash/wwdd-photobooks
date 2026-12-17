#!/usr/bin/env python3
"""扫描照片文件夹：写 photos.json + 生成联系表。

用法:
    python scan_photos.py "C:/Users/me/Desktop/qinghai" --out .work
    python scan_photos.py <folder> --out <dir> --cols 6 --rows 4

输出:
    <out>/photos.json   [{i, rel, dt, w, h, size}] 按拍摄时间排序
    <out>/sheet-XX.jpg  联系表，每格下方标注  "序号|HH:MM|目录"
"""
import argparse
import json
import os
import sys
from datetime import datetime

from PIL import Image, ImageDraw, ImageFont, ImageOps

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff", ".heic"}


def exif_time(im, path):
    try:
        ex = im.getexif()
        for tag in (36867, 36868, 306):  # DateTimeOriginal / Digitized / DateTime
            v = ex.get(tag)
            if v:
                return datetime.strptime(str(v)[:19], "%Y:%m:%d %H:%M:%S")
        sub = ex.get_ifd(0x8769).get(36867) if hasattr(ex, "get_ifd") else None
        if sub:
            return datetime.strptime(str(sub)[:19], "%Y:%m:%d %H:%M:%S")
    except Exception:
        pass
    return datetime.fromtimestamp(os.path.getmtime(path))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("folder")
    ap.add_argument("--out", default=".work")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--rows", type=int, default=4)
    ap.add_argument("--thumb", type=int, default=300)
    ap.add_argument("--label-h", type=int, default=18)
    args = ap.parse_args()

    root = os.path.abspath(args.folder)
    if not os.path.isdir(root):
        sys.exit("no such folder: " + root)

    items = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if not d.startswith(".")]
        for fn in sorted(filenames):
            if os.path.splitext(fn)[1].lower() not in EXTS:
                continue
            path = os.path.join(dirpath, fn)
            rel = os.path.relpath(path, root).replace(os.sep, "/")
            try:
                with Image.open(path) as im:
                    w, h = im.size
                    dt = exif_time(im, path)
                size = os.path.getsize(path)
            except Exception as e:
                print("  skip", rel, e, file=sys.stderr)
                continue
            items.append({"rel": rel, "dt": dt, "w": w, "h": h, "size": size})

    items.sort(key=lambda x: (x["dt"], x["rel"]))
    for i, it in enumerate(items):
        it["i"] = i

    os.makedirs(args.out, exist_ok=True)
    with open(os.path.join(args.out, "photos.json"), "w", encoding="utf-8") as f:
        json.dump({"root": root, "photos": [
            {"i": it["i"], "rel": it["rel"], "dt": it["dt"].strftime("%Y-%m-%d %H:%M:%S"),
             "w": it["w"], "h": it["h"], "size": it["size"]} for it in items
        ]}, f, ensure_ascii=False, indent=1)

    # 联系表
    per = args.cols * args.rows
    try:
        font = ImageFont.truetype("arial.ttf", 13)
    except Exception:
        font = ImageFont.load_default()

    tw, th = args.thumb, args.thumb
    for s in range((len(items) + per - 1) // per):
        chunk = items[s * per:(s + 1) * per]
        sheet = Image.new("RGB", (tw * args.cols, (th + args.label_h) * args.rows), (18, 18, 20))
        draw = ImageDraw.Draw(sheet)
        for k, it in enumerate(chunk):
            cx, cy = k % args.cols, k // args.cols
            path = os.path.join(root, it["rel"].replace("/", os.sep))
            try:
                with Image.open(path) as im:
                    im = ImageOps.exif_transpose(im).convert("RGB")
                    im.thumbnail((tw, th), Image.LANCZOS)
                    x = cx * tw + (tw - im.width) // 2
                    y = cy * (th + args.label_h) + (th - im.height) // 2
                    sheet.paste(im, (x, y))
            except Exception:
                pass
            label = "%d|%s" % (it["i"], it["dt"].strftime("%H:%M"))
            sub = os.path.dirname(it["rel"])
            if sub:
                label += "|" + sub
            draw.rectangle([cx * tw, cy * (th + args.label_h) + th,
                            cx * tw + tw, cy * (th + args.label_h) + th + args.label_h],
                           fill=(18, 18, 20))
            draw.text((cx * tw + 5, cy * (th + args.label_h) + th + 3), label, fill=(235, 235, 235), font=font)
        out = os.path.join(args.out, "sheet-%02d.jpg" % s)
        sheet.save(out, quality=86)
        print("wrote", out)

    days = {}
    for it in items:
        days.setdefault(it["dt"].strftime("%Y-%m-%d"), 0)
        days[it["dt"].strftime("%Y-%m-%d")] += 1
    print("\n%d photos in %s" % (len(items), root))
    for d in sorted(days):
        print("  %s  %3d" % (d, days[d]))
    print("sheets: %d" % ((len(items) + per - 1) // per))


if __name__ == "__main__":
    main()
