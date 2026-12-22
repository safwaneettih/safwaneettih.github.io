// Generates index.html. Run: node build.mjs
import { writeFileSync } from 'node:fs';

// ---- drawing kit. Units are "u"; ground is y=0 and up is negative. ----
const R = (x, y, w, h, c, extra = '') => `<rect class="p" x="${x}" y="${-y - h}" width="${w}" height="${h}" style="--c:${c}" ${extra}/>`;
const P = (d, c, extra = '') => `<path class="p" d="${d}" style="--c:${c}" ${extra}/>`;
const lit = s => s.replaceAll('class="p"', 'class="p lit"');
const G = (x, y, w, h, extra = '') => `<rect class="g" x="${x}" y="${-y - h}" width="${w}" height="${h}" ${extra}/>`;
const T = (x, y, s, cls, txt, c, extra = '') => `<text class="p lit ${cls}" x="${x}" y="${-y}" font-size="${s}" text-anchor="middle" style="--c:${c}" ${extra}>${txt}</text>`;
const L = (d, c, w = .3, extra = '') => `<path class="s" d="${d}" style="--c:${c};stroke-width:${w}" ${extra}/>`;
const BLUE = '#1769d2', WHITE = '#f4f8fc', SHADE = '#d3e1ef', MAG = '#dd2475', YEL = '#ffc21f', RED = '#e0392b', GREEN = '#0f8a5f', INK = '#101a44';

