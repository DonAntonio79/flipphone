/* ---------- Ablauf, Steuerung, Bild und Ton ---------- */
const $=i=>document.getElementById(i),nf=n=>Math.round(n).toLocaleString('de-DE'),sec=t=>t.toFixed(1).replace('.',',')+' s';
/* Gleicher Spielstand wie index.html; alles zum Rennen liegt unter mem.race */
let mem={goofy:false,snd:true,voice:true,xp:0,coins:300,board:{...BASE},day:null,streak:0,last:'',got:{},ab:{},ap:{},had:{},av:'mann',avp:'',avo:false,name:0,srv:'',id:'',tok:''};try{Object.assign(mem,JSON.parse(localStorage.getItem('flipphone')||'{}'))}catch{}
mem.board={...BASE,...mem.board};mem.board.tq=cleanTq(mem.board.tq);const pref=mem.race={foe:'toast',art:'bot',runs:0,best:0,won:{},seen:false,...mem.race};
const save=()=>{try{localStorage.setItem('flipphone',JSON.stringify(mem))}catch{}},buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
const foe=()=>FOES.find(f=>f.id==pref.foe)||FOES[0],foeName=()=>G?.opp?.name||SKINS[foe().id].n;
const face=a=>a?.p||avaUrl(Object.hasOwn(AVA,a?.i)?a.i:'mann'),RIDE=abOf(mem.board.sk,mem.ab[mem.board.sk]||1,mem.board.tq);
/* fremdes Board: nur bekannte Teile übernehmen */
const san=b=>{const c=cleanBoard(b,true),o={...BASE};for(const k in KIND)if(Object.hasOwn(KIND[k],c[k]))o[k]=c[k];for(const k of['c1','c2','c3','cg','cw','nm','art','sk'])o[k]=c[k];return o};
const pic=u=>new Promise(r=>{if(!u)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});

/* ----- Ton ----- */
let ac,out,roll,grd,noiseB;
function audio(){try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const a=noiseB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  const loop=(ty,f,q)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseB;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();return{b,g}};roll=loop('lowpass',300,1);grd=loop('bandpass',3200,7)}ac.resume()}catch{}}
function tone(f,d,ty='square',v=.12,at=0,f2){if(!mem.snd||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d)}
function hiss(d,v,f,q=1,ty='highpass',f2,at=0){if(!mem.snd||!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+at;s.buffer=noiseB;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const clips={};async function say(k,vol=.9){if(!mem.voice||!ac||!STIMME[k])return;try{const b=await(clips[k]??=ac.decodeAudioData(Uint8Array.from(atob(STIMME[k].a),c=>c.charCodeAt(0)).buffer)),s=ac.createBufferSource(),g=ac.createGain();g.gain.value=vol;s.buffer=b;s.connect(g).connect(out);s.start()}catch{}}
/* Hip-Hop-Schleife, läuft mit dem Tempo etwas schneller */
let mus={i:0,t:0};function music(){if(!ac||!mem.snd||!G||!G.race.on||paused)return;const S=60/(92+G.race.r[0].v*.35)/4;if(mus.t<ac.currentTime)mus.t=ac.currentTime+.05;while(mus.t<ac.currentTime+.18){const i=mus.i++%32,s=i%16,at=mus.t-ac.currentTime;if([0,3,10].includes(s)||i==23)tone(140,.18,'sine',.42,at,42);if(s==4||s==12)hiss(.12,.17,1700,1,'highpass',0,at);if(s%2==0)hiss(.03,.05,8000,1,'highpass',0,at);const B={0:55,3:55,6:65.4,10:49,14:58.3}[s];if(B)tone(B*(i>15&&s>7?1.122:1),.2,'triangle',.24,at);mus.t+=S*(s%2?.92:1.08)}}

/* ----- Zustand ----- */
let R=null,W3={},G=null,paused=false,parts=[],cam=[0,0],shake=0,fovX=0,last=0,fc=0,ft=0,mt=0;
function boot(){try{R=new GL3.Renderer($('gl'))}catch(e){R=null;console.warn(e);return}
  W3={city:[0,1,2].map(k=>R.up(cityMesh(k))),can:R.up(canMesh()),s1:R.up(shoeMesh('#e8352a')),s2:R.up(shoeMesh('#e8352a')),me:null,foe:{},opp:null,trk:null,key:''};
  const M=R;pic(mem.board.sk?'':mem.board.art).then(a=>{if(R==M)W3.me=dressBoard(R,mem.board,a)});if(G?.opp)wearOpp()}
/* Board des Online-Gegners */
function wearOpp(){const b=san(G.opp.board),me=G;W3.opp?.free();W3.opp=null;pic(b.art).then(a=>{if(G==me&&R)W3.opp=dressBoard(R,b,a)})}
const foeB=id=>W3.foe[id]??=dressBoard(R,{...BASE,sk:id,c1:SKINS[id].c[0],c2:SKINS[id].c[1],c3:SKINS[id].c[2],cw:'#fff6e0'});
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();R=null});$('gl').addEventListener('webglcontextrestored',boot);

