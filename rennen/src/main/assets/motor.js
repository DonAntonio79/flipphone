/* Aus dem Hauptspiel (app/src/main/assets/index.html, v3.6) übernommen: 3D-Engine und Skateboard.
   Geändert ist nur GL3.draw: Schatten folgen dem Fahrer (focus), jedes Board hat eigene Bilder (tA, tG, fin). */
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const qm=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qc=q=>[q[0],-q[1],-q[2],-q[3]];
const qr=(q,v)=>{const r=qm(qm(q,[0,...v]),qc(q));return[r[1],r[2],r[3]]};
const qn=q=>{const l=Math.hypot(...q);return q.map(x=>x/l)};
const qv=(v,dt)=>{const w=Math.hypot(...v),h=w*dt/2,s=w>1e-9?Math.sin(h)/w:dt/2;return[Math.cos(h),v[0]*s,v[1]*s,v[2]*s]};
const WHEELS={solid:{n:'Klassisch',p:0},core:{n:'Dunkler Kern',p:150,core:'#1b2a35'},stripe:{n:'Streifen',p:300,stripe:1},gold:{n:'Goldkern',p:500,core:'#f0b429'},glow:{n:'Leuchtrollen',p:900,m:7,core:'#ffffff',lv:4}};
const TRUCKS={silver:{n:'Silber',p:0,c:'#b9c6ce',b:'#8b979e'},black:{n:'Schwarz',p:200,c:'#2a3238',b:'#c9d2d8'},red:{n:'Rot',p:300,c:'#d8362b',b:'#ffffff'},gold:{n:'Gold',p:800,c:'#e0a92e',b:'#fff1b8',lv:5},teal:{n:'Türkis',p:450,c:'#19b3ad',b:'#ffd23f'}};
const GRIPS={plain:{n:'Schwarz',p:0},line:{n:'Schnitt',p:120},check:{n:'Karo',p:250},rays:{n:'Strahlen',p:400},camo:{n:'Camo',p:500,lv:3},name:{n:'Dein Name',p:350}};
const star=(g,x,y,r,n=5,k=.45,a=-Math.PI/2)=>{g.beginPath();for(let i=0;i<n*2;i++){const q=i%2?r*k:r,t=a+i*Math.PI/n;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}g.closePath();g.fill()};
const boltP=(g,x,y,s)=>{g.beginPath();[[.15,-1],[-.55,.12],[-.05,.12],[-.2,1],[.55,-.2],[.05,-.2],[.4,-1]].forEach(p=>g.lineTo(x+p[0]*s,y+p[1]*s));g.closePath();g.fill()};
const heart=(g,x,y,s)=>{g.beginPath();g.moveTo(x,y+s*.9);g.bezierCurveTo(x-s*1.5,y-s*.1,x-s*.8,y-s*1.1,x,y-s*.35);g.bezierCurveTo(x+s*.8,y-s*1.1,x+s*1.5,y-s*.1,x,y+s*.9);g.fill()};
const crown=(g,x,y,s)=>{g.beginPath();[[-1,.7],[-1,-.5],[-.45,.1],[0,-.8],[.45,.1],[1,-.5],[1,.7]].forEach(p=>g.lineTo(x+p[0]*s,y+p[1]*s));g.closePath();g.fill()};
const RN=s=>()=>(s=(s*16807)%2147483647)/2147483647;
/* Muster zeichnen auf W×H (512×2048), a Grund, b und c Akzente */
const PATS={
 stripe:{n:'Streifen',p:0,f(g,W,H,a,b,c){for(let i=0;i<9;i++){g.fillStyle=[b,c,a][i%3];g.save();g.translate(W/2,H/2);g.rotate(-.5);g.fillRect(-W*2,-H*.32+i*H*.075,W*4,H*.045);g.restore()}}},
 graf:{n:'Graffiti',p:0,f(g,W,H,a,b,c){const r=RN(23),K=[b,c,'#ff5fa2','#37e0ff'];
  for(let i=0;i<11;i++){const x=W*r(),y=H*(i+.5)/11,R=70+r()*110;g.fillStyle=K[i%4];for(let k=0;k<12;k++){const t=k/12*6.283;g.beginPath();g.arc(x+Math.cos(t)*R*.6,y+Math.sin(t)*R*.6,R*(.35+r()*.3),0,7);g.fill()}for(let k=0;k<22;k++){const t=r()*6.283,q=R*(1.05+r()*.7);g.beginPath();g.arc(x+Math.cos(t)*q,y+Math.sin(t)*q,2+r()*9,0,7);g.fill()}}
  g.save();g.translate(W/2,H/2);g.rotate(-Math.PI/2-.05);g.font='400 300px "Titan One","Deck Head",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(const[o,l,s]of[[14,64,'#0a2233'],[0,40,'#ffffff'],[0,20,'#0a2233']]){g.lineWidth=l;g.strokeStyle=s;g.strokeText('FLIP IT',0,o)}g.fillStyle=c;g.fillText('FLIP IT',0,0);g.restore();g.fillStyle='#ffffff';crown(g,W*.5,H*.14,W*.17);star(g,W*.5,H*.87,W*.17,5,.45)}},
 check:{n:'Karo',p:150,f(g,W,H,a,b){const s=W/6;g.fillStyle=b;for(let i=0;i<6;i++)for(let j=0;j<H/s;j++)if((i+j)%2)g.fillRect(i*s,j*s,s,s)}},
 waves:{n:'Wellen',p:250,f(g,W,H,a,b,c){for(let k=0;k<8;k++){g.fillStyle=[b,c,a,'#ffffff'][k%4];g.beginPath();const y=H*(.12+k*.12);g.moveTo(0,y);for(let x=0;x<=W;x+=8)g.lineTo(x,y+Math.sin(x/W*6.28+k)*H*.028);g.lineTo(W,H);g.lineTo(0,H);g.fill()}}},
 sun:{n:'Retro-Sonne',p:300,f(g,W,H,a,b,c){const y=H*.44;g.save();g.beginPath();g.arc(W/2,y,W*.4,0,7);g.clip();const q=g.createLinearGradient(0,y-W*.4,0,y+W*.4);q.addColorStop(0,c);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,H);g.fillStyle=a;for(let i=0;i<6;i++)g.fillRect(0,y+i*W*.07,W,4+i*5);g.restore();g.fillStyle=b;for(let i=0;i<7;i++)g.fillRect(W*.08,H*.62+i*i*9+i*22,W*.84,6+i*3)}},
 bolt:{n:'Blitz',p:400,f(g,W,H,a,b,c){g.fillStyle=c;boltP(g,W*.54,H*.5+14,W*1.1);g.fillStyle=b;boltP(g,W*.5,H*.5,W*1.1);g.fillStyle=c;for(const[x,y]of[[.2,.16],[.8,.2],[.22,.84],[.78,.8]])star(g,W*x,H*y,W*.08,4,.3)}},
 flame:{n:'Flammen',p:600,lv:2,f(g,W,H,a,b,c){[[b,1,.62],[c,.72,.42],['#ffffff',.45,.22]].forEach(([k,s,h])=>{g.fillStyle=k;g.beginPath();g.moveTo(0,H);const n=5;for(let i=0;i<n;i++){const x0=W*i/n,x1=W*(i+1)/n,t=H-H*h*(1-.45*Math.abs(i-(n-1)/2)/(n/2))*(i%2?.78:1);g.bezierCurveTo(x0-W*.05,H*.9-H*h*.35,x0+W*.16,t+H*.18,(x0+x1)/2-W*.02,t);g.bezierCurveTo((x0+x1)/2-W*.02,t+H*.12,x1+W*.05,H-H*h*.2,x1,H-H*h*.18)}g.lineTo(W,H);g.fill()})}},
 stars:{n:'Sterne',p:500,f(g,W,H,a,b,c){const r=RN(5);for(let i=0;i<34;i++){g.fillStyle=[b,c,'#ffffff'][i%3];star(g,(i%4+.5+(r()-.5)*.5)*W/4,(Math.floor(i/4)+.5+(r()-.5)*.4)*H/9,W*(.05+r()*.09),5,.45,r()*6)}}},
 drip:{n:'Farbtropfen',p:700,lv:3,f(g,W,H,a,b,c){[[b,.52,3],[c,.34,8],['#ffffff',.17,14]].forEach(([k,h,s])=>{const r=RN(s*991);g.fillStyle=k;g.fillRect(0,0,W,H*h*.6);for(let i=0;i<7;i++){const x=W*(i+.5)/7,w=W/15,l=H*h*(.62+r()*.42);g.fillRect(x-w,0,w*2,l);g.beginPath();g.arc(x,l,w,0,7);g.fill()}})}},
 skull:{n:'Schädel',p:900,lv:4,f(g,W,H,a,b,c){const x=W/2,y=H*.46,s=W*.38;g.fillStyle=c;star(g,x,y,W*.72,16,.72);g.fillStyle=b;g.beginPath();g.ellipse(x,y-s*.15,s*.95,s*.9,0,0,7);g.fill();g.beginPath();g.roundRect(x-s*.52,y+s*.4,s*1.04,s*.75,s*.16);g.fill();g.fillStyle=a;for(const k of[-1,1]){g.beginPath();g.ellipse(x+k*s*.4,y-s*.05,s*.25,s*.31,k*.25,0,7);g.fill()}g.beginPath();g.moveTo(x,y+s*.24);g.lineTo(x-s*.12,y+s*.48);g.lineTo(x+s*.12,y+s*.48);g.fill();for(let i=-1;i<=1;i++)g.fillRect(x+i*s*.26-5,y+s*.72,10,s*.43)}},
 galaxy:{n:'Galaxie',p:1200,lv:6,f(g,W,H,a,b,c){const r=RN(77);for(let i=0;i<60;i++){const u=r(),x=W*(.5+.42*Math.sin(u*7)+(r()-.5)*.3),y=H*u,R=W*(.12+r()*.3),q=g.createRadialGradient(x,y,0,x,y,R);const k=i%2?b:c;q.addColorStop(0,k+'66');q.addColorStop(1,k+'00');g.fillStyle=q;g.fillRect(x-R,y-R,2*R,2*R)}g.fillStyle='#fff';for(let i=0;i<220;i++){const s=r()**5*11+1.5;g.globalAlpha=.4+r()*.6;if(s>7)star(g,W*r(),H*r(),s*1.8,4,.18);else{g.beginPath();g.arc(W*r(),H*r(),s/2,0,7);g.fill()}}g.globalAlpha=1}},
};
const PAL=['#0a2233','#ffffff','#e8352a','#ff7a1a','#ffd23f','#58c04a','#0f8a6b','#19b3ad','#1489c4','#2b3fa8','#8a4bd0','#ff5fa2','#8a5a3a','#b9c6ce'];
const BASE={pt:'stripe',c1:'#1489c4',c2:'#ffd23f',c3:'#e8352a',gr:'plain',cg:'#e8352a',wh:'solid',cw:'#fff6e0',tr:'silver',nm:'',art:'',sk:'',w:0,ow:[]};
const KIND={pt:PATS,gr:GRIPS,wh:WHEELS,tr:TRUCKS};
function drawDeck(cv,b,art,m){const g=cv.getContext('2d'),W=cv.width,H=cv.height;g.save();g.setTransform(W/512,0,0,H/2048,0,0);if(b.sk){skinDeck(g,SKINS[b.sk],m);g.restore();return}g.fillStyle=b.c1;g.fillRect(0,0,512,2048);(PATS[b.pt]||PATS.stripe).f(g,512,2048,b.c1,b.c2,b.c3);
  if(art)g.drawImage(art,0,0,512,2048);
  if(b.nm){g.translate(256,1024);g.rotate(-Math.PI/2);g.font='400 200px "Deck Head","Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(b.nm).width,s=Math.min(1.3,1350/w);g.scale(s,s);g.lineJoin='round';g.lineWidth=36;g.strokeStyle='#0a2233';g.strokeText(b.nm,0,8);g.fillStyle='#fff';g.fillText(b.nm,0,8)}
  g.restore()}
function drawGrip(cv,b,m){const g=cv.getContext('2d'),W=512,H=2048,c=b.cg;g.setTransform(cv.width/W,0,0,cv.height/H,0,0);g.fillStyle='#1c242b';g.fillRect(0,0,W,H);g.fillStyle=c;if(b.sk){skinGrip(g,SKINS[b.sk],m);g.fillStyle=c;g.fillRect(0,0,W,300);return}
  if(b.gr=='line'){g.save();g.translate(0,H*.3);g.rotate(-.35);g.fillRect(-200,0,1200,46);g.restore()}
  if(b.gr=='check'){const s=W/8;for(let i=0;i<8;i++)for(let j=0;j<32;j++)if((i+j)%2&&(j<9||j>22))g.fillRect(i*s,j*s,s,s)}
  if(b.gr=='rays'){for(let i=0;i<18;i+=2){g.beginPath();g.moveTo(W/2,H/2);const a=i/18*6.283;g.lineTo(W/2+Math.cos(a)*3000,H/2+Math.sin(a)*3000);g.lineTo(W/2+Math.cos(a+.349)*3000,H/2+Math.sin(a+.349)*3000);g.fill()}}
  if(b.gr=='camo'){const r=RN(31);for(let i=0;i<90;i++){g.fillStyle=[c,'#3b4a55','#10161b'][i%3];g.beginPath();g.ellipse(W*r(),H*r(),40+r()*80,30+r()*60,r()*3,0,7);g.fill()}}
  if(b.gr=='name'){g.save();g.translate(256,1024);g.rotate(-Math.PI/2);g.font='400 220px "Deck Head","Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';const t=b.nm||'FLIP';const s=Math.min(1.3,1300/g.measureText(t).width);g.scale(s,s);g.fillText(t,0,8);g.restore()}
  if(b.gr!='check'&&b.gr!='camo'&&b.gr!='rays'){g.fillStyle=c;g.fillRect(0,0,W,300)} /* Nose zur Orientierung */
}
/* ---------- Kleine 3D-Engine (WebGL2): x rechts, y nach vorn, z oben ---------- */
const GL3=(()=>{
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
/* Eckpunkt: Position 3, Normale 3, UV 2, Farbe 3, Material 1.
   Material: 0 glatt, 1 Deckgrafik, 2 Griptape, 3 Kacheln, 4 Stein, 5 Fenster, 6 Holz, 7 leuchtet, 8 Metall, 9 Mond, 10 Gehwegplatten, 11 Wand */
class Mesh{
  constructor(){this.v=[]}
  tri(a,b,c,col,m=0,n){
    if(!n){const u=[0,1,2].map(i=>b[i]-a[i]),w=[0,1,2].map(i=>c[i]-a[i]);n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=Math.hypot(...n)||1;n=n.map(x=>x/l)}
    for(const p of[a,b,c])this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],p[3]||0,p[4]||0,col[0],col[1],col[2],m)}
  quad(a,b,c,d,col,m=0){this.tri(a,b,c,col,m);this.tri(a,c,d,col,m)}
  vtx(p,n,uv,col,m){this.v.push(...p,...n,...uv,...col,m)}
  /* Gitter aus f(u,v) -> {p,n,uv}, glatt schattiert */
  grid(nu,nv,f,col,m=0,flip=false){
    const P=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)P.push(f(i/nu,j/nv));
    const e=(a,b)=>[0,1,2].map(i=>b.p[i]-a.p[i]),at=(i,j)=>P[i*(nv+1)+j];
    for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const q=at(i,j);if(q.n)continue;const u=e(at(Math.max(0,i-1),j),at(Math.min(nu,i+1),j)),w=e(at(i,Math.max(0,j-1)),at(i,Math.min(nv,j+1)));
      let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];const l=(Math.hypot(...n)||1)*(flip?-1:1);q.n=n.map(x=>x/l)}
    const V=q=>this.vtx(q.p,q.n,q.uv||[0,0],q.c||col,m);
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1);for(const q of flip?[a,c,b,a,d,c]:[a,b,c,a,c,d])V(q)}}
  box(x0,x1,y0,y1,z0,z1,col,m=0){const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y1,z0],d=[x0,y1,z0],e=[x0,y0,z1],f=[x1,y0,z1],g=[x1,y1,z1],h=[x0,y1,z1];
    this.quad(d,c,b,a,col,m);this.quad(e,f,g,h,col,m);this.quad(a,b,f,e,col,m);this.quad(c,d,h,g,col,m);this.quad(d,a,e,h,col,m);this.quad(b,c,g,f,col,m)}
  /* Drehkörper: Profil [[r,h]..] um Achse ax (0=x,1=y,2=z) am Punkt o */
  lathe(prof,o,ax,seg,col,m=0,cf){
    const pt=(r,h,a)=>{const c=Math.cos(a)*r,s=Math.sin(a)*r;return ax==0?[o[0]+h,o[1]+c,o[2]+s]:ax==1?[o[0]+s,o[1]+h,o[2]+c]:[o[0]+c,o[1]+s,o[2]+h]};
    for(let k=0;k<prof.length-1;k++){const[r0,h0]=prof[k],[r1,h1]=prof[k+1],l=Math.hypot(r1-r0,h1-h0)||1,nr=(h1-h0)/l,nh=-(r1-r0)/l,cc=cf?cf(k):col;
      this.grid(seg,1,(u,v)=>{const a=u*2*Math.PI,r=v?r1:r0,h=v?h1:h0,z=pt(0,0,0),q=pt(nr,nh,a);return{p:pt(r,h,a),n:[0,1,2].map(i=>q[i]-z[i]),c:cc}},cc,m)}}
  sphere(o,r,col,m=0,n=14,sq=1){this.lathe([...Array(n+1)].map((_,i)=>{const a=-Math.PI/2+Math.PI*i/n;return[Math.cos(a)*r,Math.sin(a)*r*sq]}),o,2,n*2,col,m)}
}
const VS=`#version 300 es
in vec3 p,n;in vec2 t;in vec3 c;in float m;uniform mat4 VP,LP,M;out vec3 w,N,C;out vec2 T;out vec4 S;flat out int K;
void main(){vec4 q=M*vec4(p,1.);w=q.xyz;N=mat3(M)*n;C=c;T=t;K=int(m+.5);S=LP*q;gl_Position=VP*q;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 w,N,C;in vec2 T;in vec4 S;flat in int K;out vec4 o;
uniform sampler2D A,G;uniform sampler2DShadow H;uniform vec3 eye,sun,sunC,sky,gnd,fog;uniform vec2 fd;uniform float time,glow,flat_,fin;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float ln(vec2 p,float s,float t){vec2 g=abs(fract(p/s-.5)-.5)*s,d=fwidth(p)*1.2;vec2 l=1.-smoothstep(vec2(t),vec2(t)+d,g);float fade=clamp(1.-max(d.x,d.y)/s*1.6,0.,1.);return max(l.x,l.y)*fade;}
vec3 hsv(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
/* Glitzer: jede Zelle hat eine eigene Neigung und blitzt nur aus einem Winkel auf */
float spark(vec2 t,vec3 n,vec3 v,float z,float th){vec2 q=t*vec2(z,z*4.),i=floor(q);float a=h2(i),d=length(fract(q)-.5);float p=fract(a*13.7+dot(v,vec3(2.1,1.7,2.9))*1.6+time*.12);return step(th-.25,h2(i+5.))*smoothstep(th-.12,1.,1.-abs(p-.5)*1.1)*smoothstep(.48,.1,d);}
void main(){
 vec3 n=normalize(N),v=normalize(eye-w),b=pow(C,vec3(2.2));float sp=.12,sh=24.;vec3 em=vec3(0);
 vec2 g=abs(n.z)>.6?w.xy:abs(n.x)>abs(n.y)?w.yz:w.xz;
 if(K==1){b=pow(texture(A,T).rgb,vec3(2.2));sp=.55;sh=70.;
   /* Oberflächen der Sammelboards */
   if(fin>.5){float hi=max(max(b.r,b.g),b.b);vec3 rd=reflect(-v,n);
    if(fin<1.5){sp=1.6;sh=140.;}
    else if(fin<2.5){em+=(spark(T,n,v,70.,.80)+spark(T+3.7,n,v,120.,.9))*mix(vec3(1.),hsv(h2(floor(T*vec2(70.,280.)))),.55);sp=1.1;}
    else if(fin<3.5){float s=sin(rd.y*9.+rd.x*5.+rd.z*7.);b=mix(b,b*(.55+.75*smoothstep(-.5,.9,s))+.25*pow(max(s,0.),8.),.85);sp=1.8;sh=90.;}
    else if(fin<4.5){em+=b*smoothstep(.12,.7,b.r-b.b)*(.75+.55*sin(time*2.2+T.y*22.+ns(T*vec2(7.,28.))*5.));sp=.15;}
    else if(fin<5.5){vec2 q=T*vec2(17.,68.),i=floor(q);float w=h2(i);float l=step(.07,fract(q.x))*step(.07,fract(q.y));vec3 tn=normalize(n+(vec3(w,h2(i+9.),h2(i+21.))-.5)*.9);float k=pow(max(dot(reflect(-v,tn),normalize(sun+vec3(sin(time*.8)*.6,0.,0.))),0.),14.);b*=.8+.35*w*l;em+=l*k*mix(vec3(1.),hsv(w+time*.08),.6)*1.3;sp=.9;}
    else if(fin<6.5){vec3 r=hsv(fract(T.y*1.6+T.x*.5+dot(v,vec3(1.3,.7,.9))*1.7));b=mix(b,b*.7+r*r*.42,.55);em+=spark(T,n,v,90.,.93)*r;sp=1.3;}
    else{float s=sin(rd.y*8.+rd.x*4.+rd.z*6.);b*=mix(vec3(.72,.62,.42),vec3(1.35,1.22,.85),smoothstep(-.6,.8,s));em+=spark(T,n,v,80.,.9)*vec3(1.,.85,.45);sp=2.;sh=60.;}}}
 else if(K==2){b=pow(texture(G,T).rgb,vec3(2.2));float q=h2(floor(T*vec2(190.,760.)));b*=.75+.5*q;sp=.04+.16*step(.97,q);sh=10.;if(fin>1.5&&fin!=4.)em+=spark(T,n,v,150.,.985)*mix(vec3(1.),pow(texture(G,T).rgb,vec3(2.2))*2.,.5);}
 else if(K==3){float l=ln(g,.42,.009);b=mix(b*(.86+.26*h2(floor(g/.42))),vec3(.62,.80,.88),l*.42);sp=.3;sh=60.;}
 else if(K==4){b*=.86+.22*ns(w.xy*1.3)+.12*ns(w.xy*9.);sp=.06;}
 else if(K==5){vec2 q=g/vec2(.9,1.15),i=floor(q),f=fract(q);float r=h2(i+floor(C.xy*90.)),wn=step(.2,f.x)*step(f.x,.8)*step(.24,f.y)*step(f.y,.8);
   if(abs(n.z)<.5){vec3 gl=mix(vec3(.10,.16,.22),sky*.55,.6);b=mix(b,gl,wn);sp=mix(.05,.7,wn);em=wn*step(1.-glow,r)*mix(vec3(1.,.62,.25),vec3(.5,.8,1.),step(.86,fract(r*7.)))*1.1*step(.01,glow);}}
 else if(K==6){float r=h2(vec2(floor(w.y/1.3),3.));b*=.8+.25*r+.12*ns(vec2(w.y*.7,w.x*14.));b*=1.-.5*ln(vec2(w.y,w.y),1.3,.012);sp=.22;}
 else if(K==7){em=b*1.5;b*=.2;}
 else if(K==8){sp=1.1;sh=60.;}
 else if(K==9){float r=ns(w.xy*.9)*.5+ns(w.xy*3.1)*.3+ns(w.xy*11.)*.2;b*=.62+.7*r;sp=.0;}
 else if(K==10){float l=ln(w.xy,1.5,.02);b*=.9+.16*h2(floor(w.xy/1.5+.5))+.1*ns(w.xy*8.);b*=1.-.4*l;sp=.08;}
 else if(K==11){float l=ln(vec2(g.x+.5*floor(g.y/.4),g.y),.4,.0);vec2 q=vec2(g.x+.5*floor(g.y/.4),g.y/.4),f=fract(q);float mo=step(.96,f.x)+step(.9,f.y);b=mix(b*(.8+.35*h2(floor(q))),b*1.35+.05,clamp(mo,0.,1.)*clamp(1.-fwidth(g.x)*6.,0.,1.));sp=.03;}
 vec3 s=S.xyz/S.w*.5+.5;float nl=max(dot(n,sun),0.),lit=1.;
 if(all(greaterThan(s,vec3(0)))&&all(lessThan(s,vec3(1)))){lit=0.;float e=1./1024.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)lit+=texture(H,vec3(s.xy+vec2(x,y)*e*1.3,s.z-.0022-.004*(1.-nl)));lit/=9.;}
 vec3 am=mix(gnd,sky,n.z*.5+.5);vec3 c=b*(am+sunC*nl*lit);
 vec3 hv=normalize(sun+v);c+=sunC*sp*pow(max(dot(n,hv),0.),sh)*lit*step(0.,dot(n,sun));
 float fr=pow(1.-max(dot(n,v),0.),4.);vec3 rf=mix(gnd,sky,reflect(-v,n).z*.5+.5);c+=rf*(K==8?.35+.6*fr:(K==1||K==0)?.28*fr:K==3?.12*fr:0.);if(K==8)c+=b*rf*.5;
 c+=em;float d=distance(eye,w);c=mix(c,fog,smoothstep(fd.x,fd.y,d)*.92);if(flat_>.5)c=b*(.75+.5*max(dot(n,sun),0.))+b*.25;
 c=c*(1.+c*.12)/(1.+c*.38);o=vec4(pow(c,vec3(1./2.2)),1.);}`;
