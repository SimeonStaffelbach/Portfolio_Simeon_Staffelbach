// Simeon Staffelbach — Portfolio als 3D-Bondrucker.
// Beim Scrollen druckt der Drucker den Bon aus. Das Papier steigt aus dem Schlitz, rollt sich
// nach hinten über den Drucker, und die Kamera fährt mit der Lesestelle mit (auch über die Rundung).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches && !location.search.includes('motion');
const $ = (s) => document.querySelector(s);

/* ---------------------------------------------------------------- Inhalt */
const today = (() => { const d = new Date(); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; })();

const ITEMS = [
  {
    no: '001', name: 'Über mich', qty: '15', sub: ['Bern · Lehre als Mediamatiker'], imgs: ['img/hero/portrait-ruhig.jpg'],
    text: [
      'Ich bin Simeon Staffelbach, 15 Jahre alt, komme aus Bern und mache eine Lehre als Mediamatiker. Ich spezialisiere mich auf Videografie, Fotografie und Digital Art.',
      'Die kreative Arbeit mit digitalen Medien begleitet mich schon seit meiner Kindheit. Durch meine Lehre kann ich meine Interessen verbinden, eigene Ideen entwickeln und immer wieder Neues lernen.',
      'Skills: Videografie, Fotografie, Videoschnitt / DaVinci Resolve, Digitaldesign, Adobe-Software, Canva, Grundwissen im Coding, Grundwissen in Blender und 3D.',
      'Meine Stärken: Teamarbeit, Zielstrebigkeit, Selbstständigkeit und Kreativität.',
    ],
  },
  { no: '002', name: 'Portrait Shooting', qty: '1', sub: ['Fotografie · Portrait-Serie'], imgs: ['img/web/portrait-shooting.jpg'], text: ['Fotografie / Portrait-Serie, 16.09.2026.'], link: ['portrait-shooting.html', 'Projekt öffnen'] },
  { no: '003', name: 'Projektarbeit 9. Klasse', short: 'Projektarbeit 9. Kl.', qty: '1', sub: ['Video · Schulprojekt'], imgs: ['img/web/wanderung-poster.jpg'], text: ['Video / Schulprojekt, 2026.'], link: ['projektarbeit-9-klasse.html', 'Projekt öffnen'] },
  { no: '004', name: 'Flyer', qty: '6', sub: ['Grafikdesign'], imgs: ['img/flyer/patagonia.jpg', 'img/flyer/peace.jpg', 'img/flyer/let-it-happen.jpg'], more: ['img/flyer/happyness.jpg', 'img/flyer/getting-older.jpg', 'img/flyer/noser-roulett.jpg'], text: ['Sechs Flyer, gestaltet mit Adobe-Software und Canva.'] },
  { no: '005', name: 'Flyer Evolution', qty: '2', sub: ['Grafikdesign · 15-Minuten-Challenge'], imgs: ['img/flyer/klimawandel.jpg', 'img/flyer/gleichberechtigung.jpg'], text: ['Graphic Design / 15-Minute Challenge, 17.09.2026.'], link: ['flyer-entwicklung.html', 'Projekt öffnen'] },
  { no: '006', name: 'Fotografien', qty: '48', sub: ['Gesammelte Momente 2024–26'], imgs: ['img/carousel/foto-01.jpg', 'img/carousel/foto-02.jpg', 'img/carousel/foto-05.jpg'], text: ['Photography / Collected Moments, 2024–26.'], link: ['fotografien.html', 'Sammlung öffnen'] },
  { no: '007', name: 'Kontakt', qty: '', sub: ['simi.staffbach@gmail.com', '+41 78 267 29 19'], imgs: [], text: ['Schreib mir für Fotos, Videos oder Design.'], contact: true },
];

