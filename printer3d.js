// Simeon Staffelbach — Portfolio als 3D-Bondrucker.
// Beim Scrollen druckt der Drucker den Bon aus. Das Papier steigt aus dem Schlitz, rollt sich
// nach hinten über den Drucker, und die Kamera fährt mit der Lesestelle mit (auch über die Rundung).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Das Drucken folgt dem Scrollen (vom Besucher gesteuert) und läuft deshalb immer.
// Bei «weniger Bewegung» fallen nur die zusätzlichen Wackler weg; ?still zeigt den fertigen Bon ohne Animation.
const reduced = location.search.includes('still');
const calm = reduced || (matchMedia('(prefers-reduced-motion: reduce)').matches && !location.search.includes('motion'));
const $ = (s) => document.querySelector(s);

/* ---------------------------------------------------------------- Inhalt */
const today = (() => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; })();

const B = (n) => `img/bon/${n}.jpg`; // verkleinerte Bilder für den Bon (Originale in img/)
const FOTOS = ['p1010146', 'dsc03718', 'dsc03721', 'dsc03722', 'dsc03734', 'dsc03738', 'dsc03740', 'dsc03747', 'dsc03765', 'dsc03772', 'dsc03783', 'dsc04779',
  'dsc04786', 'dsc04787', 'dsc04796', 'dsc04802', 'dsc04819', 'dsc05130', 'p1010003', 'p1010005', 'p1010008', 'p1010018', 'p1010022', 'p1010022_2',
  'p1010026', 'p1010029_2', 'p1010031', 'p1010034', 'p1010041', 'p1010042', 'p1010048_2', 'p1010050', 'p1010051', 'p1010052', 'p1010053_2', 'p1010054',
  'p1010056', 'p1010073', 'p1010075', 'p1010079', 'p1010097-2', 'p1010110-2', 'p1010113', 'p1010127', 'p1010138', 'p1010147', 'p1010158', 'dsc03695'].map((n) => B(`2024-26-${n}`));
const SHOOT = ['_48b5171', '_48b5238', '_48b5313', '_48b5359', '_48b5434', '_48b5473', '_48b5497', '_48b5566', '_48b5659', '19.9.26_drei-punkt-licht'].map((n) => B(`16.09.2026-${n}`));

// Jeder Abschnitt: Titelzeile, Text, Bilder/Video. "ink" ist die Farbe, die beim Darüberfahren sichtbar wird.
const ITEMS = [
  {
    no: '001', name: 'Über mich', qty: '15', ink: '#c2410c', sub: ['Bern · Lehre als Mediamatiker'],
    media: [{ cols: 1, ratio: 1.25, srcs: [B('hero-portrait-ruhig')] }],
    text: [
      'Ich bin Simeon Staffelbach, 15 Jahre alt, komme aus Bern und mache eine Lehre als Mediamatiker. Ich spezialisiere mich auf Videografie, Fotografie und Digital Art.',
      'Die kreative Arbeit mit digitalen Medien begleitet mich schon seit meiner Kindheit. Durch meine Lehre kann ich meine Interessen verbinden, eigene Ideen entwickeln und immer wieder Neues lernen.',
      'Skills: Videografie, Fotografie, Videoschnitt / DaVinci Resolve, Digitaldesign, Adobe-Software, Canva, Grundwissen im Coding, Grundwissen in Blender und 3D.',
      'Meine Stärken: Teamarbeit, Zielstrebigkeit, Selbstständigkeit und Kreativität.',
    ],
  },
  {
    no: '002', name: 'Portrait Shooting', short: 'Portraits', qty: '11', ink: '#b91c1c', sub: ['Fotografie · 16.09.2026'],
    text: [
      'Wir konnten mit Blitz und Licht experimentieren und dabei verschiedene Einstellungen ausprobieren. Unser Ziel war es, komplett unterschiedliche Porträts zu erstellen, die jeweils eine andere Stimmung und Wirkung vermitteln.',
      'Dabei konnten wir sehen, wie stark Licht und Schatten die Wirkung eines Bildes verändern können.',
    ],
    media: [{ cols: 1, ratio: 0.725, srcs: [B('16.09.2026-16.9.26_portrait_simeon')] }, { cols: 2, ratio: 0.667, srcs: SHOOT }],
  },
  {
    no: '003', name: 'Behind the Scenes', short: 'Behind the Scenes', qty: '4', ink: '#7c3aed', sub: ['Making-of · 16.09.2026'],
    text: ['Zwischen Licht, Vorhang und Kamera entsteht das Bild. Diese Serie zeigt die Momente hinter dem Portrait Shooting und den Prozess, der sonst ausserhalb des Rahmens bleibt.'],
    media: [{ cols: 2, ratio: 1.333, srcs: ['img_6875', 'img_6873', 'img_6867', 'img_6865'].map((n) => B(`behind-the-scens-${n}`)), caps: ['Das Licht findet ein Gesicht', 'Warten am Rand', 'Das Set wird zum Raum', 'Vor dem Auslösen'] }],
  },
  {
    no: '004', name: 'Projektarbeit 9. Klasse', short: 'Projektarbeit 9. Kl.', qty: '1', ink: '#0f766e', sub: ['Video · Mosaikschule Munzinger'],
    text: [
      'Ich und ein Kollege von mir hatten in der 9. Klasse an der Mosaikschule Munzinger die Möglichkeit, jeden Mittwoch während vier Lektionen ein Projekt nach eigener Wahl zu machen.',
      'Wir entschieden uns dafür, eine Wanderung zu planen und diese anschliessend mit der Kamera zu dokumentieren.',
    ],
    media: [{ cols: 1, ratio: 0.5625, srcs: [B('web-wanderung-poster')], video: 'img/bon/projektarbeit-9-klasse.mp4', caps: ['▶ Video antippen · 4:38'] }],
    text2: [
      'Die Wanderung haben wir über mehrere Lektionen hinweg geplant und vorbereitet. Während der Wanderung hielten wir den Prozess mit der Kamera fest.',
      'Dabei konnte ich zum ersten Mal mit DaVinci Resolve arbeiten und das Material selbst schneiden. Zum Abschluss entstand ein Video zusammen mit einem Flyer und einer Präsentation.',
    ],
  },
  {
    no: '005', name: 'Flyer Evolution', qty: '2', ink: '#1d4ed8', sub: ['Grafikdesign · 15-Minuten-Challenge'],
    text: ['Ich hatte im Unterricht Zeit, diese beiden Flyer zu erstellen, und habe mir zur Aufgabe gemacht, beide in jeweils 15 Minuten so gut wie möglich zu verbessern, da das Design etwas unspannend wirkte.'],
    media: [{
      cols: 2, ratio: 1.41,
      srcs: ['old-gleichberaechtigung-und-soziale-gerechtigkeit', 'new-gleichberaechtigung-und-soziale-gerechtigkeit.new', 'old-klimawandel-und-seine-auswirkungen', 'new-klimawandel-und-seine-auswirkungen.new'].map((n) => B(`03.09.2026-${n}`)),
      caps: ['Alt · 26.08.', 'Neu · 15 min', 'Alt · 26.08.', 'Neu · 15 min'],
    }],
  },
  {
    no: '006', name: 'Flyer', qty: '6', ink: '#be185d', sub: ['Grafikdesign · Adobe & Canva'],
    text: ['Sechs Flyer, gestaltet mit Adobe-Software und Canva.'],
    media: [{ cols: 3, ratio: 1.41, srcs: ['patagonia', 'peace', 'let-it-happen', 'happyness', 'getting-older', 'noser-roulett'].map((n) => B(`flyer-${n}`)) }],
  },
  {
    no: '007', name: 'Fotografien', qty: '48', ink: '#15803d', sub: ['Gesammelte Momente 2024–26'],
    text: [
      'Fotografie ist für mich eine Möglichkeit, besondere Momente festzuhalten. Hier habe ich einige meiner Bilder gesammelt, die über die Zeit entstanden sind.',
      'Manche sind geplant, andere sind einfach spontan entstanden. Gerade diese Mischung macht die Sammlung für mich besonders.',
    ],
    media: [{ cols: 4, ratio: 1, srcs: FOTOS }],
  },
  { no: '008', name: 'Kontakt', qty: '', ink: '#a16207', sub: ['simi.staffbach@gmail.com', '+41 78 267 29 19'], text: ['Schreib mir für Fotos, Videos oder Design.'], contact: true },
];
ITEMS.forEach((it) => { it.imgs = (it.media || []).flatMap((m) => m.srcs).slice(0, 6); });

