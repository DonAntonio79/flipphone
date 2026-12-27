/* ---------- Ablauf, Steuerung, Bild und Ton ---------- */
const $=i=>document.getElementById(i),nf=n=>Math.round(n).toLocaleString('de-DE'),sec=t=>t.toFixed(1).replace('.',',')+' s';
let mem={foe:'toast',snd:true,runs:0,best:0,won:{}};try{mem={...mem,...JSON.parse(localStorage.getItem('fliprennen')||'{}')}}catch{}
const save=()=>{try{localStorage.setItem('fliprennen',JSON.stringify(mem))}catch{}},buzz=p=>{try{navigator.vibrate?.(p)}catch{}};
const foe=()=>FOES.find(f=>f.id==mem.foe)||FOES[0],foeName=()=>SKINS[foe().id].n;
const MINE={...BASE,pt:'graf',c1:'#1489c4',c2:'#ffd23f',c3:'#ff7a1a',cg:'#ffd23f',cw:'#ffd23f',wh:'core',tr:'black'};

/* ----- Ton ----- */
let ac,out,roll,grd,noiseB;
function audio(){try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();out=ac.createDynamicsCompressor();out.connect(ac.destination);noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const a=noiseB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
  const loop=(ty,f,q)=>{const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseB;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(out);s.start();return{b,g}};roll=loop('lowpass',300,1);grd=loop('bandpass',3200,7)}ac.resume()}catch{}}
function tone(f,d,ty='square',v=.12,at=0,f2){if(!mem.snd||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d)}
function hiss(d,v,f,q=1,ty='highpass',f2,at=0){if(!mem.snd||!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+at;s.buffer=noiseB;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(g).connect(out);s.start(t,Math.random());s.stop(t+d)}
const clips={};async function say(k,vol=.9){if(!mem.snd||!ac||!STIMME[k])return;try{const b=await(clips[k]??=ac.decodeAudioData(Uint8Array.from(atob(STIMME[k].a),c=>c.charCodeAt(0)).buffer)),s=ac.createBufferSource(),g=ac.createGain();g.gain.value=vol;s.buffer=b;s.connect(g).connect(out);s.start()}catch{}}
/* Hip-Hop-Schleife, läuft mit dem Tempo etwas schneller */
let mus={i:0,t:0};function music(){if(!ac||!mem.snd||!G||!G.race.on||paused)return;const S=60/(92+G.race.r[0].v*.35)/4;if(mus.t<ac.currentTime)mus.t=ac.currentTime+.05;while(mus.t<ac.currentTime+.18){const i=mus.i++%32,s=i%16,at=mus.t-ac.currentTime;if([0,3,10].includes(s)||i==23)tone(140,.18,'sine',.42,at,42);if(s==4||s==12)hiss(.12,.17,1700,1,'highpass',0,at);if(s%2==0)hiss(.03,.05,8000,1,'highpass',0,at);const B={0:55,3:55,6:65.4,10:49,14:58.3}[s];if(B)tone(B*(i>15&&s>7?1.122:1),.2,'triangle',.24,at);mus.t+=S*(s%2?.92:1.08)}}

/* ----- Zustand ----- */
let R=null,W3={},G=null,paused=false,parts=[],cam=[0,0],shake=0,fovX=0,last=0,fc=0,ft=0,mt=0;
function boot(){try{R=new GL3.Renderer($('gl'))}catch(e){R=null;console.warn(e);return}
  W3={city:[0,1,2].map(k=>R.up(cityMesh(k))),can:R.up(canMesh()),s1:R.up(shoeMesh('#e8352a')),s2:R.up(shoeMesh('#e8352a')),me:dressBoard(R,MINE),foe:{},trk:null,key:''}}
const foeB=id=>W3.foe[id]??=dressBoard(R,{...BASE,sk:id,c1:SKINS[id].c[0],c2:SKINS[id].c[1],c3:SKINS[id].c[2],cw:'#fff6e0'});
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();R=null});$('gl').addEventListener('webglcontextrestored',boot);

function start(seed=Math.random()*1e9|0){
  const race=new Race(seed);G={race,bot:new Bot(race,race.r[1],foe(),seed),cd:3.2,cn:9,push:9,mood:'n',mu:0,over:0,anim:[{},{}],goal:0};parts=[];cam=[race.r[0].x,0];paused=false;
  $('menu').classList.remove('on');$('end').hidden=$('pause').hidden=$('how').hidden=true;$('hud').hidden=false;$('nB').textContent=foeName();$('msg').textContent=$('gain').textContent='';hintDone={};mus={i:0,t:0};
  for(const p of race.tr.P)p.o=null}
