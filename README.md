# wwdd 的电子相册

一个深色的电子书架，点进去是一本能翻的 3D 书。每本书有自己的主题和排版。
把照片文件夹放进 `trips/`，其余（文案、排版、页序）由我生成。

![书架](docs/shelf.png)

---

## 打开

直接双击 `index.html` 即可。阅读器是静态文件，不需要服务器、不需要构建。阅读本身不需要联网；**配乐用本地文件时可离线，用外链时需要联网**。
（字体用系统里的 Noto Serif SC / Noto Sans SC，没有就回落到宋体 / 苹方。）

```
index.html              书架
book.html?id=<id>       阅读器（&p=3 直达第 3 个跨页，从 1 数）
```

---

## 目录

```
index.html              书架页
book.html               阅读器
assets/app.css          设计变量 + 书架样式
assets/shelf.js         读 window.BOOKS 渲染书架
assets/book.css         阅读器 + 页型 + 两套主题
assets/reader.js        注入书数据、渲染、翻页、键盘、进度记忆、配乐与静音
books/index.js          书架清单
books/<id>/book.js      一本书的全部内容
books/<id>/img/         这本书的图片
trips/<id>/             原始照片（只读素材，不参与渲染）
docs/                   预览图
```

---

## 一本书的数据

```js
window.BOOK = {
  id: "qinghai",
  theme: "light",              // 可选：light / dark（默认 dark）
  title: "风从湖上来",
  subtitle: "青海 · 2026 秋",
  meta: "2026.10.02 — 2026.10.04",
  music: {                      // 可选：不给 music 就没有配乐按钮
    title: "Episode 33",
    artist: "She Her Her Hers",
    note: "完整音轨 · 4:18",     // 可选副标
    src: "books/qinghai/audio/episode-33.m4a" // 本地相对路径或可直链的音频 URL
  },
  spreads: [
    { left: {/* 页 */}, right: {/* 页 */} }
  ]
};
```

`spreads` 每一项是左右两页。图片路径**相对于 book.html**，写成 `books/<id>/img/xxx.webp`。

### 每本书的配乐与静音

- **按书配置**：`music` 写在各自的 `books/<id>/book.js` 里；一本一首，可以不同，互不影响。没有 `music` 的书不显示音乐控件，也不会请求音频。
- **播放与静音**：播放时按下带声波的音量键会静音（`audio.muted`，不暂停、不重置进度），再按一次恢复。按钮有独立的每本书静音偏好（`localStorage` 的 `photobook:music:<id>`），换书不会串音。图标在播放时是声波，静音时是带叉的音量键，暂停 / 播完 / 出错时是播放三角；悬停和读屏文案会给出动作。
- **自动播放的限制**：打开相册会尝试播放；若浏览器拦截有声自动播放，会停在待播放状态，点一下播放三角即可，不报错。记住静音后刷新仍保持静音；若自动续播也被拦截，点一下“取消静音并播放”。
- **当前音源**：《风从湖上来》的配乐是 **Episode 33 — She Her Her Hers**。用户确认已获授权后，从其提供的 [B 站视频](https://www.bilibili.com/video/BV1Nj1kBrENC/)提取了音轨，保存为 `books/qinghai/audio/episode-33.m4a`（约 4:18），不再使用之前的 30 秒试听；现在是完整音轨并在本地离线播放。
- **实际音质**：该视频标题写着「Hi-Res 无损」，但匿名公开可取的最好音轨实测是 **48 kHz 立体声 AAC，约 186 kbps，约 258 秒**（有损压缩，并非 FLAC/WAV 无损）。如果之后有授权更好的原始文件，替换同路径文件即可，不必改代码。
- **换歌 / 离线**：把有权使用的 mp3 / m4a / ogg / wav 放进 `books/<id>/audio/`，更新该书的 `title`、`artist`、`note` 和 `src`。当前《风从湖上来》的音轨已经在仓库内，播放无需联网；只有外部 URL 作为 `src` 时才需要网络。

### 页型

| type | 字段 | 用途 |
| --- | --- | --- |
| `cover` | `topKicker, title, sub, image` 或 `tone` | 封面（右页），有照片时自动加深色蒙版和细线框 |
| `colophon` | `title, body[], meta[]` | 扉页 / 尾页，文字贴底 |
| `text` | `kicker, title, body[], sig` | 正文页 |
| `photo` | `image` 或 `tone`, `caption` | 整页照片 + 底部图注 |
| `feature` | `image` 或 `tone`, `kicker, title, body[]` | 上六成照片、下四成文字 |
| `quote` | `text, cite` | 大字引文 |
| `fragments` | `kicker, title, items[{at,text}]` | 记忆碎片（带时间的短句） |
| `timeline` | `kicker, title, items[{day,place,note}]` | 行程时间线 |
| `grid` | `images[]`(≤4), `title, body[], caption`, 可选 `fit:"contain"` | 多图拼贴：上六成图片宫格、下四成文字 |
| `plate` | `image, caption` | 单张完整照片贴在纸上（留白 + 投影 + 图注），不裁切 |

没有照片时用占位色块：`tone: "dusk" | "snow" | "amber" | "ink" | "moss" | "lake"`。

---

## 加一本新书

1. 把照片文件夹放进 `trips/<名字>/`。
2. 我读照片（拍摄时间、画面内容），整理成事实清单，再写文案、选页型、排页序。
3. 导出图片到 `books/<id>/img/`（长边 1900、WebP q84），生成 `books/<id>/book.js`。
4. 在 `books/index.js` 里加一条记录（封面、副标题、日期、跨页数）。

之后刷新 `index.html` 就能看到新书。

---

## 分享给别人

整站是纯静态文件，**可以分享**：把 `电子相册` 这个文件夹打包发人，对方解压后双击 `index.html` 就能看；
更省事的是传到静态托管（拖拽即上线）：Cloudflare Pages / GitHub Pages / Netlify Drop。
一台机器打开一个网址，手机也能看。

两点要留意：

- 照片是私人的，托管之后拿到链接的人都能看。想只给几个人看，就用带密码的托管，或者发压缩包。
- 分享的是**构建好的文件夹**，不是 `trips/` 原始素材。加新书要重新发布一次（把新文件覆盖上去）。

---

## 现在到哪了

- ✅ 书架（封面可实拍图）、阅读器、CSS 3D 翻页（正反两面都渲染）
- ✅ 十种页型、两套主题（深色诗性 / 浅色高原）、桌面双页 / 窄屏单页
- ✅ 键盘 ← →、点击两侧、进度记忆
- ✅ 每本书可选配乐、可访问的静音键、每本书独立记住静音状态
- ✅ 《风从湖上来》（浅色，青海真实照片 42 张 / 16 跨页）
- ⬜ 自动挑图与排版流水线（现在是我手动选片 + 手写文案）
- ⬜ 路线示意图（SVG 地图）、活动小插画
- ⬜ 部署与自定义域名

## 两条设计原则

1. **文字不进图片**。文案、日期、页码都是 HTML，清晰、可检索、改一个字不用重新出图。
2. **文案必须能回到照片**。先看照片写事实，再基于事实写句子；不编造没发生过的事。

## 为什么不是原版 skill 的 Three.js

上游 `create-photo-flipbook-ui` 要求每个跨页先用 ImageGen 生成整页图，再用 Three.js 翻。
这里改成实时 HTML 页面 + CSS 3D 翻页：中文排版不会错字、改一个字不用重出图、手机上体积小。
数据是同一套语义（书 → 跨页 → 左/右页），以后想换渲染器不用重写内容。
