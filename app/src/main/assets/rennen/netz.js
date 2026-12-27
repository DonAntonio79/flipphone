/* ---------- Online-Rennen: Verbindung zum Server und Fahrer vom anderen Handy ----------
   Das eigene Handy rechnet nur den eigenen Fahrer. Der Gegner kommt 15-mal je Sekunde als Stand an
   und wird dazwischen aus Tempo und Flugbahn weitergerechnet. */
class Netz{
  /* on(k,d): Meldungen an das Spiel */
  constructor(url,who,on){Object.assign(this,{url:url.replace(/^http/,'ws')+'/rennen',who,on});this.off=0;this.best=1e9;this.race=null;this.id='';this.st=null;this.closed=false;this.tries=0;this.last=0;this.over=false;this.open({})}
  open(x){const w=this.w=new WebSocket(this.url);this.t0??=performance.now();
    const late=setTimeout(()=>w.close(),8000);
    w.onopen=()=>{clearTimeout(late);this.tries=0;w.send(JSON.stringify({a:'join',...this.who,...x}));this.ping()};
    w.onmessage=e=>{if(w!=this.w)return;let d;try{d=JSON.parse(e.data)}catch{return}this.get(d)};
    w.onclose=()=>{clearTimeout(late);clearInterval(this.pi);if(w!=this.w||this.closed)return;
      /* Kurz weg: mitten im Rennen bis zu fünfmal neu verbinden */
      if(this.id&&!this.over&&this.tries++<5){this.on('weg');setTimeout(()=>{if(!this.closed)this.open({id2:this.id})},700*this.tries)}else{this.closed=true;this.on('zu')}}}
  send(o){if(this.w.readyState==1)this.w.send(JSON.stringify(o))}
  ping(){clearInterval(this.pi);let n=0;const f=()=>this.send({a:'ping',c:performance.now()});f();this.pi=setInterval(()=>{if(++n<6||n%5==0)f()},400)}
  close(){if(this.closed)return;this.send({a:'leave'});this.closed=true;clearInterval(this.pi);const w=this.w;setTimeout(()=>w.close(),200)}
  /* Rennzeit in Sekunden nach der Uhr des Servers; negativ vor dem Start */
  clock(){return(performance.now()-this.zero)/1000}
  get(d){
    if(d.k=='start'){if(!d.re){this.id=d.id;this.told='';this.last=-1;this.over=false;this.st=null;this.best=1e9;this.zero=performance.now()+d.in}if(d.s)this.state(d.s);this.on(d.re?'zurueck':'start',d);if(d.re)for(const[i,me]of d.first)this.claim(i,me);return}
    if(d.k=='pong'){const r=performance.now()-d.c;if(d.t&&r<this.best){this.best=r;this.zero=performance.now()-d.t-r/2}return}
    if(d.k=='s')return this.state(d.s);
    if(d.k=='first')return this.claim(d.i,d.me);
    if(d.k=='shoved'){const R=this.race;if(R&&!R.r[0].done){R.shoved(R.r[0],d.d);R.say('shove',R.r[1],{d:d.d})}return}
    if(d.k=='goal'){const R=this.race;if(R){R.r[1].done=d.t;R.r[1].pts=d.pts;R.say('goal',R.r[1])}return}
    if(d.k=='end')this.over=true;if(d.k=='lost'||d.k=='err')this.closed=true;this.on(d.k,d)}
  claim(i,me){const R=this.race,p=R?.tr.P[i];if(!p||p.o)return;if(me)R.first(R.r[0],p);else p.o='pc'}
  /* ----- vom Rennen aufgerufen ----- */
  rail(i){this.send({a:'rail',i})}
  shove(d){this.send({a:'shove',d})}
  tell(r,t){if(t-this.last<.066&&!(r.done&&!this.told))return;this.last=t;const f=x=>Math.round(x*100)/100;
    this.send({a:'s',s:[f(t),f(r.y),r.lane,f(r.z),f(r.v),f(r.vz),['roll','air','rail'].indexOf(r.st),f(r.b),...r.want.map(Math.round),r.rev,f(r.stun),f(r.imm),f(Math.max(0,r.turbo)),f(r.can),r.pts,r.combo.n]});
    if(r.done&&!this.told){this.told=this.id;this.send({a:'goal',t:r.done,pts:r.pts})}}
  state(s){if(this.st&&s[0]<this.st[0])return;this.st=s;const r=this.race?.r[1];if(!r)return;
    r.lane=clamp(s[2]|0,0,2);r.v=s[4];const st=['roll','air','rail'][s[6]]||'roll';if(st=='air'&&r.st!='air')r.rot=[0,0,0];r.st=st;r.b=s[7];r.want=[s[8],s[9],s[10]];r.rev=s[11]&1;r.stun=s[12];r.imm=Math.max(r.imm,s[13]);r.turbo=s[14];r.can=s[15];if(!r.done)r.pts=s[16];r.combo.n=s[17]}
  /* Stand des Gegners jetzt: höchstens 0,6 s vorausgerechnet */
  ghost(r,dt){const s=this.st;r.stun=Math.max(0,r.stun-dt);r.imm=Math.max(0,r.imm-dt);if(!s)return;
    const T=this.race.t-s[0],a=clamp(T,0,.6),y=s[1]+s[4]*a;r.y+=(T<.6?r.v*dt:0);const e=y-r.y;r.y=Math.abs(e)>14?y:r.y+e*Math.min(1,dt*7);r.x+=(LX[r.lane]-r.x)*(1-Math.exp(-dt*11));
    const z=r.st=='air'?Math.max(0,s[3]+s[5]*a-GRAV*a*a/2):r.st=='rail'?RAILZ:s[3];r.z+=(z-r.z)*Math.min(1,dt*22);r.vz=r.st=='air'?s[5]-GRAV*a:0;this.race.spin(r,dt)}
}