function menu(){G=null;$('hud').hidden=$('end').hidden=$('pause').hidden=true;$('menu').classList.add('on');foes();quiet()}
const quiet=()=>{if(ac){roll.g.gain.value=0;grd.g.gain.value=0}};
function foes(){$('foes').innerHTML=FOES.map(f=>`<button data-f="${f.id}" aria-pressed="${f.id==mem.foe}"><canvas width="228" height="252"></canvas><b>${SKINS[f.id].n}</b><small>${f.lv}${mem.won[f.id]?', '+mem.won[f.id]+'× besiegt':''}</small></button>`).join('');
  for(const e of $('foes').children){const g=e.querySelector('canvas').getContext('2d'),s=SKINS[e.dataset.f];g.save();g.translate(-14,-20);g.scale(.5,.5);s.bg(g);g.restore();g.translate(114,126);g.scale(.36,.36);s.f(g,'n')}}

/* ----- Meldungen ----- */
let msgT=0,gainT=0,gainN=0;
function msg(s,c=''){const e=$('msg');e.className=c;e.textContent=s;void e.offsetWidth;e.classList.add('on');msgT=1.3}
function gain(n){gainN=gainT>0?gainN+n:n;gainT=1.1;$('gain').textContent='+'+gainN}
const at=(r,z=0)=>[r.x,r.y,r.z+z];
function puff(p,n,cols,pow=1,l=.6,s=.16){for(let i=0;i<n&&parts.length<350;i++){const a=Math.random()*6.283,q=(.4+Math.random())*pow;parts.push({p:[p[0]+Math.cos(a)*.4,p[1]+Math.sin(a)*.9,p[2]+.1],v:[Math.cos(a)*q*2,Math.sin(a)*q*2+(p[3]||0),(1+Math.random()*2.4)*pow],c:HX(cols[i%cols.length]),a:1,s:s*(.6+Math.random()*.8),l:l*(.6+Math.random()*.7),g:6})}}
const PARTY=['#ffd23f','#ff5fa2','#37e0ff','#ffffff','#2fd07f'];
function events(){const g=G.race;for(const e of g.ev.splice(0)){const me=e.r==g.r[0],r=e.r,near=Math.abs(r.y-g.r[0].y)<25,v=me?1:near?.35:0,k=e.k;
  if(k=='pts'){if(me){gain(e.p);if(e.why=='first'){msg('Erster drauf!','hot');tone(784,.1,'square',.08);tone(1175,.2,'square',.08,.09)}if(e.why=='clean')msg('Sauber!');if(e.why=='can'){tone(1320,.08,'square',.08);tone(1760,.12,'square',.08,.06)}if(e.why=='ramp'&&!e.n)puff(at(r),14,['#ffffff'],1)}}
  if(k=='push'){if(me){G.push=0;hiss(.12,.1+.12*e.q,900,1,'bandpass',500);hintDone.push=(hintDone.push||0)+1}else G.anim[1].push=0}
  if(k=='jump'&&v){tone(150,.07,'triangle',.4*v);hiss(.06,.2*v,2500);if(me){hintDone.jump=1;if(e.hi){msg('Super Absprung!','hot')}else if(e.ramp)say('fresh',.7)}}
  if(k=='flip'){if(me){msg(e.d<0?'Kickflip':'Heelflip');say(e.d<0?'1,0':'-1,0')}}
  if(k=='land'&&v){hiss(.1,.25*v,500,1,'lowpass');puff(at(r),10,['#e9e4da'],.8,.5,.3);if(e.n){puff(at(r),26,PARTY,1.5,.9);if(me&&e.n>1){msg(e.n+' Flips!','hot');say('sick')}}}
  if(k=='grind'){if(me){buzz(30);hintDone.rail=1}hiss(.15,.25*v,3500,4,'bandpass')}
  if(k=='full'&&me){tone(660,.1,'square',.09);tone(990,.1,'square',.09,.1);tone(1320,.2,'square',.09,.2)}
  if(k=='turbo'&&v){hiss(1.1,.3*v,500,1.5,'bandpass',4200);if(me){msg('Turbo!','hot');say('fire');buzz(60)}}
  if(k=='shove'){shake=.35;puff(at(r,.4),16,['#ffffff','#ffd23f'],1.2);tone(110,.18,'sawtooth',.2);hiss(.1,.3,900);buzz(70);if(me){msg('Weggeschubst!','hot');mood('s',1.6)}else{msg('Autsch!','bad');mood('h',1.6)}}
  if(k=='bounce'&&me){tone(120,.1,'sawtooth',.12);msg('Abgeprallt')}
  if(k=='late'&&me){msg('Zu spät gesprungen','bad');tone(170,.16,'sawtooth',.12);buzz(80);shake=.25}
  if(k=='trip'){if(me){msg({box:'Rums!',flip:'Zu spät gedreht',rail:'Gekippt!'}[e.why],'bad');tone(170,.16,'sawtooth',.14);tone(110,.25,'sawtooth',.14,.12);buzz([60,40,60]);shake=.4}else mood('w',1);puff(at(r),14,['#e0a566','#e9e4da'],1.2)}
  if(k=='goal'){if(me){msg('Im Ziel!','hot');say('legend');for(let i=0;i<5;i++)puff([(i-2)*2,r.y+6,1],30,PARTY,2.2,1.5,.22);G.goal=G.goal||.001}else{msg(foeName()+' ist im Ziel','bad');mood('h',9)}}}}
