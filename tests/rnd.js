globalThis.KIERR=!!process.env.KIERR;const E=require('../src/engine.js');E.loadDB(require('fs').readFileSync('cards.txt','utf8'));
const N=E.NAMES.filter(n=>!/^[^A-Za-z]/.test(n));const pl=N.map(E.find);let bad=0;for(const c of pl){if(Number.isNaN(c.cmc)||(!c.land&&c.c.pips.some(p=>!p)))bad++}
console.log('Karten',N.length,'Kosten unlesbar',bad);
const L=N.filter(n=>!E.find(n).land).sort(()=>Math.random()-.5);let i=0,g=0,err={},used=new Set(),t0=Date.now(),lim=0;
const B=['Plains','Island','Swamp','Mountain','Forest'];
while(i<L.length&&Date.now()-t0<200000){const ds=[0,1,2,3].map(k=>{const c=L.slice(i,i+50);i+=50;c.forEach(x=>used.add(x));return{name:'D'+k,ai:true,deck:{cards:[...c.map(n=>[n,1]),['Command Tower',30],...B.map(b=>[b,4])],cmd:[]}}});
  E.newGame(ds,{lvl:1,stop:'smart',start:'rnd'});
  try{let r;for(let j=0;j<600;j++){r=E.advance(50);if(r==='over'||E.G.round>45)break}if(r!=='over')lim++;const s=JSON.stringify(E.G);if(/NaN|"life":null/.test(s))err['NaN/null']=(err['NaN/null']||0)+1}catch(e){const k=e.stack.split('\n').slice(0,2).join(' ');err[k]=(err[k]||0)+1}g++}
console.log('Partien',g,'verschiedene Karten',used.size,'ohne Ende',lim,'Fehler',err);