/* o: {seed,me,opp} vom Server, ohne o gegen den Computer */
function start(o){
  const n=o?NET:null,seed=o?.seed??(Math.random()*1e9|0),race=new Race(seed,{lane:o?o.me*2:0,ride:RIDE,net:n});if(n)n.race=race;
  G={race,net:n,opp:o?.opp||null,bot:n?null:new Bot(race,race.r[1],foe(),seed),cd:3.2,cn:9,push:9,mood:'n',mu:0,over:0,anim:[{},{}],goal:0,res:null};parts=[];cam=[race.r[0].x,0];paused=false;
  race.r[0].onAir=air;race.r[0].onLand=landing;fg.reset();ptr.clear();if(n)wearOpp();
  for(const i of['end','pause','how','warte'])$(i).hidden=true;$('menu').classList.remove('on');$('hud').hidden=false;$('nB').textContent=foeName();$('msg').textContent=$('gain').textContent='';hintDone={};mus={i:0,t:0};
  $('aA').src=face({i:mem.av,p:mem.avo?mem.avp:''});$('aB').hidden=!n;if(n)$('aB').src=face(cleanAv(G.opp.av,true))}
function menu(){G=null;NET?.close();NET=null;for(const i of['hud','end','pause','warte'])$(i).hidden=true;$('menu').classList.add('on');foes();quiet()}
const quiet=()=>{if(ac){roll.g.gain.value=0;grd.g.gain.value=0}};