const mood=(m,t)=>{G.mood=m;G.mu=t};

/* ----- Hinweise für die ersten beiden Rennen ----- */
let hintDone={};
function hint(){let g='',s='';const a=G.race.r[0],T=G.race.tr.P;if(mem.runs<2&&!a.done){
  if(a.st=='rail'&&a.s.rails<4){g='tp';s=Math.abs(a.b)<.12?'Halt die Balance':a.b<0?'Tippe rechts':'Tippe links'}
  else if(a.st=='roll'){const n=G.race.near(a.y).find(p=>p.k!='can'&&p.y>a.y&&p.y<a.y+52&&(p.lane==a.lane||p.k=='rail'));
    if((hintDone.push||0)<6||a.v<12){g='dn';s='Schnell nach unten wischen'}
    else if(a.can>=1&&!hintDone.turbo){g='cn';s='Dose voll: antippen für Turbo'}
    else if(n?.k=='rail'&&a.s.rails<3){if(n.lane!=a.lane){g='lr';s='Zur Stange wischen'}else{g='up';s=n.y-a.y<14?'Jetzt hoch wischen!':'Im gelben Feld hoch wischen'}}
    else if(n?.k=='box'&&a.s.falls<4&&a.y<900){g='lr';s='Ausweichen oder drüberspringen'}}
  else if(a.st=='air'&&a.air>1&&!a.flip&&a.s.flips<3){g='lr';s='In der Luft zur Seite: Flip'}}
  const e=$('hint');e.classList.toggle('on',!!s);if(s){e.firstElementChild.className='g '+g;if(e.lastElementChild.textContent!=s)e.lastElementChild.textContent=s}}

/* ----- Finger ----- */
const ptr=new Map();
function act(k,q){const g=G?.race,a=g?.r[0];if(!a||paused)return;if(k=='dn')g.push(a,q);if(k=='up'){if(!g.jump(a)&&a.st=='air')G.buf=.16}if(k=='l')g.side(a,-1);if(k=='r')g.side(a,1);if(k=='tl')g.tap(a,-1);if(k=='tr')g.tap(a,1);if(k=='go'&&g.boost(a))hintDone.turbo=1}
const area=$('gl');
area.addEventListener('pointerdown',e=>{e.preventDefault();audio();if(!G)return;ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp});act(e.clientX<innerWidth/2?'tl':'tr')});
addEventListener('pointermove',e=>{const p=ptr.get(e.pointerId);if(!p||p.ok)return;for(const c of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const dx=c.clientX-p.x,dy=c.clientY-p.y,ax=Math.abs(dx),ay=Math.abs(dy);if(Math.max(ax,ay)<30)continue;p.ok=1;
  if(ay>ax)dy>0?act('dn',Math.hypot(dx,dy)/Math.max(12,c.timeStamp-p.t)/1.5):act('up');else act(dx<0?'l':'r');break}});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>ptr.delete(e.pointerId));
