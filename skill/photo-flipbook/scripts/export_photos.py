#!/usr/bin/env python3
"""把选中的照片导出成书里用的 WebP。

用法:
    python export_photos.py .work/photos.json books/qinghai/img --pick 45,6,39,94
    python export_photos.py .work/photos.json out --pick 45 --long 1900 --q 84 --prefix p

- --pick 用 photos.json 里的序号（即联系表上的编号）
- 自动 exif_transpose（不转会横躺）、转 RGB、长边缩放、存 WebP
"""
import argparse
import json
import os
import sys

from PIL import Image, ImageOps


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("photos_json")
    ap.add_argument("outdir")
    ap.add_argument("--pick", required=True, help="逗号分隔的序号，如 3,17,45")
    ap.add_argument("--long", type=int, default=1900)
    ap.add_argument("--q", type=int, default=84)
    ap.add_argument("--prefix", default="p")
    args = ap.parse_args()

    data = json.load(open(args.photos_json, encoding="utf-8"))
    root = data["root"]
    photos = {p["i"]: p for p in data["photos"]}
    os.makedirs(args.outdir, exist_ok=True)

    picks = [int(x) for x in args.pick.replace(" ", "").split(",") if x]
    total = 0
    for i in picks:
        if i not in photos:
            print("  !! no photo #%d" % i, file=sys.stderr)
            continue
        p = photos[i]
        src = os.path.join(root, p["rel"].replace("/", os.sep))
        with Image.open(src) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            scale = min(1.0, args.long / max(w, h))
            if scale < 1:
                im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
            out = os.path.join(args.outdir, "%s%d.webp" % (args.prefix, i))
            im.save(out, "WEBP", quality=args.q, method=6)
            kb = os.path.getsize(out) / 1024
            total += os.path.getsize(out)
            print("  %-28s %5dx%-5d %6.0f KB  %s" % (
                p["rel"].split("/")[-1], im.width, im.height, kb,
                "portrait" if im.height > im.width else "landscape"))
    print("\n%d files, %.2f MB total" % (len(picks), total / 1048576))

if __name__ == "__main__":
    main()