/* ----- Online: Gegner suchen, Verbindung, Revanche ----- */
let NET=null,seek=0;const mM=s=>$('mM').textContent=s;
const waitUI=(h,c,m)=>{$('warte').hidden=false;$('wT').textContent=h;$('wC').textContent=c||'';$('wM').textContent=m};
async function online(x){
  mM('');NET?.close();NET=null;waitUI('Verbinde','','Einen Moment.');const url=(mem.srv||SRV).replace(/\/+$/,''),me=++seek;
  try{const c=new AbortController(),to=setTimeout(()=>c.abort(),9000),r=await fetch(url+'/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({a:'hello',id:mem.id,tok:mem.tok,name:mem.name,av:mem.av}),signal:c.signal});clearTimeout(to);if(!r.ok)throw 0}
  catch{if(me==seek){$('warte').hidden=true;mM('Keine Verbindung zum Server. Prüfe dein Internet.')}return}
  if(me!=seek)return;const n=NET=new Netz(url,{id:mem.id,tok:mem.tok,...x,board:mem.board,av:{i:mem.av,p:mem.avo?mem.avp:''}},(k,d)=>{if(n==NET)netEv(k,d)})}
function netEv(k,d){
  if(k=='wait')d.code?waitUI('Dein Code',d.code,'Dein Freund tippt ihn bei „Rennen“ unter „Mit Freund“ ein. Lass das Spiel so lange offen.'):waitUI('Suche einen Gegner','','Gerade wartet niemand. Lass das Spiel offen, oder fahr mit einem Freund per Code.');
  if(k=='start'){start(d);buzz(80)}
  if(k=='err'){NET=null;$('warte').hidden=true;mM(d.e)}
  if(k=='weg'&&G&&!G.over)msg('Verbindung weg','bad');if(k=='zurueck')msg('Wieder da!');
  if(k=='end'&&G){G.res=d;G.goal=d.why?9:Math.max(G.goal,.001)}
  if(k=='again'&&G?.over)$('eS').textContent=foeName()+' will eine Revanche!';
  if(k=='gone'&&G){G.left=1;if(G.over)rematch()}
  if(k=='zu'||k=='lost'){NET=null;if(G&&!G.over){menu();mM('Die Verbindung ist abgerissen. Das Rennen zählt nicht.')}else if(G){G.left=1;rematch()}else{$('warte').hidden=true;mM('Die Verbindung ist abgerissen. Versuch es noch einmal.')}}}
const rematch=()=>{$('noch').disabled=!!(G.net&&G.left);$('noch').textContent=!G.net?'Nochmal':G.left?foeName()+' ist weg':'Revanche'};
function foes(){for(const b of $('art').children)b.setAttribute('aria-pressed',b.dataset.v==pref.art);$('foes').hidden=pref.art!='bot';$('fr').hidden=pref.art!='freund';$('onl').hidden=pref.art!='net';$('los').hidden=pref.art=='freund';$('los').textContent=pref.art=='net'?'Gegner suchen':'Los!';
  $('foes').innerHTML=FOES.map(f=>`<button data-f="${f.id}" aria-pressed="${f.id==pref.foe}"><canvas width="228" height="252"></canvas><b>${SKINS[f.id].n}</b><small>${f.lv}${pref.won[f.id]?', '+pref.won[f.id]+'× besiegt':''}</small></button>`).join('');
  for(const e of $('foes').children){const g=e.querySelector('canvas').getContext('2d'),s=SKINS[e.dataset.f];g.save();g.translate(-14,-20);g.scale(.5,.5);s.bg(g);g.restore();g.translate(114,126);g.scale(.36,.36);s.f(g,'n')}}

/* ----- Meldungen ----- */
let msgT=0,gainT=0,gainN=0;
function msg(s,c=''){const e=$('msg');e.className=c;e.textContent=s;void e.offsetWidth;e.classList.add('on');msgT=1.3}
function gain(n){gainN=gainT>0?gainN+n:n;gainT=1.1;$('gain').textContent='+'+gainN}
const at=(r,z=0)=>[r.x,r.y,r.z+z];
function puff(p,n,cols,pow=1,l=.6,s=.16){for(let i=0;i<n&&parts.length<350;i++){const a=Math.random()*6.283,q=(.4+Math.random())*pow;parts.push({p:[p[0]+Math.cos(a)*.4,p[1]+Math.sin(a)*.9,p[2]+.1],v:[Math.cos(a)*q*2,Math.sin(a)*q*2+(p[3]||0),(1+Math.random()*2.4)*pow],c:HX(cols[i%cols.length]),a:1,s:s*(.6+Math.random()*.8),l:l*(.6+Math.random()*.7),g:6})}}
const PARTY=['#ffd23f','#ff5fa2','#37e0ff','#ffffff','#2fd07f'];
function events(){const g=G.race;for(const e of g.ev.splice(0)){const me=e.r==g.r[0],r=e.r,near=Math.abs(r.y-g.r[0].y)<25,v=me?1:near?.35:0,k=e.k;
  if(k=='pts'){if(me){gain(e.p);if(e.why=='first'){msg('Erster drauf!','hot');tone(784,.1,'square',.08);tone(1175,.2,'square',.08,.09)}if(e.why=='clean')msg('Sauber!');if(e.why=='can'){tone(1320,.08,'square',.08);tone(1760,.12,'square',.08,.06)}if(e.why=='trick'){msg(STIMME[e.t.id]?.n||e.t.n,e.n>2?'hot':'');say(e.t.id);buzz(40);const H={3:'fresh',4:'nice',5:'fire',6:'sick',7:'insane',8:'unstop'}[Math.min(8,e.n)];if(H)setTimeout(()=>say(H,.8),650);
      puff(at(r),14+e.n*8,PARTY,1.1+e.n*.12,.9);for(let i=0;i<Math.min(5,e.n);i++)tone([392,523,659,784,1047][i],.12,'square',.07,i*.07)}}}
  if(k=='push'){if(me){G.push=0;hiss(.12,.1+.12*e.q,900,1,'bandpass',500);hintDone.push=(hintDone.push||0)+1}else G.anim[1].push=0}
  if(k=='jump'&&v){tone(150,.07,'triangle',.4*v);hiss(.06,.2*v,2500);if(me){hintDone.jump=1;if(e.hi){msg('Super Absprung!','hot')}else if(e.ramp)say('fresh',.7)}}
  if(k=='land'&&v){hiss(.1,.25*v,500,1,'lowpass');puff(at(r),10,['#e9e4da'],.8,.5,.3)}
  if(k=='grind'){if(me){buzz(30);hintDone.rail=1}hiss(.15,.25*v,3500,4,'bandpass')}
  if(k=='full'&&me){tone(660,.1,'square',.09);tone(990,.1,'square',.09,.1);tone(1320,.2,'square',.09,.2)}
  if(k=='turbo'&&v){hiss(1.1,.3*v,500,1.5,'bandpass',4200);if(me){msg('Turbo!','hot');say('fire');buzz(60)}}
  if(k=='shove'){shake=.35;puff(at(r,.4),16,['#ffffff','#ffd23f'],1.2);tone(110,.18,'sawtooth',.2);hiss(.1,.3,900);buzz(70);if(me){msg('Weggeschubst!','hot');mood('s',1.6)}else{msg('Autsch!','bad');mood('h',1.6)}}
  if(k=='bounce'&&me){tone(120,.1,'sawtooth',.12);msg('Abgeprallt')}
  if(k=='late'&&me){msg('Zu spät gesprungen','bad');tone(170,.16,'sawtooth',.12);buzz(80);shake=.25}
  if(k=='trip'){if(me){msg({box:'Rums!',flip:'Zu spät gedreht',rail:'Gekippt!'}[e.why],'bad');tone(170,.16,'sawtooth',.14);tone(110,.25,'sawtooth',.14,.12);buzz([60,40,60]);shake=.4}else mood('w',1);puff(at(r),14,['#e0a566','#e9e4da'],1.2)}
  if(k=='goal'){if(me){fg.reset();msg('Im Ziel!','hot');say('legend');for(let i=0;i<5;i++)puff([(i-2)*2,r.y+6,1],30,PARTY,2.2,1.5,.22);G.goal=G.goal||.001}else{msg(foeName()+' ist im Ziel','bad');mood('h',9)}}}}
const mood=(m,t)=>{G.mood=m;G.mu=t};

/* ----- Hinweise für die ersten beiden Rennen ----- */
let hintDone={};
function hint(){let g='',s='';const a=G.race.r[0],T=G.race.tr.P;if(pref.runs<2&&!a.done){
  if(a.st=='rail'&&a.s.rails<4){g='tp';s=Math.abs(a.b)<.12?'Halt die Balance':a.b<0?'Tippe rechts':'Tippe links'}
  else if(a.st=='roll'){const n=G.race.near(a.y).find(p=>p.k!='can'&&p.y>a.y&&p.y<a.y+52&&(p.lane==a.lane||p.k=='rail'));
    if((hintDone.push||0)<6||a.v<12){g='dn';s='Schnell nach unten wischen'}
    else if(a.can>=1&&!hintDone.turbo){g='cn';s='Dose voll: antippen für Turbo'}
    else if(n?.k=='rail'&&a.s.rails<3){if(n.lane!=a.lane){g='lr';s='Zur Stange wischen'}else{g='up';s=n.y-a.y<14?'Jetzt hoch wischen!':'Im gelben Feld hoch wischen'}}
    else if(n?.k=='box'&&a.s.falls<4&&a.y<900){g='lr';s='Ausweichen oder drüberspringen'}}
  else if(a.st=='air'&&a.air&&a.s.tricks<3){g='lr';s='Jetzt ein Trick: zur Seite wischen'}}
  $('zone').classList.toggle('on',pref.runs<4&&a.st=='air'&&a.air>0);
  const e=$('hint');e.classList.toggle('on',!!s);if(s){e.firstElementChild.className='g '+g;if(e.lastElementChild.textContent!=s)e.lastElementChild.textContent=s}}

/* ----- Finger ----- */
/* Am Boden löst ein Wisch sofort aus. In der Luft übernimmt die Trick-Erkennung aus Flip Phone (Fingers in core.js):
   über dem Board = vorderer Fuß, darunter = hinterer Fuß. */
const ptr=new Map();let got=null;const fg=new Fingers(r=>got=r);fg.can=()=>false;fg.goofy=mem.goofy;
/* Abheben: Wer gerade wischt, um zu springen oder anzuschieben, macht damit noch keinen Trick */
function air(){for(const[i,p]of ptr)if(p.ok)fg.p.delete(i);fg.W=Math.min(innerWidth,480);fg.mid=innerHeight*.6;fg.air=9;const t=performance.now();fg.now=t;fg.pop(t);for(const[i,p]of ptr)if(!p.ok&&fg.p.has(i))p.fg=1}
function landing(){if(fg.st!='air')return null;G.race.r[0].want=turnOf(fg.total());got=null;fg.air=0;fg.tick(performance.now());fg.p.clear();if(!got)return null;const c=classify(got);return{t:c.t,k:got.k}}
function act(k,q){const g=G?.race,a=g?.r[0];if(!a||paused)return;let ok=1;if(k=='dn')ok=g.push(a,q)||a.st!='air';if(k=='up')ok=g.jump(a)||a.st!='air';if(k=='l'||k=='r')ok=g.side(a,k=='l'?-1:1)||a.st!='air';
  if(k=='tl')g.tap(a,-1);if(k=='tr')g.tap(a,1);if(k=='go'&&g.boost(a))hintDone.turbo=1;if(!ok)G.buf={k,q,t:.45}}
const area=$('gl');
area.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(!G)return;const p={x:e.clientX,y:e.clientY,t:e.timeStamp},a=G.race.r[0];ptr.set(e.pointerId,p);
  /* Kurz vor der Landung reicht die Zeit für keinen Trick mehr: Der Wisch gilt dann schon für den Boden */
  if(a.st!='air'||a.air&&G.race.airLeft(a)>.34){p.fg=a.st=='air';fg.down(e.pointerId,e.clientX,e.clientY,performance.now())}
  act(e.clientX<innerWidth/2?'tl':'tr')});
addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||!G)return;const L=e.getCoalescedEvents?.();for(const c of L?.length?L:[e]){fg.now=performance.now();fg.move(e.pointerId,c.clientX,c.clientY);if(p.ok||p.fg)continue;
  const dx=c.clientX-p.x,dy=c.clientY-p.y,ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<30)continue;p.ok=1;
  if(ay>ax)dy>0?act('dn',Math.hypot(dx,dy)/Math.max(12,c.timeStamp-p.t)/1.5):act('up');else act(dx<0?'l':'r')}});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{ptr.delete(e.pointerId);fg.up(e.pointerId)});
$('can').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!G)return;const a=G.race.r[0];if(a.can>=1)act('go');else if(a.turbo<=0)ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})});
addEventListener('keydown',e=>{if(!G||e.repeat)return;const k={ArrowDown:'dn',ArrowUp:'up',ArrowLeft:'l',ArrowRight:'r',a:'tl',d:'tr',' ':'go'}[e.key];if(k){e.preventDefault();audio();act(k,.7)}});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ----- Bild ----- */
const qx=a=>qv([1,0,0],a),qy=a=>qv([0,1,0],a),qz=a=>qv([0,0,1],a);
function boardPose(r,an,dt,T){
  let q=[1,0,0,0];const lean=clamp((LX[r.lane]-r.x)*.22,-.35,.35);an.y=(an.y||0)+((r.st=='roll'?-lean*.7:0)-(an.y||0))*Math.min(1,dt*12);q=qm(q,qz(an.y));
  const pt=r.st=='air'?clamp(r.vz*.035,-.22,.42):r.ramp?.235:r.turbo>0&&r.st=='roll'?.1:0;an.p=(an.p||0)+(pt-(an.p||0))*Math.min(1,dt*14);q=qm(q,qx(an.p));
  q=qm(q,qy(r.st=='rail'?r.b*.62:lean));
  if(r.stun>0)q=qm(q,qz(Math.sin(r.stun*22)*r.stun*.6));
  const base=q,W=r.rot.map(x=>x/D);if(r.rev)q=qm(q,qz(Math.PI));if(r.rot.some(x=>x))q=qm(qm(qm(q,qz(W[1])),qx(W[2])),qy(W[0]));
  /* Füße heben ab, solange sich das Board dreht */
  const busy=r.st=='air'&&r.want.some((w,i)=>Math.abs(w-r.rot[i])>8);an.f=(an.f||0)+((busy?.75:0)-(an.f||0))*Math.min(1,dt*(busy?22:14));
  return{q,base,p:[r.x,r.y,r.z+.4]}}
