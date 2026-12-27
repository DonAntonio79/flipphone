// Sammelboards: Werte in Server und Spiel gleich, Board-Daten werden gesäubert, Paarung nach Wert ist fair.
const fs=require('fs'),assert=require('assert'),A=__dirname+'/../app/src/main/assets/';
const core=fs.readFileSync(__dirname+'/../server/core.js','utf8'),teile=fs.readFileSync(A+'index.html','utf8').match(/<script>(\/\* -+ Teile[\s\S]*?)<\/script>/)[1];
const {AVA,PATS,cleanAv,AVMAX,SKV,PRV,KIND,SKINS,SKL,FIN,PLACES,BASE,cleanBoard,worth,fairPair,backP,bookRound,lvOf,ABT,abOf,abGain,abPts,abFill,abGap,abSup,TECH,TQMAX}=new Function(core+teile+fs.readFileSync(A+'sammlung.js','utf8')+fs.readFileSync(A+'bilder.js','utf8')+';return{AVA,PATS,cleanAv,AVMAX,SKV,PRV,KIND,SKINS,SKL,FIN,PLACES,BASE,cleanBoard,worth,fairPair,backP,bookRound,lvOf,ABT,abOf,abGain,abPts,abFill,abGap,abSup,TECH,TQMAX}')();
assert.deepEqual(Object.keys(SKINS),Object.keys(SKV));
for(const k in KIND)assert.deepEqual(PRV[k],Object.fromEntries(Object.entries(KIND[k]).filter(([,o])=>o.p).map(([i,o])=>[i,o.p])),k);
SKL.forEach((s,i)=>{assert.equal(s.no,i+1);assert(!s.fin||FIN[s.fin]);for(const k of['hi','land','top','bad','win'])assert(s[k].length&&s[k].every(t=>t.length<42),s.n+' '+k);assert(backP(s.id)<=SKV[s.id]);if(i)assert(SKV[s.id]>SKV[SKL[i-1].id])});
const b=cleanBoard({...BASE,sk:'lava',nm:'x',art:'data:image/png;base64,AA',w:99,ow:[1,'<b>',12960,2,3,4,5,6]},true);
assert.deepEqual([b.sk,b.nm,b.art,b.w,b.ow],['lava','','',10,[2,3,4,5,6]]);assert.equal(worth(b),SKV.lava+1000);
for(const sk of['__proto__','constructor','nix',7,null])assert.equal(cleanBoard({sk}).sk,'');assert.equal(worth(cleanBoard(null)),0);assert.equal(worth({...BASE,pt:'constructor'}),0);
assert(fairPair(1000,1400));assert(!fairPair(1000,2000));assert(fairPair(1000,2000,30000));assert(!fairPair(500,10000,1e9));assert(fairPair(0,500));
const m={xp:140,coins:0},o=bookRound(m,{score:3000,log:[{t:{}}],cc:0,tc:25},'2026-12-27');assert(o.ups.some(u=>u.u.join().includes('Toni Toast')));assert.equal(o.toast,25);
// Fähigkeiten: jede Figur hat eine, falsche Angaben werden begrenzt, Vorteile bleiben klein
for(const s of SKL)for(let l=1;l<=5;l++)assert(s.ab[1](l).length<95,s.n);
assert.equal(abOf('lava',99).l,5);for(const a of[abOf('nix',1),abOf('__proto__',1),abOf('lava','5')])assert.deepEqual(a,{sk:'',l:0,tq:[0,0,0,0,0]});
for(const sk in SKV)for(const x of[{q:1,n:5,k:0,sj:true,v:900},{q:.6,n:1,k:2,v:150}]){const g=abGain(abOf(sk,5),x);assert(g<=(['karton','bubu'].includes(sk)?.2001:.1001),sk)}
assert.equal(abPts(null,500,{q:1}),500);assert.equal(abPts(abOf('lava',5),500,{q:1,n:3}),550);assert.equal(abPts(abOf('lava',5),500,{q:1,n:2}),500);assert.equal(abFill(abOf('glibber',5)),1.25);assert.equal(abFill(null),1);assert.equal(abGap(abOf('sockel',2)),1.1);assert.equal(abSup(abOf('socker',3)),300);
// Technik: begrenzt, zählt zum Wert, zusammen mit Fähigkeiten nie über der Obergrenze
const top=[3,3,3,3,3];assert.equal(TECH.length,5);assert(TECH.every(t=>t.s.length==TQMAX+1));assert.deepEqual(cleanBoard({tq:[9,-1,1.5,'2']}).tq,[3,0,0,0,0]);assert.equal(worth({...BASE,tq:top}),5500);
for(const sk of['',...Object.keys(SKV)]){const a=abOf(sk,5,top);assert(abGain(a,{q:1,n:9,k:0,sj:true,v:2000})<=.12);assert(abGain(a,{q:.6,n:9,k:3,sj:true,v:2000})<=.2);assert(abFill(a)<=1.3&&abGap(a)<=1.3)}
assert.equal(abPts(abOf('',0,top),1000,{q:1,k:0,v:900}),1090);
// Profilbilder: genau zwei gratis, Fotos kommen nur unter Freunden durch, Fremdes wird aussortiert
assert.deepEqual(Object.keys(AVA).filter(i=>!AVA[i].p),['mann','frau']);for(const i in AVA)assert(/^[a-z]{2,8}$/.test(i)&&cleanAv({i}).i==i,i);
const foto='data:image/webp;base64,AAAA';assert.deepEqual(cleanAv({i:'hund',p:foto},true),{i:'hund',p:foto});assert.deepEqual(cleanAv({i:'hund',p:foto},false),{i:'hund',p:''});
for(const p of['https://x.de/a.png','data:image/svg+xml;base64,AA==',foto+'" onerror="x','data:image/webp;base64,'+'A'.repeat(AVMAX)])assert.equal(cleanAv({p},true).p,'');for(const a of[null,7,{i:'<b>'},{i:['x']}])assert.deepEqual(cleanAv(a,true),{i:'mann',p:''});
// Muster: Kennungen passen durch cleanBoard, die Liste der neuen Motive im Server stimmt
for(const i in PATS)assert.equal(cleanBoard({pt:i}).pt,i);const neu=fs.readFileSync(__dirname+'/../server/server.js','utf8').match(/NEU8=new Set\((\[.*?\])\)/)[1];assert.deepEqual(JSON.parse(neu.replace(/'/g,'"')),Object.keys(PATS).filter(i=>PATS[i].k));
console.log(SKL.length,'Sammelboards geprüft.');
