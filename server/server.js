/* Flip-Phone-Server: Gegnersuche, Punkte, Elo, Board-Einsatz. Braucht nur Node, keine Pakete. */
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const core=new Function(fs.readFileSync(path.join(__dirname,'core.js'),'utf8')+';return{TRICKS,ptsFor,comboStep,COMBO_MS,superHit,SUPER,chargeAdd,sjPts,SJUMP,eloNew,cleanBoard,cleanAv,worth,fairPair,abOf,abPts,abFill,abGap,abSup,nameOf,raceEnd,RACE}')();
const DIR=process.env.DATA_DIR||process.env.RAILWAY_VOLUME_MOUNT_PATH||path.join(__dirname,'data'),FILE=path.join(DIR,'daten.json'),PORT=process.env.PORT||8080,SPEED=+process.env.TEST_SPEED||1;
fs.mkdirSync(DIR,{recursive:true});
let db={users:{}};try{db=JSON.parse(fs.readFileSync(FILE,'utf8'))}catch{}
let dirty=false;const flush=()=>{if(!dirty)return;dirty=false;const t=FILE+'.tmp';fs.writeFileSync(t,JSON.stringify(db));fs.renameSync(t,FILE)};
setInterval(flush,3000).unref();for(const s of['SIGTERM','SIGINT'])process.on(s,()=>{endAll();flush();process.exit(0)});
const byId=new Map(core.TRICKS.map(t=>[t.id,t])),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const queue=[],matches=new Map(),inMatch=new Map(),LEN={elo:60000/SPEED,board:180000/SPEED},LEAD=5000/SPEED,GRACE=3500/SPEED;
const err=(m,c=400)=>Object.assign(Error(m),{c});
const elo=(u,i)=>u.elo[i]??1000;
/* Das Profilbild geht nur mit, bis die App es hat: Im laufenden Duell fragt sie mit na (kein Bild). */
const pub=(m,k,d)=>{const o=m.p[1-k],now=Date.now();return{st:'match',mid:m.id,type:m.type,inp:m.p[k].inp,startIn:m.t0-now,left:m.t0+m.len-now,len:m.len,opp:{name:o.name,elo:o.elo,board:o.board,score:o.score,combo:o.combo.n,...(m.p[k].v>=8&&!d.na?{av:o.av}:{}),sup:Object.values(o.sup.ok).reduce((a,x)=>a+x.length,0)},score:m.p[k].score}};
function pair(a,b){
  const free=!!a.code,m={id:crypto.randomUUID(),type:a.type,len:LEN[a.type],t0:Date.now()+LEAD,done:false,p:[a,b].map(q=>{const u=db.users[q.id];return{id:q.id,v:q.v,inp:q.inp,name:core.nameOf(u.name),elo:elo(u,q.inp),board:core.cleanBoard(q.board,free),av:core.cleanAv(q.av,free),bid:q.bid,ride:q.ride,score:0,rep:{},combo:{n:0,ids:[]},sup:{ok:{},done:0},ch:0,sju:0,at:0,n:0,end:false}})};
  matches.set(m.id,m);inMatch.set(a.id,m.id);inMatch.set(b.id,m.id);for(const q of[a,b]){const i=queue.indexOf(q);if(i>=0)queue.splice(i,1)}}
/* Sammelboards kennt erst Version 3.5 (v>=5), Technik erst 3.7 (v>=7), die Comic-Motive erst 3.8 (v>=8); ältere Apps würden ein gewonnenes Board ohne sie speichern */
const NEU8=new Set(['comic','kritzel','pixel','kirsch','suess','wild','ytwok','neon','allee','manga','mecha','band','drache']);
const okSk=(a,b)=>a.v>=b.min&&b.v>=a.min;
function matchmake(){
  const now=Date.now();for(let i=queue.length-1;i>=0;i--)if(now-queue[i].seen>12000)queue.splice(i,1);
  for(const a of[...queue]){if(a.code||!queue.includes(a))continue;const ea=elo(db.users[a.id],a.inp),c=queue.filter(b=>b!==a&&!b.code&&b.type==a.type&&b.inp==a.inp&&(a.type!='board'||okSk(a,b)&&core.fairPair(a.val,b.val,now-Math.min(a.t,b.t)))&&Math.abs(elo(db.users[b.id],b.inp)-ea)<=100+(now-Math.min(a.t,b.t))/1000*25).sort((x,y)=>Math.abs(elo(db.users[x.id],x.inp)-ea)-Math.abs(elo(db.users[y.id],y.inp)-ea))[0];if(c)pair(a,c)}}
