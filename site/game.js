// König K.O. – Menüs, Spielablauf, Zielmodus, Bot, Familien-Raum und Online
{
const E = KOEngine(), $ = i => document.getElementById(i);
const ico = p => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const AB = { // Kurztext, Beschreibung, Hinweis beim Zielen
  sheriff: ['Schuss über die ganze Bahn', 'Wähle eine Schussbahn, gerade oder diagonal. Die erste Gegnerfigur auf der Bahn wird getroffen. Trifft er den König, verliert der 3 HP.', 'Tippe auf die Schussbahn. „Drehen“ wechselt gerade und diagonal.'],
  pharao: ['3 Runden zurück', 'Dreht die Zeit um 3 Runden zurück, mit allen Figuren und HP. Beide müssen ab da neu ziehen.', 'Alles springt 3 Runden zurück. Bereit?'],
  alchemist: ['Alles wird Huhn', 'Wirft einen Trank auf 5 Felder. Getroffene Gegner sind 2 Runden lang Hühner: Sie watscheln nur ein Feld und können nicht schlagen. Der König verliert 2 HP.', 'Wohin soll der Trank fliegen?'],
  portal: ['Zwei Plätze tauschen', 'Tauscht den Inhalt von zwei beliebigen Feldern, auch gegnerische Figuren. Die Portale bleiben 3 Runden offen. Könige sind tabu.', 'Tippe zwei Felder an, die tauschen sollen.'],
  schild: ['Schildstoß und Schutz', 'Eine deiner Figuren stößt alle Gegner rundherum 2 Felder weg und betäubt sie. Ein König daneben verliert 3 HP. Dazu schützt dich ein Schild vor dem nächsten Schaden.', 'Welche Figur stößt zu?'],
  spaeher: ['Pfeilregen auf 3x3', 'Markiere 9 Felder. Dort schlagen 4 Pfeile zufällig ein. Wie bei Schiffe versenken: Treffer oder daneben. Der König verliert pro Pfeil 3 HP.', 'Tippe die Mitte des Zielgebiets an.'],
  katapult: ['Figur fliegt übers Brett', 'Schleudert Bauer, Springer, Läufer oder Turm bis zu 3 Felder weit. Wer darunter steht, wird zerquetscht. Gegner daneben sind betäubt.', 'Erst deine Figur, dann das Ziel.'],
  nekro: ['Zwei Zombies auf einmal', 'Holt bis zu 2 deiner verlorenen Figuren als Zombie-Bauern zurück. Wer einen Zombie schlägt, wird gebissen und ist betäubt.', 'Wo sollen die Zombies aus dem Boden kommen?'],
  duell: ['Duell auf Leben und Tod', 'Deine Figur fordert einen Gegner im Umkreis von 3 Feldern. Zu 70 % gewinnt sie, der Gegner fliegt raus und sie bekommt einen Kill-Punkt. Sonst ist sie betäubt.', 'Erst dein Kämpfer, dann sein Gegner.'],
  taktiker: ['Zwei Züge hintereinander', 'Du ziehst sofort zwei verschiedene Figuren. Gibt die erste Schach, ist dein Zug vorbei.', 'Gleich ziehst du zwei verschiedene Figuren.']
};
const MO = {
  standard: ['Standard', 'Schach mit Helden, König-HP und Doppelzügen.'], bomben: ['Bombenhagel', 'Alle 3 Runden fallen 5 Bomben. Du hast 2 Runden, um wegzukommen.'],
  lava: ['Lava', 'Die Ränder versinken in Lava. Das Brett wird immer kleiner.'], mauer: ['Mauerwerk', 'Beide bauen Mauern aus bis zu 3 Steinen. Der Sheriff kann sie wegschießen.'],
  nebel: ['Nebelnacht', 'Du siehst Gegner nur, wenn sie nah sind oder du sie angreifst.'], rush: ['Rush to the End', 'Bring deinen König auf die gegnerische Grundreihe und gewinn sofort.'],
  tausch: ['Karussell', 'Alle 4 Runden tauschen Weiß und Schwarz Plätze. Mit Vorwarnung.'], chaos: ['Super Chaos', 'Alle 3 Runden dreht das Schicksal: Ufos, Hühner, Kisten, Eiszeit und mehr.']
};
const EVN = { bomben: ['BOMBENHAGEL!', 'Weg von den roten Feldern'], tausch: ['PLÄTZE TAUSCHEN!', 'Weiß und Schwarz wechseln die Seiten'], lava: ['DIE LAVA STEIGT!', 'Runter von den Randfeldern'], dbl: ['DOPPELTER SCHADEN!', '3 Runden lang'], heil: ['HEILREGEN!', '+3 HP für beide Könige'], kisten: ['GESCHENKE!', 'Zieh auf eine Kiste'], huhn: ['HÜHNERALARM!', 'Auf jeder Seite werden 2 Figuren zu Hühnern'], frost: ['EISZEIT!', 'Zwei Reihen sind eingefroren'], ufo: ['UFO-ALARM!', 'Auf jeder Seite wird eine Figur entführt'] };
const FN = { p: 'Bauer', n: 'Springer', b: 'Läufer', r: 'Turm', q: 'Dame', k: 'König', h: 'Huhn' };
const BY = { matt: 'Schachmatt', hp: 'Der König hat 0 HP', rush: 'Der König ist am Ziel', patt: 'Patt', rep: 'Dreimal dieselbe Stellung', 50: '50 Züge ohne Schlag', leer: 'Nur noch Könige', aufgabe: 'Aufgegeben', zeit: 'Zeit abgelaufen', weg: 'Der Gegner ist verschwunden' };
const LV = [['Leicht', 700], ['Mittel', 1000], ['Schwer', 1300], ['Profi', 1600]];
const EMO = ['Hallo!', 'Guter Zug!', 'Autsch!', 'Revanche?', 'Zitter schon mal!', 'Hihi!', 'Ups …', 'CHAOS!'], RATED = ['standard', 'mauer', 'rush', 'lava'];

// ---------- Profil ----------
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
let me = { name: '', coins: 0, elo: 800, games: 0, wins: 0, own: ['klassik', 'turnier'], fig: 'klassik', brd: 'turnier', ab: 'sheriff', ab2: 'alchemist', mode: 'standard', lvl: 0, fx: true, vo: true, mu: true, fast: false, flip: true, mis: null, tok: '', seen: 0 };
try { const o = JSON.parse(localStorage.getItem('ko.p') || '{}'); Object.assign(me, o); } catch (e) {}
if (!Art.SETS[me.fig]) me.fig = 'klassik'; if (!Board.BOARDS[me.brd]) me.brd = 'turnier'; if (!MO[me.mode]) me.mode = 'standard'; for (const k of ['klassik', 'turnier']) if (!me.own.includes(k)) me.own.push(k);
if (!me.tok) me.tok = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const save = () => { try { localStorage.setItem('ko.p', JSON.stringify(me)); } catch (e) {} };
const MIS = [['cap', 'Schlage 10 Figuren', 10], ['abil', 'Setze 5-mal deine Fähigkeit ein', 5], ['win', 'Gewinne 2 Partien', 2], ['dmg', 'Mach 30 HP Schaden', 30], ['dop', 'Mach 5 Doppelzüge', 5], ['ev', 'Spiele 2 Partien in einem Event-Modus', 2]];
function mis() { if (!me.mis || me.mis.d !== today() || me.mis.v !== 2) { const n = Math.floor(Date.now() / 864e5) % 6; me.mis = { v: 2, d: today(), l: [0, 2, 3].map(k => ({ i: (n + k) % 6, n: 0, ok: false })) }; save(); } return me.mis.l; }
function prog(k, n = 1) { for (const m of mis()) if (MIS[m.i][0] === k && !m.ok) { m.n = Math.min(MIS[m.i][2], m.n + n); if (m.n >= MIS[m.i][2]) { m.ok = true; me.coins += 40; toast('Mission geschafft: +40 Münzen'); } } save(); }
const weekEv = () => ['bomben', 'lava', 'mauer', 'nebel', 'rush', 'tausch', 'chaos'][Math.floor((Date.now() / 864e5 + 3) / 7) % 7];

// ---------- Kleinteile ----------
let tT; function toast(m, d = 1800) { const t = $('toast'); t.textContent = m; t.classList.add('s'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('s'), d); }
const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const x in a) x === 'on' ? e.addEventListener('click', a.on) : x === 'html' ? (e.innerHTML = a.html) : x === 'class' ? (e.className = a[x]) : e.setAttribute(x, a[x]); e.append(...k); return e; };
const FACE = {}; const face = k => FACE[k] || (FACE[k] = Art.url(Art.hero(k))), bgOf = k => `linear-gradient(135deg,${Art.H[k].c})`;
const pic = k => { const i = el('img', { src: face(k), alt: '' }); i.style.background = bgOf(k); return i; };
function pop(build, full) { const p = $('pop'); p.className = full ? 'c' : ''; p.hidden = false; const d = p.firstElementChild; d.replaceChildren(); build(d); }
const unpop = () => { $('pop').hidden = true; }, seed = () => (Math.random() * 4294967295) >>> 0, slp = d => new Promise(r => setTimeout(r, window.KO && KO.turbo ? 0 : me.fast ? d * .55 : d));
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const anim = (e, k, o) => (still ? { finished: Promise.resolve() } : e.animate(k, { fill: 'both', ...o, duration: (o.duration || 300) * (me.fast ? .6 : 1) }));

