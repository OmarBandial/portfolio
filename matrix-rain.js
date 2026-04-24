/* Matrix code rain — scroll-reactive canvas (perf-optimized) */
(function(){
  const canvas = document.getElementById('matrix-rain');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });

  const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ0123456789<>{}[]=/\\';

  let width = 0, height = 0, cols = 0;
  let drops = [];
  const FONT_SIZE = 16;

  const state = {
    density: 1.0,
    speed: 1.0,
    intensity: 1.0,
    scrollBoost: 0,
    paused: false,
  };
  window.__matrixRain = state;

  function resize(){
    // Cap DPR at 1 for perf — visual cost is minimal on a bg canvas
    const dpr = 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spacing = FONT_SIZE * (1.0 / Math.max(0.3, state.density));
    cols = Math.floor(width / spacing);
    drops = new Array(cols).fill(0).map((_, i) => ({
      y: Math.random() * -height,
      speed: 0.35 + Math.random() * 0.6,
      len: 10 + Math.floor(Math.random() * 20),
      x: i * spacing + spacing * 0.5,
      spawn: Math.random() * 200,
    }));
  }

  // Pause when tab not visible
  document.addEventListener('visibilitychange', () => {
    state.paused = document.hidden;
  });

  function draw(){
    if (state.paused) { requestAnimationFrame(draw); return; }

    // trailing fade
    ctx.fillStyle = 'rgba(0, 0, 0, 0.09)';
    ctx.fillRect(0, 0, width, height);

    ctx.font = FONT_SIZE + 'px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    // shadowBlur removed: it's the single biggest perf killer on canvas text
    ctx.shadowBlur = 0;

    const step = state.speed * (1 + state.scrollBoost * 1.5);
    const bright = state.intensity;

    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (d.spawn > 0) { d.spawn -= 1; continue; }

      // draw head (bright)
      const headAlpha = Math.min(1, 1 * bright);
      ctx.fillStyle = 'rgba(220,255,225,' + headAlpha + ')';
      ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], d.x, d.y);

      // draw a short bright tail
      for (let k = 1; k < 3; k++) {
        const y = d.y - k * FONT_SIZE;
        if (y < -FONT_SIZE || y > height) continue;
        const a = (0.85 - k * 0.12) * bright;
        ctx.fillStyle = 'rgba(125,255,159,' + a + ')';
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], d.x, y);
      }

      // the long dim trail — fewer iterations
      const dimCount = Math.min(d.len, 18);
      for (let k = 3; k < dimCount; k++) {
        const y = d.y - k * FONT_SIZE;
        if (y < -FONT_SIZE || y > height) continue;
        const a = Math.max(0.04, (1 - k / dimCount) * 0.55) * bright;
        ctx.fillStyle = 'rgba(0,255,65,' + a + ')';
        ctx.fillText(GLYPHS[(Math.random() * GLYPHS.length) | 0], d.x, y);
      }

      d.y += d.speed * FONT_SIZE * step * 0.22;
      if (d.y - d.len * FONT_SIZE > height) {
        d.y = Math.random() * -100;
        d.speed = 0.35 + Math.random() * 0.6;
        d.len = 10 + Math.floor(Math.random() * 20);
      }
    }

    requestAnimationFrame(draw);
  }

  // Scroll boost decays over time
  let lastScroll = window.scrollY;
  window.addEventListener('scroll', () => {
    const delta = Math.abs(window.scrollY - lastScroll);
    state.scrollBoost = Math.min(1, state.scrollBoost + delta / 1000);
    lastScroll = window.scrollY;
  }, { passive: true });
  setInterval(() => { state.scrollBoost *= 0.85; }, 60);

  window.__matrixRainResize = resize;

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 100);
  });
  resize();
  draw();
})();