/* ---------------------------------------------------------------- Detail-Dialog */
const dlg = $('[data-detail]');
function openDetail(it) {
  $('[data-detail-no]').textContent = `Art. ${it.no}`;
  $('[data-detail-title]').textContent = it.name;
  const body = $('[data-detail-body]');
  body.replaceChildren();
  const pics = [...it.imgs, ...(it.more || [])];
  if (pics.length) {
    const grid = document.createElement('div');
    grid.className = `pics n${Math.min(pics.length, 3)}`;
    pics.forEach((src) => { const im = new Image(); im.src = src; im.alt = ''; im.loading = 'lazy'; grid.append(im); });
    body.append(grid);
  }
  it.text.forEach((t) => { const p = document.createElement('p'); p.textContent = t; body.append(p); });
  if (it.contact) {
    const p = document.createElement('p');
    p.innerHTML = '<a class="open" href="mailto:simi.staffbach@gmail.com">simi.staffbach@gmail.com</a><br><a class="open" href="tel:+41782672919">+41 78 267 29 19</a>';
    body.append(p);
  }
  if (it.link) { const a = document.createElement('a'); a.className = 'open'; a.href = it.link[0]; a.textContent = `${it.link[1]} →`; body.append(a); }
  sfx.play('click', 0.6);
  dlg.showModal();
}
dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

// Tastatur / Screenreader: dieselben Einträge als echte Buttons
const srList = $('[data-sr-list]');
ITEMS.forEach((it) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = `${it.no} ${it.name}`;
  b.addEventListener('click', () => openDetail(it));
  li.append(b); srList.append(li);
});

/* ---------------------------------------------------------------- Ton */
const sfx = {
  ctx: null, buf: {}, on: false, printGain: null, feedGain: null,
  async enable() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      const names = ['print', 'feed', 'tear', 'beep', 'click'];
      await Promise.all(names.map(async (n) => {
        try { const r = await fetch(`assets/sfx/${n}.mp3`); this.buf[n] = await this.ctx.decodeAudioData(await r.arrayBuffer()); } catch { /* ohne diesen Ton */ }
      }));
      const loop = (n, vol) => {
        const g = this.ctx.createGain(); g.gain.value = 0; g.connect(this.ctx.destination);
        if (this.buf[n]) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.loop = true; s.connect(g); s.start(); }
        g.max = vol; return g;
      };
      this.printGain = loop('print', 0.55);
      this.feedGain = loop('feed', 0.25);
    }
    await this.ctx.resume();
    this.on = true;
  },
  disable() { this.on = false; this.ctx?.suspend(); },
  feeding(level) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime;
    this.printGain.gain.setTargetAtTime(level * this.printGain.max, t, 0.04);
    this.feedGain.gain.setTargetAtTime(level * this.feedGain.max, t, 0.08);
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
}