const wall = (w, h, c, dado = null) => R(0, 0, w, h, c) + R(-.6, h, w + 1.2, 1.4, WHITE) + R(0, h - .7, w, .7, '#0d2a66', 'opacity=".14"') + (dado ? R(0, 0, w, 7, dado) : '');
// studded Tunis door
const door = (x, w, h, c, frame = WHITE) => {
  const r = w / 2, cx = x + r, arch = (o) => `M${x - o} 0V${-(h - r)}A${r + o} ${r + o} 0 0 1 ${x + w + o} ${-(h - r)}V0Z`;
  let dots = '';
  const dot = (a, b) => dots += `<circle class="p" cx="${a.toFixed(2)}" cy="${(-b).toFixed(2)}" r=".22" style="--c:${INK}"/>`;
  for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8; dot(cx + Math.cos(t) * r * .74, h - r + Math.sin(t) * r * .74); }
  for (let y = 1.4; y < h - r; y += 1.3) { dot(x + w * .13, y); dot(x + w * .87, y); }
  for (let i = 0; i < 6; i++) { const t = Math.PI * i / 3; dot(cx - w * .24 + Math.cos(t) * w * .1, h * .36 + Math.sin(t) * w * .1); dot(cx + w * .24 + Math.cos(t) * w * .1, h * .36 + Math.sin(t) * w * .1); }
  return P(arch(1.1), frame) + P(arch(0), c) + L(`M${cx} 0V${-h}`, INK, .22) + dots +
    `<circle class="s" cx="${cx - 1}" cy="${-h * .5}" r=".6" style="--c:${YEL};stroke-width:.25"/><circle class="s" cx="${cx + 1}" cy="${-h * .5}" r=".6" style="--c:${YEL};stroke-width:.25"/>` + R(x - 1.6, 0, w + 3.2, .9, SHADE);
};
// upstairs window behind a bowed iron grille
const grille = (x, y, w = 7, h = 9, c = BLUE) => {
  let s = R(x - .7, y - .7, w + 1.4, h + 1.4, WHITE) + G(x, y, w, h);
  for (let i = 0; i <= 5; i++) { const gx = x + w * i / 5, k = (i - 2.5) * .35; s += L(`M${gx} ${-y - h}V${-y - h * .5}Q${gx + k * 1.6} ${-y - h * .2} ${gx} ${-y}`, c, .28); }
  return s + L(`M${x} ${-y - h * .5}H${x + w}M${x} ${-y - h * .75}H${x + w}M${x - .4} ${-y - h * .2}H${x + w + .4}`, c, .28) + R(x - 1, y - 1.3, w + 2, .8, c);
};
const awning = (x, y, w, a, b, n = 10, d = 5) => {
  let s = ''; const k = w / n;
  for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, x0 = x + i * k; s += P(`M${x0 + .8 * (1 - i / n * 2) * .6} ${-y}H${x0 + k + .8 * (1 - (i + 1) / n * 2) * .6}L${x0 + k} ${-y + d}A${k / 2} ${k / 2} 0 0 1 ${x0} ${-y + d}Z`, c); }
  return R(x, y - d - 1.8, w, 1.6, '#0d2a66', 'opacity=".18"') + s;
};
const dome = (cx, y, r, c = WHITE) => P(`M${cx - r} ${-y}A${r} ${r} 0 0 1 ${cx + r} ${-y}Z`, c) + P(`M${cx} ${-y - r}A${r} ${r} 0 0 1 ${cx + r} ${-y}H${cx + r * .45}A${r * 1.2} ${r * 1.2} 0 0 0 ${cx} ${-y - r}Z`, SHADE) + R(cx - .2, y + r, .4, 2, YEL) + `<circle class="p" cx="${cx}" cy="${-y - r - 2.2}" r=".6" style="--c:${YEL}"/>`;
const dish = (x, y, f = 1) => L(`M${x} ${-y}V${-y - 2.6}`, '#8092ab', .4) + P(`M${x - 2.2 * f} ${-y - 5}A2.6 2.6 0 0 0 ${x + 2 * f} ${-y - 1.8}Z`, '#e8eef5') + L(`M${x - .1 * f} ${-y - 3.4}L${x + 1.4 * f} ${-y - 5}`, '#8092ab', .25);
const tank = (x, y) => R(x + .4, y, .5, 1.4, '#8092ab') + R(x + 4.1, y, .5, 1.4, '#8092ab') + R(x, y + 1.4, 5, 3.6, '#9fc3e8', 'rx=".8"') + R(x, y + 2.8, 5, .4, '#6f9cc9');
const bougain = (x, y, s = 1) => { let o = ''; [[0, 0, 3], [3, 1.4, 2.6], [-3, 1, 2.4], [1.5, -2.4, 2.4], [-2, -2.6, 2], [5.4, -.6, 1.9], [4, -3.4, 1.7], [-4.6, -1.6, 1.5], [2.4, -5.6, 1.5]].forEach(([a, b, r], i) => o += `<circle class="p" cx="${x + a * s}" cy="${-y - b * s}" r="${r * s}" style="--c:${i % 3 === 1 ? '#b3155c' : i % 3 ? '#f0468f' : MAG}"/>`); return o; };
const pot = (x, h = 5, c = '#c8542c') => P(`M${x - 1.8} -3.2H${x + 1.8}L${x + 1.3} 0H${x - 1.3}Z`, c) + [-2.2, -1.1, 0, 1.1, 2.2].map(k => P(`M${x} -3Q${x + k * 1.1} ${-3 - h * .7} ${x + k * 1.7} ${-3 - h + Math.abs(k) * .7}Q${x + k * .3} ${-3 - h * .5} ${x} -3Z`, k % 2 ? '#13805a' : '#1ba06f')).join('');
const lamp = (x, h = 34) => R(x - .35, 0, .7, h, '#22386f') + R(x - 1, 0, 2, 2, '#22386f') + L(`M${x} ${-h + 2}Q${x} ${-h - 3} ${x + 4} ${-h - 1.4}`, '#22386f', .5) + G(x + 2.8, h - 1.6, 2.6, 2.8, 'rx=".6"') + `<ellipse class="glow" cx="${x + 4}" cy="${-h}" rx="13" ry="13" fill="url(#lg)"/>`;
const laundry = (x1, x2, y) => { const cs = [RED, WHITE, YEL, '#3f8ff0', MAG]; let s = L(`M${x1} ${-y}Q${(x1 + x2) / 2} ${-y + 2.4} ${x2} ${-y}`, '#6d7fa0', .2); const n = 5; for (let i = 0; i < n; i++) { const t = (i + .7) / (n + .4), x = x1 + (x2 - x1) * t, yy = y - 4.8 * t * (1 - t); s += `<g class="sway" style="animation-delay:${-i * .7}s">` + R(x - 1.4, yy - (i % 2 ? 4.4 : 3), 2.8, i % 2 ? 4.4 : 3, cs[i]) + '</g>'; } return s; };

