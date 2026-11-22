// Live-3D-Szene: schwebende Objekte, die sich ständig bewegen und beim Scrollen neu anordnen.
import * as THREE from 'three';

const canvas = document.querySelector('.stage');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const BG = 0xebe9e4;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (e) {
  canvas.remove();
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(BG);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(BG, 11, 24);
// helle Umgebung für die Chrom-Reflexionen: Himmelsverlauf + ein paar Lichtflächen
const envScene = new THREE.Scene();
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(40, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {},
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ vec3 top=vec3(.98,.97,1.); vec3 hor=vec3(.93,.80,.86); vec3 low=vec3(.55,.55,.62); vec3 c = p.y>0. ? mix(hor,top,smoothstep(0.,.6,p.y)) : mix(hor,low,smoothstep(0.,.4,-p.y)); gl_FragColor=vec4(c,1.); }',
  }),
);
envScene.add(sky);
[[0, 12, 0, 14, 0.2, 8], [-14, 4, 6, 0.2, 6, 10], [14, 6, -4, 0.2, 4, 6]].forEach(([x, y, z, w, h, d]) => {
  const panel = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3) }));
  panel.position.set(x, y, z);
  envScene.add(panel);
});
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(envScene, 0.03).texture;

const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0.4, 12);

scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfc4, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(4, 9, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
sun.shadow.radius = 6;
scene.add(sun);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.12 }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -3;
floor.receiveShadow = true;
scene.add(floor);

const world = new THREE.Group();
scene.add(world);

/* ---------- Objekte ---------- */
const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06 });
const shadowy = (m) => { m.castShadow = true; return m; };

// Low-Poly-Berg (Summit Push lässt grüssen)
const mGeo = new THREE.ConeGeometry(1.25, 2.1, 7, 3);
const pos = mGeo.attributes.position;
const colors = [];
const snow = new THREE.Color(0xffffff), rock = new THREE.Color(0x8d7fb3);
for (let i = 0; i < pos.count; i++) {
  const y = pos.getY(i);
  if (y > -1.04 && y < 1.04) {
    pos.setX(i, pos.getX(i) * (0.85 + Math.sin(i * 12.9898) * 0.15));
    pos.setZ(i, pos.getZ(i) * (0.85 + Math.cos(i * 78.233) * 0.15));
  }
  const c = rock.clone().lerp(snow, THREE.MathUtils.smoothstep(y, 0.1, 0.7));
  colors.push(c.r, c.g, c.b);
}
mGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
mGeo.computeVertexNormals();
const mountain = shadowy(new THREE.Mesh(mGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })));

const orb = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.85, 64, 64), chrome));
const blue = shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 48), new THREE.MeshStandardMaterial({ color: 0x1f2dff, roughness: 0.25, metalness: 0.1 })));
const ring = shadowy(new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 24, 120), chrome));
const cube = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), new THREE.MeshStandardMaterial({ color: 0xff8a5c, roughness: 0.5 })));

const stairs = new THREE.Group();
const stepMat = new THREE.MeshStandardMaterial({ color: 0xc9c6dc, roughness: 0.6 });
for (let i = 0; i < 7; i++) {
  const s = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.32), stepMat));
  const a = i * 0.55;
  s.position.set(Math.cos(a) * 0.55, i * 0.22 - 0.66, Math.sin(a) * 0.55);
  s.rotation.y = -a;
  stairs.add(s);
}

const dots = new THREE.Group();
for (let i = 0; i < 6; i++) dots.add(shadowy(new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), chrome)));

const items = { mountain, orb, blue, ring, cube, stairs, dots };
Object.values(items).forEach((o) => world.add(o));

/* ---------- Anordnungen: Start, Pause, Kontakt ---------- */
// [x, y, z, scale, flip(0 = Spitze unten, 1 = Spitze oben)]
const layouts = [
  {
    mountain: [1.9, 1.3, -0.5, 1.1, 0], orb: [0.4, -0.4, 1, 1, 0], blue: [3.3, -0.9, 1.4, 1, 0],
    ring: [3.3, 1.9, -1.2, 0.8, 0], cube: [-1.2, 2.1, -1.5, 1, 0], stairs: [-2.4, 0.9, -2.5, 1, 0], dots: [1.9, 1.3, -0.5, 1, 0],
  },
  {
    mountain: [0, 0.3, 0, 1.5, 1], orb: [-2.8, -0.7, 0.8, 0.8, 1], blue: [2.6, -1.2, 1.2, 1, 1],
    ring: [0, 0.3, 0, 1.55, 1], cube: [-2.6, 1.9, -1, 0.8, 1], stairs: [3, 1.4, -1.5, 1.1, 1], dots: [0, 0.3, 0, 1.4, 1],
  },
  {
    mountain: [3.9, 2.1, -2.2, 0.9, 0], orb: [3, 0.2, 0.2, 1.45, 0], blue: [1.3, -1.6, 1.6, 1, 0],
    ring: [3, 0.2, 0.2, 1.3, 0], cube: [1.6, 2.2, -1.8, 0.9, 0], stairs: [4.9, -1.2, -1.2, 1, 0], dots: [3, 0.2, 0.2, 1.6, 0],
  },
];