const myMood=a=>a.stun>0?'s':a.st=='air'?'w':a.combo.n>2?'h':'n';
function item(b,m,q,p){const t=b.moods[m]||b.moods.n;return{m:b.m,M:GL3.mat(q,p),tA:t[0],tG:t[1],fin:b.fin}}
function scene(dt,T){
  const items=[],L=innerWidth/innerHeight;let eye,look,fov=1.12,shift=0,y;
  if(!G){y=T*4%(CH*300);const w=.35+Math.sin(T*.5)*.25,q=qm(qz(w),qm(qx(.28),qy(Math.sin(T*.9)*.35)));items.push(item(foeB(pref.foe),Math.sin(T*.8)>.6?'h':'n',q,[1.05,y+.7,1.5+Math.sin(T*1.7)*.1]));if(W3.me)items.push(item(W3.me,'n',qm(qz(w-.6),qm(qx(.3),qy(Math.sin(T*.7)*-.4))),[-1.1,y-.6,1.45+Math.sin(T*1.4)*.1]));eye=[Math.sin(T*.2),y-8.5,3.6];look=[0,y+2,1.1];fov=1.05;shift=.22}
  else{const g=G.race,[a,b]=g.r;if(W3.key!=g.tr.seed){W3.key=g.tr.seed;W3.trk=R.up(trackMesh(g.tr),W3.trk)}items.push({m:W3.trk});y=a.y;
    for(const p of g.near(y+60))if(p.k=='can'&&!g.got[p.i])items.push({m:W3.can,M:GL3.mat(qm(qz(T*2.5+p.i),qx(.25)),[LX[p.lane],p.y,p.z+Math.sin(T*3+p.i)*.12],1.25)});
    const A=boardPose(a,G.anim[0],dt,T),B=boardPose(b,G.anim[1],dt,T);if(W3.me)items.push(item(W3.me,myMood(a),A.q,A.p));if(Math.abs(b.y-y)<170){const w=G.opp?W3.opp:foeB(foe().id);if(w)items.push(item(w,G.mood,B.q,B.p))};
    /* Schuhe: der hintere holt beim Anschub neben dem Board aus */
    const u=clamp(G.push/.3,0,1);if(!a.stun||a.stun<.3){const up=G.anim[0].f,base=A.base,off=(v,r)=>{const w=qr(base,v);return[A.p[0]+w[0],A.p[1]+w[1],A.p[2]+w[2]+r]};
      items.push({m:W3.s1,M:GL3.mat(qm(base,qz(.45)),off([0,.72,.04],up),.92)});const s=u<1&&a.st=='roll'?Math.sin(Math.PI*u):0;items.push({m:W3.s2,M:GL3.mat(qm(base,qz(s?.2+1.3*s:.1)),off([-.95*s,-.78+(s?.9-2.2*u:0)*s,.04-.42*s],up),.92)})}
    if(a.st=='rail'&&!paused)for(let i=0;i<2;i++)parts.push({p:[a.x,a.y-.7,a.z+.05],v:[(Math.random()-.5)*4,a.v*.55-6*Math.random(),1+Math.random()*3],c:HX(i?'#ffd23f':'#ff9a1f'),a:1,s:.1,l:.35,g:9});
    if(b.st=='rail'&&!paused&&Math.random()<.6)parts.push({p:[b.x,b.y-.7,b.z+.05],v:[(Math.random()-.5)*4,b.v*.55,1+Math.random()*3],c:HX('#ffd23f'),a:1,s:.1,l:.35,g:9});
    for(const r of g.r)if(r.turbo>0&&!paused)parts.push({p:[r.x+(Math.random()-.5)*.7,r.y-1.6,r.z+.3],v:[(Math.random()-.5)*2,r.v*.4,Math.random()*2],c:HX(PARTY[Math.random()*3|0]),a:1,s:.35,l:.5,g:-1});
    cam[0]+=(a.x*.72-cam[0])*Math.min(1,dt*5);cam[1]+=(a.z*.5-cam[1])*Math.min(1,dt*6);shake=Math.max(0,shake-dt);const s=shake*.5;fovX+=((a.turbo>0?.2:clamp((a.v-20)*.006,0,.1))-fovX)*Math.min(1,dt*4);
    /* Hochformat: so weit weg, dass alle drei Spuren im Bild sind */
    fov=(L<.7?1.2:1)+fovX;const d=clamp(3.95/(Math.tan(fov/2)*Math.max(.45,L)),7.5,13.5);eye=[cam[0]+(Math.random()-.5)*s,y-d*.86,cam[1]+d*.52+(Math.random()-.5)*s];look=[cam[0]*.9,y+5.5,cam[1]*.8+.2];G.sh=(G.sh??-.12)+((G.over?.42:-.12)-(G.sh??-.12))*Math.min(1,dt*3);shift=G.sh}
  const c0=Math.floor((y-15)/CH);for(let i=c0;i<c0+5;i++)items.push({m:W3.city[((i*2+(i/3|0))%3+3)%3],M:GL3.mat([1,0,0,0],[0,i*CH,0])});
  if(!paused)parts=parts.filter(p=>{p.l-=dt;if(p.l<=0)return false;p.v[2]-=p.g*dt;for(let i=0;i<3;i++)p.p[i]+=p.v[i]*dt;if(p.p[2]<.05){p.p[2]=.05;p.v[2]*=-.4}p.a=Math.min(1,p.l*3);return true});
  R.draw({env:SKY,focus:[0,Math.round(y)+4,0],sr:13,eye,at:look,fov,shift,t:T,items,parts})}
