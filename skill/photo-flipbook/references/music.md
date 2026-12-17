# 每本书的配乐与静音

阅读器支持**书级、可选、互不影响**的配乐。音乐字段在 `books/<id>/book.js`；运行时的行为、控件和样式在 `book.html`、`assets/reader.js`、`assets/book.css`，这些已经包含在本 skill 的 `assets/` 中。

## 字段

```js
window.BOOK = {
  id: "qinghai",
  theme: "light",
  title: "风从湖上来",
  // ...
  music: {
    title: "Episode 33",           // 歌名；缺省回落为「配乐」
    artist: "She Her Her Hers",    // 可选；读屏文案与副标会显示
    note: "官方试听 · 30 秒",       // 可选；追加在副标后面
    src: "books/qinghai/audio/episode-33.m4a" // 必填：可解码的音频地址
  },
  spreads: [ /* ... */ ]
};
```

- 没有 `music`、没有 `src` 或 `src` 为空：`#musicPlayer` 保持隐藏，不创建 `Audio`、不请求音频，也不显示破控件。
- `src` 可以是**相对于 `book.html` 的本地路径**（例如 `books/qinghai/audio/episode-33.m4a`），也可以是带 `https://` 的音频直链。不是歌单网页、视频页或二维码。
- 浏览器能不能解码取决于格式；优先用常见的 mp3 / m4a(AAC) / ogg / wav，发布前真的播一遍。本地合法音频放 `books/<id>/audio/`，不放进 `trips/` 原始素材。
- `note` 只写事实：是试听就写「试听 / 30 秒」，不要写成完整版；`title`、`artist` 要与音源一致。试听来源也可以在该书的数据里写注释或用 README 记录，不要求新增运行时字段。

## 选歌与合法音源

1. **首选用户自己的文件或已授权直链**：用户给了 mp3 / m4a / wav，或自己的对象存储 / CDN 音频 URL，核实格式与可访问性，直接使用。用户只要完整版且拥有音频时，这条最可靠。
   - 用户明确确认已经取得授权并给出可提取来源（例如 B 站视频）时，可以只下载其音轨并保存到 `books/<id>/audio/`；在配置注释记录来源 BV 号 / URL 和授权依据。以用户确认的授权范围为准；若授权仅个人本地使用，就不要上传到公开站点。比较可用音质并保留实际最高的一路，不把标题的「无损 / Hi-Res」当事实（B 站匿名接口对部分视频最高只给 192 kbps 左右的 AAC）。
2. **用户只给了歌曲名 / 平台链接且没有文件**：先核实歌曲身份（歌名、歌手、专辑 / 版本、时长），再找该平台或唱片公司公开的官方试听片段。
   - Apple iTunes Search 是常可用的公开元数据来源，例如  
     `https://itunes.apple.com/search?term=She%20Her%20Her%20Hers%20Episode%2033&entity=song&country=JP&limit=8`  
     返回 `trackName`、`artistName`、`collectionName`、`previewUrl`、`trackViewUrl` 等。核对歌名 / 歌手（以及需要时的专辑）后用 `previewUrl`。预览 URL 可能随地区、时间和版权变化；今天的可播不等于永久可播。别把搜索结果里同名翻唱或 Club Mix 错当原曲。
   - **网易云链接不是音频直链**。`https://music.163.com/song?id=<id>` 是点播页面；很多热门歌或 VIP 单曲在匿名、跨域、无 Cookie 条件下拿不到播放流，官方外链播放器也可能要求登录 / 客户端。网易云 API 里返回的带试听区间、带过期时间的地址依赖 Cookie / 请求头，**不适合当作站点的稳定音源**，也不要在前端伪造凭证抓流。没有公开可用的官方预览或用户授权文件时，如实说暂时没法只凭这个链接给完整版，请用户提供自己的文件 / 授权 CDN 地址。
   - 若只拿到 30 秒官方预览：明确告诉用户这是**试听片段，不是完整歌曲**，并把 `note` 标注为试听和时长。这是功能局限，不要用「已接入完整歌曲」描述。
3. **红线**：不抓取流媒体受保护音频，不绕过会员、付费、DRM、访问控制或防盗链，不把版权完整歌曲下载后打进站点或打包发给别人。不能因为「用户给了链接」就认为已拿到再分发授权。
4. **外链会失效**：音频加载失败时控件会显示重试，但仍要主动更换失效 URL 或改用用户提供的有权文件。外链需要联网；本地音频才能随站点离线播放。

### 《风从湖上来》的实际选择（供后续维护）