const HMAX = 72;
const svg = (w, inner) => `<svg class="facade" viewBox="0 ${-HMAX} ${w} ${HMAX}" aria-hidden="true">${inner}</svg>`;
const ext = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}<svg class="ar" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 9 9 3M4 3h5v5"/></svg></a>`;
const shop = (id, w, hour, facade, over, h2, body, stack, links = '') => `
<section class="shop" id="${id}" data-hour="${hour}" data-name="${h2}" style="--w:${w}">
  ${svg(w, facade)}${over}
  <div class="plaque"><h2>${h2}</h2><p>${body}</p><p class="stack">${stack}</p>${links ? `<p class="links">${links}</p>` : ''}</div>
</section>`;
const box = (x, y, w, h, inner, cls = '') => `<div class="box ${cls}" style="--x:${x};--y:${y};--bw:${w};--bh:${h}">${inner}</div>`;

// ---- shops ----
const goodjob = shop('goodjob', 58, 9,
  wall(58, 48, '#ffd45c', '#e9a916') + tank(6, 49.4) + dish(48, 49.4) +
  R(4, 36, 50, 8, INK) + T(29, 38, 6, 'f-goodjob', 'Goodjob', '#ffffff') +
  R(3.4, 7.4, 34.2, 24.2, WHITE) + G(4.5, 8.5, 32, 22) + awning(3, 35.4, 35, '#ffffff', INK, 10, 4) +
  // things people wear to a shift
  L('M6 -27H35', INK, .35) +
  P('M9 -26.8L7 -24V-14H17V-24L15 -26.8L13.6 -24.6H10.4Z', RED) + R(9.4, 15.5, 5.2, 3.4, '#b52a1e') +
  P('M20 -26.8L18.6 -23.6L20.4 -22.6V-13H28V-22.6L29.8 -23.6L28.4 -26.8H26L24.2 -24.8L22.4 -26.8Z', '#ff7a1a') + R(20.4, 17, 7.6, 1.2, '#fff27a') + R(20.4, 14.2, 7.6, 1.2, '#fff27a') +
  P('M30.6 -13.4V-17.6A3 3 0 0 1 31.4 -22.4A2.6 2.6 0 0 1 35 -22.4A3 3 0 0 1 35.6 -17.6V-13.4Z', '#ffffff') +
  P('M7 -10.4A4 4 0 0 1 15 -10.4Z', YEL) + R(6.2, 9.4, 9.6, 1, '#e0a200') + R(19, 9, 6, 1.6, '#22386f', 'rx=".6"') + R(27, 9, 8, 2.4, '#7a4a24', 'rx=".5"') +
  door(42, 11, 25, BLUE) + pot(39.8, 4),
  '', 'Goodjob', 'Full-stack developer since December 2025, after years on the app at Logient. I’m technical lead and engineering partner: the Laravel backend, the Flutter app, and the internal AI tooling behind them.',
  'Laravel, Flutter, AI tooling', ext('https://goodjobapp.ca', 'Visit goodjobapp.ca'));

