/* 行旅手帖 · 页首飘雪（Canvas，可关闭，尊重减少动效设置） */
(() => {
  const hero = document.querySelector('.dz-hero');
  if (!hero) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.className = 'snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let button = null;
  if (!reduce) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'snow-toggle';
    button.setAttribute('aria-pressed', 'true');
    button.textContent = '飘雪 · 开';
    hero.appendChild(button);
  }

  let width = 0, height = 0, dpr = 1, flakes = [], raf = null;
  let enabled = !reduce;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = hero.clientWidth || 1;
    height = hero.clientHeight || 1;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 640 ? 16 : 26;
    if (flakes.length !== count) {
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1.1 + Math.random() * 2.1,
        vy: 0.28 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.26 + Math.random() * 0.42
      }));
    }
  }

  function draw() {
    if (!enabled || document.hidden) { raf = null; return; }
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.phase += 0.014;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.phase) * 0.22;
      if (f.y > height + 6) { f.y = -6; f.x = Math.random() * width; }
      if (f.x > width + 6) f.x = -6;
      if (f.x < -6) f.x = width + 6;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 251, 255, ' + f.alpha.toFixed(2) + ')';
      ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  }

  function syncUI() {
    if (button) {
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? '飘雪 · 开' : '飘雪 · 关';
    }
    if (enabled) {
      resize();
      if (!raf) raf = requestAnimationFrame(draw);
    } else {
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      ctx.clearRect(0, 0, width, height);
    }
  }

  if (button) button.addEventListener('click', () => { enabled = !enabled; syncUI(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && enabled && !raf) raf = requestAnimationFrame(draw); });
  window.addEventListener('resize', resize, { passive: true });
  resize();
  syncUI();
})();
