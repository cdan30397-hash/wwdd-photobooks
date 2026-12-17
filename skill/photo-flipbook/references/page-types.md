# 页型参考

每个跨页是 `{ left: <page>, right: <page> }`。`<page>` 的 `type` 决定渲染方式。

图片路径一律**相对于 `book.html`**：`books/<id>/img/p45.webp`。

---

## cover — 封面

```js
{ type: "cover", topKicker: "PHOTOBOOK No.02", title: "风从湖上来",
  sub: "青海 · 2026 秋", image: "books/qinghai/img/p45.webp" }
```

- `image` 存在时自动加暗色蒙版 + 细线框（`.cover--photo`），标题压在下方。
- 没有照片就用 `tone`（色块占位）：`dusk | snow | amber | ink | moss | lake`。
- 封面是**右页**，左页通常配一个 `colophon` 当扉页。封面不出页码。

## colophon — 扉页 / 尾页

```js
{ type: "colophon", title: "风从湖上来",
  body: ["这不是一本旅行指南。", "它只想把一些被喜欢过的瞬间，留在纸面上。"],
  meta: ["青海 · 2026.10.02 — 10.04", "西宁 / 青海湖 / 岗什卡"] }
```

文字贴底，上方留白。适合开场与收束。

## text — 正文

```js
{ type: "text", kicker: "第一天 · 西宁", title: "先吃一顿",
  body: ["从机场到市区，海拔慢慢升上来。", "..."], sig: "10.02 · 西宁" }
```

- `kicker` 小标签（章节 / 地点 / 日期）
- `body` 字符串数组，每个元素一段
- `sig` 落在页脚上方的小字（时间 / 地点）

## photo — 整页照片

```js
{ type: "photo", image: "books/qinghai/img/p94.webp",
  caption: "十八点三十二。经幡从木桩上向四周拉开。" }
```

图片铺满整页（`object-fit: cover`，会裁切），底部压一条渐变 + 图注。

## feature — 上六图 / 下四文

```js
{ type: "feature", image: "...webp", kicker: "第三天 · 岗什卡",
  title: "雪线以上，没有声音",
  body: ["海拔四千米。冰川湖是那种不真实的绿。"] }
```

图片占 60% 高，下沿是硬边（不加渐变），像杂志裁切。适合「一张主图 + 一段话」。

## quote — 大字引文

```js
{ type: "quote", text: "他们说，风每吹动一次经幡，就替人念了一遍。", cite: "10.02 · 湖边" }
```

一页只放一句。用作节奏上的「停顿」，别连续两页都用。

## fragments — 记忆碎片

```js
{ type: "fragments", kicker: "10.03", title: "一天的边角",
  items: [ { at: "07:59", text: "窗帘没拉严，光从缝里进来。" }, ... ] }
```

左侧时间、右侧短句，每条一道发丝线。适合「一天里的碎观察」，也适合把几张图的细节串起来。

## timeline — 行程

```js
{ type: "timeline", kicker: "行程", title: "六天，四个地方",
  items: [ { day: "D1", place: "札幌", note: "抵达 · 大通公园 · 汤咖喱" } ] }
```

## grid — 多图拼贴

```js
{ type: "grid",
  images: ["...p139.webp", "...p145.webp", "...p150.webp", "...p160.webp"],  // 2–4 张
  title: "花、石头、水",
  body: ["上午的湖很亮，亮到相机自动降了两档。"],
  caption: "10.03 · 07:59 — 13:51",
  fit: "contain" }   // 可选
```

- 上 52% 是宫格，下 48% 是文字（`grid-text`，垂直居中）。
- 3 张时第一张横跨两列（`grid--3`）；2 张时两列（`grid--2`）。
- 默认 `object-fit: cover`（裁切填满）。加 `fit: "contain"` 则**完整显示、不裁切**，图片带投影，像贴在纸上；此时宫格高 58%、背景透明。
- 用于「尽量收录更多照片」，一个跨页能放下 4–8 张。

## plate — 单张完整照片

```js
{ type: "plate", image: "books/qinghai/img/n4.webp", caption: "草原 · 10.02" }
```

页面留白 9%，图片按原比例完整显示（长边不超过版心），带投影，图注在下方。
**紧密构图的人像 / 合照优先用这个**，塞进 `grid` 的小格子会切掉半张脸。

---

## 排版规律

- 一个跨页左右各一页，`left` 在前、`right` 在后，页码连续递增。
- 图片多的跨页旁边配一个 `text` 或 `quote`，让眼睛有地方休息。
- 同一个跨页里避免两页都用 `photo` 满版（除非是一组对开全景）。
- 结尾三页的经典排法：`plate`（合影）+ `text`（收束）→ `plate` + `plate` → `plate` + `colophon`。
