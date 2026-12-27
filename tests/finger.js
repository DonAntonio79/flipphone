// Spielt jeden Trick so, wie die Fingeranleitung ihn zeigt, und prüft, dass genau dieser Trick erkannt wird.
const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../server/core.js','utf8');
const {TRICKS,Fingers,classify,fingerPlan,fingerSteps,fingerHint,comboStep,comboMul,comboCoins,ptsFor,superSeq,superAt,superHit}=new Function(src+';return{TRICKS,Fingers,classify,fingerPlan,fingerSteps,fingerHint,comboStep,comboMul,comboCoins,ptsFor,superSeq,superAt,superHit}')();
const W=390,START={h:[195,560],v:[195,300]};
function play(plan,{goofy=false,jitter=0,tail=1400}={}){
  const out=[],f=new Fingers(r=>out.push(r));f.goofy=goofy;f.W=W;f.mid=430;const ev=[],j=()=>1+(Math.random()*2-1)*jitter;
  plan.forEach((s,i)=>{const[x,y]=START[s.w],l=s.len*W*j(),a=(Math.random()*2-1)*jitter,ux=s.ax=='x'?s.dir:0,uy=s.ax=='y'?s.dir:0,dx=l*(ux*Math.cos(a)-uy*Math.sin(a)),dy=l*(ux*Math.sin(a)+uy*Math.cos(a));
    ev.push([1000+s.t*1000,()=>f.down(i,x,y,1000+s.t*1000)]);for(let k=1;k<=8;k++)ev.push([1000+(s.t+s.d*k/8)*1000,()=>f.move(i,x+dx*k/8,y+dy*k/8)]);ev.push([1001+(s.t+s.d)*1000,()=>f.up(i)])});
  ev.sort((a,b)=>a[0]-b[0]);let n=0;for(let t=990;t<=1000+tail;t+=8){while(n<ev.length&&ev[n][0]<=t)ev[n++][1]();f.tick(t)}return{out,f}}
const L=TRICKS.filter(t=>t.id[0]!='c');let ok=0,all=0;
for(const goofy of[false,true])for(const t of L){
  const{out,f}=play(fingerPlan(t,goofy),{goofy});assert.equal(out.length,1,t.n);assert.equal(classify(out[0]).t.n,t.n);assert(out[0].k>.93,`${t.n}: Vorführung nur ${out[0].k}`);assert(fingerSteps(t,goofy).length<=2);
  const other=L[(L.indexOf(t)+7)%L.length];assert(fingerHint(other,f.last,goofy));
  for(let i=0;i<20;i++){all++;const r=play(fingerPlan(t,goofy),{goofy,jitter:.25}).out;if(r.length==1&&classify(r[0]).t==t)ok++}}
console.log('Fingertricks, ungenau nachgemacht:',(ok/all*100).toFixed(1)+'% erkannt');assert(ok/all>.95);
// Nur vorn wischen springt nicht ab, gibt aber einen Hinweis
{let miss=0;const f=new Fingers(()=>assert.fail());f.mid=430;f.onmiss=()=>miss++;f.down(1,195,300,1000);f.move(1,90,300);f.up(1);f.tick(3000);assert.equal(miss,1)}
// Kurz vor der Landung hinten getippt: der nächste Sprung schließt direkt an
{const f=new Fingers(()=>{});f.mid=430;f.down(1,195,560,1000);f.up(1);f.down(2,195,560,2100);f.tick(2260);assert.equal(f.st,'air');assert.equal(f.t0,2260)}
// Kombos
{const c={n:0,ids:[]},s=(id,gap,q=.9)=>comboStep(c,id,q,gap,'finger');assert.deepEqual([s('1,0'),s('0,1',300),s('-1,0',1400),s('0,1',100),s('1,0',1500),s('0,1',NaN),s('1,0',100,.4),s('0,1',100)],[1,2,3,1,1,1,0,1])}
assert.deepEqual([1,2,3,4,5,9].map(comboCoins),[0,5,10,15,20,20]);assert.equal(ptsFor(L[0],1,0,false,5),2*ptsFor(L[0],1,0,false,1));assert.equal(comboMul(0),1);
// Supersprung: mehrere Tricks in einem Flug, getrennt durch kurze Pausen
{const{SJUMP}=new Function(src+';return{SJUMP}')(),ids=['1,0','1,2','0,-1','p2','-2,0','0,3'],out=[],f=new Fingers(r=>out.push(r));let land=0;f.onland=()=>land++;f.W=W;f.mid=430;f.tick(1000);f.pop(1000,true);
 const ev=[];let t0=1150,n=0;for(const id of ids){const P=fingerPlan(TRICKS.find(t=>t.id==id));let end=0;for(const s of P){if(!s.ax)continue;const k=ev.length,a=t0+s.t*1000,[x,y]=START[s.w];ev.push([a,()=>f.down(k,x,y,a)]);for(let j=1;j<=5;j++)ev.push([a+s.d*200*j,()=>f.move(k,x+s.dir*(s.ax=='x')*s.len*W*j/5,y+s.dir*(s.ax=='y')*s.len*W*j/5)]);ev.push([a+s.d*1000+1,()=>f.up(k)]);end=Math.max(end,a+s.d*1000)}t0=end+420}
 ev.sort((a,b)=>a[0]-b[0]);for(let t=1000;t<=1000+SJUMP.air*1000+50;t+=8){while(n<ev.length&&ev[n][0]<=t)ev[n++][1]();f.tick(t)}
 const got=out.map(r=>classify(r).t.id);console.log('Supersprung:',got.join(' | '));assert.deepEqual(got.slice(0,5),ids.slice(0,5));assert.equal(got.length,6);assert.equal(land,1);assert.equal(f.st,'idle');assert(out.slice(0,5).every(r=>r.sj&&r.k>.9))}
// Super-Kombo: zehn verschiedene Tricks, gleiche Folge für gleichen seed, jede Folge zählt nur einmal
for(let i=0;i<300;i++){const a=superSeq('duell'+i,i%8);assert.equal(new Set(a.map(t=>t.id)).size,10);assert.deepEqual(a,superSeq('duell'+i,i%8))}
{const s={ok:{},done:0},hit=i=>superHit(s,'x',i,superAt('x',i).id,.9);assert(!superHit(s,'x',0,'p5',.9));assert(!superHit(s,'x',0,superAt('x',0).id,.4));for(const i of[1,0,2,3,4,5,6,7,8,8])assert(!hit(i));assert(hit(9));assert(!hit(9));assert.equal(s.done,1);for(const i of[-1,1.5,'2',NaN,200])assert(!superHit(s,'x',i,'0,0',1))}
// Jeder Trick hat eine Ansage
{const S=new Function(fs.readFileSync(__dirname+'/../app/src/main/assets/stimme.js','utf8')+';return STIMME')();for(const t of TRICKS)assert(S[t.id]?.a.length>500,t.n)}
console.log(L.length,'Tricks passen zur Fingeranleitung, Kombos zählen richtig.');