function hud(dt){const g=G.race,[a,b]=g.r;$('pA').textContent=nf(a.pts);$('pB').textContent=nf(b.pts);
  const d=a.y-b.y,s=a.done&&b.done?Math.abs(a.done-b.done):a.done?g.t-a.done:b.done?g.t-b.done:Math.abs(d)/Math.max(14,d>0?b.v:a.v),f=a.done?(!b.done||a.done<=b.done):b.done?false:d>0,e=$('lead');
  if((G.lt=(G.lt||0)-dt)<=0){G.lt=.2;e.className='lead '+(s<.15?'':f?'a':'b');e.innerHTML=s<.15?'Gleichauf':`${f?'Vorsprung':'Rückstand'}<br>${sec(s)} = ${nf(Math.round(s*RACE.sec/10)*10)}`;$('kmh').firstElementChild.textContent=Math.round(a.v*1.5)}
  $('wA').style.left=clamp(a.y/g.tr.len,0,1)*100+'%';$('wB').style.left=clamp(b.y/g.tr.len,0,1)*100+'%';
  $('bal').classList.toggle('on',a.st=='rail');if(a.st=='rail')$('bal').firstElementChild.style.left=50+clamp(a.b,-1,1)*48+'%';
  const c=$('can');c.classList.toggle('full',a.can>=1);c.firstElementChild.style.height=(a.turbo>0?a.turbo/2.2:a.can)*100+'%';c.lastElementChild.textContent=a.can>=1?'Turbo':'';$('hud').classList.toggle('turbo',a.turbo>0);
  msgT-=dt;if(msgT<0)$('msg').textContent='';gainT-=dt;if(gainT<0)$('gain').textContent='';hint();
  const cn=a.combo.n,cl=1-(g.t-a.land)/(4.5*abGap(a.ride)),cb=$('cmb');cb.hidden=!(cn>1&&(cl>0||a.st=='air'));if(!cb.hidden){cb.firstElementChild.textContent=`Kombo ${cn}, Punkte ×${String(comboMul(cn)).replace('.',',')}`;cb.lastElementChild.style.width=clamp(cl,0,1)*86+'%'}
  if(ac){const on=mem.snd&&!paused?1:0,t=ac.currentTime;roll.g.gain.setTargetAtTime(on*(a.st=='roll'?clamp(a.v/40,0,1)*.3:0),t,.03);roll.b.frequency.setTargetAtTime(200+a.v*28,t,.05);grd.g.gain.setTargetAtTime(on*(a.st=='rail'?.3:0),t,.03);music()}}