// zeichnet den ganzen Bon; mit g = null wird nur gemessen
function layout(g, pics) {
  const rows = [];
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
  // Titel, auf Breite eingepasst
  let ts = 150;
  if (g) { g.font = `700 ${ts}px ${PIXEL}`; ts = Math.min(150, ts * INNER / g.measureText('PORTFOLIO').width); }
  y += ts * 0.78; txt('PORTFOLIO', ts, { w: 700, f: PIXEL }); y += 30;
  if (g) g.fillRect(PAD, y, INNER, 16);
  y += 16 + 58;
  ['BELEG №001', `DATUM ${today}`, 'KASSIER: SIMEON STAFFELBACH', 'TERMINAL: BERN 01'].forEach((s) => { txt(s, 30); y += 42; });
  y += 4; if (g) { g.fillStyle = INK; dash(g, y); } y += 52;
  txt('Fotografie · Film · Design', 32); y += 44;
  txt('Danke, dass du hier bist.', 32); y += 30;
  if (g) dash(g, y); y += 56;
  txt('ART.  BEZEICHNUNG', 24, { a: 'left', x: PAD, c: MUTE }); txt('STK', 24, { a: 'right', x: CW - PAD, c: MUTE }); y += 34;

  for (const it of ITEMS) {
    const top = y - 6; y += 44;
    if (g) {
      g.font = `700 40px ${MONO}`; g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const left = `${it.no} ${(it.short || it.name).toUpperCase()}`;
      g.fillText(left, PAD, y);
      g.textAlign = 'right'; g.fillText(it.qty, CW - PAD, y);
      const a = PAD + g.measureText(left).width + 16;
      g.textAlign = 'left';
      const b = CW - PAD - (it.qty ? g.measureText(it.qty).width + 16 : 0);
      for (let x = a; x < b - 4; x += 15) { g.beginPath(); g.arc(x + 3, y - 9, 3, 0, 7); g.fill(); }
    }
    y += 10;
    it.sub.forEach((s) => { y += 34; txt(s, 28, { a: 'left', x: PAD + 4, c: MUTE }); });
    const ims = it.imgs.map((s) => pics.get(s)).filter(Boolean);
    if (ims.length) {
      y += 24;
      const n = ims.length, gap = 18;
      const w = n === 1 ? INNER * 0.64 : (INNER - gap * (n - 1)) / n;
      const h = n === 1 ? w * 1.2 : w * 1.33;
      const x0 = n === 1 ? (CW - w) / 2 : PAD;
      if (g) {
        g.imageSmoothingEnabled = false;
        ims.forEach((im, k) => g.drawImage(thermal(im, w, h), x0 + k * (w + gap), y, w, h));
        g.imageSmoothingEnabled = true;
      }
      y += h;
    }
    y += 26;
    txt('› Details: Zeile antippen', 22, { a: 'right', x: CW - PAD, c: MUTE });
    y += 26;
    rows.push({ it, y0: top, y1: y });
    y += 22;
  }

  if (g) dash(g, y); y += 60;
  [['FOTOS', '48'], ['FLYER', '8'], ['FILME', '1']].forEach(([a, b]) => { txt(a, 32, { a: 'left', x: PAD }); txt(b, 32, { a: 'right', x: CW - PAD }); y += 44; });
  if (g) { g.fillRect(PAD, y - 18, INNER, 4); g.fillRect(PAD, y - 8, INNER, 4); }
  y += 52;
  txt('TOTAL', 56, { a: 'left', x: PAD, w: 700 }); txt('1 SIMEON', 56, { a: 'right', x: CW - PAD, w: 700 }); y += 40;
  if (g) dash(g, y); y += 66;
  txt('*** DANKE FÜR DEINEN BESUCH ***', 30, { w: 700 }); y += 44;
  txt('Bis bald in Bern.', 30); y += 44;
  txt('simi.staffbach@gmail.com', 28, { c: MUTE }); y += 36;
  if (g) { g.fillStyle = INK; barcode(g, PAD + 110, y, INNER - 220, 96, 31); }
  y += 96 + 44;
  txt('© 2026 SIMEON STAFFELBACH', 22, { c: MUTE }); y += 90;
  return { H: Math.ceil(y), rows };
}

async function buildReceipt(maxTex) {
  await Promise.all([document.fonts.load(`700 40px ${PIXEL}`), document.fonts.load(`400 30px ${MONO}`), document.fonts.load(`700 40px ${MONO}`)]).catch(() => {});
  const srcs = ITEMS.flatMap((it) => it.imgs);
  const pics = new Map();
  (await Promise.all(srcs.map(loadImg))).forEach((im, k) => im && pics.set(srcs[k], im));
  const { H } = layout(null, pics);
  const s = Math.min(1, maxTex / H);
  const c = document.createElement('canvas');
  c.width = Math.round(CW * s); c.height = Math.round(H * s);
  const g = c.getContext('2d');
  g.scale(s, s);
  zigzag(g, H);
  // leichte Papierstruktur
  g.globalAlpha = 0.035;
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * CW, Math.random() * H, 2, 2); }
  g.globalAlpha = 1;
  const { rows } = layout(g, pics);
  return { canvas: c, H, rows };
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
    if (it.link) { const a = document.createElement('a'); a.href = it.link[0]; a.textContent = `${it.link[1]} →`; li.append(a); }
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

