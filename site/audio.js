// König K.O. – Töne (künstlich erzeugt), Musik und Sprecherstimmen (v/*.mp3)
const Snd = (() => {
  let ac, out, fxG, vo, mu, on = { fx: true, vo: true, mu: true }, heat = 0, noise; const buf = {}, wait = {};
  // [Welle, Startfrequenz, Endfrequenz, Dauer, Lautstärke, Verzögerung, Filter] – 'n' = Rauschen
  const D = {
    click: [['square', 700, 500, .04, .12]], hop: [['sine', 260, 620, .13, .35]], tap: [['sine', 190, 80, .09, .5], ['n', 0, 0, .04, .2, 0, 2500]], step: [['sine', 110, 50, .14, .8], ['n', 0, 0, .06, .25, 0, 700]],
    neigh: [['sawtooth', 700, 1150, .12, .12], ['sawtooth', 1150, 500, .22, .12, .11], ['sine', 200, 700, .3, .2]], stomp: [['sine', 130, 34, .32, 1], ['n', 0, 0, .2, .6, 0, 900]], charge: [['sawtooth', 90, 700, .2, .12], ['sine', 200, 1400, .2, .14]],
    whoosh: [['n', 0, 0, .28, .7, 0, 4200, 700], ['sine', 1500, 220, .24, .18]], engine: [['sawtooth', 55, 150, .4, .3], ['n', 0, 0, .4, .3, 0, 500]], magic: [['sine', 700, 1500, .16, .2], ['sine', 1050, 2200, .2, .16, .06], ['triangle', 1400, 2900, .24, .12, .12]], ding: [['sine', 1568, 1568, .4, .22], ['sine', 2349, 2349, .3, .1]],
    cluck: [['square', 620, 980, .05, .14], ['square', 980, 520, .07, .14, .06], ['square', 760, 1300, .05, .12, .16]], hit: [['n', 0, 0, .14, 1, 0, 3200], ['square', 220, 50, .16, .3], ['sine', 160, 40, .22, .9]], slash: [['n', 0, 0, .18, .6, 0, 9000, 3000], ['sawtooth', 2400, 500, .12, .1]],
    boom: [['n', 0, 0, .7, 1, 0, 700, 90], ['sine', 110, 26, .6, 1], ['n', 0, 0, .08, .6, 0, 6000]], coin: [['square', 988, 988, .07, .14], ['square', 1319, 1319, .26, .14, .07]], portal: [['sine', 180, 980, .4, .28], ['sawtooth', 90, 480, .4, .08], ['sine', 1300, 300, .35, .1, .1]], fanfare: [['square', 523, 523, .1, .13], ['square', 659, 659, .1, .13, .1], ['square', 784, 784, .1, .13, .2], ['square', 1046, 1046, .4, .15, .3]],
    clang: [['triangle', 1180, 1120, .6, .32], ['square', 1870, 1800, .3, .09], ['sine', 2950, 2900, .4, .1], ['n', 0, 0, .05, .5, 0, 7000]], heal: [['sine', 660, 880, .15, .22], ['sine', 880, 1175, .15, .22, .1], ['sine', 1320, 1760, .3, .2, .2]], stun: [['sine', 1300, 700, .12, .18], ['sine', 1300, 700, .12, .16, .12], ['sine', 1300, 600, .2, .14, .24]], grunt: [['sawtooth', 95, 60, .35, .35], ['sawtooth', 130, 72, .3, .2, .05]],
    crate: [['n', 0, 0, .2, .5, 0, 2200], ['square', 660, 1320, .16, .12, .1]], crumble: [['n', 0, 0, .4, .5, 0, 900]], alarm: [['square', 880, 880, .13, .14], ['square', 660, 660, .13, .14, .15], ['square', 880, 880, .13, .14, .3], ['square', 660, 660, .16, .14, .45]], hurt: [['sawtooth', 420, 70, .35, .3], ['sine', 90, 34, .4, 1], ['n', 0, 0, .16, .7, 0, 2000]],
    cock: [['n', 0, 0, .04, .6, 0, 5000], ['n', 0, 0, .05, .7, .13, 3200], ['square', 340, 200, .04, .14, .13]], shot: [['n', 0, 0, .4, 1, 0, 5200, 300], ['sine', 190, 34, .35, 1], ['square', 900, 90, .09, .25]], miss: [['sine', 700, 300, .35, .16]], toss: [['sine', 380, 900, .35, .18]], glass: [['sine', 2600, 2300, .2, .16], ['sine', 3700, 3300, .24, .12, .03], ['n', 0, 0, .16, .4, 0, 9000]], launch: [['n', 0, 0, .5, .7, 0, 1800, 300], ['sine', 90, 900, .5, .3]],
    ghost: [['sine', 340, 170, 1.1, .3], ['sine', 351, 160, 1.1, .3], ['triangle', 170, 90, 1.1, .3]], clash: [['triangle', 2100, 1900, .22, .28], ['square', 3100, 2900, .12, .09], ['n', 0, 0, .06, .5, 0, 8000]], rewind: [['sawtooth', 1200, 120, .9, .1], ['sine', 300, 1300, .9, .18], ['n', 0, 0, .9, .16, 0, 3000]], tick: [['square', 1500, 1500, .03, .16], ['square', 1100, 1100, .03, .12, .1]], lock: [['square', 1300, 1300, .06, .12], ['square', 1300, 1300, .06, .12, .12], ['square', 1750, 1750, .12, .13, .24]],
    arrow: [['n', 0, 0, .14, .5, 0, 7000], ['sine', 1500, 500, .13, .14]], burn: [['n', 0, 0, .9, .5, 0, 1500, 300], ['sawtooth', 70, 45, .8, .2]], fall: [['sine', 1500, 320, .26, .2]], ice: [['sine', 2100, 3100, .3, .14], ['sine', 2700, 3800, .3, .1, .08], ['n', 0, 0, .5, .3, 0, 9000]], ufo: [['sine', 500, 900, .2, .18], ['sine', 900, 500, .2, .18, .2], ['sine', 500, 900, .2, .18, .4], ['sine', 900, 500, .3, .18, .6]], pop: [['sine', 400, 1100, .08, .3], ['n', 0, 0, .12, .3, .05, 5000]], ko: [['sine', 70, 22, 1.4, 1], ['sawtooth', 110, 28, 1.2, .3], ['n', 0, 0, 1.2, .6, 0, 500, 60]],
    cut: [['n', 0, 0, .35, .8, 0, 6000, 900], ['sawtooth', 130, 520, .25, .2], ['sine', 80, 40, .3, .9]], win: [['square', 523, 523, .13, .13], ['square', 523, 523, .13, .13, .15], ['square', 523, 523, .13, .13, .3], ['square', 698, 698, .28, .14, .45], ['square', 659, 659, .13, .13, .75], ['square', 698, 698, .13, .13, .9], ['square', 1046, 1046, .7, .15, 1.05]], lose: [['triangle', 392, 380, .3, .3], ['triangle', 330, 320, .3, .3, .3], ['triangle', 262, 180, .9, .3, .6]]
  };
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 6; out.connect(ac.destination); fxG = ac.createGain(); fxG.gain.value = .55; fxG.connect(out); vo = ac.createGain(); vo.gain.value = 1.25; vo.connect(out); mu = ac.createGain(); mu.gain.value = .16; mu.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate); const x = noise.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; ac.resume(); setInterval(seq, 60);
  }
  function tone(L, dst, t0, k = 1) {
    for (const [w, a, b, d, v, at = 0, f, f2] of L) {
      const t = t0 + at, e = ac.createGain(); e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + d); e.connect(dst);
      if (w === 'n') { const n = ac.createBufferSource(), q = ac.createBiquadFilter(); n.buffer = noise; q.type = 'lowpass'; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d); n.connect(q).connect(e); n.start(t, Math.random() * .4); n.stop(t + d); }
      else { const o = ac.createOscillator(); o.type = w; o.frequency.setValueAtTime(a * k, t); if (b !== a) o.frequency.exponentialRampToValueAtTime(b * k, t + d); o.connect(e); o.start(t); o.stop(t + d + .02); }
    }
  }
  const last = {};
  function fx(k) { if (!on.fx || !ac || ac.state !== 'running' || !D[k]) return; const n = ac.currentTime; if (n - (last[k] || -1) < .035) return; last[k] = n; tone(D[k], fxG, n, .94 + Math.random() * .12); }
  // ---------- Stimmen ----------
  const get = k => buf[k] || wait[k] || (wait[k] = fetch('v/' + k + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(a => new Promise((y, n) => ac.decodeAudioData(a, y, n))).then(b => (buf[k] = b)).catch(() => { delete wait[k]; return null; }));
  let cur = null, curP = -1, curEnd = 0;
  async function say(k, p = 1) { // p = Wichtigkeit; Wichtigeres unterbricht
    if (!on.vo || !ac || ac.state !== 'running') return 0; const b = await get(k); if (!b) return 0; const n = ac.currentTime; if (cur && n < curEnd) { if (p <= curP) return 0; try { cur.stop(); } catch (e) {} }
    cur = ac.createBufferSource(); cur.buffer = b; cur.connect(vo); cur.start(); curP = p; curEnd = n + b.duration; mu.gain.cancelScheduledValues(n); mu.gain.setTargetAtTime(on.mu ? .05 : 0, n, .04); mu.gain.setTargetAtTime(on.mu ? .16 : 0, curEnd, .3); return b.duration;
  }
  const pre = L => { if (ac) L.forEach(get); };
  // ---------- Musik: kurzer Kampf-Loop, wird mit der Spannung dichter ----------
  let nx = 0, i = 0, play = false; const BASS = [45, 45, 57, 45, 45, 57, 45, 55, 41, 41, 53, 41, 43, 43, 55, 43], ARP = [69, 72, 76, 81, 76, 72, 69, 76, 65, 69, 72, 77, 67, 71, 74, 79], hz = m => 440 * 2 ** ((m - 69) / 12);
  function seq() {
    if (!play || !on.mu || ac.state !== 'running') { nx = 0; return; } const L = 60 / (heat > 1 ? 156 : 138) / 4; if (!nx || nx < ac.currentTime) nx = ac.currentTime + .05;
    while (nx < ac.currentTime + .2) {
      const s = i % 16, bar = Math.floor(i / 16) % 8, B = BASS[(bar % 2) * 8 + (s >> 1)] , t = nx;
      if (s % 2 === 0) tone([['sawtooth', hz(B), hz(B), L * 1.7, .5], ['square', hz(B - 12), hz(B - 12), L * 1.7, .35]], mu, t);
      if (s % 4 === 0) tone([['sine', 150, 40, .16, 1.4]], mu, t); if (s % 8 === 4) tone([['n', 0, 0, .13, .9, 0, 5000]], mu, t); if (s % 2 || heat) tone([['n', 0, 0, .03, .35, 0, 12000]], mu, t);
      if (bar > 1 || heat) { const a = ARP[((bar % 2) * 8 + (s % 8)) % 16] + (bar > 5 ? 12 : 0); if (s % 2 === 0 || heat > 1) tone([['square', hz(a), hz(a), L * 1.2, .16]], mu, t); }
      nx += L; i++;
    }
  }
  return { start, fx, say, pre, music(v) { if (v && !play) i = 0; play = v; }, set heat(v) { heat = v; }, set(k, v) { on[k] = v; if (k === 'mu' && mu) mu.gain.value = v ? .16 : 0; }, get ready() { return !!ac; }, names: Object.keys(D) };
})();