/* Rennen verbuchen: Münzen, Erfahrung, Aufgaben und Trickbuch wie nach einer normalen Runde */
function book(win){const a=G.race.r[0],o=bookRound(mem,{score:a.pts,log:a.log,cc:a.cc,mode:'race',bestC:a.best}),w=win?G.net?50:20*2**FOES.indexOf(foe()):0,bc=Math.round(o.coins*abVal(RIDE,'gurr',.05));mem.coins+=w+bc;
  if(RIDE.sk)mem.ap[RIDE.sk]=(mem.ap[RIDE.sk]||0)+Math.round(a.pts/100);for(const x of a.log)mem.got[x.t.id]=(mem.got[x.t.id]||0)+1;
  return`<span>+${nf(o.coins+w+bc)} Münzen</span><span>+${nf(o.xp)} XP</span>`+o.ups.map(u=>`<span class="n">Level ${u.l}!</span>`).join('')+o.tasks.map(T=>`<span class="n">Aufgabe geschafft: ${T.t}</span>`).join('')}
function finish(){const g=G.race,r=G.res?.r||g.result(),[a,b]=g.r,away=G.res?.why,nm=foeName();G.over=1;pref.runs++;if(r.win&&!G.net)pref.won[pref.foe]=(pref.won[pref.foe]||0)+1;
  const rec=r.A>pref.best&&!away;if(rec)pref.best=r.A;$('eG').innerHTML=book(r.win);save();$('hud').hidden=$('pause').hidden=true;quiet();mood(r.win?'s':'h',99);
  $('eT').textContent=r.draw?'Gleichstand':r.win?'Gewonnen!':'Verloren';const me=r.first==0;
  $('eR').innerHTML=away?'':`<tr><td></td><th>Du</th><th id="eN"></th></tr><tr><td>Zeit</td><td>${sec(r.ta)}</td><td>${sec(r.tb)}</td></tr><tr><td>Tricks und Stangen</td><td>${nf(a.pts)}</td><td>${nf(b.pts)}</td></tr><tr><td>${sec(r.d)} Vorsprung</td><td>${me?'+'+nf(r.bonus):0}</td><td>${me?0:'+'+nf(r.bonus)}</td></tr><tr class="sum"><td>Punkte</td><td>${nf(r.A)}</td><td>${nf(r.B)}</td></tr>`;if(!away)$('eN').textContent=nm;
  $('eS').textContent=away?`${nm} hat das Rennen verlassen.`:(r.win!=me&&!r.draw?(r.win?`${nm} war schneller, aber deine Punkte haben gereicht. `:`Du warst schneller, aber ${nm} hatte mehr Punkte. `):'')+`${a.s.rails} Stangen, ${a.s.tricks} Tricks, beste Kombo ${a.best}, ${a.s.shoves} Schubser.`+(rec&&pref.runs>1?' Neuer Rekord!':'');
  rematch();$('wahl').textContent=G.net?'Menü':'Anderer Gegner';$('end').hidden=false;
  if(r.win){[523,659,784,1047].forEach((f,i)=>tone(f,.25,'square',.1,i*.11));say('insane')}else[392,330,262].forEach((f,i)=>tone(f,.25,'triangle',.2,i*.16))}
