---
name: photo-flipbook
description: 把一堆旅行／活动照片做成可翻阅的网页电子书（3D 翻页 + 书架 + 分享链接 + 每本书可选配乐与静音），自动选片、写文案、排版、导出 WebP、发布到 GitHub Pages。Use when the user hands over a photo folder and wants a photobook, 电子相册, 翻页书, 旅行书, 纪念册, 配乐, 静音, or asks to add/update a book in an existing photobook shelf.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash, WebFetch
---

# 照片书（photo-flipbook）

把一个照片文件夹变成一本能翻的网页书，并挂到书架上、发布成链接。
成品是**纯静态站点**：`index.html`（书架）+ `book.html`（阅读器）+ `books/<id>/`（一本书一包）。

## 两条不可违背的原则

1. **文字不进图片**。文案、日期、页码全是 HTML 文本，清晰、可搜、改一个字不用重新出图。不要用图像模型生成整页图当版面。
2. **每句话都要能回到照片**。先看照片写事实（谁、几点、在哪、画面里有什么），再基于事实写句子。没拍到的事不写。

## 交付物长什么样

```
index.html  book.html
assets/app.css  book.css  shelf.js  reader.js      # 阅读器与书架，一般不用改
books/index.js                                     # 书架清单，加书改这里
books/<id>/book.js                                 # 一本书的全部内容
books/<id>/img/*.webp                              # 导出的图片
books/<id>/audio/*                                 # 可选：这本书有权使用的本地配乐
trips/<id>/                                        # 原始素材（只读，不进站点）
```

## 流程

### 0. 先问清楚三件事

- 照片文件夹的**绝对路径**（Windows 上通常是 `C:\Users\<u>\Desktop\<地方>`）。
- 这本书的**id**（英文小写，如 `qinghai`）和**书名**（中文，如「风从湖上来」）。
- 这次要**新建一本**，还是**更新已有的一本**（更新时保留原 id 与页面结构）。

如果用户只说「更新一下」，先读 `books/<id>/book.js` 和 `books/index.js` 看现状。

### 0.5 没有现成站点时，先铺骨架

如果当前目录还没有 `book.html`，把本 skill 的运行时拷过来：

```bash
cp -r <SKILL_DIR>/assets/. .                      # macOS / Linux
```
```powershell
Copy-Item <SKILL_DIR>\assets\* . -Recurse -Force  # Windows
```

会得到 `index.html`（书架）、`book.html`（阅读器）、`assets/`（css + js）、`books/index.js`（空清单）。
这些文件通常**不需要改**；除非要换主题色，才动 `assets/book.css` 的变量。

### 1. 读照片

```bash
python scripts/scan_photos.py "C:/path/to/photos" --out .work
```

产出 `.work/photos.json`（序号 / 相对路径 / 拍摄时间 / 尺寸）和 `.work/sheet-XX.jpg`（联系表，每张小图带 `序号|HH:MM|目录`）。

然后**逐张看联系表**（用 read_image 看 jpg），在脑子里建时间线：哪天、几个地点、天气、人物。挑 3–5 张「封面候选」横竖各一。

选片原则：一个地点/一件事留 1 张主图；同机位的连拍只留最好的；把「人物在画面里」和「只有风景」混着排，别让书变成风景明信片。

### 2. 定风格

两套现成主题，二选一即可（也可微调 CSS 变量）：

| 主题 | 观感 | 适合 |
| --- | --- | --- |
| `dark` | 近黑纸面、暖白衬线、琥珀点缀 | 夜、雪、私密叙事、诗性 |
| `light` | 米白纸面、深墨字、湖蓝点缀 | 高原、海边、白天、纪实 |

同一书架上的书可以有不同主题 —— 用户明确说过「不同的书要根据照片有不同的风格」。

书名要短（4–7 字），从照片里长出来，不要叫「XX 之旅」。

### 3. 写文案

先写**事实清单**（每张图一行：时间 + 画面里确实有的东西），再写成句子。

- 每页 2–4 句，一句一行，句子短。
- 图注（caption）负责「事实」：`十一点二十八。石子滩上全是拇指大的石头，被浪磨得发亮。`
- 正文负责「感受」，但不能与事实冲突。
- 全书的叙述声音统一（第二人称 / 第一人称复数 / 无人称旁白，选一个）。
- 地名、招牌、时间必须与照片一致；看不清的写「远处的山」，不要写「远处的雪山」。

### 4. 排页

十个页型见 [references/page-types.md](references/page-types.md)，一句话版：

- `cover` 封面 / `colophon` 扉页尾页 / `text` 正文 / `photo` 整页图
- `feature` 上六图下四文 / `quote` 大字引文 / `fragments` 带时间的碎片 / `timeline` 行程
- `grid` 2–4 图拼贴 + 文字 / `plate` 单张完整照片（不裁切，像贴在纸上）

节奏建议：每个跨页左右各一页；**每 3–4 个跨页插一个「轻」页**（quote / fragments / plate），避免连续满版图把书压死。
竖构图放整页，横构图放 `feature` 或 `grid`；tightly framed 的合照用 `plate`，不要塞进小格子。

### 4.5 配乐（可选：每本书可以有自己的歌）

`music` 是**书级**可选字段，一本一首、各本独立；不写就没有配乐按钮，也不会发音频请求。用户可以只给部分书配乐，或给不同的书换不同的歌。