// Anime-Einblendung, wenn ein Held seine Fähigkeit zündet
async function cut(k, c) {
  const n = Math.floor(Math.random() * 3), L = LINES[k], C = $('cut'), left = G ? c === bottom() : true, h = Art.H[k]; const d = await Promise.race([Snd.say(k + '_a' + n, 3), new Promise(r => setTimeout(() => r(0), 250))]); Snd.fx('cut');
  C.replaceChildren(); const w = el('div', { class: 'bandw' }), sp = el('div', { class: 'sp' }), im = el('img', { src: face(k), alt: '' }), tx = el('div', { class: 'tx' }), nm = el('div', { class: 'nm' }, h.n); w.style.background = `linear-gradient(90deg,${h.c[0]},${h.c[1]})`; tx.textContent = '„' + L.a[n] + '“'; nm.style[left ? 'right' : 'left'] = '12px'; im.style[left ? 'left' : 'right'] = '0'; w.append(sp); C.append(w, im, nm, tx); C.hidden = false; const s = left ? -1 : 1;
  anim(w, [{ transform: 'translateY(-50%) rotate(-7deg) scaleY(0)' }, { transform: 'translateY(-50%) rotate(-7deg) scaleY(1)' }], { duration: 160 }); anim(sp, [{ transform: 'translateX(0)' }, { transform: `translateX(${s * -30}%)` }], { duration: 1700 }); anim(im, [{ transform: `translateX(${s * 130}%) scale(1.3)` }, { transform: 'translateX(0) scale(1.05)', offset: .16, easing: 'linear' }, { transform: `translateX(${s * -5}%) scale(1.12)` }], { duration: 1700, easing: 'cubic-bezier(.1,.9,.2,1)' }); anim(tx, [{ opacity: 0, transform: 'rotate(-7deg) scale(2.4)' }, { opacity: 1, transform: 'rotate(-7deg) scale(1)' }], { duration: 200, delay: 140 }); anim(nm, [{ opacity: 0 }, { opacity: 1 }], { duration: 150, delay: 100 });
  await slp(Math.min(1900, Math.max(1050, (d || 0) * 1000 + 100))); anim(C, [{ opacity: 1 }, { opacity: 0 }], { duration: 130 }); await slp(130); C.hidden = true; C.getAnimations().forEach(a => a.cancel());
}
async function banner(t, warn) { const b = $('ban'), [a, s] = EVN[t]; b.replaceChildren(warn ? 'ACHTUNG!' : a, el('small', {}, warn ? a.replace('!', '') + ' in Kürze. ' + s + '.' : s)); b.hidden = false; anim(b, [{ transform: 'translateX(-110%) rotate(-4deg)' }, { transform: 'translateX(0) rotate(-4deg)' }], { duration: 230, easing: 'cubic-bezier(.1,.9,.2,1)' }); await slp(warn ? 1000 : 850); anim(b, [{ transform: 'translateX(0) rotate(-4deg)' }, { transform: 'translateX(110%) rotate(-4deg)' }], { duration: 200 }); await slp(200); b.hidden = true; }

// ---------- Bot im Worker ----------
let wk, wkCb, wn = 0;
try { wk = new Worker(URL.createObjectURL(new Blob([`${KOEngine};const E=KOEngine();onmessage=e=>postMessage({n:e.data.n,a:E.think(e.data.s,e.data.l)})`], { type: 'text/javascript' }))); wk.onmessage = e => wkCb && wkCb(e.data); wk.onerror = () => { wk = null; if (G && turnOf() === 'bot') botGo(); }; } catch (e) { wk = null; }
const think = (s, l) => new Promise(r => { if (!wk) return setTimeout(() => r(E.think(s, l)), 60); const n = ++wn; wkCb = d => d.n === n && r(d.a); wk.postMessage({ n, s, l }); });