const beep=n=>{if(n!=G.cn&&n>=0&&n<=3){G.cn=n;$('count').textContent=n||'GO!';tone(n?440:880,n?.12:.4,'square',.1);if(!n)setTimeout(()=>$('count').textContent='',600)}};
function tick(dt){const g=G.race,a=g.r[0],n=G.net;
  if(!g.on){G.cd=n?-n.clock():G.cd-dt;beep(Math.max(0,Math.ceil(G.cd-(n?0:.2))));if(G.cd>(n?0:.2))return;g.on=true}
  const one=h=>{if(fg.st=='air'&&a.st=='air')a.want=turnOf(fg.total());G.bot?.tick(h);g.step(h)};
  /* feste kleine Schritte, damit jedes Handy gleich rechnet. Online gibt die Uhr des Servers den Takt vor. */
  if(n){let k=0;const c=n.clock();while(g.t+1/120<=c&&k++<60)one(1/120);if(c-g.t>.4)g.t=c;n.tell(a,g.t)}
  else{G.acc=(G.acc||0)+dt;while(G.acc>=1/120){G.acc-=1/120;one(1/120)}}
  if(G.buf){const b=G.buf;if((b.t-=dt)<0)G.buf=null;else if(a.st=='roll'&&a.stun<=0){G.buf=null;act(b.k,b.q)}}
  G.push+=dt;if((G.mu-=dt)<0)G.mood='n';events();
  if(!G.over&&G.goal){G.goal+=dt;if(n?G.res&&G.goal>1.6:a.done&&G.goal>1.6&&(g.r[1].done||G.goal>6))finish();else if(n&&!G.res&&G.goal>3&&msgT<=0)msg('Warte auf '+foeName())}}
function frame(t){requestAnimationFrame(frame);const raw=t-last,dt=Math.min(.05,raw/1000||.016);last=t;if(!R||document.hidden)return;step(dt,raw)}
function step(dt,raw=16){mt+=dt;
  if(raw<200){ft+=raw;if(++fc==90){if(ft/fc>24&&(R.q||1)>.5)R.q=(R.q||1)*.8;fc=ft=0}}
  if(G&&(!paused||G.net))tick(dt);if(G&&!G.over)hud(dt);scene(paused?0:dt,mt)}

/* ----- Knöpfe ----- */
$('hS').textContent=RACE.sec;
$('foes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;pref.foe=b.dataset.f;save();foes()});
$('art').onclick=e=>{const b=e.target.closest('button');if(!b)return;pref.art=b.dataset.v;mM('');save();foes()};
/* Beim allerersten Rennen zuerst die Steuerung zeigen */
let after=null;const first=f=>{if(pref.seen){audio();f();return}after=f;$('how').hidden=false};
$('los').onclick=()=>first(()=>pref.art=='net'?online({}):start());$('host').onclick=()=>first(()=>online({host:1}));
$('cGo').onclick=()=>{const c=$('cIn').value.trim().toUpperCase();if(!/^[A-Z2-9]{4}$/.test(c)){mM('Der Code hat vier Zeichen.');return}$('cIn').blur();first(()=>online({room:c}))};
$('howB').onclick=()=>{after=null;$('how').hidden=false};$('howX').onclick=()=>{$('how').hidden=true;audio();pref.seen=true;save();const f=after;after=null;f?.()};
$('noch').onclick=()=>{if(!G?.net)return start();NET?.send({a:'again'});$('noch').disabled=true;$('noch').textContent='Warte auf '+foeName()};
$('wahl').onclick=menu;$('aus').onclick=menu;$('wX').onclick=()=>{seek++;menu()};$('weiter').onclick=()=>{paused=false;$('pause').hidden=true;audio()};
const sndUI=()=>{$('snd').textContent=mem.snd?'Ton an':'Ton aus';$('snd').setAttribute('aria-pressed',mem.snd)};$('snd').onclick=()=>{mem.snd=!mem.snd;save();sndUI();if(!mem.snd)quiet()};
$('zur').onclick=()=>{NET?.close();location.href='../index.html'};
/* Online läuft das Rennen weiter, dann fragt das Blatt nur, ob man aufgeben will */
function pause(){if(!G||G.over||paused)return;ptr.clear();$('pause').hidden=false;$('pT').textContent=G.net?'Das Rennen läuft weiter':'Pause';if(!G.net){paused=true;quiet()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!G?.net)pause();quiet();ac?.suspend()}else if(G?.net)ac?.resume()});
/* Zurück-Taste des Handys */
window.appBack=()=>{if(!$('how').hidden){$('how').hidden=true;after=null}else if(!$('warte').hidden)$('wX').click();else if(G&&!G.over){if($('pause').hidden)pause();else menu()}else if(G)menu();else $('zur').click()};
sndUI();document.fonts.ready.then(async()=>{await Promise.all(['Titan One','Lilita One'].map(f=>document.fonts.load('40px "'+f+'"')));boot();foes();requestAnimationFrame(frame)});
