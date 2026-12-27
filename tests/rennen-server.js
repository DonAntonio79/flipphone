// Startet den Server, fährt ein Online-Rennen mit zwei Verbindungen und prüft, dass Duelle daneben weiterlaufen.
const {spawn}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert');
const PORT=18000+Math.random()*2000|0,dir=fs.mkdtempSync(path.join(os.tmpdir(),'flip-')),srv=spawn(process.execPath,[__dirname+'/../server/server.js'],{env:{...process.env,PORT,DATA_DIR:dir,TEST_SPEED:20},stdio:['ignore','pipe','inherit']});
const wait=ms=>new Promise(r=>setTimeout(r,ms)),U=n=>({id:(n+'a'.repeat(24)).slice(0,24),tok:(n+'b'.repeat(40)).slice(0,40)});
const post=async(u,a,d={})=>{const r=await fetch(`http://localhost:${PORT}/`,{method:'POST',body:JSON.stringify({a,...u,...d})});return r.json()};
class C{constructor(u,x){this.u=u;this.got=[];this.w=new WebSocket(`ws://localhost:${PORT}/rennen`);this.w.onopen=()=>this.send({a:'join',...u,...x});this.w.onmessage=e=>this.got.push(JSON.parse(e.data));this.w.onclose=()=>this.closed=true}
  send(o){this.w.send(JSON.stringify(o))}
  async see(k){for(let i=0;i<300;i++){const j=this.got.findIndex(m=>m.k==k);if(j>=0)return this.got.splice(j,1)[0];await wait(20)}throw Error('fehlt: '+k)}
  none(k){assert(!this.got.some(m=>m.k==k),'unerwartet: '+k)}}
const st=(t,y,pts)=>({a:'s',s:[t,y,1,0,20,0,0,0,0,0,0,0,0,0,0,0,pts,0]});
(async()=>{
  await new Promise(r=>srv.stdout.once('data',r));const[a,b,c,d]=['a1','b2','c3','d4'].map(U);for(const u of[a,b,c,d])await post(u,'hello',{name:5});
  // Fremde ohne Anmeldung kommen nicht hinein
  const x=new C(U('zz'),{});await x.see('err');
  // Mit Code: eigenes Bild und Foto nur unter Freunden
  const art='data:image/png;base64,'+'A'.repeat(200000),A=new C(a,{host:1,board:{c1:'#112233',nm:'HALLO',art},av:{i:'frau'}}),w=await A.see('wait');assert.match(w.code,/^[A-Z2-9]{4}$/);
  const F=new C(b,{room:'2222'});await F.see('err');const B=new C(b,{room:w.code,board:{},av:{}}),sa=await A.see('start'),sb=await B.see('start');
  assert.equal(sa.seed,sb.seed);assert.equal(sa.me+sb.me,1);assert.equal(sb.opp.board.art,art);assert.equal(sb.opp.av.i,'frau');assert.equal((await fetch(`http://localhost:${PORT}/`).then(r=>r.json())).rennen,1);
  // Vor dem Start zählt nichts
  A.send({a:'rail',i:3});await wait(100);A.none('first');
  // Gleichzeitig läuft ein normales Duell
  await post(c,'join',{type:'elo',inp:'finger'});const du=await post(d,'join',{type:'elo',inp:'finger'});assert.equal(du.st,'match');
  await wait(sa.in);A.send(st(.1,100,50));B.send(st(.1,104,0));const s=await B.see('s');assert.equal(s.s[1],100);
  A.send({a:'rail',i:3});assert.equal((await A.see('first')).me,1);assert.equal((await B.see('first')).me,0);B.send({a:'rail',i:3});await wait(80);B.none('first');
  A.send({a:'shove',d:1});assert.equal((await B.see('shoved')).d,1);A.send({a:'shove',d:1});await wait(80);B.none('shoved');
  // Kurz weg und wieder da
  B.w.close();await wait(100);const B2=new C(b,{id2:sb.id}),re=await B2.see('start');assert.equal(re.re,1);assert.deepEqual(re.first,[[3,0]]);
  // Ziel nur, wer dort ist
  B2.send({a:'goal',t:.2,pts:99999});await wait(80);A.none('goal');A.send(st(1,2300,900));A.send({a:'goal',t:1,pts:900});await B2.see('goal');await wait(600);B2.send(st(2,2300,400));B2.send({a:'goal',t:9999,pts:400});
  const ea=await A.see('end'),eb=await B2.see('end');assert.equal(ea.why,'');assert.equal(ea.r.win,true);assert.equal(eb.r.win,false);assert.equal(ea.r.A,eb.r.B);assert.equal(ea.r.A,900+ea.r.bonus);assert(ea.r.bonus>0);
  // Revanche, dann gibt einer auf
  A.send({a:'again'});await B2.see('again');B2.send({a:'again'});const n=await A.see('start');assert.notEqual(n.id,sa.id);await B2.see('start');B2.send({a:'leave'});const e2=await A.see('end');assert.equal(e2.why,'weg');assert.equal(e2.r.win,true);await A.see('gone');A.w.close();
  // Fremde: kein eigenes Bild; Verbindung reißt ganz ab
  const Q=new C(a,{board:{nm:'HALLO',art}}),q=await Q.see('wait');assert.equal(q.code,'');const V=new C(b,{board:{}}),v=await V.see('start');assert.equal(v.opp.board.art+v.opp.board.nm,'');Q.w.close();assert.equal((await V.see('end')).why,'weg');
  // Unbekanntes Rennen nach Server-Neustart
  const L=new C(c,{id2:'nix'});await L.see('lost');
  // Das Duell ist normal gewertet, das Rennen hat keine Elo geschrieben
  let box=[];for(let i=0;i<60&&!box.length;i++){box=(await post(c,'poll',{end:true})).box||[];await wait(100)}assert.equal(box.length,1);const h=await post(a,'hello');assert.deepEqual([h.elo,h.w,h.l,h.d],[{},0,0,0]);
  console.log('Online-Rennen: Start, Stange, Schubser, Abbruch, Ziel und Revanche in Ordnung. Duelle unverändert.');srv.kill();process.exit(0)
})().catch(e=>{console.error(e);srv.kill();process.exit(1)});
