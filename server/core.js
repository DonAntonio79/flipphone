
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
const ptsFor=(t,q,n,nollie)=>Math.round(t.v*(.5+.5*clamp(q,0,1))*REP[Math.min(3,n)]*(nollie?1.2:1)/5)*5;
const eloNew=(a,b,s,k=32)=>Math.max(100,Math.round(a+k*(s-1/(1+10**((b-a)/400)))));
const N1=['Turbo','Wilder','Goldener','Flotter','Stiller','Cooler','Mutiger','Frecher','Schneller','Lässiger','Rasender','Grüner'],N2=['Otter','Dachs','Falke','Igel','Luchs','Panda','Rabe','Tiger','Wal','Fuchs','Gecko','Biber'];
const nameOf=n=>`${N1[(n>>>0)%12]} ${N2[((n>>>0)/12|0)%12]} ${((n>>>0)/144|0)%90+10}`;
/* fremde Board-Daten säubern; Bild und Schriftzug nur unter Freunden */
function cleanBoard(b,free){
  const o={},s=(v,m)=>typeof v=='string'&&v.length<=m?v:'';b=b&&typeof b=='object'?b:{};
  for(const k of['pt','gr','wh','tr'])o[k]=/^[a-z]{2,8}$/.test(s(b[k],8))?b[k]:'';
  for(const k of['c1','c2','c3','cg','cw'])o[k]=/^#[0-9a-f]{6}$/i.test(s(b[k],7))?b[k]:'#1489c4';
  o.nm=free?s(b.nm,12).replace(/[<>&"]/g,''):'';o.art=free&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s(b.art,400000))?b.art:'';return o}

/* ---------- Finger-Steuerung: zwei Finger = Ollie, wischen = Flip, kreisen = Shove-it ---------- */
class Fingers{
  constructor(cb){this.cb=cb;this.goofy=false;this.W=390;this.air=1.25;this.reset()}
  reset(){this.p=new Map();this.st='idle';this.sum=[0,0,0];this.grp=[];this.tap=-1e9;this.t0=0}
  pop(t){this.st='air';this.t0=t;this.sum=[0,0,0];this.grp=[];for(const s of this.p.values()){this.begin(s,s.x,s.y);this.grp.push(s)}}
  begin(s,x,y){Object.assign(s,{x,y,x0:x,y0:y,lx:x,ly:y,dir:null,turn:0})}
  down(id,x,y,t){const s={};this.begin(s,x,y);this.p.set(id,s);if(this.st=='air')this.grp.push(s);else if(t-this.t0>300&&(this.p.size>=2||t-this.tap<320))this.pop(t);this.tap=t}
  move(id,x,y){const s=this.p.get(id);if(!s)return;s.x=x;s.y=y;const dx=x-s.lx,dy=y-s.ly,m=this.W*.022;if(dx*dx+dy*dy<m*m)return;
    const a=Math.atan2(dy,dx);if(s.dir!==null){let d=a-s.dir;d-=2*Math.PI*Math.round(d/(2*Math.PI));if(Math.abs(d)<2.1)s.turn+=d;else if(Math.abs(s.turn)<1.7){this.commitOne(s);this.begin(s,s.lx,s.ly);this.grp.push(s)}}s.dir=a;s.lx=x;s.ly=y}
  commitOne(s){const v=this.val(s);for(let i=0;i<3;i++)this.sum[i]+=v[i];this.grp=this.grp.filter(q=>q!==s)}
  /* [F,S,P] eines Strichs in Grad: F um die lange Achse, S von oben, P längs */
  val(s){if(Math.abs(s.turn)>1.75)return[0,-s.turn*D*1.07,0];const dx=s.x-s.x0,dy=s.y-s.y0,k=360/(this.W*.33);return Math.hypot(dx,dy)<this.W*.05?[0,0,0]:Math.abs(dx)>=Math.abs(dy)?[dx*k,0,0]:[0,0,dy*k]}
  up(id){const s=this.p.get(id);this.p.delete(id);if(this.st!='air'||!s)return;if(![...this.p.values()].some(q=>this.grp.includes(q)))this.commit()}
  commit(){const m=this.cur();for(let i=0;i<3;i++)this.sum[i]+=m[i];this.grp=[];for(const s of this.p.values()){this.begin(s,s.x,s.y);this.grp.push(s)}}
  cur(){const m=[0,0,0];for(const s of this.grp)this.val(s).forEach((v,i)=>{if(Math.abs(v)>Math.abs(m[i]))m[i]=v});return m}
  total(){const m=this.cur();return this.sum.map((v,i)=>v+m[i])}
  tick(t){if(this.st!='air'||t-this.t0<this.air*1000)return;const pull=(v,n)=>v+(Math.round(v/n)*n-v)*.35;let[F,S,P]=this.total();
    const flip=Math.abs(P)>110&&Math.abs(P)>Math.abs(F)*1.1&&Math.abs(P)>Math.abs(S);F=pull(F,360);S=pull(S,180);P=pull(P,P>0?360:180);
    this.st='idle';this.t0=t;this.grp=[];this.last=[F,S,P];const g=this.goofy?1:-1;this.cb({f:F*g,s:S*g,p:P,flip,air:this.air,nollie:false})}
}
function howFinger(t,goofy){const o=[];if(t.p)return t.p>0?`Nach unten wischen${t.p>360?', doppelt so lang':''}`:t.p==-180?'Kurz nach oben wischen':'Weit nach oben wischen';
  const a=Math.abs(t.f)/360;if(a)o.push((a==.5?'Kurz ':a>1?a+'× ':'')+`nach ${(t.f>0)!=goofy?'links':'rechts'} wischen`);
  if(t.s){const k=Math.abs(t.s)/360;o.push(`${k==.5?'einen halben Kreis':k==1?'einen Kreis':String(k).replace('.',',')+' Kreise'} ${(t.s>0)!=goofy?'im':'gegen den'} Uhrzeigersinn ziehen`)}
  const s=o.join(' und ');return s?s[0].toUpperCase()+s.slice(1):'Nur mit zwei Fingern tippen'}