// Tastatur / Screenreader: Inhaltsverzeichnis als echte Buttons (druckt bis zum Abschnitt)
const srList = $('[data-sr-list]');
ITEMS.forEach((it) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = `${it.no} ${it.name}`;
  b.addEventListener('click', () => jumpTo(it));
  li.append(b); srList.append(li);
});

/* ---------------------------------------------------------------- Ton */
const sfx = {
  // Druckgeräusch aus einer echten Bondrucker-Aufnahme: Anlaufen, gleichmässiges Drucken (Schleife), Auslaufen, Abschneiden
  ctx: null, buf: {}, on: false, loopSrc: null, loopGain: null, running: false, idle: 0,
  files: { start: 'printer-start.mp3', loop: 'printer-loop.wav', stop: 'printer-stop.mp3', cut: 'printer-cut.mp3', beep: 'beep.mp3', click: 'click.mp3' },
  async enable() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      await Promise.all(Object.entries(this.files).map(async ([n, f]) => {
        try { const r = await fetch(`assets/sfx/${f}`); this.buf[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch { /* ohne diesen Ton */ }
      }));
      this.loopGain = this.ctx.createGain(); this.loopGain.gain.value = 0; this.loopGain.connect(this.ctx.destination);
      if (this.buf.loop) { const l = this.ctx.createBufferSource(); l.buffer = this.buf.loop; l.loop = true; l.connect(this.loopGain); l.start(); this.loopSrc = l; }
    }
    await this.ctx.resume();
    this.on = true;
  },
  disable() { this.on = false; this.running = false; this.ctx?.suspend(); },
  feeding(level) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    if (level > 0) {
      this.idle = 0;
      if (!this.running) { this.running = true; this.play('start', 0.9); this.loopGain.gain.setTargetAtTime(0.85 * level, t + 0.22, 0.06); }
      else this.loopGain.gain.setTargetAtTime(0.85 * level, t, 0.05);
      // schneller vorschieben = Motor dreht etwas höher
      this.loopSrc?.playbackRate.setTargetAtTime(0.92 + 0.16 * level, t, 0.1);
    } else if (this.running && ++this.idle > 6) { // kurze Aussetzer überbrücken
      this.running = false;
      this.loopGain.gain.setTargetAtTime(0, t, 0.035);
      this.play('stop', 0.7);
    }
  },
  play(n, vol = 1) {
    if (!this.on || !this.buf[n]) return;
    const s = this.ctx.createBufferSource(); const g = this.ctx.createGain();
    s.buffer = this.buf[n]; g.gain.value = vol; s.connect(g).connect(this.ctx.destination); s.start();
  },
};
const soundBtn = $('[data-sound]');
soundBtn.addEventListener('click', async () => {
  if (sfx.on) { sfx.disable(); } else { await sfx.enable(); sfx.play('beep', 0.5); }
  soundBtn.setAttribute('aria-pressed', String(sfx.on));
  soundBtn.textContent = sfx.on ? 'Ton: an' : 'Ton: aus';
});

/* ---------------------------------------------------------------- Bon als Bild (Canvas-Textur) */
const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

// Bild wie beim Thermodrucker in schwarze Punkte rastern (Atkinson-Dithering), mittig zugeschnitten
function thermal(img, w, h, dot = 2) {
  const W = Math.round(w / dot), H = Math.round(h / dot);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  const r = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const sw = W / r, sh = H / r;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, W, H);
  const id = g.getImageData(0, 0, W, H); const px = id.data; const L = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const l = (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
    L[i] = Math.min(1, Math.max(0, (l - 0.5) * 1.3 + 0.56));
  }
  const spread = (x, y, e) => { if (x >= 0 && x < W && y < H) L[y * W + x] += e; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = L[i] < 0.5 ? 0 : 1, e = (L[i] - v) / 8; L[i] = v;
    spread(x + 1, y, e); spread(x + 2, y, e); spread(x - 1, y + 1, e); spread(x, y + 1, e); spread(x + 1, y + 1, e); spread(x, y + 2, e);
  }
  for (let i = 0; i < W * H; i++) { const k = L[i] ? 0 : 255; px[i * 4] = 24; px[i * 4 + 1] = 22; px[i * 4 + 2] = 20; px[i * 4 + 3] = k; }
  g.putImageData(id, 0, 0);
  return c;
}

const PAPER = '#fbfaf5', INK = '#1a1917', MUTE = '#77736b';
const CW = 900, PAD = 62, INNER = CW - PAD * 2;
const MONO = '"Courier Prime", "Courier New", monospace', PIXEL = 'Silkscreen, "Courier New", monospace';
const measure = document.createElement('canvas').getContext('2d');