const orders = [[12, 'r'], [13, 'r'], [14, 'c'], [15, 'c'], [16, 'w'], [17, 'w']].map(([n, s]) => `<span class="${s}">${n}</span>`).join('');
const bigfood = shop('bigfood', 56, 12.5,
  wall(56, 42, '#ff6a4d', '#c93a24') + dome(12, 43.4, 6) + dish(44, 43.4, -1) +
  lit(R(3, 31, 50, 8, '#fff3cf')) + T(28, 33, 6.6, 'f-bigfood', 'BIGFOOD', RED) +
  door(4, 10.5, 22, GREEN) + R(17.4, 7.4, 35.2, 20.2, WHITE) + R(18.5, 8.5, 33, 18, '#151c40') + awning(17, 31, 36, RED, '#ffffff', 12, 4) +
  // counter
  R(17, 7, 36, 1.6, '#7a4a24') + P('M21 -8.6A3.4 3.4 0 0 1 27.8 -8.6Z', '#dfe8f2') + `<circle class="p" cx="24.4" cy="-12.3" r=".5" style="--c:#dfe8f2"/>`,
  box(19.5, 13.2, 31, 12.2, `<div class="board" aria-hidden="true">${orders}</div>`), 'BigFood',
  'A restaurant order system with one screen for the kitchen and another for the people waiting. Orders move between them in real time.', 'Flutter, Firebase');

let weeks = ''; for (let i = 0; i < 40; i++) { const c = i % 8, r = Math.floor(i / 8); weeks += `<circle class="${i < 26 ? 'wk on' : 'wk'}" cx="${22.6 + c * 3.4}" cy="${-25.2 + r * 3.4}" r="${(.55 + i * .022).toFixed(2)}"/>`; }
const minou = shop('minoumine', 56, 15,
  wall(56, 50, '#ffc9d6', '#f394ad') + laundry(5, 50, 57) + R(4.6, 51, .5, 7, '#6d7fa0') + R(50, 51, .5, 7, '#6d7fa0') +
  T(28, 38, 6.4, 'f-minou', 'Minoumine', '#9c1e4e') +
  R(17.4, 7.4, 34.2, 22.2, WHITE) + R(18.5, 8.5, 32, 20, '#7d1a44') + weeks +
  door(4, 10, 22, '#d63c6e') + pot(53, 4.5) + bougain(3, 33, .7),
  '', 'Minoumine', 'A pregnancy companion that knows which day you’re on. 209 daily suggestions in French, plus a marketplace, appointment booking and an admin panel. In the window: forty weeks, one light each.',
  'Laravel, Filament, PostgreSQL, Redis');

const glow = shop('glow', 62, 16.5,
  wall(62, 54, '#eaf4ec', '#1c4534') + dome(31, 55.4, 7, '#dcebe0') + grille(3.4, 41, 6, 8, '#1c4534') + grille(52.6, 41, 6, 8, '#1c4534') +
  T(31, 42.6, 6, 'f-glow', 'GLOW &amp; CO', '#1c4534') +
  R(2.4, 7.4, 43.2, 31.4, '#1c4534') +
  door(48.6, 10, 25, '#1c4534', '#ffffff') + pot(46.9, 5, '#d8b04a') + pot(60.6, 5, '#d8b04a'),
  box(3.5, 8.5, 41, 29, '<img src="../assets/glow.jpg" alt="Glow &amp; Co website: ‘Le temps de rayonner’ beside a photo of the salon" width="1280" height="900">', 'shot'),
  'Glow &amp; Co', 'The website of a beauty house and spa in Boumhel, by Safa Lazrag. Visitors explore five worlds, from bridal to hammam, then ask for an appointment in two steps.',
  'Web design and build, in French', ext('https://glowandcotn.com', 'Visit glowandcotn.com'));

const moment = shop('moment', 62, 18.5,
  wall(62, 50, '#fff0e4', '#6a2f3f') + tank(50, 51.4) + bougain(8, 49, 1.25) + bougain(3, 41, .8) +
  T(34, 42, 7, 'f-moment', 'moment', '#6a2f3f') + L('M22 -40.4Q34 -42 40 -40.2', '#f09a72', .4) +
  R(16.4, 7.4, 43.2, 31.4, '#6a2f3f') + door(3.4, 9.6, 24, '#6a2f3f', '#ffffff') + pot(14.7, 4),
  box(17.5, 8.5, 41, 29, '<img src="../assets/moment.jpg" alt="Moment storefront: ‘Un souvenir à tenir. Une émotion à revivre.’" width="1280" height="900">', 'shot'),
  'Moment', 'A printed photo that plays its video when you hold your phone to it. I built the French and Arabic store and the back office behind it: cash-on-delivery follow-up, checkout recovery and A/B tests.',
  'Next.js, Medusa, PostgreSQL, Docker', ext('https://moment-tn.com', 'Visit moment-tn.com'));

