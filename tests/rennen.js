// Rechnet viele Rennen durch: Strecke fair, Regeln stimmig, Punkte und Zeit im Gleichgewicht.
const assert=require('assert');
const src=f=>require('fs').readFileSync(__dirname+'/../app/src/main/assets/'+f,'utf8');
const {Race,Bot,FOES,makeTrack}=new Function(src('core.js')+src('rennen/regeln.js')+';return{Race,Bot,FOES,makeTrack}')();
const DT=1/60,mid=FOES[1];
function run(seed,a,b){const g=new Race(seed);g.on=true;const A=new Bot(g,g.r[0],a,seed*3),B=new Bot(g,g.r[1],b,seed*7);let n=0;
  while(!(g.r[0].done&&g.r[1].done)){A.tick(DT);B.tick(DT);g.step(DT);assert(++n<60*400,'Rennen endet nicht');for(const r of g.r){assert(r.lane>=0&&r.lane<=2);assert(Number.isFinite(r.y+r.z+r.v+r.b+r.pts));assert(r.z>=0&&r.z<9)}g.ev.length=0}
  return g}
const N=+process.argv[3]||200;
// Jede Strecke lässt sich fahren: nie sind alle drei Spuren gleichzeitig versperrt
for(let s=1;s<400;s++){const t=makeTrack(s);assert(t.P.length>40);for(const p of t.P){const z=t.P.filter(q=>(q.k=='box'||q.k=='rail')&&Math.abs(q.y-p.y)<8);assert(new Set(z.map(q=>q.lane)).size<3,`Strecke ${s} bei ${p.y} zu`)}}
const table=(n,a,b)=>{let w=0,ta=0,tb=0,pa=0,pb=0,bo=0,f=0,fw=0,S={};for(let i=1;i<=N;i++){const g=run(i,a,b),r=g.result();w+=r.win;ta+=r.ta;tb+=r.tb;pa+=g.r[0].pts;pb+=g.r[1].pts;bo+=r.bonus;f+=r.first==0;fw+=(r.first==0)==r.win;for(const k in g.r[0].s)S[k]=(S[k]||0)+g.r[0].s[k]/N}
  console.log(`${n}: gewinnt ${(w/N*100).toFixed(0)} %, zuerst im Ziel ${(f/N*100).toFixed(0)} %, Zeit ${(ta/N).toFixed(1)} zu ${(tb/N).toFixed(1)} s, Punkte ${(pa/N).toFixed(0)} zu ${(pb/N).toFixed(0)}, Bonus ${(bo/N).toFixed(0)}, Erster gewinnt ${(fw/N*100).toFixed(0)} %`,Object.entries(S).map(([k,v])=>k+' '+v.toFixed(1)).join(' '));return w/N};
for(const f of FOES)table('Mittel gegen '+f.lv,mid,f);
// Reines Rasen (keine Stangen, keine Tricks) und reines Tricksen (langsam) gegen einen gemischten Fahrer
const raser={...mid,rate:3.2,q:.8,rail:0,flip:0,box:.99},trickser={...mid,rate:1.7,q:.34,rail:.97,flip:.95,L:FOES[2].L,k:.9,late:.03,react:.22,wob:.08};
const a=table('Raser gegen Mittel',raser,mid),b=table('Trickser gegen Mittel',trickser,mid);table('Raser gegen Trickser',raser,trickser);
if(process.argv[2]!='zeig'){for(const x of[a,b])assert(x>.25&&x<.75,'Punkte und Zeit sind nicht im Gleichgewicht');console.log('Rennen: alles in Ordnung.')}
