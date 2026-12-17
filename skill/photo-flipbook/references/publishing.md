# 发布与更新

## 现状

- 站点：`https://<owner>.github.io/<repo>/`
- 仓库：public，`main` 分支根目录，GitHub Pages legacy 构建，强制 HTTPS。
- 本地目录同时也是 git 仓库（`.gitignore` 排除 `.work/`、`.tmp/`、`.check/`、`node_modules/`、`*.zip`）。

## 关键限制（会反复踩）

1. **`github.com:443` 在部分网络下不可达**（连接超时），但 `api.github.com` 正常。
   所以 `git push` 会失败，别在这上面耗时间，直接用 API 推送：

   ```bash
   python scripts/deploy_pages.py --repo owner/repo --message "更新《风从湖上来》"
   ```

   脚本需要 `GH_TOKEN` 环境变量（`export GH_TOKEN=$(gh auth token)`）。

2. **空仓库不能用 Git Data API**，会报
   `409 {"message":"Git Repository is empty."}`。
   脚本会先用 Contents API 建一个初始提交再建树。

3. **Pages 构建有延迟**，推送后等 30–90 秒。查状态：

   ```bash
   gh api repos/<owner>/<repo>/pages/builds/latest --jq '.status'   # building → built
   ```

4. **浏览器缓存**：更新后朋友可能还看到旧图。图片文件名带序号（`p45.webp`），内容变了同名会被缓存，必要时改文件名或加 `?v=2`。

## 首次发布（新仓库）

```bash
gh auth status                       # 确认已登录
gh repo create <repo> --public --source=. --remote=origin   # 或手动建空仓库
python scripts/deploy_pages.py --repo <owner>/<repo> --message "init"
# 开启 Pages（只需一次）
echo '{"source":{"branch":"main","path":"/"}}' | gh api -X POST repos/<owner>/<repo>/pages --input -
```

## 更新一本书

1. 改 `trips/<id>/` 里的素材 → 重新 `scan_photos.py` / `export_photos.py`
2. 改 `books/<id>/book.js`（跨页数变了要同步 `books/index.js` 的 `spreads`）
3. 本地验收：`node --check` + 无头 Chrome 截图
4. `deploy_pages.py` 推送
5. 等 `built`，`curl -o /dev/null -w "%{http_code}" <url>` 确认 200

## 备选托管

| 方式 | 优点 | 说明 |
| --- | --- | --- |
| GitHub Pages | 免费、地址稳定 | 国内访问时快时慢 |
| Cloudflare Pages | 国内通常更稳、带宽免费 | 需要账号 / API token，`wrangler pages deploy` |
| Netlify Drop | 拖拽即发布，不用命令行 | 需要登录，地址 `xxx.netlify.app` |
| Cloudflare Quick Tunnel | 立刻拿到 https 链接，无需账号 | **临时**，本机关机即失效，地址每次变 |

临时给朋友看：

```bash
python -m http.server 8123 --bind 127.0.0.1
cloudflared tunnel --url http://127.0.0.1:8123 --no-autoupdate
```

## 隐私

站点是公开的，拿到链接的人都能看。需要遮挡可以加一层前端口令（只是遮挡，不是真鉴权）；真鉴权用 Cloudflare Access。