let jacks = ''; for (let i = 0; i < 38; i++) { const c = i % 10, r = Math.floor(i / 10); jacks += `<circle class="${i < 15 ? 'jk on' : 'jk'}" cx="${21.6 + c * 3.2}" cy="${-25.4 + r * 3.5}" r=".85" style="animation-delay:${-(i * 37 % 15) * .4}s"/>`; }
const cable = (a, b, c, d, col) => L(`M${a} ${-b}C${a} ${-b + 9} ${c} ${-d + 9} ${c} ${-d}`, col, .4);
const conv = shop('converty', 58, 20,
  wall(58, 46, '#5fa8ff', '#1353ad') + dish(10, 47.4) + dish(18, 47.4, -1) + dish(45, 47.4) + L('M28 -47V-60M24.6 -57H31.4M25.8 -54H30.2', '#8092ab', .4) +
  lit(R(4, 34, 50, 7.6, YEL)) + T(29, 36, 5.2, 'f-conv', 'CONVERTY MCP', INK) +
  R(17.4, 7.4, 36.2, 23.2, WHITE) + R(18.5, 8.5, 34, 21, '#0f1a48') + jacks + cable(21.6, 25.4, 40.8, 21.9, RED) + cable(31.2, 25.4, 47.2, 18.4, YEL) + cable(34.4, 21.9, 24.8, 14.9, '#6ee7b7') +
  door(4, 10, 23, '#0d3f8f'),
  '', 'Converty MCP', 'A switchboard between AI assistants and Converty stores. It exposes 38 store operations over OAuth, and only the 15 read-only ones are plugged in by default.',
  'Node.js, Model Context Protocol, OAuth, Docker');

const poster = (k, x, t, l) => box(x, 9.5, 17, 30, `<button class="film" data-film="${k}" aria-label="Play ${l}"><video muted loop playsinline preload="none" poster="../assets/${k}.jpg" data-src="../assets/${k}-loop.mp4"></video><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z"/></svg></span></button>`, 'poster');
let bulbs = ''; for (let i = 0; i < 29; i++) bulbs += `<circle class="bulb" cx="${3 + i * 2.93}" cy="-54.6" r=".6" style="animation-delay:${-(i % 3) * .4}s"/><circle class="bulb" cx="${3 + i * 2.93}" cy="-43.4" r=".6" style="animation-delay:${-(i % 3) * .4}s"/>`;
const cinema = shop('cinema', 88, 22,
  wall(88, 58, '#7b2fb5', '#4b1579') + P('M34 -59.4V-66H54V-59.4Z', '#9a45d8') + T(44, 60.8, 4.6, 'f-cine', 'سينما', '#ffd84d') +
  `<ellipse class="glow" cx="44" cy="-46" rx="60" ry="26" fill="url(#lg)"/>` + lit(R(1.4, 42, 85.2, 14, RED)) + T(44, 45.9, 9, 'f-cine', 'AI by Night', '#fff6d8') + bulbs + R(1.4, 40.8, 85.2, 1.4, '#8f1d14') +
  R(3.4, 7.4, 61.2, 32.6, '#2a0b45') +
  door(69.6, 13, 28, MAG, '#ffffff'),
  poster('bulb', 4.6, '', 'The Light Bulb') + poster('adam', 25.4, '', 'Adam Hale') + poster('haqq', 46.2, '', 'Haqq et-tarbiya'),
  'AI ads and films', 'Scripted, cast, generated and edited with AI. Press a poster to play it. Behind them sits my own AI Ads Platform, which assembles video ads in bulk with voice-overs, captions and logos.',
  'React, Node.js, FFmpeg, ElevenLabs, Seedance, Gemini');

