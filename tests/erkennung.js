const fs=require('fs');const src=fs.readFileSync(__dirname+'/../app/src/main/assets/index.html','utf8').match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const M=new Function(src+';return{TRICKS,Detector,fakeThrow,classify,match,qm,qv,qr,qc,qn,D}')();
const {TRICKS,Detector,fakeThrow,classify,qm,qv,qr,qc,qn,D}=M;
console.log(TRICKS.length,'tricks, unique names',new Set(TRICKS.map(t=>t.n)).size);
const names=TRICKS.slice().sort((a,b)=>a.v-b.v).map(t=>t.n+' '+t.v);console.log(names.join(' | '));
for(const goofy of[false,true])for(const err of[0,.1])for(const tilt of[0,35]){let ok=0,n=0,miss=0,bad={};
 for(const t of TRICKS)for(let i=0;i<20;i++){let r=[];const d=new Detector(x=>r.push(x));d.goofy=goofy;for(const s of fakeThrow(t,{air:.35+Math.random()*.3,err,tilt,goofy}))d.feed(...s);n++;
  if(r.length!=1){miss++;bad[t.n+' x'+r.length]=(bad[t.n+' x'+r.length]||0)+1;continue}const c=classify(r[0]).t;if(c==t)ok++;else bad[t.n+'>'+c.n]=(bad[t.n+'>'+c.n]||0)+1}
 if(ok/n<.9)process.exitCode=1; // unter 90 % gilt der Test als fehlgeschlagen
 console.log({goofy,err,tilt},(ok/n*100).toFixed(1)+'%','miss',miss,Object.entries(bad).sort((a,b)=>b[1]-a[1]).slice(0,6).join(' ; '))}
// echte Starrkörperphysik: kräftefreies Handy (Euler-Gleichungen)
const I=[25600,5600,31200];
function rigid(w0,air,seed){let w=w0.slice(),q=[1,0,0,0],out=[],h=1/2400,k=0,T=0;const n=()=>(Math.random()-.5)*.4;
 const emit=(t,a)=>out.push([t*1000,a,w.map(x=>x+n()*.1)]);
 let t=0;for(;t<.5;t+=1/60){const s=w;w=[0,0,0];emit(t,[n(),n(),9.81+n()]);w=s}
 for(let i=0;i<6;i++,t+=1/60){const s=w;w=w.map(x=>x*(i+1)/7);emit(t,[n(),n(),25]);w=s}
 const N=Math.round(air/h);for(let i=0;i<N;i++){const f=w=>[(I[1]-I[2])*w[1]*w[2]/I[0],(I[2]-I[0])*w[2]*w[0]/I[1],(I[0]-I[1])*w[0]*w[1]/I[2]];const a=f(w),m=w.map((x,j)=>x+a[j]*h/2),b=f(m);q=qn(qm(q,qv(m,h)));w=w.map((x,j)=>x+b[j]*h);
  if(i%40==0){emit(t,[n(),-(w[0]**2+w[2]**2)*.03+n(),n()]);t+=1/60}}
 for(let i=0;i<5;i++,t+=1/60){w=w.map(x=>x*.3);emit(t,[n(),n(),40])}
 for(let i=0;i<25;i++,t+=1/60){w=[0,0,0];emit(t,[n(),n(),9.81+n()])}return out}
const det=w=>{let r=[];const d=new Detector(x=>r.push(x));for(const s of rigid(w,.5))d.feed(...s);return r};
const P=(l,w)=>{const c={};for(let i=0;i<200;i++){const r=det(w.map(x=>x*(1+(Math.random()-.5)*.12)+(Math.random()-.5)*.8));const k=r.length==1?classify(r[0]).t.n:'x'+r.length;c[k]=(c[k]||0)+1}console.log(l,JSON.stringify(c))};
const R=2*Math.PI/.55;
P('roll -360 → Kickflip',[0,-R,0]);P('roll +360 → Heelflip',[0,R,0]);P('spin -180 → Shove',[0,0,-R/2]);P('spin +360 → FS 360',[0,0,R]);P('roll -720 → Double',[0,-2*R,0]);
P('pitch +360 → Impossible',[R,0,0]);P('pitch -360 → FFI',[-R,0,0]);P('still → Ollie',[0,0,0]);
P('tre: spin -360 roll',[0,-R*1.25,-R*.97]);P('varial',[0,-R*1.2,-R*.45]);P('hardflip',[0,-R*1.2,R*.45]);P('laser',[0,R*1.25,R*.97]);
// Fehlalarme: gehen, wedeln, kippen
let f=0;const d=new Detector(()=>f++);for(let t=0;t<120;t+=1/60){const s=Math.sin(t*9);d.feed(t*1000,[2*s,3*Math.cos(t*7),9.8+4*Math.sin(t*12)],[5*s,6*Math.sin(t*8),4*Math.cos(t*5)])}console.log('Fehlalarme in 120 s Wedeln:',f);
