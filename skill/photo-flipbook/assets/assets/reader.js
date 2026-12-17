(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var bookId = (params.get('id') || '').replace(/[^A-Za-z0-9_-]/g, '');

  var stage = document.getElementById('stage');
  var slotL = document.getElementById('slotLeft');
  var slotR = document.getElementById('slotRight');
  var dotsEl = document.getElementById('dots');
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  var nameEl = document.getElementById('bookName');
  var hintEl = document.getElementById('hint');
  var restartEl = document.getElementById('restart');
  var musicEl = document.getElementById('musicPlayer');
  var musicToggle = document.getElementById('musicToggle');
  var musicTitleEl = document.getElementById('musicTitle');
  var musicSubEl = document.getElementById('musicSub');
  var musicStatusEl = document.getElementById('musicStatus');

  var book = null;
  var i = 0;          // 当前跨页
  var j = 0;          // 单页模式下的页序
  var busy = false;
  var lastSingle = null;
  var key = 'photobook:' + bookId;

  /* ---------------- helpers ---------------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function paras(arr) {
    return (arr || []).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }
  function media(p) {
    if (p.image) return '<img class="ph" src="' + esc(p.image) + '" alt="' + esc(p.alt || '') + '">';
    return '<div class="ph ph--tone" data-tone="' + esc(p.tone || 'ink') + '"></div>';
  }
  function isSingle() {
    return window.matchMedia('(max-width: 760px)').matches;
  }
  function flatPages() {
    var arr = [];
    book.spreads.forEach(function (sp) {
      arr.push({ p: sp.left, side: 'left' });
      arr.push({ p: sp.right, side: 'right' });
    });
    return arr;
  }

  /* ---------------- 每本书的配乐 ---------------- */
  function setupMusic(m) {
    if (!musicEl || !musicToggle || !m || typeof m.src !== 'string' || !m.src.trim()) return;
    var title = String(m.title || '配乐').trim();
    var artist = String(m.artist || '').trim();
    var track = title + (artist ? ' — ' + artist : '');
    var detail = [artist, m.note].filter(Boolean).join(' · ');
    var prefKey = 'photobook:music:' + bookId;
    var mutedPref = false;
    try { mutedPref = localStorage.getItem(prefKey) === '1'; } catch (err) {}

    var audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = 0.8;
    audio.muted = mutedPref;
    audio.src = m.src.trim();

    musicTitleEl.textContent = title;
    if (detail) musicSubEl.textContent = detail;
    else musicSubEl.hidden = true;
    musicEl.hidden = false;

    var lastStatus = '';
    function setState(state, message) {
      musicToggle.dataset.state = state;
      var text;
      if (state === 'playing') text = '静音：' + track;
      else if (state === 'muted') text = '取消静音' + (audio.paused ? '并播放' : '') + '：' + track;
      else if (state === 'ended') text = '重播：' + track;
      else if (state === 'error') text = '配乐加载失败，点击重试：' + track;
      else text = '播放配乐：' + track;
      musicToggle.setAttribute('aria-label', text);
      musicToggle.title = text;
      musicToggle.setAttribute('aria-pressed', state === 'muted' ? 'true' : 'false');
      var status = message || text;
      if (musicStatusEl && status !== lastStatus) {
        musicStatusEl.textContent = status;
        lastStatus = status;
      }
    }
    function refresh() {
      if (audio.error) return setState('error', '配乐加载失败，点击重试');
      if (audio.ended) return setState('ended', '配乐播放结束，点击重播');
      if (audio.paused) {
        return setState(audio.muted ? 'muted' : 'idle', audio.muted ? '配乐已静音' : '配乐待播放');
      }
      setState(audio.muted ? 'muted' : 'playing', audio.muted ? '配乐已静音' : '正在播放配乐：' + title);
    }
    function rememberMuted(muted) {
      mutedPref = muted;
      audio.muted = muted;
      try { localStorage.setItem(prefKey, muted ? '1' : '0'); } catch (err) {}
    }
    function play() {
      audio.muted = mutedPref;
      var pending = audio.play();
      if (pending && pending.catch) {
        pending.catch(function (err) {
          if (err && err.name === 'NotAllowedError') {
            refresh();
            musicToggle.title = '浏览器拦截了自动播放，点击播放配乐：' + track;
            return;
          }
          if (err && err.name !== 'AbortError') refresh();
        });
      }
    }

    ['play', 'playing', 'pause', 'volumechange', 'ended'].forEach(function (ev) {
      audio.addEventListener(ev, refresh);
    });
    audio.addEventListener('error', function () {
      setState('error', '配乐加载失败，点击重试');
    });
    musicToggle.addEventListener('click', function () {
      if (audio.error) {
        audio.load();
        rememberMuted(false);
        play();
        return;
      }
      if (mutedPref) {
        rememberMuted(false);
        if (audio.paused || audio.ended) {
          if (audio.ended) audio.currentTime = 0;
          play();
        } else refresh();
        return;
      }
      if (audio.paused || audio.ended) {
        if (audio.ended) audio.currentTime = 0;
        play();
        return;
      }
      rememberMuted(true);
      refresh();
    });

    refresh();
    play();
  }

  /* ---------------- page markup ---------------- */
  function inner(p) {
    switch (p.type) {
      case 'cover':
        var toneLayer = p.image
          ? '<div class="cover-tone" style="background-image:linear-gradient(180deg, rgba(12,16,20,.14) 0%, rgba(12,16,20,.42) 48%, rgba(12,16,20,.78) 100%), url(\'' + esc(p.image) + '\');background-size:cover;background-position:center"></div>'
          : '<div class="cover-tone" data-tone="' + esc(p.tone || 'dusk') + '"></div>';
        return toneLayer +
          '<div class="pad">' +
          '<div class="top-kicker kicker">' + esc(p.topKicker || '') + '</div>' +
          '<h1>' + esc(p.title) + '</h1>' +
          '<div class="rule"></div>' +
          '<div class="sub">' + esc(p.sub || '') + '</div>' +
          '</div>';

      case 'text':
        return '<div class="pad">' +
          '<div class="kicker">' + esc(p.kicker || '') + '</div>' +
          '<h2>' + esc(p.title) + '</h2>' +
          '<div class="body">' + paras(p.body) + '</div>' +
          '<div class="sig">' + esc(p.sig || '') + '</div>' +
          '</div>';

      case 'photo':
        return media(p) + '<div class="cap">' + esc(p.caption || '') + '</div>';

      case 'feature':
        return media(p) +
          '<div class="feat">' +
            '<div class="kicker">' + esc(p.kicker || '') + '</div>' +
            '<h2>' + esc(p.title) + '</h2>' +
            '<div class="body">' + paras(p.body) + '</div>' +
          '</div>';

      case 'quote':
        return '<div class="pad">' +
          '<div class="mark">\u201c</div>' +
          '<div class="q">' + esc(p.text) + '</div>' +
          '<div class="cite">' + esc(p.cite || '') + '</div>' +
          '</div>';

      case 'fragments':
        return '<div class="pad">' +
          '<div class="kicker">' + esc(p.kicker || '') + '</div>' +
          '<h2>' + esc(p.title) + '</h2>' +
          '<div class="list">' +
            (p.items || []).map(function (it) {
              return '<div class="frag"><div class="at">' + esc(it.at) + '</div>' +
                '<p>' + esc(it.text) + '</p></div>';
            }).join('') +
          '</div></div>';

      case 'timeline':
        return '<div class="pad">' +
          '<div class="kicker">' + esc(p.kicker || '') + '</div>' +
          '<h2>' + esc(p.title) + '</h2>' +
          '<div class="days">' +
            (p.items || []).map(function (it) {
              return '<div class="day">' +
                '<div class="d">' + esc(it.day) + '</div>' +
                '<div><div class="place">' + esc(it.place) + '</div>' +
                '<div class="note">' + esc(it.note || '') + '</div></div>' +
                '</div>';
            }).join('') +
          '</div></div>';

      case 'colophon':
        return '<div class="pad">' +
          '<h2>' + esc(p.title) + '</h2>' +
          '<div class="body">' + paras(p.body) + '</div>' +
          '<div class="meta">' +
            (p.meta || []).map(function (m) { return '<div>' + esc(m) + '</div>'; }).join('') +
          '</div></div>';

      case 'plate':
        return '<div class="plate-wrap"><img class="plate-img" src="' + esc(p.image) + '" alt="">' +
          (p.caption ? '<div class="cap-plate">' + esc(p.caption) + '</div>' : '') + '</div>';

      case 'grid':
        var imgs = (p.images || []).slice(0, 4);
        var gcls = imgs.length === 3 ? ' grid--3' : (imgs.length <= 2 ? ' grid--2' : '');
        if (p.fit === 'contain') gcls += ' grid--contain';
        var cells = imgs.map(function (s) {
          return '<div class="cell"><img src="' + esc(s) + '" alt=""></div>';
        }).join('');
        var gbody = (p.body || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
        return '<div class="pad">' +
          '<div class="grid' + gcls + '">' + cells + '</div>' +
          '<div class="grid-text">' +
          (p.title ? '<h2>' + esc(p.title) + '</h2>' : '') +
          (gbody ? '<div class="body">' + gbody + '</div>' : '') +
          (p.caption ? '<div class="cap-inline">' + esc(p.caption) + '</div>' : '') +
          '</div>' +
          '</div>';

      default:
        return '<div class="pad"><div class="kicker">' + esc(p.type || '') + '</div></div>';
    }
  }

  function pageEl(p, side, num) {
    var d = document.createElement('div');
    d.className = 'page page--' + (p.type || 'text') + ' page--' + side;
    if (p.type === 'cover' && p.image) d.classList.add('cover--photo');
    var folio = (num && p.type !== 'cover') ? '<div class="folio">' + num + '</div>' : '';
    d.innerHTML = inner(p) + folio;
    return d;
  }

  /* ---------------- render ---------------- */
  function renderSpread() {
    var sp = book.spreads[i];
    slotL.innerHTML = '';
    slotR.innerHTML = '';
    slotL.appendChild(pageEl(sp.left, 'left', i > 0 ? i * 2 : 0));
    slotR.appendChild(pageEl(sp.right, 'right', i > 0 ? i * 2 + 1 : 0));
  }

  function renderSingle() {
    var flat = flatPages();
    if (j < 0) j = 0;
    if (j > flat.length - 1) j = flat.length - 1;
    var item = flat[j];
    slotL.innerHTML = '';
    slotR.innerHTML = '';
    slotL.appendChild(pageEl(item.p, item.side, j + 1));
  }

  function buildDots() {
    dotsEl.innerHTML = '';
    book.spreads.forEach(function (_, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.setAttribute('aria-label', '第 ' + (idx + 1) + ' 跨页');
      b.addEventListener('click', function () { goTo(idx); });
      dotsEl.appendChild(b);
    });
  }

  function updateChrome() {
    var single = isSingle();
    var active = single ? Math.floor(j / 2) : i;
    Array.prototype.forEach.call(dotsEl.children, function (d, idx) {
      d.classList.toggle('active', idx === active);
    });
    prevBtn.disabled = single ? j <= 0 : i <= 0;
    nextBtn.disabled = single
      ? j >= flatPages().length - 1
      : i >= book.spreads.length - 1;
  }

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ i: i, j: j }));
    } catch (e) { /* 无痕模式忽略 */ }
  }

  function load() {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (typeof s.i === 'number') i = s.i;
      if (typeof s.j === 'number') j = s.j;
    } catch (e) { /* ignore */ }
  }

  /* ---------------- 翻页 ---------------- */
  function turn(dir) {
    busy = true;
    var newIdx = dir === 'next' ? i + 1 : i - 1;
    var sp = book.spreads[i];
    var nsp = book.spreads[newIdx];

    // 初始画面：翻动的一侧仍是旧页，被揭开的一侧提前显示新页
    slotL.innerHTML = '';
    slotR.innerHTML = '';
    if (dir === 'next') {
      slotL.appendChild(pageEl(sp.left, 'left', 0));
      slotR.appendChild(pageEl(nsp.right, 'right', 0));
    } else {
      slotL.appendChild(pageEl(nsp.left, 'left', 0));
      slotR.appendChild(pageEl(sp.right, 'right', 0));
    }

    var sheet = document.createElement('div');
    sheet.className = 'sheet sheet--' + dir;

    var front = document.createElement('div');
    front.className = 'face face--front';
    var back = document.createElement('div');
    back.className = 'face face--back';

    if (dir === 'next') {
      front.appendChild(pageEl(sp.right, 'right', 0));
      back.appendChild(pageEl(nsp.left, 'left', 0));
    } else {
      front.appendChild(pageEl(sp.left, 'left', 0));
      back.appendChild(pageEl(nsp.right, 'right', 0));
    }
    sheet.appendChild(front);
    sheet.appendChild(back);
    stage.appendChild(sheet);

    i = newIdx;

    void sheet.offsetWidth;                       // 强制回流，让过渡生效
    sheet.style.transform = 'rotateY(' + (dir === 'next' ? '-180deg' : '180deg') + ')';

    var done = false;
    function finish() {
      if (done) return;
      done = true;
      if (sheet.parentNode) sheet.parentNode.removeChild(sheet);
      busy = false;
      renderSpread();
      updateChrome();
      save();
    }
    sheet.addEventListener('transitionend', function (e) {
      if (e.propertyName === 'transform') finish();
    });
    setTimeout(finish, 1100);
  }

  function next() {
    if (!book || busy) return;
    if (isSingle()) {
      if (j >= flatPages().length - 1) return;
      j += 1;
      renderSingle();
      updateChrome();
      save();
      return;
    }
    if (i >= book.spreads.length - 1) return;
    turn('next');
  }

  function prev() {
    if (!book || busy) return;
    if (isSingle()) {
      if (j <= 0) return;
      j -= 1;
      renderSingle();
      updateChrome();
      save();
      return;
    }
    if (i <= 0) return;
    turn('prev');
  }

  function goTo(idx) {
    if (!book || busy) return;
    idx = Math.max(0, Math.min(book.spreads.length - 1, idx));
    if (isSingle()) {
      j = idx * 2 + 1;
      renderSingle();
    } else {
      i = idx;
      renderSpread();
    }
    updateChrome();
    save();
  }

  /* ---------------- 尺寸 / 模式 ---------------- */
  function applyMode() {
    stage.classList.toggle('single', isSingle());
    if (isSingle()) renderSingle();
    else renderSpread();
    updateChrome();
  }

  function onResize() {
    var s = isSingle();
    if (s === lastSingle) return;
    if (lastSingle !== null) {
      if (s) j = Math.min(i * 2 + 1, flatPages().length - 1);
      else i = Math.floor(j / 2);
    }
    lastSingle = s;
    applyMode();
  }

  /* ---------------- boot ---------------- */
  function fail(msg) {
    stage.innerHTML = '<div class="empty-state">' + esc(msg) + '</div>';
    document.querySelector('.reader-foot').style.display = 'none';
    if (hintEl) hintEl.style.display = 'none';
  }

  function boot(b) {
    book = b;
    if (!book.spreads || !book.spreads.length) return fail('这本书还没有内容。');

    document.title = book.title + ' · 翻页书';
    document.body.classList.remove('theme-dark', 'theme-light');
    document.body.classList.add(book.theme === 'light' ? 'theme-light' : 'theme-dark');
    nameEl.innerHTML = esc(book.title) + '<em>' + esc(book.subtitle || '') + '</em>';

    load();
    var pParam = parseInt(params.get('p'), 10);
    if (!isNaN(pParam)) {
      i = pParam - 1;
      j = (pParam - 1) * 2 + 1;
    }
    i = Math.max(0, Math.min(book.spreads.length - 1, i));
    j = Math.max(0, Math.min(flatPages().length - 1, j));

    buildDots();
    lastSingle = isSingle();
    applyMode();

    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    if (restartEl) restartEl.addEventListener('click', function (e) {
      e.preventDefault();
      goTo(0);
    });
    setupMusic(book.music);

    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if ((e.key === ' ' || e.key === 'Enter') && /^(button|a|input|textarea|select)$/.test(tag)) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault(); next();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault(); prev();
      }
    });

    document.querySelector('.stage-wrap').addEventListener('click', function (e) {
      var rect = stage.getBoundingClientRect();
      var x = e.clientX;
      if (isSingle()) {
        if (x < rect.left + rect.width * 0.33) prev(); else next();
      } else if (x < rect.left + rect.width / 2) {
        prev();
      } else {
        next();
      }
    });

    window.addEventListener('resize', onResize);

    if (hintEl) {
      setTimeout(function () { hintEl.style.opacity = '0'; }, 4200);
    }
  }

  if (!bookId) {
    stage.innerHTML = '<div class="empty-state">从书架选一本开始读。' +
      '<br><br><a href="index.html" style="color:var(--accent);border-bottom:1px solid currentColor">← 回到书架</a></div>';
    var footEl = document.querySelector('.reader-foot');
    if (footEl) footEl.style.display = 'none';
    if (hintEl) hintEl.style.display = 'none';
    if (restartEl) restartEl.style.display = 'none';
    nameEl.textContent = 'wwdd 的电子相册';
    return;
  }

  var script = document.createElement('script');
  script.src = 'books/' + bookId + '/book.js';
  script.onload = function () {
    if (window.BOOK) boot(window.BOOK);
    else fail('这本书还没有内容。');
  };
  script.onerror = function () {
    fail('找不到这本书：' + bookId);
  };
  document.head.appendChild(script);
})();
