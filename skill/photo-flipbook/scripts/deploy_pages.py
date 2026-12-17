#!/usr/bin/env python3
"""用 GitHub API 发布静态站点（绕开被墙的 github.com:443）。

用法:
    export GH_TOKEN=$(gh auth token)     # 需要 repo 权限
    python deploy_pages.py --repo owner/repo --message "更新《风从湖上来》"
    python deploy_pages.py --repo owner/repo --root . --branch main

做的事:
    1. 读 ref.heads.<branch>（空仓库则先用 Contents API 造初始提交）
    2. 每个文件 POST /git/blobs
    3. POST /git/trees（完整树，替换）
    4. POST /git/commits（parent = 当前 head）
    5. PATCH /git/refs/heads/<branch>
    6. 确保 Pages 已开启，并打印访问地址
"""
import argparse
import base64
import fnmatch
import json
import os
import sys
import time
import urllib.request

API = "https://api.github.com"
SKIP_DIRS = {".git", ".work", ".tmp", ".check", "node_modules", ".idea", ".vscode"}
SKIP_GLOBS = ["*.zip", "*.log", "*.psd", "*.mp4", ".DS_Store"]


def call(token, method, path, payload=None, tries=6, allow=()):
    url = API + path
    data = json.dumps(payload).encode() if payload is not None else None
    last = None
    for n in range(tries):
        req = urllib.request.Request(url, data=data, method=method)
        req.add_header("Authorization", "Bearer " + token)
        req.add_header("Accept", "application/vnd.github+json")
        req.add_header("User-Agent", "photo-flipbook-deploy")
        if data:
            req.add_header("Content-Type", "application/json")
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read().decode()
                return json.loads(body) if body else {}
        except urllib.error.HTTPError as e:
            if e.code in allow:
                return {"_status": e.code}
            last = "%s %s" % (e.code, e.read().decode()[:160])
        except Exception as e:
            last = str(e)[:160]
        sys.stderr.write("  retry %d/%d: %s\n" % (n + 1, tries, last))
        time.sleep(2 + n * 3)
    raise SystemExit("failed %s %s: %s" % (method, path, last))


def collect(root):
    out = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS and not d.startswith(".")]
        for fn in sorted(filenames):
            if any(fnmatch.fnmatch(fn, g) for g in SKIP_GLOBS):
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, root).replace(os.sep, "/")
            out.append((rel, full))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", required=True, help="owner/name")
    ap.add_argument("--root", default=".")
    ap.add_argument("--branch", default="main")
    ap.add_argument("--message", default="update photobooks")
    args = ap.parse_args()

    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if not token:
        sys.exit("need GH_TOKEN (try: export GH_TOKEN=$(gh auth token))")

    root = os.path.abspath(args.root)
    files = collect(root)
    print("repo %s  branch %s  files %d" % (args.repo, args.branch, len(files)))

    head = call(token, "GET", "/repos/%s/git/ref/heads/%s" % (args.repo, args.branch), allow=(409, 404))
    if "_status" in head:
        init = call(token, "PUT", "/repos/%s/contents/.keep" % args.repo,
                    {"message": "init", "content": base64.b64encode(b"init\n").decode()})
        parent = init["commit"]["sha"]
        print("empty repo -> init commit", parent[:10])
    else:
        parent = head["object"]["sha"]
        print("parent", parent[:10])

    tree = []
    total = 0
    for i, (rel, full) in enumerate(files):
        raw = open(full, "rb").read()
        total += len(raw)
        blob = call(token, "POST", "/repos/%s/git/blobs" % args.repo,
                    {"content": base64.b64encode(raw).decode(), "encoding": "base64"})
        tree.append({"path": rel, "mode": "100644", "type": "blob", "sha": blob["sha"]})
        if (i + 1) % 10 == 0 or i + 1 == len(files):
            print("  %d/%d  %.1f MB" % (i + 1, len(files), total / 1048576))

    new_tree = call(token, "POST", "/repos/%s/git/trees" % args.repo, {"tree": tree})
    commit = call(token, "POST", "/repos/%s/git/commits" % args.repo,
                  {"message": args.message, "tree": new_tree["sha"], "parents": [parent]})
    call(token, "PATCH", "/repos/%s/git/refs/heads/%s" % (args.repo, args.branch),
         {"sha": commit["sha"], "force": True})
    print("pushed", commit["sha"][:10])

    pages = call(token, "POST", "/repos/%s/pages" % args.repo,
                 {"source": {"branch": args.branch, "path": "/"}}, allow=(409, 422))
    info = call(token, "GET", "/repos/%s/pages" % args.repo, allow=(404,))
    url = info.get("html_url") or "https://%s.github.io/%s/" % tuple(args.repo.split("/"))
    print("pages:", url)
    print("build:", info.get("status") or "unknown", "(wait ~1 min, then check the URL)")


if __name__ == "__main__":
    main()
