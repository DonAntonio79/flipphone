// König K.O. 2 – Regel-Engine (App, Bot-Worker, Server). Reihe 0 = Grundreihe von Weiß (Seite 0).
function KOEngine() {
  const HP = 20;
  const DMG = { p: 5, n: 4, b: 4, r: 3, q: 2, k: 0, h: 0 };
  const VAL = { p: 100, n: 310, b: 320, r: 480, q: 900, k: 0, h: 60 };
  const CD = { sheriff: 4, pharao: 8, alchemist: 4, portal: 7, schild: 4, spaeher: 5, katapult: 7, nekro: 6, duell: 5, taktiker: 5 };
  const PMAX = 3, WALL_CD = 4;
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const KN = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
  const row = q => q >> 3, col = q => q & 7;
  const at = (r, c) => (r < 0 || r > 7 || c < 0 || c > 7 ? -1 : r * 8 + c);
  const near = (a, b) => Math.max(Math.abs(row(a) - row(b)), Math.abs(col(a) - col(b)));
  const heavy = p => p.t === 'r' || p.t === 'q';

  // x = Kill-Punkte, z = Zombie, st = betäubt bis, ch = Huhn bis, d = Felder, von denen schon Schach kam
  const piece = (i, t, c) => ({ i, t, c, x: 0, d: [], z: false, mv: false, st: 0, ch: 0 });
  function start(mode, ab, seed) {
    const b = Array(64).fill(null);
    let i = 1;
    'rnbqkbnr'.split('').forEach((t, c) => { b[c] = piece(i++, t, 0); b[8 + c] = piece(i++, 'p', 0); b[48 + c] = piece(i++, 'p', 1); b[56 + c] = piece(i++, t, 1); });
    return {
      mode, ab, b, k: [4, 60], hp: [HP, HP], cd: [2, 2], wcd: [1, 1], sh: [0, 0], dead: [0, 0], ids: 33,
      turn: 0, ply: 0, ep: -1, w: Array(64).fill(0), por: null, fog: 0, dbl: 0, bm: [], cr: [], lv: 0, ev: null, xt: null,
      seed: seed >>> 0 || 1, half: 0, rep: {}, past: [], over: null, last: null
    };
  }
  const rnd = s => { s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0; return s.seed / 4294967296; };
  const clone = s => ({ ...s, b: s.b.slice(), k: s.k.slice(), hp: s.hp.slice(), cd: s.cd.slice(), wcd: s.wcd.slice(), sh: s.sh.slice(), dead: s.dead.slice(), w: s.w.slice() });
  const typ = (p, s) => (p.ch > s.ply ? 'h' : p.t);

  function attacked(s, q, by, list) {
    const b = s.b, w = s.w, R = row(q), C = col(q), P = s.ply;
    for (const [dr, dc] of KN) {
      const t = at(R + dr, C + dc), p = t >= 0 && b[t];
      if (p && p.c === by && p.t === 'n' && p.ch <= P) { if (!list) return true; list.push(t); }
    }
    for (let i = 0; i < 8; i++) {
      const [dr, dc] = DIR[i];
      for (let n = 1; n < 8; n++) {
        const t = at(R + dr * n, C + dc * n);
        if (t < 0 || w[t]) break;
        const p = b[t];
        if (!p) continue;
        if (p.c === by && p.ch <= P) {
          const y = p.t;
          if (y === 'q' || (i < 4 ? y === 'r' : y === 'b') || (n === 1 && (y === 'k' || (y === 'p' && i > 3 && (by === 0 ? dr === -1 : dr === 1))))) { if (!list) return true; list.push(t); }
        }
        break;
      }
    }
    return list ? list.length > 0 : false;
  }
  const inCheck = (s, c) => attacked(s, s.k[c], 1 - c);

  function gen(s, caps) {
    const out = [], c = s.turn, b = s.b, w = s.w, f0 = c === 0 ? 1 : -1, home = c === 0 ? 1 : 6, end = c === 0 ? 7 : 0, X = s.xt;
    const can = p => p.c !== c && p.t !== 'k';
    for (let f = 0; f < 64; f++) {
      const p = b[f];
      if (!p || p.c !== c || p.st > s.ply) continue;
      if (X && (X.k === 'x' ? p.i !== X.id : p.i === X.id)) continue;
      const R = row(f), C = col(f), y = typ(p, s);
      if (y === 'p') {
        const add = (t, x) => {
          if (row(t) === end) { if (!p.z) for (const u of caps ? ['q'] : ['q', 'n', 'r', 'b']) out.push({ k: 'm', f, t, p: u, x }); }
          else out.push({ k: 'm', f, t, x });
        };
        for (const dc of [-1, 1]) {
          const t = at(R + f0, C + dc);
          if (t < 0 || w[t]) continue;
          if (b[t]) { if (can(b[t])) add(t, 1); }
          else if (t === s.ep) { const v = b[at(R, C + dc)]; if (v && v.t === 'p' && can(v)) out.push({ k: 'm', f, t, e: 1, x: 1 }); }
        }
        if (!caps) {
          const t = at(R + f0, C);
          if (t >= 0 && !b[t] && !w[t]) {
            add(t);
            const u = at(R + 2 * f0, C);
            if (R === home && u >= 0 && !b[u] && !w[u]) out.push({ k: 'm', f, t: u, d: 1 });
          }
        }
      } else if (y === 'n' || y === 'k' || y === 'h') {
        for (const [dr, dc] of y === 'n' ? KN : DIR) {
          const t = at(R + dr, C + dc);
          if (t < 0 || w[t] || (y === 'h' && p.t === 'p' && (row(t) === 0 || row(t) === 7))) continue;
          if (b[t]) { if (y !== 'h' && can(b[t])) out.push({ k: 'm', f, t, x: 1 }); } else if (!caps) out.push({ k: 'm', f, t });
        }
        if (y === 'k' && !p.mv && !caps && !X && C === 4 && !inCheck(s, c)) for (const [rc, st] of [[7, 1], [0, -1]]) {
          const rk = b[at(R, rc)];
          if (!rk || rk.t !== 'r' || rk.c !== c || rk.mv) continue;
          let ok = true;
          for (let x = 4 + st; x !== rc; x += st) if (b[at(R, x)] || w[at(R, x)]) ok = false;
          if (ok && !attacked(s, at(R, 4 + st), 1 - c) && !attacked(s, at(R, 4 + 2 * st), 1 - c)) out.push({ k: 'm', f, t: at(R, 4 + 2 * st), o: rc });
        }
      } else for (let i = y === 'b' ? 4 : 0; i < (y === 'r' ? 4 : 8); i++) for (let n = 1; n < 8; n++) {
        const t = at(R + DIR[i][0] * n, C + DIR[i][1] * n);
        if (t < 0 || w[t]) break;
        if (b[t]) { if (can(b[t])) out.push({ k: 'm', f, t, x: 1 }); break; }
        if (!caps) out.push({ k: 'm', f, t });
      }
    }
    return out;
  }

  // ---------- Schaden ----------
  function hurt(n, c, amt, E, why, by) {
    if (!amt || n.over) return;
    if (n.sh[c] > n.ply) { n.sh[c] = 0; E.push({ e: 'block', c, q: n.k[c] }); return; }
    n.hp[c] = Math.max(0, n.hp[c] - amt);
    E.push({ e: 'dmg', c, n: amt, why, by, q: n.k[c], hp: n.hp[c] });
    if (!n.hp[c]) n.over = { w: 1 - c, by: 'hp' };
  }
  function checkHurt(n, c, E) { // Schach kostet HP – jede Figur von jedem Feld aus nur einmal
    const e = 1 - c, L = [], by = [];
    if (!attacked(n, n.k[e], c, L)) return false;
    let sum = 0;
    for (const q of L) {
      const a = n.b[q];
      if (a.d.includes(q)) continue;
      n.b[q] = { ...a, d: a.d.concat(q) };
      sum += (a.z ? 2 : DMG[a.t]) * (n.dbl > n.ply ? 2 : 1); by.push(q);
    }
    E.push({ e: 'check', c: e, by: L, q: n.k[e] });
    hurt(n, e, sum, E, 'schach', by);
    return true;
  }
  function kill(n, q, E, how) { const p = n.b[q]; n.b[q] = null; n.dead[p.c]++; E.push({ e: 'kill', id: p.i, q, how }); }
  // Treffer durch eine Fähigkeit: leichte Figuren fliegen raus, Turm und Dame sind betäubt, der König verliert HP
  function hit(n, q, c, dmg, E, how) {
    const p = n.b[q];
    if (!p || p.c === c) return;
    if (p.t === 'k') hurt(n, p.c, dmg, E, how);
    else if (heavy(p)) { n.b[q] = { ...p, st: n.ply + 4, x: 0 }; E.push({ e: 'stun', id: p.i, q }); }
    else kill(n, q, E, how);
  }

  function doMove(s, m, E) {
    const n = clone(s), c = s.turn, b = n.b, p = { ...b[m.f] }, had = p.x;
    const vq = m.e ? at(row(m.f), col(m.t)) : m.t, v = b[vq];
    let t = m.t;
    if (s.xt && s.xt.k === 'x') { p.x--; E.push({ e: 'spend', id: p.i, x: p.x }); }
    b[m.f] = null; p.mv = true;
    if (v) {
      b[vq] = null; n.dead[v.c]++;
      E.push({ e: 'cap', id: p.i, v: v.i, vt: v.t, f: m.f, at: vq, to: t, pt: p.t });
      const g = Math.min(PMAX, p.x + 1 + (v.x > 0 ? 1 : 0)) - p.x;
      if (g && p.t !== 'k') { p.x += g; E.push({ e: 'point', id: p.i, x: p.x }); }
      if (v.z && p.t !== 'k') { p.st = s.ply + 3; E.push({ e: 'bite', id: p.i, q: t }); }
    } else {
      E.push({ e: 'move', id: p.i, f: m.f, t, pt: typ(p, s) });
      if (n.por && p.t !== 'k' && (t === n.por.a || t === n.por.b)) {
        const u = t === n.por.a ? n.por.b : n.por.a;
        if (!b[u] && !n.w[u] && (p.t !== 'p' || (row(u) && row(u) < 7))) { t = u; E.push({ e: 'tele', id: p.i, t }); }
      }
    }
    if (m.p) { p.t = m.p; E.push({ e: 'promo', id: p.i, t: m.p }); }
    b[t] = p;
    if (p.t === 'k') n.k[c] = t;
    if (m.o !== undefined) { const rf = at(row(m.f), m.o), rt = at(row(m.f), m.o === 7 ? 5 : 3); b[rt] = { ...b[rf], mv: true }; b[rf] = null; E.push({ e: 'castle', id: b[rt].i, t: rt }); }
    n.ep = m.d && t === m.t ? (m.f + m.t) / 2 : -1;
    n.half = v || p.t === 'p' ? 0 : s.half + 1;
    n.last = { f: m.f, t };
    if (n.cr.includes(t)) { // Geschenkkiste
      n.cr = n.cr.filter(q => q !== t);
      const g = p.t === 'k' ? 1 : Math.floor(rnd(n) * 4);
      E.push({ e: 'crate', q: t, g, c });
      if (g === 0) { b[t] = { ...b[t], x: Math.min(PMAX, b[t].x + 2) }; E.push({ e: 'point', id: p.i, x: b[t].x }); }
      else if (g === 1) { n.hp[c] = Math.min(HP, n.hp[c] + 3); E.push({ e: 'heal', c, n: 3, q: n.k[c], hp: n.hp[c] }); }
      else if (g === 2) n.cd[c] = 0;
      else { b[t] = { ...b[t], st: s.ply + 3 }; E.push({ e: 'stun', id: p.i, q: t }); }
    }
    const chk = checkHurt(n, c, E);
    if (s.mode === 'rush' && p.t === 'k' && row(t) === (c === 0 ? 7 : 0)) n.over = { w: c, by: 'rush' };
    n.xt = null; // Extra-Zug: Punkt von vorher vorhanden, kein Schach gegeben, nicht betäubt
    if (!n.over && !chk && b[t].st <= s.ply) {
      if (s.xt && s.xt.k === 't' && !s.xt.id) n.xt = { k: 't', id: p.i };
      else if (!s.xt && had > 0 && p.t !== 'k') n.xt = { k: 'x', id: p.i };
    }
    return n;
  }

  // ---------- Fähigkeiten ----------
  const LINES = [[1, 0], [1, 1], [1, -1]]; // Sheriff: gerade, diagonal rechts, diagonal links (aus eigener Sicht)
  function lane(c, q, o) { // Schussbahn durch Feld q, vom eigenen Rand aus
    let [dr, dc] = LINES[o]; if (c === 1) { dr = -dr; dc = -dc; }
    let r = row(q), k = col(q);
    while (at(r - dr, k - dc) >= 0) { r -= dr; k -= dc; }
    const L = [];
    while (at(r, k) >= 0) { L.push(at(r, k)); r += dr; k += dc; }
    return L;
  }
  const box = (q, n) => { const L = []; for (let r = -n; r <= n; r++) for (let k = -n; k <= n; k++) { const t = at(row(q) + r, col(q) + k); if (t >= 0) L.push(t); } return L; };
  const plus = q => [q, ...DIR.slice(0, 4).map(([r, k]) => at(row(q) + r, col(q) + k))].filter(x => x >= 0);
  const wallOk = (s, q) => row(q) > 0 && row(q) < 7 && !s.b[q] && !s.w[q] && near(q, s.k[0]) > 1 && near(q, s.k[1]) > 1;
  const wall3 = (s, a, o) => [0, -1, 1].map(i => at(row(a) + (o ? i : 0), col(a) + (o ? 0 : i))).filter(x => x >= 0 && wallOk(s, x));
  const nek = (s, a) => [a, a - 1, a + 1].filter(q => q >= 0 && q < 64 && row(q) === row(a) && !s.b[q] && !s.w[q]).slice(0, Math.min(2, s.dead[s.turn]));
  const pOk = (p, q) => !p || p.t !== 'p' || (row(q) > 0 && row(q) < 7);
  const back = s => { for (let i = Math.max(0, s.past.length - 6); i < s.past.length - 1; i++) if (s.past[i].turn === s.turn) return i; return -1; };
  function area(s, a) { // betroffene Felder, für die Vorschau
    const c = s.turn, k = a.k === 'w' ? 'wall' : s.ab[c];
    if (k === 'sheriff') return lane(c, a.a, a.o);
    if (k === 'spaeher' || k === 'schild') return box(a.a, 1);
    if (k === 'alchemist') return plus(a.a);
    if (k === 'katapult') return plus(a.b);
    if (k === 'nekro') return nek(s, a.a);
    if (k === 'wall') return wall3(s, a.a, a.o);
    return a.b === undefined ? [a.a] : [a.a, a.b];
  }

  function doAbility(s, a, E) {
    const c = s.turn, k = s.ab[c], P = s.ply, e = 1 - c;
    if (k === 'pharao') { // drei Runden zurück – beide spielen ab da neu
      const i = back(s), n = { ...clone(s.past[i]), past: s.past.slice(0, i), cd: s.cd.slice(), rep: {}, seed: s.seed };
      n.cd[c] = CD.pharao; E.push({ e: 'abil', k, c, n: Math.round((s.past.length - i) / 2) }, { e: 'rewind' });
      return n;
    }
    const n = clone(s), b = n.b, stun = (q, y) => { b[q] = { ...y, st: P + 4 }; E.push({ e: 'stun', id: y.i, q }); };
    const point = (q, d) => { b[q] = { ...b[q], x: Math.min(PMAX, b[q].x + d) }; E.push({ e: 'point', id: b[q].i, x: b[q].x }); };
    E.push({ e: 'abil', k, c, a: a.a, b: a.b, o: a.o, ar: area(s, a) });
    if (k === 'sheriff') {
      const q = lane(c, a.a, a.o).find(x => n.w[x] || (b[x] && b[x].c !== c));
      E.push({ e: 'shot', q: q === undefined ? -1 : q });
      if (q !== undefined) { if (n.w[q]) { if (n.w[q] < 9999) { n.w[q] = 0; E.push({ e: 'unwall', q }); } } else hit(n, q, c, 3, E, 'schuss'); }
    } else if (k === 'alchemist') {
      for (const q of plus(a.a)) { const p = b[q]; if (!p || p.c === c) continue; if (p.t === 'k') hurt(n, e, 2, E, 'gift'); else { b[q] = { ...p, ch: P + 5 }; E.push({ e: 'huhn', id: p.i, q }); } }
    } else if (k === 'spaeher') {
      const L = box(a.a, 1), A = []; for (let i = 0; i < 4 && L.length; i++) A.push(L.splice(Math.floor(rnd(n) * L.length), 1)[0]);
      E.push({ e: 'arrows', l: A }); for (const q of A) if (!n.over) hit(n, q, c, 3, E, 'pfeil');
    } else if (k === 'portal') {
      const x = b[a.a], y = b[a.b]; b[a.a] = y ? { ...y, mv: true } : null; b[a.b] = x ? { ...x, mv: true } : null;
      n.por = { a: a.a, b: a.b, u: P + 7 }; E.push({ e: 'swap', a: a.a, b: a.b, x: x && x.i, y: y && y.i });
    } else if (k === 'schild') {
      n.sh[c] = P + 6;
      for (const [dr, dc] of DIR) {
        const q = at(row(a.a) + dr, col(a.a) + dc), p = q >= 0 && b[q];
        if (!p || p.c === c) continue;
        if (p.t === 'k') { hurt(n, e, 3, E, 'schild'); continue; }
        let t = q; for (let i = 0; i < 2; i++) { const u = at(row(t) + dr, col(t) + dc); if (u < 0 || b[u] || n.w[u] || !pOk(p, u)) break; t = u; }
        b[q] = null; b[t] = { ...p, mv: true, st: P + 4 }; E.push({ e: 'push', id: p.i, f: q, t });
      }
    } else if (k === 'katapult') {
      const p = { ...b[a.a], mv: true }, v = b[a.b]; b[a.a] = null; E.push({ e: 'fly', id: p.i, f: a.a, t: a.b });
      if (v) kill(n, a.b, E, 'katapult');
      b[a.b] = p; if (v) point(a.b, 1);
      for (const q of plus(a.b).slice(1)) { const y = b[q]; if (!y || y.c === c) continue; if (y.t === 'k') hurt(n, e, 2, E, 'katapult'); else stun(q, y); }
    } else if (k === 'nekro') {
      for (const q of nek(s, a.a)) { const z = piece(n.ids++, 'p', c); z.z = z.mv = true; b[q] = z; n.dead[c]--; E.push({ e: 'zombie', id: z.i, q }); }
    } else if (k === 'duell') {
      const v = b[a.b], win = rnd(n) < .7; E.push({ e: 'duel', a: a.a, b: a.b, win });
      if (win) { if (heavy(v)) { b[a.b] = { ...v, x: 0 }; stun(a.b, b[a.b]); } else kill(n, a.b, E, 'duell'); point(a.a, 1); }
      else { b[a.a] = { ...b[a.a], st: P + 3 }; E.push({ e: 'stun', id: b[a.a].i, q: a.a }); }
    } else if (k === 'taktiker') n.xt = { k: 't', id: 0 };
    n.ep = -1; n.half = 0; n.last = null;
    if (k !== 'taktiker') checkHurt(n, c, E);
    return n;
  }
  function doWall(s, a, E) {
    const n = clone(s), L = wall3(s, a.a, a.o);
    for (const q of L) n.w[q] = s.ply + 7;
    n.ep = -1; n.half++; n.last = null; E.push({ e: 'wall', l: L, c: s.turn });
    return n;
  }

  function raw(s, a, evs) {
    const c = s.turn, E = evs || [];
    let n;
    if (a.k === 'm') n = doMove(s, a, E);
    else if (a.k === 'a') { n = doAbility(s, a, E); if (s.ab[c] === 'pharao') return n; n.cd[c] = CD[s.ab[c]] + 1; }
    else if (a.k === 'w') { n = doWall(s, a, E); n.wcd[c] = WALL_CD + 1; }
    else { n = clone(s); n.xt = null; } // Zug beenden
    if (n.xt) return n;
    n.cd[c] = Math.max(0, n.cd[c] - 1); n.wcd[c] = Math.max(0, n.wcd[c] - 1);
    n.turn = 1 - c; n.ply = s.ply + 1;
    return n;
  }

  const safe = (s, a) => { const n = raw(s, a); return !attacked(n, n.k[s.turn], 1 - s.turn); };
  const moves = s => (s.over ? [] : gen(s).filter(m => safe(s, m)));
  // Fähigkeiten: kosten den Zug. Sie dürfen alles, nur nicht den eigenen König im Schach stehen lassen.
  function abilities(s) {
    const c = s.turn, k = s.ab[c], b = s.b, out = [], home = q => (c === 0 ? row(q) : 7 - row(q));
    if (s.over || s.cd[c] > 0 || s.xt) return out;
    const add = (a, bb, o) => { const x = { k: 'a', a }; if (bb !== undefined) x.b = bb; if (o !== undefined) x.o = o; out.push(x); };
    if (k === 'pharao') { if (back(s) >= 0) add(s.k[c]); return out; }
    if (k === 'taktiker') { if (!inCheck(s, c)) add(s.k[c]); return out; }
    const foe = q => b[q] && b[q].c !== c;
    for (let q = 0; q < 64; q++) {
      const p = b[q];
      if (k === 'sheriff') for (const o of [0, 1, 2]) { const L = lane(c, q, o); if (L.length > 2 && home(L[0]) === 0) add(q, undefined, o); }
      if (k === 'alchemist' || (k === 'spaeher' && row(q) % 7 && col(q) % 7)) add(q);
      if (k === 'nekro' && s.dead[c] > 0 && !p && !s.w[q] && home(q) > 0 && home(q) < 4) add(q);
      if (k === 'portal' && !s.w[q] && !(p && p.t === 'k')) for (let u = q + 1; u < 64; u++) if (!s.w[u] && !(b[u] && b[u].t === 'k') && (p || b[u]) && pOk(p, u) && pOk(b[u], q)) add(q, u);
      if (!p || p.c !== c) continue;
      if (k === 'schild' && box(q, 1).some(foe)) add(q);
      if (k === 'katapult' && p.t !== 'k' && p.t !== 'q') for (let u = 0; u < 64; u++) if (u !== q && near(q, u) <= 3 && !s.w[u] && pOk(p, u) && (!b[u] || (foe(u) && b[u].t !== 'k' && !heavy(b[u])))) add(q, u);
      if (k === 'duell' && p.t !== 'k' && p.t !== 'q') for (let u = 0; u < 64; u++) if (foe(u) && b[u].t !== 'k' && near(q, u) <= 3) add(q, u);
    }
    return out.filter(a => safe(s, a));
  }
  function walls(s) {
    const c = s.turn, out = [];
    if (s.over || s.mode !== 'mauer' || s.wcd[c] > 0 || s.xt) return out;
    for (let q = 8; q < 56; q++) for (const o of [0, 1]) if (wall3(s, q, o).length > 1) { const a = { k: 'w', a: q, o }; if (safe(s, a)) out.push(a); }
    return out;
  }
  const passes = s => (!s.over && s.xt ? [{ k: 'z' }] : []);

  // ---------- Modi ----------
  const EV = ['bomben', 'tausch', 'dbl', 'heil', 'kisten', 'huhn', 'frost', 'ufo'];
  function tick(n, E) {
    const P = n.ply, M = n.mode, b = n.b;
    const free = f => { const L = []; for (let q = 8; q < 56; q++) if (!b[q] && !n.w[q] && f(q)) L.push(q); return L; };
    const pick = L => L.splice(Math.floor(rnd(n) * L.length), 1)[0];
    const men = c => { const L = []; for (let q = 0; q < 64; q++) if (b[q] && b[q].t !== 'k' && b[q].c === c) L.push(q); return L; };
    for (let q = 0; q < 64; q++) if (n.w[q] && n.w[q] < 9999 && n.w[q] <= P) { n.w[q] = 0; E.push({ e: 'unwall', q }); }
    if (n.por && n.por.u <= P) n.por = null;
    const boom = n.bm.filter(x => x.u <= P);
    if (boom.length) {
      n.bm = n.bm.filter(x => x.u > P); E.push({ e: 'boom', l: boom.map(x => x.q) });
      for (const { q } of boom) { const p = b[q]; if (!p) continue; if (p.t === 'k') hurt(n, p.c, 4, E, 'bombe'); else kill(n, q, E, 'bombe'); }
    }
    if (n.over) return;
    const bombs = k => { const L = [], A = []; for (let q = 0; q < 64; q++) if (!n.w[q] && !n.bm.some(x => x.q === q)) L.push(q); for (let i = 0; i < k && L.length; i++) A.push(pick(L)); n.bm = n.bm.concat(A.map(q => ({ q, u: P + 4 }))); E.push({ e: 'event', t: 'bomben', l: A }); };
    const tausch = () => { // je eine weiße und eine schwarze Figur tauschen die Plätze
      const A = [];
      for (let i = 0; i < 40 && A.length < 2; i++) { const x = men(0), y = men(1); if (!x.length || !y.length) break; const u = pick(x), v = pick(y); if (A.flat().some(q => q === u || q === v) || !pOk(b[u], v) || !pOk(b[v], u)) continue; const z = b[u]; b[u] = { ...b[v], mv: true }; b[v] = { ...z, mv: true }; A.push([u, v]); }
      n.ep = -1; E.push({ e: 'event', t: 'tausch', l: A.flat() });
    };
    if (M === 'bomben' && P % 6 === 4) bombs(5);
    if (M === 'tausch') { if (n.ev && n.ev.u <= P) { n.ev = null; tausch(); } else if (P % 8 === 6) { n.ev = { t: 'tausch', u: P + 2 }; E.push({ e: 'warn', t: 'tausch' }); } }
    if (M === 'lava') for (const [i, u] of [[0, 20], [1, 44]]) {
      const L = [i, 7 - i].flatMap(k => [0, 1, 2, 3, 4, 5, 6, 7].map(r => at(r, k)));
      if (P >= u - 6 && P < u && n.lv <= i) { n.lv = i + 1; n.ev = { t: 'lava', u, l: L }; E.push({ e: 'warn', t: 'lava', l: L }); }
      if (P >= u && n.ev && n.ev.u === u) {
        n.ev = null; E.push({ e: 'event', t: 'lava', l: L });
        for (const q of L) {
          const p = b[q]; n.w[q] = 9999; if (!p) continue; if (p.t !== 'k') { kill(n, q, E, 'lava'); continue; }
          const T = []; for (let t = 0; t < 64; t++) if (!b[t] && !n.w[t] && !L.includes(t) && !attacked(n, t, 1 - p.c)) T.push(t);
          T.sort((x, y) => near(x, q) - near(y, q));
          if (T.length) { b[T[0]] = { ...p, mv: true }; b[q] = null; n.k[p.c] = T[0]; E.push({ e: 'flee', id: p.i, t: T[0] }); } else n.w[q] = 0;
          hurt(n, p.c, 4, E, 'lava');
        }
        if (n.por && (n.w[n.por.a] || n.w[n.por.b])) n.por = null;
        n.bm = n.bm.filter(x => !n.w[x.q]); n.ep = -1;
      }
    }
    if (M === 'chaos' && P % 6 === 4) {
      const t = EV[Math.floor(rnd(n) * EV.length)];
      if (t === 'bomben') bombs(5);
      else if (t === 'tausch') tausch();
      else if (t === 'dbl') { n.dbl = P + 6; E.push({ e: 'event', t }); }
      else if (t === 'heil') { n.hp = n.hp.map(h => Math.min(HP, h + 3)); E.push({ e: 'event', t }); for (const c of [0, 1]) E.push({ e: 'heal', c, n: 3, q: n.k[c], hp: n.hp[c] }); }
      else if (t === 'kisten') { const L = free(q => row(q) > 1 && row(q) < 6 && !n.cr.includes(q)), A = []; for (let i = 0; i < 3 && L.length; i++) A.push(pick(L)); n.cr = n.cr.concat(A); E.push({ e: 'event', t, l: A }); }
      else if (t === 'huhn') { const A = []; for (const c of [0, 1]) { const L = men(c); for (let i = 0; i < 2 && L.length; i++) { const q = pick(L); b[q] = { ...b[q], ch: P + 5 }; A.push(q); } } E.push({ e: 'event', t, l: A }); }
      else if (t === 'frost') { const r = 2 + Math.floor(rnd(n) * 4), A = []; for (let k = 0; k < 8; k++) for (const x of [r, r - 1]) { const q = at(x, k); A.push(q); if (b[q] && b[q].t !== 'k') b[q] = { ...b[q], st: P + 2 }; } E.push({ e: 'event', t, l: A }); }
      else { const A = []; for (const c of [0, 1]) { const q = pick(men(c)), L = free(x => row(x) > 1 && row(x) < 6); if (q === undefined || !L.length) continue; const u = pick(L); b[u] = { ...b[q], mv: true }; b[q] = null; A.push(q, u); } n.ep = -1; E.push({ e: 'event', t, l: A }); }
    }
  }

  function settle(n, E) { // Matt, Patt, Aussetzen
    const pos = n.turn + n.b.map(p => (p ? p.t + p.c + (p.x ? 1 : 0) : '')).join() + n.w.map(x => (x ? 1 : 0)).join('') + n.hp;
    n.rep = n.half === 0 ? {} : { ...n.rep }; n.rep[pos] = (n.rep[pos] || 0) + 1;
    const stuck = () => !moves(n).length && !abilities(n).length && !walls(n).length;
    if (stuck()) {
      if (inCheck(n, n.turn)) n.over = { w: 1 - n.turn, by: 'matt' };
      else if (n.b.some(p => p && p.c === n.turn && p.st > n.ply)) { E.push({ e: 'skip', c: n.turn }); n.cd[n.turn] = Math.max(0, n.cd[n.turn] - 1); n.turn = 1 - n.turn; n.ply++; if (stuck()) n.over = inCheck(n, n.turn) ? { w: 1 - n.turn, by: 'matt' } : { w: -1, by: 'patt' }; }
      else n.over = { w: -1, by: 'patt' };
    } else if (n.rep[pos] >= 3) n.over = { w: -1, by: 'rep' };
    else if (n.half >= 100) n.over = { w: -1, by: '50' };
    else if (n.mode !== 'rush' && n.b.filter(Boolean).length === 2) n.over = { w: -1, by: 'leer' };
  }
  const same = (x, y) => x.k === y.k && x.f === y.f && x.t === y.t && x.a === y.a && x.b === y.b && x.o === y.o && (x.p || '') === (y.p || '');
  const all = s => moves(s).concat(abilities(s), walls(s), passes(s));
  // Offizieller Zug mit voller Prüfung. Gibt null zurück, wenn er nicht erlaubt ist.
  function play(s, a) {
    if (!a || s.over) return null;
    const m = (a.k === 'm' ? moves(s) : a.k === 'a' ? abilities(s) : a.k === 'w' ? walls(s) : passes(s)).find(x => same(x, a));
    if (!m) return null;
    const evs = [], re = m.k === 'a' && s.ab[s.turn] === 'pharao'; let n = raw(s, m, evs);
    if (re) return { s: n, evs, a: m };
    if (!s.xt) { const { past, rep, ...o } = s; n.past = s.past.concat({ ...o, past: [], rep: {} }).slice(-6); }
    if (!n.over && n.xt && !moves(n).length) n = raw(n, { k: 'z' }, evs);
    if (!n.over && !n.xt) { tick(n, evs); if (!n.over) settle(n, evs); }
    return { s: n, evs, a: m };
  }

  const foggy = s => s.mode === 'nebel' || s.fog > s.ply;
  function seen(s, c) {
    const V = Array(64).fill(false);
    for (let q = 0; q < 64; q++) {
      const p = s.b[q];
      if (p && p.c === c) for (const t of box(q, 1)) V[t] = true;
      if (p && p.t === 'k') V[q] = true;
      if (!V[q] && attacked(s, q, c)) V[q] = true;
    }
    const L = []; attacked(s, s.k[c], 1 - c, L); for (const q of L) V[q] = true;
    return V;
  }

  // ---------- Bot ----------
  function evaluate(s) {
    let v = 0; const P = s.ply;
    for (let q = 0; q < 64; q++) {
      const p = s.b[q];
      if (!p) continue;
      const r = p.c === 0 ? row(q) : 7 - row(q), mid = 3.5 - Math.max(Math.abs(row(q) - 3.5), Math.abs(col(q) - 3.5));
      let x = p.z ? 65 : VAL[p.t];
      if (p.t === 'p') x += r * r * 1.6 + (r > 1 ? mid * 6 : 0);
      else if (p.t === 'n') x += mid * 14;
      else if (p.t === 'b') x += mid * 8 + (r > 0 ? 8 : 0);
      else if (p.t === 'q') x += mid * 3;
      else if (p.t === 'k') x += s.mode === 'rush' ? r * 22 : -r * 18 + (col(q) === 6 || col(q) === 2 ? 22 : 0);
      x += p.x * 45;
      if (p.st > P) x -= VAL[p.t] * .09;
      if (p.ch > P) x -= VAL[p.t] * .16;
      if (s.bm.length && p.t !== 'k' && s.bm.some(z => z.q === q)) x *= .7;
      if (s.ev && s.ev.l && p.t !== 'k' && s.ev.l.includes(q)) x *= .45;
      v += p.c === 0 ? x : -x;
    }
    const h = c => s.hp[c] * 34 + 340 * (1 - 1 / (s.hp[c] * .7 + .5)) + (s.sh[c] > P ? 45 : 0) + (s.cd[c] === 0 ? 25 : 0);
    v += h(0) - h(1);
    return s.turn === 0 ? v : -v;
  }
  const order = (s, L) => { for (const m of L) { const v = m.x ? s.b[m.t] : null; m.o_ = m.x ? 1000 + (v ? VAL[v.t] : 100) - VAL[s.b[m.f].t] / 10 : m.p ? 900 : 0; } return L.sort((a, b) => b.o_ - a.o_); };
  let stopAt = 0, nodes = 0;
  const won = (n, c, d) => (n.over.w < 0 ? 0 : n.over.w === c ? 90000 + d : -90000 - d);
  function search(s, d, A, B) {
    if (s.over) return won(s, s.turn, d);
    if ((++nodes & 255) === 0 && Date.now() > stopAt) throw 0;
    const c = s.turn, chk = !s.xt && inCheck(s, c);
    let best = -1e9, any = false;
    if (d <= 0 && !chk) { const e = evaluate(s); if (e >= B || d < -3) return e; best = e; if (e > A) A = e; }
    if (d < -5) return evaluate(s);
    if (s.xt) { const v = -search(raw(s, { k: 'z' }), d - 1, -B, -A); any = true; if (v > best) best = v; if (v > A) A = v; if (A >= B) return best; }
    for (const m of order(s, gen(s, d <= 0 && !chk))) {
      const n = raw(s, m);
      if (attacked(n, n.k[c], 1 - c)) continue;
      any = true;
      const v = n.over ? won(n, c, d) : n.turn === c ? search(n, d - 1, A, B) : -search(n, d - 1, -B, -A);
      if (v > best) best = v;
      if (v > A) A = v;
      if (A >= B) break;
    }
    if (!any && (chk || d > 0)) return chk ? -90000 - d : 0;
    return best;
  }
  function think(s, level) {
    const c = s.turn; let L = all(s), v = s;
    if (!L.length) return null;
    if (foggy(s)) { const V = seen(s, c); v = { ...s, b: s.b.map((p, q) => (p && !V[q] ? null : p)) }; const K = abilities(v), F = L.filter(a => (a.k === 'm' ? !a.x || a.e || v.b[a.t] : a.k !== 'a' || K.some(k => same(k, a)))); if (F.length) L = F; }
    const T = [250, 500, 1100, 2200][level], D = [1, 2, 3, 5][level], noise = [80, 25, 6, 0][level];
    // Fähigkeiten erst grob bewerten, nur die besten kommen in die Suche. Zufall wird gemittelt, nicht vorhergesehen.
    let ab = L.filter(a => a.k === 'a' || a.k === 'w');
    if (ab.length > 220) { for (let i = 0; i < 220; i++) { const j = i + Math.floor(Math.random() * (ab.length - i)); [ab[i], ab[j]] = [ab[j], ab[i]]; } ab.length = 220; }
    const luck = ['spaeher', 'duell'].includes(s.ab[c]) ? 4 : 1;
    ab = ab.map(a => {
      const N = Array.from({ length: a.k === 'a' ? luck : 1 }, () => raw({ ...v, seed: luck > 1 ? (Math.random() * 4e9) >>> 0 : v.seed }, a));
      let e = 0; for (const n of N) e += n.over ? won(n, c, 0) / 9 : (n.turn === c ? 1 : -1) * evaluate(n) + (s.ab[c] === 'taktiker' ? 60 : 0);
      return { a, N, e: e / N.length };
    }).sort((x, y) => y.e - x.e).slice(0, 8);
    const R = L.filter(a => a.k === 'm' || a.k === 'z').map(a => ({ a, N: [raw(v, a)], v: 0 })).concat(ab).map(r => ({ ...r, z: Math.random() * noise }));
    stopAt = Date.now() + T; nodes = 0;
    let best = R[0];
    try {
      for (let d = 1; d <= D; d++) {
        const res = R.map(r => { let e = 0; for (const n of r.N) e += n.over ? won(n, c, d) : n.turn === c ? search(n, d - 1, -1e9, 1e9) : -search(n, d - 1, -1e9, 1e9); return [r, e / r.N.length + r.z]; });
        for (const [r, x] of res) r.v = x;
        R.sort((p, q) => q.v - p.v); best = R[0];
      }
    } catch (e) { if (e !== 0) throw e; }
    const { o_, ...a } = best.a;
    return a;
  }

  return { HP, DMG, CD, PMAX, start, moves, abilities, walls, all, play, inCheck, attacked, area, seen, foggy, think, row, col, at, same, typ };
}
if (typeof module !== 'undefined') module.exports = KOEngine;
