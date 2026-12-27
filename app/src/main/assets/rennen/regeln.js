/* ---------- Regeln des Rennens ----------
   Ohne Bildschirm und Ton, damit tests/rennen.js ganze Rennen durchrechnen kann. Braucht core.js (Tricks, Kombos, RACE).
   x rechts, y Fahrtrichtung, z Höhe. 4 Einheiten sind etwa 1 Meter. */
const LX=[-2.7,0,2.7],GRAV=26,RAILZ=1.15,JUMP=11.4,NEAR=3.5,ROT=1150; // ROT: so schnell dreht sich ein Board, Grad je Sekunde
const PT={first:50,grind:50,clean:30,ramp:30,shove:50,can:20};
const rng=s=>{s=(s>>>0)%2147483646+1;return()=>(s=(s*16807)%2147483647)/2147483647};

/* Strecke: immer wieder andere Folge aus Stangen, Rampen, Kisten und Sprühdosen */
function makeTrack(seed,len=RACE.len){
  const r=rng(seed),T=[],pick=a=>a[r()*a.length|0],mix=a=>{for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  const rail=(lane,y,l)=>T.push({k:'rail',lane,y,e:y+l}),box=(lane,y)=>T.push({k:'box',lane,y,e:y+1.4}),ramp=(lane,y)=>T.push({k:'ramp',lane,y,e:y+5}),can=(lane,y,z=.9)=>T.push({k:'can',lane,y,e:y,z});
  let y=120,bag=[];rail(1,y,46);y+=46+40;
  while(y<len-150){
    if(!bag.length)bag=mix(['rail','rail','duo','ramp','ramp2','slalom','step']);
    const k=bag.pop(),l=r()*3|0,o=mix([0,1,2].filter(i=>i!=l));
    if(k=='rail'){const n=40+r()*30;rail(l,y,n);box(o[0],y+n*.5);if(r()<.5)can(o[1],y+n*.6);y+=n}
    if(k=='duo'){const n=44+r()*20;rail(0,y,n);rail(2,y,n);can(1,y+n*.3);can(1,y+n*.6);y+=n}
    if(k=='step'){const n=30+r()*10;rail(l,y,n);rail(l,y+n+20,n+8);box(o[0],y+n+10);y+=n*2+28}
    if(k=='ramp'){ramp(l,y);can(l,y+16,3.6);box(o[0],y+3);y+=30}
    if(k=='ramp2'){ramp(0,y);ramp(2,y);box(1,y+3);y+=30}
    if(k=='slalom'){box(l,y);box(o[0],y);can(o[1],y+1);const m=pick([l,o[0]]);y+=34;for(const i of[0,1,2])if(i!=m)box(i,y);can(m,y+1);y+=4}
    y+=34+r()*16}
  T.sort((a,b)=>a.y-b.y);T.forEach((p,i)=>p.i=i);return{seed,len,P:T}}

/* Trick als Drehung für die Anzeige; halbe Überschläge werden ganz gezeigt, damit das Board auf den Rollen landet */
const turnOf=v=>[v[0],v[1],Math.abs(v[2])==180?v[2]*2:v[2]];
/* rev: Board steht nach halben Drehungen andersherum. onAir und onLand verbinden die Fingersteuerung mit dem Fahrer. */
const newRider=(n,lane,ride)=>({n,lane,ride:ride||abOf('',0),x:LX[lane],y:0,z:0,v:0,vz:0,st:'roll',rail:null,b:0,bv:0,gt:0,air:0,want:[0,0,0],rot:[0,0,0],rev:0,tk:null,up:0,land:-99,
  combo:{n:0,ids:[]},rep:{},best:0,cc:0,log:[],ramp:null,stun:0,imm:0,lastPush:-9,can:0,turbo:0,pts:0,done:0,s:{rails:0,first:0,tricks:0,shoves:0,falls:0,grind:0,top:0}});

/* net: Verbindung im Online-Rennen (netz.js). Dann ist r[1] der Fahrer vom anderen Handy und wird nur nachgezeichnet. */
class Race{
  constructor(seed,{lane=0,ride,net=null}={}){this.tr=makeTrack(seed);this.net=net;this.r=[newRider('du',lane,ride),newRider('pc',2-lane)];this.t=0;this.on=false;this.ev=[];this.got={};this.rand=rng(seed+77)}
  say(k,r,o){this.ev.push({k,r,...o})}
  give(r,p,k,o){if(r.done)return;r.pts+=p;this.say('pts',r,{p,why:k,...o})}
  other(r){return this.r[r==this.r[0]?1:0]}
  charge(r,c){const f=r.can<1;r.can=Math.min(1,r.can+c);if(f&&r.can>=1)this.say('full',r)}
  near(y){const P=this.tr.P;let a=0,b=P.length;while(a<b){const m=a+b>>1;P[m].y<y-90?a=m+1:b=m}const o=[];for(;a<P.length&&P[a].y<y+90;a++)o.push(P[a]);return o}
  railAt(lane,y,m=0){return this.near(y).find(p=>p.k=='rail'&&p.lane==lane&&y>=p.y-m&&y<p.e-2)}

  /* ----- Was man tun kann ----- */
  /* Anschub: q 0..1, schneller gewischt = stärker */
  push(r,q){if(!this.on||r.done||r.st!='roll'||r.stun>0||this.t-r.lastPush<.16)return false;r.lastPush=this.t;r.v+=(1.2+3*clamp(q,0,1))*(1+tqv(r.ride,2)*.015)*Math.max(0,1-r.v/40);this.say('push',r,{q});return true}
  jump(r){if(!this.on||r.stun>0)return false;
    if(r.st=='rail'){this.offRail(r,true);r.vz=JUMP*.9;return true}
    if(r.st!='roll')return false;
    const hi=r.ramp;this.lift(r,(hi?JUMP*1.42:JUMP)*(1+tqv(r.ride,0)*.01),hi?2:1);this.say('jump',r,{hi:!!hi});return true}
  /* Abheben: ab hier zählt der Trick. air 1 = Sprung, 2 = von der Rampe */
  lift(r,vz,air){r.st='air';r.vz=vz;r.air=air;r.ramp=null;r.want=[0,0,0];r.rot=[0,0,0];r.tk=null;r.up=this.t;r.onAir?.()}
  /* Zeit bis zur Landung auf dem Boden oder der Stange in dieser Spur */
  airLeft(r){const s=r.vz**2+2*GRAV*(r.z-RAILZ),f=h=>(r.vz+Math.sqrt(Math.max(0,r.vz**2+2*GRAV*(r.z-h))))/GRAV,a=f(RAILZ);return s>0&&this.railAt(r.lane,r.y+r.v*a,1)?a:f(0)}
  /* Fertiger Trick t mit Güte k, für den Computer */
  trick(r,t,k){if(r.st!='air'||r.tk)return false;r.tk={t,k};r.want=turnOf([-t.f,-t.s,t.p]);return true}
  side(r,d){if(!this.on||r.done||r.st=='air'||r.stun>0)return false;
    const to=r.lane+d;if(to<0||to>2)return false;
    const o=this.other(r);if(o.lane==to&&Math.abs(o.y-r.y)<NEAR&&Math.abs(o.z-r.z)<1.7&&!o.done)if(!this.shove(r,o,d))return false;
    if(r.st=='rail'){this.offRail(r,true);r.vz=6}
    else if(this.railAt(to,r.y,1)){this.lift(r,9.3,1);this.say('jump',r,{})}
    else this.say('lane',r,{d});
    r.lane=to;return true}
  /* true, wenn die Spur danach frei ist */
  shove(a,o,d){
    if(o.imm>0){this.say('bounce',a,{d});return false}
    const free=this.free(o,d);a.s.shoves++;this.say('shove',a,{d});this.give(a,PT.shove,'shove');this.charge(a,.12);
    if(this.net){o.imm=2.6;this.net.shove(d)}else this.shoved(o,d);return free}
  free(o,d){const to=o.lane+d;return to>=0&&to<=2&&!this.railAt(to,o.y,2)}
  /* Geschubst werden: langsamer, kurz benommen, runter von der Stange. Online meldet das der Server. */
  shoved(o,d){const f=this.free(o,d);o.imm=2.6;o.v*=.72;o.stun=.45;if(o.st=='rail')this.offRail(o,false);if(f)o.lane+=d}
  tap(r,d){if(r.st=='rail'){r.bv+=d*1.45;return true}return false}
  boost(r){if(!this.on||r.can<1||r.done)return false;r.can=0;r.turbo=2.2;this.say('turbo',r);return true}

  offRail(r,ok){if(!r.rail)return;r.rail=null;r.b=0;if(ok)this.lift(r,5,1);else{r.st='air';r.vz=2;r.air=0;r.want=[0,0,0]}if(ok&&r.gt>.5){this.give(r,PT.clean,'clean');this.charge(r,.1)}}
  trip(r,why,k=.5){r.v*=k;r.stun=.65;r.imm=Math.max(r.imm,1.2);r.want=[0,0,0];r.combo.n=0;r.combo.ids=[];r.s.falls++;this.say('trip',r,{why})}

  step(dt){
    if(!this.on)return;this.t+=dt;
    for(const r of this.r)if(this.net&&r==this.r[1])this.net.ghost(r,dt);else this.move(r,dt);
    /* Auffahren: wer deutlich schneller von hinten kommt, schubst den anderen zur Seite */
    const[a,b]=this.r,f=a.y>b.y?a:b,h=f==a?b:a,gap=f.y-h.y;if(this.net&&h==b)return;
    if(f.lane==h.lane&&gap<3.35&&Math.abs(f.z-h.z)<.9&&!f.done&&!h.done&&Math.abs(f.x-h.x)<1.3){
      let d=0;if(h.v-f.v>3&&f.imm<=0){d=f.lane==1?(this.rand()<.5?-1:1):f.lane?-1:1;if(!this.free(f,d))d=f.lane==1&&this.free(f,-d)?-d:0;if(d)this.shove(h,f,d)}
      if(!d){h.v=Math.min(h.v,f.v);if(gap>1)h.y=Math.min(h.y,f.y-3.3+(3.3-gap)*.9)}}
  }
  move(r,dt){
    const y0=r.y;r.stun=Math.max(0,r.stun-dt);r.imm=Math.max(0,r.imm-dt);
    if(r.turbo>0){r.turbo-=dt;r.v+=(42-r.v)*(1-Math.exp(-dt*3.2))}
    else if(r.done)r.v*=Math.exp(-dt*.9);
    else if(r.st=='roll')r.v=Math.max(r.v-(r.v*.1*(1-tqv(r.ride,1)*.04)+.35+Math.max(0,r.v-34)*.6)*dt,Math.min(r.v,7));
    else if(r.st=='rail')r.v+=(17-r.v)*dt*.5;
    else r.v-=r.v*.13*dt;
    r.s.top=Math.max(r.s.top,r.v);r.y+=r.v*dt;r.x+=(LX[r.lane]-r.x)*(1-Math.exp(-dt*11));this.spin(r,dt);
    const P=this.tr.P;
    for(let i=this.from(r);i<P.length&&P[i].y<r.y+2;i++){const p=P[i];if(p.lane!=r.lane||Math.abs(r.x-LX[p.lane])>1.25)continue;
      if(p.k=='can'){if(!this.got[p.i]&&Math.abs(r.y-p.y)<1.8&&Math.abs(r.z+.4-p.z)<1.5){this.got[p.i]=r.n;this.give(r,PT.can,'can');this.charge(r,.12)}}
      else if(p.k=='box'){if(r.y+1.2>=p.y&&y0+1.2<p.y+.9&&r.z<.75&&r.st!='rail'&&r['h'+p.i]!=1){r['h'+p.i]=1;if(r.imm<=0||r.stun<=0)this.trip(r,'box')}}
      else if(p.k=='ramp'){if(r.st=='roll'&&y0<=p.y&&r.y>p.y)r.ramp=p}
      else if(p.k=='rail'){
        if(r.st=='roll'&&y0+1.4<=p.y&&r.y+1.4>p.y){r.v*=.62;r.stun=.4;r.imm=Math.max(r.imm,.8);r.lane+=r.lane==1?(this.other(r).lane==0?1:-1):r.lane?-1:1;this.say('late',r);r.s.falls++}
        else if(r.st=='air'&&r.vz<0&&r.z<=RAILZ&&r.z>RAILZ-.75&&r.y>=p.y-1&&r.y<p.e-2)this.onRail(r,p)}}
    if(r.ramp){const p=r.ramp;if(r.y>=p.e||r.lane!=p.lane){r.ramp=null;if(r.y>=p.e&&r.lane==p.lane){r.z=1.2;this.lift(r,JUMP*1.12,2);this.say('jump',r,{ramp:1})}}else if(r.st=='roll')r.z=1.2*clamp((r.y-p.y)/(p.e-p.y),0,1)}
    if(r.st=='air'){r.vz-=GRAV*dt;r.z+=r.vz*dt;if(r.z<=0&&r.vz<0){r.z=0;r.st='roll';this.landed(r)}}
    else if(r.st=='rail'){const p=r.rail;r.gt+=dt;r.s.grind+=dt;r.z=RAILZ;r.land=this.t;r.acc+=PT.grind*dt*(p.o==r.n?1:.5);if(r.acc>=10&&!r.done){r.acc-=10;r.pts+=10}this.charge(r,dt*.06);
      r.bv+=((4.2+r.gt*1.1)*(1-tqv(r.ride,3)*.05)*r.b+Math.sin(this.t*2.3+p.i*1.7)*1.1)*dt;r.bv*=Math.exp(-dt*.9);r.b+=r.bv*dt;
      if(Math.abs(r.b)>=1){const d=Math.sign(r.b);this.offRail(r,false);const to=r.lane+d;r.lane=to<0||to>2?r.lane-d:to;this.trip(r,'rail',.62)}
      else if(r.y>=p.e-.5)this.offRail(r,true)}
    else if(!r.ramp)r.z=0;
    if(!r.done&&r.y>=this.tr.len){r.done=this.t;this.say('goal',r)}
  }
  from(r){const P=this.tr.P;let i=r.fi||0;while(i<P.length&&P[i].e<r.y-4&&P[i].y<r.y-90)i++;r.fi=i;return i}
  /* Das Board dreht sich höchstens mit ROT der gewünschten Drehung hinterher */
  spin(r,dt){if(r.st=='air')for(let i=0;i<3;i++)r.rot[i]+=clamp(r.want[i]-r.rot[i],-ROT*dt,ROT*dt)}
  /* Trick am Ende des Fluges erkennen und zählen. false = noch nicht fertig gedreht */
  settle(r){
    const x=r.onLand?r.onLand():r.tk,left=Math.max(...r.want.map((w,i)=>Math.abs(w-r.rot[i])));r.tk=null;r.rot=[0,0,0];r.want=[0,0,0];
    if(!x||r.air<1)return true;if(left>75)return false;
    const{t,k}=x;if(t.s/180%2)r.rev^=1;if(t.id=='0,0')return true;
    const n=comboStep(r.combo,t.id,k,(r.up-r.land)*1000,'wurf',abGap(r.ride)),c=r.rep[t.id]||0;r.rep[t.id]=c+1;
    const p=Math.round(abPts(r.ride,ptsFor(t,k,c,false,n),{q:k,n,k:c,sj:false,v:t.v})*RACE.trick/5)*5;
    r.s.tricks++;r.best=Math.max(r.best,n);r.cc+=comboCoins(n);r.log.push({t,n:t.n,q:k,p});this.give(r,p,'trick',{t,n,q:k});this.charge(r,Math.min(.12,.04+p/2500)*abFill(r.ride));return true}
  landed(r){if(!this.settle(r)){this.trip(r,'flip',.55);return}
    if(r.air)r.land=this.t;if(r.air>1&&!r.stun){this.give(r,PT.ramp,'ramp');this.charge(r,.1)}r.air=0;this.say('land',r,{})}
  onRail(r,p){
    const o=this.other(r);if(o.rail==p&&Math.abs(o.y-r.y)<NEAR){if(o.imm>0){this.say('bounce',r,{d:1});r.vz=6;return}this.shove(r,o,r.x<LX[p.lane]?1:-1);if(!this.net&&o.lane==p.lane)o.lane+=o.lane==2?-1:1}
    if(!this.settle(r)){r.lane+=r.lane==2?-1:1;this.trip(r,'flip',.55);return}
    r.st='rail';r.rail=p;r.z=RAILZ;r.vz=0;r.gt=0;r.acc=0;r.b=(this.rand()<.5?-1:1)*(.12+this.rand()*.1)+(r.x-LX[p.lane])*.12;r.bv=0;r.air=0;
    if(!r['r'+p.i]){r['r'+p.i]=1;r.s.rails++;if(this.net)this.net.rail(p.i);else if(!p.o)this.first(r,p)}
    this.say('grind',r,{p})}
  /* Als Erster auf der Stange. Online entscheidet der Server, wer das war. */
  first(r,p){p.o=r.n;r.s.first++;this.give(r,PT.first,'first');this.charge(r,.1)}
  result(){const[a,b]=this.r;return raceEnd(a.done||this.eta(a),b.done||this.eta(b),a.pts,b.pts)}
  eta(r){return this.t+(this.tr.len-r.y)/Math.max(18,r.v)}
}

/* ---------- Computer-Gegner ---------- */
const FOES=[
 {id:'toast',lv:'Leicht',rate:2.1,q:.4,rail:.55,late:.25,react:.4,wob:.25,flip:.3,k:.62,shove:.12,box:.86,turbo:2.5,L:['1,0','-1,0','0,1','0,-1']},
 {id:'gurr',lv:'Mittel',rate:2.5,q:.5,rail:.78,late:.12,react:.3,wob:.17,flip:.5,k:.76,shove:.4,box:.95,turbo:1.2,L:['1,0','-1,0','0,1','1,1','0,2','p2','-1,-1']},
 {id:'lava',lv:'Schwer',rate:2.8,q:.62,rail:.9,late:.06,react:.24,wob:.1,flip:.75,k:.88,shove:.7,box:.99,turbo:.4,L:['1,0','1,1','1,2','2,0','-1,-2','1,-1','0,3','2,2','p2','-1,1']},
];
class Bot{
  constructor(race,r,c,seed=1){Object.assign(this,{race,r,c});this.R=rng(seed+991);this.plan={};this.tp=.3+this.R()*.3;this.tm=0;this.ts=1;this.tb=0;this.tt=0;this.air=false}
  /* Einmal je Hindernis entscheiden, ob es klappt */
  want(p,k,ch){return this.plan[p.i+k]??=this.R()<ch}
  bad(l,y,m){return this.race.near(y).find(p=>p.lane==l&&(p.k=='box'||p.k=='rail')&&p.y>y-1&&p.y<y+m)}
  /* Einmal je Flug: ein Trick, der in die Zeit passt und die Kombo verlängert. Selten überschätzt er sich. */
  fly(){const{race:g,r,c,R}=this;if(R()>c.flip*(r.air>1?1.25:.7))return;const left=g.airLeft(r)*(R()<.94?.9:1.3),L=c.L.map(i=>TRICKS.find(t=>t.id==i)).filter(t=>Math.max(...turnOf([t.f,t.s,t.p]).map(Math.abs))/ROT<left&&!r.combo.ids.includes(t.id));
    if(L.length)g.trick(r,L[R()*L.length|0],clamp(c.k+(R()-.5)*.3,.5,1))}
  tick(dt){
    const{race:g,r,c,R}=this,o=g.other(r);if(!g.on||r.done)return;
    this.tp-=dt;this.tm-=dt;this.ts-=dt;this.tt-=dt;this.tb-=dt;
    if(r.st=='air'){if(!this.air){this.air=true;if(r.air)this.fly()}return}this.air=false;
    if(r.st=='rail'){const lean=r.b+r.bv*.28;if(Math.abs(lean)>.24&&this.tb<=0){g.tap(r,(R()<c.wob?1:-1)*Math.sign(lean));this.tb=c.react*(.7+R()*.6)}
      if(r.can>=1&&this.tt<=0)g.boost(r);return}
    if(r.stun>0)return;
    const gap=r.y-o.y;
    if(this.tp<=0){const k=gap>60?.72:gap>20?.88:gap<-60?1.06:1;g.push(r,c.q*k*(.75+R()*.5));this.tp=1/(c.rate*k)*(.8+R()*.4)}
    if(r.can>=1){if(this.tt<-c.turbo&&!this.bad(r.lane,r.y,30))g.boost(r)}else this.tt=0;
    if(this.ts<=0){this.ts=.5;if(Math.abs(o.lane-r.lane)==1&&Math.abs(o.y-r.y)<3&&o.imm<=0&&R()<c.shove*.7&&!this.bad(o.lane,r.y,12)){g.side(r,o.lane-r.lane);return}}
    /* nächstes Ziel suchen */
    const ahead=g.near(r.y).filter(p=>p.y>r.y+2&&p.y<r.y+Math.max(34,r.v*1.9)),t=ahead.find(p=>(p.k=='rail'||p.k=='ramp')&&this.want(p,'w',c.rail))||ahead.find(p=>p.k=='can'&&this.want(p,'w',.5));
    let to=r.lane;const near=this.bad(r.lane,r.y,Math.max(22,r.v*1.1));
    if(near&&near!=t&&near.y-r.y>3&&this.want(near,'s',c.box)){const L=[0,1,2].filter(l=>!this.bad(l,r.y,26)&&!g.railAt(l,r.y,3)).sort((a,b)=>Math.abs(a-r.lane)-Math.abs(b-r.lane));if(L.length)to=L[0]}
    else if(t)to=t.lane;
    if(to!=r.lane&&this.tm<=0){const d=Math.sign(to-r.lane),n=r.lane+d;if(!g.railAt(n,r.y,3)&&!this.bad(n,r.y,6)){g.side(r,d);this.tm=.28}}
    const h=this.bad(r.lane,r.y,r.v*.62+2);if(h&&!r.ramp){const s=(h.y-r.y)/Math.max(8,r.v);
      if(h.k=='rail'){if(s<(this.want(h,'l',c.late)?.12:.46)&&s>.05)g.jump(r)}
      else if(s<.36&&s>.1&&this.want(h,'j',c.box))g.jump(r)}
    if(r.ramp&&r.y>r.ramp.e-2.2&&this.want(r.ramp,'j',c.flip*.7))g.jump(r)
  }
}
