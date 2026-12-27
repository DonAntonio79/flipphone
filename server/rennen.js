/* Online-Rennen über WebSocket, ohne Pakete. Jedes Handy rechnet seinen eigenen Fahrer, der Server
   reicht den Stand weiter und entscheidet nur, was beide betrifft: Start, Erster auf der Stange,
   Schubser und Endstand. Nichts davon wird gespeichert, Elo und Duelle bleiben unberührt. */
const crypto=require('crypto');
const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/* Eine Verbindung: liest und schreibt Text-Rahmen nach RFC 6455 */
class Sock{
  constructor(s,head){this.s=s;this.buf=head?.length?Buffer.from(head):Buffer.alloc(0);this.max=500000;this.parts=[];this.size=0;this.n=0;this.open=true;this.seen=Date.now();
    s.setNoDelay(true);s.on('data',d=>{this.buf=this.buf.length?Buffer.concat([this.buf,d]):d;this.read()});s.on('error',()=>this.end());s.on('close',()=>this.end());if(this.buf.length)setImmediate(()=>this.read())}
  read(){while(this.open&&this.buf.length>=2){
    const b=this.buf,op=b[0]&15,fin=b[0]&128;let n=b[1]&127,o=2;if(!(b[1]&128))return this.end();
    if(n==126){if(b.length<4)return;n=b.readUInt16BE(2);o=4}else if(n==127){if(b.length<10)return;const l=b.readBigUInt64BE(2);if(l>BigInt(this.max))return this.end();n=Number(l);o=10}
    if(n+this.size>this.max)return this.end();if(b.length<o+4+n)return;
    const m=b.subarray(o,o+4),d=Buffer.from(b.subarray(o+4,o+4+n));for(let i=0;i<n;i++)d[i]^=m[i&3];this.buf=b.subarray(o+4+n);this.seen=Date.now();
    if(op==8)return this.end();if(op==9){this.frame(10,d.subarray(0,125));continue}if(op==10)continue;
    this.parts.push(d);this.size+=n;if(!fin)continue;const all=Buffer.concat(this.parts);this.parts=[];this.size=0;
    if(++this.n>60)return this.end();let j;try{j=JSON.parse(all)}catch{return this.end()}if(j&&typeof j=='object')this.onmsg?.(j)}}
  frame(op,d){if(!this.open)return;const n=d.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):(()=>{const x=Buffer.alloc(10);x[0]=128|op;x[1]=127;x.writeBigUInt64BE(BigInt(n),2);return x})();this.s.write(Buffer.concat([h,d]))}
  send(o){this.frame(1,Buffer.from(JSON.stringify(o)))}
  end(){if(!this.open)return;this.open=false;try{this.s.end(Buffer.from([136,0]))}catch{}setTimeout(()=>this.s.destroy(),500).unref();this.onend?.()}
}

