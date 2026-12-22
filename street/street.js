(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement, walk = $('.walk'), stage = $('.stage'), track = $('.track');
  const sun = $('.sun'), moon = $('.moon'), far = $('.far svg'), cat = $('.cat'), clock = $('.clock');
  const shops = $$('.shop'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('js');

  // hour, sky top, sky bottom, darkness
  const DAY = [[6, '#8f9be6', '#ffc4a6', .12], [8.5, '#5db7f0', '#d6f1ff', 0], [13, '#2f9bec', '#c4eaff', 0], [16.5, '#4ba3ea', '#ffeab8', 0], [18.3, '#5b6cc4', '#ffab6e', .18], [19.6, '#3a3a94', '#ff7a66', .5], [21, '#1a1d60', '#8a3d86', .82], [24, '#080b2a', '#26307a', 1]]
    .map(([h, a, b, n]) => [h, rgb(a), rgb(b), n]);
  function rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const css = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join()})`;

  let max = 0, stops = [], vw = 0, vh = 0, last = -1, lastHour = -1, idle, here = null;
  function measure() {
    root.classList.toggle('no-walk', calm.matches);
    vw = innerWidth; vh = stage.clientHeight; max = track.offsetWidth - vw;
    walk.style.height = calm.matches ? '' : max + vh + 'px';
    stops = shops.map(s => ({ el: s, x: clamp(s.offsetLeft - Math.max(16, (vw - s.offsetWidth) / 2), 0, max), hour: +s.dataset.hour, width: s.offsetWidth }));
    far.style.transform = `scale(${$('.far').clientHeight / 50})`;
    last = lastHour = -1; draw();
  }
  const pos = () => clamp(calm.matches ? stage.scrollLeft : scrollY, 0, max);
  function hourAt(x) {
    let i = stops.findIndex(s => s.x > x); if (i < 0) return stops.at(-1).hour; if (!i) return stops[0].hour;
    const a = stops[i - 1], b = stops[i]; return mix(a.hour, b.hour, (x - a.x) / (b.x - a.x));
  }
  function draw() {
    const x = pos(); if (x === last) return;
    const moved = last >= 0; cat.classList.toggle('back', moved && x < last); last = x;
    if (!calm.matches) track.style.transform = `translate3d(${-x}px,0,0)`;
    if (moved && !calm.matches) { cat.classList.add('go'); clearTimeout(idle); idle = setTimeout(() => cat.classList.remove('go'), 160); }
    if (calm.matches) $$('.sky,.stars,.sun,.moon,.far,.ground,.cat').forEach(e => e.style.translate = x + 'px');
    const h = hourAt(x), k = far.getBoundingClientRect().height / 50 || 1;
    if (!calm.matches) far.style.transform = `translate3d(${-(x * .12) % (160 * k)}px,0,0) scale(${k})`;
    const s = (h - 5) / 14.8, m = (h - 19) / 7;
    sun.style.transform = `translate3d(${mix(.04, .92, s) * vw}px,${(.62 - Math.sin(clamp(s) * Math.PI) * .52 + (s > 1 ? s - 1 : 0)) * vh}px,0)`;
    moon.style.transform = `translate3d(${mix(.95, .68, m) * vw}px,${mix(.6, .02, clamp(m * 1.25)) * vh + 60}px,0)`;
    moon.style.visibility = h > 19 ? 'visible' : 'hidden';
    if (Math.abs(h - lastHour) > .04) {
      lastHour = h; const j = Math.max(1, DAY.findIndex(d => d[0] >= h)), a = DAY[j - 1], b = DAY[j], t = clamp((h - a[0]) / (b[0] - a[0])), n = mix(a[3], b[3], t);
      const st = stage.style; st.setProperty('--s1', css(a[1], b[1], t)); st.setProperty('--s2', css(a[2], b[2], t));
      st.setProperty('--n', n.toFixed(3)); st.setProperty('--l', clamp((n - .25) / .35).toFixed(3));
      const q = Math.round(h * 12) * 5; clock.textContent = `${String(Math.floor(q / 60) % 24).padStart(2, '0')}:${String(q % 60).padStart(2, '0')}`;
    }
    const near = stops.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
    if (near !== here) { here = near; $$('details a').forEach(a => a.hash === '#' + near.el.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }
  let queued = false; const tick = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  addEventListener('scroll', tick, { passive: true }); stage.addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth === vw && stage.clientHeight === vh) return; // mobile address bar sliding away
    const el = scrollY <= max + 4 || calm.matches ? here?.el : null, off = el ? pos() - here.x : 0;
    const was = here?.width || 1; measure(); if (!el) return;
    const s = stops.find(s => s.el === el), x = s.x + off * (s.width / was);
    if (calm.matches) stage.scrollLeft = x; else scrollTo({ top: x, behavior: 'instant' });
  }); calm.addEventListener('change', measure);

  function go(el, smooth = true) {
    const s = stops.find(s => s.el === el); if (!s) return;
    if (calm.matches) { stage.scrollLeft = s.x; scrollTo(0, 0); } else scrollTo({ top: s.x, behavior: smooth ? 'smooth' : 'instant' });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), d = $('details');
    if (d.open && !e.target.closest('summary')) d.open = false;
    if (!a) return; const el = $(a.hash); if (!el?.classList.contains('shop')) return;
    e.preventDefault(); history.replaceState(null, '', a.hash); go(el);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') $('details').open = false;
    if ($('dialog').open || e.metaKey || e.ctrlKey || e.altKey || scrollY > max + 10) return;
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!dir) return;
    const x = pos(), s = dir > 0 ? stops.find(s => s.x > x + 4) : stops.findLast(s => s.x < x - 4); if (s) { e.preventDefault(); go(s.el); }
  });
  // tabbing into a shop brings it on screen
  track.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) go(e.target.closest('.shop'), false); });

  // poster loops play only on screen
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting: on }) => {
    if (calm.matches) return; if (on) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: '0px 200px' });
  $$('.film video').forEach(v => io.observe(v));

  const FILMS = {
    bulb: ['The Light Bulb', 'A one-minute 3D cartoon short. A small guide climbs inside a bulb to show why the classic one is really a heater.'],
    adam: ['Adam Hale', 'An invented presenter, 56, who gives practical advice on discipline into a microphone clipped to a wooden spoon. He does not exist.'],
    haqq: ['حق التربية', 'The first 45 seconds of a four-minute cartoon in Tunisian Darija. A father asks his son for 100 dinars a month, and keeps a ledger.'],
  };
  const dlg = $('.player'), film = $('video', dlg);
  $$('.film').forEach(b => b.addEventListener('click', () => {
    const [t, d] = FILMS[b.dataset.film]; $('h2', dlg).textContent = t; $('p', dlg).textContent = d;
    film.poster = `../assets/${b.dataset.film}.jpg`; film.src = `../assets/${b.dataset.film}.mp4`; dlg.showModal(); film.play().catch(() => {});
  }));
  $('.close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); });

  // the BigFood kitchen keeps cooking
  const cells = $$('.board span'); let n = 18;
  if (!calm.matches) setInterval(() => {
    const p = cells.find(c => c.className === 'r'), c = cells.find(c => c.className === 'c'), w = cells.find(c => c.className === 'w');
    if (p) { p.textContent = n; n = n > 98 ? 1 : n + 1; p.className = 'w'; } if (c) c.className = 'r'; if (w) w.className = 'c';
  }, 2600);

  measure(); document.fonts?.ready.then(measure); addEventListener('load', () => { measure(); const el = location.hash && $(location.hash); if (el?.classList?.contains('shop')) go(el, false) });
})();
