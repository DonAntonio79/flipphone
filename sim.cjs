const E=require('./site/engine.js')();const {Chess}=require('chess.js');
let bad=0,cmp=0;
for(let g=0;g<30;g++){let s=E.start('standard',['schild','schild'],1);const c=new Chess();
 for(let i=0;i<80;i++){for(const p of s.b)if(p)p.x=0;s.hp=[99,99];s.half=0;s.rep={};s.cd=[9,9];const L=E.moves(s),M=c.moves({verbose:true});cmp++;
  if(L.length!==M.length){bad++;console.log(c.fen(),L.length,M.length);break}
  if(!L.length)break;const m=L[Math.random()*L.length|0];const n=q=>'abcdefgh'[q&7]+((q>>3)+1);
  const r=E.play(s,m);c.move({from:n(m.f),to:n(m.t),promotion:m.p});s=r.s;if(s.over)break;}}
console.log('perft',cmp,'bad',bad);
const abs=Object.keys(E.CD),modes=['standard','mauer','bomben','lava','nebel','rush','tausch','chaos'];const by={},ab={},win={},used={},ev={};let plies=0,dbl=0,N=+process.argv[2]||40,LV=+process.argv[3]||0,err=0,mx=0,sd=[0,0];
const T0=Date.now();let g=0;
for(;g<N&&Date.now()-T0<92000;g++){const A=[abs[g%10],abs[(g*3+1+(g/10|0))%10]];let s=E.start(modes[g%8],A,g*7919+3),n=0;
 while(!s.over&&n<400){const a=E.think(s,LV);const r=a&&E.play(s,a);if(!r){console.log('ILLEGAL',s.mode,s.ab,JSON.stringify(a),s.xt);err++;break}
  if(a.k==='a')used[s.ab[s.turn]]=(used[s.ab[s.turn]]||0)+1;if(s.xt&&s.xt.k==='x'&&a.k==='m')dbl++;
  for(const e of r.evs){const k=e.e+(e.how?':'+e.how:'')+(e.e==='event'?':'+e.t:'')+(e.e==='dmg'?':'+e.why:'');ev[k]=(ev[k]||0)+1}
  for(let q=0;q<64;q++){const p=r.s.b[q];if(p&&p.t==='p'&&((q>>3)===0||(q>>3)===7)){err++;console.log('pawn row',a,s.ab)}if(p&&r.s.w[q]){err++;console.log('wall on piece',s.mode,JSON.stringify(r.evs))}}
  for(const c of[0,1]){const k=r.s.b[r.s.k[c]];if(!k||k.t!=='k'||k.c!==c){err++;console.log('KING lost',a,s.mode);}}
  if(n==40)mx=Math.max(mx,JSON.stringify(r.s).length);s=r.s;n++;if(err>6)process.exit()}
 plies+=s.ply;const k=s.mode+':'+(s.over?s.over.by:'max');by[k]=(by[k]||0)+1;if(s.over&&s.over.w>=0)sd[s.over.w]++;for(const c of[0,1]){ab[A[c]]=(ab[A[c]]||0)+1;if(s.over&&s.over.w===c)win[A[c]]=(win[A[c]]||0)+1}}
console.log({games:g,err,runden:plies/g/2,dbl:dbl/g,mx,sd});console.log(by);console.log(ev);console.log(abs.map(a=>a+' '+(win[a]||0)+'/'+ab[a]+' used '+(used[a]||0)).join(', '));
