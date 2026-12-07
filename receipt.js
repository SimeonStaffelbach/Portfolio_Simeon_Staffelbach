// Portfolio als Kassenbon: Der Bon wird beim Scrollen Zeile für Zeile aus dem Drucker "gedruckt".
// Klick auf eine Zeile druckt die Details darunter; Bilder werden wie beim Thermodrucker gerastert.
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !location.search.includes('motion');
  const paper = document.querySelector('[data-paper]');
  const printer = document.querySelector('.printer');
  const hint = document.querySelector('[data-hint]');

  // Datum von heute
  const d = new Date();
  document.querySelectorAll('[data-date]').forEach((el) => {
    el.textContent = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
  });

  // Strichcodes (immer gleich, damit sie nicht bei jedem Laden springen)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  document.querySelectorAll('[data-barcode]').forEach((bc) => {
    let html = '';
    for (let i = 0; i < 64; i++) {
      const w = 1 + Math.floor(rnd() * 4);
      const gap = 1 + Math.floor(rnd() * 3);
      html += `<span style="width:${w}px;margin-right:${gap}px"></span>`;
    }
    bc.innerHTML = html;
    bc.style.justifyContent = 'center';
  });

  /* ---------- Thermodruck: Bild in schwarz-weisse Punkte rastern (Atkinson-Dithering) ---------- */
  function thermal(img) {
    if (img.dataset.done) return;
    const run = () => {
      const W = 240;
      const H = Math.round(W * img.naturalHeight / img.naturalWidth);
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, W, H);
      const id = g.getImageData(0, 0, W, H);
      const px = id.data;
      const L = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) {
        const l = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
        L[i] = Math.min(1, Math.max(0, (l - 0.5) * 1.25 + 0.55)); // etwas mehr Kontrast
      }
      const spread = (x, y, e) => { if (x >= 0 && x < W && y < H) L[y * W + x] += e; };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, v = L[i] < 0.5 ? 0 : 1, e = (L[i] - v) / 8;
        L[i] = v;
        spread(x + 1, y, e); spread(x + 2, y, e); spread(x - 1, y + 1, e); spread(x, y + 1, e); spread(x + 1, y + 1, e); spread(x, y + 2, e);
      }
      for (let i = 0; i < W * H; i++) {
        const v = L[i] ? 251 : 22;
        px[i * 4] = v; px[i * 4 + 1] = v - (L[i] ? 1 : 0); px[i * 4 + 2] = v - (L[i] ? 5 : 0); px[i * 4 + 3] = 255;
      }
      g.putImageData(id, 0, 0);
      c.className = img.className;
      c.setAttribute('role', 'img');
      c.setAttribute('aria-label', img.alt);
      img.replaceWith(c);
    };
    img.dataset.done = '1';
    if (img.complete && img.naturalWidth) run(); else img.addEventListener('load', run, { once: true });
  }

  /* ---------- Klick auf eine Zeile: Details ausdrucken ---------- */
  document.querySelectorAll('.item-row').forEach((btn) => {
    const det = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      det.hidden = !open;
      if (!open) return;
      det.querySelectorAll('img.thermal').forEach((im) => { im.loading = 'eager'; thermal(im); });
      [...det.children].forEach((el, k) => el.style.setProperty('--k', k));
      det.classList.remove('is-printing'); void det.offsetWidth; det.classList.add('is-printing');
      // neu gedruckter Teil soll sofort sichtbar sein
      cut = Math.max(cut, det.offsetTop + det.offsetHeight + 40);
    });
  });

  /* ---------- Drucken beim Scrollen ---------- */
  // Sichtbare Papierlänge folgt dem Scrollen: Was oberhalb von ~80 % der Fensterhöhe liegt, ist gedruckt.
  // Der Drucker schiebt das Papier in Zeilen-Schritten nach, nie schneller als ~1100 px/s.
  const STEP = 6;
  let cut = 0, last = performance.now();
  const full = () => paper.scrollHeight;
  const target = () => {
    const top = paper.getBoundingClientRect().top;
    return Math.min(full(), Math.max(innerHeight * 0.8 - top, 140));
  };
  if (reduced) cut = full();

  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const goal = reduced ? full() : target();
    if (cut < goal) cut = Math.min(goal, cut + Math.max(STEP, 1100 * dt));
    const shown = Math.min(full(), Math.ceil(cut / STEP) * STEP);
    paper.style.setProperty('--cut', `${shown}px`);
    printer.classList.toggle('is-printing', !reduced && goal - cut > 2);
    hint.classList.toggle('is-done', shown >= full() - 2 || scrollY > 200);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
})();
