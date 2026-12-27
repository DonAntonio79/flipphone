// König K.O. – Spielserver (Bun). Prüft jeden Zug mit derselben Regel-Engine wie die App, führt Elo, Rangliste und Familien-Räume.
import { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
const ROOT = import.meta.dir + "/site/";
const KOEngine: any = new Function((await Bun.file(ROOT + "engine.js").text()).replace(/if \(typeof module[^\n]*/, "") + ";return KOEngine")();
const E = KOEngine();
const db = new Database((Bun.env.RAILWAY_VOLUME_MOUNT_PATH || Bun.env.DATA_DIR || ".") + "/ko.sqlite");
db.run("PRAGMA journal_mode=WAL");
db.run("CREATE TABLE IF NOT EXISTS p(tok TEXT PRIMARY KEY,name TEXT,elo INT,games INT,wins INT,seen INT)");
const hash = (t: string) => new Bun.CryptoHasher("sha256").update(t).digest("hex");
const MODES = ["standard", "bomben", "lava", "mauer", "nebel", "rush", "tausch", "chaos"], RATED = ["standard", "mauer", "rush", "lava"], TURN = 90000, GONE = 60000, MAX = 8;
const live = new Map<string, any>(), games = new Map<string, any>(), rooms = new Map<string, any>();
let queue: any[] = [];
const tx = (id: string, o: any) => { const w = live.get(id); if (w) w.send(JSON.stringify(o)); };
const get = (id: string): any => db.query("SELECT * FROM p WHERE tok=?").get(id);
const okAb = (a: any) => typeof a === "string" && Object.hasOwn(E.CD, a);
const gameOf = (id: string) => { for (const g of games.values()) if (g.p.includes(id)) return g; };
const roomOf = (id: string) => { for (const r of rooms.values()) if (r.m.some((x: any) => x.id === id)) return r; };
const clean = (n: any) => String(n || "").replace(/[^\p{L}\p{N} _.\-]/gu, "").trim().slice(0, 14) || "Spieler";
const watchers = (g: any): string[] => (g.room ? g.room.m.map((x: any) => x.id).filter((i: string) => !g.p.includes(i)) : []);
const all = (g: any, o: any) => { for (const i of g.p.concat(watchers(g))) tx(i, o); };

function show(g: any, id: string) {
  const P = g.p.map(get);
  tx(id, { t: "game", id: g.id, side: g.p.indexOf(id), s: g.s, n: g.n, p: P.map((p: any) => ({ name: p.name, elo: p.elo })), rated: g.rated, left: g.dl - Date.now() });
}
function make(a: any, b: any, mode: string, room: any) {
  queue = queue.filter(q => q.id !== a.id && q.id !== b.id);
  if (Math.random() < 0.5) [a, b] = [b, a];
  const g: any = { id: crypto.randomUUID(), p: [a.id, b.id], n: 0, s: E.start(mode, [a.ab, b.ab], (Math.random() * 4294967295) >>> 0), rated: RATED.includes(mode), gone: [0, 0], dl: Date.now() + TURN + 5000, room };
  if (room) room.live = g.id;
  games.set(g.id, g); for (const i of g.p.concat(watchers(g))) show(g, i);
}
function finish(g: any, over: any) {
  if (!games.delete(g.id)) return;
  const P = g.p.map(get), r = over.w < 0 ? 0.5 : over.w === 0 ? 1 : 0, sc = [r, 1 - r];
  P.forEach((p: any, i: number) => {
    const o = P[1 - i], k = p.games < 15 ? 40 : 24;
    const elo = g.rated && g.n > 1 ? Math.max(100, Math.round(p.elo + k * (sc[i] - 1 / (1 + 10 ** ((o.elo - p.elo) / 400))))) : p.elo;
    db.run("UPDATE p SET elo=?,games=games+1,wins=wins+? WHERE tok=?", [elo, sc[i] === 1 ? 1 : 0, p.tok]);
    tx(p.tok, { t: "end", over, elo, d: elo - p.elo });
  });
  for (const i of watchers(g)) tx(i, { t: "end", over });
  if (g.room) { g.room.live = null; g.room.at = Date.now(); tellRoom(g.room); }
}
function tellRoom(r: any) {
  const list = r.m.map((x: any) => { const p = get(x.id); return { id: x.n, name: p.name, elo: p.elo, ab: x.ab }; });
  for (const x of r.m) tx(x.id, { t: "room", code: r.code, mode: r.mode, host: r.host, you: x.n, live: !!r.live, list });
}
function leave(id: string) {
  queue = queue.filter(q => q.id !== id);
  const r = roomOf(id); if (!r) return;
  const x = r.m.find((x: any) => x.id === id); r.m = r.m.filter((y: any) => y !== x);
  if (!r.m.length) return void rooms.delete(r.code);
  if (r.host === x.n) r.host = r.m[0].n; // Gastgeber geht: der Nächste übernimmt
  tellRoom(r);
}
const ON: Record<string, (w: any, m: any) => void> = {
  hi(w, m) {
    if (typeof m.tok !== "string" || m.tok.length < 24 || m.tok.length > 64) return;
    const id = hash(m.tok), name = clean(m.name);
    if (!get(id)) db.run("INSERT INTO p VALUES(?,?,1000,0,0,?)", [id, name, Date.now()]); else db.run("UPDATE p SET name=?,seen=? WHERE tok=?", [name, Date.now(), id]);
    const fresh = w.data.id !== id; w.data.id = id;
    const old = live.get(id); if (old && old !== w) old.close(4000, "zweites Fenster");
    live.set(id, w); const p = get(id); tx(id, { t: "me", name: p.name, elo: p.elo, games: p.games });
    const r = roomOf(id); if (r) { r.m.find((x: any) => x.id === id).off = 0; tellRoom(r); }
    if (fresh) { const g = gameOf(id) || (r && r.live && games.get(r.live)); if (g) { const i = g.p.indexOf(id); if (i >= 0) { g.gone[i] = 0; tx(g.p[1 - i], { t: "opp", on: true }); } show(g, id); } }
  },
  top(w) { w.send(JSON.stringify({ t: "top", l: db.query("SELECT name,elo FROM p WHERE games>0 ORDER BY elo DESC LIMIT 20").all() })); },
  queue(w, m) { const id = w.data.id; if (!MODES.includes(m.mode) || !okAb(m.ab) || gameOf(id)) return; leave(id); queue.push({ id, ab: m.ab, mode: m.mode, elo: get(id).elo, at: Date.now() }); tx(id, { t: "wait" }); pair(); },
  unqueue(w) { queue = queue.filter(q => q.id !== w.data.id); },
  open(w, m) {
    const id = w.data.id; if (!MODES.includes(m.mode) || !okAb(m.ab) || gameOf(id)) return; leave(id);
    let c = ""; do c = String(1000 + Math.floor(Math.random() * 9000)); while (rooms.has(c));
    const r = { code: c, mode: m.mode, host: 1, next: 2, m: [{ id, n: 1, ab: m.ab, off: 0 }], live: null, at: Date.now() }; rooms.set(c, r); tellRoom(r);
  },
  join(w, m) {
    const id = w.data.id, r = rooms.get(String(m.code)); w.data.tries = (w.data.tries || 0) + 1; if (w.data.tries > 40) return w.close();
    if (!okAb(m.ab) || gameOf(id)) return; if (!r) return tx(id, { t: "err", m: "Diesen Raum gibt es nicht (mehr)" });
    if (!r.m.some((x: any) => x.id === id)) { if (r.m.length >= MAX) return tx(id, { t: "err", m: "Der Raum ist voll" }); leave(id); r.m.push({ id, n: r.next++, ab: m.ab, off: 0 }); }
    r.at = Date.now(); tellRoom(r); const g = r.live && games.get(r.live); if (g) show(g, id);
  },
  leave(w) { const id = w.data.id, g = gameOf(id); if (g && g.room) finish(g, { w: 1 - g.p.indexOf(id), by: "aufgabe" }); leave(id); },
  ab(w, m) { const r = roomOf(w.data.id); if (!r || !okAb(m.ab)) return; r.m.find((x: any) => x.id === w.data.id).ab = m.ab; tellRoom(r); },
  cfg(w, m) { const r = roomOf(w.data.id); if (!r || !MODES.includes(m.mode) || r.m.find((x: any) => x.n === r.host).id !== w.data.id) return; r.mode = m.mode; tellRoom(r); },
  start(w, m) {
    const r = roomOf(w.data.id); if (!r || r.live || r.m.find((x: any) => x.n === r.host).id !== w.data.id) return;
    const a = r.m.find((x: any) => x.n === m.a), b = r.m.find((x: any) => x.n === m.b); if (!a || !b || a === b || !live.has(a.id) || !live.has(b.id)) return tx(w.data.id, { t: "err", m: "Beide Spieler müssen verbunden sein" });
    make(a, b, r.mode, r);
  },
  sync(w) { const id = w.data.id, r = roomOf(id), g = gameOf(id) || (r && r.live && games.get(r.live)); if (g) show(g, id); },
  act(w, m) {
    const id = w.data.id, g = gameOf(id); if (!g) return; const i = g.p.indexOf(id);
    if (g.s.turn !== i || m.n !== g.n) return show(g, id);
    const r = E.play(g.s, m.a); if (!r) return show(g, id);
    g.s = r.s; g.n++; g.dl = Date.now() + TURN + 5000; for (const x of [g.p[1 - i], ...watchers(g)]) tx(x, { t: "act", a: r.a }); if (r.s.over) finish(g, r.s.over);
  },
  resign(w) { const g = gameOf(w.data.id); if (g) finish(g, { w: 1 - g.p.indexOf(w.data.id), by: "aufgabe" }); },
  emote(w, m) { const id = w.data.id, g = gameOf(id), n = Date.now(); if (!g || !Number.isInteger(m.i) || m.i < 0 || m.i > 7 || n - (w.data.em || 0) < 2000) return; w.data.em = n; for (const x of [g.p[1 - g.p.indexOf(id)], ...watchers(g)]) tx(x, { t: "emote", i: m.i, name: get(id).name }); },
  ping() {}
};
function pair() {
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i]; let best: any = null;
    for (const b of queue) if (b !== a && b.mode === a.mode) { const d = Math.abs(a.elo - b.elo), lim = 150 + (Date.now() - Math.min(a.at, b.at)) / 20; if (d <= lim && (!best || d < Math.abs(a.elo - best.elo))) best = b; }
    if (best) { make(a, best, a.mode, null); i = -1; }
  }
}
setInterval(() => {
  const n = Date.now(); pair();
  for (const g of [...games.values()]) { if (n > g.dl) finish(g, { w: 1 - g.s.turn, by: "zeit" }); else for (const i of [0, 1]) if (g.gone[i] && n - g.gone[i] > GONE) { finish(g, { w: 1 - i, by: "weg" }); break; } }
  for (const r of [...rooms.values()]) { for (const x of [...r.m]) if (x.off && n - x.off > 3e5 && !gameOf(x.id)) leave(x.id); if (!r.live && n - r.at > 36e5) { for (const x of r.m) tx(x.id, { t: "gone" }); rooms.delete(r.code); } }
}, 1000);

