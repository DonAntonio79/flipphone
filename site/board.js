// König K.O. – 2D-Brett von oben mit Anime-Effekten (Canvas)
const Board = (() => {
  const PI = Math.PI, FONT = '"Lilita One",system-ui,sans-serif', rand = (a, b) => a + Math.random() * (b - a), pickOf = L => L[Math.floor(Math.random() * L.length)];
  const BOARDS = {
    turnier: { n: 'Turnier', cost: 0, l: '#f0ead2', d: '#6f9a5b' }, walnuss: { n: 'Walnuss', cost: 60, l: '#f0d9b5', d: '#a8744d' },
    ozean: { n: 'Ozean', cost: 80, l: '#e4eef2', d: '#5b8fb0' }, kirsche: { n: 'Kirschblüte', cost: 120, l: '#fff0f3', d: '#e07a9a' }, vulkan: { n: 'Vulkan', cost: 150, l: '#e8b48a', d: '#5b2f2a' }
  };
  let cv, g, dpr = 1, W = 0, H = 0, X = 0, Y = 0, S = 40, flip = false, set = 'klassik', brd = 'turnier', cb = {}, bg = null, st = null, vis = null, marks = [], prev = [], dirty = true;
  const units = new Map(), spr = {}, tw = [], fx = [], pt = [], ghosts = [];
  let clock = 0, speed = 1, freeze = 0, shake = 0, busy = 0, flash = null, lines = null, dim = 0, cam = { z: 1, x: 4, y: 4 }, rew = 0, live = true;
  const col = q => (flip ? 7 - (q & 7) : q & 7), rw = q => (flip ? q >> 3 : 7 - (q >> 3));
  const P = q => ({ x: col(q) + .5, y: rw(q) + .5 }); // Feldmitte in Brettkoordinaten
  const px = v => X + v * S, py = v => Y + v * S;

  // ---------- Bilder ----------
  function sprite(t, c, z) {
    const k = t + c + (z ? 'z' : ''); if (spr[k]) return spr[k];
    const o = spr[k] = { ok: false }, im = new Image();
    im.onload = () => { const n = Math.ceil(S * dpr * 1.5); const mk = f => { const e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'); f(x, n); return e; }; o.img = mk((x, n) => x.drawImage(im, 0, 0, n, n)); const sil = f => mk((x, n) => { x.drawImage(im, 0, 0, n, n); x.globalCompositeOperation = 'source-in'; x.fillStyle = f; x.fillRect(0, 0, n, n); }); o.white = sil('#fff'); o.shade = sil('#000'); o.blue = sil('#7fd4ff'); o.ok = true; dirty = true; };
    im.src = Art.url(Art.pieceSvg(t, c, set, z)); return o;
  }
  const load = () => { for (const k in spr) delete spr[k]; for (const c of [0, 1]) { for (const t of 'prnbqkh') sprite(t, c, false); sprite('p', c, true); } };
  function paintBoard() {
    const B = BOARDS[brd], n = Math.round(S * 8 * dpr), s = n / 8; bg = document.createElement('canvas'); bg.width = bg.height = n; const x = bg.getContext('2d');
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { x.fillStyle = (r + c) % 2 ? B.d : B.l; x.fillRect(Math.floor(c * s), Math.floor(r * s), Math.ceil(s), Math.ceil(s)); }
    x.font = `800 ${s * .21}px Nunito,system-ui`; x.textBaseline = 'alphabetic';
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? B.l : B.d; x.textAlign = 'left'; x.fillText(String(flip ? i + 1 : 8 - i), s * .05, i * s + s * .23); x.fillStyle = i % 2 ? B.d : B.l; x.textAlign = 'right'; x.fillText('abcdefgh'[flip ? 7 - i : i], (i + 1) * s - s * .05, n - s * .07); }
    dirty = true;
  }

  // ---------- Animation ----------
  const E = { l: t => t, io: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, o: t => 1 - (1 - t) ** 3, i: t => t * t * t, b: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, el: t => t >= 1 ? 1 : 1 - Math.cos(t * 14) * Math.exp(-6 * t) };
  const tween = (d, f, e = 'io') => new Promise(r => tw.push({ t: 0, d: d / 1000, f, e: E[e], r }));
  const wait = d => tween(d, () => {}, 'l');
  const mv = (u, to, d, e = 'io', h = 0) => { const a = u.x, b = u.y; return tween(d, t => { u.x = a + (to.x - a) * t; u.y = b + (to.y - b) * t; u.h = Math.sin(PI * Math.min(1, Math.max(0, t))) * h; }, e); };
  const squash = (u, k = .3, d = 240) => tween(d, t => { const v = Math.sin(t * PI) * k; u.sx = 1 + v; u.sy = 1 - v; }, 'o').then(() => { u.sx = u.sy = 1; });
  function word(q, txt, c = '#ffd83d', o = {}) { // Comic-Wort
    const p = q.x !== undefined ? q : P(q), w = { k: 'word', x: Math.min(7, Math.max(1, p.x)), y: Math.max(.4, p.y + (o.dy === undefined ? -.7 : o.dy)), txt, c, z: 0, a: 1, r: o.r === undefined ? rand(-.2, .2) : o.r, s: o.s || .62, st: o.star };
    fx.push(w); const y = w.y; tween(170, t => { w.z = t; }, 'b').then(() => tween(o.d || 520, t => { w.y = y - t * .35; w.a = t > .6 ? (1 - t) / .4 : 1; }, 'l')).then(() => rm(w));
  }
  const rm = o => { const i = fx.indexOf(o); if (i >= 0) fx.splice(i, 1); };
  const put = (o, d, f, e = 'l') => { f(o, 0); fx.push(o); return tween(d, t => f(o, t), e).then(() => rm(o)); };
  const ring = (p, c, r = 1.4, d = 380, w = .12) => put({ k: 'ring', x: p.x, y: p.y, c, w }, d, (o, t) => { o.r = r * t; o.a = 1 - t; o.w = w * (1 - t) + .01; }, 'o');
  const glow = (p, c, r = 1, d = 260) => put({ k: 'glow', x: p.x, y: p.y, c }, d, (o, t) => { o.r = r * (.4 + .6 * t); o.a = 1 - t * t; }, 'o');
  const slash = (p, a, c = '#fff', l = 2.6, d = 220) => put({ k: 'slash', x: p.x, y: p.y, ang: a, c }, d, (o, t) => { o.l = l * Math.min(1, t * 2.4); o.w = .22 * (1 - t); o.a = 1 - t * t; }, 'l');
  const crack = p => { const L = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 2 * PI + rand(-.3, .3); return [a, rand(.35, .75), rand(-.3, .3)]; }); put({ k: 'crack', x: p.x, y: p.y, L }, 900, (o, t) => { o.a = 1 - t; }); };
  function burst(p, cs, n, v, o = {}) {
    cs = [].concat(cs);
    for (let i = 0; i < n; i++) { if (pt.length > 520) pt.shift(); const a = o.a === undefined ? rand(0, 2 * PI) : o.a + rand(-(o.sp || .5), o.sp || .5), s = v * rand(.35, 1.15); pt.push({ x: p.x + rand(-1, 1) * (o.r || .1), y: p.y + rand(-1, 1) * (o.r || .1), vx: Math.cos(a) * s, vy: Math.sin(a) * s + (o.vy || 0), g: o.g === undefined ? 6 : o.g, dr: o.dr || .97, s: (o.s || .11) * rand(.5, 1.3), l: 0, m: (o.life || .6) * rand(.6, 1.3), c: pickOf(cs), k: o.k || 'sq', r: rand(0, 6), w: rand(-9, 9) }); }
  }
  const smoke = (p, n = 8, c = ['#ffffff', '#d8d2c4'], o = {}) => burst(p, c, n, 1.6, { k: 'dot', g: -.4, s: .2, life: .45, dr: .9, ...o });
  const quake = v => { shake = Math.max(shake, v); };
  const hold = d => { freeze = Math.max(freeze, d / 1000); };
  const zoom = (p, z, d = 260) => { const a = { ...cam }; return tween(d, t => { cam.z = a.z + (z - a.z) * t; cam.x = a.x + ((p ? p.x : 4) - a.x) * t; cam.y = a.y + ((p ? p.y : 4) - a.y) * t; }, 'o'); };
  const speedlines = (p, c = '#fff', d = 420) => { lines = { x: p.x, y: p.y, c, a: 1, sd: Math.random() * 99 }; const L = lines; tween(d, t => { L.a = 1 - t; }, 'l').then(() => { if (lines === L) lines = null; }); };
  const screen = (c, a = .8, d = 260) => { flash = { c, a }; const f = flash; tween(d, t => { f.a = a * (1 - t); }, 'o').then(() => { if (flash === f) flash = null; }); };
  const ghost = (u, o = {}) => ghosts.push({ t: u.t, c: u.c, z: u.z, x: u.x, y: u.y - (u.h || 0) * .45, sx: u.sx * (1 + (u.h || 0) * .3), sy: u.sy * (1 + (u.h || 0) * .3), r: u.r, a: o.a || .55, l: 0, m: o.m || .3, tint: o.tint || 'blue' });
  const sfx = k => cb.sfx && cb.sfx(k), say = (k, p) => cb.say && cb.say(k, p);

  // ---------- Bewegungen je Figur ----------
  const COL = { p: '#ffe08a', n: '#ff9d3b', b: '#7fd4ff', r: '#ff6b4a', q: '#ff7ae0', k: '#ffd83d', h: '#fff3c4' };
  async function dash(u, to, stop) { // stop: Abstand vor dem Ziel (beim Schlagen)
    const a = { x: u.x, y: u.y }, dx = to.x - a.x, dy = to.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, ang = Math.atan2(dy, dx), end = { x: to.x - ux * (stop || 0), y: to.y - uy * (stop || 0) }, y = u.ch ? 'h' : u.t; u.top = 5;
    if (y === 'p') { sfx('hop'); await tween(70, t => { u.sy = 1 - .25 * t; u.sx = 1 + .2 * t; }); smoke({ x: a.x, y: a.y + .35 }, 5); u.sx = .85; u.sy = 1.2; await mv(u, end, 130 + L * 40, 'io', .7); u.sx = u.sy = 1; if (!stop) { sfx('tap'); smoke({ x: to.x, y: to.y + .35 }, 6); squash(u, .22, 200); } }
    else if (y === 'n') { sfx('neigh'); await tween(110, t => { u.sy = 1 - .35 * t; u.sx = 1 + .3 * t; }); burst({ x: a.x, y: a.y + .3 }, ['#c9b48a', '#fff'], 10, 3, { a: -PI / 2, sp: 1.2 }); u.sx = .85; u.sy = 1.25; await Promise.all([mv(u, stop ? to : end, 330, 'io', 2.3), tween(330, t => { u.r = Math.sin(t * PI) * .35 * Math.sign(dx || 1); if (Math.random() < .5) ghost(u, { tint: 'blue', a: .3 }); })]); u.r = 0; u.sx = u.sy = 1; if (!stop) slam(u, to); }
    else if (y === 'b') { sfx('charge'); await tween(150, t => { u.x = a.x - ux * .22 * t; u.y = a.y - uy * .22 * t; u.sx = 1 - .18 * t; u.sy = 1 + .12 * t; }, 'o'); burst(a, ['#7fd4ff', '#fff'], 9, 4, { a: ang + PI, sp: .6, g: 0, life: .35 }); sfx('whoosh'); if (L > 1.6) word({ x: a.x + dx * .45, y: a.y + dy * .45 }, 'WUSCH!', '#7fd4ff', { r: Math.atan(dy / (dx || .01)) * .6, s: .6, dy: -.1 }); const b = { k: 'beam', x: a.x, y: a.y, x2: a.x, y2: a.y, c: '#7fd4ff', w: .34, a: .9 }; fx.push(b); u.r = Math.sign(dx) * .5; await tween(70 + L * 22, t => { u.x = a.x + (end.x - a.x) * t; u.y = a.y + (end.y - a.y) * t; b.x2 = u.x; b.y2 = u.y; ghost(u, { m: .34 }); }, 'l'); tween(300, t => { b.a = .9 * (1 - t); b.w = .34 * (1 - t); }).then(() => rm(b)); if (!stop) { burst(to, ['#7fd4ff', '#fff'], 12, 5, { a: ang, sp: .7, g: 0, life: .3 }); tween(170, t => { u.r = Math.sign(dx) * .5 * (1 - t); }, 'b'); squash(u, -.18, 220); } else u.r = 0; }
    else if (y === 'r') { sfx('engine'); await tween(170, t => { u.x = a.x + rand(-.04, .04) - ux * .15 * t; u.y = a.y + rand(-.04, .04) - uy * .15 * t; if (Math.random() < .5) smoke({ x: a.x, y: a.y + .3 }, 1); }); quake(.05); await tween(110 + L * 38, t => { u.x = a.x + (end.x - a.x) * t; u.y = a.y + (end.y - a.y) * t; u.sx = 1 + Math.abs(ux) * .22; u.sy = 1 + Math.abs(uy) * .22; quake(.04); burst({ x: u.x - ux * .3, y: u.y - uy * .3 + .3 }, ['#ffb13b', '#ff6b4a', '#8a8578'], 2, 2.4, { a: ang + PI, sp: .7, life: .35 }); ghost(u, { tint: 'white', a: .25, m: .18 }); }, 'i'); u.sx = u.sy = 1; if (!stop) { sfx('stomp'); quake(.12); smoke({ x: to.x + ux * .3, y: to.y + uy * .3 + .2 }, 9); squash(u, .25, 260); } }
    else if (y === 'q') { sfx('magic'); burst(u, ['#ff7ae0', '#fff', '#ffd83d'], 14, 3, { k: 'star', g: 0, life: .5 }); await tween(120, t => { u.sx = 1 - t * .85; u.sy = 1 + t * .5; }, 'i'); const nx = -uy, ny = ux; await tween(150 + L * 26, t => { const w = Math.sin(t * PI * 2) * .35 * Math.min(1, L / 3); u.x = a.x + (end.x - a.x) * t + nx * w; u.y = a.y + (end.y - a.y) * t + ny * w; u.sx = Math.max(.2, Math.abs(Math.cos(t * PI * 4))); u.sy = 1.1; ghost(u, { a: .45, m: .4, tint: 'white' }); burst(u, ['#ff7ae0', '#ffd83d', '#fff'], 1, 1, { k: 'star', g: 1, life: .6 }); }, 'l'); u.sx = u.sy = 1; if (!stop) { ring(to, '#ff7ae0', 1.1); sfx('ding'); squash(u, -.2, 220); } }
    else if (y === 'k') { for (let i = 1; i <= 2; i++) { sfx('step'); await mv(u, { x: a.x + (end.x - a.x) * i / 2, y: a.y + (end.y - a.y) * i / 2 }, 120, 'io', .35); quake(.05); smoke({ x: u.x, y: u.y + .35 }, 4); } squash(u, .15, 180); }
    else { for (let i = 1; i <= 3; i++) { sfx('cluck'); burst(u, '#fff', 3, 2, { k: 'feather', g: 1, life: .8 }); await mv(u, { x: a.x + dx * i / 3, y: a.y + dy * i / 3 }, 110, 'io', .5); } }
    if (!stop) { u.x = to.x; u.y = to.y; } u.h = 0; u.top = 0;
  }
  function slam(u, p) { sfx('stomp'); quake(.16); ring(p, '#fff', 1.3); crack(p); smoke({ x: p.x, y: p.y + .25 }, 12, ['#fff', '#cfc2a4']); squash(u, .4, 300); }

  // ---------- Treffer ----------
  const BAM = ['ZACK!', 'BAMM!', 'KAWUMM!', 'PENG!', 'ZONK!', 'RUMMS!', 'KRACH!'];
  function shards(v, dir, n = 2) { // Figur in Stücke
    const cut = rand(-.5, .5);
    for (let i = 0; i < n; i++) { const k = i ? 1 : -1; const o = { k: 'half', u: { ...v }, side: k, cut, x: v.x, y: v.y, r: 0, a: 1 }; const vx = dir.x * 2.2 + k * dir.y * 1.6 + rand(-.4, .4), vy = dir.y * 2.2 - k * dir.x * 1.6 - 1.4; put(o, 620, (o, t) => { o.x = v.x + vx * t; o.y = v.y + vy * t + 3.4 * t * t; o.r = k * 4 * t; o.a = t > .7 ? (1 - t) / .3 : 1; }); }
  }
  const away = (v, dir, d = 620) => { const o = { k: 'solo', u: { ...v, r: 0 }, x: v.x, y: v.y, r: 0, a: 1, z: 1 }; put(o, d, (o, t) => { o.x = v.x + dir.x * 8 * t; o.y = v.y + dir.y * 8 * t - Math.sin(t * PI) * 1.2; o.r = 17 * t; o.z = 1 + t * 1.6; o.a = t > .75 ? (1 - t) / .25 : 1; }); };
  const tone = v => { const s = Art.SETS[set][v.c ? 'b' : 'w']; return [s[0], s[1], s[2]]; };
  function drop(v) { units.delete(v.id); }
  async function strike(a, v, at, dir) {
    const y = a.t, p = { ...at }; v.fl = 1; sfx('hit'); word(p, pickOf(BAM), '#ffd83d', { star: 1, s: .55, dy: at.y < 1.5 ? 1.05 : -1.05 }); speedlines(p, '#fff', 380); quake(.2); screen('#fff', .35, 140); glow(p, '#fff', 1.4, 200); hold(95); await wait(30);
    burst(p, tone(v), 22, 6, { life: .7, s: .14 });
    if (y === 'b') { slash(p, Math.atan2(dir.y, dir.x), '#7fd4ff', 3.4); sfx('slash'); shards(v, dir); }
    else if (y === 'n') { crack(p); ring(p, '#fff', 1.7); const o = { k: 'solo', u: { ...v }, x: v.x, y: v.y, r: 0, a: 1, z: 1, fy: .12 }; put(o, 420, (o, t) => { o.fy = .12; o.z = 1.3; o.a = 1 - t; }); }
    else if (y === 'r') { sfx('boom'); burst(p, ['#ffb13b', '#ff6b4a', '#fff'], 22, 7, { a: Math.atan2(dir.y, dir.x), sp: .8, life: .5 }); away(v, dir); }
    else if (y === 'q') { for (let i = 0; i < 3; i++) slash(p, rand(0, PI), pickOf(['#ff7ae0', '#fff']), 2.6, 260); sfx('slash'); burst(p, ['#ff7ae0', '#ffd83d', '#fff'], 24, 5, { k: 'star', g: 2 }); shards(v, dir); }
    else if (y === 'k') { sfx('boom'); ring(p, '#ffd83d', 2.2, 500); away(v, dir, 700); }
    else away(v, dir);
    drop(v);
  }
  async function capture(e) {
    const a = units.get(e.id), v = units.get(e.v); if (!a) return; const at = P(e.at), to = P(e.to); if (!v) return dash(a, to);
    const d = { x: at.x - a.x, y: at.y - a.y }, L = Math.hypot(d.x, d.y) || 1, dir = { x: d.x / L, y: d.y / L }; a.top = 6;
    zoom({ x: at.x * .3 + 2.8, y: at.y * .3 + 2.8 }, 1.13, 260); await dash(a, at, .42); a.top = 6;
    if (a.t === 'n') { a.x = at.x; a.y = at.y; }
    await strike(a, v, at, dir); await mv(a, to, 110, 'o'); if (a.t === 'n') squash(a, .4, 260); else squash(a, .2, 220); a.top = 0; zoom(null, 1, 300);
    kills = clock - lastKill < 9 && lastSide === a.c ? kills + 1 : 1; lastKill = clock; lastSide = a.c;
    if (e.vt === 'q') say('sag_dame', 2); else if (kills >= 3) say('sag_serie', 1); else if (Math.random() < .3) say(pickOf(['sag_weg', 'sag_zack']), 0);
    await wait(120);
  }
  let kills = 0, lastKill = -99, lastSide = 0;
  function remove(e) { const v = units.get(e.id); if (!v) return; const p = { x: v.x, y: v.y }; v.fl = 1; burst(p, tone(v), 20, 6, { life: .7, s: .13 }); glow(p, '#fff', 1.1); if (e.how === 'lava') { sfx('burn'); burst(p, ['#ff6b1a', '#ffd83d', '#3a1a10'], 22, 3, { vy: -2, g: -2, life: .8 }); } else if (e.how === 'pfeil') shards(v, { x: 0, y: .4 }); else { const a = rand(0, 2 * PI); away(v, { x: Math.cos(a), y: Math.sin(a) }); } drop(v); }

  // ---------- Fähigkeiten ----------
  const dimTo = (v, d = 200) => { const a = dim; return tween(d, t => { dim = a + (v - a) * t; }); };
  const CAST = {
    async sheriff(e, R) {
      const A = P(e.ar[0]), Z = P(e.ar[e.ar.length - 1]), s = R.find(x => x.e === 'shot'), hitQ = s && s.q >= 0 ? P(s.q) : Z, dx = Z.x - A.x, dy = Z.y - A.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, from = { x: A.x - ux * .8, y: A.y - uy * .8 };
      const ln = { k: 'dash', x: from.x, y: from.y, x2: Z.x + ux, y2: Z.y + uy, c: '#ff3b30', a: 1, w: .07 }; fx.push(ln); sfx('cock'); await dimTo(.45); await wait(330);
      word(from, 'PENG!', '#ffd83d', { star: 1, s: .85, dy: 0 }); sfx('shot'); quake(.25); screen('#ffe9a0', .6, 160); burst(from, ['#ffd83d', '#ff8a2b', '#fff'], 22, 8, { a: Math.atan2(uy, ux), sp: .4, g: 0, life: .3 }); rm(ln);
      const b = { k: 'beam', x: from.x, y: from.y, x2: from.x, y2: from.y, c: '#ffd83d', w: .22, a: 1 }; fx.push(b); const D = Math.hypot(hitQ.x - from.x, hitQ.y - from.y);
      await tween(60 + D * 16, t => { b.x2 = from.x + (hitQ.x - from.x) * t; b.y2 = from.y + (hitQ.y - from.y) * t; }, 'l'); tween(260, t => { b.a = 1 - t; }).then(() => rm(b));
      if (s && s.q >= 0) { sfx('hit'); hold(110); speedlines(hitQ); quake(.22); word(hitQ, 'TREFFER!', '#ff5a3c', { star: 1, dy: hitQ.y < 1.5 ? 1.1 : -1.1 }); } else { word(hitQ, 'Daneben!', '#fff'); sfx('miss'); } dimTo(0);
    },
    async alchemist(e) {
      const c = P(e.a), a = { x: 4, y: e.c === (flip ? 1 : 0) ? 8.6 : -.6 }, o = { k: 'flask', x: a.x, y: a.y, r: 0 }; sfx('toss'); await put(o, 460, (o, t) => { o.x = a.x + (c.x - a.x) * t; o.y = a.y + (c.y - a.y) * t - Math.sin(t * PI) * 2.4; o.r = t * 14; o.z = 1 + Math.sin(t * PI); });
      sfx('glass'); sfx('boom'); quake(.22); screen('#a6ff7a', .5, 260); word(c, 'PUFF!', '#8dff5a', { star: 1, s: .85 }); for (const q of e.ar) { const p = P(q); smoke(p, 9, ['#8dff5a', '#d5ffc0', '#4fb52a'], { s: .3, life: .8 }); glow(p, '#8dff5a', .9, 420); } await wait(280);
    },
    async portal(e, R) {
      const a = P(e.a), b = P(e.b), s = R.find(x => x.e === 'swap'); await dimTo(.4); sfx('portal'); const A = { k: 'portal', x: a.x, y: a.y, c: '#25b7e8', r: 0 }, B = { k: 'portal', x: b.x, y: b.y, c: '#ff8a2b', r: 0 }; fx.push(A, B); await tween(260, t => { A.r = B.r = .62 * t; }, 'b'); const x = s && units.get(s.x), y = s && units.get(s.y);
      const suck = u => u && tween(300, t => { u.r = t * 9; u.sx = u.sy = 1 - t * .98; }, 'i'); await Promise.all([suck(x), suck(y)]); if (x) { x.x = b.x; x.y = b.y; } if (y) { y.x = a.x; y.y = a.y; } sfx('portal'); bolt(a, b, '#c9f3ff'); const pop = u => u && tween(320, t => { u.r = (1 - t) * 6; u.sx = u.sy = t; }, 'b'); word({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 'SWUPP!', '#7fdcf7', { s: .8 }); await Promise.all([pop(x), pop(y)]); for (const u of [x, y]) if (u) { u.r = 0; u.sx = u.sy = 1; } burst(a, ['#25b7e8', '#fff'], 16, 5, { g: 0 }); burst(b, ['#ff8a2b', '#fff'], 16, 5, { g: 0 }); rm(A); rm(B); dimTo(0);
    },
    async schild(e, R) {
      const p = P(e.a), u = [...units.values()].find(u => Math.hypot(u.x - p.x, u.y - p.y) < .3), o = { k: 'shield', x: p.x, y: p.y - 4, z: 2.2, a: 1 }; fx.push(o); sfx('charge'); await tween(330, t => { o.y = p.y - 4 * (1 - t); o.z = 2.2 - .9 * t; }, 'i'); sfx('clang'); sfx('boom'); quake(.32); hold(110); screen('#ffe9a0', .55, 220); crack(p); word(p, 'KLONG!', '#ffd83d', { star: 1, s: .95 }); ring(p, '#ffd83d', 2.4, 520, .3); ring(p, '#fff', 1.8, 380, .16); if (u) squash(u, .3);
      await Promise.all(R.filter(x => x.e === 'push').map(x => { const v = units.get(x.id); if (!v) return; const t = P(x.t); burst(v, '#fff', 6, 3); return mv(v, t, 300, 'o', .8).then(() => { smoke({ x: t.x, y: t.y + .3 }, 5); }); })); tween(260, t => { o.a = 1 - t; o.z = 1.3 + t; }).then(() => rm(o));
    },
    async spaeher(e, R) {
      const c = P(e.a), o = { k: 'aim', x: c.x, y: c.y, r: 3.4, a: 1 }; fx.push(o); await dimTo(.35); sfx('lock'); await tween(330, t => { o.r = 3.4 - 1.8 * t; o.rot = t * 1.6; }, 'o'); const L = (R.find(x => x.e === 'arrows') || { l: [] }).l, K = R.filter(x => x.q !== undefined);
      for (const q of L) { const p = P(q), from = { x: p.x + 2.4, y: p.y - 7 }; const a = { k: 'arrow', x: from.x, y: from.y, ang: Math.atan2(7, -2.4) }; sfx('arrow'); await put(a, 150, (a, t) => { a.x = from.x + (p.x - from.x) * t; a.y = from.y + (p.y - from.y) * t; }, 'i'); quake(.12); const h = K.find(x => x.q === q); if (h) { sfx('hit'); word(p, 'ZACK!', '#ff5a3c', { star: 1 }); hold(60); if (h.e === 'kill') { remove(h); h.done = 1; } } else { sfx('tap'); burst(p, ['#8a5a2c', '#efe6cf'], 8, 3); } put({ k: 'arrow', x: p.x, y: p.y, ang: Math.atan2(7, -2.4), stuck: 1, a: 1 }, 900, (o, t) => { o.a = 1 - t; }); await wait(90); }
      rm(o); dimTo(0);
    },
    async katapult(e, R) {
      const f = R.find(x => x.e === 'fly'), u = f && units.get(f.id); if (!u) return; const t = P(f.t); u.top = 9; sfx('charge'); await tween(260, k => { u.sy = 1 - .45 * k; u.sx = 1 + .35 * k; }); sfx('launch'); burst(u, ['#fff', '#ffb13b'], 20, 6, { a: PI / 2, sp: 1 }); u.sx = .8; u.sy = 1.3; const a = { x: u.x, y: u.y }; const m = { k: 'mark', x: t.x, y: t.y, r: 1, a: 1 }; fx.push(m);
      await tween(720, k => { u.x = a.x + (t.x - a.x) * k; u.y = a.y + (t.y - a.y) * k; u.h = Math.sin(k * PI) * 5.5; u.r = k * 12.56; if (Math.random() < .6) ghost(u, { a: .3, tint: 'white' }); m.r = 1 - k * .4; }, 'l'); rm(m); u.r = 0; u.h = 0; u.sx = u.sy = 1; u.top = 0; const K = R.find(x => x.e === 'kill'); if (K) { remove(K); K.done = 1; }
      hold(120); slam(u, t); sfx('boom'); quake(.4); screen('#fff', .5, 220); word(t, 'EINSCHLAG!', '#ff8a2b', { star: 1, s: .7, dy: -1.3 }); speedlines(t); ring(t, '#ff8a2b', 2.2, 520, .26); burst(t, ['#8a8578', '#c9b48a', '#ffb13b'], 30, 7, { life: .8, s: .16 }); await wait(260);
    },
    async nekro(e, R) {
      await dimTo(.6, 300); sfx('ghost'); screen('#5cff3a', .25, 500); for (const x of R.filter(x => x.e === 'zombie')) { const p = P(x.q); burst(p, ['#8dff5a', '#2a1440'], 22, 2, { vy: -2, g: -2, life: .9, r: .4 }); crack(p); const u = mk(x.id, 'p', e.c, true, p); u.sy = .01; u.top = 8; x.done = 1; sfx('grunt'); tween(520, t => { u.sy = Math.max(.01, t); u.y = p.y + .4 * (1 - t); u.r = Math.sin(t * 20) * .16 * (1 - t); }, 'o').then(() => { u.r = 0; u.y = p.y; u.sy = 1; }); word(p, 'BRAINS!', '#8dff5a', { s: .5 }); await wait(300); } await wait(320); dimTo(0);
    },
    async duell(e, R) {
      const d = R.find(x => x.e === 'duel'), a = [...units.values()].find(u => near(u, P(e.a))), b = [...units.values()].find(u => near(u, P(e.b))); if (!a || !b) return; const A = { x: a.x, y: a.y }, B = { x: b.x, y: b.y }, M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; a.top = b.top = 8; await dimTo(.6); zoom({ x: M.x * .5 + 2, y: M.y * .5 + 2 }, 1.25); word(M, 'EN GARDE!', '#fff', { s: .7 }); await wait(420);
      for (let i = 0; i < 3; i++) { mv(a, { x: M.x - .32, y: M.y }, 90, 'i'); await mv(b, { x: M.x + .32, y: M.y }, 90, 'i'); sfx('clash'); quake(.12); burst(M, ['#ffd83d', '#fff'], 14, 6, { g: 2, life: .35 }); slash(M, rand(0, PI), '#fff', 1.6, 160); mv(a, { x: M.x - .75, y: M.y + rand(-.2, .2) }, 130, 'o'); await mv(b, { x: M.x + .75, y: M.y + rand(-.2, .2) }, 130, 'o'); }
      await wait(120); hold(140); sfx('slash'); const w = d.win ? a : b, l = d.win ? b : a, wp = { x: l.x, y: l.y }; slash(wp, -.5, '#ff5a3c', 4, 340); await mv(w, { x: l.x + (l.x - w.x) * .8, y: l.y }, 80, 'l'); screen('#fff', .6, 200); speedlines(wp); word(wp, d.win ? 'TOUCHÉ!' : 'PATZER!', d.win ? '#ffd83d' : '#ff5a3c', { star: 1, s: .75, dy: -1.2 }); const K = R.find(x => x.e === 'kill'); if (K) { const v = units.get(K.id); sfx('hit'); shards(v, { x: Math.sign(l.x - w.x) || 1, y: 0 }); burst(wp, tone(v), 22, 6); drop(v); K.done = 1; } await wait(260); zoom(null, 1); await Promise.all([mv(a, A, 220, 'o'), units.has(b.id) ? mv(b, B, 220, 'o') : 0]); a.top = b.top = 0; dimTo(0);
    },
    async taktiker(e) { sfx('alarm'); screen('#ff3b30', .35, 500); for (const u of units.values()) if (u.c === e.c) { put({ k: 'aim', x: u.x, y: u.y, r: .5, a: 1 }, 620, (o, t) => { o.r = .9 - .45 * Math.min(1, t * 2); o.a = 1 - t; o.rot = t * 2; }); squash(u, -.15, 300); } word({ x: 4, y: 4 }, 'ZWEI ZÜGE!', '#ffd83d', { star: 1, s: .8, dy: 0, d: 600 }); await wait(620); },
    async pharao(e, R, s1) { sfx('rewind'); await dimTo(.3); rew = 1; const spin = { k: 'clock', x: 4, y: 4, a: 1, r: 0 }; fx.push(spin); word({ x: 4, y: 4 }, (e.n || 3) + (e.n === 1 ? ' RUNDE' : ' RUNDEN') + ' ZURÜCK!', '#ffd83d', { s: .8, dy: 2.3, d: 1100, r: 0 }); tween(1300, t => { spin.r = -t * 30; }, 'io').then(() => rm(spin)); for (const s of s1.back || []) { await sync(s, true, null, 230); sfx('tick'); burst({ x: rand(1, 7), y: rand(1, 7) }, ['#ffd83d', '#f2c14b'], 10, 2, { g: -1 }); } await wait(150); rew = 0; screen('#ffe9a0', .8, 400); dimTo(0); }
  };
  const near = (u, p) => Math.hypot(u.x - p.x, u.y - p.y) < .3;
  function bolt(a, b, c) { const L = [a]; for (let i = 1; i < 8; i++) L.push({ x: a.x + (b.x - a.x) * i / 8 + rand(-.25, .25), y: a.y + (b.y - a.y) * i / 8 + rand(-.25, .25) }); L.push(b); put({ k: 'bolt', L, c }, 320, (o, t) => { o.a = 1 - t; }); }

  // ---------- Ablauf ----------
  function mk(id, t, c, z, p) { const u = { id, t, c, z, x: p.x, y: p.y, sx: 1, sy: 1, r: 0, h: 0, a: 1, pts: 0, st: 0, ch: 0, fl: 0, top: 0 }; units.set(id, u); return u; }
  async function play(s0, s1, evs, v) {
    busy++; marks = []; prev = []; dirty = true; const kq = c => P(s1.k[c]);
    try {
      for (const e of evs) {
        if (e.done) continue; const u = units.get(e.id);
        if (e.e === 'move') { if (u) await dash(u, P(e.t)); }
        else if (e.e === 'spend') { if (u) { u.pts = e.x; sfx('coin'); say('sag_doppel', 1); word(u, 'DOPPELZUG!', '#ffd83d', { s: .6 }); burst(u, '#ffd83d', 14, 4, { k: 'star', g: 0 }); await wait(140); } }
        else if (e.e === 'cap') await capture(e);
        else if (e.e === 'kill') remove(e);
        else if (e.e === 'point') { if (u) { u.pts = e.x; sfx('coin'); ring(u, '#ffd83d', .9, 340); word({ x: u.x + .3, y: u.y }, '+1', '#ffd83d', { s: .5 }); await wait(160); } }
        else if (e.e === 'castle') { if (u) await dash(u, P(e.t)); }
        else if (e.e === 'tele') { if (u) { sfx('portal'); await tween(170, t => { u.sx = u.sy = 1 - t; u.r = t * 7; }, 'i'); Object.assign(u, P(e.t)); await tween(200, t => { u.sx = u.sy = t; u.r = (1 - t) * 7; }, 'b'); u.r = 0; } }
        else if (e.e === 'promo') { if (u) { sfx('fanfare'); if (e.t === 'q') say('sag_aufstieg', 1); hold(80); screen('#fff3b0', .7, 380); u.t = e.t; put({ k: 'pillar', x: u.x, y: u.y, c: '#ffd83d' }, 700, (o, t) => { o.a = 1 - t; o.w = 1 - t * .5; }); burst(u, ['#ffd83d', '#fff'], 40, 6, { k: 'star', g: 1, life: 1 }); squash(u, -.4, 500); await wait(420); } }
        else if (e.e === 'check') { for (const q of e.by) { const a = P(q), k = P(e.q); put({ k: 'beam', x: a.x, y: a.y, x2: k.x, y2: k.y, c: '#ff3b30', w: .2, a: 1 }, 460, (o, t) => { o.a = 1 - t; o.w = .2 * (1 - t); }); } }
        else if (e.e === 'dmg') await damage(e, s1);
        else if (e.e === 'block') { sfx('clang'); say('sag_block', 1); const p = P(e.q); put({ k: 'shield', x: p.x, y: p.y, z: 1, a: 1 }, 700, (o, t) => { o.z = 1 + t * .8; o.a = 1 - t; }, 'o'); word(p, 'GEBLOCKT!', '#ffd83d', { star: 1 }); burst(p, ['#ffd83d', '#fff'], 24, 6); quake(.15); await wait(380); }
        else if (e.e === 'heal') { sfx('heal'); cb.hp && cb.hp(e.c, e.hp); const p = P(e.q); word(p, '+' + e.n + ' HP', '#6be05a'); burst(p, ['#6be05a', '#d5ffc0'], 20, 2, { vy: -2, g: -2, k: 'plus', life: .9, r: .4 }); await wait(280); }
        else if (e.e === 'stun') { if (u) { u.st = 1; sfx('stun'); word(u, 'BETÄUBT', '#ffe14d', { s: .42 }); } await wait(120); }
        else if (e.e === 'huhn') { if (u) { sfx('cluck'); burst(u, '#fff', 16, 4, { k: 'feather', g: 1.5, life: 1 }); u.ch = 1; squash(u, .4, 300); word(u, 'GACK!', '#fff', { s: .45 }); } await wait(90); }
        else if (e.e === 'bite') { if (u) { sfx('grunt'); say('sag_biss', 1); u.st = 1; word(u, 'HAPS!', '#8dff5a', { star: 1 }); burst(u, '#8dff5a', 16, 4); } await wait(260); }
        else if (e.e === 'abil') { if (cb.cut) await cb.cut(e.k, e.c); await CAST[e.k](e, evs, { back: e.k === 'pharao' ? s0.past.slice(s1.past.length + 1).reverse() : null }); }
        else if (e.e === 'push') { if (u) Object.assign(u, P(e.t)); }
        else if (e.e === 'crate') { const p = P(e.q); sfx('crate'); burst(p, ['#c98a45', '#8a5a2c', '#ffd83d'], 26, 5); word(p, ['EXTRA-ZÜGE!', 'HEILUNG!', 'FÄHIGKEIT BEREIT!', 'STINKBOMBE!'][e.g], e.g === 3 ? '#8dff5a' : '#ffd83d', { s: .55, d: 800 }); await wait(380); }
        else if (e.e === 'wall') { for (const q of e.l) { const p = P(q), o = { k: 'wall', x: p.x, y: p.y - 6 }; put(o, 230, (o, t) => { o.y = p.y - 6 * (1 - t); }, 'i').then(() => { s1.w[q] && (st = { ...st, w: st.w.map((w, i) => (i === q ? s1.w[q] : w)) }); sfx('stomp'); quake(.14); smoke({ x: p.x, y: p.y + .4 }, 8); }); await wait(110); } word(P(e.l[0]), 'RUMMS!', '#ff8a2b', { s: .6 }); await wait(280); }
        else if (e.e === 'unwall') { burst(P(e.q), ['#b5663f', '#8a4a2c'], 18, 4); sfx('crumble'); st = { ...st, w: st.w.map((w, i) => (i === e.q ? 0 : w)) }; }
        else if (e.e === 'boom') { say('sag_boom', 1); await wait(180); for (const q of e.l) { const p = P(q); sfx('boom'); quake(.3); screen('#ffd9a0', .4, 160); glow(p, '#ff8a2b', 1.7, 420); ring(p, '#fff', 1.5, 380, .2); burst(p, ['#ff6b1a', '#ffd83d', '#3a2a20'], 26, 7, { life: .8, s: .16 }); word(p, 'BUMM!', '#ff8a2b', { star: 1 }); const k = evs.find(x => x.e === 'kill' && x.q === q && x.how === 'bombe' && !x.done); if (k) { remove(k); k.done = 1; } st = { ...st, bm: st.bm.filter(b => b.q !== q) }; await wait(150); } }
        else if (e.e === 'flee') { if (u) { word(u, 'HEISS!', '#ff6b1a'); await mv(u, P(e.t), 320, 'o', 1.6); } }
        else if (e.e === 'warn') { sfx('alarm'); say('sag_' + e.t, 2); if (cb.banner) cb.banner(e.t, true); await wait(500); }
        else if (e.e === 'event') await event(e, s1);
        else if (e.e === 'skip') { say('sag_aus', 2); word({ x: 4, y: 4 }, 'AUSSETZEN!', '#ffe14d', { s: .9 }); await wait(700); }
      }
      await sync(s1, true, v);
      if (s1.over) await ending(s1);
    } finally { busy = Math.max(0, busy - 1); dirty = true; }
  }
  async function damage(e, s1) {
    const p = P(e.q), k = [...units.values()].find(u => u.t === 'k' && u.c === e.c), big = e.n >= 5; hold(big ? 150 : 90); sfx('hurt'); if (big) sfx('boom'); cb.hp && cb.hp(e.c, e.hp, e.n); quake(.12 + e.n * .03); screen('#ff1f1f', .22 + e.n * .05, 380); speedlines(p, '#ff5a4a', 520); zoom({ x: p.x * .35 + 2.6, y: p.y * .35 + 2.6 }, 1.08 + e.n * .02, 120).then(() => zoom(null, 1, 380));
    if (e.why === 'schach') { say(e.hp <= 5 ? 'sag_knapp' : pickOf(['sag_schach', 'sag_schach', 'sag_schach2', 'sag_schach3']), 2); word(p, 'SCHACH!', '#fff', { s: .7, dy: p.y < 2 ? 2.15 : -2.1, r: -.08, d: 760 }); } else if (cb.heroHit) cb.heroHit(1 - e.c, e.why);
    word(p, '−' + e.n + ' HP', '#ff3b30', { s: .95, dy: p.y < 2 ? 1.25 : -1.2, r: 0, star: 1, d: 850 }); burst(p, ['#ff3b30', '#ffb13b', '#fff'], 18 + e.n * 5, 6, { k: 'heart', life: .8, s: .17 });
    if (k) { k.fl = 1; tween(420, t => { k.r = Math.sin(t * 30) * .3 * (1 - t); k.fl = t < .3 ? 1 : 0; }).then(() => { k.r = 0; k.fl = 0; }); } await wait(640);
  }
  async function event(e, s1) {
    if (cb.banner) await cb.banner(e.t); if (e.t !== 'lava') say('sag_' + e.t, 2);
    if (e.t === 'bomben') { for (const q of e.l) { const p = P(q), o = { k: 'bomb', x: p.x, y: p.y - 8, n: 2 }; sfx('fall'); put(o, 260, (o, t) => { o.y = p.y - 8 * (1 - t); }, 'i').then(() => { sfx('tap'); quake(.05); st = { ...st, bm: st.bm.concat(s1.bm.filter(b => b.q === q)) }; }); await wait(110); } await wait(260); }
    else if (e.t === 'tausch') { sfx('magic'); const J = []; for (let i = 0; i < e.l.length; i += 2) { const a = P(e.l[i]), b = P(e.l[i + 1]), x = [...units.values()].find(u => near(u, a)), y = [...units.values()].find(u => near(u, b)); for (const [u, t] of [[x, b], [y, a]]) if (u) { u.top = 7; J.push(tween(620, k => { u.r = Math.sin(k * PI) * 6; if (Math.random() < .3) ghost(u); }), mv(u, t, 620, 'io', 2)); } } await Promise.all(J); for (const u of units.values()) { u.top = 0; u.r = 0; } }
    else if (e.t === 'lava') { sfx('burn'); quake(.3); screen('#ff6b1a', .5, 500); st = { ...st, w: s1.w.slice(), ev: null }; for (const q of e.l) burst(P(q), ['#ff6b1a', '#ffd83d'], 5, 3, { vy: -2, life: .7 }); await wait(420); }
    else if (e.t === 'dbl') { sfx('charge'); for (const u of units.values()) burst(u, '#ff3b30', 4, 2, { vy: -1.5, g: -2 }); word({ x: 4, y: 4 }, 'SCHADEN x2', '#ff3b30', { star: 1, s: 1.1, dy: 0, d: 800 }); await wait(620); }
    else if (e.t === 'kisten') { for (const q of e.l) { const p = P(q), o = { k: 'crate', x: p.x, y: p.y - 7, para: 1 }; put(o, 520, (o, t) => { o.y = p.y - 7 * (1 - t); }, 'o').then(() => { sfx('tap'); st = { ...st, cr: st.cr.concat(q) }; }); await wait(140); } await wait(520); }
    else if (e.t === 'huhn') { for (const q of e.l) { const p = P(q), u = [...units.values()].find(u => near(u, p)); sfx('cluck'); burst(p, '#fff', 16, 4, { k: 'feather', g: 1.5, life: 1 }); if (u) { u.ch = 1; squash(u, .4); } await wait(170); } }
    else if (e.t === 'frost') { sfx('ice'); screen('#bfeaff', .6, 500); for (const q of e.l) { const p = P(q); burst(p, ['#bfeaff', '#fff'], 5, 2, { k: 'star', g: 0, life: .8 }); put({ k: 'ice', x: p.x, y: p.y }, 1300, (o, t) => { o.a = 1 - t; }); } await wait(560); }
    else if (e.t === 'ufo') { for (let i = 0; i < e.l.length; i += 2) { const a = P(e.l[i]), b = P(e.l[i + 1]), u = [...units.values()].find(u => near(u, a)), o = { k: 'ufo', x: -2, y: a.y - 1.6, a: 1 }; fx.push(o); sfx('ufo'); await tween(330, t => { o.x = -2 + (a.x + 2) * t; }, 'o'); o.beam = 1; if (u) { u.top = 8; await tween(300, t => { u.y = a.y - 1.2 * t; u.sx = u.sy = 1 - .7 * t; u.r = t * 6; }); u.a = 0; } o.beam = 0; await tween(300, t => { o.x = a.x + (b.x - a.x) * t; o.y = a.y - 1.6 + (b.y - a.y) * t; }); o.beam = 1; if (u) { u.a = 1; u.x = b.x; await tween(260, t => { u.y = b.y - 1.2 * (1 - t); u.sx = u.sy = .3 + .7 * t; }); u.r = 0; u.top = 0; } o.beam = 0; tween(300, t => { o.x = b.x + 9 * t; o.y = b.y - 1.6 - 3 * t; }, 'i').then(() => rm(o)); } }
    else if (e.t === 'heil') await wait(150);
  }
  async function ending(s) {
    const w = s.over.w; if (w < 0) { say('sag_remis', 3); return wait(400); } const k = [...units.values()].find(u => u.t === 'k' && u.c === 1 - w); if (!k) return; const p = { x: k.x, y: k.y };
    if (s.over.by === 'rush') { say('sag_rush', 3); } else { say(s.over.by === 'matt' ? 'sag_matt' : 'sag_ko', 3); k.top = 9; zoom({ x: p.x * .7 + 1.2, y: p.y * .7 + 1.2 }, 1.5, 500); await dimTo(.65, 400); k.fl = 1; for (let i = 0; i < 6; i++) { slash(p, rand(0, PI), pickOf(['#fff', '#ff5a3c', '#ffd83d']), 3.4, 200); sfx('slash'); quake(.15); await wait(75); } hold(260); screen('#fff', 1, 500); sfx('boom'); sfx('ko'); speedlines(p, '#ffd83d', 1000); word(p, s.over.by === 'matt' ? 'MATT!' : 'K.O.!', '#ff3b30', { star: 1, s: 1.8, dy: -.2, r: -.1, d: 1200 }); burst(p, ['#ffd83d', '#ff3b30', '#fff'], 80, 9, { life: 1.2, s: .18 }); quake(.6); shards(k, { x: .2, y: -1 }); drop(k); await wait(900); }
    zoom(null, 1, 500); dimTo(0, 400); for (let i = 0; i < 5; i++) { burst({ x: rand(1, 7), y: rand(0, 3) }, ['#ff5a3c', '#ffd83d', '#6be05a', '#7fd4ff', '#ff7ae0'], 26, 6, { life: 1.5, g: 5 }); sfx('pop'); await wait(130); }
  }
  // Gleicht das Brett mit dem Spielstand ab
  async function sync(s, anim, v, d = 260) {
    st = s; vis = v || null; dirty = true; const live = new Set(), J = [];
    s.b.forEach((p, q) => {
      if (!p) return; live.add(p.i); const to = P(q); let u = units.get(p.i);
      if (!u) { u = mk(p.i, p.t, p.c, p.z, to); if (anim) { u.sx = u.sy = .01; J.push(tween(d, t => { u.sx = u.sy = Math.max(.01, t); }, 'b')); } }
      else if (Math.hypot(u.x - to.x, u.y - to.y) > .02) { if (anim) J.push(mv(u, to, d, 'io', .4)); else { u.x = to.x; u.y = to.y; } }
      Object.assign(u, { t: p.t, c: p.c, z: p.z, pts: p.x, st: p.st > s.ply, ch: p.ch > s.ply, fl: 0, q, a: 1, r: 0, top: 0 }); if (!anim) { u.sx = u.sy = 1; u.h = 0; }
    });
    for (const id of [...units.keys()]) if (!live.has(id)) units.delete(id);
    await Promise.all(J);
  }

  // ---------- Zeichnen ----------
  const path = f => { g.beginPath(); f(); };
  function star(r1, r2, n) { path(() => { for (let i = 0; i < n * 2; i++) { const a = i / n * PI, r = i % 2 ? r2 * (.85 + .3 * Math.abs(Math.sin(i * 7))) : r1; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); }); }
  function text(t, z, c, w = .22) { g.font = `400 ${z}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * w; g.strokeStyle = '#14100d'; g.strokeText(t, 0, 0); g.fillStyle = c; g.fillText(t, 0, 0); }
  function img(o, key, x, y, w, h, r) { const s = sprite(o.ch ? 'h' : o.t, o.c, o.z && !o.ch); if (!s.ok) return; g.save(); g.translate(x, y); if (r) g.rotate(r); g.drawImage(s[key], -w / 2, -h / 2, w, h); g.restore(); }
  function unit(u) {
    if (vis && !busy && u.q !== undefined && !vis[u.q] || u.a <= 0) return;
    const z = S * .94, k = 1 + (u.h || 0) * .28, x = px(u.x), y = py(u.y) - (u.h || 0) * S * .55, w = z * u.sx * k, h = z * u.sy * k, by = u.sy < 1 && !u.h ? z * (1 - u.sy) * .4 : 0;
    g.globalAlpha = .22 * u.a; if (u.h > .02) img(u, 'shade', px(u.x) + S * .06 * k, py(u.y) + S * .1, z * .9, z * .8, u.r); g.globalAlpha = u.a;
    if (u.pts > 0) { g.save(); g.globalAlpha = .55 + .25 * Math.sin(clock * 5); const gr = g.createRadialGradient(x, y, 0, x, y, S * .55); gr.addColorStop(0, '#ffd83d'); gr.addColorStop(1, 'rgba(255,216,61,0)'); g.fillStyle = gr; g.fillRect(x - S * .55, y - S * .55, S * 1.1, S * 1.1); g.restore(); }
    img(u, 'img', x, y + by, w, h, u.r); if (u.fl) img(u, 'white', x, y + by, w, h, u.r);
    if (u.st) { g.globalAlpha = .45; img(u, 'blue', x, y + by, w, h, u.r); g.globalAlpha = 1; for (let i = 0; i < 3; i++) { const a = clock * 4 + i * 2.1; g.save(); g.translate(x + Math.cos(a) * S * .3, y - S * .34 + Math.sin(a) * S * .09); g.fillStyle = '#ffe14d'; g.strokeStyle = '#14100d'; g.lineWidth = S * .025; star(S * .1, S * .045, 5); g.fill(); g.stroke(); g.restore(); } }
    if (u.pts > 0) badge(x + S * .33, y - S * .33, String(u.pts + 1), '#ffd83d', '#3a2300');
    if (u.t === 'k' && st && !u.h) { const v = cb.hpNow ? cb.hpNow(u.c) : st.hp[u.c]; badge(x + S * .3, y + S * .3, String(v), v <= 6 ? '#ff3b30' : '#e8453c', '#fff', 1); if (st.sh[u.c] > st.ply) { g.strokeStyle = '#ffd83d'; g.lineWidth = S * .06; g.globalAlpha = .7 + .3 * Math.sin(clock * 4); path(() => g.arc(x, y, S * .5, 0, 2 * PI)); g.stroke(); g.globalAlpha = .16; g.fillStyle = '#ffd83d'; g.fill(); g.globalAlpha = 1; } }
    g.globalAlpha = 1;
  }
  function badge(x, y, t, c, f, heart) { const r = S * .185; g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = '#14100d'; g.lineWidth = S * .035; if (heart) { heartP(r * 1.5); } else path(() => g.arc(0, 0, r, 0, 2 * PI)); g.fill(); g.stroke(); g.font = `400 ${S * (heart ? .23 : .28)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(t, 0, heart ? 0 : S * .015); g.restore(); }
  const heartP = r => path(() => { g.moveTo(0, r * .9); g.bezierCurveTo(-r * 1.5, -r * .1, -r * .8, -r * 1.15, 0, -r * .45); g.bezierCurveTo(r * .8, -r * 1.15, r * 1.5, -r * .1, 0, r * .9); g.closePath(); });
  function sq(q, c, a = 1) { g.globalAlpha = a; g.fillStyle = c; g.fillRect(px(col(q)), py(rw(q)), S + .5, S + .5); g.globalAlpha = 1; }
  function wallAt(x, y) { const z = S * .94; g.fillStyle = '#5b2f1e'; g.fillRect(x - z / 2, y - z / 2, z, z); g.fillStyle = '#b5663f'; for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const bx = x - z / 2 + (c + (r % 2 ? .5 : 0)) * z / 2 + 1.5, b0 = Math.max(bx, x - z / 2 + 1), b1 = Math.min(bx + z / 2 - 3, x + z / 2 - 1); if (b1 > b0) g.fillRect(b0, y - z / 2 + r * z / 4 + 1.5, b1 - b0, z / 4 - 3); } g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x - z / 2, y - z / 2, z, S * .05); }
  function bombAt(x, y, n) { const r = S * .27, p = 1 + (n <= 1 ? .1 : .04) * Math.sin(clock * (n <= 1 ? 16 : 7)); g.save(); g.translate(x, y); g.scale(p, p); g.strokeStyle = '#8a5a2c'; g.lineWidth = S * .05; path(() => { g.moveTo(r * .5, -r * .7); g.quadraticCurveTo(r * .9, -r * 1.4, r * 1.3, -r * 1.1); }); g.stroke(); g.fillStyle = n <= 1 ? '#c6281f' : '#26282c'; path(() => g.arc(0, 0, r, 0, 2 * PI)); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; path(() => g.arc(-r * .35, -r * .4, r * .22, 0, 2 * PI)); g.fill(); g.translate(r * 1.3, -r * 1.1); g.fillStyle = '#ffd83d'; g.rotate(clock * 9); star(S * .1, S * .04, 5); g.fill(); g.restore(); g.save(); g.translate(x, y + S * .02); g.font = `400 ${S * .32}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(String(n), 0, 0); g.restore(); }
  function crateAt(x, y, para) { const z = S * .5; g.save(); g.translate(x, y); if (para) { g.fillStyle = '#ff5a3c'; path(() => g.arc(0, -S * .75, S * .45, PI, 0)); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; path(() => { g.moveTo(-S * .45, -S * .75); g.lineTo(0, -z / 2); g.lineTo(S * .45, -S * .75); }); g.stroke(); } g.rotate(Math.sin(clock * 3) * .05); g.fillStyle = '#c98a45'; g.strokeStyle = '#4a2a10'; g.lineWidth = S * .04; g.fillRect(-z / 2, -z / 2, z, z); g.strokeRect(-z / 2, -z / 2, z, z); g.fillStyle = '#ff5a3c'; g.fillRect(-z * .1, -z / 2, z * .2, z); g.fillRect(-z / 2, -z * .1, z, z * .2); g.font = `400 ${S * .34}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('?', 0, S * .02); g.restore(); }
  function portalAt(x, y, c, r) { g.save(); g.translate(x, y); for (let i = 0; i < 3; i++) { g.rotate(clock * (2 - i * 1.3)); g.globalAlpha = .85 - i * .22; g.strokeStyle = c; g.lineWidth = r * .16; path(() => g.arc(0, 0, r * (1 - i * .27), 0, PI * 1.6)); g.stroke(); } g.globalAlpha = .3; g.fillStyle = '#0a0a14'; path(() => g.arc(0, 0, r * .9, 0, 2 * PI)); g.fill(); g.restore(); }
  const lavaAt = q => { const x = px(col(q)), y = py(rw(q)); g.fillStyle = '#d63a12'; g.fillRect(x, y, S + .5, S + .5); g.fillStyle = '#ff8a2b'; for (let i = 0; i < 3; i++) { const a = clock * .8 + q * 1.7 + i * 2.1; path(() => g.ellipse(x + S * (.5 + .28 * Math.sin(a)), y + S * (.5 + .28 * Math.cos(a * 1.3)), S * .17, S * .12, a, 0, 2 * PI)); g.fill(); } g.fillStyle = '#ffe14d'; path(() => g.arc(x + S * (.5 + .3 * Math.sin(clock + q)), y + S * (.5 + .3 * Math.cos(clock * 1.2 + q)), S * .06, 0, 2 * PI)); g.fill(); };
  const FXD = {
    word(o) { g.save(); g.translate(px(o.x), py(o.y)); g.rotate(o.r); g.scale(Math.max(.01, o.z), Math.max(.01, o.z)); g.globalAlpha = o.a; let z = o.s * S; g.font = `400 ${z}px ${FONT}`; const w = g.measureText(o.txt).width, mx = S * 7.6; if (w > mx) z *= mx / w; if (o.st) { g.save(); g.scale(1, .5); g.fillStyle = '#fff'; g.strokeStyle = '#14100d'; g.lineWidth = z * .1; const r = Math.min(w, mx) * .6 + z * .3; star(r * 1.1, r * .84, 12); g.fill(); g.stroke(); g.restore(); } text(o.txt, z, o.c); g.restore(); },
    ring(o) { g.globalAlpha = o.a; g.strokeStyle = o.c; g.lineWidth = o.w * S; path(() => g.arc(px(o.x), py(o.y), o.r * S, 0, 2 * PI)); g.stroke(); },
    glow(o) { const x = px(o.x), y = py(o.y), r = o.r * S, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, o.c); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = o.a; g.fillStyle = q; path(() => g.arc(x, y, r, 0, 2 * PI)); g.fill(); },
    slash(o) { g.save(); g.translate(px(o.x), py(o.y)); g.rotate(o.ang); g.globalAlpha = o.a; const l = o.l * S / 2, w = Math.max(.5, o.w * S); for (const [c, k] of [[o.c, 1], ['#fff', .45]]) { g.fillStyle = c; path(() => { g.moveTo(-l, 0); g.quadraticCurveTo(0, -w * k, l, 0); g.quadraticCurveTo(0, w * k, -l, 0); }); g.fill(); } g.restore(); },
    crack(o) { g.save(); g.translate(px(o.x), py(o.y)); g.globalAlpha = o.a; g.strokeStyle = '#2a1c12'; g.lineWidth = S * .045; for (const [a, r, b] of o.L) { path(() => { g.moveTo(Math.cos(a) * S * .1, Math.sin(a) * S * .1); g.lineTo(Math.cos(a + b) * r * S * .55, Math.sin(a + b) * r * S * .55); g.lineTo(Math.cos(a) * r * S, Math.sin(a) * r * S); }); g.stroke(); } g.restore(); },
    beam(o) { g.globalAlpha = o.a; g.lineCap = 'round'; for (const [c, k] of [[o.c, 1], ['#fff', .4]]) { g.strokeStyle = c; g.lineWidth = Math.max(.5, o.w * S * k); path(() => { g.moveTo(px(o.x), py(o.y)); g.lineTo(px(o.x2), py(o.y2)); }); g.stroke(); } },
    dash(o) { g.save(); g.globalAlpha = o.a; g.strokeStyle = o.c; g.lineWidth = o.w * S; g.setLineDash([S * .25, S * .15]); g.lineDashOffset = -clock * S * 3; path(() => { g.moveTo(px(o.x), py(o.y)); g.lineTo(px(o.x2), py(o.y2)); }); g.stroke(); g.restore(); },
    bolt(o) { g.globalAlpha = o.a; for (const [c, w] of [[o.c, .16], ['#fff', .06]]) { g.strokeStyle = c; g.lineWidth = w * S; path(() => o.L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](px(p.x), py(p.y)))); g.stroke(); } },
    pillar(o) { const w = o.w * S * .9; g.globalAlpha = o.a * .8; const q = g.createLinearGradient(px(o.x) - w / 2, 0, px(o.x) + w / 2, 0); q.addColorStop(0, 'rgba(255,216,61,0)'); q.addColorStop(.5, '#fff'); q.addColorStop(1, 'rgba(255,216,61,0)'); g.fillStyle = q; g.fillRect(px(o.x) - w / 2, 0, w, py(o.y) + S * .45); },
    solo(o) { g.globalAlpha = o.a; img(o.u, 'img', px(o.x), py(o.y) + (o.fy ? S * .3 : 0), S * .94 * o.z, S * .94 * (o.fy || o.z), o.r); },
    half(o) { const z = S * .94; g.save(); g.globalAlpha = o.a; g.translate(px(o.x), py(o.y)); g.rotate(o.r); path(() => { const c = Math.tan(o.cut) * z / 2; g.moveTo(-z, -c * 2); g.lineTo(z, c * 2); g.lineTo(z, o.side * z); g.lineTo(-z, o.side * z); g.closePath(); }); g.clip(); img(o.u, 'img', 0, 0, z, z, 0); g.restore(); },
    portal(o) { portalAt(px(o.x), py(o.y), o.c, Math.max(.01, o.r) * S); },
    shield(o) { g.save(); g.translate(px(o.x), py(o.y)); g.scale(o.z, o.z); g.globalAlpha = o.a; g.fillStyle = '#d63a3a'; g.strokeStyle = '#14100d'; g.lineWidth = S * .05; path(() => { g.moveTo(-S * .42, -S * .45); g.lineTo(S * .42, -S * .45); g.lineTo(S * .42, S * .05); g.quadraticCurveTo(S * .36, S * .42, 0, S * .6); g.quadraticCurveTo(-S * .36, S * .42, -S * .42, S * .05); g.closePath(); }); g.fill(); g.stroke(); g.fillStyle = '#ffd83d'; g.fillRect(-S * .05, -S * .42, S * .1, S * .94); g.fillRect(-S * .4, -S * .14, S * .8, S * .1); g.restore(); },
    flask(o) { g.save(); g.translate(px(o.x), py(o.y)); g.rotate(o.r); g.scale(o.z || 1, o.z || 1); g.fillStyle = '#7dff5a'; g.strokeStyle = '#14100d'; g.lineWidth = S * .05; path(() => { g.moveTo(-S * .08, -S * .32); g.lineTo(S * .08, -S * .32); g.lineTo(S * .08, -S * .1); g.lineTo(S * .26, S * .26); g.lineTo(-S * .26, S * .26); g.lineTo(-S * .08, -S * .1); g.closePath(); }); g.fill(); g.stroke(); g.restore(); },
    aim(o) { g.save(); g.translate(px(o.x), py(o.y)); g.rotate(o.rot || 0); g.globalAlpha = o.a; g.strokeStyle = '#ff3b30'; g.lineWidth = S * .06; path(() => g.arc(0, 0, o.r * S, 0, 2 * PI)); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(PI / 2); path(() => { g.moveTo(o.r * S * .75, 0); g.lineTo(o.r * S * 1.2, 0); }); g.stroke(); } g.restore(); },
    mark(o) { g.save(); g.translate(px(o.x), py(o.y)); g.globalAlpha = .55; g.fillStyle = '#14100d'; path(() => g.ellipse(0, 0, S * .5 * o.r, S * .4 * o.r, 0, 0, 2 * PI)); g.fill(); g.restore(); },
    arrow(o) { g.save(); g.translate(px(o.x), py(o.y)); g.rotate(o.ang); g.globalAlpha = o.a === undefined ? 1 : o.a; g.strokeStyle = '#8a5a2c'; g.lineWidth = S * .06; path(() => { g.moveTo(-S * .8, 0); g.lineTo(0, 0); }); g.stroke(); g.fillStyle = '#dfe6ec'; if (!o.stuck) { path(() => { g.moveTo(S * .18, 0); g.lineTo(-S * .06, S * .1); g.lineTo(-S * .06, -S * .1); }); g.fill(); } g.fillStyle = '#2f9e5b'; path(() => { g.moveTo(-S * .6, 0); g.lineTo(-S * .85, S * .13); g.lineTo(-S * .78, 0); g.lineTo(-S * .85, -S * .13); }); g.fill(); g.restore(); },
    wall(o) { wallAt(px(o.x), py(o.y)); }, bomb(o) { bombAt(px(o.x), py(o.y), o.n); }, crate(o) { crateAt(px(o.x), py(o.y), o.para); },
    ice(o) { g.globalAlpha = o.a * .6; g.fillStyle = '#bfeaff'; g.fillRect(px(o.x) - S / 2, py(o.y) - S / 2, S, S); },
    clock(o) { g.save(); g.translate(px(4), py(4)); g.globalAlpha = .9; g.fillStyle = 'rgba(255,233,160,.85)'; g.strokeStyle = '#14100d'; g.lineWidth = S * .1; path(() => g.arc(0, 0, S * 1.6, 0, 2 * PI)); g.fill(); g.stroke(); for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); g.fillStyle = '#14100d'; g.fillRect(-S * .04, -S * 1.45, S * .08, S * .22); g.restore(); } for (const [k, l, w] of [[1, 1.2, .1], [.083, .8, .14]]) { g.save(); g.rotate(o.r * k); g.fillStyle = '#c62f2a'; g.fillRect(-S * w / 2, -S * l, S * w, S * l); g.restore(); } g.restore(); },
    ufo(o) { g.save(); g.translate(px(o.x), py(o.y)); if (o.beam) { g.globalAlpha = .5; g.fillStyle = '#d5ff7a'; path(() => { g.moveTo(-S * .2, 0); g.lineTo(S * .2, 0); g.lineTo(S * .55, S * 2); g.lineTo(-S * .55, S * 2); }); g.fill(); } g.globalAlpha = 1; g.strokeStyle = '#14100d'; g.lineWidth = S * .05; g.fillStyle = '#9fe8ff'; path(() => g.arc(0, -S * .1, S * .34, PI, 0)); g.fill(); g.stroke(); g.fillStyle = '#aab4be'; path(() => g.ellipse(0, 0, S * .75, S * .22, 0, 0, 2 * PI)); g.fill(); g.stroke(); for (let i = -2; i < 3; i++) { g.fillStyle = (Math.floor(clock * 8) + i) % 2 ? '#ffd83d' : '#ff5a3c'; path(() => g.arc(i * S * .27, S * .05, S * .06, 0, 2 * PI)); g.fill(); } g.restore(); }
  };
  function part(p) {
    const x = px(p.x), y = py(p.y), s = p.s * S * (1 - (p.l / p.m) ** 2); if (s <= .2) return; g.globalAlpha = p.k === 'dot' ? .7 * (1 - p.l / p.m) : 1; g.fillStyle = p.c; if (p.k === 'dot') { path(() => g.arc(x, y, p.s * S * (.6 + p.l / p.m), 0, 2 * PI)); g.fill(); return; }
    g.save(); g.translate(x, y); g.rotate(p.r); if (p.k === 'star') { star(s, s * .4, 4); g.fill(); } else if (p.k === 'heart') { g.rotate(-p.r); heartP(s * .8); g.fill(); } else if (p.k === 'plus') { g.rotate(-p.r); g.fillRect(-s / 2, -s * .17, s, s * .34); g.fillRect(-s * .17, -s / 2, s * .34, s); } else if (p.k === 'feather') { path(() => g.ellipse(0, 0, s * 1.3, s * .4, 0, 0, 2 * PI)); g.fill(); } else g.fillRect(-s / 2, -s / 2, s, s); g.restore();
  }
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.save();
    if (shake > .004) g.translate(rand(-1, 1) * shake * S, rand(-1, 1) * shake * S);
    if (cam.z !== 1) { g.translate(px(4), py(4)); g.scale(cam.z, cam.z); g.translate(-px(cam.x), -py(cam.y)); }
    if (bg) g.drawImage(bg, X, Y, S * 8, S * 8);
    if (st) {
      for (const m of marks) if (m.t === 'last') sq(m.q, '#ffe14d', .5); else if (m.t === 'sel') sq(m.q, '#ffd000', .62); else if (m.t === 'chk') { const p = P(m.q), q = g.createRadialGradient(px(p.x), py(p.y), 0, px(p.x), py(p.y), S * .75); q.addColorStop(0, '#ff1f1f'); q.addColorStop(1, 'rgba(255,31,31,.1)'); g.fillStyle = q; g.fillRect(px(p.x) - S / 2, py(p.y) - S / 2, S, S); }
      for (let q = 0; q < 64; q++) if (st.w[q] >= 9999) lavaAt(q); else if (st.w[q]) { const p = P(q); wallAt(px(p.x), py(p.y)); }
      if (st.ev && st.ev.l) for (const q of st.ev.l) if (!st.w[q]) sq(q, '#ff5a1a', .22 + .2 * Math.sin(clock * 6));
      if (st.por) for (const [q, c] of [[st.por.a, '#25b7e8'], [st.por.b, '#ff8a2b']]) { const p = P(q); portalAt(px(p.x), py(p.y), c, S * .46); }
      for (const b of st.bm) { const p = P(b.q), n = Math.max(1, Math.ceil((b.u - st.ply) / 2)); sq(b.q, '#ff3b30', .25 + .12 * Math.sin(clock * 6)); if (!st.b[b.q]) bombAt(px(p.x), py(p.y), n); }
      for (const q of st.cr) { const p = P(q); crateAt(px(p.x), py(p.y)); }
      for (const q of prev) { sq(q, '#ff3b30', .36 + .14 * Math.sin(clock * 9)); g.strokeStyle = '#ff3b30'; g.lineWidth = 2; g.strokeRect(px(col(q)) + 1, py(rw(q)) + 1, S - 2, S - 2); }
      if (vis && !busy) for (let q = 0; q < 64; q++) if (!vis[q]) sq(q, '#0b1220', .72);
      for (const o of ghosts) { const s = sprite(o.t, o.c, o.z); if (s.ok) { g.globalAlpha = o.a * (1 - o.l / o.m); img(o, o.tint, px(o.x), py(o.y), S * .94 * o.sx, S * .94 * o.sy, o.r); } } g.globalAlpha = 1;
      const U = [...units.values()].sort((a, b) => a.top - b.top || a.h - b.h || a.y - b.y); for (const u of U) if (!u.top) unit(u);
      if (dim > .01) { g.globalAlpha = dim; g.fillStyle = '#0a0a14'; g.fillRect(-W, -H, W * 3, H * 3); g.globalAlpha = 1; }
      for (const u of U) if (u.top) unit(u);
      for (const b of st.bm) if (st.b[b.q]) { const p = P(b.q); g.save(); g.translate(px(p.x) - S * .28, py(p.y) + S * .26); g.scale(.55, .55); bombAt(0, 0, Math.max(1, Math.ceil((b.u - st.ply) / 2))); g.restore(); }
      for (const m of marks) { const p = P(m.q), x = px(p.x), y = py(p.y); if (m.t === 'move') { g.fillStyle = 'rgba(20,16,13,.32)'; path(() => g.arc(x, y, S * .16, 0, 2 * PI)); g.fill(); } else if (m.t === 'cap') { g.strokeStyle = 'rgba(214,38,30,.85)'; g.lineWidth = S * .08; path(() => g.arc(x, y, S * .44, 0, 2 * PI)); g.stroke(); } else if (m.t === 'abl') { const k = .5 + .5 * Math.sin(clock * 5); g.strokeStyle = `rgba(255,59,48,${.45 + .45 * k})`; g.lineWidth = S * .06; g.strokeRect(x - S * .44, y - S * .44, S * .88, S * .88); } }
    }
    if (lines) { const x = px(lines.x), y = py(lines.y), R = Math.max(W, H) * 1.2; g.globalAlpha = lines.a * .75; g.fillStyle = lines.c; for (let i = 0; i < 46; i++) { const a = i / 46 * 2 * PI + Math.sin(i * 12.9 + lines.sd + Math.floor(clock * 24)) * .06, r = S * (1.7 + 1.5 * Math.abs(Math.sin(i * 78.2 + Math.floor(clock * 24)))), w = .008 + .018 * Math.abs(Math.sin(i * 37.7)); path(() => { g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R); g.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R); }); g.fill(); } g.globalAlpha = 1; }
    for (const p of pt) part(p); g.globalAlpha = 1;
    for (const o of fx) if (o.k !== 'word') { g.globalAlpha = 1; FXD[o.k](o); } for (const o of fx) if (o.k === 'word') { g.globalAlpha = 1; FXD.word(o); } g.globalAlpha = 1; g.restore();
    if (flash) { g.globalAlpha = Math.max(0, flash.a); g.fillStyle = flash.c; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (rew) { g.fillStyle = 'rgba(242,193,75,.16)'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) g.fillRect(0, (i * 97 - clock * 900) % H + H * ((i * 97 - clock * 900) % H < 0 ? 1 : 0), W, 3); }
  }
  function step(dt) {
    clock += dt; let d = dt * speed; if (freeze > 0) { freeze -= dt; d *= .04; }
    for (const t of tw.slice()) { t.t += d; const k = Math.min(1, t.t / t.d); t.f(t.e(k)); if (k >= 1) { const i = tw.indexOf(t); if (i >= 0) tw.splice(i, 1); t.r(); } }
    shake = shake > .004 ? shake * Math.exp(-7 * dt) : 0;
    for (let i = pt.length - 1; i >= 0; i--) { const p = pt[i]; p.l += d; if (p.l > p.m) { pt.splice(i, 1); continue; } p.vy += p.g * d; const f = p.dr ** (d * 60); p.vx *= f; p.vy *= f; p.x += p.vx * d; p.y += p.vy * d; p.r += p.w * d; }
    for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].l += d; if (ghosts[i].l > ghosts[i].m) ghosts.splice(i, 1); }
  }
  let lt = 0, sk = 0, slow = 0, cnt = 0, maxR = 2.5;
  function loop(t) {
    requestAnimationFrame(loop); if (!live) return; const act = busy || tw.length || pt.length || fx.length || shake;
    if (!act) { if (!dirty && !(st && (st.bm.length || st.ev || st.por || st.cr.length || st.lv || marks.length || prev.length || st.sh.some(x => x > st.ply) || [...units.values()].some(u => u.pts || u.st)))) { lt = t; return; } if ((sk ^= 1) && !dirty) return; }
    dirty = false; const dt = Math.min(.05, (t - lt) / 1000 || 0); lt = t; step(dt); draw(); if (act) { slow += dt; if (++cnt > 50) { if (slow / cnt > .03 && maxR > 1) { maxR = Math.max(1, maxR - .75); size(X, Y, S * 8); } slow = cnt = 0; } }
  }
  function size(x, y, w) { W = cv.clientWidth || 1; H = cv.clientHeight || 1; const nd = Math.min(devicePixelRatio || 1, maxR), ns = w / 8, re = nd !== dpr || Math.abs(ns - S) > .01 || !bg; dpr = nd; X = x; Y = y; S = ns; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (re) { load(); paintBoard(); } dirty = true; }
  function init(c, o) { cv = c; g = cv.getContext('2d'); cb = o; set = o.set in Art.SETS ? o.set : set; brd = o.board in BOARDS ? o.board : brd; o.hit.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(), a = Math.floor((e.clientX - r.left - X) / S), b = Math.floor((e.clientY - r.top - Y) / S); if (a < 0 || a > 7 || b < 0 || b > 7) return; o.tap(flip ? b * 8 + 7 - a : (7 - b) * 8 + a); }); requestAnimationFrame(loop); }
  return {
    BOARDS, init, size, sync, play, step, draw, units, word, burst,
    look(a, b) { if (a !== set) { set = a; load(); } if (b !== brd) { brd = b; paintBoard(); } dirty = true; },
    side(c) { const f = c === 1; if (f === flip) return; flip = f; paintBoard(); for (const u of units.values()) { u.x = 8 - u.x; u.y = 8 - u.y; } },
    mark(l, p) { marks = l; prev = p || []; dirty = true; }, reset() { units.clear(); fx.length = pt.length = ghosts.length = 0; tw.length = 0; freeze = 0; marks = []; prev = []; dim = 0; rew = 0; flash = lines = null; cam = { z: 1, x: 4, y: 4 }; busy = 0; dirty = true; },
    pos: q => { const p = P(q); return [px(p.x), py(p.y)]; }, opt(o) { if ('speed' in o) speed = o.speed; }, live(v) { live = v; }, redraw() { dirty = true; }, get busy() { return busy > 0; }, get tweens() { return tw.length; }
  };
})();