$('can').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();act('go');if(G&&G.race.r[0].can<1&&G.race.r[0].turbo<=0)ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})});
addEventListener('keydown',e=>{if(!G||e.repeat)return;const k={ArrowDown:'dn',ArrowUp:'up',ArrowLeft:'l',ArrowRight:'r',a:'tl',d:'tr',' ':'go'}[e.key];if(k){e.preventDefault();audio();act(k,.7)}});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ----- Bild ----- */
const qx=a=>qv([1,0,0],a),qy=a=>qv([0,1,0],a),qz=a=>qv([0,0,1],a);
function boardPose(r,an,dt,T){
  let q=[1,0,0,0];const lean=lim((LX[r.lane]-r.x)*.22,-.35,.35);an.y=(an.y||0)+((r.st=='roll'?-lean*.7:0)-(an.y||0))*Math.min(1,dt*12);q=qm(q,qz(an.y));
  const pt=r.st=='air'?lim(r.vz*.035,-.22,.42):r.ramp?.235:r.turbo>0&&r.st=='roll'?.1:0;an.p=(an.p||0)+(pt-(an.p||0))*Math.min(1,dt*14);q=qm(q,qx(an.p));
  q=qm(q,qy(r.st=='rail'?r.b*.62:lean));if(r.flip){const u=r.flip.t;q=qm(q,qy(r.flip.d*6.2832*(u*u*(3-2*u))))}
  if(r.stun>0)q=qm(q,qz(Math.sin(r.stun*22)*r.stun*.6));
  const c=qr(q,[0,0,-.395]);return{q,p:[r.x-(c[0])*0,r.y,r.z+.4]}}
function item(b,m,q,p){const t=b.moods[m]||b.moods.n;return{m:b.m,M:GL3.mat(q,p),tA:t[0],tG:t[1],fin:b.fin}}
function scene(dt,T){
  const items=[],L=innerWidth/innerHeight;let eye,look,fov=1.12,shift=0,y;
  if(!G){y=T*4%(CH*300);const w=.35+Math.sin(T*.5)*.25,q=qm(qz(w),qm(qx(.28),qy(Math.sin(T*.9)*.35)));items.push(item(foeB(mem.foe),Math.sin(T*.8)>.6?'h':'n',q,[1.05,y+.7,1.5+Math.sin(T*1.7)*.1]),item(W3.me,'n',qm(qz(w-.6),qm(qx(.3),qy(Math.sin(T*.7)*-.4))),[-1.1,y-.6,1.45+Math.sin(T*1.4)*.1]));eye=[Math.sin(T*.2),y-8.5,3.6];look=[0,y+2,1.1];fov=1.05;shift=.22}
  else{const g=G.race,[a,b]=g.r;if(W3.key!=g.tr.seed){W3.key=g.tr.seed;W3.trk=R.up(trackMesh(g.tr),W3.trk)}items.push({m:W3.trk});y=a.y;
    for(const p of g.near(y+60))if(p.k=='can'&&!g.got[p.i])items.push({m:W3.can,M:GL3.mat(qm(qz(T*2.5+p.i),qx(.25)),[LX[p.lane],p.y,p.z+Math.sin(T*3+p.i)*.12],1.25)});
    const A=boardPose(a,G.anim[0],dt,T),B=boardPose(b,G.anim[1],dt,T);items.push(item(W3.me,'n',A.q,A.p));if(Math.abs(b.y-y)<170)items.push(item(foeB(foe().id),G.mood,B.q,B.p));
    /* Schuhe: der hintere holt beim Anschub neben dem Board aus */
    const u=lim(G.push/.3,0,1),fy=A.q;if(!a.stun||a.stun<.3){const up=a.flip?.55*Math.sin(Math.PI*a.flip.t):0,base=a.flip?[1,0,0,0]:A.q,off=(v,r)=>{const w=qr(base,v);return[A.p[0]+w[0],A.p[1]+w[1],A.p[2]+w[2]+r]};
      items.push({m:W3.s1,M:GL3.mat(qm(base,qz(.45)),off([0,.72,.04],up),.92)});const s=u<1&&a.st=='roll'?Math.sin(Math.PI*u):0;items.push({m:W3.s2,M:GL3.mat(qm(base,qz(s?.2+1.3*s:.1)),off([-.95*s,-.78+(s?.9-2.2*u:0)*s,.04-.42*s],up),.92)})}
    if(a.st=='rail'&&!paused)for(let i=0;i<2;i++)parts.push({p:[a.x,a.y-.7,a.z+.05],v:[(Math.random()-.5)*4,a.v*.55-6*Math.random(),1+Math.random()*3],c:HX(i?'#ffd23f':'#ff9a1f'),a:1,s:.1,l:.35,g:9});
    if(b.st=='rail'&&!paused&&Math.random()<.6)parts.push({p:[b.x,b.y-.7,b.z+.05],v:[(Math.random()-.5)*4,b.v*.55,1+Math.random()*3],c:HX('#ffd23f'),a:1,s:.1,l:.35,g:9});
    for(const r of g.r)if(r.turbo>0&&!paused)parts.push({p:[r.x+(Math.random()-.5)*.7,r.y-1.6,r.z+.3],v:[(Math.random()-.5)*2,r.v*.4,Math.random()*2],c:HX(PARTY[Math.random()*3|0]),a:1,s:.35,l:.5,g:-1});
    cam[0]+=(a.x*.72-cam[0])*Math.min(1,dt*5);cam[1]+=(a.z*.5-cam[1])*Math.min(1,dt*6);shake=Math.max(0,shake-dt);const s=shake*.5;fovX+=((a.turbo>0?.2:lim((a.v-20)*.006,0,.1))-fovX)*Math.min(1,dt*4);
    /* Hochformat: so weit weg, dass alle drei Spuren im Bild sind */
    fov=(L<.7?1.2:1)+fovX;const d=lim(3.95/(Math.tan(fov/2)*Math.max(.45,L)),7.5,13.5);eye=[cam[0]+(Math.random()-.5)*s,y-d*.86,cam[1]+d*.52+(Math.random()-.5)*s];look=[cam[0]*.9,y+5.5,cam[1]*.8+.2];G.sh=(G.sh??-.12)+((G.over?.42:-.12)-(G.sh??-.12))*Math.min(1,dt*3);shift=G.sh}
  const c0=Math.floor((y-15)/CH);for(let i=c0;i<c0+5;i++)items.push({m:W3.city[((i*2+(i/3|0))%3+3)%3],M:GL3.mat([1,0,0,0],[0,i*CH,0])});
  if(!paused)parts=parts.filter(p=>{p.l-=dt;if(p.l<=0)return false;p.v[2]-=p.g*dt;for(let i=0;i<3;i++)p.p[i]+=p.v[i]*dt;if(p.p[2]<.05){p.p[2]=.05;p.v[2]*=-.4}p.a=Math.min(1,p.l*3);return true});
  R.draw({env:SKY,focus:[0,Math.round(y)+4,0],eye,at:look,fov,shift,t:T,items,parts})}
