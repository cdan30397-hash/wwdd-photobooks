(function () {
  const shelf = document.getElementById('shelf');
  const countEl = document.getElementById('count');
  const books = window.BOOKS || [];

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  countEl.textContent = books.length ? `${books.length} 本` : '空书架';

  books.forEach((b) => {
    const cover = b.cover || {};
    const tone = cover.tone || 'dusk';
    const n = Array.isArray(b.spreads) ? b.spreads.length : (b.spreads || 0);
    const bg = cover.image
      ? `style="background-image:linear-gradient(180deg,rgba(8,8,10,.15),rgba(8,8,10,.72)),url('${esc(cover.image)}');background-size:cover;background-position:center"`
      : `data-tone="${esc(tone)}"`;

    const a = document.createElement('a');
    a.className = 'book';
    a.href = `book.html?id=${encodeURIComponent(b.id)}`;
    a.innerHTML = `
      <div class="book__cover" ${bg}>
        <div class="grain"></div>
        <div class="book__inner">
          <div class="book__kicker">${esc(cover.kicker || b.subtitle || '')}</div>
          <h3 class="book__title">${esc(b.title)}</h3>
          <div class="book__foot">
            <span>${esc(b.subtitle || '')}</span>
            <span>${n} 跨页</span>
          </div>
        </div>
      </div>
      <div class="book__meta">
        <strong>${esc(b.title)}</strong>
        <span>${esc(b.meta || '')}</span>
      </div>`;
    shelf.appendChild(a);
  });

  const add = document.createElement('div');
  add.className = 'book book--new';
  add.innerHTML = `
    <div class="book__cover"><span class="plus">＋</span></div>
    <div class="hint">新书 · 放进 trips/</div>`;
  shelf.appendChild(add);
})();