function barcode(g, x, y, w, h, seed) {
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let cx = x;
  while (cx < x + w) { const bw = 2 + Math.floor(rnd() * 6); if (cx + bw > x + w) break; g.fillRect(cx, y, bw, h); cx += bw + 2 + Math.floor(rnd() * 6); }
}
function dash(g, y) { for (let x = PAD; x < CW - PAD; x += 26) g.fillRect(x, y, 15, 4); }
function zigzag(g, H) {
  // Papierform mit gezacktem Abriss oben und unten
  const t = 14, step = 28;
  g.beginPath(); g.moveTo(0, t);
  for (let x = 0; x < CW; x += step) { g.lineTo(x + step / 2, 0); g.lineTo(x + step, t); }
  g.lineTo(CW, H - t);
  for (let x = CW; x > 0; x -= step) { g.lineTo(x - step / 2, H); g.lineTo(x - step, H - t); }
  g.closePath(); g.fillStyle = PAPER; g.fill();
  g.clip(); // alles Weitere bleibt auf dem Papier
}
const seeded = (n) => { let s0 = n; return () => (s0 = (s0 * 16807) % 2147483647) / 2147483647; };
// Papier: vergilbte Flecken, Fasern, Körnung, Knicke
function paperBase(g, H) {
  const r = seeded(11);
  for (let i = 0; i < 14 + H / 260; i++) {
    const x = r() * CW, y = r() * H, rad = 80 + r() * 320;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, r() < 0.7 ? 'rgba(170,140,80,0.12)' : 'rgba(110,105,95,0.09)'); gr.addColorStop(1, 'rgba(170,140,80,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineWidth = 1;
  for (let i = 0; i < H * 1.4; i++) {
    const x = r() * CW, y = r() * H, a = r() * Math.PI, l = 3 + r() * 11;
    g.strokeStyle = r() < 0.55 ? 'rgba(60,50,35,0.12)' : 'rgba(255,255,255,0.55)';
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < H * 3; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.45)'; g.fillRect(r() * CW, r() * H, 2, 2); }
  // dunklere, abgegriffene Ränder
  [[0, 1], [CW, -1]].forEach(([x, d]) => {
    const gr = g.createLinearGradient(x, 0, x + d * 46, 0);
    gr.addColorStop(0, 'rgba(120,100,70,0.16)'); gr.addColorStop(1, 'rgba(120,100,70,0)');
    g.fillStyle = gr; g.fillRect(Math.min(x, x + d * 46), 0, 46, H);
  });
  for (let i = 0; i < 6 + H / 900; i++) {
    const y = r() * H, tilt = (r() - 0.5) * 60;
    g.lineWidth = 2; g.strokeStyle = 'rgba(80,70,55,0.09)';
    g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y + tilt); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.beginPath(); g.moveTo(0, y + 2.5); g.lineTo(CW, y + tilt + 2.5); g.stroke();
  }
}
// Druckkopf: helle Streifen, schwache Stellen, Aussetzer; dazu ein paar Tintenkleckse
function inkWear(g, H) {
  const r = seeded(23);
  g.fillStyle = INK;
  for (let i = 0; i < 14 + H / 450; i++) {
    const x = r() * CW, y = r() * H, rx = 2 + r() * 7, ry = 2 + r() * 5;
    g.globalAlpha = 0.25 + r() * 0.45; g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill();
    if (r() < 0.5) { g.globalAlpha = 0.12; g.beginPath(); g.ellipse(x + 6, y + 3, rx * 3, ry * 1.4, r() * 3, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 7; i++) { g.globalAlpha = 0.3 + r() * 0.45; g.fillRect(PAD + r() * INNER, 0, 1 + r() * 2.5, H); }
  for (let i = 0; i < H / 300; i++) {
    const y = r() * H, h = 30 + r() * 220;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    const a = 0.15 + r() * 0.3;
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = 1; g.fillStyle = gr; g.fillRect(0, y, CW, h);
  }
  g.fillStyle = '#000';
  for (let i = 0; i < H * 1.2; i++) { g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * CW, r() * H, 1 + r() * 2, 1 + r() * 2); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

function wrapLines(s, font, w) {
  measure.font = font;
  const out = []; let line = '';
  s.split(' ').forEach((word) => {
    const t = line ? `${line} ${word}` : word;
    if (measure.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
  });
  if (line) out.push(line);
  return out;
}
// Bild mittig zugeschnitten in Farbe zeichnen
function cover(g, img, x, y, w, h) {
  const r = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / r, sh = h / r;
  g.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h);
}
function playMark(g, cx, cy, ink) {
  g.fillStyle = PAPER; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.fill();
  g.fillStyle = ink; g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fill();
  g.fillStyle = PAPER; g.beginPath(); g.moveTo(cx - 13, cy - 20); g.lineTo(cx + 21, cy); g.lineTo(cx - 13, cy + 20); g.closePath(); g.fill();
}

// zeichnet den Bon; color = Farbfassung (Bilder farbig, Text in der Abschnittsfarbe). g = null misst nur.
function layout(g, pics, color) {
  const rows = [], els = [];
  let y = 70;
  const txt = (s, size, opt = {}) => {
    if (!g) return;
    g.font = `${opt.w || 400} ${size}px ${opt.f || MONO}`; g.fillStyle = opt.c || INK;
    g.textAlign = opt.a || 'center'; g.textBaseline = 'alphabetic';
    g.fillText(s, opt.x ?? CW / 2, y);
  };
  if (g) g.fillStyle = INK;
  if (g) barcode(g, PAD + 20, y, INNER - 40, 44, 7);
  y += 44 + 70;
  let ts = 150;
  measure.font = `700 ${ts}px ${PIXEL}`; ts = Math.min(150, ts * INNER / measure.measureText('PORTFOLIO').width);
  y += ts * 0.78; txt('PORTFOLIO', ts, { w: 700, f: PIXEL }); y += 30;
  if (g) g.fillRect(PAD, y, INNER, 16);
  y += 16 + 58;
  ['BELEG №001', `DATUM ${today}`, 'KASSIER: SIMEON STAFFELBACH', 'TERMINAL: BERN 01'].forEach((t) => { txt(t, 30); y += 42; });
  y += 4; if (g) { g.fillStyle = INK; dash(g, y); } y += 52;
  txt('Fotografie · Film · Design', 32); y += 44;
  txt('Danke, dass du hier bist.', 32); y += 30;
  if (g) dash(g, y); y += 56;
  // Inhaltsverzeichnis: antippen, und der Drucker druckt bis dorthin
  txt('INHALT', 30, { a: 'left', x: PAD, w: 700 }); txt('↓ ANTIPPEN', 22, { a: 'right', x: CW - PAD, c: MUTE }); y += 14;
  ITEMS.forEach((it) => {
    const top = y + 6; y += 46;
    const ink = color ? it.ink : INK;
    if (g) {
      g.font = `400 32px ${MONO}`; g.fillStyle = ink; g.textAlign = 'left';
      const left = `${it.no}  ${it.name.toUpperCase()}`;
      g.fillText(left, PAD, y);
      g.textAlign = 'right'; g.fillText('→', CW - PAD, y);
      const a = PAD + g.measureText(left).width + 14, b = CW - PAD - 40;
      for (let x = a; x < b; x += 14) g.fillRect(x, y - 8, 4, 4);
    }
    els.push({ kind: 'toc', it, x0: PAD - 8, y0: top, x1: CW - PAD + 8, y1: y + 14 });
  });
  y += 34; if (g) { g.fillStyle = INK; dash(g, y); } y += 56;
  txt('ART.  BEZEICHNUNG', 24, { a: 'left', x: PAD, c: MUTE }); txt('STK', 24, { a: 'right', x: CW - PAD, c: MUTE }); y += 34;

  const para = (list, it) => {
    const font = `400 29px ${MONO}`;
    list.forEach((t) => {
      const lines = wrapLines(t, font, INNER - 8);
      const top = y + 6;
      lines.forEach((l) => { y += 40; txt(l, 29, { a: 'left', x: PAD + 4, c: color ? it.ink : INK }); });
      y += 16;
      els.push({ kind: 'text', it, x0: PAD - 6, y0: top, x1: CW - PAD + 6, y1: y });
    });
  };

  for (const it of ITEMS) {
    const top = y - 6; y += 44;
    const ink = color ? it.ink : INK;
    if (g) {
      g.font = `700 40px ${MONO}`; g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const left = `${it.no} ${(it.short || it.name).toUpperCase()}`;
      g.fillText(left, PAD, y);
      g.textAlign = 'right'; g.fillText(it.qty, CW - PAD, y);
      const a = PAD + g.measureText(left).width + 16;
      g.textAlign = 'left';
      const b = CW - PAD - (it.qty ? g.measureText(it.qty).width + 16 : 0);
      for (let x = a; x < b - 4; x += 15) { g.beginPath(); g.arc(x + 3, y - 9, 3, 0, 7); g.fill(); }
    }
    y += 10;
    it.sub.forEach((t) => { y += 34; txt(t, 28, { a: 'left', x: PAD + 4, c: color ? it.ink : MUTE }); });
    y += 14;
    const row = { it, y0: top, y1: y };
    rows.push(row);
    els.push({ kind: 'title', it, x0: 0, y0: top, x1: CW, y1: y });
    y += 10;
    para(it.text, it);
    (it.media || []).forEach((m) => {
      const n = m.cols, gap = 18;
      const w = n === 1 ? INNER : (INNER - gap * (n - 1)) / n;
      const h = w * m.ratio;
      y += 18;
      m.srcs.forEach((src, k) => {
        const cx = PAD + (k % n) * (w + gap);
        if (k && k % n === 0) y += h + (m.caps ? 44 : gap);
        const im = pics.get(src);
        if (g && im) {
          if (color) cover(g, im, cx, y, w, h);
          else { g.imageSmoothingEnabled = false; g.drawImage(thermal(im, w, h), cx, y, w, h); g.imageSmoothingEnabled = true; }
          if (m.video) playMark(g, cx + w / 2, y + h / 2, ink);
        }
        if (m.caps?.[k]) { const yy = y; y += h + 30; txt(m.caps[k], 22, { a: 'left', x: cx, c: color ? it.ink : MUTE }); y = yy; }
        els.push({ kind: m.video ? 'video' : 'img', it, src, video: m.video, x0: cx, y0: y, x1: cx + w, y1: y + h });
      });
      y += h + (m.caps ? 44 : 0);
    });
    if (it.text2) { y += 8; para(it.text2, it); }
    y += 30;
    row.end = y;
    y += 22;
  }

  if (g) { g.fillStyle = INK; dash(g, y); } y += 60;
  [['FOTOS', '48'], ['PORTRAITS', '11'], ['FLYER', '8'], ['FILME', '1']].forEach(([a, b]) => { txt(a, 32, { a: 'left', x: PAD }); txt(b, 32, { a: 'right', x: CW - PAD }); y += 44; });
  if (g) { g.fillStyle = INK; g.fillRect(PAD, y - 18, INNER, 4); g.fillRect(PAD, y - 8, INNER, 4); }
  y += 52;
  txt('TOTAL', 56, { a: 'left', x: PAD, w: 700 }); txt('1 SIMEON', 56, { a: 'right', x: CW - PAD, w: 700 }); y += 40;
  if (g) { g.fillStyle = INK; dash(g, y); } y += 66;
  txt('*** DANKE FÜR DEINEN BESUCH ***', 30, { w: 700 }); y += 44;
  txt('Bis bald in Bern.', 30); y += 44;
  txt('simi.staffbach@gmail.com', 28, { c: MUTE }); y += 36;
  if (g) { g.fillStyle = INK; barcode(g, PAD + 110, y, INNER - 220, 96, 31); }
  y += 96 + 44;
  txt('© 2026 SIMEON STAFFELBACH', 22, { c: MUTE }); y += 90;
  return { H: Math.ceil(y), rows, els };
}

async function buildReceipt(maxTex) {
  await Promise.all([document.fonts.load(`700 40px ${PIXEL}`), document.fonts.load(`400 30px ${MONO}`), document.fonts.load(`700 40px ${MONO}`)]).catch(() => {});
  const srcs = [...new Set(ITEMS.flatMap((it) => (it.media || []).flatMap((m) => m.srcs)))];
  const pics = new Map();
  (await Promise.all(srcs.map(loadImg))).forEach((im, k) => im && pics.set(srcs[k], im));
  const { H } = layout(null, pics, false);
  const sc = Math.min(1, maxTex / H);
  const make = (color) => {
    const c = document.createElement('canvas');
    c.width = Math.round(CW * sc); c.height = Math.round(H * sc);
    const g = c.getContext('2d');
    g.scale(sc, sc);
    zigzag(g, H);
    paperBase(g, H);
    // Druckbild auf eigener Ebene, dann mit leichtem Auslaufen aufs Papier
    const ink = document.createElement('canvas'); ink.width = c.width; ink.height = c.height;
    const gi = ink.getContext('2d'); gi.scale(sc, sc);
    const out = layout(gi, pics, color);
    inkWear(gi, H);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    // weiter Hof, dann ausgefranste Ränder (mehrfach leicht versetzt), dann der scharfe Druck
    g.globalAlpha = color ? 0.24 : 0.5; g.filter = `blur(${3.4 * sc}px)`; g.drawImage(ink, 0, 0);
    g.filter = `blur(${1.2 * sc}px)`; g.globalAlpha = color ? 0.12 : 0.2;
    [[1.4, 0.6], [-1.1, 1.2], [0.4, -1.3], [-0.8, -0.7]].forEach(([dx, dy]) => g.drawImage(ink, dx * sc, dy * sc));
    g.globalAlpha = 0.95; g.filter = `blur(${0.7 * sc}px)`; g.drawImage(ink, 0, 0);
    g.restore();
    return { c, out };
  };
  const mono = make(false), col = make(true);
  return { canvas: mono.c, colorCanvas: col.c, H, rows: mono.out.rows, els: mono.out.els };
}

/* ---------------------------------------------------------------- 3D */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('.stage'), antialias: true, powerPreference: 'high-performance' });
} catch {
  showFallback();
  throw new Error('WebGL nicht verfügbar');
}