function hud(dt){const g=G.race,[a,b]=g.r;$('pA').textContent=nf(a.pts);$('pB').textContent=nf(b.pts);
  const d=a.y-b.y,s=a.done&&b.done?Math.abs(a.done-b.done):a.done?g.t-a.done:b.done?g.t-b.done:Math.abs(d)/Math.max(14,d>0?b.v:a.v),f=a.done?(!b.done||a.done<=b.done):b.done?false:d>0,e=$('lead');
  if((G.lt=(G.lt||0)-dt)<=0){G.lt=.2;e.className='lead '+(s<.15?'':f?'a':'b');e.innerHTML=s<.15?'Gleichauf':`${f?'Vorsprung':'Rückstand'}<br>${sec(s)} = ${nf(Math.round(s*PT.sec/10)*10)}`;$('kmh').firstElementChild.textContent=Math.round(a.v*1.5)}
  $('wA').style.left=lim(a.y/g.tr.len,0,1)*100+'%';$('wB').style.left=lim(b.y/g.tr.len,0,1)*100+'%';
  $('bal').classList.toggle('on',a.st=='rail');if(a.st=='rail')$('bal').firstElementChild.style.left=50+lim(a.b,-1,1)*48+'%';
  const c=$('can');c.classList.toggle('full',a.can>=1);c.firstElementChild.style.height=(a.turbo>0?a.turbo/2.2:a.can)*100+'%';c.lastElementChild.textContent=a.can>=1?'Turbo':'';$('hud').classList.toggle('turbo',a.turbo>0);
  msgT-=dt;if(msgT<0)$('msg').textContent='';gainT-=dt;if(gainT<0)$('gain').textContent='';hint();
  if(ac){const on=mem.snd&&!paused?1:0,t=ac.currentTime;roll.g.gain.setTargetAtTime(on*(a.st=='roll'?lim(a.v/40,0,1)*.3:0),t,.03);roll.b.frequency.setTargetAtTime(200+a.v*28,t,.05);grd.g.gain.setTargetAtTime(on*(a.st=='rail'?.3:0),t,.03);music()}}