const hoard = (x, w) => R(x + 3, 0, 1.2, 14, '#22386f') + R(x + w - 4.2, 0, 1.2, 14, '#22386f') + R(x, 15, w, 32, '#22386f');
const werkly = shop('werkly', 60, 23,
  hoard(3, 26) + hoard(31, 26) + `<ellipse class="glow" cx="30" cy="-48" rx="30" ry="14" fill="url(#lg)"/>` + pot(30, 5),
  box(4, 16, 24, 30, '<img src="../assets/werkly-1.jpg" alt="AI-made product ad for the Werkly Forge navy work overall">', 'bill') + box(32, 16, 24, 30, '<img src="../assets/werkly-2.jpg" alt="AI-made product ad for Werkly S3 safety boots">', 'bill'),
  'Werkly', 'Product ads for a Tunisian workwear shop. The garments are real; the models, workshops and light are generated. Posted on Werkly’s Instagram and Facebook pages.',
  'AI image generation, art direction', ext('https://www.instagram.com/p/DgEvQXwFcDR/', 'See the boots on Instagram'));

const taxi = `<g transform="translate(66 0)">` + lit(P('M0 -3.4Q0 -7.4 4 -7.8L8 -8.2L11.4 -12.6H22L26 -8.2L30 -7.4Q32 -7 32 -3.4V-2.6H0Z', YEL) + G(10.4, 8.4, 5.4, 3.2) + G(16.8, 8.4, 6, 3.2) + R(14.4, 12.6, 4.6, 1.8, '#ffffff') + T(16.7, 13.05, 1.5, 'f-conv', 'TAXI', RED) + `<circle class="p" cx="7" cy="-2.6" r="2.6" style="--c:${INK}"/><circle class="p" cx="25.4" cy="-2.6" r="2.6" style="--c:${INK}"/><circle class="p" cx="7" cy="-2.6" r="1.1" style="--c:#c9d6e6"/><circle class="p" cx="25.4" cy="-2.6" r="1.1" style="--c:#c9d6e6"/>` ) + G(30.6, 5, 1.4, 1.4) + '</g>';
const phone = shop('taxiphone', 104, 24,
  `<g>` + wall(58, 44, WHITE, BLUE) + '</g>' + dome(44, 45.4, 6) + R(4, 32, 50, 8, BLUE) + T(29, 34, 6, 'f-conv', 'TAXIPHONE', '#ffffff') +
  R(3.4, 7.4, 35.2, 21.2, BLUE) + G(4.5, 8.5, 33, 19) + [0, 1, 2].map(i => R(6.5 + i * 10.4, 12, 8.2, 13.4, '#ffffff', 'rx=".8"') + R(8 + i * 10.4, 19.6, 5.2, 4, RED, 'rx=".5"') + P(`M${8 + i * 10.4} -18.4H${13.2 + i * 10.4}V-14H${8 + i * 10.4}Z`, INK) + L(`M${7.4 + i * 10.4} -19V-13Q${6.6 + i * 10.4} -10 ${9 + i * 10.4} -9.4`, INK, .5)).join('') +
  door(43, 10.5, 24, BLUE) + lamp(61) + taxi,
  '', 'Taxiphone', 'End of the street, and it’s late. If something here made you want to build together, the line is open.', 'English, French, Arabic',
  ext('https://github.com/safwaneettih', 'Find me on GitHub') + '<a href="#resume">Read my résumé</a>');