/* Papierbahn: Abstand d ab Schlitz → Punkt + Richtung (Tangente). Papier liegt immer quer zur x-Achse. */
const PW = 0.079; // 80-mm-Bon
const PATH = { y0: 0.14, z0: 0.054, H: 0.1, R: 0.085, rF: 0.03, floor: 0.0012 };
function pathAt(d, out, tan) {
  const { y0, z0, H, R, rF, floor } = PATH;
  const yTop = y0 + H;
  if (reduced || d <= H) { out.set(0, y0 + d, z0); tan.set(0, 1, 0); return; }
  const arc = Math.PI * R;
  let s = d - H;
  if (s <= arc) { const f = s / R; out.set(0, yTop + R * Math.sin(f), z0 - R + R * Math.cos(f)); tan.set(0, Math.cos(f), -Math.sin(f)); return; }
  s -= arc;
  const zb = z0 - 2 * R, yb = floor + rF, down = yTop - yb;
  if (s <= down) { out.set(0, yTop - s, zb); tan.set(0, -1, 0); return; }
  s -= down;
  const q = (Math.PI / 2) * rF;
  if (s <= q) { const f = s / rF; out.set(0, yb - rF * Math.sin(f), zb - rF + rF * Math.cos(f)); tan.set(0, -Math.cos(f), -Math.sin(f)); return; }
  s -= q;
  out.set(0, floor, zb - rF - s); tan.set(0, 0, -1);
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

const hl = { value: new THREE.Vector2(-1, -1) };
const frontMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0, alphaTest: 0.5, side: THREE.FrontSide });
frontMat.onBeforeCompile = (sh) => {
  sh.uniforms.uHl = hl;
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec2 uHl;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
      if (vMapUv.y < uHl.x && vMapUv.y > uHl.y) { diffuseColor.rgb = vec3(1.0) - diffuseColor.rgb * 0.98; }
      #endif`);
};
const backMat = new THREE.MeshStandardMaterial({ color: '#efece4', roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.BackSide });
backMat.onBeforeCompile = (sh) => {
  sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuse;');
};
const paper = new THREE.Mesh(geo, frontMat);
const paperBack = new THREE.Mesh(geo, backMat);
paper.castShadow = true; paper.receiveShadow = true; paperBack.receiveShadow = true;
paper.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: 0.5 });
paper.frustumCulled = paperBack.frustumCulled = false;
scene.add(paper, paperBack);

const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3();
let LC = 0.6; // Bonlänge in Metern (aus der Textur)
function updatePaper(fed, flutter) {
  for (let i = 0; i <= NS; i++) {
    const yc = (i / NS) * fed; // Abstand vom Bonanfang
    const d = fed - yc;
    pathAt(d, P, T); normalOf(T, N);
    // Spitze flattert leicht, Papier wölbt sich quer ein wenig
    const tip = Math.max(0, 1 - yc / 0.05);
    for (let j = 0; j <= NX; j++) {
      const u = j / NX, x = (u - 0.5) * PW;
      const cup = (x / (PW / 2)) ** 2 * 0.0022 + tip * tip * flutter * 0.004;
      const k = (i * (NX + 1) + j);
      pos[k * 3] = x; pos[k * 3 + 1] = P.y + N.y * cup; pos[k * 3 + 2] = P.z + N.z * cup;
      uvs[k * 2] = u; uvs[k * 2 + 1] = 1 - yc / LC;
    }
  }
  geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true;
  geo.computeVertexNormals();
}

/* ---------------------------------------------------------------- Laden */
const printer = new THREE.Group();
scene.add(printer);
let rows = [], texH = 1;

