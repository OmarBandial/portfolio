/* Custom cursor + magnetic hover + decrypt-on-scroll */
(function(){
  // ─── Custom cursor ───────────────────────────────────────────
  const wrap = document.createElement('div');
  wrap.className = 'cursor-wrap';
  wrap.innerHTML = `
    <div class="cursor-cross"></div>
    <div class="cursor-ring"></div>
    <div class="cursor-dot"></div>
  `;
  document.body.appendChild(wrap);

  let tx = window.innerWidth / 2, ty = window.innerHeight / 2;
  let cx = tx, cy = ty;

  window.addEventListener('mousemove', (e) => {
    tx = e.clientX;
    ty = e.clientY;
  });

  (function tick(){
    cx += (tx - cx) * 0.35;
    cy += (ty - cy) * 0.35;
    wrap.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    requestAnimationFrame(tick);
  })();

  // hover affordance on interactive elements
  document.addEventListener('mouseover', (e) => {
    if (e.target.closest('a, button, .btn, .project-card, .skill-item, .contact-item, [data-magnetic]')) {
      wrap.classList.add('hover');
    }
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('a, button, .btn, .project-card, .skill-item, .contact-item, [data-magnetic]')) {
      wrap.classList.remove('hover');
    }
  });

  // ─── Magnetic hover on buttons ──────────────────────────────
  const magnets = () => document.querySelectorAll('.btn, [data-magnetic]');
  let rafId;
  document.addEventListener('mousemove', (e) => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = null;
      magnets().forEach((el) => {
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width/2, cy = r.top + r.height/2;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        const dist = Math.hypot(dx, dy);
        const pull = 120;
        if (dist < pull) {
          const f = (1 - dist / pull) * 12;
          el.style.transform = `translate(${(dx/dist)*f}px, ${(dy/dist)*f}px)`;
        } else {
          el.style.transform = '';
        }
      });
    });
  });

  // ─── Decrypt-on-scroll ──────────────────────────────────────
  const GLYPHS = '!<>-_\\/[]{}—=+*^?#@$%&01';
  function scramble(el, finalText, duration = 900) {
    const start = performance.now();
    const chars = finalText.split('');
    const len = chars.length;
    function frame(now){
      const p = Math.min(1, (now - start) / duration);
      let out = '';
      for (let i = 0; i < len; i++) {
        const charProgress = Math.max(0, (p * len * 1.3) - i);
        if (charProgress > 1 || chars[i] === ' ' || chars[i] === '\n') {
          out += chars[i];
        } else if (charProgress > 0) {
          out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        } else {
          out += ' ';
        }
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(frame);
      else el.textContent = finalText;
    }
    requestAnimationFrame(frame);
  }
  window.__decryptScramble = scramble;

  // ─── Re-run reveals on both enter + leave (up + down animations) ───
  const io = new IntersectionObserver((entries) => {
    entries.forEach((ent) => {
      const el = ent.target;
      if (ent.isIntersecting) {
        if (el.classList.contains('reveal')) {
          el.classList.add('in');
        }
        if (el.hasAttribute('data-decrypt') && !el.dataset.decrypting) {
          const text = el.getAttribute('data-decrypt');
          el.dataset.decrypting = '1';
          scramble(el, text, 700);
          setTimeout(() => { delete el.dataset.decrypting; }, 800);
        }
        // Glitch-reveal headings and section labels
        el.querySelectorAll('[data-glitch]').forEach(g => {
          if (g.dataset.glitching) return;
          const text = g.getAttribute('data-glitch');
          g.dataset.glitching = '1';
          scramble(g, text, 600);
          setTimeout(() => { delete g.dataset.glitching; }, 700);
        });
      } else {
        if (el.classList.contains('reveal')) {
          el.classList.remove('in');
        }
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

  function scan(){
    document.querySelectorAll('.reveal, [data-decrypt]').forEach(el => io.observe(el));
  }
  window.__scanReveal = scan;
  // run after initial render
  setTimeout(scan, 50);
  setTimeout(scan, 500);
  setTimeout(scan, 1500);

  // ─── Active nav link on scroll ─────────────────────────────
  function updateActiveNav(){
    const links = document.querySelectorAll('.hud a.nav-link');
    const y = window.scrollY + 120;
    let current = '';
    document.querySelectorAll('section.portfolio-section').forEach(s => {
      if (s.offsetTop <= y) current = s.id;
    });
    links.forEach(l => {
      const target = l.getAttribute('href').slice(1);
      l.classList.toggle('active', target === current);
    });
  }
  window.addEventListener('scroll', updateActiveNav, { passive: true });
  setTimeout(updateActiveNav, 100);

  // ─── Clock in HUD ──────────────────────────────────────────
  function clock(){
    const el = document.getElementById('hud-time');
    if (!el) return;
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    el.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  setInterval(clock, 1000);
  clock();

  // ─── Glitch on section entry ──────────────────────────────
  const sectionIO = new IntersectionObserver((entries) => {
    entries.forEach((ent) => {
      if (ent.isIntersecting) {
        ent.target.animate([
          { filter: 'none', transform: 'translateX(0)' },
          { filter: 'hue-rotate(90deg) contrast(1.3)', transform: 'translateX(-2px)', offset: 0.15 },
          { filter: 'none', transform: 'translateX(2px)', offset: 0.3 },
          { filter: 'hue-rotate(-90deg)', transform: 'translateX(-1px)', offset: 0.5 },
          { filter: 'none', transform: 'translateX(0)' },
        ], { duration: 450, easing: 'steps(5, end)' });
      }
    });
  }, { threshold: 0.3 });
  setTimeout(() => {
    document.querySelectorAll('section.portfolio-section').forEach(s => sectionIO.observe(s));
  }, 100);
})();
