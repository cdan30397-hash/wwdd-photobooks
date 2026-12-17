# 设计系统

所有尺寸都以 `--pw`（单页宽度 = `min(40vw, 430px)`）为基准，所以换屏不用重排。

## 两套主题

写在 `book.js` 的 `theme` 字段，`reader.js` 会加 `theme-light` / `theme-dark` 到 `.reader-page`。

### light（默认给白天 / 高原 / 海边）

```css
--bg: #e4ddcf;        /* 阅读器底色 */
--paper: #f7f3ea;     /* 纸面 */
--ink: #23262b;       /* 正文 */
--ink-2: #5d5a54;     /* 次级 */
--muted: #8c867c;     /* 页码 / 小字 */
--accent: #2f7d99;    /* 点缀：湖蓝 */
```

### dark（夜晚 / 雪 / 私密叙事）

```css
--bg: #08080a;
--paper: #0d0d10;
--ink: #e9e3d8;
--ink-2: #a49d92;
--muted: #6b665e;
--accent: #c8a06a;    /* 琥珀 */
```

## 字体

- 中文衬线：`"Noto Serif SC", "Songti SC", serif` —— 标题与正文都用衬线，靠字号和字重分层。
- 拉丁小标签：`"Inter", system-ui` + `letter-spacing: .22em` + 大写。
- 正文字号 `calc(var(--pw) * .036)`，行高 2.05–2.15。移动端提到 `.044`。

## 间距

- 文字页内边距：上 12%、左右 13%、下 13%。
- 标题与正文之间 0.9em；段落之间 `p + p { margin-top: .9em }`。
- 页码 `.folio` 绝对定位在 bottom 4.6% / 左右 5.2%，`--muted` 色、小字号。

## 节奏（比配色更容易翻车）

一本书 12–16 个跨页时：

```
封面/扉页 → 满版图 → 图文 → 满版图 → 引文 → 拼贴 → 正文 → 拼贴 → 满版图 → 正文 → 合影 → 收束
```

- 连续两个「满版图 + 满版图」会显得平；中间夹一个 `quote` 或 `fragments`。
- 每个章节开头用 `text`（有 kicker 和 h2），读者才知道自己在哪。
- 全书只用一种「轻页」的话，会像模板；`quote` / `fragments` / `timeline` 换着用。

## 图片

- 长边 1900px，WebP q84，一本 40 张 ≈ 8–10 MB。
- 导出前必须 `ImageOps.exif_transpose()`，否则竖拍照片会横躺（EXIF orientation=8 的典型症状）。
- 封面用竖构图（3:4 最好），因为封面页是竖版。

## 书架的封面卡

`books/index.js` 里 `cover.image` 直接拿一张照片当卡片背景（自动加暗角与书名）；没有图就用 `cover.tone` 色块。
