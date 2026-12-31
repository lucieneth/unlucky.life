(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px) and (min-height: 560px)');
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  /* ---- Frame loop. Runs only while something moves, and every step is scaled by the real
     frame time, so it looks the same at 60 and 180 Hz and only gets smoother. ---- */
  const jobs = [];
  let raf = 0, last = 0;
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 1 / 120;
    last = now;
    let busy = false;
    for (const job of jobs) busy = job(dt, now) || busy;
    raf = busy ? requestAnimationFrame(frame) : 0;
  }
  // Follows a target with exponential decay; returns false once it has arrived.
  const follow = (o, target, speed, dt, eps = .0004) => {
    if (Math.abs(target - o.v) < eps) { const moved = o.v !== target; o.v = target; return moved; }
    o.v += (target - o.v) * (1 - Math.exp(-speed * dt));
    return true;
  };

  /* ---- Layout, measured once per resize instead of every frame ---- */
  const hero = $('.hero'), heroText = $('.hero-text'), menu = $('.menu'), opens = $('.opens');
  const [world, blur] = $$('.world'), shade = $('.shade');
  const stage = $('.stage'), feats = $$('.feat'), rail = $('.rail');
  let vh = 1, heroLen = 1, stageTop = 0, step = 1, wide = false, menuScale = 1, menuOffset = 0;
  stage.style.setProperty('--n', feats.length);
  function measure() {
    const wasWide = wide;
    wide = desktop.matches && !still.matches;
    root.classList.toggle('wide', wide);
    if (!wide) root.classList.remove('pinned');
    vh = innerHeight;
    drawnHero = '';
    if (wide && !document.fullscreenElement) {
      // Leave space for the fixed header above and the keyboard hint below.
      const controls = $('.menu-controls', menu).offsetHeight + 10;
      menuScale = Math.min(innerWidth * .94 / menu.offsetWidth, (vh - 144) / (menu.offsetHeight + controls));
      menuOffset = 8 + controls * menuScale / 2;
    }
    heroLen = Math.max(1, hero.offsetHeight - vh);
    stageTop = stage.getBoundingClientRect().top + scrollY;
    step = (stage.offsetHeight - vh) / feats.length;
    if (!wide) {
      menu.classList.remove('zoomed');
      for (const el of [heroText, menu, world, blur, shade, opens]) el.style.cssText = '';
    }
    if (wasWide !== wide) {
      clips.forEach(refresh);
    }
    wake();
  }

  /* ---- Hero ---- */
  const menus = $$('figure', menu), menuButtons = $$('[aria-controls]', menu);
  function chooseMenu(selected) {
    if (selected.classList.contains('selected')) return;
    const focusTab = selected.contains(document.activeElement);
    menus.forEach((figure, i) => {
      figure.classList.toggle('selected', figure === selected);
      menuButtons[i].setAttribute('aria-pressed', figure === selected);
      if (focusTab && figure === selected) menuButtons[i].focus({ preventScroll: true });
    });
    clips.forEach(refresh);
  }
  menus.forEach((figure, i) => {
    menuButtons[i].onclick = () => chooseMenu(figure);
    figure.onclick = () => chooseMenu(figure);
  });
  const expand = $('.expand', menu);
  expand.hidden = !document.fullscreenEnabled;
  expand.onclick = () => document.fullscreenElement ? document.exitFullscreen() : menu.requestFullscreen();
  document.addEventListener('fullscreenchange', () => {
    expand.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    expand.setAttribute('aria-label', expand.title);
    measure();
  });
  const open = { v: 0 }, px = { v: 0 }, py = { v: 0 };
  let mx = 0, my = 0, drawnHero = '';
  jobs.push(dt => {
    if (!wide) return false;
    const target = clamp(scrollY / (heroLen * .72));
    const a = follow(open, target, 13, dt), b = follow(px, mx, 6, dt), c = follow(py, my, 6, dt);
    const key = open.v + '|' + px.v + '|' + py.v;
    if (key !== drawnHero && scrollY < heroLen + vh) {
      drawnHero = key;
      const t = ease(open.v), k = 1 - t;
      menu.classList.toggle('zoomed', t > .35);
      menu.style.transform = `translate3d(${17.5 * k}vw, ${t * menuOffset}px, 0) rotateY(${(-6 + px.v * 2) * k}deg) rotateX(${(2 - py.v) * k}deg) scale(${mix(1, menuScale, t)})`;
      heroText.style.transform = `translate3d(${-t * 8}vw, ${-t * 10}vh, 0)`;
      heroText.style.opacity = clamp(1 - open.v * 2.4);
      heroText.style.visibility = open.v > .45 ? 'hidden' : '';
      world.style.transform = blur.style.transform = `translate3d(${px.v * -1.1}%, ${py.v * -1.1}%, 0) scale(${1 + t * .06})`;
      blur.style.opacity = clamp(open.v * 1.5 - .3);
      shade.style.opacity = mix(1, .75, t);
      opens.style.opacity = clamp(open.v * 5 - 4);
    }
    return a || b || c;
  });
  addEventListener('pointermove', e => {
    if (!wide || e.pointerType !== 'mouse' || scrollY > heroLen + vh) return;
    mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / vh * 2 - 1; wake();
  }, { passive: true });

  /* ---- Pinned stage ---- */
  let current = -1;
  const bars = feats.map((f, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.append(f.dataset.name, document.createElement('i'));
    b.onclick = () => scrollTo({ top: stageTop + step * (i + .35), behavior: 'smooth' });
    rail.append(b);
    return b;
  });
  const bar = { v: 0 };
  function show(i) {
    if (i === current) return;
    const before = current;
    current = i;
    feats.forEach((f, n) => {
      f.classList.toggle('on', n === i);
      f.classList.toggle('prev', n === before);
      f.classList.toggle('after', n > i);
      bars[n].setAttribute('aria-current', n === i);
      bars[n].lastChild.style.transform = `scaleX(${n < i ? 1 : 0})`;
    });
    const cmd = $('[data-type]', feats[i]);
    if (cmd && wide) type(cmd);
    clips.forEach(refresh);
  }
  jobs.push(dt => {
    if (!wide) return false;
    root.classList.toggle('pinned', scrollY > stageTop - 60 && scrollY < stageTop + stage.offsetHeight - vh + 60);
    const pos = clamp((scrollY - stageTop) / step, 0, feats.length - .0001);
    show(Math.floor(pos));
    const moving = follow(bar, pos, 16, dt);
    bars[current].lastChild.style.transform = `scaleX(${clamp(bar.v - current)})`;
    return moving;
  });

  // Types a chat command out, one character at a time. The full text stays in the page for screen readers.
  function type(el) {
    const text = el.dataset.type ||= el.textContent;
    clearInterval(el.timer);
    el.setAttribute('aria-label', text);
    el.style.minWidth = el.offsetWidth + 'px';
    let n = 0;
    el.textContent = '\u00a0';
    el.timer = setInterval(() => {
      el.textContent = text.slice(0, ++n) + (n < text.length ? '_' : '');
      if (n >= text.length) clearInterval(el.timer);
    }, 48);
  }

  /* ---- Headings: outline first, then placed word by word ---- */
  for (const h of $$('[data-place]')) {
    h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(' ');
  }
  const placer = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('placed'); placer.unobserve(e.target); }
  }), { rootMargin: '0px 0px -22% 0px' });
  $$('[data-place]').forEach(h => placer.observe(h));

  /* ---- Clips. clips/clips.json lists what has been recorded; anything missing keeps its still.
     Fast screens get the 180 fps file, everything else gets 60. ---- */
  const clips = $$('figure[data-clip]').map(el => ({ el, id: el.dataset.clip, seen: false }));
  let paused = still.matches || !!navigator.connection?.saveData, have = {}, fast = false;
  const inView = new IntersectionObserver(es => es.forEach(e => {
    const c = clips.find(c => c.el === e.target);
    c.seen = e.intersectionRatio >= .25; refresh(c);
  }), { threshold: .25 });
  const active = c => {
    if (!c.seen || document.hidden) return false;
    const feat = c.el.closest('.feat');
    if (feat && wide) return feat.classList.contains('on');
    if (c.el.parentElement === menu) return c.el.classList.contains('selected');
    if (c.el.dataset.tab) return c.el.classList.contains('on');
    return true;
  };
  function refresh(c) {
    if (!have[c.id] || c.failed) return;
    const on = active(c);
    // Let fast scrolling pass intermediate features without downloading each video.
    if (!on) { clearTimeout(c.timer); c.timer = 0; }
    if (on && !c.video) {
      if (c.el.dataset.enter && !paused) {
        c.timer ||= setTimeout(() => {
          c.timer = 0;
          if (active(c)) { mount(c); refresh(c); }
        }, 160);
        return;
      }
      mount(c);
    }
    if (!c.video) return;
    c.button.tabIndex = on ? 0 : -1;
    if (on && !paused) {
      if (!c.active && c.el.dataset.enter) c.video.currentTime = 0;
      c.video.play().catch(err => { if (err.name === 'NotAllowedError') pause(true); });
    }
    else c.video.pause();
    c.active = on;
  }
  function mount(c) {
    clearTimeout(c.timer);
    const info = have[c.id], v = c.video = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', width: info.w, height: info.h });
    v.setAttribute('aria-hidden', 'true');
    const b = c.button = document.createElement('button');
    b.type = 'button'; b.className = 'toggle'; b.onclick = () => pause(!paused);
    label(b);
    const poster = $('img', c.el);
    poster.after(v);
    c.el.append(b);
    v.style.opacity = 0;
    v.onplaying = () => { v.style.opacity = 1; };
    const fallback = `clips/${c.id}-60.mp4`;
    v.onerror = () => {
      v.style.opacity = 0;
      if (!v.src.endsWith(fallback)) { v.src = fallback; refresh(c); }
      else { c.failed = true; v.remove(); b.remove(); }
    };
    v.src = fast && info.fps > 60 ? `clips/${c.id}.webm` : fallback;
  }
  const label = b => { b.textContent = paused ? 'Play' : 'Pause'; b.setAttribute('aria-pressed', paused); };
  function pause(p) { paused = p; $$('.toggle').forEach(label); clips.forEach(refresh); wake(); }
  document.addEventListener('visibilitychange', () => clips.forEach(refresh));

  // Median frame time over a short sample: a real reading of this screen, not a guess.
  const sampleHz = () => new Promise(done => {
    const t = [];
    const f = now => { t.push(now); t.length < 40 ? requestAnimationFrame(f) : done(1000 / t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b)[19]); };
    requestAnimationFrame(f);
  });
  async function setupClips() {
    // Local file previews cannot fetch JSON. All paired exports include a 60 fps MP4.
    if (location.protocol === 'file:') {
      for (const { id, el } of clips) {
        const img = $('img', el);
        have[id] = { w: +img.getAttribute('width'), h: +img.getAttribute('height'), fps: 180 };
      }
    } else {
      try { have = await (await fetch('clips/clips.json', { cache: 'no-cache' })).json(); } catch { return; }
    }
    if (!Object.keys(have).length) return;
    if (!paused && navigator.mediaCapabilities && await sampleHz() > 90) {
      const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/webm; codecs="vp09.00.52.08"', width: 1920, height: 1080, bitrate: 16e6, framerate: 180 } }).catch(() => null);
      fast = !!(r && r.supported && r.smooth);
    }
    clips.forEach(c => inView.observe(c.el));
  }

  /* ---- Tabs ---- */
  const screens = $$('.screens figure'), tabs = $('.tabs'), HOLD = 7;
  let tab = 0, held = 0, tabsSeen = false, tabsBusy = false;
  const heads = screens.map((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.role = 'tab'; b.id = 'tab-' + i;
    s.id = 'screen-' + i; s.setAttribute('role', 'tabpanel'); s.setAttribute('aria-labelledby', b.id);
    b.setAttribute('aria-controls', s.id);
    b.append(s.dataset.tab, document.createElement('i'));
    b.onclick = () => { pick(i); auto = false; };
    tabs.append(b);
    return b;
  });
  let auto = !still.matches;
  tabs.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); auto = false;
    pick((tab + d + heads.length) % heads.length); heads[tab].focus();
  });
  function pick(i, first) {
    const box = $('.screens'), dir = i >= tab ? 1 : -1;
    if (i === tab && !first) return;
    box.style.setProperty('--dir', dir);
    screens[i].classList.add('next');
    void screens[i].offsetWidth;
    screens[i].classList.remove('next');
    tab = i; held = 0;
    screens.forEach((s, n) => s.classList.toggle('on', n === i));
    heads.forEach((h, n) => {
      h.setAttribute('aria-selected', n === i); h.tabIndex = n === i ? 0 : -1;
      h.lastChild.style.transform = `scaleX(${n === i && !auto ? 1 : 0})`;
    });
    // Keep the chosen tab visible on phones without moving the page.
    tabs.scrollTo({ left: heads[i].offsetLeft - (tabs.clientWidth - heads[i].offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' });
    $('img', screens[i]).loading = 'eager';
    const next = $('img', screens[(i + 1) % screens.length]); next.loading = 'eager';
    clips.forEach(refresh);
  }
  pick(0, true);
  jobs.push(dt => {
    if (!tabsSeen || paused || still.matches) return false;
    if (!auto) { heads[tab].lastChild.style.transform = 'scaleX(1)'; return false; }
    if (tabsBusy) return false;
    held += dt;
    const v = $('video', screens[tab]), len = v && v.duration ? Math.max(HOLD, v.duration) : HOLD;
    if (held >= len) pick((tab + 1) % screens.length);
    heads[tab].lastChild.style.transform = `scaleX(${clamp(held / len)})`;
    return true;
  });
  new IntersectionObserver(([e]) => { tabsSeen = e.intersectionRatio >= .3; wake(); }, { threshold: .3 }).observe($('.screens'));
  for (const [on, off] of [['pointerenter', 'pointerleave'], ['focusin', 'focusout']]) {
    $('.screens').addEventListener(on, () => tabsBusy = true);
    $('.screens').addEventListener(off, () => { tabsBusy = false; wake(); });
  }

  /* ---- Module search and belt ---- */
  const all = MODULES.flatMap(([cat, list]) => list.map(([name, what]) => ({ name, what, cat })));
  const input = $('.search input'), cats = $('.cats'), found = $('.found'), belt = $('.belt'), count = $('.count');
  let cat = '';
  for (const [name, list] of MODULES) {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `${name} <small>${list.length}</small>`;
    b.setAttribute('aria-pressed', false);
    b.onclick = () => { cat = cat === name ? '' : name; [...cats.children].forEach(c => c.setAttribute('aria-pressed', c === b && !!cat)); search(); };
    cats.append(b);
  }
  const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt()};`);
  function search() {
    const q = input.value.trim().toLowerCase();
    const idle = !q && !cat;
    belt.hidden = !idle; found.hidden = idle;
    if (idle) { count.textContent = ''; wake(); return; }
    const hits = all.filter(m => (!cat || m.cat === cat) && (!q || (m.name + ' ' + m.what).toLowerCase().includes(q)))
      .sort((a, b) => q ? b.name.toLowerCase().includes(q) - a.name.toLowerCase().includes(q) : 0);
    count.textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'module' : 'modules'}` : `No modules found. Try a different name or category.`;
    const hl = s => { const i = q ? s.toLowerCase().indexOf(q) : -1; return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + q.length)) + '</mark>' + esc(s.slice(i + q.length)); };
    found.innerHTML = hits.map((m, i) => `<li style="--i:${i}"><b>${hl(m.name)}</b><span>${hl(m.what)}</span></li>`).join('');
  }
  input.addEventListener('input', search);

  const ROWS = 5;
  const rows = Array.from({ length: ROWS }, (_, r) => {
    const el = document.createElement('div');
    el.className = 'row';
    const names = all.filter((_, i) => i % ROWS === r);
    for (const copy of [0, 1]) for (const m of names) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = m.name; b.tabIndex = -1;
      if (copy) b.setAttribute('aria-hidden', true);
      b.onclick = () => { input.value = m.name; search(); input.focus({ preventScroll: true }); };
      el.append(b);
    }
    belt.append(el);
    return { el, x: 0, half: 1, speed: (r % 2 ? 1 : -1) * (34 + r * 7) };
  });
  const measureRows = () => rows.forEach(r => { r.half = r.el.scrollWidth / 2 || 1; });
  let beltSeen = false, beltHover = false, lastY = scrollY;
  const push = { v: 0 }, pace = { v: 1 };
  jobs.push(dt => {
    const dy = scrollY - lastY; lastY = scrollY;
    if (!beltSeen || belt.hidden || still.matches) return false;
    follow(push, clamp(Math.abs(dy) / dt / 260, 0, 9), 7, dt);
    follow(pace, beltHover ? 0 : 1, 9, dt);
    for (const r of rows) {
      r.x = (r.x + r.speed * (pace.v + push.v) * dt) % r.half;
      r.el.style.transform = `translate3d(${r.x > 0 ? r.x - r.half : r.x}px, 0, 0)`;
    }
    return true;
  });
  new IntersectionObserver(([e]) => { beltSeen = e.isIntersecting; lastY = scrollY; wake(); }).observe(belt);
  belt.addEventListener('pointerenter', e => beltHover = e.pointerType === 'mouse');
  belt.addEventListener('pointerleave', () => beltHover = false);

  /* ---- FPS numbers roll up from the Sodium result ---- */
  const rolls = $$('[data-roll]').map(el => ({ el, to: +el.textContent, from: +el.dataset.roll, t: -1 }));
  new IntersectionObserver((es, o) => es.forEach(e => {
    if (!e.isIntersecting || still.matches) return;
    o.disconnect(); rolls.forEach((r, i) => { r.t = -.12 * i; r.go = true; r.el.textContent = r.from; }); wake();
  }), { threshold: .4 }).observe($('.frames table'));
  jobs.push(dt => {
    let busy = false;
    for (const r of rolls) if (r.go) {
      r.t += dt / 1.1;
      r.el.textContent = Math.round(mix(r.from, r.to, 1 - Math.pow(1 - clamp(r.t), 4)));
      if (r.t >= 1) r.go = false; else busy = true;
    }
    return busy;
  });

  /* ---- Newest release straight from GitHub; the page already links to the latest one without it ---- */
  fetch('https://api.github.com/repos/lucieneth/UnluckyUtilityMod/releases/latest').then(r => r.ok ? r.json() : null).then(rel => {
    if (rel) $$('[data-until]').forEach(el => el.hidden = el.dataset.until !== rel.tag_name);
    const jar = rel?.assets?.find(a => a.name.endsWith('.jar'));
    if (!jar) return;
    $$('[data-version]').forEach(el => el.textContent = rel.tag_name);
    $$('[data-jar]').forEach(el => el.href = jar.browser_download_url);
  }).catch(() => {});

  addEventListener('scroll', () => { root.classList.toggle('scrolled', scrollY > (wide ? heroLen * .9 : 40)); wake(); }, { passive: true });
  addEventListener('resize', () => { measure(); measureRows(); });
  still.addEventListener('change', () => { pause(still.matches); measure(); });
  document.fonts.ready.then(() => { measure(); measureRows(); });
  new ResizeObserver(() => { stageTop = stage.getBoundingClientRect().top + scrollY; }).observe(document.body);
  measure(); measureRows(); setupClips();
})();