function showFallback() {
  document.documentElement.classList.add('no-webgl');
  const f = $('[data-fallback]'); f.hidden = false;
  const ul = $('[data-fallback-list]');
  ITEMS.forEach((it) => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${it.no} ${it.name}</strong><span>${it.sub.join(' · ')}</span>`;
    ul.append(li);
  });
  $('[data-loader]').classList.add('is-done');
}

renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const BG = new THREE.Color('#e4e0d8');
scene.background = BG;
scene.fog = new THREE.Fog(BG, 1.4, 4.2);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
scene.environmentIntensity = 0.55;

const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.01, 20);

scene.add(new THREE.HemisphereLight('#fffaf0', '#b9b2a6', 0.7));
const sun = new THREE.DirectionalLight('#fff3e2', 2.4);
sun.position.set(0.5, 1.1, 0.7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -0.5, right: 0.5, top: 0.5, bottom: -0.5, near: 0.1, far: 3 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.002;
scene.add(sun);

// Ladentheke
const counter = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 8),
  new THREE.MeshStandardMaterial({ color: '#d6d1c7', roughness: 0.82, metalness: 0 }),
);
counter.rotation.x = -Math.PI / 2;
counter.receiveShadow = true;
scene.add(counter);

/* Papierbahn: aus der Krümmung entlang des Papiers aufgebaut (immer glatt, kein Zittern).
   Der Bon steigt leicht nach hinten geneigt aus dem Schlitz, kippt mit wachsender Länge (gefedert)
   über den Deckel, hängt hinten herunter, biegt weich auf den Tisch. Der Anfang rollt sich langsam ein. */
const PW = 0.079; // 80-mm-Bon
const PATH = { y0: 0.14, z0: 0.054 }; // Schlitz (wird beim Bau des Druckers gesetzt)
const FLOOR = 0.0012, PS = 0.002, LEAN = 0.12, BEND_A = 0.05, BEND_L = 0.25, TIP_L = 0.07;
let COLL = null, bN = 0, bY, bZ, bTh, bF;
const dyn = { fall: 0, fallV: 0, tip: 0, sway: 0, swayV: 0, t: 0, speed: 0 };
function allocPath(L) { const n = Math.ceil(L / PS) + 4; bY = new Float32Array(n); bZ = new Float32Array(n); bTh = new Float32Array(n); bF = new Float32Array(n); }
function buildPath(L) {
  bN = Math.min(bY.length - 1, Math.ceil(L / PS) + 1);
  let y = PATH.y0, z = PATH.z0, th = LEAN + dyn.sway, fs = -1;
  const turn = (Math.PI - LEAN) * dyn.fall + (1 - dyn.fall) * 0.3 * smooth(0.04, 0.12, L);
  for (let i = 0; i <= bN; i++) {
    const sd = i * PS;
    bY[i] = y; bZ[i] = z; bTh[i] = th; bF[i] = fs >= 0 ? clamp((sd - fs) / 0.03, 0, 1) : 0;
    let k = 0;
    if (sd > BEND_A && sd < BEND_A + BEND_L) k += turn * (2 / BEND_L) * Math.sin(Math.PI * (sd - BEND_A) / BEND_L) ** 2;
    const u = L - sd; // Abstand zum Bonanfang
    if (u < TIP_L) k += (fs >= 0 ? -1 : 1) * dyn.tip * (1 - u / TIP_L) ** 2 / 0.018;
    if (fs < 0 && th > 2.6 && y < FLOOR + 0.028) fs = sd;
    if (fs >= 0) { const f = sd - fs; if (f < 0.034) k -= (Math.PI / 2) * (2 / 0.034) * Math.sin(Math.PI * f / 0.034) ** 2; }
    th += k * PS;
    y += Math.cos(th) * PS; z -= Math.sin(th) * PS;
    if (y < FLOOR) y = FLOOR;
  }
  // Hängt der Bon zu nah am Gehäuse, wird der ganze Bogen über dem Deckel weich nach hinten geschoben
  // (statt die Stelle hart zu versetzen, was einen Knick gab)
  if (COLL) {
    let dz = 0;
    for (let i = 0; i <= bN; i++) if (bF[i] === 0 && bTh[i] > 1.6 && bY[i] < COLL.lidTop + 0.03) dz = Math.max(dz, bZ[i] - (COLL.zb - 0.005));
    if (dz > 0) for (let i = 0; i <= bN; i++) bZ[i] -= dz * smooth(BEND_A, BEND_A + BEND_L * 0.8, i * PS);
  }
  // Richtung aus den fertigen Punkten, damit Lage und Krümmung zusammenpassen
  for (let i = 0; i <= bN; i++) {
    const a = Math.max(0, i - 1), b = Math.min(bN, i + 1);
    let t = Math.atan2(-(bZ[b] - bZ[a]), bY[b] - bY[a]);
    if (i > 0) t += Math.round((bTh[i - 1] - t) / (2 * Math.PI)) * 2 * Math.PI; // ohne Sprung bei ±180°
    bTh[i] = t;
  }
}
// Punkt, Richtung (vom Schlitz weg) und Verdrehung an der Material-Stelle sm (ab Bonanfang)
let twOut = 0;
function ropeAt(sm, out, tan) {
  const f = clamp((fed - sm) / PS, 0, bN - 1.001), i = Math.floor(f), t = f - i;
  out.set(0, bY[i] + (bY[i + 1] - bY[i]) * t, bZ[i] + (bZ[i + 1] - bZ[i]) * t);
  const th = bTh[i] + (bTh[i + 1] - bTh[i]) * t;
  tan.set(0, Math.cos(th), -Math.sin(th));
  // leichte Verdrehung in der Luft, flach auf dem Tisch und am Gehäuse
  const amp = calm ? 0.06 : 0.06 + 0.035 * Math.sin(dyn.t * 0.6 + f * 0.01);
  twOut = amp * smooth(0, 40, f) * (1 - bF[i]) * (1 - smooth(1.7, 2.6, th));
}
const normalOf = (t, out) => out.set(0, -t.z, t.y); // = X × T, zeigt auf die bedruckte Seite

const NS = 420, NX = 6;
const geo = new THREE.BufferGeometry();
const pos = new Float32Array((NS + 1) * (NX + 1) * 3);
const uvs = new Float32Array((NS + 1) * (NX + 1) * 2);
const idx = [];
for (let i = 0; i < NS; i++) for (let j = 0; j < NX; j++) {
  const a = i * (NX + 1) + j, b = a + 1, c = a + NX + 1, d = c + 1;
  idx.push(a, c, b, b, c, d);
}
geo.setIndex(idx);
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2).setUsage(THREE.DynamicDrawUsage));

const MAXR = 16;
const U = {
  uColor: { value: null }, uSize: { value: new THREE.Vector2(CW, 1) },
  uR: { value: Array.from({ length: MAXR }, () => new THREE.Vector4(2, 2, 2, 2)) }, uW: { value: new Float32Array(MAXR) },
  uLensP: { value: new THREE.Vector2(-1, -1) }, uLensA: { value: 0 },
  uVid: { value: null }, uVidR: { value: new THREE.Vector4(2, 2, 2, 2) }, uVidA: { value: 0 },
};
const frontMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0, alphaTest: 0.5, side: THREE.FrontSide });
frontMat.onBeforeCompile = (sh) => {
  Object.assign(sh.uniforms, U);
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      #define MAXR ${MAXR}
      uniform sampler2D uColor, uVid; uniform vec2 uSize; uniform vec4 uR[MAXR]; uniform float uW[MAXR];
      uniform vec4 uVidR; uniform vec2 uLensP; uniform float uLensA, uVidA;
      bool inR(vec2 q, vec4 r) { return q.x >= r.x && q.x <= r.z && q.y <= r.y && q.y >= r.w; }
      vec3 colAt(vec2 q) {
        vec3 col = texture2D(uColor, q).rgb;
        if (uVidA > 0.0 && inR(q, uVidR)) {
          vec2 lv = vec2((q.x - uVidR.x) / (uVidR.z - uVidR.x), (q.y - uVidR.w) / (uVidR.y - uVidR.w));
          col = mix(col, texture2D(uVid, lv).rgb, uVidA);
        }
        return col;
      }`)
    .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      vec2 q = vMapUv; float m = 0.0;
      // Klick: Farbe wischt weich von oben nach unten ins Bild
      for (int i = 0; i < MAXR; i++) {
        vec4 r = uR[i];
        if (inR(q, r)) {
          float ly = (r.y - q.y) / max(r.y - r.w, 1e-6);
          float w = uW[i] * 1.3;
          m = max(m, 1.0 - smoothstep(w - 0.3, w, ly));
        }
      }
      if (m > 0.001) diffuseColor.rgb = mix(diffuseColor.rgb, colAt(q), m);
      // Lupe: vergrössert und zeigt die Farbe, mit Metallrand und Schatten
      if (uLensA > 0.001) {
        float R = 125.0;
        vec2 dv = (q - uLensP) * uSize; float dl = length(dv);
        if (dl < R) {
          float rr = dl / R;
          vec2 q2 = uLensP + (q - uLensP) / (2.1 + 0.5 * (1.0 - rr * rr));
          vec3 lc = colAt(q2) * (1.0 - 0.22 * smoothstep(0.7, 1.0, rr));
          vec2 hp = dv / R - vec2(-0.38, 0.42);
          lc += vec3(0.22) * (1.0 - smoothstep(0.0, 0.32, length(hp * vec2(1.0, 1.6))));
          diffuseColor.rgb = mix(diffuseColor.rgb, lc, uLensA);
        } else if (dl < R + 9.0) {
          float t = (dl - R) / 9.0;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.55, 0.55, 0.57), vec3(0.08), t), uLensA);
        } else {
          diffuseColor.rgb *= 1.0 - 0.3 * uLensA * (1.0 - smoothstep(R + 9.0, R + 45.0, dl));
        }
      }
      #endif`);
};
const backMat = new THREE.MeshStandardMaterial({ color: '#efece4', roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.BackSide });
backMat.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuse;');
};
const paperBump = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const r = seeded(5);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2200; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.18)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  g.lineWidth = 1;
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, a = r() * Math.PI, l = 4 + r() * 14; g.strokeStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
})();
frontMat.bumpMap = paperBump; frontMat.bumpScale = 1.1; frontMat.roughness = 0.88;
backMat.bumpMap = paperBump; backMat.bumpScale = 1.1;
const paper = new THREE.Mesh(geo, frontMat);
const paperBack = new THREE.Mesh(geo, backMat);
paper.castShadow = true; paper.receiveShadow = true; paperBack.receiveShadow = true;
paper.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
paper.frustumCulled = paperBack.frustumCulled = false;
scene.add(paper, paperBack);