const anchors = () => {
  const vh = window.innerHeight;
  const centre = (el) => (el ? el.offsetTop + el.offsetHeight / 2 - vh / 2 : 0);
  const max = document.documentElement.scrollHeight - vh;
  return [0, centre(document.querySelector('.pause')), Math.min(max, centre(document.querySelector('.contact')))];
};
let marks = anchors();

const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function blend(y) {
  let i = 0;
  while (i < marks.length - 2 && y > marks[i + 1]) i++;
  const t = ease(THREE.MathUtils.clamp((y - marks[i]) / Math.max(1, marks[i + 1] - marks[i]), 0, 1));
  return { a: layouts[i], b: layouts[i + 1], t };
}

/* ---------- Grösse & Maus ---------- */
let narrow = false;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  narrow = w / h < 0.9;
  camera.fov = narrow ? 52 : 35;
  camera.updateProjectionMatrix();
  marks = anchors();
}
window.addEventListener('resize', resize);
window.addEventListener('load', () => { marks = anchors(); });
resize();

const mouse = { x: 0, y: 0 };
window.addEventListener('pointermove', (e) => {
  mouse.x = e.clientX / window.innerWidth - 0.5;
  mouse.y = e.clientY / window.innerHeight - 0.5;
}, { passive: true });

/* ---------- nur rendern, wenn die Szene sichtbar ist ---------- */
const windows = [...document.querySelectorAll('.hero, .pause, .contact, .foot')];
const visible = () => windows.some((el) => {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < window.innerHeight;
});

const clock = new THREE.Clock();
let smoothY = window.scrollY;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  smoothY += (window.scrollY - smoothY) * Math.min(1, dt * 6);
  if (!visible()) return;
  const t = reduced ? 0 : clock.elapsedTime;

  const { a, b, t: k } = blend(smoothY);
  for (const [name, obj] of Object.entries(items)) {
    const A = a[name], B = b[name];
    let x = lerp(A[0], B[0], k), y = lerp(A[1], B[1], k), z = lerp(A[2], B[2], k);
    const s = lerp(A[3], B[3], k), flip = lerp(A[4], B[4], k);
    if (narrow) { x = x * 0.45 - 0.6; y = y * 0.8 + 1.2; }
    obj.position.set(x, y, z);
    obj.scale.setScalar(narrow ? s * 0.8 : s);

    if (name === 'mountain') {
      obj.rotation.set(Math.PI * (1 - flip), t * 0.25, Math.sin(t * 0.6) * 0.08);
      obj.position.y += Math.sin(t * 0.8) * 0.15;
    } else if (name === 'orb') {
      obj.position.x += Math.cos(t * 0.5) * 0.35;
      obj.position.z += Math.sin(t * 0.5) * 0.35;
      obj.position.y += Math.sin(t * 1.1) * 0.12;
    } else if (name === 'blue') {
      obj.position.y += Math.abs(Math.sin(t * 2.2)) * 0.6;
    } else if (name === 'ring') {
      obj.rotation.set(t * 0.45 + 0.6, t * 0.3, 0);
    } else if (name === 'cube') {
      obj.rotation.set(t * 0.5, t * 0.7, 0.3);
      obj.position.y += Math.sin(t * 0.9 + 2) * 0.2;
    } else if (name === 'stairs') {
      obj.rotation.y = t * 0.35;
      obj.position.y += Math.sin(t * 0.7 + 1) * 0.15;
    } else if (name === 'dots') {
      obj.children.forEach((d, i) => {
        const a2 = t * 0.9 + (i / obj.children.length) * Math.PI * 2;
        d.position.set(Math.cos(a2) * 1.9, Math.sin(a2 * 2) * 0.35, Math.sin(a2) * 1.9);
      });
    }
  }

  camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.04;
  camera.position.y += (0.4 - mouse.y * 0.5 - camera.position.y) * 0.04;
  camera.lookAt(narrow ? -0.6 : 0.6, narrow ? 0.9 : 0.2, 0);
  renderer.render(scene, camera);
}
frame();