const SV=`#version 300 es
in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.9999,1.);}`;
const SF=`#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform mat4 I;uniform vec3 eye,top,hor,sun,disc,cloud;uniform vec4 opt;
float h(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec4 a=I*vec4(q,1.,1.);vec3 d=normalize(a.xyz/a.w-eye);float u=clamp(d.z,0.,1.);vec3 c=mix(hor,top,pow(u,.55));
 float s=dot(d,normalize(sun));c+=disc*(smoothstep(opt.x,opt.x+.0012,s)+.35*pow(max(s,0.),opt.y));
 if(opt.w>.01&&d.z>.02){vec2 k=d.xy/(d.z+.12)*1.6;float f=ns(k)*.5+ns(k*2.1)*.3+ns(k*4.3)*.2;c=mix(c,cloud,smoothstep(.5,.78,f)*opt.w*smoothstep(.02,.2,d.z));}
 if(opt.z>0.){vec3 a3=abs(d);vec2 f=a3.y>a3.x&&a3.y>a3.z?d.xz/a3.y:a3.x>a3.z?d.yz/a3.x+7.:d.xy/a3.z+13.;f*=46.;vec2 g=floor(f);float r=h2(g);vec2 k=fract(f)-.3-.4*vec2(h2(g+3.),h2(g+9.));c+=vec3(step(1.-opt.z*12.,r)*(.4+fract(r*917.)*1.6)*smoothstep(.09,.02,length(k)*(1.2-.6*fract(r*77.))))*smoothstep(.0,.15,d.z);}
 o=vec4(pow(c,vec3(1./2.2)),1.);}`;