const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3();
let LC = 0.6; // Bonlänge in Metern (aus der Textur)
function updatePaper(fed) {
  for (let i = 0; i <= NS; i++) {
    const yc = (i / NS) * fed; // Abstand vom Bonanfang
    ropeAt(yc, P, T); normalOf(T, N);
    const c = Math.cos(twOut), sn = Math.sin(twOut);
    // quer wölbt sich das Papier ein wenig (auf dem Tisch flacher)
    const lift = clamp((P.y - FLOOR) / 0.02, 0.25, 1);
    for (let j = 0; j <= NX; j++) {
      const u = j / NX, x = (u - 0.5) * PW;
      const cup = (x / (PW / 2)) ** 2 * 0.0022 * lift;
      const k = (i * (NX + 1) + j);
      pos[k * 3] = x * c - cup * sn;
      pos[k * 3 + 1] = P.y + N.y * (x * sn + cup * c);
      pos[k * 3 + 2] = P.z + N.z * (x * sn + cup * c);
      uvs[k * 2] = u; uvs[k * 2 + 1] = 1 - yc / LC;
    }
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere(); // sonst trifft der Zeiger das wachsende Papier nicht
}

/* ---------------------------------------------------------------- Laden */
const printer = new THREE.Group();
scene.add(printer);
let rows = [], els = [], texH = 1;

/* Drucker: schwarzer Kasten mit runden Kanten, blauer Klappdeckel, Schlitz vorne oben.
   Abgenutzte Oberflächen: Texturelabs Metal 289 (Kasten) und Metal 293 (Deckel, Abreisskante, Sockel). */
const texLoader = new THREE.TextureLoader();
const loadTex = (src, srgb) => texLoader.loadAsync(src).then((t) => {
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
});
function buildPrinter(grime, worn) {
  // Form wie ein kompakter Bondrucker: kantiger, matt-schwarzer Kasten, blauer Deckel bündig hinten oben,
  // vorne ein schmaler schwarzer Steg, dazwischen der Papierausgang
  const W = 0.152, H = 0.122, D = 0.15, R = 0.006;
  const front = 0.03;                  // Tiefe des schwarzen Stegs vor dem Schlitz
  const lidD = D - front - 0.004;      // Deckel reicht von hinten bis zum Schlitz
  const lidH = 0.034;                  // Deckel zieht sich oben um die Seiten
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; printer.add(m); return m; };
  grime.repeat.set(0.8, 0.8);
  const bodyMat = new THREE.MeshStandardMaterial({ map: grime, color: '#6a625c', roughness: 0.82, roughnessMap: grime, bumpMap: grime, bumpScale: 0.25, metalness: 0.08 });
  // ein durchgehender Kasten; der Deckel sitzt hinten oben darüber
  add(new RoundedBoxGeometry(W, H, D, 4, R), bodyMat, 0, H / 2, 0);
  // Füsse
  const footMat = new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.9 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => add(new THREE.CylinderGeometry(0.007, 0.008, 0.003, 16), footMat, sx * (W / 2 - 0.014), 0.0015, sz * (D / 2 - 0.014)));
  // Blauer, leicht durchscheinender Deckel: Oberseite, Seiten und Rückseite oben
  const lidTex = worn.clone(); lidTex.needsUpdate = true; lidTex.repeat.set(0.5, 0.3);
  const lidMat = new THREE.MeshPhysicalMaterial({ color: '#4d86b5', map: lidTex, roughness: 0.3, roughnessMap: lidTex, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.35, transparent: true, opacity: 0.93 });
  const lidZ = -D / 2 + lidD / 2;
  add(new RoundedBoxGeometry(W + 0.0025, lidH, lidD + 0.0015, 4, R), lidMat, 0, H - lidH / 2 + 0.0012, lidZ - 0.0005);
  // dunkles Innenleben, damit der Deckel nicht hohl wirkt
  add(new THREE.BoxGeometry(W - 0.01, lidH - 0.006, lidD - 0.01), new THREE.MeshStandardMaterial({ color: '#0d1116', roughness: 0.9 }), 0, H - lidH / 2, lidZ);
  // Papierausgang zwischen Deckel und Steg, mit gezahnter Abreisskante am Steg
  const slotZ = D / 2 - front - 0.002;
  add(new THREE.BoxGeometry(W - 0.03, 0.002, 0.004), new THREE.MeshStandardMaterial({ color: '#030303', roughness: 1 }), 0, H + 0.0002, slotZ);
  const edgeTex = worn.clone(); edgeTex.needsUpdate = true; edgeTex.repeat.set(0.3, 0.05);
  add(new THREE.BoxGeometry(0.096, 0.0015, 0.003), new THREE.MeshStandardMaterial({ map: edgeTex, color: '#8a8a8a', metalness: 0.8, roughness: 0.45 }), 0, H + 0.0008, slotZ + 0.004);
  // Runder Knopf vorne unten links, mit hellem Ring
  const bx = -W / 2 + 0.03, by = 0.024;
  const ring = add(new THREE.TorusGeometry(0.0075, 0.0013, 12, 40), new THREE.MeshStandardMaterial({ color: '#d9dcdf', metalness: 0.6, roughness: 0.35 }), bx, by, D / 2 + 0.0004);
  ring.castShadow = false;
  add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.002, 32), new THREE.MeshStandardMaterial({ color: '#1e1c1b', roughness: 0.55 }), bx, by, D / 2).rotation.x = Math.PI / 2;
  add(new THREE.CircleGeometry(0.0022, 24), new THREE.MeshStandardMaterial({ color: '#cfd2d4', roughness: 0.5 }), bx, by, D / 2 + 0.0012);
  // Schriftzug oben links, weiss
  const c = document.createElement('canvas'); c.width = 640; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f2ee'; g.font = '700 64px "Silkscreen", "Courier New", monospace'; g.textBaseline = 'middle';
  g.fillText('S/MEON 80', 6, 66);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 500; i++) { g.globalAlpha = Math.random() * 0.6; g.fillRect(Math.random() * 640, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 2); }
  const label = new THREE.CanvasTexture(c); label.colorSpace = THREE.SRGBColorSpace;
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.012), new THREE.MeshStandardMaterial({ map: label, transparent: true, roughness: 0.6 }));
  lab.position.set(-W / 2 + 0.012 + 0.03, H - lidH - 0.014, D / 2 + 0.0005);
  printer.add(lab);
  PATH.y0 = H - 0.001; PATH.z0 = slotZ;
  COLL = { zb: -D / 2, zf: D / 2, top: H, lidZ: slotZ, lidTop: H + 0.002 };
}

