/* ---------- Stadt, Strecke und Figuren in 3D ---------- */
const HX=GL3.hex;
const SKY={sun:[-.45,-.5,.95],sunC:'#ffedc4',sunI:2.2,amb:'#b9d8f4',ambI:.78,gnd:'#8a7a86',top:'#2f86dc',hor:'#c9e6fa',disc:'#fff4d2',disk:[.35,.9,.42],opt:[.9992,60,0,.85],fog:[75,190]};
const CH=60;
/* Ein Straßenstück von 60 Einheiten, drei Sorten im Wechsel */
function cityMesh(k){
  const M=new GL3.Mesh(),r=rng(k*37+5),pick=a=>a[r()*a.length|0];
  M.box(-4.7,4.7,0,CH,-.3,0,HX('#56617a'),4);
  for(const s of[-1,1]){M.quad(...(s<0?[[-4.7,0,.012],[-4.5,0,.012],[-4.5,CH,.012],[-4.7,CH,.012]]:[[4.5,0,.012],[4.7,0,.012],[4.7,CH,.012],[4.5,CH,.012]]),HX('#ffffff'));
    for(let y=0;y<CH;y+=6)M.quad([s*1.35-.07,y,.012],[s*1.35+.07,y,.012],[s*1.35+.07,y+3,.012],[s*1.35-.07,y+3,.012],HX('#c8d2e2'));
    const a=s<0?-13:4.7,b=s<0?-4.7:13;M.box(a,b,0,CH,-.3,.25,HX('#c9bfae'),10);
    for(let y=0;y<CH;y+=2)M.box(s<0?-5.05:4.7,s<0?-4.7:5.05,y,y+2,0,.27,HX(y/2%2?'#e8352a':'#f7f3e8'));
    /* Häuser */
    for(let y=0;y<CH;){const w=Math.min(CH-y,12+r()*10),h=11+r()*22,c=HX(pick(['#f2a65a','#e9786b','#7cc6b8','#f4d58a','#8fa8dc','#d59ac9','#b8d78c'])),x0=12.5+r()*1.5;
      M.box(s<0?-26:x0,s<0?-x0:26,y+.15,y+w-.15,0,h,c,5);M.box(s<0?-26:x0-.3,s<0?-x0+.3:26,y+.1,y+w-.1,h,h+.6,HX('#f7f3e8'));
      const ac=HX(pick(['#e8352a','#1489c4','#0f8a6b','#8a4bd0','#ff7a1a']));M.box(s<0?-x0:x0-1.7,s<0?-x0+1.7:x0,y+1,y+w-1,3.3,3.6,ac);M.box(s<0?-x0-.1:x0-.06,s<0?-x0+.06:x0+.1,y+1,y+w-1,.25,3.2,HX('#2b3a55'));
      /* Graffiti: bunte Kleckse auf dem Rollladen */
      if(r()<.75)for(let i=0;i<9;i++){const yy=y+w/2+(r()-.5)*w*.5,z=1.7+(r()-.5)*1.3,q=.35+r()*.5,X=s*(x0-.09-i*.004),n=12,cc=HX(['#ff5fa2','#37e0ff','#ffd23f','#ffffff'][i%4]);for(let j=0;j<n;j++){const a=j/n*6.283,e=(j+1)/n*6.283,A=[X,yy+Math.cos(a)*q,z+Math.sin(a)*q],E=[X,yy+Math.cos(e)*q,z+Math.sin(e)*q];s<0?M.tri([X,yy,z],A,E,cc):M.tri([X,yy,z],E,A,cc)}}
      y+=w}
    /* Palmen, Laternen, Bänke */
    for(let y=8+r()*4;y<CH-4;y+=17+r()*5){const x=s*(7.4+r()),q=r();
      if(q<.55){const h=6+r()*2.5;for(let i=0;i<5;i++)M.lathe([[.26-.03*i,.25+h*i/5],[.29-.03*i,.25+h*(i+1)/5]],[x,y,0],2,7,HX(i%2?'#8a6a4a':'#9b7a56'));for(let i=0;i<8;i++){const a=i/8*6.283+r(),L=2.6,dx=Math.cos(a),dy=Math.sin(a),p=t=>[x+dx*L*t,y+dy*L*t,.25+h+.7*Math.sin(t*2.6)-1.1*t*t],w=t=>.42*Math.sin(Math.PI*(t*.9+.08));for(let j=0;j<4;j++){const t=j/4,u=(j+1)/4,P=p(t),Q=p(u),a0=w(t),a1=w(u),g=HX(i%2?'#2f9e58':'#3fb868');M.quad([P[0]-dy*a0,P[1]+dx*a0,P[2]-.1],[P[0]+dy*a0,P[1]-dx*a0,P[2]-.1],[Q[0]+dy*a1,Q[1]-dx*a1,Q[2]-.1],[Q[0]-dy*a1,Q[1]+dx*a1,Q[2]-.1],g)}}}
      else if(q<.82){M.lathe([[.1,.25],[.08,7]],[x,y,0],2,7,HX('#2b3a55'));M.box(Math.min(x,x-s*1.8),Math.max(x,x-s*1.8),y-.06,y+.06,6.9,7.05,HX('#2b3a55'));M.sphere([x-s*1.8,y,6.75],.3,HX('#fff1b8'),7,6)}
      else{M.box(x-.5,x+.5,y-1.5,y+1.5,.75,.9,HX('#d9924f'),6);for(const e of[-1.2,1.2])M.box(x-.4,x+.4,y+e-.1,y+e+.1,.25,.75,HX('#2b3a55'))}}}
  return M}
