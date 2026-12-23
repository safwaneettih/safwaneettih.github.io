if (location.hash === '#resume') location.replace('resume/'); // an old link
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Font } from 'three/addons/loaders/FontLoader.js';
T.Cache.enabled = true;
import letters from './letters.json';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const V = (x, y, z = 0) => new T.Vector3(x, y, z), { clamp, lerp, smoothstep } = T.MathUtils, TAU = Math.PI * 2;
const sections = $$('section'), N = sections.length, cards = sections.map(s => $('.card', s));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const Z = 1.25, R = .42; // the marble's lane in front of the wall, and its radius

//            wall       disc       rails
const LOOK = [['#ffc928', '#ffb30a', '#2340e8'], ['#2b4af0', '#1c37cf', '#ff6b3d'], ['#ff9d26', '#f48508', '#1a1446'], ['#bfe8cf', '#97d6b1', '#d9a315'], ['#75203a', '#93304c', '#ffcfa8'], ['#8ccbff', '#66b6f5', '#ff5a36'],
  ['#ffb5d0', '#ff94bb', '#7b1fa2'], ['#ff6444', '#ec4526', '#ffe39a'], ['#1d1042', '#2f1c66', '#ff3d6e'], ['#1fc7ae', '#12ad95', '#1a1446'], ['#cf2a2c', '#b01d22', '#ffe39a']];

let gl;
try { gl = new T.WebGLRenderer({ canvas: $('canvas'), antialias: true, powerPreference: 'high-performance' }); } catch { flat(); }
function flat() { document.documentElement.classList.remove('boot', 'live'); document.documentElement.classList.add('flat'); }
if (gl) try { start(); } catch (e) { console.error(e); flat(); }