const DV=`#version 300 es
in vec3 p;uniform mat4 LP,M;void main(){gl_Position=LP*M*vec4(p,1.);}`,DF=`#version 300 es
precision mediump float;void main(){}`;
const PV=`#version 300 es
in vec3 p;in vec4 c;in float s;uniform mat4 VP;uniform float H;out vec4 k;void main(){k=c;gl_Position=VP*vec4(p,1.);gl_PointSize=s*H/gl_Position.w;}`,PF=`#version 300 es
precision mediump float;in vec4 k;out vec4 o;void main(){float d=length(gl_PointCoord-.5);float a=k.a*smoothstep(.5,.36,d);o=vec4(k.rgb*a,a);}`;
/* Matrizen spaltenweise */
const mul=(a,b)=>{const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s}return r};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,c,u)=>{const f=nz(sub(e,c)),s=nz(cr(u,f)),t=cr(f,s);return new Float32Array([s[0],t[0],f[0],0,s[1],t[1],f[1],0,s[2],t[2],f[2],0,-dt(s,e),-dt(t,e),-dt(f,e),1])};
const persp=(fy,as,n,f,oy)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,-oy,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
const orth=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
const inv=m=>{const a=Array.from({length:4},(_,i)=>[0,1,2,3].map(j=>m[j*4+i]).concat([0,1,2,3].map(j=>+(i==j))));for(let i=0;i<4;i++){let p=i;for(let k=i;k<4;k++)if(Math.abs(a[k][i])>Math.abs(a[p][i]))p=k;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];a[i]=a[i].map(x=>x/d);for(let k=0;k<4;k++)if(k!=i){const f=a[k][i];a[k]=a[k].map((x,j)=>x-f*a[i][j])}}const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)r[j*4+i]=a[i][4+j];return r};
const mat=(q,p,s=1)=>{const x=qr(q,[s,0,0]),y=qr(q,[0,s,0]),z=qr(q,[0,0,s]);return new Float32Array([...x,0,...y,0,...z,0,...p,1])},ID=mat([1,0,0,0],[0,0,0]);
class Renderer{
  constructor(cv){
    const g=this.g=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!g)throw Error('kein WebGL2');this.cv=cv;
    const pr=(v,f)=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));g.attachShader(P,o)}
      ['p','n','t','c','m','s'].forEach((n,i)=>g.bindAttribLocation(P,i,n));g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))throw Error(g.getProgramInfoLog(P));const u={},n=g.getProgramParameter(P,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=g.getActiveUniform(P,i);u[a.name]=g.getUniformLocation(P,a.name)}return{P,u}};
    this.main=pr(VS,FS);this.skyP=pr(SV,SF);this.dep=pr(DV,DF);this.pts=pr(PV,PF);
    this.sm=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.sm);g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,1024,1024);
    for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE]])g.texParameteri(g.TEXTURE_2D,k,v);
    this.fb=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.sm,0);g.drawBuffers([g.NONE]);g.bindFramebuffer(g.FRAMEBUFFER,null);
    this.qv=g.createVertexArray();g.bindVertexArray(this.qv);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    this.pv=g.createVertexArray();g.bindVertexArray(this.pv);this.pb=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,this.pb);for(const[i,n,o]of[[0,3,0],[3,4,12],[5,1,28]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,32,o)}
    this.tA=this.tex();this.tG=this.tex();g.enable(g.DEPTH_TEST);
  }
  tex(){const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([40,50,60,255]));return t}
  setTex(t,cv){const g=this.g;g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameteri(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,8)}
  up(mesh,old){const g=this.g;if(old){g.deleteBuffer(old.b);g.deleteVertexArray(old.a)}const a=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(a);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(mesh.v),g.STATIC_DRAW);
    for(const[i,n,o]of[[0,3,0],[1,3,12],[2,2,24],[3,3,32],[4,1,44]]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,48,o)}return{a,b,n:mesh.v.length/12}}
  /* o: {env,eye,at,fov,shift,items:[{m,M}],over:[{m,M}],parts:[]} */
  draw(o){
    const g=this.g,cv=this.cv,d=Math.min(1.75,devicePixelRatio||1)*(this.q||1),W=cv.clientWidth*d|0,H=cv.clientHeight*d|0;if(!W||!H)return;if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}
    const E=o.env,sun=nz(E.sun),F=o.focus||[0,0,0],lp=mul(orth(13,1,64),look(sun.map((x,i)=>x*32+F[i]),F,Math.abs(sun[2])>.98?[0,1,0]:[0,0,1])),as=W/H,V=look(o.eye,o.at,[0,0,1]),P=persp(o.fov,as,.3,260,o.shift||0),vp=mul(P,V);
    g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,1024,1024);g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(this.dep.P);g.uniformMatrix4fv(this.dep.u.LP,false,lp);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.5,3);
    for(const i of o.items){g.uniformMatrix4fv(this.dep.u.M,false,i.M||ID);g.bindVertexArray(i.m.a);g.drawArrays(g.TRIANGLES,0,i.m.n)}g.disable(g.POLYGON_OFFSET_FILL);
    g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,W,H);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    const L=h=>hex(h).map(x=>x**2.2),u=this.main.u;g.useProgram(this.main.P);g.uniformMatrix4fv(u.VP,false,vp);g.uniformMatrix4fv(u.LP,false,lp);g.uniform3fv(u.eye,o.eye);g.uniform3fv(u.sun,sun);
    g.uniform3fv(u.sunC,L(E.sunC).map(x=>x*E.sunI));g.uniform3fv(u.sky,L(E.amb).map(x=>x*E.ambI));g.uniform3fv(u.gnd,L(E.gnd).map(x=>x*E.ambI));g.uniform3fv(u.fog,L(E.hor));g.uniform2fv(u.fd,E.fog);g.uniform1f(u.time,o.t||0);g.uniform1f(u.glow,E.glow||0);g.uniform1f(u.flat_,0);g.uniform1f(u.fin,this.fin||0);
    [this.tA,this.tG,this.sm].forEach((t,i)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t)});g.uniform1i(u.A,0);g.uniform1i(u.G,1);g.uniform1i(u.H,2);g.activeTexture(g.TEXTURE0);
    for(const i of o.items){if(i.tA){g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,i.tA);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,i.tG);g.activeTexture(g.TEXTURE0);g.uniform1f(u.fin,i.fin||0)}g.uniformMatrix4fv(u.M,false,i.M||ID);g.bindVertexArray(i.m.a);g.drawArrays(g.TRIANGLES,0,i.m.n)}
    const s=this.skyP.u;g.useProgram(this.skyP.P);g.depthFunc(g.LEQUAL);g.uniformMatrix4fv(s.I,false,inv(vp));g.uniform3fv(s.eye,o.eye);g.uniform3fv(s.top,L(E.top));g.uniform3fv(s.hor,L(E.hor));g.uniform3fv(s.sun,E.disk||E.sun);g.uniform3fv(s.disc,L(E.disc));g.uniform3fv(s.cloud,L(E.cloud||'#ffffff'));g.uniform4fv(s.opt,E.opt);g.bindVertexArray(this.qv);g.drawArrays(g.TRIANGLES,0,3);g.depthFunc(g.LESS);
    if(o.over&&o.over.length){g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(this.main.P);g.uniform1f(u.flat_,1);for(const i of o.over){g.uniformMatrix4fv(u.M,false,i.M||ID);g.bindVertexArray(i.m.a);g.drawArrays(g.TRIANGLES,0,i.m.n)}}
    if(o.parts&&o.parts.length){const a=new Float32Array(o.parts.length*8);o.parts.forEach((q,i)=>a.set([...q.p,...q.c,q.a,q.s],i*8));g.useProgram(this.pts.P);g.uniformMatrix4fv(this.pts.u.VP,false,vp);g.uniform1f(this.pts.u.H,H*1.2);g.bindVertexArray(this.pv);g.bindBuffer(g.ARRAY_BUFFER,this.pb);g.bufferData(g.ARRAY_BUFFER,a,g.DYNAMIC_DRAW);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.drawArrays(g.POINTS,0,o.parts.length);g.depthMask(true);g.disable(g.BLEND)}
  }
}
return{Mesh,Renderer,hex,mat,ID};
})();

