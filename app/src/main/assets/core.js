/* ---------- Tricks ----------
   k = Flips (+ Kickflip, - Heelflip), m = halbe Drehungen (+ backside, - frontside), p = Überschlag in Grad */
const MULT=['','','Double ','Triple '],FC=[0,100,350,800],SC=[0,80,250,500,850];
function trickName(k,m){
  const a=Math.abs(k),deg=Math.abs(m)*180,x=MULT[a];
  if(!k)return !m?'Ollie':(m<0?'Frontside ':'')+(deg>180?deg+' ':'')+'Pop Shove-it';
  if(!m)return x+(k>0?'Kickflip':'Heelflip');
  if(k>0&&m>0)return deg==180?(a==2?'Nightmare Flip':`Varial ${x}Kickflip`):`${deg} ${x}Flip`;
  if(k>0)return (deg>180?deg+' ':'')+x+'Hardflip';
  if(m<0)return deg==180?`Varial ${x}Heelflip`:deg==360?x+'Laser Flip':`${deg} Varial ${x}Heelflip`;
  return (deg>180?deg+' ':'')+x+'Inward Heelflip';
}
const ALIAS={'0,2':'Bigspin','0,-2':'Frontside Bigspin','0,3':'Biggerspin, Gazelle Spin','1,2':'Tre Flip, Bigflip','1,3':'Gazelle Flip, Biggerflip','-1,-2':'360 Heelflip, Big Heelflip','1,1':'Varial Flip','2,1':'Varial Double Kickflip','2,2':'360 Nightmare Flip','0,1':'Backside Pop Shove-it'};
const TRICKS=[];
for(let k=-3;k<=3;k++)for(let m=-4;m<=4;m++){
  const both=k&&m,cross=k*m<0;
  let v=(50+FC[Math.abs(k)]*(k<0?1.05:1)+SC[Math.abs(m)]*(m<0?1.1:1)+(both?60:0))*(both&&((k>0)==(m<0))&&k>0?1.25:both&&k<0&&m>0?1.2:1);
  TRICKS.push({id:k+','+m,n:trickName(k,m),also:ALIAS[k+','+m]||'',f:k*360,s:m*180,p:0,v:Math.round(v/10)*10,g:!k?'Ollie und Shove-its':k>0?(m<0?'Hardflips':'Kickflips'):(m>0?'Inward Heelflips':'Heelflips')});
}
for(const [id,n,also,f,s,p,v] of [
 ['c1','Casper','halber Kickflip, Display landet unten',180,0,0,120],['c2','Casper Flip','Hospital Flip',180,180,0,280],
 ['c3','Anti Casper','halber Heelflip, Display landet unten',-180,0,0,130],['c4','Anti Casper Flip','',-180,-180,0,310],
 ['p1','Dolphin Flip','Forward Flip',0,0,-180,350],['p2','Impossible','Ollie Impossible',0,0,360,500],['p3','Front Foot Impossible','360 Dolphin Flip',0,0,-360,600],
 ['p4','Double Impossible','',0,0,720,1100],['p5','Double Front Foot Impossible','',0,0,-720,1250]])
 TRICKS.push({id,n,also,f,s,p,v,g:id[0]=='c'?'Caspers':'Überschläge'});

const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
/* Übereinstimmung 0..1 zwischen Messung r={f,s,p,flip} und Trick t */
function match(r,t){
  if(t.p)return r.flip?clamp(1-Math.max(0,Math.abs(r.p-t.p)-30)/200,0,1):0;
  if(r.flip)return 0;
  return clamp(1-Math.max(0,Math.abs(r.f-t.f)-25)/220-Math.max(0,Math.abs(r.s-t.s)-20)/160,0,1);
}
function classify(r){
  let best=null,bd=1e9;
  for(const t of TRICKS){
    if(!!t.p!==!!r.flip)continue;
    const d=t.p?Math.abs(r.p-t.p):Math.abs(r.f-t.f)+Math.abs(r.s-t.s)+(t.id[0]=='c'?90:0);
    if(d<bd){bd=d;best=t}
  }
  return{t:best,q:match(r,best)};
}

