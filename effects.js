// Effekte der Startseite, angelehnt an die Beispiel-Videos:
// 1 Dot Matrix + Liquid Cursor Reveal (Hero)   2 Text mit Bildern (Intro)
// 3 Clip-Path Reveal + Liquid Distortion (Arbeiten)   4 Grid Collage (Flyer)
// 5 Rift / Pixel Transition   6 Walkthrough Zoom   7 Cylinder Carousel   8 Text Scramble
// Kein Framework. Bei "weniger Bewegung" bleibt alles ruhig (zum Testen: ?motion in der Adresse).
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches && !location.search.includes('motion');
  document.documentElement.classList.toggle('reduce', reduced);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const ticks = [];
  const loop = (now) => { for (const f of ticks) f(now); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  // Fortschritt eines hohen Abschnitts beim Durchscrollen (0 oben … 1 unten)
  const progress = (el) => {
    const r = el.getBoundingClientRect();
    const span = r.height - innerHeight;
    return span > 0 ? clamp(-r.top / span) : clamp(1 - r.top / innerHeight);
  };

  /* ========== Reveal beim Hineinscrollen (Clip-Path, Wörter, Bilder im Text) ========== */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -14% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    if (reduced) el.classList.add('is-in'); else io.observe(el);
  });
  document.querySelectorAll('[data-words]').forEach((el) => {
    let i = 0;
    el.querySelectorAll('.w, .pic').forEach((w) => w.style.setProperty('--i', i++));
  });

  /* ========== 1. Dot Matrix + Liquid Cursor Reveal ========== */
  function fluidHero(box) {
    const canvas = box.querySelector('canvas');
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float') || reduced) { box.classList.add('is-static'); return; }
    gl.getExtension('OES_texture_float_linear');

    const vs = `#version 300 es
      in vec2 aPos; out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB; uniform vec2 texel;
      void main(){ vUv = aPos * .5 + .5; vL = vUv - vec2(texel.x,0.); vR = vUv + vec2(texel.x,0.);
        vT = vUv + vec2(0.,texel.y); vB = vUv - vec2(0.,texel.y); gl_Position = vec4(aPos,0.,1.); }`;
    const head = '#version 300 es\nprecision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 o;\n';
    const FS = {
      splat: head + `uniform sampler2D uTarget; uniform float aspect; uniform vec3 color; uniform vec2 point; uniform float radius;
        void main(){ vec2 p = vUv - point; p.x *= aspect; o = vec4(texture(uTarget,vUv).xyz + exp(-dot(p,p)/radius) * color, 1.); }`,
      advect: head + `uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texel; uniform float dt; uniform float dissipation;
        void main(){ vec2 c = vUv - dt * texture(uVelocity,vUv).xy * texel; o = texture(uSource,c) * dissipation; o.a = 1.; }`,
      curl: head + `uniform sampler2D uVelocity;
        void main(){ float L=texture(uVelocity,vL).y, R=texture(uVelocity,vR).y, T=texture(uVelocity,vT).x, B=texture(uVelocity,vB).x; o = vec4(.5*(R-L-T+B),0.,0.,1.); }`,
      vorticity: head + `uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
        void main(){ float L=texture(uCurl,vL).x, R=texture(uCurl,vR).x, T=texture(uCurl,vT).x, B=texture(uCurl,vB).x, C=texture(uCurl,vUv).x;
          vec2 f = .5*vec2(abs(T)-abs(B), abs(R)-abs(L)); f /= length(f)+.0001; f *= curl*C; f.y *= -1.;
          o = vec4(texture(uVelocity,vUv).xy + f*dt, 0., 1.); }`,
      divergence: head + `uniform sampler2D uVelocity;
        void main(){ float L=texture(uVelocity,vL).x, R=texture(uVelocity,vR).x, T=texture(uVelocity,vT).y, B=texture(uVelocity,vB).y; o = vec4(.5*(R-L+T-B),0.,0.,1.); }`,
      pressure: head + `uniform sampler2D uPressure; uniform sampler2D uDivergence;
        void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
          o = vec4((L+R+B+T-texture(uDivergence,vUv).x)*.25,0.,0.,1.); }`,
      gradient: head + `uniform sampler2D uPressure; uniform sampler2D uVelocity;
        void main(){ float L=texture(uPressure,vL).x, R=texture(uPressure,vR).x, T=texture(uPressure,vT).x, B=texture(uPressure,vB).x;
          o = vec4(texture(uVelocity,vUv).xy - vec2(R-L,T-B), 0., 1.); }`,
      // Grundbild als Punktraster (Tinte auf Papier); im Flüssigkeitsfleck erscheint das zweite Porträt in Farbe
      display: head + `uniform sampler2D uDye; uniform sampler2D uVelocity; uniform sampler2D uA; uniform sampler2D uB;
        uniform vec2 imgScale; uniform vec2 uCells; uniform float uIntro;
        vec2 cover(vec2 uv){ return (uv - .5) * imgScale + .5; }
        void main(){
          float d = texture(uDye, vUv).x;
          float m = smoothstep(.18, .62, d);
          vec2 p = vUv * uCells;
          vec2 cuv = (floor(p) + .5) / uCells;
          float l = dot(texture(uA, cover(vec2(cuv.x, 1. - cuv.y))).rgb, vec3(.299, .587, .114));
          l = smoothstep(.06, .94, l);
          float k = clamp(uIntro * 1.9 - length(cuv - vec2(.5, .48)) * 1.5, 0., 1.);
          float r = ((1. - l) * .6 + .035) * k;
          float dd = length(fract(p) - .5);
          float aa = fwidth(dd);
          float dotv = 1. - smoothstep(r - aa, r + aa, dd);
          vec3 base = mix(vec3(.933, .918, .882), vec3(.082, .078, .075), dotv);
          vec2 v = texture(uVelocity, vUv).xy;
          vec2 uv = cover(vec2(vUv.x, 1. - vUv.y)) + vec2(v.x, -v.y) * .00045 * m * (1. - m) * 4.;
          vec3 b = texture(uB, uv).rgb;
          float rim = smoothstep(.1, .2, d) * (1. - smoothstep(.2, .34, d));
          base = mix(base, vec3(.945, .369, .263), rim * .55);
          o = vec4(mix(base, b, m), 1.);
        }`,
    };
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
    const vShader = compile(gl.VERTEX_SHADER, vs);
    const P = {};
    for (const [k, src] of Object.entries(FS)) {
      const p = gl.createProgram();
      gl.attachShader(p, vShader); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      P[k] = { p, u };
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const fbo = (w, h) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { tex, fb };
    };
    const double = (w, h) => { let a = fbo(w, h), b = fbo(w, h); return { get read() { return a; }, get write() { return b; }, swap() { [a, b] = [b, a]; } }; };

    let vel, dye, div, curlT, pres, simW, simH, dyeW, dyeH, dpr = 1;
    function size() {
      const r = box.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      const ar = r.width / r.height;
      simW = Math.round(128 * ar); simH = 128; dyeW = Math.round(512 * ar); dyeH = 512;
      vel = double(simW, simH); dye = double(dyeW, dyeH); pres = double(simW, simH);
      div = fbo(simW, simH); curlT = fbo(simW, simH);
    }
    size();
    let resizeT;
    window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(size, 150); });

    const imgTex = (src, unit) => new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        const t = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        res({ t, ar: im.width / im.height });
      };
      im.src = src;
    });
    const bind = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); return unit; };
    const draw = (target, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null); gl.viewport(0, 0, w, h); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0); };
    const use = (k, texel) => { gl.useProgram(P[k].p); if (P[k].u.texel && texel) gl.uniform2f(P[k].u.texel, 1 / texel[0], 1 / texel[1]); return P[k].u; };
    function splat(x, y, dx, dy, amount) {
      let u = use('splat', [simW, simH]);
      gl.uniform1i(u.uTarget, bind(0, vel.read.tex)); gl.uniform1f(u.aspect, simW / simH);
      gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, dx, dy, 0); gl.uniform1f(u.radius, 0.006);
      draw(vel.write, simW, simH); vel.swap();
      u = use('splat', [dyeW, dyeH]);
      gl.uniform1i(u.uTarget, bind(0, dye.read.tex)); gl.uniform1f(u.aspect, dyeW / dyeH);
      gl.uniform2f(u.point, x, y); gl.uniform3f(u.color, amount, 0, 0); gl.uniform1f(u.radius, 0.011);
      draw(dye.write, dyeW, dyeH); dye.swap();
    }
    function step(dt) {
      let u = use('curl', [simW, simH]); gl.uniform1i(u.uVelocity, bind(0, vel.read.tex)); draw(curlT, simW, simH);
      u = use('vorticity', [simW, simH]); gl.uniform1i(u.uVelocity, bind(0, vel.read.tex)); gl.uniform1i(u.uCurl, bind(1, curlT.tex));
      gl.uniform1f(u.curl, 8); gl.uniform1f(u.dt, dt); draw(vel.write, simW, simH); vel.swap();
      u = use('divergence', [simW, simH]); gl.uniform1i(u.uVelocity, bind(0, vel.read.tex)); draw(div, simW, simH);
      u = use('pressure', [simW, simH]); gl.uniform1i(u.uDivergence, bind(1, div.tex));
      for (let i = 0; i < 20; i++) { gl.uniform1i(u.uPressure, bind(0, pres.read.tex)); draw(pres.write, simW, simH); pres.swap(); }
      u = use('gradient', [simW, simH]); gl.uniform1i(u.uPressure, bind(0, pres.read.tex)); gl.uniform1i(u.uVelocity, bind(1, vel.read.tex)); draw(vel.write, simW, simH); vel.swap();
      u = use('advect', [simW, simH]); gl.uniform1i(u.uVelocity, bind(0, vel.read.tex)); gl.uniform1i(u.uSource, bind(0, vel.read.tex));
      gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, 0.97); draw(vel.write, simW, simH); vel.swap();
      u = use('advect', [simW, simH]); gl.uniform1i(u.uVelocity, bind(0, vel.read.tex)); gl.uniform1i(u.uSource, bind(1, dye.read.tex));
      gl.uniform1f(u.dt, dt); gl.uniform1f(u.dissipation, 0.955); draw(dye.write, dyeW, dyeH); dye.swap();
    }

    Promise.all([imgTex(box.dataset.a, 2), imgTex(box.dataset.b, 3)]).then(([A, B]) => {
      box.classList.add('is-live');
      let hovering = false, visible = true, prev = performance.now();
      const t0 = prev;
      const target = [0.5, 0.55], cur = [0.5, 0.55], last = [0.5, 0.55];
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(box);
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
      box.addEventListener('pointerenter', (e) => { hovering = true; const p = pos(e); cur[0] = target[0] = p[0]; cur[1] = target[1] = p[1]; });
      box.addEventListener('pointerleave', () => { hovering = false; });
      box.addEventListener('pointermove', (e) => { const p = pos(e); target[0] = p[0]; target[1] = p[1]; });
      ticks.push((now) => {
        if (!visible) { prev = now; return; }
        const dt = Math.min((now - prev) / 1000, 0.033); prev = now;
        const since = (now - t0) / 1000;
        const introSweep = since > 2.1 && since < 4.1;
        if (introSweep) {
          const k = (since - 2.1) / 2;
          target[0] = 0.26 + k * 0.48; target[1] = 0.6 - Math.sin(k * Math.PI) * 0.12;
        }
        cur[0] += (target[0] - cur[0]) * Math.min(1, dt * 9);
        cur[1] += (target[1] - cur[1]) * Math.min(1, dt * 9);
        if (hovering || introSweep) splat(cur[0], cur[1], (cur[0] - last[0]) * 2600, (cur[1] - last[1]) * 2600, 0.16);
        last[0] = cur[0]; last[1] = cur[1];
        step(dt);
        const ar = canvas.width / canvas.height;
        const scale = ar > A.ar ? [1, A.ar / ar] : [ar / A.ar, 1];
        const u = use('display', [simW, simH]);
        gl.uniform1i(u.uDye, bind(0, dye.read.tex)); gl.uniform1i(u.uVelocity, bind(1, vel.read.tex));
        gl.uniform1i(u.uA, bind(2, A.t)); gl.uniform1i(u.uB, bind(3, B.t)); gl.uniform2f(u.imgScale, scale[0], scale[1]);
        const cell = 7 * dpr;
        gl.uniform2f(u.uCells, canvas.width / cell, canvas.height / cell);
        gl.uniform1f(u.uIntro, ease(clamp(since / 1.9)));
        draw(null, canvas.width, canvas.height);
      });
    });
  }
  document.querySelectorAll('[data-fluid]').forEach((box) => {
    try { fluidHero(box); } catch (err) { box.classList.add('is-static'); console.warn(err); }
  });

  /* ========== 3. Liquid Distortion beim Darüberfahren (SVG-Filter) ========== */
  const turb = document.querySelector('#liquid feTurbulence');
  const disp = document.querySelector('#liquid feDisplacementMap');
  if (turb && disp && !reduced) {
    let amount = 0, goal = 0, phase = 0;
    document.querySelectorAll('[data-liquid]').forEach((el) => {
      el.addEventListener('pointerenter', () => { goal = 1; el.classList.add('is-liquid'); });
      el.addEventListener('pointerleave', () => { goal = 0; setTimeout(() => { if (goal === 0) el.classList.remove('is-liquid'); }, 700); });
    });
    ticks.push(() => {
      amount += (goal - amount) * 0.08;
      if (amount < 0.002 && goal === 0) return;
      phase += 0.012;
      turb.setAttribute('baseFrequency', `${(0.008 + Math.sin(phase) * 0.002).toFixed(4)} ${(0.016 + Math.cos(phase * 0.8) * 0.003).toFixed(4)}`);
      disp.setAttribute('scale', (amount * 42).toFixed(1));
    });
  }

  /* ========== 4. Grid Collage: ruhige Welle von Flyer zu Flyer ========== */
  document.querySelectorAll('[data-collage]').forEach((el) => {
    const imgs = el.dataset.collage.split('|');
    imgs.forEach((src) => { const i = new Image(); i.src = src; });
    const COLS = +el.dataset.cols || 5, ROWS = +el.dataset.rows || 6;
    const grid = document.createElement('span');
    grid.className = 'collage-tiles';
    grid.setAttribute('aria-hidden', 'true');
    grid.style.gridTemplateColumns = `repeat(${COLS},1fr)`;
    grid.style.gridTemplateRows = `repeat(${ROWS},1fr)`;
    const tiles = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const t = document.createElement('span');
      t.style.backgroundPosition = `${(c / (COLS - 1)) * 100}% ${(r / (ROWS - 1)) * 100}%`;
      t.style.backgroundSize = `${COLS * 100}% ${ROWS * 100}%`;
      t.style.backgroundImage = `url("${imgs[0]}")`;
      t.dataset.diag = r + c;
      t.dataset.center = Math.hypot(c - (COLS - 1) / 2, r - (ROWS - 1) / 2);
      t.addEventListener('animationend', () => t.classList.remove('flip'));
      tiles.push(t); grid.appendChild(t);
    }
    el.appendChild(grid);
    const counter = document.querySelector(`[data-collage-count="${el.id}"]`);
    let current = 0, pinned = null, hover = null, timer = null;
    const wave = (i, from) => {
      if (i === current) return;
      current = i;
      if (counter) counter.textContent = String(i + 1).padStart(2, '0');
      tiles.forEach((t) => {
        const delay = reduced ? 0 : (from === 'center' ? +t.dataset.center * 70 : +t.dataset.diag * 45);
        setTimeout(() => {
          t.classList.remove('flip'); void t.offsetWidth; t.classList.add('flip');
          setTimeout(() => { t.style.backgroundImage = `url("${imgs[i]}")`; }, 210);
        }, delay);
      });
    };
    const auto = () => {
      clearInterval(timer);
      if (reduced) return;
      timer = setInterval(() => { if (pinned === null && hover === null) wave((current + 1) % imgs.length, 'diag'); }, 3400);
    };
    const picks = [...document.querySelectorAll(`[data-collage-pick][data-for="${el.id}"]`)];
    const mark = () => picks.forEach((x) => x.classList.toggle('is-on', +x.dataset.collagePick === (pinned ?? hover ?? -1)));
    picks.forEach((b) => {
      const i = +b.dataset.collagePick;
      b.addEventListener('mouseenter', () => { hover = i; if (pinned === null) wave(i, 'center'); mark(); });
      b.addEventListener('focus', () => { hover = i; wave(i, 'center'); mark(); });
      b.addEventListener('mouseleave', () => { hover = null; mark(); auto(); });
      b.addEventListener('blur', () => { hover = null; mark(); });
      b.addEventListener('click', (e) => {
        if (b.tagName === 'A') return;
        e.preventDefault();
        pinned = pinned === i ? null : i;
        if (pinned !== null) wave(i, 'center');
        mark(); auto();
      });
    });
    auto();
  });

  /* ========== 5. Rift / Pixel Transition: Papier zerfällt in Pixel ========== */
  document.querySelectorAll('[data-rift]').forEach((el) => {
    const COLS = innerWidth < 760 ? 14 : 28, ROWS = 7;
    el.style.gridTemplateColumns = `repeat(${COLS},1fr)`;
    el.style.gridTemplateRows = `repeat(${ROWS},1fr)`;
    const cells = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const s = document.createElement('span');
      // untere Reihen zuerst, mit Zufall: die nächste Fläche frisst sich pixelweise nach oben
      s.dataset.t = (1 - r / (ROWS - 1)) * 0.75 + Math.random() * 0.25;
      el.appendChild(s); cells.push(s);
    }
    if (reduced) { cells.forEach((s) => s.classList.add('on')); return; }
    ticks.push(() => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) return;
      const p = clamp((innerHeight - r.top) / (innerHeight * 0.75 + r.height));
      for (const s of cells) s.classList.toggle('on', p > +s.dataset.t);
    });
  });

  /* ========== 6. Walkthrough Zoom: Bild in Bild in Bild ========== */
  document.querySelectorAll('[data-zoom]').forEach((sec) => {
    const layers = [...sec.querySelectorAll('.zoom-layer')];
    const out = sec.querySelector('[data-zoom-count]');
    const N = layers.length, Z = 3.4;
    if (reduced) return;
    ticks.push(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const t = progress(sec) * (N - 1);
      layers.forEach((l, i) => {
        const s = Math.pow(Z, t - i);
        l.style.transform = `translate(-50%,-50%) scale(${s.toFixed(4)})`;
        l.style.opacity = String(clamp((3.2 - s) / 1.4) * clamp(s * 6));
        l.style.visibility = s > 4.6 || s < 0.04 ? 'hidden' : 'visible';
      });
      if (out) out.textContent = String(Math.min(N, Math.round(t) + 1)).padStart(2, '0');
    });
  });

  /* ========== 7. Cylinder Carousel ========== */
  document.querySelectorAll('[data-cylinder]').forEach((wrap) => {
    const ring = wrap.querySelector('.cylinder-ring');
    const cards = [...ring.children];
    const n = cards.length;
    const place = () => {
      const w = cards[0].offsetWidth;
      const radius = Math.round((w + 18) / (2 * Math.tan(Math.PI / n)));
      cards.forEach((c, i) => { c.style.transform = `rotateY(${(360 / n) * i}deg) translateZ(${radius}px)`; });
      ring.style.setProperty('--r', `${radius}px`);
    };
    place();
    window.addEventListener('resize', place);
    const base = reduced ? 0 : 0.06;
    let angle = 0, vel = base, drag = null;
    wrap.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, a: angle }; wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', (e) => { if (drag) { const a = drag.a + (e.clientX - drag.x) * 0.25; vel = (a - angle) * 0.5; angle = a; } });
    wrap.addEventListener('pointerup', () => { drag = null; });
    ticks.push(() => {
      const r = wrap.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      if (!drag) { angle += vel; vel += (base - vel) * 0.03; }
      const tilt = ((r.top + r.height / 2 - innerHeight / 2) / innerHeight) * -10;
      ring.style.transform = `translateZ(calc(var(--r) * -1)) rotateX(${tilt.toFixed(2)}deg) rotateY(${(-angle).toFixed(2)}deg)`;
    });
  });

  /* ========== 8. Text Scramble ========== */
  const GLYPHS = '!<>-_\\/[]{}—=+*^?#01ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  document.querySelectorAll('[data-scramble]').forEach((el) => {
    const parts = [...el.querySelectorAll('[data-s]')];
    const originals = parts.map((p) => p.textContent);
    let raf = null;
    const run = () => {
      if (reduced) return;
      cancelAnimationFrame(raf);
      const start = performance.now();
      const frame = (now) => {
        const t = (now - start) / 650;
        let done = true;
        parts.forEach((p, k) => {
          const src = originals[k];
          p.textContent = [...src].map((ch, i) => {
            if (ch === ' ' || t > (i + k * 4) / (src.length + 10) + 0.25) return ch;
            done = false;
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          }).join('');
        });
        if (!done) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    el.addEventListener('pointerenter', run);
    el.addEventListener('focus', run);
  });
})();