const sign = `<div class="plate"><b lang="ar" dir="rtl">نهج صفوان</b><i></i><b>Rue Safwane</b></div>`;
const intro = `
<section class="shop intro" id="start" data-hour="6.5" data-name="Start">
  <div class="mural"><i class="cap"></i>${sign}<h1><span>Safwane</span> <span>Ettih</span></h1><p class="tag">Full stack by day.<br>AI by night.</p></div>
  <svg class="facade corner" viewBox="0 ${-HMAX} 30 ${HMAX}" aria-hidden="true">${bougain(20, 50, 1.5) + bougain(25, 39, 1.1) + bougain(27, 31, .8) + door(8, 11, 26, BLUE) + pot(5, 5) + pot(22.4, 6)}</svg>
  <div class="plaque"><p class="lead">I build mobile apps, stores and AI films from Ben Arous, Tunisia. This is my street: every shop is something I’ve built or work on.</p><p class="hint"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg><span>Scroll to walk. The sun sets on the way.</span></p></div>
</section>`;
const gap = (inner = '', w = 12) => `<div class="gap" style="--w:${w}">${svg(w, inner)}</div>`;

const palm = (x, h) => L(`M${x} 0Q${x + 1.4} ${-h / 2} ${x} ${-h}`, '#8a5a34', 1.3) + [[-9, 2], [-8, -4], [-3, -8], [3.4, -8], [8, -4], [9, 2]].map(([a, b], i) => P(`M${x} ${-h}Q${x + a * .6} ${-h + b - 3} ${x + a} ${-h + b + 2}Q${x + a * .5} ${-h + b * .6 + .6} ${x} ${-h}Z`, i % 2 ? '#13805a' : '#1ba06f')).join('');

const street = [intro, gap(lamp(5)), goodjob, gap(palm(6, 40)), bigfood, gap(lamp(5)), minou, gap(palm(6, 46)), glow, gap(lamp(4)), moment, gap(palm(6, 38)), conv, gap(lamp(4)), cinema, gap(lamp(4)), werkly, gap(palm(6, 42)), phone].join('');

// far skyline, white medina with a square minaret, tiled
let far = ''; [[0, 14, 14], [13, 20, 9], [21, 12, 16], [36, 17, 12], [47, 24, 8], [62, 13, 18], [79, 19, 11], [89, 11, 14], [102, 22, 10], [111, 15, 15], [125, 18, 12], [136, 12, 14], [149, 16, 11]].forEach(([x, h, w], i) => { far += `<rect x="${x}" y="${-h}" width="${w}" height="${h}"/>`; if (i % 3 === 0) far += `<path d="M${x + 2} ${-h}a${w / 2 - 2} ${w / 2 - 2} 0 0 1 ${w - 4} 0z"/>`; });
far += '<path d="M55 0V-38H61V0ZM54.4 -38H61.6V-39.4H54.4ZM56.4 -39.4V-44H59.6V-39.4ZM56 -44L58 -48L60 -44Z"/>';

const shops = [['goodjob', 'Goodjob'], ['bigfood', 'BigFood'], ['minoumine', 'Minoumine'], ['glow', 'Glow & Co'], ['moment', 'Moment'], ['converty', 'Converty MCP'], ['cinema', 'AI ads and films'], ['werkly', 'Werkly'], ['taxiphone', 'Contact']];
const job = (when, role, where, items) => `<li><p class="when">${when}</p><div><h3>${role}, ${where}</h3>${items.length > 1 ? `<ul>${items.map(i => `<li>${i}</li>`).join('')}</ul>` : `<p>${items[0]}</p>`}</div></li>`;
const resume = `
<section class="resume" id="resume"><div class="in">
<h2>The day job, on paper</h2>
<ol class="jobs">
${job('Dec 2025 to now', 'Full-stack developer', 'Goodjob', ['Technical lead and engineering partner, across the Laravel backend, the Flutter app and internal AI tooling.'])}
${job('Feb 2024 to Nov 2025', 'Mobile developer', 'Nventive', ['Led the redesign and new features of Retriver+, with engagement up 15%.', 'Rewrote the MyVCA app in Flutter.', 'Helped build internal AI tools and the team’s AI development knowledge base.'])}
${job('2020 to 2024', 'Mobile developer', 'Logient', ['Led five developers on the Goodjob app: 30% fewer bug incidents and load times down 20%.', 'Shipped features and fixes for inpowr, Novo-SST and Birre&amp;Co, on Flutter and native iOS and Android.'])}
${job('Dec 2018 to Dec 2019', 'Mobile developer intern', 'a pet social network', ['Built the Android app from nothing: profiles for people and pets, messaging, photo and video sharing.'])}
${job('2014 to 2023', 'Computer engineering', 'ESPRIT, Tunisia', ['Capstone: real-time health monitoring across a phone and a smartwatch.'])}
</ol>
<dl class="tools">
<div><dt>Mobile</dt><dd>Flutter, Dart, Swift, Kotlin, Java</dd></div>
<div><dt>Backend</dt><dd>Laravel, Node.js, PostgreSQL, Redis, Firebase</dd></div>
<div><dt>Web</dt><dd>Next.js, React, TypeScript, Medusa</dd></div>
<div><dt>AI</dt><dd>Agents, MCP servers, video and image generation</dd></div>
<div><dt>After hours</dt><dd>Software security and bug hunting</dd></div>
</dl>
<p class="back"><a href="#start">Walk the street again</a>${ext('https://github.com/safwaneettih', 'GitHub')}</p>
</div></section>`;