const TYPE: Record<string, string> = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", mp3: "audio/mpeg", apk: "application/vnd.android.package-archive" };
const FILES = new Map<string, any>();
for (const f of new Bun.Glob("**/*.{html,js,mp3}").scanSync(ROOT)) FILES.set(f, null);
const APK = import.meta.dir + "/KoenigKO.apk";
Bun.serve({
  port: Number(Bun.env.PORT || 3000), hostname: "0.0.0.0",
  async fetch(q, srv) {
    const u = new URL(q.url);
    if (u.pathname === "/ws") return srv.upgrade(q, { data: {} } as any) ? undefined : new Response("ws", { status: 400 });
    if (u.pathname === "/KoenigKO.apk" && existsSync(APK)) return new Response(Bun.file(APK), { headers: { "content-type": TYPE.apk, "content-disposition": 'attachment; filename="KoenigKO.apk"' } });
    const f = u.pathname === "/" ? "index.html" : u.pathname.slice(1);
    if (!FILES.has(f)) return new Response("Nicht gefunden", { status: 404 });
    const ext = f.split(".").pop()!; let c = FILES.get(f);
    if (!c) {
      if (ext === "mp3") c = { b: await Bun.file(ROOT + f).bytes(), h: { "content-type": TYPE.mp3, "cache-control": "public, max-age=86400" } };
      else { let t = await Bun.file(ROOT + f).text(); if (f === "index.html") t = t.replace('<script src="engine.js">', "<script>window.KO_SERVER=location.origin.replace(/^http/,'ws')+'/ws'</script>\n<script src=\"engine.js\">"); c = { b: Bun.gzipSync(t), h: { "content-type": TYPE[ext], "content-encoding": "gzip", "cache-control": "no-cache" } }; }
      FILES.set(f, c);
    }
    return new Response(c.b, { headers: c.h });
  },
  websocket: {
    maxPayloadLength: 2048, idleTimeout: 60, perMessageDeflate: true,
    message(w: any, raw) {
      const n = Date.now(), d = w.data; if (n - (d.w0 || 0) > 5000) { d.w0 = n; d.c = 0; } if (++d.c > 60) return w.close();
      let m; try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || !Object.hasOwn(ON, m.t) || (!d.id && !["hi", "top", "ping"].includes(m.t))) return; ON[m.t](w, m);
    },
    close(w: any) {
      const id = w.data.id; if (!id || live.get(id) !== w) return; live.delete(id); queue = queue.filter(q => q.id !== id);
      const r = roomOf(id); if (r) r.m.find((x: any) => x.id === id).off = Date.now();
      const g = gameOf(id); if (g) { const i = g.p.indexOf(id); g.gone[i] = Date.now(); tx(g.p[1 - i], { t: "opp", on: false }); }
    }
  }
});
console.log("König K.O. läuft");