/* ---------- Sensor-Auswertung ---------- */
const qm=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qc=q=>[q[0],-q[1],-q[2],-q[3]];
const qr=(q,v)=>{const r=qm(qm(q,[0,...v]),qc(q));return[r[1],r[2],r[3]]};
const qn=q=>{const l=Math.hypot(...q);return q.map(x=>x/l)};
const qv=(v,dt)=>{const w=Math.hypot(...v),h=w*dt/2,s=w>1e-9?Math.sin(h)/w:dt/2;return[Math.cos(h),v[0]*s,v[1]*s,v[2]*s]};
const D=180/Math.PI;
class Detector{
  constructor(cb){this.cb=cb;this.goofy=false;this.reset()}
  reset(){this.q=null;this.h=[];this.st='idle';this.run=null;this.bad=0;this.rest=null;this.cool=0}
  /* t in ms, a in m/s² (liegend: z=+9.8), w in rad/s */
  feed(t,a,w){
    const am=Math.hypot(...a),wm=Math.hypot(...w),l=this.h[this.h.length-1];
    if(l&&t<=l.t)return;
    if(l&&t-l.t>250){this.reset();return this.feed(t,a,w)}
    if(!this.q){
      if(Math.abs(am-9.81)>2)return;
      const u=a.map(x=>x/am);this.q=qn(u[2]<-.999?[0,1,0,0]:[1+u[2],u[1],-u[0],0]);
    }else{
      const dt=(t-l.t)/1000;
      this.q=qn(qm(this.q,qv(w.map((x,i)=>(x+l.w[i])/2),dt)));
      if(Math.abs(am-9.81)<1&&wm<1.5){
        const v=qr(this.q,a.map(x=>x/am));
        this.q=qn(qm(qv([v[1],-v[0],0],.08),this.q));
        if(wm<1)this.rest={t,n:qr(this.q,[0,1,0])[2]};
      }
    }
    this.h.push({t,w,wm,am,q:this.q});
    while(this.h.length&&t-this.h[0].t>3500)this.h.shift();
    /* Im Flug misst der Sensor fast 0 g, plus Fliehkraft bei schneller Drehung */
    const free=am<Math.min(70,4+.05*wm*wm);
    if(this.st=='idle'){
      if(t<this.cool)return;
      if(free){this.run??=t;if(t-this.run>=80){this.st='air';this.t0=this.run;this.bad=0;this.t1=t}}
      else this.run=null;
    }else if(this.st=='air'){
      if(free){this.bad=0;this.t1=t}else this.bad++;
      if(this.bad>=3||t-this.t1>60)this.st='tail';
      else if(t-this.t0>2500){this.st='idle';this.run=null}
    }
    if(this.st=='tail'&&t-this.t1>=130){
      this.st='idle';this.run=null;this.cool=t+180;
      const r=this.eval();if(r)this.cb(r);
    }
  }
  eval(){
    const air=(this.t1-this.t0)/1000;if(air<.17)return null;
    let i0=this.h.findIndex(s=>s.t>=this.t0),i1=this.h.findLastIndex?this.h.findLastIndex(s=>s.t<=this.t1):this.h.length-1;
    while(i0>0&&this.h[i0-1].wm>1.8&&this.t0-this.h[i0-1].t<110)i0--;
    while(i1<this.h.length-1&&this.h[i1+1].wm>1.8&&this.h[i1+1].t-this.t1<110)i1++;
    const q0=qc(this.h[i0].q);let F=0,S=0,W=[0,0,0],mx=0,ph=0,minA=99;
    for(let i=i0;i<=i1;i++){
      const s=this.h[i],qrel=qm(q0,s.q),n=qr(qrel,[0,1,0]);mx=Math.max(mx,Math.abs(n[2]));minA=Math.min(minA,s.am);
      if(i==i0){ph=Math.atan2(-n[0],n[1]);continue}
      const pr=this.h[i-1],dt=(s.t-pr.t)/1000,w=s.w.map((x,j)=>(x+pr.w[j])/2);
      const h=Math.atan2(-n[0],n[1]);let d=h-ph;d-=2*Math.PI*Math.round(d/(2*Math.PI));ph=h;
      S+=d;F+=w[1]*dt-d*n[2];
      const ww=qr(qrel,w);for(let j=0;j<3;j++)W[j]+=ww[j]*dt;
    }
    const P=W[0]*D,flip=mx>.9&&Math.abs(W[0])>Math.max(Math.abs(W[1]),Math.abs(W[2]))&&Math.abs(P)>120;
    const rot=Math.max(Math.abs(F),Math.abs(S),Math.abs(W[0]))*D;
    if(rot<90&&minA>3)return null;
    const g=this.goofy?1:-1;
    return{f:F*D*g,s:S*D*g,p:P,flip,air,nollie:!!(this.rest&&this.t0-this.rest.t<1500&&this.rest.n<-.42)};
  }
}
/* Künstlicher Wurf für Vorschau und Tests: [t,a,w]-Messreihe */
function fakeThrow(t,{air=.5,err=0,noise=.2,hz=60,goofy=false,tilt=0,t0=0}={}){
  const g=goofy?1:-1,j=()=>1+(Math.random()*2-1)*err,F=t.f*j()*g/D,S=t.s*j()*g/D,P=t.p*j()/D,out=[],n=()=>(Math.random()*2-1)*noise;
  const R=u=>{const e=u,z=qv([0,0,1],S*e),x=qv([1,0,0],P*e),y=qv([0,1,0],F*e);return qm(qv([1,0,0],tilt/D),qm(qm(z,x),y))};
  const T0=.5,T1=T0+.12,T2=T1+air,T3=T2+.08,T4=T3+.45,U=x=>clamp((x-T1+.03)/(air+.06),0,1);
  for(let x=0;x<T4;x+=1/hz){
    const q=R(U(x)),q2=R(U(x+1e-3)),dq=qm(qc(q),q2),s=dq[0]<0?-1:1,w=[1,2,3].map(i=>2*s*dq[i]/1e-3+n()*.2);
    const w2=w[0]**2+w[1]**2+w[2]**2;let G=9.81;if(x>T0&&x<T1)G=26;if(x>T1&&x<T2)G=0;if(x>=T2&&x<T3)G=42;
    const a=qr(qc(q),[0,0,G]).map(v=>v+n());a[1]+=-w2*.02;out.push([t0+x*1000,a,w]);
  }
  return out;
}
/* Kurze Anweisung in Handbewegungen */
function howTo(t,goofy){
  if(t.p)return t.p>0?`Oberkante hochziehen und ${t.p/360}× rückwärts zu dir überschlagen`:t.p==-180?'Oberkante nach unten, halber Überschlag nach vorn':`Oberkante nach unten, ${-t.p/360}× nach vorn überschlagen`;
  const L=(t.f>0)!=goofy?'linke':'rechte',C=(t.s>0)!=goofy?'im':'gegen den',a=Math.abs(t.f),o=[];
  if(a)o.push((a==180?'Halb':a/360+'×')+` über die ${L} Kante rollen`);
  if(t.s)o.push(`${Math.abs(t.s)}° ${C} Uhrzeigersinn drehen`);
  return o.length?o.join(' und '):'Gerade hochwerfen, ohne Drehung';
}

