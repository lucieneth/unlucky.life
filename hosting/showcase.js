// Animated showcases of the application, the same engine as on the page of Unlucky Launcher.
//
// These are not videos. Each one plays a short script (move, click, wait) over
// real screenshots and is drawn at the refresh rate of the visitor's monitor.
// Every frame averages several moments inside a short shutter time, which gives
// real motion blur for the cursor and stays sharp at rest. The picture is never
// enlarged; a square one on a phone shows a part of it and follows the cursor.
{
  const W = 1380, H = 830;        // size of every screenshot in assets/shots
  const SHUTTER = 12;             // longest time, in ms, that one frame blends together
  const SWITCH = 300;             // ms for the next page to come in
  const PAGE = [259, 0];          // left and top of the part of the window that changes with the page
  const TABS = 240;               // top of the part that changes between two tabs of a server
  const DEEPER = ['console', 'players', 'mods', 'backups', 'schedules', 'launcher'];
  const MAX_CURSOR = 32, MAX_PAN = 10;

  // ---- Clickable areas, in screenshot pixels: x, y, width, height, radius ----
  const NAV = Object.fromEntries(Object.entries({
    home: 138, creative: 186, modded: 233, old: 280, smp: 328, users: 416, ports: 464, addresses: 511, history: 559, application: 606,
  }).map(([name, y]) => [name, [13, y, 231, 43, 8]]));
  // Unlucky Launcher has a sidebar and a title bar of its own
  const LAUNCHER = {
    page: [224, 52],
    nav: { java: [12, 117, 201, 34, 6], servers: [12, 415, 201, 34, 6], wardrobe: [12, 685, 201, 32, 6] },
  };
  const server = [[290, 189, 99, 43, 8], [394, 189, 93, 43, 8], [492, 189, 115, 43, 8], [612, 189, 78, 43, 8], [695, 189, 71, 43, 8],
    [771, 189, 102, 43, 8], [877, 189, 117, 43, 8], [998, 189, 101, 43, 8], [1126, 52, 120, 43, 8], [1255, 52, 99, 43, 8]];
  const HITS = {
    'launcher-java': [[469, 485, 32, 32, 16], [1303, 398, 32, 32, 16]],
    launcher: [[984, 101, 150, 44, 8], [1142, 101, 113, 44, 8], [1263, 101, 93, 44, 8], [255, 203, 104, 32, 6], [364, 203, 99, 32, 6],
      [593, 203, 118, 32, 6], [718, 203, 75, 32, 6], [799, 203, 109, 32, 6], [912, 203, 119, 32, 6], [1240, 197, 116, 44, 8]],
    home: [[303, 234, 150, 43, 8], [461, 234, 150, 43, 8], [665, 234, 150, 43, 8], [824, 234, 150, 43, 8], [1028, 234, 150, 43, 8],
      [1186, 234, 150, 43, 8], [303, 490, 150, 43, 8], [461, 490, 150, 43, 8], [1202, 30, 152, 43, 8]],
    console: [...server, [294, 264, 766, 43, 8], [1307, 639, 44, 44, 8]],
    players: [...server, [308, 611, 42, 26, 13]],
    mods: [...server, [855, 277, 143, 43, 8], [1007, 277, 148, 43, 8], [1165, 277, 171, 43, 8], [1018, 434, 206, 39, 8],
      ...[367, 441, 515, 590, 664, 739].map(y => [1242, y, 41, 25, 13])],
    backups: [...server, [1183, 370, 148, 43, 8], [1216, 607, 115, 38, 8], [1168, 708, 163, 43, 8], [1152, 456, 42, 26, 13], [1152, 540, 42, 26, 13]],
    schedules: [...server, [1158, 277, 173, 43, 8], ...[363, 447, 542, 637, 732].map(y => [1152, y, 42, 26, 13])],
  };

  // ---- Scripts ----
  // move x y ms | click [next page] | wait ms
  const SCENES = {
    tour: { start: 'home', at: [700, 650], steps: [
      ['wait', 700], ['move', 740, 256, 800], ['wait', 650], ['move', 1104, 256, 700], ['wait', 600],
      ['move', 536, 512, 900], ['wait', 160], ['click', 'console'], ['wait', 500],
      ['move', 640, 420, 700], ['wait', 900],
      ['move', 440, 211, 700], ['wait', 120], ['click', 'players'], ['wait', 900],
      ['move', 936, 211, 800], ['wait', 120], ['click', 'schedules'], ['wait', 450], ['move', 1173, 376, 750], ['wait', 900],
      ['move', 128, 160, 1100], ['wait', 120], ['click', 'home'], ['wait', 400],
      ['move', 700, 650, 850], ['wait', 300],
    ] },
    mods: { start: 'mods', at: [640, 600], steps: [
      ['wait', 700], ['move', 1120, 453, 900], ['wait', 800], ['move', 1250, 298, 600], ['wait', 700],
      ['move', 926, 298, 620], ['wait', 800], ['move', 1262, 527, 850], ['wait', 300], ['move', 1262, 602, 360], ['wait', 700],
      ['move', 640, 600, 850], ['wait', 400],
    ] },
    backups: { start: 'backups', at: [700, 560], steps: [
      ['wait', 700], ['move', 1257, 391, 900], ['wait', 750], ['move', 1273, 626, 700], ['wait', 700], ['move', 1249, 729, 450], ['wait', 900],
      ['move', 936, 211, 950], ['wait', 120], ['click', 'schedules'], ['wait', 500],
      ['move', 1173, 460, 750], ['wait', 400], ['move', 1173, 555, 380], ['wait', 600], ['move', 1244, 298, 600], ['wait', 750],
      ['move', 822, 211, 750], ['wait', 120], ['click', 'backups'], ['wait', 350], ['move', 700, 560, 800], ['wait', 300],
    ] },
    launcher: { ...LAUNCHER, start: 'launcher-java', at: [470, 610], steps: [
      ['wait', 600], ['move', 88, 433, 750], ['wait', 120], ['click', 'launcher'], ['wait', 500],
      ['move', 620, 480, 850], ['wait', 600], ['move', 1085, 420, 750], ['wait', 700],
      ['move', 852, 220, 700], ['wait', 300], ['move', 652, 220, 380], ['wait', 300], ['move', 412, 220, 400], ['wait', 300], ['move', 306, 220, 300], ['wait', 600],
      ['move', 1310, 125, 1000], ['wait', 450], ['move', 1198, 125, 350], ['wait', 450], ['move', 1060, 125, 350], ['wait', 300], ['click'], ['wait', 1200],
      ['move', 78, 135, 1100], ['wait', 120], ['click', 'launcher-java'], ['wait', 350],
      ['move', 470, 610, 750], ['wait', 300],
    ] },
    friends: { start: 'players', at: [760, 640], steps: [
      ['wait', 700], ['move', 329, 624, 850], ['wait', 750], ['move', 620, 420, 800], ['wait', 700],
      ['move', 340, 211, 700], ['wait', 120], ['click', 'console'], ['wait', 500], ['move', 620, 285, 700], ['wait', 750],
      ['move', 1329, 661, 1100], ['wait', 800],
      ['move', 440, 211, 1100], ['wait', 120], ['click', 'players'], ['wait', 350], ['move', 760, 640, 800], ['wait', 300],
    ] },
  };
  const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = k => k * k * k * (k * (k * 6 - 15) + 10);
  const hand = k => smooth(Math.pow(k, 0.78));   // a hand speeds up fast and settles slowly

  function compile(scene) {
    const moves = [], pans = [], pages = [{ t: -1e9, name: scene.start }], clicks = [];
    let t = 0, pos = scene.at, bend = 1, left = clamp(pos[0] - H / 2, 0, W - H);
    pans.push({ t0: 0, t1: 0, left });
    for (const [op, ...a] of scene.steps) {
      if (op === 'wait') t += a[0];
      if (op === 'move') {
        const to = [a[0], a[1]], dx = to[0] - pos[0], dy = to[1] - pos[1];
        bend = -bend;
        moves.push({ t0: t, t1: t + a[2], from: pos, to, nx: -dy * 0.09 * bend, ny: dx * 0.09 * bend });
        // Pan only as far as needed to keep the cursor in a square picture
        const next = clamp(clamp(left, to[0] + 140 - H, to[0] - 140), 0, W - H);
        if (next !== left) pans.push({ t0: t, t1: t + a[2], left: left = next });
        pos = to; t += a[2];
      }
      if (op === 'click') {
        clicks.push({ t, x: pos[0], y: pos[1] });
        if (a[0]) pages.push({ t: t + 90, name: a[0] });
        t += 180;
      }
    }
    return { moves, pans, pages, clicks, length: t, start: scene.at };
  }

  function cursorAt(s, t) {
    let p = s.start;
    for (const m of s.moves) {
      if (t < m.t0) break;
      if (t >= m.t1) { p = m.to; continue; }
      const k = hand((t - m.t0) / (m.t1 - m.t0)), arc = 4 * k * (1 - k);
      return [lerp(m.from[0], m.to[0], k) + m.nx * arc, lerp(m.from[1], m.to[1], k) + m.ny * arc];
    }
    return p;
  }

  // The part of the screenshot that is on screen: left and width. That is all of
  // it, except in a square picture.
  function viewAt(s, t, aspect) {
    const w = Math.min(W, H * aspect), room = (W - w) / (W - H);
    let x = 0;
    for (const p of s.pans) {
      if (t < p.t0) break;
      x = t >= p.t1 ? p.left : lerp(x, p.left, smooth((t - p.t0) / (p.t1 - p.t0)));
    }
    return [x * room, w];
  }

  // ---- Cursor ----
  const ARROW = new Path2D('M1 1V19.2L5.6 14.9L8.7 22.1L12.2 20.6L9.1 13.6H15.4Z');
  function paintArrow(g, x, y, size) {
    const k = size / 23;
    g.save();
    g.translate(x, y); g.scale(k, k); g.translate(-1, -1);
    g.lineJoin = 'round';
    g.save(); g.translate(0.8, 1.6); g.globalAlpha *= 0.28; g.fillStyle = g.strokeStyle = '#000'; g.lineWidth = 2.4; g.stroke(ARROW); g.fill(ARROW); g.restore();
    g.strokeStyle = '#0b0f1f'; g.lineWidth = 2.6; g.stroke(ARROW);
    g.fillStyle = '#fff'; g.fill(ARROW);
    g.restore();
  }

  const images = {};
  function load(name) {
    return images[name] ||= (async () => {
      const img = new Image();
      img.src = `assets/shots/${name}.jpg`;
      await img.decode();
      return window.createImageBitmap ? createImageBitmap(img) : img;
    })();
  }

  function mount(root) {
    const scene = SCENES[root.dataset.showcase], s = compile(scene);
    const nav = Object.values(scene.nav || NAV), area = scene.page || PAGE;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const g = canvas.getContext('2d', { alpha: false });
    const layer = document.createElement('canvas'), lg = layer.getContext('2d');
    const page = document.createElement('canvas'), pg = page.getContext('2d');
    page.width = W; page.height = H;
    const sprite = document.createElement('canvas'), sg = sprite.getContext('2d');
    const button = root.querySelector('button');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');

    let shots = null, loading = false, playing = !reduced.matches, visible = false;
    let raf = 0, last = 0, time = 0, frameTime = 16, spriteSize = 0, still = '';
    const glow = new Map();

    function resize(entry) {
      const box = entry.devicePixelContentBoxSize?.[0];
      let w = box ? box.inlineSize : Math.round(entry.contentRect.width * devicePixelRatio);
      let h = box ? box.blockSize : Math.round(entry.contentRect.height * devicePixelRatio);
      const over = Math.max(1, w / 2400);
      w = Math.round(w / over); h = Math.round(h / over);
      if (!w || !h || (w === canvas.width && h === canvas.height)) return;
      canvas.width = layer.width = w; canvas.height = layer.height = h;
      still = '';
      if (shots) draw(time, 0);
    }

    function draw(t, dt) {
      // One whole frame of the monitor: trails join up without gaps, and a faster
      // monitor gets a shorter, crisper blur.
      const shutter = Math.min(SHUTTER, frameTime);
      const cw = canvas.width, ch = canvas.height, aspect = cw / ch;
      const css = cw / (root.clientWidth || cw);
      const view = viewAt(s, t, aspect), scale = cw / view[1];
      const point = cursorAt(s, t);

      // Current page, and how far the change to it has got
      let i = s.pages.length - 1;
      while (s.pages[i].t > t) i--;
      const now = s.pages[i], change = i ? clamp((t - now.t) / SWITCH, 0, 1) : 1;

      // Hover states ease in and out
      let settling = false;
      const hits = [...nav, ...(HITS[now.name] || [])];
      for (const r of new Set([...hits, ...glow.keys()])) {
        const inside = hits.includes(r) && point[0] >= r[0] && point[0] <= r[0] + r[2] && point[1] >= r[1] && point[1] <= r[1] + r[3];
        const old = glow.get(r) || 0, next = clamp(old + (inside ? dt : -dt) / 110, 0, 1);
        if (next !== old) settling = true;
        if (next) glow.set(r, next); else glow.delete(r);
      }
      const click = s.clicks.find(c => t >= c.t && t < c.t + 480);

      // Nothing moved since the last frame: leave the canvas alone
      const past = cursorAt(s, t - shutter), old = viewAt(s, t - shutter, aspect);
      const key = [now.name, change, ...view, ...point, ...past, ...old].join();
      if (key === still && !settling && !click) return;
      still = click || settling ? '' : key;

      // Page. The next one fades in and slides into place while the sidebar stays still.
      let source = shots[now.name];
      if (change < 1) {
        const before = s.pages[i - 1].name, rest = (1 - change) ** 4;
        const side = DEEPER.includes(now.name) - DEEPER.includes(before);
        const dx = 28 * side * rest, dy = side ? 0 : 20 * rest;
        const top = DEEPER.includes(now.name) && !side ? TABS : area[1];
        pg.globalAlpha = 1; pg.drawImage(shots[before], 0, 0);
        pg.globalAlpha = 1 - (1 - change) ** 3;
        pg.save(); pg.beginPath(); pg.rect(0, 0, W, top); pg.rect(0, top, area[0], H); pg.clip();
        pg.drawImage(source, 0, 0); pg.restore();
        pg.save(); pg.beginPath(); pg.rect(area[0], top, W, H); pg.clip();
        pg.drawImage(source, dx, dy); pg.restore();
        source = page;
      }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      const n = clamp(Math.ceil(Math.abs(view[0] - old[0]) * scale / 1.5), 1, MAX_PAN);
      for (let j = 0; j < n; j++) {
        const v = n === 1 ? view : viewAt(s, t - shutter * j / (n - 1), aspect);
        g.globalAlpha = 1 / (j + 1);
        g.drawImage(source, v[0], 0, v[1], v[1] / aspect, 0, 0, cw, ch);
      }

      // Hover and click feedback
      const X = x => (x - view[0]) * scale, Y = y => y * scale;
      for (const [r, a] of glow) {
        g.globalAlpha = a * (click && t < click.t + 140 ? 0.26 : 0.14);
        g.fillStyle = '#ddd6fe';
        g.beginPath(); g.roundRect(X(r[0]), Y(r[1]), r[2] * scale, r[3] * scale, r[4] * scale); g.fill();
      }
      if (click) {
        const k = (t - click.t) / 480, out = 1 - (1 - k) ** 3;
        g.globalAlpha = (1 - k) * 0.8; g.strokeStyle = '#ddd6fe'; g.lineWidth = 2 * css * (1 - k * 0.6);
        g.beginPath(); g.arc(X(click.x), Y(click.y), (4 + 22 * out) * css, 0, 7); g.stroke();
      }

      // Cursor
      const press = click ? 1 - 0.16 * Math.sin(Math.PI * clamp((t - click.t) / 190, 0, 1)) : 1;
      const size = clamp(root.clientWidth / 40, 19, 27) * css * press;
      const sample = q => {
        const v = viewAt(s, q, aspect), c = cursorAt(s, q);
        return [(c[0] - v[0]) * scale, c[1] * scale];
      };
      const a = sample(t), b = sample(t - shutter), dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
      g.globalAlpha = 1;
      if (dist < 0.75) { paintArrow(g, a[0], a[1], size); return; }

      if (Math.abs(spriteSize - size) > 0.2) {
        spriteSize = size;
        sprite.width = sprite.height = Math.ceil(size * 2.6);
        paintArrow(sg, size * 0.4, size * 0.4, size * 2);   // twice the size, so it stays sharp
      }
      const m = clamp(Math.ceil(dist / 1.25), 2, MAX_CURSOR), full = sprite.width / 2, pad = size * 0.2;
      const x0 = Math.floor(Math.min(a[0], b[0]) - size), y0 = Math.floor(Math.min(a[1], b[1]) - size);
      const w = Math.ceil(Math.abs(a[0] - b[0]) + size * 3), h = Math.ceil(Math.abs(a[1] - b[1]) + size * 3);
      lg.clearRect(0, 0, layer.width, layer.height);
      lg.globalCompositeOperation = 'lighter'; lg.globalAlpha = 1 / m; lg.imageSmoothingQuality = 'high';
      for (let j = 0; j < m; j++) {
        const q = sample(t - shutter * j / (m - 1));
        lg.drawImage(sprite, q[0] - pad - x0, q[1] - pad - y0, full, full);
      }
      g.drawImage(layer, 0, 0, w, h, x0, y0, w, h);
    }

    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(now - last, 60) : 0;
      last = now; time += dt;
      if (dt) frameTime += (dt - frameTime) * 0.05;
      if (time >= s.length) time -= s.length;
      draw(time, dt);
    }

    async function update() {
      const run = playing && visible && !document.hidden;
      button.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
      root.classList.toggle('paused', !playing);
      if (run && !shots) {
        if (loading) return;
        loading = true;
        const names = [...new Set(s.pages.map(p => p.name))];
        try {
          const loaded = await Promise.all(names.map(load));
          shots = Object.fromEntries(names.map((n, i) => [n, loaded[i]]));
        } catch { loading = false; return; }   // the still picture underneath stays
        draw(0, 0);
        canvas.classList.add('ready');
        return update();
      }
      if (run && !raf) { last = 0; raf = requestAnimationFrame(tick); }
      if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    root.insertBefore(canvas, button);
    const sizes = new ResizeObserver(e => resize(e[0]));
    try { sizes.observe(canvas, { box: 'device-pixel-content-box' }); } catch { sizes.observe(canvas); }
    const seen = new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; update(); }, { rootMargin: '120px' });
    seen.observe(root);
    document.addEventListener('visibilitychange', update);
    reduced.addEventListener('change', () => { playing = !reduced.matches; update(); });
    button.hidden = false;
    button.addEventListener('click', () => { playing = !playing; update(); });
    update();

    // For tests: jump to a moment and draw it
    root.seek = t => { playing = false; update(); time = t; still = ''; if (shots) draw(t, 1000); return s.length; };
  }

  // ---- The window leans towards the mouse, like a game card in Steam ----
  const LEAN = 5;                 // most degrees at the edges; negative leans away from the mouse
  function lean(root) {
    const box = document.createElement('div'), shine = document.createElement('div');
    box.className = 'tilt'; shine.className = 'shine';
    root.before(box); box.append(root); root.querySelector('button').before(shine);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let to = [0, 0, 0], at = [0, 0, 0], raf = 0, last = 0;   // across, down (-1 to 1), strength

    const frame = now => {
      const k = 1 - Math.exp(-(last ? Math.min(now - last, 60) : 7) / 95);   // the same speed at any refresh rate
      last = now;
      at = at.map((v, i) => v + (to[i] - v) * k);
      const done = at.every((v, i) => Math.abs(v - to[i]) < 0.002);
      if (done) at = to;
      const [x, y, on] = at;
      // Flat again without a transform, so the picture is perfectly sharp at rest
      root.style.transform = on ? `rotateX(${-y * on * LEAN}deg) rotateY(${x * on * LEAN}deg)` : '';
      shine.style.opacity = on;
      shine.style.transform = `translate(${(x + 1) * root.clientWidth / 2}px, ${(y + 1) * root.clientHeight / 2}px)`;
      raf = done ? 0 : requestAnimationFrame(frame);
    };
    const go = next => { to = next; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

    box.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || still.matches) return;
      const r = box.getBoundingClientRect();
      go([clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1), clamp((e.clientY - r.top) / r.height * 2 - 1, -1, 1), 1]);
    });
    box.addEventListener('pointerleave', () => go([to[0], to[1], 0]));
  }

  document.querySelectorAll('[data-showcase]').forEach(root => { mount(root); lean(root); });

  // ---- Snow, from December to February ----
  const snow = document.querySelector('.snow');
  const month = new Date().getMonth();
  if (snow && (month === 11 || month < 2) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const g = snow.getContext('2d');
    let flakes = [], w = 0, h = 0, ratio = 1, raf = 0, last = 0;
    const setup = () => {
      ratio = Math.min(devicePixelRatio, 2);
      w = snow.clientWidth; h = snow.clientHeight;
      snow.width = w * ratio; snow.height = h * ratio;
      flakes = Array.from({ length: Math.round(w * h / 14000) }, () => {
        const near = Math.random();
        return { x: Math.random() * w, y: Math.random() * h, near, v: 14 + near * 30, p: Math.random() * 7, plus: near > 0.55 };
      });
    };
    const frame = now => {
      raf = requestAnimationFrame(frame);
      const dt = last ? Math.min(now - last, 60) / 1000 : 0;
      last = now;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v * dt; f.p += dt * 0.7;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        const x = f.x + Math.sin(f.p) * 9, y = f.y;
        g.globalAlpha = 0.35 + f.near * 0.5;
        if (f.plus) { g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); } else g.fillRect(x, y, 3, 3);
      }
    };
    const watch = new IntersectionObserver(e => {
      const on = e[e.length - 1].isIntersecting;
      if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
    });
    const fit = new ResizeObserver(setup);
    fit.observe(snow); watch.observe(snow);
  }

  // ---- The install command ----
  const command = document.querySelector('.command code'), copy = document.querySelector('.command button');
  copy.addEventListener('click', () => {
    getSelection().selectAllChildren(command);
    // The older way to copy: it needs no permission, and if it fails the command stays selected for Ctrl+C
    if (!document.execCommand('copy')) return;
    getSelection().removeAllRanges();
    copy.textContent = 'Copied';
    setTimeout(() => { copy.textContent = 'Copy'; }, 1800);
  });

  // ---- Newest version next to the install buttons ----
  fetch('https://api.github.com/repos/lucieneth/unlucky-hosting/releases/latest')
    .then(r => r.ok ? r.json() : Promise.reject())
    .then(release => {
      const text = `Version ${release.tag_name.replace(/^v/, '')}`;
      document.querySelectorAll('[data-release]').forEach(el => { el.textContent = text; });
    })
    .catch(() => {});   // the text in the page stays
}