Promise.all([
  loadTex('assets/textures/texturelabs-metal-289.jpg', true),
  loadTex('assets/textures/texturelabs-metal-293.jpg', true),
  buildReceipt(Math.min(renderer.capabilities.maxTextureSize, 16384)),
]).then(([grime, worn, rec]) => {
  buildPrinter(grime, worn);
  printer.updateMatrixWorld(true);

  const tex = new THREE.CanvasTexture(rec.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  frontMat.map = tex; backMat.map = tex;
  const ctex = new THREE.CanvasTexture(rec.colorCanvas);
  ctex.colorSpace = THREE.SRGBColorSpace;
  ctex.anisotropy = tex.anisotropy;
  U.uColor.value = ctex;
  U.uSize.value.set(CW, rec.H);
  els = rec.els; els.forEach((e) => { e.w = 0; e.on = false; });
  paper.customDepthMaterial.map = tex;
  frontMat.needsUpdate = backMat.needsUpdate = true;
  rows = rec.rows; texH = rec.H;
  LC = (rec.H / CW) * PW;
  paperBump.repeat.set(3, LC / 0.026);
  allocPath(LC);
  $('.scroll-space').style.height = `${Math.round(clamp(LC * 1500, 1100, 6000))}vh`;
  ready = true;
  $('[data-loader]').classList.add('is-done');
}).catch((e) => { console.error(e); showFallback(); });

/* ---------------------------------------------------------------- Scroll → Druck + Kamera */
let ready = false;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const progress = () => clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 0, 1);