function finish(){const g=G.race,r=g.result(),[a,b]=g.r;G.over=1;mem.runs++;if(r.win){mem.won[mem.foe]=(mem.won[mem.foe]||0)+1}const rec=r.A>mem.best;mem.best=Math.max(mem.best,r.A);save();$('hud').hidden=true;quiet();mood(r.win?'s':'h',99);
  $('eT').textContent=r.win?'Gewonnen!':'Verloren';const me=r.first==0;
  $('eR').innerHTML=`<tr><td></td><th>Du</th><th>${foeName()}</th></tr><tr><td>Zeit</td><td>${sec(r.ta)}</td><td>${sec(r.tb)}</td></tr><tr><td>Tricks und Stangen</td><td>${nf(a.pts)}</td><td>${nf(b.pts)}</td></tr><tr><td>${sec(r.d)} Vorsprung</td><td>${me?'+'+nf(r.bonus):0}</td><td>${me?0:'+'+nf(r.bonus)}</td></tr><tr class="sum"><td>Punkte</td><td>${nf(r.A)}</td><td>${nf(r.B)}</td></tr>`;
  $('eS').textContent=(r.win!=me?(r.win?'Der andere war schneller, aber deine Punkte haben gereicht. ':'Du warst schneller, aber der andere hatte mehr Punkte. '):'')+`${a.s.rails} Stangen, ${a.s.flips} Flips, ${a.s.shoves} Schubser.`+(rec&&mem.runs>1?' Neuer Rekord!':'');$('end').hidden=false;
  if(r.win){[523,659,784,1047].forEach((f,i)=>tone(f,.25,'square',.1,i*.11));say('insane')}else[392,330,262].forEach((f,i)=>tone(f,.25,'triangle',.2,i*.16))}
function tick(dt){const g=G.race;
  if(!g.on){G.cd-=dt;const n=Math.ceil(G.cd-.2);if(n!=G.cn&&n>=0&&n<=3){G.cn=n;$('count').textContent=n||'GO!';tone(n?440:880,n?.12:.4,'square',.1)}if(n<=0){g.on=true;setTimeout(()=>$('count').textContent='',600)}return}
  /* feste kleine Schritte, damit jedes Handy gleich rechnet */
  G.acc=(G.acc||0)+dt;while(G.acc>=1/120){G.acc-=1/120;G.bot.tick(1/120);g.step(1/120)}
  if(G.buf>0){G.buf-=dt;if(g.r[0].st=='roll'){G.buf=0;g.jump(g.r[0])}}
  G.push+=dt;if((G.mu-=dt)<0)G.mood='n';events();
  if(g.r[0].done&&!G.over&&(G.goal+=dt)>1.6&&(g.r[1].done||G.goal>6))finish()}
function frame(t){requestAnimationFrame(frame);const raw=t-last,dt=Math.min(.05,raw/1000||.016);last=t;if(!R||document.hidden)return;step(dt,raw)}
function step(dt,raw=16){mt+=dt;
  if(raw<200){ft+=raw;if(++fc==90){if(ft/fc>24&&(R.q||1)>.5)R.q=(R.q||1)*.8;fc=ft=0}}
  if(G&&!paused)tick(dt);if(G&&!G.over)hud(dt);scene(paused?0:dt,mt)}

/* ----- Knöpfe ----- */
$('foes').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mem.foe=b.dataset.f;save();foes()});
$('los').onclick=()=>{audio();if(!mem.runs&&!mem.seen){$('how').hidden=false;$('how').dataset.go=1;return}start()};
$('howB').onclick=()=>{$('how').hidden=false;delete $('how').dataset.go};$('howX').onclick=()=>{$('how').hidden=true;audio();mem.seen=1;save();if($('how').dataset.go)start()};
$('noch').onclick=()=>start();$('wahl').onclick=menu;$('aus').onclick=menu;$('weiter').onclick=()=>{paused=false;$('pause').hidden=true;audio()};
const sndUI=()=>{$('snd').textContent=mem.snd?'Ton an':'Ton aus';$('snd').setAttribute('aria-pressed',mem.snd)};$('snd').onclick=()=>{mem.snd=!mem.snd;save();sndUI();if(!mem.snd)quiet()};
function pause(){if(G&&!G.over&&!paused){paused=true;ptr.clear();$('pause').hidden=false;quiet()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend()}});
/* Zurück-Taste des Handys; true heißt: App schließen */
window.appBack=()=>{if(!$('how').hidden){$('how').hidden=true;return false}if(G&&!G.over){paused?menu():pause();return false}if(G){menu();return false}return true};
sndUI();document.fonts.ready.then(async()=>{await Promise.all(['Titan One','Lilita One'].map(f=>document.fonts.load('40px "'+f+'"')));boot();foes();requestAnimationFrame(frame)});