// ---------- Spiel ----------
let G = null, sel = null, phase = null, acts = [], shown = [0, 0];
const turnOf = () => (!G || G.s.over ? null : G.kind === 'duo' ? 'me' : G.s.turn === G.me ? 'me' : G.kind);
const eye = () => (G.kind === 'duo' ? G.s.turn : G.me), bottom = () => (G.kind === 'duo' ? (me.flip ? G.s.turn : 0) : G.me < 0 ? 0 : G.me);
const visNow = s => { s = s || G.s; return E.foggy(s) && !s.over && !(G.me < 0 && G.kind === 'net') ? E.seen(s, G.kind === 'duo' ? s.turn : G.me) : null; };
function keep() { try { if (G && G.kind !== 'net' && !G.s.over) localStorage.setItem('ko.save2', JSON.stringify({ ...G, hist: G.hist.slice(-3) })); else if (!G || G.kind !== 'net') localStorage.removeItem('ko.save2'); } catch (e) {} }
const look = () => { Board.look(me.fig, me.brd); Board.opt({ speed: me.fast ? 1.6 : 1 }); for (const k of ['fx', 'vo', 'mu']) Snd.set(k, me[k]); };
function begin(g) {
  G = { hist: [], undo: false, id: Math.random(), ...g }; sel = phase = null; unpop(); $('sheet').hidden = $('home').hidden = true; $('play').hidden = false; $('cut').hidden = $('ban').hidden = true; $('toast').classList.remove('s');
  Snd.start(); Board.reset(); look(); Board.side(bottom()); hud(); lay(); shown = G.s.hp.slice(); Board.sync(G.s, true, visNow(), 420); keep(); Snd.music(true); Snd.pre(G.s.ab.flatMap(k => ['a0', 'a1', 'a2', 'k', 'w'].map(x => k + '_' + x)).concat(['los', 'schach', 'schach2', 'schach3', 'doppel', 'weg', 'zack', 'knapp', 'ko', 'matt', 'dame', 'serie', 'block', 'win', 'lose'].map(x => 'sag_' + x)));
  setTimeout(() => Snd.say('sag_los', 1), 350); Snd.fx('fanfare'); setTimeout(next, 450);
}
let layY = -1;
function lay() { const r = $('hole').getBoundingClientRect(); layY = r.top; if (r.width > 10) Board.size(r.left, r.top, r.width); }
const nameOf = c => (G.kind === 'duo' ? 'Spieler ' + (c + 1) : G.kind === 'net' ? G.p[c].name : c === G.me ? me.name || 'Du' : 'Bot ' + LV[G.lvl][0]);
const eloOf = c => (G.kind === 'net' ? G.p[c].elo : G.kind === 'bot' ? (c === G.me ? me.elo : LV[G.lvl][1]) : '');
const START = { p: 8, n: 2, b: 2, r: 2, q: 1 }, WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function row(e, c) {
  const s = G.s, k = s.ab[c]; e.classList.toggle('on', s.turn === c && !s.over);
  if (e.dataset.k !== c + k) { e.dataset.k = c + k; e.replaceChildren(el('div', { class: 'av' }, pic(k)), el('div', { class: 'nm' }, el('b'), el('small')), el('div', { class: 'cap' }), el('div', { class: 'hp' }, el('u'), el('i'), el('span'))); }
  const [, nm, cp, hp] = e.children; nm.children[0].textContent = nameOf(c); const x = eloOf(c); nm.children[1].textContent = (x ? `(${x})` : '') + (G.kind === 'net' && G.end && s.turn === c && !s.over ? ' · ' + Math.max(0, Math.ceil((G.end - Date.now()) / 1000)) + ' s' : '');
  const cnt = { p: 0, n: 0, b: 0, r: 0, q: 0 }; let bal = 0; for (const p of s.b) if (p && p.t !== 'k') { if (p.c !== c && !p.z) cnt[p.t]++; bal += (p.c === c ? 1 : -1) * WORTH[p.t]; }
  const key = JSON.stringify(cnt) + bal + me.fig; if (cp.dataset.k !== key) { cp.dataset.k = key; cp.replaceChildren(); for (const t of 'pnbrq') for (let i = 0; i < START[t] - cnt[t]; i++) cp.append(el('img', { src: mini(t, 1 - c), alt: '' })); if (bal > 0) cp.append(' +' + bal); }
  bar(hp, c);
}
const MINI = {}; const mini = (t, c) => MINI[me.fig + t + c] || (MINI[me.fig + t + c] = Art.url(Art.pieceSvg(t, c, me.fig, false)));
function bar(h, c) { const v = shown[c], w = v / E.HP * 100 + '%'; h.children[0].style.width = h.children[1].style.width = w; h.children[2].textContent = v + ' / ' + E.HP + ' HP'; h.classList.toggle('sh', G.s.sh[c] > G.s.ply); }
function setHp(c, v, hit) { shown[c] = v; const e = c === bottom() ? $('p0') : $('p1'), h = e.querySelector('.hp'); if (h) { bar(h, c); if (hit) { h.classList.remove('ow'); void h.offsetWidth; h.classList.add('ow'); } } Snd.heat = Math.min(...shown) <= 6 ? 2 : Math.min(...shown) <= 12 ? 1 : 0; }
function info(t, w) { const i = $('info'); i.textContent = t; i.className = w ? 'w' : ''; }
function hud() {
  if (!G) return; const s = G.s, lo = bottom(), my = turnOf() === 'me', c = my ? s.turn : lo, k = s.ab[c], cd = s.cd[c], X = my && s.xt, spec = G.kind === 'net' && G.me < 0; row($('p0'), lo); row($('p1'), 1 - lo);
  const b = $('ab'); b.hidden = !!phase || spec; const rdy = my && !cd && !X; b.className = rdy ? 'rdy' : ''; b.replaceChildren(pic(k), el('span', {}, el('b', {}, Art.H[k].n), el('small', {}, cd ? `Lädt noch ${cd} ${cd > 1 ? 'Züge' : 'Zug'}` : AB[k][0]))); if (cd) { const i = el('i'); i.style.width = '100%'; i.style.transform = `scaleX(${Math.max(0, 1 - cd / E.CD[k])})`; b.append(i); }
  const ok = $('ok'); ok.hidden = !(phase || X); ok.className = 'go' + (phase ? ' red' : ''); ok.disabled = !!phase && !phase.cand; ok.textContent = phase ? (phase.k === 'w' ? 'Bauen!' : 'Los!') : 'Zug beenden'; $('no').hidden = !phase; $('rot').hidden = !(phase && phase.rot);
  const w = $('wa'); w.hidden = s.mode !== 'mauer' || !!phase || !!X || spec; w.disabled = !my || s.wcd[c] > 0; w.textContent = 'Mauer' + (s.wcd[c] ? ` (${s.wcd[c]})` : ''); $('tU').disabled = !G.hist.length || (G.kind === 'bot' && !my && !s.over); $('tU').hidden = G.kind === 'net'; $('tE').hidden = G.kind !== 'net' || spec;
  const hr = $('hole').getBoundingClientRect(); if (Math.abs(hr.top - layY) > .5) lay(); if (phase) return info(phase.msg, true); if (X) return info(s.xt.k === 'x' ? 'Extra-Zug! Zieh diese Figur nochmal für 1 Punkt.' : s.xt.id ? 'Zweiter Befehl: Zieh jetzt eine andere Figur.' : 'Doppelbefehl: Zieh deine erste Figur.', true);
  const L = []; if (!s.over && E.inCheck(s, s.turn)) L.push('Schach!'); if (s.ev) { const n = Math.max(1, Math.ceil((s.ev.u - s.ply) / 2)); L.push(`${s.ev.t === 'lava' ? 'Lava' : 'Platztausch'} in ${n} ${n > 1 ? 'Runden' : 'Runde'}`); } if (s.dbl > s.ply) L.push('Doppelter Schaden');
  if (L.length) info(L.join(' · '), true); else info(s.over ? '' : my ? (G.kind === 'duo' ? nameOf(s.turn) + ' ist dran' : 'Du bist dran') : nameOf(s.turn) + ' ist dran …');
}
function marks() {
  const s = G.s, L = [], V = visNow(); if (s.last && (!V || V[s.last.t])) L.push({ q: s.last.f, t: 'last' }, { q: s.last.t, t: 'last' }); if (!s.over) for (const c of [0, 1]) if (E.inCheck(s, c)) L.push({ q: s.k[c], t: 'chk' });
  if (phase) { if (phase.a !== undefined) L.push({ q: phase.a, t: 'sel' }); if (phase.set) for (const q of phase.set) L.push({ q, t: 'abl' }); return Board.mark(L, phase.cand && !phase.self ? E.area(s, phase.cand) : []); }
  if (sel !== null) { L.push({ q: sel, t: 'sel' }); const S = new Set(); for (const m of acts) if (m.f === sel && !S.has(m.t)) { S.add(m.t); L.push({ q: m.t, t: m.x && (!V || V[m.t]) ? 'cap' : 'move' }); } } Board.mark(L);
}
const refresh = () => { hud(); marks(); };
function next() {
  if (!G) return; sel = phase = null; shown = G.s.hp.slice(); Snd.heat = Math.min(...shown) <= 6 ? 2 : Math.min(...shown) <= 12 ? 1 : 0; acts = turnOf() === 'me' ? E.moves(G.s) : []; const X = G.s.xt; if (turnOf() === 'me' && X && X.k === 'x') sel = G.s.b.findIndex(p => p && p.i === X.id); refresh();
  if (G.s.over) return finish();
  if (G.kind === 'duo' && E.foggy(G.s) && !X) pop(d => d.append(el('h2', {}, nameOf(G.s.turn) + ' ist dran'), el('p', {}, 'Gib das Handy weiter. Der andere schaut kurz weg.'), el('button', { class: 'go', on: unpop }, 'Ich bin bereit')), true);
  if (turnOf() === 'me' && !me.seen && G.kind === 'bot') { me.seen = 1; save(); intro(); }
  if (turnOf() === 'bot') botGo();
}
function intro() { pop(d => { d.append(el('h2', {}, 'So läuft’s')); for (const [a, b] of [['Schach tut weh', `Jedes Schach kostet den König HP. Bauer ${E.DMG.p}, Springer und Läufer ${E.DMG.n}, Turm ${E.DMG.r}, Dame ${E.DMG.q}. Bei 0 HP ist er K.O.`], ['Schlagen gibt Punkte', 'Die goldene 2 heißt: Diese Figur darf einmal zweimal hintereinander ziehen.'], ['Dein Held', 'Leuchtet der Knopf rot, ist die Fähigkeit bereit. Danach muss sie laden.']]) d.append(el('div', { class: 'big' }, a), el('p', {}, b)); d.append(el('button', { class: 'go', on: unpop }, 'Auf geht’s!')); }); }
async function botGo() { const id = G.id, t0 = Date.now(), a = await think(G.s, G.lvl), w = (G.s.xt ? 250 : 500) - (Date.now() - t0); if (w > 0) await new Promise(r => setTimeout(r, w)); if (G && G.id === id && turnOf() === 'bot') act(a); }
async function act(a, remote) {
  if (Board.busy && !remote) return; const s0 = G.s, r = E.play(s0, a); if (!r) { if (remote) send({ t: 'sync' }); else refresh(); return; }
  const id = G.id, who = s0.turn, mine = G.kind === 'duo' || who === G.me; if (G.kind === 'net') { G.end = Date.now() + 9e4; if (!remote) send({ t: 'act', n: G.n, a: r.a }); G.n++; } else if (!s0.xt) G.hist = G.hist.concat(s0).slice(-12); G.s = r.s; sel = phase = null; keep();
  let evs = r.evs; const V = visNow(s0); if (V && !mine && evs[0] && evs[0].e === 'move' && !E.seen(r.s, G.me)[evs[0].t]) evs = evs.slice(1);
  if (mine && G.kind !== 'duo') for (const e of r.evs) { if (e.e === 'cap') prog('cap'); if (e.e === 'abil') prog('abil'); if (e.e === 'dmg' && e.c !== G.me) prog('dmg', e.n); if (e.e === 'spend') prog('dop'); }
  for (const x of ['ab', 'ok', 'wa', 'no', 'rot']) $(x).disabled = true; info(''); await Board.play(s0, r.s, evs, visNow(r.s)); if (!G || G.id !== id) return; $('ab').disabled = $('no').disabled = $('rot').disabled = false;
  if (G.kind === 'duo' && me.flip && !r.s.over && r.s.turn !== who) { await slp(250); if (!G || G.id !== id) return; Board.side(G.s.turn); Board.sync(G.s, false, visNow()); }
  if (G.q && G.q.length) { const n = G.q.shift(); return n.end ? ended(n.end) : act(n.a, true); } if (G.s === r.s) next();
}
function click(q) {
  Snd.start(); if (!G || Board.busy || turnOf() !== 'me' || !$('pop').hidden) return; if (phase) return aim(q);
  if (sel !== null) { const L = acts.filter(m => m.f === sel && m.t === q); if (L.length) return L.length > 1 && L[0].p ? promo(L) : act(L[0]); }
  const p = G.s.b[q], V = visNow(); if (p && p.c === G.s.turn && q !== sel && !(G.s.xt && G.s.xt.k === 'x')) { sel = q; Snd.fx('click'); refresh(); tell(q); if (!acts.some(m => m.f === q) && p.st > G.s.ply) toast('Diese Figur ist betäubt', 1100); } else if (!G.s.xt || G.s.xt.k !== 'x') { sel = null; refresh(); if (p && (!V || V[q])) tell(q); }
}
function tell(q) { const s = G.s, p = s.b[q], P = s.ply, x = [p.ch > P ? FN[p.t] + ' (gerade Huhn)' : p.z ? 'Zombie-Bauer' : FN[p.t]]; if (p.t !== 'k') { x.push('Schach macht ' + (p.z ? 2 : E.DMG[p.t]) + ' HP Schaden'); if (p.x) x.push(p.x + (p.x > 1 ? ' Extra-Züge' : ' Extra-Zug')); } else x.push(s.hp[p.c] + ' HP'); if (p.st > P) x.push('betäubt'); info(x.join(' · ')); }
function promo(L) { pop(d => { d.append(el('h2', {}, 'Aufstieg!')); for (const m of L) d.append(el('button', { class: m.p === 'q' ? 'go' : '', on: () => { unpop(); act(m); } }, FN[m.p])); }); }
// Zielmodus: antippen zeigt die Trefferfelder, „Los!“ löst aus
function openAim(k) {
  Snd.start(); if (!G || Board.busy || turnOf() !== 'me' || G.s.xt) return; const s = G.s, c = s.turn, cd = k === 'a' ? s.cd[c] : s.wcd[c], n = s.ab[c]; if (cd) { toast(k === 'a' ? `${Art.H[n].n} lädt noch ${cd} ${cd > 1 ? 'Züge' : 'Zug'}` : `Mauer in ${cd}`); return; }
  const L = k === 'a' ? E.abilities(s) : E.walls(s); if (!L.length) return toast(E.inCheck(s, c) ? 'Das rettet deinen König nicht' : n === 'nekro' ? 'Noch keine gefallenen Figuren' : 'Gerade kein Ziel möglich');
  sel = null; const two = k === 'a' && ['portal', 'katapult', 'duell'].includes(n), self = k === 'a' && ['pharao', 'taktiker'].includes(n); phase = { k, n, all: L, two, sym: n === 'portal', self, rot: k === 'w' || n === 'sheriff', o: 0, msg: k === 'a' ? AB[n][2] : 'Tippe an, wo die Mauer stehen soll.', cand: self ? L[0] : null }; if (two && n !== 'portal') phase.set = new Set(L.map(a => a.a)); if (n === 'schild' && k === 'a') phase.set = new Set(L.map(a => a.a)); Snd.fx('lock'); if (k === 'a') Snd.say(n + '_i', 1); refresh();
}
function aim(q) {
  const f = phase; if (f.self) return;
  if (f.two) { if (f.a !== undefined && q !== f.a) { const m = f.all.find(a => (a.a === f.a && a.b === q) || (f.sym && a.b === f.a && a.a === q)); if (m) { if (f.cand && E.same(f.cand, m)) return act(m); f.cand = m; Snd.fx('lock'); return refresh(); } } if (f.all.some(a => a.a === q || (f.sym && a.b === q))) { f.a = q; f.cand = null; f.set = f.sym ? null : new Set(f.all.filter(a => a.a === q).map(a => a.b)); Snd.fx('click'); refresh(); } return; }
  const L = f.all.filter(a => a.a === q); if (!L.length) return; if (f.cand && f.cand.a === q) return f.rot ? turn() : act(f.cand); f.cand = L.find(a => a.o === f.o) || L[0]; if (f.cand.o !== undefined) f.o = f.cand.o; Snd.fx('click'); refresh();
}
function turn() { const f = phase; if (!f || !f.rot) return; const q = f.cand ? f.cand.a : null; if (q === null) { f.o = (f.o + 1) % (f.k === 'w' ? 2 : 3); return toast('Tippe zuerst ein Feld an'); } const L = f.all.filter(a => a.a === q), i = L.findIndex(a => a.o === f.cand.o); f.cand = L[(i + 1) % L.length]; f.o = f.cand.o; Snd.fx('click'); refresh(); }
function undo() { if (!G || Board.busy || !G.hist.length) return; let s = G.hist.pop(); if (G.kind === 'bot') while (s.turn !== G.me && G.hist.length) s = G.hist.pop(); if (G.kind === 'bot' && !G.undo) toast('Zurückgenommen. Diese Partie zählt nicht für Elo.'); G.undo = true; G.s = s; G.id = Math.random(); G.done = false; unpop(); Board.reset(); Board.side(bottom()); Board.sync(s, false, visNow()); keep(); next(); }
const eloNew = (a, b, r, k) => Math.max(100, Math.round(a + k * (r - 1 / (1 + 10 ** ((b - a) / 400)))));
function finish() {
  if (G.kind === 'net' || G.done) return; G.done = true; keep(); Snd.music(false); const o = G.s.over; if (G.kind === 'duo') { cheer(o, 1); return end(o.w < 0 ? 'Remis' : nameOf(o.w) + ' gewinnt!', BY[o.by], []); }
  const r = o.w < 0 ? .5 : o.w === G.me ? 1 : 0, L = []; let c = [10, 15, 30][r * 2] + (r === 1 ? G.lvl * 10 : 0); const wk = G.s.mode === weekEv(); if (wk) c *= 2; me.coins += c; me.games++; if (r === 1) { me.wins++; prog('win'); } if (G.s.mode !== 'standard') prog('ev'); L.push(`+${c} Münzen` + (wk ? ' (Event der Woche)' : ''));
  if (!G.undo) { const e = eloNew(me.elo, LV[G.lvl][1], r, me.games < 15 ? 40 : 24); L.push(`Bot-Elo ${e} (${e >= me.elo ? '+' : '−'}${Math.abs(e - me.elo)})`); me.elo = e; } save(); cheer(o, r); end(['Verloren', 'Remis', 'Gewonnen!'][r * 2], BY[o.by], L);
}
function cheer(o, r) { Snd.fx(r ? 'win' : 'lose'); if (o.w >= 0) setTimeout(() => Snd.say(G ? G.s.ab[o.w] + '_w' : 'sag_win', 4), 900); }
function end(t, by, L) { const g = G; setTimeout(() => { if (G !== g) return; pop(d => { const o = g.s.over; if (o.w >= 0) d.append(pic(g.s.ab[o.w])); d.append(el('h2', {}, t), el('p', {}, by)); if (o.w >= 0) d.append(el('p', {}, '„' + LINES[g.s.ab[o.w]].w + '“')); for (const x of L) d.append(el('div', { class: 'big' }, x)); if (g.kind === 'net') d.append(el('button', { class: 'go', on: () => { const r = NET.room; leaveBoard(); sheet(r ? 'room' : 'net'); } }, NET.room ? 'Zurück zum Raum' : 'Nächstes Duell')); else d.append(el('button', { class: 'go', on: () => begin(g.kind === 'bot' ? { kind: 'bot', me: 1 - g.me, lvl: g.lvl, s: E.start(g.s.mode, [g.s.ab[1], g.s.ab[0]], seed()) } : { kind: 'duo', me: 0, s: E.start(g.s.mode, g.s.ab, seed()) }) }, 'Revanche')); d.append(el('button', { on: home }, 'Zum Menü')); }); }, 1100); }
const SW = [['fx', 'Töne'], ['vo', 'Stimmen'], ['mu', 'Musik'], ['fast', 'Schneller Ablauf']];
function pause() { pop(d => { d.append(el('h2', {}, 'Pause')); for (const [k, t] of SW.concat(G && G.kind === 'duo' ? [['flip', 'Brett dreht sich mit']] : [])) { const x = () => t + (me[k] ? ': an' : ': aus'), b = el('button', { on: () => { me[k] = !me[k]; b.textContent = x(); save(); look(); } }, x()); d.append(b); } if (G && G.kind === 'net') d.append(el('button', { on: () => { if (G.me >= 0) send({ t: 'resign' }); else { leaveBoard(); sheet('room'); } unpop(); } }, G.me >= 0 ? 'Aufgeben' : 'Zuschauen beenden')); else d.append(el('button', { on: home }, 'Zum Menü (Partie bleibt gespeichert)')); d.append(el('button', { class: 'go', on: unpop }, 'Weiterspielen')); }); }