// Selbsttest nach dem Start: Zwei Testspieler verbinden sich über die öffentliche Adresse und treffen sich in einem Raum.
const HOST = Bun.env.KO_TEST_HOST || (Bun.env.RAILWAY_PUBLIC_DOMAIN ? "wss://" + Bun.env.RAILWAY_PUBLIC_DOMAIN : "");
if (HOST) setTimeout(() => {
  const toks = [0, 1].map(() => crypto.randomUUID() + "-test"), W = toks.map(() => new WebSocket(HOST + "/ws"));
  const end = (m: string) => { clearTimeout(t); console.log("Selbsttest: " + m); for (const w of W) w.close(); setTimeout(() => { for (const k of toks) { leave(hash(k)); db.run("DELETE FROM p WHERE tok=?", [hash(k)]); } }, 1000); };
  const t = setTimeout(() => end("FEHLER, keine Verbindung"), 15000), put = (i: number, o: any) => W[i].send(JSON.stringify(o));
  let up = 0;
  W.forEach((w, i) => {
    w.onopen = () => put(i, { t: "hi", tok: toks[i], name: "Test" });
    w.onmessage = e => {
      const m = JSON.parse(String(e.data));
      if (m.t === "me" && ++up === 2) put(0, { t: "open", mode: "standard", ab: "sheriff" });
      if (m.t === "room" && i === 0 && m.list.length === 1) put(1, { t: "join", code: m.code, ab: "pharao" });
      if (m.t === "room" && i === 1 && m.list.length === 2) end("Raum mit Code funktioniert");
    };
  });
}, 20000);