const MIN_FED = 0.045;
let fed = MIN_FED, printedDone = false, torn = false;
const cam = { p: new THREE.Vector3(0.35, 0.32, 0.62), t: new THREE.Vector3(0, 0.15, 0), up: new THREE.Vector3(0, 1, 0) };
const want = { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3() };
const X = new THREE.Vector3(1, 0, 0);
const tmp = new THREE.Vector3();

function followPose(dR, out) {
  ropeAt(fed - dR, P, T); normalOf(T, N);
  const aspect = innerWidth / innerHeight;
  const frac = aspect < 1 ? 0.84 : aspect < 1.4 ? 0.5 : 0.34; // Anteil der Bildbreite fürs Papier
  const D = clamp(PW / (frac * 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * aspect), 0.16, 0.7);
  const side = reduced ? 0 : 0.2;
  out.p.copy(P).addScaledVector(N, D * Math.cos(side)).addScaledVector(X, D * Math.sin(side)).addScaledVector(T, -D * 0.06);
  out.t.copy(P);
  out.up.copy(T);
}
const wide = (out, end) => {
  if (end) { out.p.set(0.62, 0.52, 0.86); out.t.set(0, 0.17, -0.06); }
  else { out.p.set(0.36, 0.3, 0.6); out.t.set(0, 0.14, 0); }
  out.up.set(0, 1, 0);
};
const poseA = { p: new THREE.Vector3(), t: new THREE.Vector3(), up: new THREE.Vector3() };

