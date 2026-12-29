{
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
}