/* ---------- Skateboard ---------- */
const BL=1.62,BW=.42;
const kick=y=>{const e=Math.max(0,Math.abs(y)-1.0);return e*e*.72+e*.06};
const wid=y=>{const e=Math.max(0,Math.abs(y)-(BL-.5));return BW*Math.sqrt(Math.max(0,1-(e/.5)**2.3))};
function boardMesh(d){
  const M=new GL3.Mesh(),H=.035,ys=v=>BL*Math.sin(Math.PI/2*(2*v-1)),sf=(u,v,s)=>{const y=ys(v)*.999999,w=wid(y),x=(2*u-1)*w,z=kick(y)+.055*(x/BW)**2;return{p:[x,y,z+s*H],uv:[s>0?.5+x/(2*BW):.5-x/(2*BW),.5-y/(2*BL)]}};
  M.grid(10,64,(u,v)=>sf(u,v,1),[1,1,1],2);M.grid(10,64,(u,v)=>sf(u,v,-1),[1,1,1],1,true);
  const ply=['#d9a566','#f0c78e',d.c2,'#e2b173','#f0c78e'].map(GL3.hex),n=ply.length;
  for(const s of[0,1])for(let k=0;k<n;k++)M.grid(1,64,(u,v)=>{const a=sf(s,v,0).p,h=-H+2*H*(k+u)/n,y=ys(v),e=.002,dx=(wid(y+e)-wid(y-e))/(2*e);let nn=[s?1:-1,-Math.max(-9,Math.min(9,dx)),0];const l=Math.hypot(...nn);return{p:[a[0],a[1],a[2]+h],n:nn.map(q=>q/l)}},ply[k],0,!!s);
  const tc=TRUCKS[d.tr]||TRUCKS.silver,met=GL3.hex(tc.c),bol=GL3.hex(tc.b),wh=WHEELS[d.wh]||WHEELS.solid,wc=GL3.hex(d.cw),core=GL3.hex(wh.core||'#eef3f5');
  for(const y of[-.88,.88]){const s=Math.sign(y);
    M.box(-.15,.15,y-.2,y+.2,-H-.05,-H+.01,met,8);
    M.lathe([[.0,-.17],[.085,-.17],[.095,-.13],[.07,-.105],[.095,-.08],[.095,0],[0,0]],[0,y-s*.03,-H-.04],2,16,GL3.hex(d.c1));
    M.lathe([[0,-.3],[.045,-.3],[.05,-.17],[.085,-.06],[.1,0],[.085,.06],[.05,.17],[.045,.3],[0,.3]],[0,y,-.225],0,16,met,8);
    M.box(-.07,.07,y-.05,y+.13*s+.05*(s>0),-.24,-.12,met,8);
    M.lathe([[0,-.52],[.028,-.52],[.028,.52],[0,.52]],[0,y,-.225],0,10,GL3.hex('#9aa7ae'),8);
    for(const x of[-1,1])M.lathe([[.0,-.105],[.052,-.105],[.052,-.085],[.10,-.09],[.125,-.1],[.155,-.085],[.168,-.045],[.17,0],[.168,.045],[.155,.085],[.125,.1],[.10,.09],[.052,.085],[.052,.105],[0,.105]],[x*.405,y,-.225],0,26,wc,wh.m||0,k=>k<2||k>11?core:k<3||k>10?core.map(q=>q*.8):(wh.stripe&&(k==5||k==8))?GL3.hex(d.c1):wc);
    for(const bx of[-.1,.1])for(const by of[-.13,.13])M.lathe([[.026,0],[.026,.012],[0,.014]],[bx,y+by,H+kick(y+by)+.055*(bx/BW)**2],2,8,bol,8)}
  return M;
}