```js
music: {
  title: "Episode 33",
  artist: "She Her Her Hers",
  note: "完整音轨 · 4:18", // 可选，如实写时长 / 版本；<=1050px 时只显示标题
  src: "books/qinghai/audio/episode-33.m4a" // 本地相对路径或可直链的音频 URL
}
```

- **先拿到有权使用的音源**：用户自己的音频 / CDN 只接受真正的音频直链（mp3 / m4a / ogg / wav），不是歌单网页。只用公开官方试听时，`title/artist/note` 如实写，明确「30 秒试听」，**不要声称完整版**。用户明确确认已获授权、并要求从其提供的视频提取音频时，可只取音频流保存到 `books/<id>/audio/` 并在数据注释里记来源；不要绕会员、DRM 或付费墙，也不要仅凭视频标题「无损 / Hi-Res」就声称音质无损，以实测编码 / 码率为准。未获授权时改用用户自己的合法文件或授权直链。
- **已上线但还没配乐运行时的旧站点**：先把本 skill 的 `assets/book.html`、`assets/assets/reader.js`、`assets/assets/book.css` 同步到站点（注意 skill 的 `assets/` 里再嵌一层 `assets/`），或把新控件的 HTML / CSS / JS 合并进去；只改 `book.js` 不会长出按钮。若站点改过主题色，只合并新样式，不覆盖原有变量。
- **用户点名了某首歌**：核对歌名、歌手，别放错翻唱 / 混音；选源、试听链接与版权判断见 [references/music.md](references/music.md)。

### 5. 导出图片并写数据

```bash
python scripts/export_photos.py .work/photos.json books/<id>/img --pick 45,6,39,94 --long 1900 --q 84
```

按 `--pick` 的序号导出（序号即联系表上的编号），自动 `exif_transpose`（不转会出现横躺的照片）、长边缩放、存 WebP。

然后写 `books/<id>/book.js`：

```js
window.BOOK = {
  id: "qinghai",
  theme: "light",
  title: "风从湖上来",
  subtitle: "青海 · 2026 秋",
  // music: { title, artist, note?, src }, // 可选：见 4.5
  spreads: [ { left: {...}, right: {...} }, ... ]
};
```

字段细节见 [references/page-types.md](references/page-types.md)。图片路径**相对于 book.html**，写成 `books/<id>/img/p45.webp`。

最后在 `books/index.js` 里加一条书架记录（`spreads` 填真实跨页数）。书架条目不需要音乐字段，歌只跟打开的那本书走。

### 6. 验收

```bash
node --check assets/reader.js
node -e "global.window={};require('./books/<id>/book.js');const b=window.BOOK;console.log(b.spreads.length,'spreads')"
```

然后**必须真的看一眼**——用无头 Chrome 截图（Windows 上要 `danger-full-access`，每个截图换一个 `--user-data-dir`，否则会复用单例截到上一页）：

```bash
chrome --headless=new --disable-gpu --no-sandbox --disable-breakpad \
  --user-data-dir=.work/chk1 --window-size=1440,900 --virtual-time-budget=3000 \
  --screenshot=.work/s1.png "file:///<abs>/book.html?id=<id>&p=1"
```

`?p=N` 是**从 1 数的跨页号**（p=1 是第一个跨页）。至少抽查：封面、一个图多的页、一个文字页、最后两个跨页。

常见翻车点：图片没转 EXIF 方向而横躺；网格里人物被裁掉半张脸（改 `plate`）；正文页忘了写 `case`（旧版 bug，现版本已支持全部页型）；标题在某档宽度被挤成两行。

配了音乐时，验收**不能只看按钮存在**：在真实 Chrome 里至少检查一首有声播放（`paused=false`、`muted=false`、`currentTime` 在走）、静音后 `muted=true` 且仍在走、刷新仍静音、另一首 / 没有音乐的书互不影响、手机宽度（如 390px）按钮没被顶栏藏掉；并实际看桌面 / 窄屏截图。确认完整音轨时 `duration` 与真实音频相符（不是 30 秒试听）；试听 / 外链需要联调。细项见 [references/music.md](references/music.md)。

### 7. 发布

见 [references/publishing.md](references/publishing.md)。一句话：

```bash
python scripts/deploy_pages.py --repo <owner>/<repo> --message "更新《书名》"
```

GitHub Pages 会自动重建，地址不变。国内网络常连不上 `github.com:443`，所以脚本走 `api.github.com` 的 Git Data API，不依赖 `git push`。

## 什么时候**不要**用这个 skill

- 用户只是要一张海报/长图/PPT —— 用别的方式。
- 用户要「AI 生成整页画面」的杂志风 —— 那是原版 `create-photo-flipbook-ui` 的做法（ImageGen 出整页图），中文容易出错字，且不可局部修改；先跟用户确认取舍。

## 参考

- [references/page-types.md](references/page-types.md) —— 十个页型的完整字段与 CSS 类
- [references/design-system.md](references/design-system.md) —— 字体、间距、颜色、节奏
- [references/music.md](references/music.md) —— 每本书配乐：字段、合法音源、试听标注、静音行为与验收
- [references/publishing.md](references/publishing.md) —— 发布与更新的完整命令、坑