/* Alles, was auf dieser Strecke steht */
function trackMesh(t){
  const M=new GL3.Mesh(),ink=HX('#0a2233'),sun=HX('#ffd23f'),f=(x0,x1,y0,y1,z,c)=>M.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],c);
  const checker=y=>{for(let i=0;i<12;i++)for(let j=0;j<3;j++)f(-4.7+i*.7833,-4.7+(i+1)*.7833,y+j*.8,y+(j+1)*.8,.03,(i+j)%2?ink:[1,1,1])};
  checker(1.9);checker(t.len);
  for(const s of[-1,1]){M.lathe([[.16,0],[.16,8.4]],[s*5.4,t.len+1,0],2,10,HX('#ff5fa2'));}
  for(let i=0;i<18;i++)for(let j=0;j<3;j++)M.box(-5.4+i*.6,-4.8+i*.6,t.len+.9,t.len+1.1,6.6+j*.6,7.2+j*.6,(i+j)%2?ink:[1,1,1]);
  for(const p of t.P){const x=LX[p.lane];
    if(p.k=='rail'){const c=HX(['#ff5fa2','#37e0ff','#ff7a1a'][p.i%3]);
      M.box(x-.11,x+.11,p.y,p.e,RAILZ-.22,RAILZ,c,8);M.box(x-.13,x+.13,p.y-.05,p.y+.5,RAILZ-.25,RAILZ+.015,sun);
      for(let y=p.y+.6;y<p.e;y+=6){M.box(x-.07,x+.07,y-.07,y+.07,0,RAILZ-.2,ink);M.box(x-.45,x+.45,y-.12,y+.12,0,.06,ink)}
      /* gelbes Sprungfeld mit Pfeilen */
      f(x-1.1,x+1.1,p.y-13,p.y-3,.02,sun);for(let i=0;i<3;i++){const y=p.y-12.2+i*3.1;M.quad([x-.8,y,.035],[x,y+1.2,.035],[x,y+2.1,.035],[x-.8,y+.9,.035],ink);M.quad([x,y+1.2,.035],[x+.8,y,.035],[x+.8,y+.9,.035],[x,y+2.1,.035],ink)}}
    if(p.k=='box'){const w=.95;M.box(x-w,x+w,p.y,p.y+1.3,0,.8,HX('#c98a4b'),6);for(const e of[-w,w-.16])M.box(x+e,x+e+.16,p.y-.04,p.y+1.34,0,.84,HX('#8a5a34'));f(x-w,x+w,p.y,p.y+1.3,.812,HX('#e0a566'));M.quad([x-.7,p.y-.03,.3],[x+.7,p.y-.03,.3],[x+.7,p.y-.03,.55],[x-.7,p.y-.03,.55],HX('#e8352a'))}
    if(p.k=='ramp'){const a=x-1.15,b=x+1.15,c=HX('#19b3ad');M.quad([a,p.y,.02],[b,p.y,.02],[b,p.e,1.2],[a,p.e,1.2],c);M.quad([b,p.e,0],[a,p.e,0],[a,p.e,1.2],[b,p.e,1.2],HX('#0f7a76'));M.tri([a,p.y,0],[a,p.e,1.2],[a,p.e,0],HX('#0f7a76'));M.tri([b,p.y,0],[b,p.e,0],[b,p.e,1.2],HX('#0f7a76'));
      for(let i=0;i<2;i++){const y0=p.y+.8+i*2,z=y=>.03+1.18*(y-p.y)/5;M.quad([x-.7,y0,z(y0)],[x,y0+.9,z(y0+.9)],[x,y0+1.6,z(y0+1.6)],[x-.7,y0+.7,z(y0+.7)],[1,1,1]);M.quad([x,y0+.9,z(y0+.9)],[x+.7,y0,z(y0)],[x+.7,y0+.7,z(y0+.7)],[x,y0+1.6,z(y0+1.6)],[1,1,1])}}}
  return M}