const cat = `<svg class="cat" viewBox="0 0 34 24" aria-hidden="true"><path class="tail" d="M6 12Q-1 9 3 2"/><g class="legs"><path d="M9 14v8"/><path d="M12 14v8"/><path d="M21 14v8"/><path d="M24 14v8"/></g><path d="M5 12Q5 8 10 8H22Q26 8 26 12T22 16.500H9Q5 16.500 5 12Z"/><path d="M22 9.500V2.200L25 4.600H28.600L31.400 2.200V8.600A4.700 4.700 0 0 1 22 9.500Z"/><circle class="eye" cx="25.600" cy="7.600" r=".75"/><circle class="eye" cx="29.200" cy="7.600" r=".75"/></svg>`;

writeFileSync(new URL('./index.html', import.meta.url), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Safwane Ettih, full stack by day, AI by night</title>
<meta name="description" content="Walk down Rue Safwane: mobile apps, stores and AI films by Safwane Ettih, full-stack developer in Tunisia.">
<meta property="og:title" content="Rue Safwane"><meta property="og:description" content="A street of projects by Safwane Ettih. Full stack by day, AI by night."><meta property="og:image" content="https://safwaneettih.github.io/assets/og-street.jpg"><meta property="og:url" content="https://safwaneettih.github.io/street/"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#101a44"><link rel="icon" href="../assets/icon-street.svg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bowlby+One&family=Bungee&family=Cormorant+Garamond:wght@500&family=Pacifico&family=Rakkas&family=Readex+Pro:wght@300..700&family=Shantell+Sans:ital,wght@1,500&family=Sniglet:wght@800&display=swap">
<link rel="stylesheet" href="style.css"></head><body>
<header><a class="me" href="#start">Safwane Ettih</a><span class="clock" aria-hidden="true">06:30</span><nav><details><summary>Shops</summary><ul>${shops.map(([i, n]) => `<li><a href="#${i}">${n.replace('&', '&amp;')}</a></li>`).join('')}</ul></details><a href="#resume">Résumé</a></nav></header>
<main><div class="walk"><div class="stage">
<svg width="0" height="0" class="defs" aria-hidden="true"><defs><radialGradient id="lg"><stop offset="0" stop-color="#ffd77a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd77a" stop-opacity="0"/></radialGradient></defs></svg>
<div class="sky"></div><div class="stars"></div><div class="sun"></div><div class="moon"></div>
<div class="far"><svg aria-hidden="true"><defs><pattern id="fp" width="160" height="50" patternUnits="userSpaceOnUse"><g transform="translate(0 50)">${far}</g></pattern></defs><rect width="100%" height="50" fill="url(#fp)"/></svg></div>
<div class="ground"></div><div class="track">${street}</div>${cat}</div></div>
${resume}</main>
<dialog class="player" aria-labelledby="ft"><video controls playsinline preload="none"></video><div><h2 id="ft"></h2><p></p><button class="close" autofocus>Close</button></div></dialog>
<script src="street.js"></script></body></html>`);