// ---------- Menüs ----------
const saved = () => { try { const g = JSON.parse(localStorage.getItem('ko.save2')); return g && g.s && g.s.past ? g : null; } catch (e) { return null; } };
function leaveBoard() { G = null; phase = null; unpop(); Snd.music(false); Board.reset(); Board.draw(); $('play').hidden = true; $('cut').hidden = $('ban').hidden = true; }
function home() { if (NET.q) { send({ t: 'unqueue' }); NET.q = null; } if (NET.room) { send({ t: 'leave' }); NET.room = null; } leaveBoard(); $('sheet').hidden = true; $('home').hidden = false; const s = $('stat'); s.innerHTML = '<span>Bot-Elo <b></b></span><span>Siege <b></b></span><span>Münzen <b></b></span>'; [me.elo, me.wins, me.coins].forEach((v, i) => { s.querySelectorAll('b')[i].textContent = v; }); const g = saved(), w = $('home').querySelector('.w'); w.textContent = g ? 'Partie fortsetzen' : 'Gegen Bot spielen'; w.dataset.go = g ? 'cont' : 'bot'; let nb = $('nb'); if (!nb) { nb = el('button', { id: 'nb', class: 'h', 'data-go': 'bot' }, 'Neue Partie gegen Bot'); nb.style.cssText = 'grid-column:span 6;min-height:48px'; w.after(nb); } nb.hidden = !g; if (!window.KOApp && NET.url && /Android/i.test(navigator.userAgent) && !$('inst')) { const i = el('a', { id: 'inst', href: 'KoenigKO.apk' }, 'Als Android-App installieren'); i.style.cssText = 'grid-column:span 6;text-align:center;color:var(--dim);padding:6px'; $('home').querySelector('nav').append(i); } }
const opt = (on, t, s, fn, x) => { const b = el('button', { class: 'o', 'aria-pressed': on, on: () => { Snd.start(); Snd.fx('click'); fn(); } }, el('b', {}, t)); if (s) b.append(el('span', {}, s)); if (x) b.append(el('em', {}, x)); return b; }, grid = (...k) => el('div', { class: 'g' }, ...k);
const heroes = (k, fn) => { const h = me[k]; const d = el('div', {}, el('div', { class: 'hs' }, ...Object.keys(AB).map(a => { const b = el('button', { 'aria-pressed': h === a, 'aria-label': Art.H[a].n, on: () => { Snd.start(); me[k] = a; save(); Snd.fx('click'); Snd.say(a + '_i', 3); if (fn) fn(); redraw(); } }, pic(a)); return b; })), el('div', { class: 'hd' }, pic(h), el('div', {}, el('b', {}, Art.H[h].n), el('span', {}, AB[h][1]), el('em', {}, `Lädt ${E.CD[h]} Züge`)))); return d; };
const modes = fn => grid(...Object.keys(MO).map(m => opt(me.mode === m, MO[m][0], MO[m][1], () => { me.mode = m; save(); if (fn) fn(); redraw(); }, m === weekEv() ? 'Event der Woche: doppelte Münzen' : '')));
let cur; const redraw = () => { const y = $('shM').scrollTop; sheet(cur); $('shM').scrollTop = y; };
function sheet(k) {
  cur = k; $('sheet').hidden = false; $('home').hidden = true; const m = $('shM'), f = $('shF'); m.replaceChildren(); f.replaceChildren(); m.scrollTop = 0; f.hidden = false; $('shC').textContent = ''; const T = t => { $('shT').textContent = t; }, H = t => el('h3', {}, t), go = (t, fn) => { const b = el('button', { class: 'go', on: fn }, t); f.append(b); return b; };
  if (k === 'bot') { T('Gegen Bot'); m.append(H('Dein Held'), heroes('ab'), H('Gegner'), el('div', { class: 'lv' }, ...LV.map((x, i) => opt(me.lvl === i, x[0], 'Elo ' + x[1], () => { me.lvl = i; save(); redraw(); }))), H('Modus'), modes()); go('Los geht’s!', () => { const o = Object.keys(AB).filter(a => a !== me.ab), b = o[Math.floor(Math.random() * o.length)], c = Math.random() < .5 ? 0 : 1; begin({ kind: 'bot', me: c, lvl: me.lvl, s: E.start(me.mode, c ? [b, me.ab] : [me.ab, b], seed()) }); }); }
  else if (k === 'duo') { T('Zu zweit, ein Handy'); m.append(H('Held von Spieler 1 (Weiß)'), heroes('ab'), H('Held von Spieler 2 (Schwarz)'), heroes('ab2'), H('Modus'), modes()); go('Los geht’s!', () => begin({ kind: 'duo', me: 0, s: E.start(me.mode, [me.ab, me.ab2], seed()) })); }
  else if (k === 'shop') {
    T('Shop'); $('shC').textContent = me.coins + ' Münzen'; f.hidden = true; const buy = (id, o, key, art) => { const has = me.own.includes(id), b = opt(me[key] === id, o.n, '', () => { if (!has) { if (me.coins < o.cost) return toast(`Dir fehlen noch ${o.cost - me.coins} Münzen`); me.coins -= o.cost; me.own.push(id); Snd.fx('coin'); } me[key] = id; save(); look(); redraw(); }, me[key] === id ? 'Ausgewählt' : has ? 'Auswählen' : o.cost + ' Münzen'); b.prepend(art); return b; };
    const strip = (B, set) => { const d = el('div', { class: 'bd' }); 'nqkp'.split('').forEach((t, i) => { const e = el('i'); e.style.background = i % 2 ? B.d : B.l; if (set) e.append(el('img', { src: Art.url(Art.pieceSvg(t, i > 1 ? 1 : 0, set, false)), alt: '' })); d.append(e); }); return d; };
    m.append(el('p', {}, 'Alles hier ändert nur das Aussehen. Münzen gibt es für Partien und Missionen.'), H('Figuren'), grid(...Object.entries(Art.SETS).map(([i, o]) => buy(i, o, 'fig', strip(Board.BOARDS[me.brd], i)))), H('Bretter'), grid(...Object.entries(Board.BOARDS).map(([i, o]) => buy(i, o, 'brd', strip(o, me.fig)))));
  }
  else if (k === 'mis') { T('Missionen'); f.hidden = true; m.append(el('p', {}, 'Jeden Tag drei neue. Jede bringt 40 Münzen.')); for (const x of mis()) { const M = MIS[x.i], b = el('i'); b.style.width = x.n / M[2] * 100 + '%'; m.append(el('div', { class: 'ln' }, el('span', {}, M[1], el('div', { class: 'bar' }, b)), el('b', {}, x.ok ? 'Geschafft' : `${x.n} / ${M[2]}`))); } const w = weekEv(); m.append(H('Event der Woche'), grid(opt(false, MO[w][0], MO[w][1], () => { me.mode = w; save(); sheet('bot'); }, 'Doppelte Münzen'))); }
  else if (k === 'help') { T('Regeln'); f.hidden = true; m.append(el('div', { html: `<h3>So gewinnst du</h3><p>Setz den König matt oder bring ihn auf 0 HP. Jeder König startet mit ${E.HP} HP. Gezogen wird wie im normalen Schach.</p><h3>Schach tut weh</h3><p>Je kleiner die Figur, desto größer der Schaden. Dieselbe Figur macht vom selben Feld aus nur einmal Schaden.</p><table><tr><th>Figur gibt Schach</th><th>König verliert</th></tr><tr><td>Bauer</td><td>${E.DMG.p} HP</td></tr><tr><td>Springer, Läufer</td><td>${E.DMG.n} HP</td></tr><tr><td>Turm</td><td>${E.DMG.r} HP</td></tr><tr><td>Dame</td><td>${E.DMG.q} HP</td></tr></table><h3>Doppelzug</h3><p>Schlägt eine Figur, bekommt sie einen Punkt und trägt eine goldene 2. Ab deinem nächsten Zug darf sie einmal zweimal hintereinander ziehen. Das kostet den Punkt. Gibt schon der erste Zug Schach, ist Schluss. Hatte das Opfer selbst Punkte, gibt es einen extra.</p><h3>Helden</h3><p>Eine Fähigkeit kostet deinen Zug und muss danach laden. Bauer, Springer und Läufer fliegen bei einem Treffer raus. Turm und Dame sind zu schwer und nur betäubt. Matt ist erst, wenn auch deine Fähigkeit nicht mehr hilft.</p>` })); for (const [a, x] of Object.entries(AB)) m.append(el('div', { class: 'hd' }, pic(a), el('div', {}, el('b', {}, Art.H[a].n), el('span', {}, x[1]), el('em', {}, `Lädt ${E.CD[a]} Züge`)))); m.append(H('Modi'), ...Object.values(MO).map(x => el('div', { class: 'ln' }, el('span', {}, x[0] + ': ' + x[1]))), H('Mitwirkende'), el('p', {}, 'Stimmen: künstlich erzeugt mit Piper, auf Basis der freien Sprachdaten Thorsten-Voice, Kerstin und M-AILABS. Schriften: Lilita One und Nunito.')); }
  else if (k === 'net') netSheet(T, H, m, f, go); else if (k === 'fam') famSheet(T, H, m, f, go); else if (k === 'room') roomSheet(T, H, m, f, go);
}
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; Snd.start(); Snd.fx('click'); if (g.dataset.go === 'cont') { const s = saved(); return s ? begin({ ...s, id: Math.random(), done: false }) : home(); } sheet(g.dataset.go); });