/* ---------- Punkte, Elo, Boards: gemeinsam für Spiel und Server ---------- */
const REP=[1,.8,.6,.4];
const ptsFor=(t,q,n,nollie,c=1)=>Math.round(t.v*(.5+.5*clamp(q,0,1))*REP[Math.min(3,n)]*(nollie?1.2:1)*comboMul(c)/5)*5;
const eloNew=(a,b,s,k=32)=>Math.max(100,Math.round(a+k*(s-1/(1+10**((b-a)/400)))));
const N1=['Turbo','Wilder','Goldener','Flotter','Stiller','Cooler','Mutiger','Frecher','Schneller','Lässiger','Rasender','Grüner'],N2=['Otter','Dachs','Falke','Igel','Luchs','Panda','Rabe','Tiger','Wal','Fuchs','Gecko','Biber'];
const nameOf=n=>`${N1[(n>>>0)%12]} ${N2[((n>>>0)/12|0)%12]} ${((n>>>0)/144|0)%90+10}`;
/* fremde Board-Daten säubern; Bild und Schriftzug nur unter Freunden */
function cleanBoard(b,free){
  const o={},s=(v,m)=>typeof v=='string'&&v.length<=m?v:'';b=b&&typeof b=='object'?b:{};
  for(const k of['pt','gr','wh','tr'])o[k]=/^[a-z]{2,8}$/.test(s(b[k],8))?b[k]:'';
  for(const k of['c1','c2','c3','cg','cw'])o[k]=/^#[0-9a-f]{6}$/i.test(s(b[k],7))?b[k]:'#1489c4';
  o.nm=free?s(b.nm,12).replace(/[<>&"]/g,''):'';o.art=free&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s(b.art,400000))?b.art:'';
  o.sk=typeof b.sk=='string'&&Object.hasOwn(SKV,b.sk)?b.sk:'';if(o.sk)o.nm=o.art='';
  /* Board-Pass: gewonnene Duelle und bis zu fünf Vorbesitzer als Nummern für nameOf, nie freier Text */
  o.w=Number.isInteger(b.w)?clamp(b.w,0,WINMAX):0;o.ow=Array.isArray(b.ow)?b.ow.filter(n=>Number.isInteger(n)&&n>=0&&n<12960).slice(-5):[];o.tq=cleanTq(b.tq);return o}
/* Profilbild: i = gezeichnete Figur, p = eigenes Foto. Fotos nur im Duell per Code, Fremde sehen immer die Figur. */
function cleanAv(a,free){a=a&&typeof a=='object'?a:{};return{i:typeof a.i=='string'&&/^[a-z]{2,8}$/.test(a.i)?a.i:'mann',p:free&&typeof a.p=='string'&&a.p.length<=AVMAX&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(a.p)?a.p:''}}
const AVMAX=40000;

/* ---------- Finger-Steuerung wie auf dem echten Board ----------
   Hinterer Finger (h) auf dem Tail: antippen = Pop, seitlich ziehen = Shove-it (kurz 180°, weit 360°), nach unten = Impossible.
   Vorderer Finger (v) auf der Nose: hochschieben = Ollie, seitlich wischen = je ein Flip, nach unten = Überschlag nach vorn.
   Jede Berührung ist genau ein Strich. Längen sind Anteile der Bildschirmbreite. */
const LONG=.28,TIP=.07;
const strokeVal=s=>{const l=s.len>=LONG;
  if(s.w=='v')return s.ax=='x'?[360*s.dir,0,0]:s.dir>0?[0,0,l?-360:-180]:[0,0,0];
  return s.ax=='x'?[0,(l?360:180)*s.dir,0]:s.dir>0?[0,0,360]:[0,0,0]};
/* Güte .5..1 aus Länge, Richtung und Rhythmus der Striche */
function strokeQ(a,mixed){
  let e=a.some(s=>s.w=='v'||s.ax=='x'||s.dir>0)?0:.35;const f=a.find(s=>s.w=='v');
  for(const s of a){const side=s.ax=='x',two=s.w=='h'?side:!side&&s.dir>0;
    const d=two?(s.len>=LONG?Math.max(0,.36-s.len)*2.5:Math.max(0,Math.abs(s.len-.17)-.07)*3):Math.max(0,.13-s.len)*2.5;
    e=Math.max(e,d+Math.max(0,s.dev-25)/45*.25)}
  if(f)e+=clamp((f.t-.65)*.6,0,.25);if(mixed)e+=.25;return clamp(1-e,.5,1)}
/* Supersprung: full = Punkte bis die Dose voll ist, air = Flugzeit in s, gap = Pause in ms, die einen Trick in der Luft abschließt */
const SJUMP={full:3000,air:4.2,gap:380,mul:1.5,throws:3};
const chargeAdd=(c,pts)=>Math.min(1,c+pts/SJUMP.full),sjPts=p=>Math.round(p*SJUMP.mul/5)*5;
class Fingers{
  constructor(cb){this.cb=cb;this.goofy=false;this.W=390;this.mid=430;this.air=1.25;this.can=()=>true;this.reset()}
  reset(){this.p=new Map();this.st='idle';this.done=[];this.t0=-1e9;this.sup=false;this.base=[0,0,0];this.now=0}
  begin(s,x,y,t){Object.assign(s,{x,y,x0:x,y0:y,dx:0,dy:0,t,e:t})}
  pop(t,sup=false){this.st='air';this.t0=t;this.done=[];this.sup=sup;this.base=[0,0,0];this.fly=[0,0,0];for(const s of this.p.values()){this.begin(s,s.x,s.y,t);s.old=sup}this.onpop?.(sup)}
  dur(){return(this.sup?SJUMP.air:this.air)*1000}
  down(id,x,y,t){const h=[...this.p.values()].find(q=>q.w=='h'),s={w:y<this.mid||h&&y<h.y-this.W*.15?'v':'h',b:t};this.begin(s,x,y,t);this.p.set(id,s);
    if(this.st=='idle'&&s.w=='h'&&t-this.t0>60&&this.can())this.pop(t)}
  move(id,x,y){const s=this.p.get(id);if(!s)return;s.x=x;s.y=y;const dx=x-s.x0,dy=y-s.y0;if(dx*dx+dy*dy>s.dx*s.dx+s.dy*s.dy){s.dx=dx;s.dy=dy;s.e=this.now}}
  /* Strich einer Berührung; null = nur getippt. Der Flick vorn darf schräg nach vorn gehen wie der echte Fuß. */
  stroke(s){const len=Math.hypot(s.dx,s.dy)/this.W;if(len<TIP)return null;const x=Math.abs(s.dx),y=Math.abs(s.dy),side=x>=y*(s.w=='v'?.6:1),a=Math.atan2(side?y:x,side?x:y)*D;
    return{w:s.w,ax:side?'x':'y',dir:Math.sign(side?s.dx:s.dy),len,dev:Math.max(0,a-(side&&s.w=='v'?20:0)),t:(s.t-this.t0)/1000,e:s.e}}
  up(id){const s=this.p.get(id);this.p.delete(id);if(!s)return;const k=this.stroke(s);if(!k)return;if(this.st=='air'){if(!this.sup||!s.old)this.done.push(k)}else if(!s.old&&s.w=='v')this.onmiss?.()}
  /* laufende Drehung [F,S,P] für die Anzeige, folgt dem Finger */
  total(){const o=[...this.base],add=v=>v.forEach((x,i)=>o[i]+=x);this.done.forEach(s=>add(strokeVal(s)));
    for(const q of this.p.values()){const s=!(this.sup&&q.old)&&this.stroke(q);if(!s)continue;const v=strokeVal(s),k=clamp(s.len/.15,0,1);add(v.map(x=>x*k))}return o}
  /* Supersprung: Jeder Trick endet nach einer kurzen Pause, der nächste beginnt mit dem nächsten Wisch, ohne neuen Absprung. */
  tickSuper(t){
    const held=[...this.p.values()].filter(s=>!s.old&&this.stroke(s)),end=t-this.t0>=this.dur(),last=Math.max(...this.done.map(s=>s.e),...held.map(s=>s.e));
    if((this.done.length||held.length)&&(end||t-last>SJUMP.gap)){for(const s of held){this.done.push(this.stroke(s));s.old=true}
      const t1=Math.min(...this.done.map(s=>s.t)),a=this.last=this.done.map(s=>({...s,t:s.t-t1}));this.base=[0,0,0];const v=[0,0,0];a.forEach(s=>strokeVal(s).forEach((x,i)=>v[i]+=x));this.fly=this.fly.map((x,i)=>x+v[i]);this.base=[...this.fly];this.done=[];
      const[F,S,P]=v,flip=!!P,g=this.goofy?1:-1;this.cb({f:F*g,s:S*g,p:P,flip,air:0,nollie:false,k:strokeQ(a,flip&&!!(F||S)),sj:true})}
    if(end&&this.st=='air'){this.st='idle';this.t0=t;this.sup=false;this.base=[0,0,0];for(const s of this.p.values()){s.old=true;this.begin(s,s.x,s.y,t)}this.onland?.()}}
  tick(t){this.now=t;if(this.st!='air')return;if(this.sup)return this.tickSuper(t);if(t-this.t0<this.dur())return;let next=null;
    for(const s of this.p.values()){const k=this.stroke(s);if(k)this.done.push(k);else if(s.w=='h'&&t-s.b<300&&s.b>this.t0+50)next=s;s.old=true;this.begin(s,s.x,s.y,t)}
    const a=this.last=this.done;this.p.forEach(s=>{if(!s.old||s!==next)s.old=true});let[F,S,P]=this.total();const flip=!!P,k=strokeQ(a,flip&&!!(F||S)),g=this.goofy?1:-1;
    this.st='idle';this.t0=t;this.done=[];this.cb({f:F*g,s:S*g,p:P,flip,air:this.air,nollie:false,k});
    if(next&&this.st=='idle'&&this.can())this.pop(t)} // kurz vor der Landung getippt: sofort weiter
}
/* Striche für einen Trick, mit Startzeit t und Dauer d in Sekunden: Grundlage für Vorführung, Text und Tests */
function fingerPlan(t,goofy){
  const g=goofy?1:-1,H=[],V=[],S=Math.sign(t.s*g),n=Math.abs(t.s)/180;
  for(let i=0;i<n>>1;i++)H.push({ax:'x',dir:S,len:.38,d:.2});if(n%2)H.push({ax:'x',dir:S,len:.17,d:.14});
  for(let i=0;i<t.p/360;i++)H.push({ax:'y',dir:1,len:.25,d:.18});
  if(!H.length)H.push({ax:'',dir:0,len:0,d:.1});
  for(let i=0;i<Math.abs(t.f)/360;i++)V.push({ax:'x',dir:Math.sign(t.f*g),len:.25,d:.15});
  if(t.p<0){for(let i=0;i<-t.p>>0;i+=360)V.push({ax:'y',dir:1,len:t.p==-180?.17:.38,d:.2})}
  if(!t.f&&!t.s&&!t.p)V.push({ax:'y',dir:-1,len:.22,d:.22});
  let a=0;for(const s of H){s.w='h';s.t=a;a+=s.d+.12}a=.24;for(const s of V){s.w='v';s.t=a;a+=s.d+.12}return[...H,...V]}
/* Anleitung in Schritten: erst hinten, dann vorn */
function fingerSteps(t,goofy){
  const P=fingerPlan(t,goofy),o=[],lr=s=>s.dir<0?'links':'rechts';
  for(const w of['h','v']){const a=P.filter(s=>s.w==w);if(!a.length)continue;const s=a[0],x=a.length>1?a.length+'× ':'',l=a.filter(q=>q.len>=LONG).length;
    o.push({w,s:(w=='h'?'Hinten ':'Vorn ')+(!s.ax?'antippen':w=='v'?s.ax=='x'?`${x}nach ${lr(s)} wischen`:s.dir<0?'nach oben schieben':`${x}${l?'weit':'kurz'} nach unten wischen`:
      s.ax=='y'?`${x}nach unten ziehen`:l&&l<a.length?`weit, dann kurz nach ${lr(s)} wischen`:`${x}${l?'weit':'kurz'} nach ${lr(s)} wischen`)})}
  return o}
const howFinger=(t,goofy)=>fingerSteps(t,goofy).map(s=>s.s).join(', dann ').replace(', dann Vorn',', dann vorn');
/* Welcher Schritt war falsch? */
function fingerHint(t,a,goofy){
  const key=l=>l.filter(s=>s.ax&&!(s.ax=='y'&&s.dir<0)).map(s=>s.ax+s.dir+(s.ax=='x'&&s.w=='v'||s.ax=='y'&&s.w=='h'?'':s.len>=LONG)).sort().join(),P=fingerPlan(t,goofy);
  return fingerSteps(t,goofy).find(q=>key(P.filter(s=>s.w==q.w))!=key(a.filter(s=>s.w==q.w)))?.s
    ||(a.some(s=>s.w=='h')&&!P.some(s=>s.w=='h'&&s.ax)?'Hinten nur antippen':'Vorn nichts machen')}

/* ---------- Kombos: verschiedene Tricks direkt hintereinander ---------- */
const COMBO_MS={finger:1400,wurf:4500};
const comboMul=n=>[1,1,1.2,1.4,1.6,2][Math.min(5,n)],comboCoins=n=>n<2?0:5*Math.min(4,n-1);
/* c={n,ids}; gap = ms zwischen letzter Landung und neuem Absprung. Liefert die neue Kombo-Länge. */
function comboStep(c,id,q,gap,inp,x=1){const ok=q>=.5,on=ok&&c.n>0&&typeof gap=='number'&&gap>-500&&gap<=COMBO_MS[inp]*x&&!c.ids.includes(id);
  c.ids=on?[...c.ids,id]:ok?[id]:[];return c.n=c.ids.length}

/* ---------- Super-Kombo: zehn vorgegebene Tricks in fester Reihenfolge ----------
   Gleicher seed = gleiche Folge, im Duell haben deshalb beide Spieler dieselben Bilder. */
const SUPER={n:10,pts:3000,coins:100};
const SPOOL=TRICKS.filter(t=>t.id[0]!='c'&&Math.abs(t.f)<=720&&Math.abs(t.s)<=540&&Math.abs(t.p)<=360).sort((a,b)=>a.v-b.v);
function superSeq(seed,round){
  let s=round*7919+1;for(const c of String(seed))s=(s*31+c.charCodeAt(0))%2147483646;s=s%2147483646+1;const rnd=()=>(s=s*16807%2147483647)/2147483647;rnd();rnd();
  const a=SPOOL.slice(0,14+Math.min(5,round)*4),o=[];while(o.length<SUPER.n)o.push(a.splice(rnd()*a.length|0,1)[0]);return o}
const superAt=(seed,i)=>superSeq(seed,i/SUPER.n|0)[i%SUPER.n];
/* s={ok:{},done:0}; i = laufende Nummer des Bildes. true, wenn damit eine Super-Kombo voll ist. Reihenfolge der Meldungen egal. */
function superHit(s,seed,i,id,q){if(!Number.isInteger(i)||i<0||i>=200||!(q>=.5)||superAt(seed,i).id!=id)return false;const r=i/SUPER.n|0,k=s.ok[r]??=[];if(k.includes(i))return false;k.push(i);if(k.length<SUPER.n)return false;s.done++;return true}

/* ---------- Wert der Boards ----------
   SKV: Sammelboards aus sammlung.js. PRV: Preise der Teile, gleich wie in KIND (tests/sammlung.js prüft das).
   Dazu kommen 100 je gewonnenem Board-Duell, höchstens 1.000. */
const SKV={toast:500,gurr:700,sockel:900,karton:1200,bubu:1500,glibber:2000,chromi:2600,lava:3300,disco:4200,socker:5000,kater:7000,gold:10000};
const PRV={pt:{check:150,waves:250,sun:300,bolt:400,flame:600,stars:500,drip:700,skull:900,galaxy:1200,kirsch:450,suess:550,wild:650,ytwok:700,neon:800,allee:900,manga:1000,mecha:1200,band:1300,drache:1500},gr:{line:120,check:250,rays:400,camo:500,name:350},wh:{core:150,stripe:300,gold:500,glow:900},tr:{black:200,red:300,gold:800,teal:450}};
/* Technik: Stufe 0..3 für [Deck, Kugellager, Rollen, Achsen, Griptape]; TQP = Münzen insgesamt bis zur Stufe, zählt voll zum Wert */
const TQN=5,TQMAX=3,TQP=[0,100,400,1100],cleanTq=a=>Array.from({length:TQN},(_,i)=>Array.isArray(a)&&Number.isInteger(a[i])?clamp(a[i],0,TQMAX):0);
const WINV=100,WINMAX=10,prv=(k,i)=>Object.hasOwn(PRV[k],i)?PRV[k][i]:0;
const worth=b=>(b.sk?SKV[b.sk]||0:prv('pt',b.pt)+prv('gr',b.gr))+prv('wh',b.wh)+prv('tr',b.tr)+WINV*(b.w||0)+(b.tq||[]).reduce((s,l)=>s+TQP[l],0);
/* Gegen Fremde nur Boards mit ähnlichem Wert: anfangs höchstens das 1,5-Fache, nach 50 s Warten höchstens das 2,5-Fache */
const fairPair=(a,b,ms=0)=>{const x=Math.max(500,a),y=Math.max(500,b);return Math.max(x,y)/Math.min(x,y)<=Math.min(2.5,1.5+ms/50000)};

/* ---------- Fähigkeiten der Sammelboards ----------
   Fahrer a={sk,l}, Stufe l 1..5. Absichtlich klein: höchstens +10 % auf passende Tricks (Notlösungen bis +20 %), damit im Duell Können gewinnt.
   x={q Güte, n Kombo, k Wiederholungen, sj Supersprung, v Grundwert des Tricks} */
const ABMAX=5,abOf=(sk,l,tq)=>{const ok=typeof sk=='string'&&Object.hasOwn(SKV,sk)&&Number.isInteger(l);return{sk:ok?sk:'',l:ok?clamp(l,1,ABMAX):0,tq:cleanTq(tq)}};
/* Figur und Technik zusammen: höchstens +12 % auf saubere, +20 % auf wackelige oder wiederholte Tricks */
function abGain(a,x){if(!a||!(x.q>=.5))return 0;const on={chromi:x.q>.93,lava:x.n>=3,disco:!!x.sj,kater:x.v>=500,gold:true,karton:x.k>0,bubu:x.q<.8}[a.sk],[d,,w,,g]=a.tq,s=x.q>=.8;
  return Math.min(s&&!x.k?.12:.2,(on?a.l*({gold:.01,karton:.04,bubu:.04}[a.sk]||.02):0)+(x.v>=500?d*.02:0)+(s?g*.01:w*.03))}
const abPts=(a,p,x)=>Math.round(p*(1+abGain(a,x))/5)*5,abVal=(a,sk,s)=>a?.sk==sk?a.l*s:0,tqv=(a,i)=>a?.tq[i]||0;
const abFill=a=>1+Math.min(.3,abVal(a,'glibber',.05)+tqv(a,3)*.05),abGap=a=>1+Math.min(.3,abVal(a,'sockel',.05)+tqv(a,1)*.05),abSup=a=>abVal(a,'socker',100);

/* ---------- Rennen: sec = Punkte je Sekunde Vorsprung, len = Streckenlänge, trick = Anteil der Trickpunkte ---------- */
const RACE={sec:300,len:2300,trick:.25};
/* Endstand aus Zeiten und Punkten beider Fahrer; Spiel und Server rechnen gleich */
function raceEnd(ta,tb,a,b){const d=Math.abs(ta-tb),bonus=Math.round(d*RACE.sec/10)*10,A=a+(ta<tb?bonus:0),B=b+(tb<ta?bonus:0);return{ta,tb,d,bonus,first:ta<=tb?0:1,A,B,win:A==B?ta<tb:A>B,draw:A==B&&ta==tb}}
