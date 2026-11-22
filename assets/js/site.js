(() => {
  const P = window.SS_PROJECTS;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Startseite: Raster ---------- */
  const grid = document.querySelector('[data-grid]');
  if (grid) {
    grid.innerHTML = P.map((p) => `
      <li data-tag="${p.tag}">
        <a class="card" href="project.html?id=${p.id}">
          <span class="card-img"><img src="${p.cover}" alt="${esc(p.title)}" loading="lazy"></span>
          <span class="card-title">${esc(p.title)}</span>
          <span class="card-meta">${esc(p.kind)} · ${esc(p.date)}</span>
        </a>
      </li>`).join('');

    document.querySelectorAll('[data-filter]').forEach((btn) => btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach((b) => b.classList.toggle('is-on', b === btn));
      const f = btn.dataset.filter;
      grid.querySelectorAll('li').forEach((li) => { li.hidden = f !== 'alle' && li.dataset.tag !== f; });
    }));
  }

  /* ---------- Projektseite ---------- */
  const root = document.querySelector('[data-project]');
  if (root) {
    const id = new URLSearchParams(location.search).get('id');
    const i = Math.max(0, P.findIndex((p) => p.id === id));
    const p = P[i];
    const next = P[(i + 1) % P.length];
    document.title = `${p.title} — ss.studios`;

    const img = (src, n) => `<img src="${src}" alt="${esc(p.title)}, Bild ${n}" loading="lazy">`;
    let media = '';
    if (p.video) media += `<video class="film" src="${p.video}" poster="${p.cover}" controls playsinline preload="none"></video>`;
    if (p.compare) {
      media += `<div class="pair">${p.compare.map(([a, b, label]) => `
        <figure>
          <div class="compare">
            <img src="${a}" alt="${esc(label)}, vorher">
            <div class="after"><img src="${b}" alt="${esc(label)}, nachher"></div>
            <span class="handle" aria-hidden="true"></span>
            <input type="range" min="0" max="100" value="50" aria-label="Vorher und nachher vergleichen: ${esc(label)}">
          </div>
          <figcaption><span>Vorher</span><span>${esc(label)}</span><span>Nachher</span></figcaption>
        </figure>`).join('')}</div>`;
    }
    if (p.images.length) {
      const cls = p.archive ? 'pics is-archive' : p.strips ? 'pics is-strips' : p.images.length > 1 ? 'pics is-two' : 'pics';
      media += `<div class="${cls}">${p.images.map((s, n) => img(s, n + 1)).join('')}</div>`;
    }
    if (p.extra) media += `<h2 class="sub">${esc(p.extra.title)}</h2><div class="pics is-two">${p.extra.images.map((s, n) => img(s, n + 1)).join('')}</div>`;

    root.innerHTML = `
      <a class="back" href="index.html#arbeiten">← Alle Arbeiten</a>
      <h1 class="p-title">${esc(p.title)}</h1>
      <dl class="p-meta">
        <div><dt>Kategorie</dt><dd>${esc(p.kind)}</dd></div>
        <div><dt>Datum</dt><dd>${esc(p.date)}</dd></div>
        <div><dt>Ort</dt><dd>${esc(p.place)}</dd></div>
      </dl>
      <div class="p-text">${p.text.map((t) => `<p>${esc(t)}</p>`).join('')}
        ${p.doc ? `<p><a class="link" href="${p.doc}" target="_blank" rel="noopener">Diplom der Projektwoche ansehen ↗</a></p>` : ''}
      </div>
      ${media}
      <a class="next" href="project.html?id=${next.id}"><span>Nächste Arbeit</span>${esc(next.title)} →</a>`;

    root.querySelectorAll('.compare').forEach((c) => {
      const r = c.querySelector('input');
      r.addEventListener('input', () => c.style.setProperty('--pos', `${r.value}%`));
    });
  }
})();