function settle(m){
  if(m.done)return;m.done=true;const[a,b]=m.p,s=a.score==b.score?.5:a.score>b.score?1:0,same=a.inp==b.inp;
  m.p.forEach((q,k)=>{const u=db.users[q.id],o=m.p[1-k],r=k?1-s:s,old=elo(u,q.inp);let ne=old;if(same&&m.type=='elo')ne=core.eloNew(q.elo,o.elo,r);u.elo[q.inp]=ne;u[r==1?'w':r?'d':'l']++;
    const res={mid:m.id,type:m.type,r,score:q.score,opp:{name:o.name,score:o.score},elo:ne,de:ne-old,coins:m.type=='elo'?(r==1?50:r?0:-50):0};
    if(m.type=='board'){res.bid=q.bid;res.keep=r>0;if(r==1)res.won=o.board}
    u.box.push(res);if(u.box.length>10)u.box.shift();inMatch.delete(q.id)});
  dirty=true;matches.delete(m.id)}
const endAll=()=>{for(const m of matches.values())settle(m)};
setInterval(()=>{matchmake();const now=Date.now();for(const m of matches.values())if(now>m.t0+m.len+GRACE||m.p.every(q=>q.end))settle(m)},250).unref();
const A={
  hello:(u,d)=>{if(Number.isInteger(d.name)&&d.name>=0&&d.name<12960){u.name=d.name;dirty=true}if(d.av){const i=core.cleanAv({i:d.av}).i;if(i!=u.av){u.av=i;dirty=true}}return{name:core.nameOf(u.name),elo:u.elo,w:u.w,l:u.l,d:u.d,online:new Set([...queue.map(q=>q.id),...inMatch.keys()]).size}},
  join:(u,d,id)=>{if(inMatch.has(id))return A.poll(u,d,id);const type=d.type=='board'?'board':'elo',inp=d.inp=='finger'?'finger':'wurf';let code='';
    if(d.room){code=String(d.room).toUpperCase();if(!/^[A-Z2-9]{4}$/.test(code))throw err('Ungültiger Code')}else if(d.host){do code=Array.from(crypto.randomBytes(4),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');while(queue.some(q=>q.code==code))}
    const i=queue.findIndex(q=>q.id==id);if(i>=0)queue.splice(i,1);const cb=core.cleanBoard(d.board,true),me={id,type,inp,v:+d.v||0,ride:core.abOf(d.ride?.sk,d.ride?.l,d.ride?.tq),min:!cb.sk&&NEU8.has(cb.pt)?8:cb.tq.some(l=>l)?7:cb.sk?5:0,val:core.worth(cb),board:d.board,av:d.av,bid:String(d.bid||'').slice(0,20),t:Date.now(),seen:Date.now(),code};
    if(d.room){const h=queue.find(q=>q.code==code);if(!h)throw err('Kein Duell mit diesem Code gefunden',404);if(h.type!=type)throw err(h.type=='board'?'Das ist ein Board-Duell. Wähle erst Board-Duell und deinen Einsatz.':'Das ist ein Elo-Duell. Wähle erst Elo-Duell.');if(type=='board'&&!okSk(h,me))throw err('Für dieses Board-Duell braucht ihr beide die neueste Version.');pair(h,me);return A.poll(u,d,id)}
    queue.push(me);matchmake();return inMatch.has(id)?A.poll(u,d,id):{st:'wait',code}},
  leave:(u,d,id)=>{const i=queue.findIndex(q=>q.id==id);if(i>=0)queue.splice(i,1);return{st:'idle'}},
  poll:(u,d,id)=>{const m=matches.get(inMatch.get(id));if(m){const k=m.p.findIndex(q=>q.id==id);if(d.end&&Date.now()>=m.t0+m.len)m.p[k].end=true;return pub(m,k,d)}const q=queue.find(q=>q.id==id);if(q){q.seen=Date.now();return{st:'wait',code:q.code}}return{st:'idle',box:u.box}},
  hit:(u,d,id)=>{const m=matches.get(inMatch.get(id));if(!m||m.id!=d.mid)throw err('Kein laufendes Duell',409);const q=m.p.find(q=>q.id==id),now=Date.now(),t=byId.get(d.t);
    if(!t||typeof d.q!='number'||!(d.q>=0&&d.q<=1))throw err('Ungültiger Trick');if(now<m.t0-800||now>m.t0+m.len+GRACE)throw err('Außerhalb der Zeit',409);if(q.n>=(now-m.t0+1500)*SPEED/650+2)throw err('Zu schnell',429);
    q.n++;const c=q.rep[t.id]||0;q.rep[t.id]=c+1;
    /* Pause zwischen zwei Tricks meldet die App; deutlich länger auseinander liegende Treffer sind nie eine Kombo */
    const gap=q.at&&now-q.at<core.COMBO_MS[q.inp]+5000?d.gap:NaN;q.at=now;
    const cn=core.comboStep(q.combo,t.id,d.q,gap,q.inp,core.abGap(q.ride));
    let sj=false,pts=core.ptsFor(t,d.q,c,!!d.nollie,cn);
    /* Supersprung nur, wenn die Dose nach Zählung des Servers (fast) voll war */
    if(d.sj&&q.ch>=.85){q.ch=0;q.sju=now+(q.inp=='wurf'?60000:7000)/SPEED;q.sjn=q.inp=='wurf'?core.SJUMP.throws:8}
    sj=!!d.sj&&now<q.sju&&q.sjn-->0;pts=core.abPts(q.ride,pts,{q:d.q,n:cn,k:c,sj,v:t.v});
    if(sj)pts=core.sjPts(pts);else q.ch=core.chargeAdd(q.ch,pts*core.abFill(q.ride));q.score+=pts;
    /* si und sj schickt erst Version 3.3; ältere Apps spielen ohne Super-Kombo weiter */
    if(d.si!=null&&core.superHit(q.sup,m.id,d.si,t.id,d.q))q.score+=core.SUPER.pts+core.abSup(q.ride);return pub(m,m.p.indexOf(q),d)},
  ack:(u,d)=>{u.box=u.box.filter(r=>r.mid!=d.mid);dirty=true;return{ok:1}},
  top:(u,d)=>{const i=d.inp=='finger'?'finger':'wurf';return{top:Object.values(db.users).filter(x=>x.elo[i]!=null&&x.w+x.l+x.d>0).sort((a,b)=>b.elo[i]-a.elo[i]).slice(0,20).map(x=>({name:core.nameOf(x.name),av:x.av,elo:x.elo[i],w:x.w,l:x.l,me:x===u}))}},
};
const hits=new Map();setInterval(()=>hits.clear(),60000).unref();
const web=http.createServer((q,r)=>{
  const out=(c,o)=>{r.writeHead(c,{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*','access-control-allow-headers':'content-type','cache-control':'no-store'});r.end(JSON.stringify(o))};
  if(q.method=='OPTIONS')return out(200,{});if(q.method!='POST')return out(200,{ok:'Flip-Phone-Server läuft',spieler:Object.keys(db.users).length,duelle:matches.size,rennen:race.count()});
  let n=0;const b=[];q.on('data',c=>{n+=c.length;if(n>500000){out(413,{e:'Zu groß'});q.destroy()}else b.push(c)});
  q.on('end',()=>{if(r.writableEnded)return;try{
    let d;try{d=JSON.parse(Buffer.concat(b))}catch{throw err('Kein JSON')}
    if(!d||!/^[a-z0-9]{16,40}$/.test(d.id)||!/^[a-z0-9]{24,80}$/.test(d.tok))throw err('Anmeldung fehlt',401);
    const h=(hits.get(d.id)||0)+1;hits.set(d.id,h);if(h>400)throw err('Zu viele Anfragen',429);
    let u=Object.hasOwn(db.users,d.id)?db.users[d.id]:null;if(!u){if(d.a!='hello')throw err('Unbekannter Spieler',401);u=db.users[d.id]={tok:hash(d.tok),name:0,elo:{},w:0,l:0,d:0,box:[]};dirty=true}
    if(u.tok!=hash(d.tok))throw err('Falscher Schlüssel',403);if(!Object.hasOwn(A,d.a))throw err('Unbekannte Aktion');
    out(200,A[d.a](u,d,d.id))}catch(e){if(!e.c)console.error(e);out(e.c||500,{e:e.c?e.message:'Serverfehler'})}});
});
/* Online-Rennen laufen über WebSocket in rennen.js und berühren Duelle und Elo nicht */
const race=require('./rennen.js')(web,{core,speed:SPEED,user:(id,tok)=>{const u=Object.hasOwn(db.users,id)?db.users[id]:null;return u&&u.tok==hash(tok)?u:null}});
web.listen(PORT,()=>console.log('Server läuft auf Port',PORT));