function canMesh(){const M=new GL3.Mesh();M.lathe([[0,-.55],[.27,-.55],[.27,-.1]],[0,0,0],2,14,HX('#8a4bd0'));M.lathe([[.27,-.1],[.27,.32]],[0,0,0],2,14,HX('#ff5fa2'));M.lathe([[.27,.32],[.13,.44],[.13,.62],[0,.62]],[0,0,0],2,14,HX('#ffd23f'));return M}
/* Turnschuh: Spitze zeigt nach rechts, Sohle bei z=0 */
function shoeMesh(c){const M=new GL3.Mesh(),el=(o,a,col,cut=-1)=>M.grid(14,8,(u,v)=>{const t=u*6.283,p=cut+(1-cut)*v,q=Math.sqrt(Math.max(0,1-p*p)),n=[Math.cos(t)*q/a[0],Math.sin(t)*q/a[1],p/a[2]],l=Math.hypot(...n)||1;return{p:[o[0]+Math.cos(t)*q*a[0],o[1]+Math.sin(t)*q*a[1],o[2]+p*a[2]],n:n.map(x=>x/l)}},col);
  el([0,0,.07],[.62,.25,.09],[1,1,1]);el([.02,0,.11],[.58,.225,.24],HX(c),0);el([-.25,0,.12],[.32,.215,.42],HX(c),0);el([-.27,0,.44],[.19,.16,.1],[1,1,1]);el([.46,0,.12],[.17,.2,.13],[1,1,1],0);for(let i=0;i<3;i++)M.box(.05+i*.11,.1+i*.11,-.13,.13,.36-i*.035,.39-i*.035,[1,1,1]);return M}

/* Ein Board mit eigenem Muster oder Gesicht */
function dressBoard(R,b,art){const A=document.createElement('canvas'),G=document.createElement('canvas');A.width=G.width=512;A.height=G.height=2048;
  const mk=m=>{const a=R.tex(),g=R.tex();drawDeck(A,b,art,m);R.setTex(a,A);drawGrip(G,b,m);if(b.sk){/* Gesicht größer und satt, damit man es im Rennen erkennt */const c=G.getContext('2d');c.setTransform(1,0,0,1,0,0);SKINS[b.sk].bg(c);c.save();c.translate(256,1010);c.scale(1.05,1.05);SKINS[b.sk].f(c,m);c.restore()}R.setTex(g,G);return[a,g]};
  const o={m:R.up(boardMesh(b)),fin:b.sk?FIN[SKINS[b.sk].fin]||0:0,moods:{}};for(const m of b.sk?['n','h','w','s']:['n'])o.moods[m]=mk(m);
  /* aufräumen, wenn ein anderes Board kommt */
  o.free=()=>{for(const m in o.moods)o.moods[m].forEach(t=>R.g.deleteTexture(t));R.g.deleteBuffer(o.m.b);R.g.deleteVertexArray(o.m.a)};return o}
