// Draws one rail down the gutter, coloured wall by wall, and rolls the marble along it as you scroll.
const $ = s => document.querySelector(s), run = $('.run'), svg = $('.run svg'), marble = $('.marble'), ball = $('.marble i'), walls = [...document.querySelectorAll('.wall')], calm = matchMedia('(prefers-reduced-motion: reduce)');
const NS = 'http://www.w3.org/2000/svg'; let pts = [], H = 0, w = 0, d = 46, shown = null, spin = 0;
function draw() {
  w = run.clientWidth; H = run.clientHeight; d = Math.max(28, Math.min(54, w * .34)); run.style.setProperty('--d', d + 'px');
  const mid = w * .5, amp = Math.max(4, w * .5 - d * .5 - (w < 90 ? 7 : 30)), top = $('nav').offsetHeight + (w < 90 ? 74 : 110), end = H - (w < 90 ? 60 : 90), knots = [0];
  walls.slice(1).forEach(s => knots.push(s.offsetTop)); knots.push(H);
  // swing to one side per wall: x is a cosine between wall centres, so it always flows
  const mids = knots.slice(0, -1).map((k, i) => (k + knots[i + 1]) / 2), x = y => { let i = mids.findIndex(m => m > y); if (i < 0) i = mids.length; const side = j => (j % 2 ? 1 : -1), a = side(i - 1), b = side(i), y0 = mids[i - 1] ?? 0, y1 = mids[i] ?? H, u = Math.max(0, Math.min(1, (y - y0) / (y1 - y0))); return mid + amp * (a + (b - a) * (1 - Math.cos(Math.PI * u)) / 2); };
  pts = []; for (let y = top; y <= end; y += 6) pts.push([x(y), y]);
  const g = d * .36, off = s => pts.map(([px, py], i) => { const [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay); return [px + s * g * (by - ay) / l, py - s * g * (bx - ax) / l]; });
  const line = p => 'M' + p.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), sides = [off(1), off(-1)];
  document.querySelectorAll('.shade path').forEach((p, i) => p.setAttribute('d', line(sides[i])));
  $('.rail').replaceChildren(...walls.flatMap((s, k) => sides.map(p => { const seg = p.filter((_, i) => pts[i][1] >= knots[k] - 6 && pts[i][1] <= knots[k + 1]), e = document.createElementNS(NS, 'path'); e.setAttribute('d', seg.length ? line(seg) : ''); e.setAttribute('stroke', s.dataset.rail); return e; })));
  marble.style.visibility = 'visible'; place(goal());
}
const goal = () => { const max = document.documentElement.scrollHeight - innerHeight, u = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0; return u * (pts.length - 1); };
function place(i) { const a = pts[Math.floor(i)], b = pts[Math.min(pts.length - 1, Math.ceil(i))], f = i % 1; if (shown !== null) spin += (i - shown) * 6 / (d / 2) * 57.3; shown = i; marble.style.transform = `translate(${a[0] + (b[0] - a[0]) * f}px,${a[1] + (b[1] - a[1]) * f}px)`; ball.style.transform = `rotate(${spin}deg)`; }
let busy = false;
function step() { const g = goal(), n = calm.matches ? g : shown + (g - shown) * .16; if (Math.abs(g - n) < .05) { place(g); busy = false; return; } place(n); requestAnimationFrame(step); }
addEventListener('scroll', () => { if (!busy) { busy = true; requestAnimationFrame(step); } tint(); }, { passive: true });
const meta = $('meta[name=theme-color]'); let seen; // the browser's own bars follow the wall
function tint() { const y = scrollY + 40, s = walls.findLast(s => s.offsetTop <= y) || walls[0]; if (s !== seen) { seen = s; const c = s.style.getPropertyValue('--wall'); meta.content = c; document.documentElement.style.background = c; } }
new ResizeObserver(draw).observe($('main')); document.fonts.ready.then(draw); tint();
$('.print').addEventListener('click', () => print());