- 歌曲最初来自网易云 id `1311427648`，核对为 **Episode 33 — She Her Her Hers**（专辑 SPIRAL）；最初因 VIP 无法直链，曾临时使用 Apple 30 秒试听。
- **当前**：用户明确确认已取得授权，并提供了 [B 站视频 BV1Nj1kBrENC](https://www.bilibili.com/video/BV1Nj1kBrENC/)；已提取并换为本地 `books/qinghai/audio/episode-33.m4a`，`note: "完整音轨 · 4:18"`，约 258 秒，不再依赖 Apple 外链。文件是原始 DASH 音轨（AAC，容器为 fMP4，改 `.m4a` 后 Chrome 可播），未二次转码。
- 该视频标题虽写「Hi-Res 无损」，匿名公开接口实际最高一路是 **48 kHz 立体声 AAC，实测平均约 186 kbps，有损**，不是真正无损。要真正无损或更高码率，换成用户有权提供的 FLAC/WAV 或无损源转出的音频，替换同名文件即可；无需改阅读器。若之后 URL / 音源再换，记得同步 `note`。

## 行为契约（改运行时别破坏）

| 场景 | 预期（用户可见 / DOM / 媒体状态） |
| --- | --- |
| 打开有 `music` 的书 | 尝试 `audio.play()`；浏览器允许时自动有声播放，图标是声波，`aria-label` 以「静音：」开头，`aria-pressed="false"` |
| 浏览器拦截有声自动播放 | 停在待播放状态，图标是播放三角，文案「播放配乐：…」，不崩、不弹错误；第一次真实点击后播放 |
| 点击静音 | `audio.muted=true`，**不调用 pause、不将 currentTime 归零**，`currentTime` 应继续走；图标带叉、`aria-pressed="true"`，文案「取消静音：…」 |
| 再点取消静音 | `audio.muted=false`；若此前被拦在暂停态，点一次同时解除静音并启动（文案「取消静音并播放：…」） |
| 记住静音 | 偏好单独存 `localStorage["photobook:music:"+bookId]`，值为 `"1"` / `"0"`。刷新后仍为静音；静音自动续播也可能被浏览器拦，此时保持静音待播，点击后启动 |
| 另一本书 / 没配乐的书 | 另一本有自己的 `title`、`src` 与自己的偏好键；静音一本不影响别本。没有 `music` 的书完全没有控件 |
| 播完 | 图标变播放三角，文案「重播：…」；点击从头重播 |
| 加载 / 解码失败 | `data-state="error"`，文案「配乐加载失败，点击重试：…」，不产生未捕获 JS 异常；点击重新载入 |
| 键盘 | Tab 可聚焦音乐键，Space / Enter 触发它而不是翻页；← → 仍可翻页。`#musicStatus` 的 `role="status"` / `aria-live="polite"` 宣告播放、静音、错误状态 |

布局：桌面控件是一枚纸感胶囊（标题 + 小副标 + 圆形图标键），放在右侧「从头读」旁；约 1050px 以下收起副标，900px 以下收起重复的「从头读」，760px 以下保留 **36px 的圆形音乐键**（文字信息隐藏但 `aria-label` 完整）。**不能恢复旧版 `.reader-bar .tools { display:none }` 把移动端音乐键一起藏了**。颜色用 `--accent-rgb` / `--ink` / `--muted`，两套主题跟着走；尊重 `prefers-reduced-motion`。

## 验收清单

先静态检查，再浏览器实测，不能只看截图或按钮在不在：

```powershell
node --check assets/reader.js
node -e "global.window={};require('./books/<id>/book.js');const b=window.BOOK;console.log(b.spreads.length,'spreads; music:',!!b.music)"
```

用真实 Chrome（Playwright / CDP 或手点）。在无头自动化的默认 `document-user-activation-required` 策略下，执行不受信任的 `element.click()` 不能代替用户手势，测播放要用 CDP `Input.dispatchMouseEvent` / Playwright `page.click` 等可信点击：

1. **有声音**：点击后 `paused=false`、`muted=false`、`ended=false`、`error=null`、`volume>0`，等 0.5–1 秒 `currentTime` 真在增加；检查 `duration`，官方 30 秒试听应约 30 秒而不是 4 分钟。
2. **静音是真的**：点静音后 `muted=true`、`paused=false`，隔约 0.8 秒 `currentTime` 继续增加；再点取消后 `muted=false` 且仍继续，不跳回 0。检查 `aria-pressed` / 文案 / 图标状态 / 截图上带叉的图标。
3. **记住 / 互不影响**：刷新后仍静音；点击可恢复。为第二本临时配不同的 `title` / 偏好做隔离测试，并导航一本没有 `music` 的书确认没有额外 `Audio`；测试文件最终删掉，别留进线上。
4. **降级**：临时指向不存在文件，状态变 error 且有重试文案，再无错误链接下无未捕获 JS 异常。想测允许自动播放的路径，可另开 `--autoplay-policy=no-user-gesture-required` 的实例确认直接进入播放。
5. **键盘 / 窄屏**：焦点在音乐键上按 Space 只切静音、不翻页，按 ← → 仍翻页；在 1440px、820px、390px 截图并检查矩形不重叠、不横向溢出，390px 圆形键仍在右上可点。