Promise.all([
  new GLTFLoader().loadAsync('assets/3d/printer.glb'),
  buildReceipt(Math.min(renderer.capabilities.maxTextureSize, 16384)),
]).then(([gltf, rec]) => {
  const model = gltf.scene;
  model.traverse((o) => {
    if (o.isCamera) o.visible = false;
    if (o.isMesh) {
      if (/^static$/.test(o.name)) { o.visible = false; return; } // flache Unterlage – wir haben eine eigene Theke
      o.castShadow = true; o.receiveShadow = true;
      if (o.material) o.material.envMapIntensity = 1;
    }
  });
  model.rotation.y = Math.PI; // Front zur Kamera
  printer.add(model);
  printer.updateMatrixWorld(true);
  const box = new THREE.Box3();
  model.traverse((o) => { if (o.isMesh && o.visible) box.expandByObject(o); });
  printer.position.y = -box.min.y;
  printer.updateMatrixWorld(true);
  let slot = null; model.traverse((o) => { if (!slot && o.isMesh && /slot/i.test(o.name)) slot = o; });
  if (slot) {
    const sb = new THREE.Box3().setFromObject(slot);
    PATH.y0 = sb.max.y - 0.001; PATH.z0 = (sb.min.z + sb.max.z) / 2;
  }

  const tex = new THREE.CanvasTexture(rec.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  frontMat.map = tex; backMat.map = tex;
  paper.customDepthMaterial.map = tex;
  frontMat.needsUpdate = backMat.needsUpdate = true;
  rows = rec.rows; texH = rec.H;
  LC = (rec.H / CW) * PW;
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
  pathAt(dR, P, T); normalOf(T, N);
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

let last = performance.now(), pointer = null, hover = null;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const hintEl = $('[data-hint]'), hintClick = $('[data-hint-click]');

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
    else if (goal > fed) fed = Math.min(goal, fed + Math.max(0.0015, 0.32 * dt));
    else if (goal < fed) fed = Math.max(goal, fed - Math.max(0.0015, 0.32 * dt));
    const speed = Math.abs(fed - prev) / Math.max(dt, 0.001);
    const feeding = speed > 0.01;
    sfx.feeding(feeding ? clamp(speed / 0.25, 0.35, 1) : 0);
    if (fed >= LC - 0.0005 && !printedDone) { printedDone = true; sfx.play('beep', 0.45); }
    if (p > 0.985 && fed >= LC - 0.0005 && !torn) { torn = true; sfx.play('tear', 0.9); }
    if (p < 0.9) torn = false;

    const flutter = feeding && !reduced ? Math.sin(now * 0.04) * 0.5 + Math.sin(now * 0.017) : 0;
    updatePaper(fed, flutter);
    // Drucker vibriert beim Drucken ganz leicht
    printer.position.x = feeding && !reduced ? Math.sin(now * 0.09) * 0.00025 : 0;

    const vRead = vh + (LC - 2 * vh) * p;
    const dR = clamp(fed - vRead, 0.032, fed);
    followPose(dR, want);
    // Anfang: Drucker von schräg vorne; Ende: alles im Überblick
    const a = reduced ? 1 : smooth(0, 0.07, p);
    const e = reduced ? 0 : smooth(0.95, 1, p);
    if (a < 1) { wide(poseA, false); want.p.lerpVectors(poseA.p, want.p, a); want.t.lerpVectors(poseA.t, want.t, a); want.up.lerpVectors(poseA.up, want.up, a).normalize(); }
    if (e > 0) { wide(poseA, true); want.p.lerp(poseA.p, e); want.t.lerp(poseA.t, e); want.up.lerp(poseA.up, e).normalize(); }
    if (torn && !reduced) want.t.y += Math.sin(now * 0.05) * 0.0006 * Math.max(0, 1 - (now % 600) / 600);

    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    cam.p.lerp(want.p, k); cam.t.lerp(want.t, k); cam.up.lerp(want.up, k).normalize();
    camera.position.copy(cam.p); camera.up.copy(cam.up); camera.lookAt(cam.t);

    // Zeile unter dem Zeiger markieren
    hover = null;
    if (pointer && !dlg.open) {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObject(paper, false)[0];
      if (hit && hit.uv) {
        const yPx = (1 - hit.uv.y) * texH;
        hover = rows.find((r) => yPx >= r.y0 && yPx <= r.y1) || null;
      }
    }
    if (hover) hl.value.set(1 - hover.y0 / texH, 1 - hover.y1 / texH); else hl.value.set(-1, -1);
    document.body.style.cursor = hover ? 'pointer' : '';

    hintEl.classList.toggle('is-done', p > 0.02);
    const firstRow = rows[0];
    hintClick.classList.toggle('is-on', !!firstRow && (fed / LC) * texH > firstRow.y1 && p > 0.05 && p < 0.9);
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
addEventListener('click', (e) => {
  if (!ready || dlg.open || e.target.closest('button, a, dialog')) return;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObject(paper, false)[0];
  if (!hit?.uv) return;
  const yPx = (1 - hit.uv.y) * texH;
  const r = rows.find((row) => yPx >= row.y0 && yPx <= row.y1);
  if (r) openDetail(r.it);
});
requestAnimationFrame(frame);