let last = performance.now(), pointer = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hintClick = $('[data-hint-click]');

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const p = progress();
  if (ready) {
    // Wie weit gedruckt ist (läuft dem Lesen voraus) und wo gerade gelesen wird
    const vh = 0.05;
    const goal = reduced ? LC : clamp(MIN_FED + (LC - MIN_FED) * smooth(0, 0.62, p), MIN_FED, LC);
    const prev = fed;
    // beim Hochscrollen rollt der Drucker das Papier wieder ein
    if (reduced) fed = goal;
    else {
      const rate = Math.max(0.0015, Math.max(0.32, Math.abs(goal - fed) * 3) * dt);
      if (goal > fed) fed = Math.min(goal, fed + rate);
      else if (goal < fed) fed = Math.max(goal, fed - rate);
    }
    const speed = Math.abs(fed - prev) / Math.max(dt, 0.001);
    const feeding = speed > 0.01;
    sfx.feeding(feeding ? clamp(speed / 0.25, 0.35, 1) : 0);
    if (fed >= LC - 0.0005 && !printedDone) { printedDone = true; sfx.play('beep', 0.45); }
    if (p > 0.985 && fed >= LC - 0.0005 && !torn) { torn = true; sfx.play('cut', 1); }
    if (p < 0.9) torn = false;

    // Federnde Bewegung: Kippen über den Deckel, kleines Nachschwingen, Anfang rollt sich langsam ein
    const fallGoal = smooth(0.1, 0.26, fed);
    const sp = dyn.speed + (speed - dyn.speed) * (1 - Math.exp(-dt * 6)); const acc = (sp - dyn.speed) / Math.max(dt, 0.001); dyn.speed = sp; dyn.t += dt;
    if (reduced) { dyn.fall = fallGoal; dyn.sway = 0; dyn.tip = smooth(0.05, 0.35, fed); }
    else {
      dyn.fallV += ((fallGoal - dyn.fall) * 38 - dyn.fallV * 7.5) * dt; dyn.fall = clamp(dyn.fall + dyn.fallV * dt, 0, 1.06);
      dyn.swayV += (-dyn.sway * 55 - dyn.swayV * 4 - clamp(acc, -3, 3) * 0.12) * dt; dyn.sway = calm ? 0 : clamp(dyn.sway + dyn.swayV * dt, -0.08, 0.08);
      dyn.tip += (smooth(0.05, 0.35, fed) - dyn.tip) * (1 - Math.exp(-dt * 0.7));
    }
    buildPath(fed);
    updatePaper(fed);
    // Drucker vibriert beim Drucken ganz leicht
    printer.position.x = feeding && !calm ? Math.sin(now * 0.09) * 0.00025 : 0;

    const vRead = vh + (LC - 2 * vh) * p;
    const dR = clamp(fed - vRead, 0.032, fed);
    followPose(dR, want);
    // Anfang: Drucker von schräg vorne; Ende: alles im Überblick
    const a = reduced ? 1 : smooth(0, 0.07, p);
    const e = reduced ? 0 : smooth(0.95, 1, p);
    if (a < 1) { wide(poseA, false); want.p.lerpVectors(poseA.p, want.p, a); want.t.lerpVectors(poseA.t, want.t, a); want.up.lerpVectors(poseA.up, want.up, a).normalize(); }
    if (e > 0) { wide(poseA, true); want.p.lerp(poseA.p, e); want.t.lerp(poseA.t, e); want.up.lerp(poseA.up, e).normalize(); }
    if (torn && !calm) want.t.y += Math.sin(now * 0.05) * 0.0006 * Math.max(0, 1 - (now % 600) / 600);

    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    const ku = reduced ? 1 : 1 - Math.exp(-dt * 3);
    cam.p.lerp(want.p, k); cam.t.lerp(want.t, k); cam.up.lerp(want.up, ku).normalize();
    camera.position.copy(cam.p); camera.up.copy(cam.up); camera.lookAt(cam.t);

    // Lupe folgt dem Zeiger über das Papier
    const h = pointer ? pickEl(pointer) : null;
    if (h) { if (U.uLensA.value < 0.02) U.uLensP.value.copy(h.uv); else U.uLensP.value.lerp(h.uv, reduced ? 1 : 1 - Math.exp(-dt * 30)); }
    U.uLensA.value += ((h ? 1 : 0) - U.uLensA.value) * (reduced ? 1 : 1 - Math.exp(-dt * 10));
    document.body.style.cursor = h ? (h.el ? 'pointer' : 'zoom-in') : '';
    // Klick: langsamer, weicher Farbwisch (bleibt, bis man nochmals klickt)
    const active = [];
    els.forEach((e) => {
      const goalW = e.on ? 1 : 0;
      if (e.w !== goalW) {
        const step = reduced ? 1 : dt / 1.6;
        e.w = goalW > e.w ? Math.min(1, e.w + step) : Math.max(0, e.w - step);
      }
      if (e.w > 0) active.push(e);
    });
    for (let i = 0; i < MAXR; i++) {
      const e = active[i];
      if (e) { rectOf(e, U.uR.value[i]); U.uW.value[i] = e.w < 1 ? e.w * e.w * (3 - 2 * e.w) : 1; } else { U.uR.value[i].set(2, 2, 2, 2); U.uW.value[i] = 0; }
    }
    // Video blendet ein, sobald es läuft und das Bild farbig ist
    if (vid.el) {
      const show = vid.el.on && vid.el.w > 0.9 && vid.v && !vid.v.paused && vid.v.readyState >= 2;
      U.uVidA.value += ((show ? 1 : 0) - U.uVidA.value) * (reduced ? 1 : 1 - Math.exp(-dt * 4));
    }

    const firstRow = rows[0];
    hintClick.classList.toggle('is-on', !!firstRow && (fed / LC) * texH > firstRow.y1 && p > 0.05 && p < 0.3);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

addEventListener('pointermove', (e) => { pointer = ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); });
addEventListener('pointerleave', () => { pointer = null; });
// Bon-Element unter einem Bildschirmpunkt
function pickEl(at) {
  ray.setFromCamera(at, camera);
  const hit = ray.intersectObject(paper, false)[0];
  if (!hit?.uv) return null;
  const xPx = hit.uv.x * CW, yPx = (1 - hit.uv.y) * texH;
  const el = els.find((e) => xPx >= e.x0 && xPx <= e.x1 && yPx >= e.y0 && yPx <= e.y1) || null;
  return { el, uv: hit.uv.clone() };
}
const rectOf = (e, v) => v.set(e.x0 / CW, 1 - e.y0 / texH, e.x1 / CW, 1 - e.y1 / texH);

// Video direkt auf dem Bon
const vid = { el: null, v: null };
function toggleVideo(e) {
  if (!vid.v) {
    const v = document.createElement('video');
    v.src = e.video; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace;
    U.uVid.value = t; vid.v = v; vid.el = e;
    rectOf(e, U.uVidR.value);
  }
  if (e.on) { vid.v.currentTime = vid.v.ended ? 0 : vid.v.currentTime; vid.v.play().catch(() => {}); }
  else vid.v.pause();
}

addEventListener('click', (ev) => {
  if (!ready || ev.target.closest('button, a')) return;
  const h = pickEl(new THREE.Vector2((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1));
  const e = h?.el;
  if (!e) return;
  if (e.kind === 'toc') { jumpTo(e.it); sfx.play('click', 0.5); return; }
  e.on = !e.on; e.w ??= 0;
  sfx.play('click', 0.45);
  if (e.kind === 'video') toggleVideo(e);
});

/* Inhaltsverzeichnis: der Drucker druckt schnell bis zu diesem Teil */
function jumpTo(it) {
  const row = rows.find((r) => r.it === it);
  if (!row) return;
  const vh = 0.05;
  const yc = (row.y0 / texH) * LC + 0.035;
  glideTo(clamp((yc - vh) / (LC - 2 * vh), 0, 1) * (document.documentElement.scrollHeight - innerHeight));
}
let glide = 0;
function glideTo(y) {
  const y0 = scrollY, d = y - y0, dur = reduced ? 0 : clamp(Math.abs(d) / 6, 900, 2400), t0 = performance.now(), id = ++glide;
  const step = (now) => {
    if (id !== glide) return;
    const t = dur ? clamp((now - t0) / dur, 0, 1) : 1;
    const k = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    scrollTo(0, y0 + d * k);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
addEventListener('wheel', () => { glide++; }, { passive: true });
addEventListener('touchstart', () => { glide++; }, { passive: true });
requestAnimationFrame(frame);