module.exports=(web,{core,user,speed=1})=>{
  const LEAD=4500,WAIT=45000/speed,GONE=12000/speed,queue=[],players=new Map(),games=new Set(),socks=new Set();
  const num=(x,a,b)=>typeof x=='number'&&Number.isFinite(x)?Math.min(b,Math.max(a,x)):0;
  const drop=p=>{const i=queue.indexOf(p);if(i>=0)queue.splice(i,1)};
  /* p: Spieler, bleibt bei kurzem Verbindungsabbruch im Rennen */
  const view=(q,free)=>({name:q.name,board:core.cleanBoard(q.board,free),av:core.cleanAv(q.av,free)});
  function begin(a,b){drop(a);drop(b);const g={id:crypto.randomUUID(),seed:crypto.randomInt(1,2**31-1),t0:Date.now()+LEAD,p:[a,b],first:{},free:a.free,over:false};games.add(g);
    [a,b].forEach((p,k)=>{Object.assign(p,{g,k,imm:0,pts:0,y:0,done:0,again:false,off:0,st:null});p.sock?.send(hello(p))})}
  const hello=p=>{const g=p.g,o=g.p[1-p.k];return{k:'start',id:g.id,seed:g.seed,in:g.t0-Date.now(),me:p.k,opp:view(o,g.free),first:Object.entries(g.first).map(([i,k])=>[+i,k==p.k?1:0]),s:o.st}};
  /* why: '' beide im Ziel, 'weg' = einer hat aufgegeben oder die Verbindung verloren (out = dessen Nummer) */
  function finish(g,why='',out=-1){if(g.over)return;g.over=true;const now=(Date.now()-g.t0)/1000,T=g.p.map(p=>p.done||now+(core.RACE.len-p.y)/18);
    g.p.forEach((p,k)=>{const o=g.p[1-k],r=core.raceEnd(T[k],T[1-k],p.pts,o.pts);if(why)Object.assign(r,{win:out!=k,draw:false});p.sock?.send({k:'end',why,r})})}
  function leave(p){drop(p);const g=p.g;p.g=null;if(g){if(!g.over)finish(g,'weg',p.k);const o=g.p[1-p.k];if(o.g==g)o.sock?.send({k:'gone'});else games.delete(g);if(!o.g)games.delete(g)}if(players.get(p.id)==p&&!p.sock?.open)players.delete(p.id)}
  function join(sock,d){
    if(typeof d.id!='string'||typeof d.tok!='string')return sock.end();const u=user(d.id,d.tok);if(!u){sock.send({k:'err',e:'Anmeldung fehlt'});return sock.end()}
    let p=players.get(d.id);if(p){if(p.sock&&p.sock!=sock){p.sock.onend=null;p.sock.end()}
      /* Zurück im laufenden Rennen */
      if(d.id2&&p.g?.id==d.id2){p.sock=sock;p.off=0;sock.p=p;if(!p.g.over)sock.send({...hello(p),re:1});return}
      leave(p)}
    if(d.id2)return sock.send({k:'lost'});
    const free=!!(d.host||d.room);p={id:d.id,sock,name:core.nameOf(u.name),board:d.board,av:d.av,free,code:''};players.set(d.id,p);sock.p=p;
    if(d.room){const c=String(d.room).toUpperCase(),h=queue.find(q=>q.code&&q.code==c);if(!h)return sock.send({k:'err',e:'Kein Rennen mit diesem Code gefunden'});return begin(h,p)}
    if(d.host)do p.code=Array.from(crypto.randomBytes(4),b=>ABC[b%32]).join('');while(queue.some(q=>q.code==p.code));
    else{const h=queue.find(q=>!q.code);if(h)return begin(h,p)}
    queue.push(p);sock.send({k:'wait',code:p.code})}
  function msg(sock,d){
    if(d.a=='join')return join(sock,d);const p=sock.p,g=p?.g;if(d.a=='ping')return sock.send({k:'pong',c:d.c,t:g?Date.now()-g.t0:0});
    if(!p||p.sock!=sock)return;if(d.a=='leave'){leave(p);players.delete(p.id);sock.p=null;return}
    if(!g)return;const o=g.p[1-p.k],now=Date.now()-g.t0,to=m=>{if(o.g==g)o.sock?.send(m)};
    if(d.a=='again'){if(!g.over)return;p.again=true;if(o.g!=g)return sock.send({k:'gone'});if(o.again&&o.sock?.open){games.delete(g);begin(g.p[0],g.p[1])}else to({k:'again'});return}
    if(g.over||now<0)return;
    /* s: [Zeit,y,Spur,z,v,vz,Zustand,Neigung,Drehung f,s,p,rev,benommen,unantastbar,Turbo,Dose,Punkte,Kombo] */
    if(d.a=='s'&&Array.isArray(d.s)&&d.s.length<=20){const s=d.s.map(x=>num(x,-1e5,1e5));p.st=s;p.y=num(s[1],0,core.RACE.len);if(!p.done)p.pts=Math.round(num(s[16],0,60000));to({k:'s',s});return}
    if(d.a=='rail'&&Number.isInteger(d.i)&&d.i>=0&&d.i<400){if(g.first[d.i]==null){g.first[d.i]=p.k;sock.send({k:'first',i:d.i,me:1});to({k:'first',i:d.i,me:0})}return}
    if(d.a=='shove'&&(d.d==1||d.d==-1)){if(now<o.imm||Math.abs(p.y-o.y)>16)return;o.imm=now+2000;to({k:'shoved',d:d.d});return}
    if(d.a=='goal'&&!p.done){const t=num(d.t,0,1e4);if(p.y<core.RACE.len-60)return;p.done=Math.min(now/1000,Math.max(t,now/1000-1.5));p.pts=Math.round(num(d.pts,0,60000));to({k:'goal',t:p.done,pts:p.pts});g.late??=Date.now()+WAIT;if(g.p.every(q=>q.done))finish(g)}}
  web.on('upgrade',(q,s,head)=>{
    const key=q.headers['sec-websocket-key'];if((q.url||'').split('?')[0]!='/rennen'||!key||socks.size>2000){s.destroy();return}
    s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
    const k=new Sock(s,head);k.born=Date.now();socks.add(k);k.onmsg=d=>{try{msg(k,d)}catch(e){console.error(e);k.end()}};
    k.onend=()=>{socks.delete(k);const p=k.p;if(!p||p.sock!=k)return;if(p.g&&!p.g.over)p.off=Date.now();else{leave(p);players.delete(p.id)}}});
  setInterval(()=>{const now=Date.now();for(const k of socks){k.n=0;if(now-k.seen>25000||!k.p&&now-k.born>10000)k.end()}
    for(const g of games){if(!g.over){const i=g.p.findIndex(p=>p.off&&now-p.off>GONE);if(i>=0){const p=g.p[i];leave(p);players.delete(p.id)}else if(g.late&&now>g.late||now-g.t0>400000/speed)finish(g)}
      if(g.p.every(p=>p.g!=g))games.delete(g)}},1000).unref();
  return{count:()=>[...games].filter(g=>!g.over).length}};