function start() {
  const root = document.documentElement, touch = matchMedia('(pointer: coarse)').matches; root.classList.add('live');
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 120);
  scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  const sun = new T.DirectionalLight('#fff6ea', 2.05); sun.castShadow = true; sun.shadow.mapSize.setScalar(touch ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = touch ? 3 : 5;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 15, bottom: -15, near: 1, far: 50 }); scene.add(sun, sun.target);
  const flash = new T.PointLight('#fff', 0, 30, 1.2); scene.add(flash);

  // ---- materials and small builders ----
  const paint = (c, o = {}) => new T.MeshPhysicalMaterial({ color: c, roughness: .38, clearcoat: .55, clearcoatRoughness: .25, ...o });
  const matte = c => new T.MeshPhysicalMaterial({ color: c, roughness: 1, specularIntensity: 0 });
  const steel = new T.MeshStandardMaterial({ color: '#e9edf4', metalness: 1, roughness: .22 });
  const mesh = (g, m, p, parent, cast = true) => { const o = new T.Mesh(g, m); if (p) o.position.copy(p); o.castShadow = cast; o.receiveShadow = true; parent?.add(o); return o; };
  const blank = Object.assign(document.createElement('canvas'), { width: 4, height: 4 }); { const x = blank.getContext('2d'); x.fillStyle = '#2a2350'; x.fillRect(0, 0, 4, 4); }
  let making; // the stop being built: its models and pictures are only fetched when the marble gets near
  const tex = url => { const t = new T.CanvasTexture(blank); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; making.jobs.push(async () => { const m = new Image(); m.src = url; await m.decode(); t.dispose(); t.image = m; t.needsUpdate = true; }); return t; };
  function pump() { const i = clamp(Math.floor(p), 0, N - 1); for (const j of [i, i + 1, i - 1, i + 2]) { const st = stations[j]; if (!st || st.loaded) continue; st.loading ||= Promise.all(st.jobs.map(f => f().catch(() => {}))).then(() => { st.loaded = true; pump(); }); return; } }
  const picture = (url, w, h, p, parent, frame, u = 1, v = 1) => { // framed image on the wall
    const g = new T.Group(); g.position.copy(p); parent.add(g); mesh(new RoundedBoxGeometry(w + .3, h + .3, .22, 3, .08), paint(frame), null, g);
    const t = tex(url); t.repeat.set(u, v); t.offset.y = 1 - v; const m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, toneMapped: false }), V(0, 0, .115), g, false); m.receiveShadow = false; g.face = m; return g;
  };
  const ring = d => d < 0 ? 0 : Math.exp(-d * 26) * Math.cos(d * 95); // a struck thing settling, driven by scroll distance

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  function model(name, size, p, parent, rot = [0, 0, 0], shiny = false) {
    const g = new T.Group(); g.position.copy(p); g.rotation.set(...rot); g.born = 0; parent.add(g); const inner = new T.Group(); inner.scale.setScalar(.001); g.add(inner); g.inner = inner;
    making.jobs.push(() => loader.loadAsync(`assets/3d/${name}.glb`).then(({ scene: s }) => {
      const b = new T.Box3().setFromObject(s); s.position.sub(b.getCenter(V(0, 0)));
      s.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const m = o.material; m.metalnessMap = null; m.metalness = shiny ? .75 : 0; m.roughnessMap = null; m.roughness = shiny ? .22 : .34; if (!shiny) m.color.setScalar(1.35); m.envMapIntensity = 1.15; } });
      inner.add(s); if (name === 'backpack') s.traverse(o => { if (o.isMesh) { o.material.color.setScalar(3); o.material.roughness = .6; } }); g.born = performance.now(); g.size = size; popping.add(g);
    })); return g;
  }
  const popping = new Set();

  // ---- the world. Rebuilt only when the page flips between wide and tall. ----
  let tallW = 12, world, stations, tall, H, marbleAt, hits, clicks;
  function build() {
    if (world) { scene.remove(world); world.traverse(o => { o.geometry?.dispose(); }); }
    world = new T.Group(); scene.add(world); stations = []; hits = []; clicks = []; H = tall ? tallW / cam.aspect + .15 : 12; const W = tall ? 1.7 + .07 * H : 1.2;
    LOOK.forEach(([wall, disc, rail], i) => {
      const s = i % 2 ? -1 : 1, g = new T.Group(); g.position.y = -i * H; world.add(g);
      const up = i ? 0 : 14, down = i === N - 1 ? 14 : 0; mesh(new T.BoxGeometry(60, H + up + down, 1), matte(wall), V(0, -H / 2 + W + (up - down) / 2, -.5 - (i % 2) * .22), g, true);
      if (i) mesh(new T.CylinderGeometry(3.7, 3.7, .24, 72).rotateX(Math.PI / 2), matte(disc), V(s * 3.7, -6, .04), g);
      const st = making = { g, s, i, jobs: [], segs: [], tick: [], rail, disc }; stations.push(st); BUILD[i](st);
      const total = st.segs.reduce((a, b) => a + b.d, 0); let a = 0; st.segs.forEach(q => { q.a = a / total; a += q.d; q.b = a / total; });
      st.hitAt = st.segs.filter(q => q.hit != null).map(q => q.b); st.segs.forEach(q => q.hit != null && hits.push({ p: i + q.b, n: q.hit }));
    });
    marbleAt = p => { const i = clamp(Math.floor(p), 0, N - 1), st = stations[i], t = clamp(p - i, 0, 1), q = st.segs.find(q => t <= q.b) || st.segs.at(-1), v = q.f(clamp((t - q.a) / (q.b - q.a), 0, 1)); v.x *= st.s; v.y -= i * H; return v; };
  }
  // path pieces, in "object side is +x" coordinates
  const roll = (st, a, b, d, sag = .3) => st.segs.push({ d, f: u => { const e = lerp(u, u * u, .45); return V(lerp(a.x, b.x, e), lerp(a.y, b.y, e) - sag * Math.sin(Math.PI * e), Z); } });
  const hop = (st, a, b, h, d, hit) => st.segs.push({ d, hit, f: u => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + h * 4 * u * (1 - u), lerp(a.z || Z, b.z || Z, u)) });
  const fall = (st, a, b, d, hit) => st.segs.push({ d, hit, f: u => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u * u), lerp(a.z || Z, b.z || Z, u)) });
  function rails(st, a, b, sag = .3, lip = true) {
    const pts = []; if (lip) pts.push(V(a.x - .52, a.y + .75), V(a.x - .5, a.y + .3)); for (let i = 0; i <= 24; i++) { const e = i / 24; pts.push(V(lerp(a.x, b.x, e), lerp(a.y, b.y, e) - sag * Math.sin(Math.PI * e) - .4)); }
    const m = paint(st.rail); for (const z of [-.27, .27]) { const c = new T.CatmullRomCurve3(pts.map(p => V(p.x * st.s, p.y, Z + z))); mesh(new T.TubeGeometry(c, 90, .085, 10), m, null, st.g); for (const e of [pts[0], pts.at(-1)]) mesh(new T.SphereGeometry(.13, 16, 12), m, V(e.x * st.s, e.y, Z + z), st.g); }
    for (const e of [.1, .5, .9]) { const x = lerp(a.x, b.x, e) * st.s, y = lerp(a.y, b.y, e) - sag * Math.sin(Math.PI * e) - .52; mesh(new T.CylinderGeometry(.07, .07, Z + .3, 10).rotateX(Math.PI / 2), steel, V(x, y, (Z + .3) / 2), st.g); mesh(new T.BoxGeometry(.12, .12, .74), steel, V(x, y + .02, Z), st.g); }
  }
  const A = V(-5.2, 0), B = V(2.3, -2.1); // every ramp's start and end
  const ramp = (st, d = 1.5) => { fall(st, V(-5.2, .35), A, .06, 0); roll(st, A, B, d); rails(st, A, B); };
  const exit = (st, from, h = 0, d = .5) => { const to = V(5.2, -H + .35); h ? hop(st, from, to, h, d) : fall(st, from, to, d); };
  const shelf = (st, x, y, w, c, d = 1.7) => mesh(new RoundedBoxGeometry(w, .34, d, 3, .1), paint(c), V(x * st.s, y - .17, d / 2), st.g);
  const at = (st, x, y, z = Z) => V(x * st.s, y, z);

  const soft = (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();

  // portrait screens in a row on the wall that play while their stop is in view
  function reels(st, keys, y, frame, src, act) {
    const w = keys.length > 3 ? 1.34 : 1.72, gap = keys.length > 3 ? 1.72 : 2.15;
    st.screens = keys.map((k, i) => { const p = picture(`assets/m/${k}.webp`, w, w * 1.78, at(st, keys.length > 3 ? 3.8 : 4, y, .3).add(V((i - (keys.length - 1) / 2) * gap, 0)), st.g, frame); const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none', src: src(k) + '-loop.mp4' }); v.addEventListener('playing', () => { const t = new T.VideoTexture(v); t.colorSpace = T.SRGBColorSpace; p.face.material.map = t; p.face.material.needsUpdate = true; }, { once: true }); p.video = v; p.face.act = act(k, i); clicks.push(p.face); return p; });
    st.leave = () => st.screens.forEach(p => p.video.pause());
    return (t, from) => st.screens.forEach((p, i) => { p.face.material.color.setScalar(from ? lerp(.16, 1, smoothstep(t - from, i * .05, i * .05 + .06)) : 1); const play = st.near && !calm.matches; if (play && p.video.paused) p.video.play().catch(() => {}); if (!play && !p.video.paused) p.video.pause(); });
  }

  const BUILD = [
    st => { // the name is a xylophone
      const font = new Font(letters), blue = [paint('#2340e8'), paint('#1a2fb8')], pink = [paint('#ff3d6e'), paint('#d8245a')];
      const row = (txt, x, y, width, mats) => { const out = []; let pen = 0; const geos = [...txt].map(c => { const g = new TextGeometry(c, { font, size: 1, depth: .3, curveSegments: 10, bevelEnabled: true, bevelThickness: .06, bevelSize: .03, bevelSegments: 5 }); g.computeBoundingBox(); const b = g.boundingBox, o = { g, x: pen - b.min.x, w: b.max.x - b.min.x, top: b.max.y, bot: b.min.y }; pen += o.w + .045; return o; }), k = width / pen;
        geos.forEach(o => { const m = mesh(o.g, mats, V(x + o.x * k, y - o.bot * k, Z - .18 * k), st.g); m.scale.setScalar(k); out.push({ m, y0: m.position.y, x: x + (o.x + o.g.boundingBox.min.x + o.w / 2) * k, top: y + (o.top - o.bot) * k }); }); return out; };
      const y1 = -3.05, one = row('SAFWANE', -4.05, y1, 9.5, blue), y2 = y1 - 3.0, two = row('ETTIH', -4.05, y2, 6.2, pink);
      shelf(st, -.45, y1, 14.6, '#ffffff'); shelf(st, -1, y2, 7.4, '#ffffff');
      const top = one[0].top, px = -4.95; mesh(new T.CylinderGeometry(.42, .5, top - y1, 32), paint('#ff3d6e'), V(px, (top + y1) / 2, Z), st.g);
      mesh(new RoundedBoxGeometry(1.6, .8, 1.5, 3, .12), paint('#2340e8'), V(-6.5, y1 + .4, 1), st.g);
      const cat = model('cat', 2.7, V(-6.5, y1 + 2.13, 1.1), st.g, [0, .5, 0]); const eyes = [-1, 1].map(e => { const o = mesh(new T.SphereGeometry(.078, 24, 16), paint('#ffd61f', { roughness: .15 }), V(e * .125, .18, .215), cat.inner, false); const pu = mesh(new T.SphereGeometry(.05, 20, 14), paint('#07070c', { roughness: .1 }), V(0, 0, .04), o, false); pu.scale.set(.62, 1, .8); o.pu = pu; return o; });
      const m0 = V(px, top + R), pts = [m0, ...one.map(l => V(l.x, l.top + R)), V(6.0, y1 + R + .02)];
      st.segs.push({ d: .5, f: () => m0.clone() }); for (let i = 0; i < 8; i++) hop(st, pts[i], pts[i + 1], i === 7 ? .25 : .75 + i * .05, .34, i + 1);
      hop(st, pts[8], V(6.9, y1 + R), .12, .12); fall(st, V(6.9, y1 + R), V(5.2, -H + .35), .5);
      st.tick.push((t, time) => { one.forEach((l, i) => l.m.position.y = l.y0 - .3 * ring(t - st.hitAt[i])); const tap = Math.sin(clamp(t / st.segs[0].b, 0, 1) * Math.PI); cat.rotation.set(tap * .1, .5 + tap * .55, -tap * .22);
        const b = Math.sin(time * .9) > .985 ? .1 : 1, m = cat.inner.worldToLocal(marble.position.clone()).normalize(); eyes.forEach(e => { e.scale.y = b; e.pu.position.set(m.x * .034, m.y * .034, .036); }); });
    },
    st => { // Goodjob: a hard hat funnel, then three steps of the app light up
      ramp(st); const tilt = .62, k = .74, c = V(3.4, -3.75, 1.7), hat = model('hat', 3.7 * k, at(st, c.x, c.y - .08, c.z), st.g); hat.inner.rotation.z = Math.PI; const spun = new T.Euler(tilt, 0, 0);
      const swirl = u => { const r = lerp(1.32, .12, u ** 1.3) * k, th = Math.PI + u * TAU * 2.25; return V(r * Math.cos(th), (.66 - u * .95) * k, r * Math.sin(th)).applyEuler(spun).add(c); };
      const top = -5.55, h = 4.24, w = 1.95, xs = [6.05, 3.85, 1.65], phones = xs.map((x, i) => { const g = new T.Group(); g.position.copy(at(st, x, top - h / 2, .75)); st.g.add(g); mesh(new RoundedBoxGeometry(w, h, .3, 5, .14), paint('#062a30', { roughness: .2 }), null, g); const f = mesh(new T.PlaneGeometry(w - .16, h - .2), new T.MeshBasicMaterial({ map: tex(`assets/m/screen${i + 4}.webp`), toneMapped: false }), V(0, 0, .153), g, false); f.receiveShadow = false; f.act = ['goodjob', i + 2]; clicks.push(f); g.f = f; return g; });
      const on = xs.map(x => V(x, top + R)); hop(st, B, swirl(0), .35, .25, 3); st.segs.push({ d: 1, f: swirl, hit: 1 }); hop(st, swirl(1), on[0], .5, .35, 4); hop(st, on[0], on[1], .75, .35, 6); hop(st, on[1], on[2], .75, .35, 8); const side = V(.2, top - .6, 1.9); hop(st, on[2], side, .5, .3); exit(st, side, 0, 1.25);
      st.tick.push(t => { const a = st.segs[3].a; hat.rotation.set(tilt, 0, 0); hat.inner.rotation.y = clamp((t - a) / .4, 0, 1) * 2.4; phones.forEach((g, i) => { const d = t - st.hitAt[3 + i]; g.position.y = top - h / 2 - .14 * ring(d); g.f.material.color.setScalar(lerp(.3, 1, smoothstep(d, 0, .05))); }); });
    },
    st => { // Werkly: the boot, under the ads
      ramp(st); const reel = reels(st, ['pros', 'nails', 'wood'], -4.95, '#1a1446', k => `assets/werkly/${k}`, (k, i) => ['werkly', i]);
      const pivot = new T.Group(); pivot.position.copy(at(st, 2.1, -6.85, 1.5)); st.g.add(pivot); model('boot', 3.1, V(.5 * st.s, -1.15, 0), pivot, [0, Math.PI / 2 * st.s, 0]); shelf(st, 4.1, -9.27, 6.2, '#ffffff', 2.5);
      const land = V(5.0, -9.27 + R, 1.5), up = V(7.5, -7.0, 1.9); hop(st, B, V(2.9, -2.9, 2), .3, .15); fall(st, V(2.9, -2.9, 2), V(4.4, -9.27 + R, 1.5), .55, 2); hop(st, V(4.4, -9.27 + R, 1.5), land, .35, .15); st.segs.push({ d: .6, f: () => land.clone(), hit: 0 }); hop(st, land, up, 1.7, .5, 9); exit(st, up, .2, .6);
      st.tick.push(t => { reel(t, 0); const q = st.segs[5], k = q.b, u = t < k ? -smoothstep(t, q.a, k - .03) * .75 * (1 - smoothstep(t, k - .03, k)) + smoothstep(t, k - .03, k) * .3 : .3 + Math.sin(clamp((t - k) * 6, 0, 1) * Math.PI) * .75 - .3 * clamp((t - k) * 4, 0, 1); pivot.rotation.z = u * st.s; });
    },
    st => { // Glow & Co: hovering on warm air
      ramp(st); picture('assets/m/glow.webp', 4.9, 3.45, at(st, 4.1, -4.5, .3), st.g, '#0f4632'); const dryer = model('dryer', 2.7, at(st, 3.9, -9.05, 1.25), st.g, [0, 0, 0]); dryer.inner.rotation.set(-Math.PI / 2, 0, 0); dryer.rotation.y = -.5 * st.s; const lo = V(3.9, -6.6), hi = V(3.9, -4.2);
      hop(st, B, lo, .5, .4, 2); st.segs.push({ d: 1.7, f: u => V(3.9 + Math.sin(u * 13) * .22, lerp(lo.y, hi.y, .5 - .5 * Math.cos(u * Math.PI * 3)), Z), hit: 7 }); exit(st, hi, 1.3, .7);
      const ribbons = ['#d9a315', '#0f8f5f', '#ff94bb', '#ffffff', '#d9a315'].map((c, i) => { const g = new T.PlaneGeometry(.13, 3.4, 1, 28).translate(0, 1.7, 0), m = mesh(g, new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: .5 }), at(st, 3.9 + (i - 2) * .16, -7.75, 1.25), st.g); m.base = g.attributes.position.array.slice(); return m; });
      st.tick.push((t, time) => { const q = st.segs[2].a, on = smoothstep(t, q - .08, q + .05); ribbons.forEach((m, k) => { const p = m.geometry.attributes.position, b = m.base; for (let i = 0; i < p.count; i++) { const y = b[i * 3 + 1], w = y / 3.4; p.setXYZ(i, b[i * 3] + Math.sin(time * 6 + y * 2.2 + k * 1.7) * .34 * w + (k - 2) * .3 * w, y * lerp(.12, .62 + k % 2 * .16, on), Math.cos(time * 5 + y * 2 + k) * .3 * w); } p.needsUpdate = true; }); });
    },
    st => { // Moment: say cheese
      ramp(st); const cy = -4.9; const c = model('camera', 3.9, at(st, 3.8, cy, 1.45), st.g, [0, -.12 * st.s, 0]), top = V(3.8, cy + 2.3);
      const ph = new T.Group(); st.g.add(ph); mesh(new RoundedBoxGeometry(3.3, 2.75, .07, 2, .03), new T.MeshStandardMaterial({ color: '#fffaf3', roughness: .6 }), null, ph); const pic = mesh(new T.PlaneGeometry(2.96, 2.08), new T.MeshBasicMaterial({ map: tex('assets/m/moment.webp'), toneMapped: false }), V(0, .16, .04), ph, false);
      hop(st, B, top, .95, .6, 8); const side = V(6.45, cy + .4, 1.9); hop(st, top, side, 1.4, .6); exit(st, side, 0, .75);
      st.tick.push(t => { const d = t - st.hitAt[1], u = smoothstep(d, .01, .14), q = ring(d); c.scale.set(1 + q * .05, 1 - q * .09, 1); ph.visible = u > 0; ph.position.copy(at(st, 3.8 + u * .15, lerp(cy - .6, cy - 3.3, u), lerp(1.2, 1.9, u))); ph.rotation.set(-.1 * u, 0, -.09 * u * st.s); pic.material.color.setScalar(lerp(.12, 1, smoothstep(d, .05, .17))); st.flash = d > 0 && d < .07 && !calm.matches ? 1 - d / .07 : 0; });
      st.flashAt = at(st, 3.8, cy, 4);
    },
    st => { // Mark Ryden: into the bag and out again
      ramp(st); picture('assets/m/ryden.webp', 4.7, 3.3, at(st, 4.45, -4.35, .3), st.g, '#22252b'); const y = -7.95, bag = model('backpack', 3.5, at(st, 3.6, y, 1.6), st.g, [.12, .28 * st.s, 0]); shelf(st, 3.6, y - 1.75, 4.6, '#ffffff', 3);
      const mouth = V(3.6, y + 1.75, 1.75), inside = V(3.6, y + .2, 1.5), side = V(6.5, y + .3, 2.2); hop(st, B, mouth, 1.2, .6, 2); fall(st, mouth, inside, .1, 0); st.segs.push({ d: .55, f: () => inside.clone(), hit: 8 }); hop(st, inside, side, 2.6, .6); exit(st, side, 0, .5);
      st.tick.push(t => { const a = st.segs[4], u = clamp((t - a.a) / (a.b - a.a), 0, 1), busy = u > 0 && u < 1, q = .12 * ring(t - st.hitAt[2]); bag.scale.set(1 + q, 1 - q, 1 + q); bag.rotation.z = busy ? Math.sin(u * Math.PI * 6) * .07 * Math.sin(u * Math.PI) : 0; if (busy) marble.visible = false; });
      st.leave = () => { marble.visible = true; };
    },
    st => { // Minoumine: a moon to rock in, forty weeks around it
      ramp(st); const o = V(3.7, -5), ri = 1.95, sh = new T.Shape(); const dg = Math.PI / 180; sh.absarc(0, 0, 2.55, 139 * dg, 401 * dg, false); sh.absarc(0, .9, 2.05, 22 * dg, 158 * dg - TAU, true); sh.closePath();
      const moon = new T.Group(); moon.position.copy(at(st, o.x, o.y + .9, Z)); st.g.add(moon); mesh(new T.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: true, bevelSize: .14, bevelThickness: .16, bevelSegments: 8, curveSegments: 64 }).translate(0, -.9, -.45), paint('#e2347f'), null, moon);
      const swing = u => { const amp = 1.12 * (1 - u * .42), th = -Math.cos(u * Math.PI * 3) * (u > .8 ? lerp(amp, 1.2, (u - .8) * 5) : amp), r = ri - R - .06; return { th, v: V(o.x + Math.sin(th) * r, o.y + .9 - Math.cos(th) * r, Z) }; };
      hop(st, B, swing(0).v, .15, .2, 4); st.segs.push({ d: 1.6, f: u => swing(u).v, hit: 6 }); const out = V(6.7, -4.6, 2.7); hop(st, swing(1).v, out, 1.7, .4); exit(st, out, 0, .4);
      const off = new T.Color('#ff7fae'), on = new T.Color('#fffbe0'), bulbs = Array.from({ length: 40 }, (_, i) => { const th = -Math.PI / 2 + (i + .5) / 40 * TAU, m = mesh(new T.SphereGeometry(.14, 16, 12), new T.MeshStandardMaterial({ color: off, roughness: .3, emissive: '#ffd970', emissiveIntensity: 0 }), at(st, o.x + Math.sin(th) * 3.32, -6 - Math.cos(th) * 3.32, .28), st.g, false); return m; });
      st.tick.push(t => { const q = st.segs[3], u = clamp((t - q.a) / (q.b - q.a), 0, 1); moon.rotation.z = -swing(u).th * .3 * st.s * -1; bulbs.forEach((b, i) => { const k = smoothstep(t * 46 - 4, i, i + 1); b.material.color.lerpColors(off, on, k); b.material.emissiveIntensity = k * .9; }); });
    },
    st => { // BigFood: order up
      ramp(st); const y = -5.7, bell = model('bell', 3, at(st, 3.9, y, 1.6), st.g, [.1, 0, 0], true); shelf(st, 3.9, y - 1.08, 4.6, '#ffffff', 3.3); const hitP = V(3.9, y + 1.42);
      hop(st, B, hitP, .8, .5, 9); const side = V(6.35, y + .2, 1.9); hop(st, hitP, side, 1.9, .6); exit(st, side, 0, .4);
      const waves = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, .035, 8, 72), new T.MeshBasicMaterial({ color: '#fff', transparent: true })); m.position.copy(at(st, 3.9, y + .3, .5)); st.g.add(m); return m; });
      const tickets = [12, 13, 14, 15, 16, 17].map((n, i) => { const c = Object.assign(document.createElement('canvas'), { width: 256, height: 176 }), x = c.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 176); x.fillStyle = '#3a0c0c'; x.font = '120px "Bagel Fat One",sans-serif'; x.textAlign = 'center'; x.fillText(n, 128, 130); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = mesh(new T.BoxGeometry(1.34, .92, .06), [0, 0, 0, 0, 1, 0].map(f => new T.MeshStandardMaterial(f ? { map: t, roughness: .7 } : { color: '#fffaf0' })), at(st, 1.9 + (i % 3) * 1.6 + .3, -8.05 - (i / 3 | 0) * 1.15, .4), st.g); return m; });
      st.tick.push(t => { const h = st.hitAt[1], d = t - h, q = .16 * ring(d); bell.scale.set(1 + q * .4, 1 - q, 1 + q * .4); waves.forEach((w, i) => { const u = clamp((d - i * .035) * 4.2, 0, 1); w.visible = u > 0 && u < 1; w.scale.setScalar(1 + u * 3.6); w.material.opacity = (1 - u) * .9; }); tickets.forEach((m, i) => { const u = clamp((d - i * .025) * 9, 0, 1); m.rotation.x = (1 - u) * -1.5; m.rotation.z = Math.sin(u * 9) * (1 - u) * .2; m.scale.setScalar(.001 + smoothstep(u, 0, .5)); }); });
    },
    st => { // cinema
      ramp(st); const py = -4.05, pr = model('projector', 3.3, at(st, 3.9, py, 1.4), st.g, [.12, -.35 * st.s, 0]);
      const reel = reels(st, ['anber', 'bulb', 'adam', 'haqq'], -7.95, '#ff3d6e', k => `assets/${k}`, k => ['film', k]);
      const beams = st.screens.map((p, i) => { const from = at(st, 3.9, py - .8, 1.6), to = p.position.clone().add(V(0, 1.05, .3)), l = from.distanceTo(to), m = new T.Mesh(new T.CylinderGeometry(.14, .68, l, 32, 1, true).translate(0, -l / 2, 0), new T.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); m.position.copy(from); m.quaternion.setFromUnitVectors(V(0, -1, 0), to.sub(from).normalize()); st.g.add(m); return m; });
      const slot = V(3.9, py + .55); hop(st, B, slot, 1.5, .55, 6); st.segs.push({ d: 1.5, f: () => V(3.9, py - .2, Z - .4), hit: 9 }); const o = V(5.9, py - .4); hop(st, V(5.2, py - .3), o, .3, .15); exit(st, o, .3, .5);
      st.tick.push((t, time) => { const d = t - st.hitAt[1], on = smoothstep(d, 0, .08), busy = d > 0 && t < st.hitAt[2]; pr.position.x = at(st, 3.9, 0).x + (busy && !calm.matches ? Math.sin(time * 60) * .012 : 0); beams.forEach((b, i) => b.material.opacity = on * (.13 + .03 * Math.sin(time * 17 + i))); reel(t, st.hitAt[1]); marble.visible = !(busy && t > st.hitAt[1] + .004); });
      const off = st.leave; st.leave = () => { off(); marble.visible = true; };
    },
    st => { // earlier apps: four icons and a retriever
      ramp(st); const tiles = [['vca', 2.2, -4.05], ['ret', 3.6, -4.65], ['inpowr', 5.0, -5.25], ['novo', 6.35, -5.9]].map(([k, x, y], i) => { const g = new T.Group(); g.position.copy(at(st, x, y - .62, Z)); g.y0 = y - .62; st.g.add(g); mesh(new RoundedBoxGeometry(1.24, 1.24, .6, 5, .22), paint('#ffffff'), null, g); const sh = new T.Shape(), a = .56, c = .2; sh.moveTo(-a + c, -a); sh.lineTo(a - c, -a); sh.quadraticCurveTo(a, -a, a, -a + c); sh.lineTo(a, a - c); sh.quadraticCurveTo(a, a, a - c, a); sh.lineTo(-a + c, a); sh.quadraticCurveTo(-a, a, -a, a - c); sh.lineTo(-a, -a + c); sh.quadraticCurveTo(-a, -a, -a + c, -a); const geo = new T.ShapeGeometry(sh), uv = geo.attributes.uv, ps = geo.attributes.position; for (let n = 0; n < uv.count; n++) uv.setXY(n, ps.getX(n) / a / 2 + .5, ps.getY(n) / a / 2 + .5); const f = mesh(geo, new T.MeshBasicMaterial({ map: tex(`assets/m/${k}-icon.webp`), toneMapped: false }), V(0, 0, .305), g, false); f.receiveShadow = false; f.act = ['apps', [0, 2, 4, 5][i]]; clicks.push(f); mesh(new T.CylinderGeometry(.09, .09, Z, 10).rotateX(Math.PI / 2), steel, V(0, 0, -Z / 2), g); g.top = V(x, y + R); return g; });
      const dy = -8.1, dog = model('dog', 3.2, at(st, 2.9, dy, 1.5), st.g, [0, .1 * st.s, 0]); shelf(st, 2.9, dy - 1.6, 4.4, '#ffffff', 2.8); const nose = V(2.9, dy + 1.57 + R, 1.75);
      let a = B; tiles.forEach((g, i) => { hop(st, a, g.top, i ? .5 : .7, .3, i * 2 + 2); a = g.top; }); hop(st, a, V(4.9, -6.0, 2.7), .7, .25); hop(st, V(4.9, -6.0, 2.7), nose, .15, .22, 9); const side = V(5.8, dy + .4, 2); hop(st, nose, side, 1.5, .55); exit(st, side, 0, .45);
      st.tick.push((t, time) => { tiles.forEach((g, i) => g.position.y = g.y0 - .16 * ring(t - st.hitAt[1 + i])); const q = .1 * ring(t - st.hitAt[5]); dog.scale.set(1 + q, 1 - q, 1 + q); const m = marble.position; dog.rotation.y = clamp((m.x - at(st, 2.9, 0).x) * .16, -.45, .45); dog.rotation.z = Math.sin(time * 5) * .015; });
    },
    st => { // tea's ready
      ramp(st); const g = new T.Group(); g.position.copy(at(st, 3.9, -8.75, 1.75)); st.g.add(g); const prof = [[0, 0], [.95, 0], [1.02, .1], [.98, .5], [.9, 1.2], [1.0, 2.2], [1.22, 3.1], [1.15, 3.1], [.92, 2.2], [.82, 1.2], [.88, .5], [.86, .26], [0, .26]].map(([x, y]) => new T.Vector2(x, y));
      const smooth = new T.SplineCurve(prof.slice(2, 7)).getPoints(30), inner = new T.SplineCurve(prof.slice(7, 12)).getPoints(30), glass = mesh(new T.LatheGeometry([...prof.slice(0, 2), ...smooth, ...inner, prof[12]], 72), new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .26, roughness: .04, clearcoat: 1, side: T.DoubleSide, depthWrite: false, envMapIntensity: 2.2 }), null, g); glass.renderOrder = 3; glass.receiveShadow = false;
      const tea = mesh(new T.CylinderGeometry(1.02, .84, 2.15, 64), new T.MeshPhysicalMaterial({ color: '#c86a0c', transparent: true, opacity: .82, roughness: .1, emissive: '#a34700', emissiveIntensity: .35 }), V(0, 1.36, 0), g); tea.renderOrder = 1;
      for (const y of [2.98, 2.72]) { const b = mesh(new T.TorusGeometry(y > 2.9 ? 1.2 : 1.13, .028, 8, 72).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#ffc93a', metalness: .9, roughness: .25 }), V(0, y, 0), g); }
      mesh(new T.CylinderGeometry(1.62, 1.45, .14, 72), steel, V(0, -.1, 0), g); mesh(new T.TorusGeometry(1.6, .06, 10, 90).rotateX(Math.PI / 2), steel, V(0, 0, 0), g); shelf(st, 3.9, -8.92, 5.2, '#ffffff', 3.5);
      const leaf = new T.SphereGeometry(.42, 20, 12).scale(1, .14, .52), green = [paint('#1f9d4d'), paint('#35bf63')]; [[-.55, 3.05, .3, .5], [-.1, 3.0, .6, 2.2], [-.7, 3.2, -.1, 1.3], [-.3, 3.3, .1, 3.6]].forEach(([x, y, z, r], i) => { mesh(leaf, green[i % 2], V(x, y, z), g).rotation.set(.75, r, .5); });
      const drops = Array.from({ length: 14 }, (_, i) => { const m = mesh(new T.SphereGeometry(.07 + i % 3 * .03, 12, 10), paint('#e08a1e'), null, g); m.v = [Math.cos(i * 2.4) * (1.2 + i % 4 * .4), 3 + i % 5 * .7, Math.sin(i * 2.4) * 1.3 + .4]; return m; });
      const puffs = Array.from({ length: 7 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: soft, transparent: true, opacity: 0, depthWrite: false })); g.add(m); return m; });
      const rim = V(4.2, -5.75, 1.6), sink = V(4.1, -7.75, 1.75); hop(st, B, rim, 1.7, .7, 5); st.segs.push({ d: 1.3, f: u => { const e = 1 - Math.exp(-u * 7) * Math.cos(u * 22); return rim.clone().lerp(sink, clamp(e, 0, 1.12)); } });
      st.tick.push((t, time) => { const d = t - st.hitAt[1]; drops.forEach(m => { const u = d * 5; m.visible = u > 0 && u < 1.05; m.position.set(m.v[0] * u + .2, 2.6 + m.v[1] * u - 5.5 * u * u, m.v[2] * u); }); puffs.forEach((m, i) => { const u = (time * .22 + i / 7) % 1; m.position.set(Math.sin(u * 6 + i * 2) * .3, 3.1 + u * 2.3, 0); m.scale.setScalar(.8 + u * 1.7); m.material.opacity = Math.sin(u * Math.PI) * .34; }); });
    },
  ];

  // ---- the marble ----
  const swirl = (() => { const c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 }), x = c.getContext('2d'); x.fillStyle = '#fff7ec'; x.fillRect(0, 0, 512, 256); ['#ff3d6e', '#2340e8', '#ffc928', '#12b795'].forEach((col, k) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 64; i++) x.lineTo(i * 8, 44 + k * 52 + Math.sin(i / 64 * TAU * 2 + k) * 26); for (let i = 64; i >= 0; i--) x.lineTo(i * 8, 66 + k * 52 + Math.sin(i / 64 * TAU * 2 + k + .5) * 26); x.fill(); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const marble = mesh(new T.SphereGeometry(R, 48, 32), new T.MeshPhysicalMaterial({ map: swirl, roughness: .08, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5 }), null, scene); const prev = V(0, 0), axis = V(0, 0), q = new T.Quaternion();

  // ---- sound: off until asked ----
  let ac; const scale = [262, 294, 330, 392, 440, 523, 587, 659, 784, 1047], btn = $('.sound');
  btn.addEventListener('click', () => { ac ||= new (window.AudioContext || window.webkitAudioContext)(); const on = btn.getAttribute('aria-pressed') !== 'true'; btn.setAttribute('aria-pressed', on); $('span', btn).textContent = on ? 'Sound on' : 'Sound off'; if (on) { ac.resume(); note(5); } });
  function note(n) { if (btn.getAttribute('aria-pressed') !== 'true') return; const t = ac.currentTime; [[1, .22], [4, .05]].forEach(([k, g]) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = scale[n] * k; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0001, t + (k > 1 ? .18 : .9)); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + 1); }); }

  // ---- camera, layout, loop ----
  let vw, vh, p = 0, pS = 0, cur = -1, mx = 0, my = 0, sx = 0, sy = 0, max = 1;
  let ratio, high = [], seenAt = 0;
  const size = () => {
    vw = innerWidth; vh = $('.stage').clientHeight; const t = vw / vh < .95; root.classList.toggle('tall', t); root.classList.toggle('low', !t && vh < 560);
    ratio ||= Math.min(devicePixelRatio, touch ? 1.75 : 2); gl.setPixelRatio(ratio); gl.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix();
    high = cards.map(c => c.offsetHeight); const seen = (vh + sections[0].offsetHeight / (t ? 1.4 : 1.75)) / 2, words = Math.max(...high) + 28, w = Math.max(11.4, vw * 15.4 / Math.max(200, seen - words));
    if (t !== tall || (t && Math.abs(w - tallW) > .4)) { tallW = w; tall = t; build(); cur = -1; } max = root.scrollHeight - vh; pump();
  };
  const read = () => { p = clamp(scrollY / max * N, 0, N - .0001); };
  const tan = Math.tan(18 * Math.PI / 180), distFor = i => { const w = tall ? (i ? tallW : Math.max(tallW, 16.4)) : Math.max(17.4, 11.6 * cam.aspect); return Math.max(w / (2 * tan * cam.aspect), tall ? 0 : 11.6 / (2 * tan)); };
  const view = i => { const d = distFor(i), s = i % 2 ? -1 : 1, hh = d * tan; return { d, x: tall ? (i ? s * 1.75 * clamp((16 - tallW) / 4.6, 0, 1) : -.3) : (i ? 0 : -.3), y: -i * H + (tall ? (i ? 1.7 - hh * .86 : Math.max(-4.9, hh - H + 1.95 + .07 * H)) : i ? -4.75 : -3.95) }; };
  const pt = V(0, 0), project = (x, y) => { pt.set(x, y, 0).project(cam); return [(pt.x + 1) / 2 * vw, (1 - pt.y) / 2 * vh]; };

  let lag = 1 / 60, count = 0, odd = false; const pixel = new Uint8Array(4), hex = () => '#' + [...pixel.slice(0, 3)].map(v => v.toString(16).padStart(2, '0')).join('');
  function frame(now) {
    if (touch && pS === p && !popping.size && now - seenAt > 1200 && (odd = !odd)) return; // half rate while the page is still
    const raw = clock.getDelta(); if (now - seenAt < 1000) { lag += (Math.min(raw, .1) - lag) * .04; if (++count > 90 && lag > 1 / 38 && ratio > 1.25) { ratio = Math.max(1.25, ratio - .25); gl.setPixelRatio(ratio); gl.setSize(vw, vh, false); count = 0; lag = 1 / 60; } }
    const dt = Math.min(.05, raw), time = calm.matches ? 0 : clock.elapsedTime, before = pS; pS = calm.matches ? p : pS + (p - pS) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(p - pS) < 1e-5) pS = p;
    const i = Math.min(N - 1, Math.floor(pS)), t = pS - i;
    const lo = Math.min(before, pS), hi = Math.max(before, pS); if (hi - lo < .6) for (const h of hits) if (h.p > lo && h.p <= hi) note(h.n);
    // the camera rests on each stop, then drops to the next
    const k = smoothstep(t, .8, 1) * .5, k0 = .5 + smoothstep(t, 0, .2) * .5, a = t > .5 ? view(i) : view(Math.max(0, i - 1)), b = t > .5 ? view(Math.min(N - 1, i + 1)) : view(i), e = t > .5 ? k : i ? k0 : 1;
    sx += (mx - sx) * .06; sy += (my - sy) * .06; const cx = lerp(a.x, b.x, e), cy = lerp(a.y, b.y, e), d = lerp(a.d, b.d, e);
    cam.position.set(cx + sx * .9, cy + .5 - sy * .6, d); cam.lookAt(cx, cy, 0); cam.updateMatrixWorld();
    sun.position.set(cx - 7, cy + 12, 17); sun.target.position.set(cx, cy, 0);

    const m = marbleAt(pS); marble.position.copy(m); const mv = m.clone().sub(prev), len = mv.length(); if (len > 1e-4 && len < 3) { axis.set(-mv.y * .3, mv.z + .15 * Math.abs(mv.y), -mv.x).normalize(); q.setFromAxisAngle(axis, len / R); marble.quaternion.premultiply(q); } prev.copy(m);
    marble.visible = true; flash.intensity = 0;
    stations.forEach(s => { const on = Math.abs(s.i + .5 - pS) < 1.75; s.g.visible = Math.abs(s.i + .5 - pS) < 2.6; if (on) { s.near = Math.abs(s.i + .5 - pS) < 1; const lt = clamp(pS - s.i, 0, 1), vis = marble.visible; s.tick.forEach(f => f(lt, time)); if (s.i !== i) marble.visible = vis; if (s.flash) { flash.intensity = s.flash * 420; flash.position.copy(s.flashAt).add(s.g.position); } } else if (s.on && s.leave) s.leave(); s.on = on; });
    for (const g of popping) { const u = clamp((now - g.born) / 700, 0, 1), o = 1 - (1 - u) ** 3 * Math.cos(u * 7); g.inner.scale.setScalar(Math.max(.001, g.size * o)); if (u === 1) popping.delete(g); }

    cards.forEach((c, j) => { const near = Math.abs(j + .5 - pS) < 1.7; c.style.visibility = near || c.contains(document.activeElement) ? 'visible' : 'hidden'; if (!near) return; const lt = pS - j; c.style.opacity = (j ? smoothstep(lt, .02, .16) : 1) * (j < N - 1 ? 1 - smoothstep(lt, .86, .97) : 1); const s = j % 2 ? -1 : 1, hw = distFor(j) * tan * cam.aspect; let x, y;
      if (tall) { y = -j * H - (j ? 11.7 : 8.1); x = view(j).x - hw + .75 + (s < 0 && j < N - 1 ? .9 : 0); } else { y = -j * H - (j ? 3.5 : 7.1); x = s > 0 ? Math.max(-hw + .7, -7.6) : .75; if (!j) x = -4.05; }
      let [px, py] = project(x, y); if (!tall && Math.abs(lt - .5) < .5) py = Math.max(Math.min(py, vh - high[j] - 14), 58); c.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`; });
    if (i !== cur) { cur = i; $$('.stops a').forEach((l, j) => j === i ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')); tint(stations[i].wall || LOOK[i][0]); pump(); $('header').dataset.ink = sections[i].dataset.ink; $('.me').style.opacity = i ? 1 : 0; }
    gl.render(scene, cam);
    if (!stations[i].wall && Math.abs(t - .5) < .3 | !i) { const c = gl.getContext(); c.readPixels(2, Math.round(vh * ratio * .04), 1, 1, c.RGBA, c.UNSIGNED_BYTE, pixel); tint(stations[i].wall = hex()); } // the browser's own bars match the lit wall
  }
  const tint = c => { root.style.setProperty('--wall', c); $('meta[name=theme-color]').content = c; };
  const clock = new T.Clock();
  const go = (i, smooth) => scrollTo({ top: (i + (i ? .7 : 0)) / N * max, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
  const fromHash = () => { const i = sections.findIndex(s => '#' + s.id === location.hash); if (i > 0) { go(i); read(); pS = p; } };

  const wait = ms => new Promise(f => setTimeout(f, ms)), sheet = $('#fonts');
  const fonts = new Promise(f => sheet.media === 'all' ? f() : sheet.addEventListener('load', f)).then(() => Promise.all([document.fonts.load('40px "Bagel Fat One"', '12'), document.fonts.load('17px Onest', 'ab')])).catch(() => {});
  (async () => {
    await Promise.race([fonts, wait(1500)]); size(); read(); pS = p; fromHash(); pump();
    await Promise.race([stations[clamp(Math.floor(p), 0, N - 1)].loading, wait(3000)]); await Promise.race([gl.compileAsync(scene, cam), wait(1500)]).catch(() => {});
    clock.getDelta(); popping.forEach(g => { g.born = performance.now() + 250; }); frame(performance.now()); root.classList.remove('boot'); gl.setAnimationLoop(frame); performance.mark('ready'); setTimeout(hold, 120);
    document.fonts.addEventListener('loadingdone', size);
  })().catch(e => { console.error(e); flat(); });
  addEventListener('scroll', () => { read(); seenAt = performance.now(); }, { passive: true });
  // browsers jump to a #link themselves, late and to the wrong height: put it right unless someone is already scrolling
  let used = false; for (const e of ['touchstart', 'wheel', 'keydown', 'pointerdown']) addEventListener(e, () => { used = true; }, { passive: true, once: true });
  const hold = () => { if (!used && !root.classList.contains('boot')) fromHash(); }; addEventListener('load', () => [0, 120, 500].forEach(d => setTimeout(hold, d)));
  if (touch) { // a swipe that ends between two stops glides on to the one it was heading for
    let held = false, began = 0, timer, from = 0, down = true;
    const settle = () => { if (!used || held || calm.matches || $('dialog[open]')) return; const i = Math.floor(p), t = p - i, to = t > .84 && i < N - 1 ? (down && i <= began ? i + 1.45 : i + .7) : i && t < .26 ? (down ? (i - 1 > began ? i - .3 : i + .45) : i < began ? i + .45 : i - .3) : null; if (to !== null) scrollTo({ top: to / N * max, behavior: 'smooth' }); };
    const later = () => { clearTimeout(timer); timer = setTimeout(settle, 170); };
    addEventListener('scroll', () => { if (Math.abs(scrollY - from) > 2) { down = scrollY > from; from = scrollY; } later(); }, { passive: true });
    addEventListener('touchstart', () => { if (!held) began = Math.floor(p); held = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, ev => { held = ev.touches.length > 0; later(); }, { passive: true });
  }
  // a phone's address bar sliding away is also a "resize": leave the page alone then, or the swipe gets cut short
  addEventListener('resize', () => { if (innerWidth === vw && $('.stage').clientHeight === vh) return; const keep = p; size(); scrollTo({ top: keep / N * max, behavior: 'instant' }); read(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !calm.matches) { mx = e.clientX / vw * 2 - 1; my = e.clientY / vh * 2 - 1; document.body.style.cursor = pick(e) ? 'pointer' : ''; } });
  document.addEventListener('visibilitychange', () => gl.setAnimationLoop(document.hidden || root.classList.contains('boot') ? null : frame));
  const ray = new T.Raycaster(), pick = e => { if (e.target.closest?.('a,button,.card,dialog')) return; ray.setFromCamera(new T.Vector2(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2), cam); return ray.intersectObjects(clicks.filter(o => { let g = o; while (g.parent !== world) g = g.parent; return g.visible; }))[0]?.object.act; };
  addEventListener('click', e => { const f = pick(e); if (f) f[0] === 'film' ? play(f[1]) : show(...f); const a = e.target.closest('a[href^="#"]'), menu = $('details'); if (menu.open && !e.target.closest('summary')) menu.open = false; if (a) { e.preventDefault(); history.replaceState(null, '', a.hash); go(sections.findIndex(s => '#' + s.id === a.hash), true); } });
  addEventListener('keydown', e => { if (e.key === 'Escape') $('details').open = false; });
  document.addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c && e.target.matches(':focus-visible')) go(cards.indexOf(c)); });
}

// ---- galleries: more of a project than the wall can hold ----
const img = (src, cap, href) => ({ src, cap, href }), GALLERY = {
  goodjob: ['Inside the Goodjob app', 'One app for both sides of a shift: the business that needs staff, and the person who wants the hours.', [2, 3, 4, 5, 6].map((n, i) => img(`assets/goodjob/store${n}.jpg`, ['A business sees every shift it posted and where each one stands.', 'Workers apply. Each shows a rating, a rate and shifts completed.', 'A worker sees the area, the hours, the pay and any bonus, then applies.', 'The business checks a profile and accepts it in one tap.', 'The worker’s home: next shift, route and earnings.'][i]))],
  werkly: ['Werkly ads', 'Ads for my own brand, in Tunisian Arabic, all AI-generated.', [img('assets/werkly/pros.mp4', '“Why do foreign crews always look professional?”'), img('assets/werkly/nails.mp4', 'Safety boots, against a bed of nails.'), img('assets/werkly/wood.mp4', '“Where did you get that outfit?”'), img('assets/werkly/trades.mp4', 'One outfit, every trade.'), img('assets/werkly/ad1.jpg', '“Clients see your workers before they see your work.”'), img('assets/werkly/ad3.jpg', 'Before and after: one team, one outfit.'), img('assets/werkly/ad2.jpg', '“Clients see you before they see the car.”'), img('assets/werkly/ad4.jpg', 'The full pack, from shoulder to shoe.')]],
  apps: ['Earlier apps', 'I also worked on Birre&Co for iOS and Android, built an Android social network for pets, and made a real-time health monitor for phone and smartwatch as my engineering capstone.', [img('assets/apps/vca1.jpg', 'myVCA, for pet owners. I rewrote it in Flutter at nventive.', 'https://apps.apple.com/us/app/myvca/id1172429469'), img('assets/apps/vca3.jpg', 'Booking a visit in myVCA.'), img('assets/apps/ret0.jpg', 'VCA Retriever+, for hospital teams. I led its redesign and new features.', 'https://apps.apple.com/us/app/vca-retriever/id6444053442'), img('assets/apps/ret3.jpg', 'A patient’s medical history in VCA Retriever+.'), img('assets/apps/inpowr0.jpg', 'inpowr, for well-being at work. New features and fixes at Logient.', 'https://apps.apple.com/ca/app/inpowr-self-management/id1308649724'), img('assets/apps/novo2.jpg', 'Être en santé, by Novo SST. New features and fixes at Logient.', 'https://apps.apple.com/ca/app/être-en-santé/id1517928108')]],
};
const wall = $('.gallery'), strip = $('.strip');
function show(k, at = 0) {
  const [title, text, items] = GALLERY[k]; $('h2', wall).textContent = title; $('p', wall).textContent = text;
  strip.replaceChildren(...items.map(o => { const f = document.createElement('figure'), c = document.createElement('figcaption'), v = o.src.endsWith('.mp4'), m = document.createElement(v ? 'video' : 'img'); if (v) Object.assign(m, { controls: true, playsInline: true, preload: 'none', poster: o.src.replace('.mp4', '.jpg') }); else m.alt = o.cap; m.src = o.src; if (v) { m.setAttribute('aria-label', o.cap); m.addEventListener('play', () => $$('video', strip).forEach(x => x !== m && x.pause())); } c.textContent = o.cap; if (o.href) { const a = Object.assign(document.createElement('a'), { href: o.href, target: '_blank', rel: 'noopener', textContent: 'App Store' }); c.append(' ', a); } f.append(m, c); return f; }));
  wall.showModal(); strip.scrollLeft = at ? strip.children[at].offsetLeft - strip.offsetLeft : 0;
}
$$('[data-gallery]').forEach(b => b.addEventListener('click', () => show(b.dataset.gallery)));
$('.close', wall).addEventListener('click', () => wall.close()); wall.addEventListener('click', e => { if (e.target === wall) wall.close(); }); wall.addEventListener('close', () => { if (!wall.open) strip.replaceChildren(); });

// ---- film player ----
const FILMS = { anber: ['Dar El Anber', 'A 49-second cartoon ad for a Tunisian amber shop, made for Ramadan. A mother says she wants no gift, so her son orders her amber beads. Then grandma wants hers.'], bulb: ['The Light Bulb', 'A one-minute 3D cartoon short. A small guide climbs inside a bulb to show why the classic one is really a heater.'], adam: ['Adam Hale', 'An invented presenter, 56, who gives practical advice on discipline into a microphone clipped to a wooden spoon. He does not exist.'], haqq: ['حق التربية', 'The first 45 seconds of a four-minute cartoon in Tunisian Darija. A father asks his son for 100 dinars a month, and keeps a ledger.'] };
const dlg = $('.player'), film = $('video', dlg);
function play(k) { $('h2', dlg).textContent = FILMS[k][0]; $('p', dlg).textContent = FILMS[k][1]; film.poster = `assets/${k}.jpg`; film.src = `assets/${k}.mp4`; dlg.showModal(); film.play().catch(() => {}); }
$$('[data-film]').forEach(b => b.addEventListener('click', () => play(b.dataset.film)));
$('.close', dlg).addEventListener('click', () => dlg.close()); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('close', () => { film.pause(); film.removeAttribute('src'); film.load(); });