// ---------- Server: Online-Duelle und Familien-Räume ----------
const NET = { url: window.KO_SERVER || '', ws: null, on: false, q: null, me: null, top: null, room: null, want: null };
const send = o => { if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(o)); }, page = () => NET.url.replace(/^ws/, 'http').replace(/\/ws$/, '/');
const netCur = () => !$('sheet').hidden && ['net', 'fam', 'room'].includes(cur), busyNet = () => (G && G.kind === 'net' && !G.done) || NET.room;
function connect() {
  if (!NET.url || NET.ws) return; const w = NET.ws = new WebSocket(NET.url);
  w.onopen = () => { NET.on = true; send({ t: 'hi', tok: me.tok, name: me.name || 'Spieler' }); send({ t: 'top' }); if (NET.want) { send({ t: 'join', code: NET.want, ab: me.ab }); NET.want = null; } rs(); };
  w.onclose = () => { NET.on = false; NET.ws = null; NET.q = null; if (G && G.kind === 'net' && !G.done) toast('Verbindung weg. Ich verbinde neu …', 3000); if (busyNet() || netCur() || NET.want) setTimeout(connect, 1500); rs(); };
  w.onmessage = e => { const m = JSON.parse(e.data); if (Object.hasOwn(ON, m.t)) ON[m.t](m); };
}
const rs = () => { if (netCur() && document.activeElement?.tagName !== 'INPUT') redraw(); };
const flag = v => { try { v ? localStorage.setItem('ko.net', '1') : localStorage.removeItem('ko.net'); } catch (e) {} };
const ON = {
  me(m) { NET.me = m; rs(); }, top(m) { NET.top = m.l; rs(); }, wait(m) { NET.q = m; rs(); }, err(m) { toast(m.m, 2800); NET.q = null; rs(); },
  room(m) { const nu = !NET.room; NET.room = m; NET.q = null; if (!G && (nu || cur === 'room')) { if (document.activeElement) document.activeElement.blur(); $('pop').hidden || unpop(); sheet('room'); } }, gone() { NET.room = null; toast('Der Raum wurde geschlossen', 2500); if (cur === 'room' && !$('sheet').hidden) sheet('fam'); },
  game(m) { NET.q = null; if (m.side >= 0) flag(1); const g = { kind: 'net', me: m.side, s: m.s, n: m.n, p: m.p, rated: m.rated, end: Date.now() + m.left, q: [] }; if (G && G.kind === 'net' && G.gid === m.id) { Object.assign(G, { s: m.s, n: m.n, end: g.end, q: [], id: Math.random() }); Board.reset(); Board.side(bottom()); Board.sync(m.s, false, visNow()); $('cut').hidden = $('ban').hidden = true; for (const x of ['ab', 'no', 'rot']) $(x).disabled = false; next(); } else { begin({ ...g, gid: m.id }); if (m.side >= 0) Snd.say('sag_gegner', 2); toast(m.side < 0 ? `Du schaust zu: ${m.p[0].name} gegen ${m.p[1].name}` : `Gegen ${m.p[1 - m.side].name}. Du hast ${m.side ? 'Schwarz' : 'Weiß'}.`, 2600); } },
  act(m) { if (!G || G.kind !== 'net') return; if (Board.busy || (G.q && G.q.length)) G.q.push(m); else act(m.a, true); }, end(m) { if (!G || G.kind !== 'net') return; if (Board.busy) G.q.push({ end: m }); else ended(m); },
  emote(m) { toast(m.name + ': ' + (EMO[m.i] || ''), 2400); Snd.fx('pop'); }, opp(m) { toast(m.on ? 'Der Gegner ist wieder da' : 'Der Gegner hat die Verbindung verloren', 2400); }
};
function ended(m) { if (G.done) return; G.done = true; flag(0); Snd.music(false); G.s = { ...G.s, over: m.over }; refresh(); if (G.me < 0) { cheer(m.over, 1); return end(m.over.w < 0 ? 'Remis' : G.p[m.over.w].name + ' gewinnt!', BY[m.over.by], []); } const r = m.over.w < 0 ? .5 : m.over.w === G.me ? 1 : 0, c = [10, 20, 40][r * 2]; me.coins += c; me.games++; if (r === 1) { me.wins++; prog('win'); } if (G.s.mode !== 'standard') prog('ev'); save(); cheer(m.over, r); if (NET.me) NET.me.elo = m.elo; end(['Verloren', 'Remis', 'Gewonnen!'][r * 2], BY[m.over.by], [G.rated ? `Elo ${m.elo} (${m.d >= 0 ? '+' : '−'}${Math.abs(m.d)})` : 'Ohne Elo-Wertung', `+${c} Münzen`]); send({ t: 'top' }); }
const nameIn = () => { const n = el('input', { id: 'nm', maxlength: 14, placeholder: 'Dein Spielername (nicht der echte)', autocomplete: 'off' }); n.value = me.name; n.addEventListener('change', () => { me.name = n.value.trim().slice(0, 14); save(); send({ t: 'hi', tok: me.tok, name: me.name || 'Spieler' }); }); return n; };
const offline = (m, f) => { f.hidden = true; m.append(el('p', {}, 'Dafür braucht das Spiel den Online-Server, und der ist hier nicht eingerichtet.')); };
function netSheet(T, H, m, f, go) {
  T('Online um Elo'); if (!NET.url) return offline(m, f); connect(); $('shC').textContent = NET.me ? 'Elo ' + NET.me.elo : ''; if (NET.q) { m.append(H('Suche Gegner …'), el('p', {}, `${MO[me.mode][0]}. Du bekommst den Gegner mit dem ähnlichsten Elo.`)); go('Abbrechen', () => { send({ t: 'unqueue' }); NET.q = null; redraw(); }); return; }
  m.append(H('Name'), nameIn(), H('Dein Held'), heroes('ab'), H('Modus'), modes(), el('p', {}, RATED.includes(me.mode) ? 'Dieser Modus zählt für dein Elo.' : 'Dieser Modus läuft ohne Elo, weil viel Zufall mitspielt.')); if (NET.top && NET.top.length) { const t = el('table', { html: '<tr><th>Platz</th><th>Name</th><th>Elo</th></tr>' }); NET.top.forEach((x, i) => t.append(el('tr', {}, el('td', {}, String(i + 1)), el('td', {}, x.name), el('td', {}, String(x.elo))))); m.append(H('Rangliste'), t); } go(NET.on ? 'Gegner suchen' : 'Verbinde …', () => { if (!NET.on) return; if (document.activeElement) document.activeElement.blur(); send({ t: 'queue', mode: me.mode, ab: me.ab }); });
}
function famSheet(T, H, m, f, go) {
  T('Mit Familie spielen'); if (!NET.url) return offline(m, f); connect(); const c = el('input', { id: 'cd', maxlength: 4, placeholder: '4 Ziffern', autocomplete: 'off', inputmode: 'numeric' }), j = () => { if (c.value.trim().length !== 4) return toast('Der Code hat 4 Ziffern'); c.blur(); send({ t: 'join', code: c.value.trim(), ab: me.ab }); };
  m.append(H('Dein Name'), nameIn(), H('Code bekommen?'), el('div', { class: 'row' }, c, el('button', { on: j }, 'Beitreten')), H('Oder selbst eine Partie öffnen'), el('p', {}, 'Du bekommst einen Code und einen Link für die anderen. Bis zu 8 Leute passen in den Raum. Zwei spielen, der Rest schaut zu.'), H('Dein Held'), heroes('ab')); go(NET.on ? 'Partie öffnen' : 'Verbinde …', () => { if (NET.on) send({ t: 'open', mode: me.mode, ab: me.ab }); });
}
let duel = [];
function roomSheet(T, H, m, f, go) {
  const R = NET.room; if (!R) return sheet('fam'); T('Raum'); const host = R.you === R.host, link = page() + '#' + R.code, txt = `Komm in meine Partie König K.O.! Code: ${R.code}\n${link}`; m.append(el('div', { class: 'code' }, R.code), el('p', {}, 'Die anderen öffnen den Link oder geben den Code in der App ein.'));
  m.append(el('div', { class: 'row' }, el('button', { class: 'go', on: () => { if (window.KOApp) KOApp.share(txt); else copy(txt, true); } }, 'Link schicken'), el('button', { on: () => copy(link) }, 'Link kopieren'))); const ids = R.list.map(x => x.id); duel = duel.filter(x => ids.includes(x)); for (const x of [R.host, ...ids]) if (duel.length < 2 && !duel.includes(x)) duel.push(x); m.append(H(`Im Raum (${R.list.length})`));
  for (const p of R.list) { const on = duel.includes(p.id), b = el('div', { class: 'ln' }, pic(p.ab), el('span', {}, p.name + (p.id === R.you ? ' (du)' : '') + (p.id === R.host ? ' · Gastgeber' : ''), el('br'), Art.H[p.ab].n + ' · Elo ' + p.elo)); b.firstChild.style.cssText += 'width:46px;border-radius:9px'; if (host && R.list.length > 2) b.append(el('button', { class: on ? 'go' : '', on: () => { if (!on) duel = [duel[1], p.id]; redraw(); } }, on ? 'Spielt' : 'Schaut zu')); m.append(b); }
  if (R.live) m.append(el('p', {}, 'Gerade läuft eine Partie. Du siehst gleich zu.')); m.append(H('Dein Held'), heroes('ab', () => send({ t: 'ab', ab: me.ab }))); if (host) m.append(H('Modus'), modes(() => send({ t: 'cfg', mode: me.mode }))); else m.append(H('Modus'), el('p', {}, MO[R.mode][0] + ': ' + MO[R.mode][1]));
  if (host) { const b = go(R.list.length < 2 ? 'Warte auf Mitspieler …' : 'Partie starten', () => { if (R.list.length > 1) send({ t: 'start', a: duel[0], b: duel[1] }); }); b.disabled = R.list.length < 2; } else f.append(el('p', {}, 'Der Gastgeber startet die Partie.'));
}
const copy = (t, sh) => { if (sh && navigator.share) return navigator.share({ text: t }).catch(() => {}); const ok = () => toast('Kopiert. Füg es in WhatsApp ein.', 2400); if (window.KOApp) { KOApp.copy(t); return ok(); } (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(ok).catch(() => { const a = el('textarea'); a.value = t; document.body.append(a); a.select(); const r = document.execCommand('copy'); a.remove(); r ? ok() : toast(t, 6000); }); };
setInterval(() => { if (G && G.kind === 'net' && !G.s.over && !Board.busy) { row($('p0'), bottom()); row($('p1'), 1 - bottom()); } if (NET.on) send({ t: 'ping' }); }, 1000);

// ---------- Start ----------
$('bk').innerHTML = ico('<path d="M15 5l-7 7 7 7"/>'); const tool = (id, t, p, fn) => { const b = el('button', { id, html: ico(p) + `<span>${t}</span>`, on: fn }); $('tools').append(b); };
tool('tM', 'Menü', '<path d="M4 6h16M4 12h16M4 18h16"/>', pause); tool('tU', 'Zurück', '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3"/>', undo); tool('tS', 'Ton', '<path d="M4 9v6h4l5 4V5L8 9zM17 8a6 6 0 010 8"/>', () => { const v = !(me.fx || me.vo || me.mu); me.fx = me.vo = me.mu = v; save(); look(); toast(v ? 'Ton an' : 'Ton aus', 900); }); tool('tH', 'Helden', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>', () => { if (!G) return; pop(d => { for (const c of [1 - bottom(), bottom()]) { const k = G.s.ab[c]; d.append(el('div', { class: 'big' }, nameOf(c) + ': ' + Art.H[k].n), el('p', {}, AB[k][1])); } d.append(el('p', {}, 'Modus ' + MO[G.s.mode][0] + ': ' + MO[G.s.mode][1]), el('button', { class: 'go', on: unpop }, 'Alles klar')); }); }); tool('tE', 'Spruch', '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', () => pop(d => { EMO.forEach((t, i) => d.append(el('button', { on: () => { send({ t: 'emote', i }); unpop(); toast('Gesendet', 900); } }, t))); d.append(el('button', { class: 'go', on: unpop }, 'Schließen')); }));
$('ab').onclick = () => openAim('a'); $('wa').onclick = () => openAim('w'); $('rot').onclick = turn; $('no').onclick = () => { phase = null; refresh(); }; $('ok').onclick = () => { if (Board.busy || turnOf() !== 'me') return; if (phase) { if (phase.cand) act(phase.cand); } else if (G.s.xt) act({ k: 'z' }); };
$('bk').onclick = () => { if (cur === 'room') { send({ t: 'leave' }); NET.room = null; return sheet('fam'); } home(); };
// Zurück-Taste der Android-App: true = im Spiel behandelt
const back = () => { if (!$('load').hidden) return false; if (!$('pop').hidden) { if (G && !G.s.over) unpop(); else home(); return true; } if (!$('sheet').hidden) { $('bk').onclick(); return true; } if (G) { if (phase) { phase = null; refresh(); } else pause(); return true; } return false; };
function boot() {
  Board.init($('cv'), { hit: $('hole'), tap: click, set: me.fig, board: me.brd, sfx: Snd.fx, say: Snd.say, cut, banner, hp: setHp, hpNow: c => shown[c], heroHit: (c, why) => { if (['schuss', 'gift', 'pfeil', 'schild', 'katapult'].includes(why)) Snd.say(G.s.ab[c] + '_k', 2); } });
  const hw = Math.min(innerWidth, 900); [['nekro', -6, 33, .8], ['schild', 66, 33, .8], ['pharao', 14, 36, .9], ['duell', 48, 36, .9], ['sheriff', 27, 46, 1]].forEach(([k, l, w]) => { const i = el('img', { src: face(k), alt: '' }); i.style.cssText = `left:${l}%;width:min(${w}%,${w * 7}px)`; $('hero').insertBefore(i, $('hero').querySelector('p')); });
  look(); $('load').hidden = true; mis(); home(); addEventListener('resize', () => { if (G) { lay(); marks(); } }); addEventListener('pointerdown', () => Snd.start(), { passive: true }); document.addEventListener('visibilitychange', () => { Snd.music(!document.hidden && !!G && !G.s.over); });
  const h = location.hash.slice(1); if (/^\d{4}$/.test(h)) joinCode(h); else try { if (localStorage.getItem('ko.net')) connect(); } catch (e) {}
}
function joinCode(h) { if (!NET.url) return; history.replaceState(null, '', location.pathname); pop(d => { const n = nameIn(); d.append(el('h2', {}, 'Mitspielen'), el('p', {}, 'Du wurdest in Raum ' + h + ' eingeladen. Wie heißt du?'), n, el('button', { class: 'go', on: () => { me.name = n.value.trim().slice(0, 14); save(); n.blur(); Snd.start(); unpop(); NET.want = h; if (NET.on) { send({ t: 'hi', tok: me.tok, name: me.name || 'Spieler' }); send({ t: 'join', code: h, ab: me.ab }); NET.want = null; } else connect(); } }, 'Beitreten')); }); }
const F = Promise.all([document.fonts.load('20px "Lilita One"'), document.fonts.load('800 16px Nunito')]).catch(() => {}); Promise.race([F, new Promise(r => setTimeout(r, 2500))]).then(boot);
window.KO = { back, E, get G() { return G; }, begin, act, home, sheet, click, me, NET, joinCode, get phase() { return phase; } };
}
