// ---------- Kartendaten ----------
const DB=new Map(),TOK=[],NAMES=[];
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9/]+/g,' ').trim();
const symbols=c=>[...c.matchAll(/\(([^)]*)\)|./g)].map(m=>m[1]??m[0]);
function parseCost(c){
  const r={g:0,pips:[],x:0,cmc:0};
  for(const s of symbols(c)){
    if(/^\d+$/.test(s)){r.g+=+s;r.cmc+=+s}
    else if(s==='X')r.x++;
    else{r.pips.push(s.replace(/[^WUBRGCP2]/g,'')||'C');r.cmc+=1}
  }
  return r;
}
function parseFx(s){const i=s.indexOf(':');let b=s.slice(i+1),m=0;if(b.startsWith('!!')){m=2;b=b.slice(2)}else if(b[0]==='!'){m=1;b=b.slice(1)}const [op,...a]=b.split(',');let t=s.slice(0,i);const o={tr:t,op,a,m};if(!/^[aLoyqG]/.test(t)&&!/^g[^l]/.test(t)||t==='y'){const q=t.match(/^([^=?~]*)(?:=([^?~]*))?(?:\?([^~]*))?(?:~(.*))?$/);o.tr=q[1];if(q[2]!=null)o.flt=q[2];if(q[3])o.cnd=q[3];if(q[4])o.pay=q[4]}else{const q=t.match(/^([^?~]*)(?:\?([^~]*))?(?:~(.*))?$/);o.tr=q[1];if(q[2])o.cnd=q[2];if(q[3])o.pay=q[3]}for(const k of[0,1])if((op==='O'||op==='ox')&&a[1]?.[0]==='{')a[1]=String(tokIx(a[1]));return o}
const pfxC=new Map(),pfx=s=>{if(!pfxC.has(s))pfxC.set(s,parseFx(s));return pfxC.get(s)};
function mkCard(l){
  const [n,cost='',t='',pt='',ci='',kw='',mana='',fx='',mode='',un='']=l.split('\t');
  const c={n:n.replace(/^>/,''),cost,t,ci,kw,mode,un:+un||0,c:parseCost(cost)};
  c.cmc=c.c.cmc;
  if(t.includes('Planeswalker'))c.loy=parseInt(pt)||3;
  else if(pt){const [a,b]=pt.split('/');c.p=a;c.q=b}
  if(mana){const [a,b,f]=mana.split(':');c.mana={c:a,n:b,f:f||''}}
  c.fx=fx?fx.split(';').map(parseFx):[];
  c.cr=t.includes('Creature');c.land=/\bLand\b/.test(t);c.inst=t.includes('Instant');c.sorc=t.includes('Sorcery');
  c.perm=!c.inst&&!c.sorc;c.qn=c.fx.find(f=>f.op==='qn')?.a[0];c.aT=c.fx.some(f=>f.op==='tdb');c.aP=c.fx.some(f=>f.tr==='pc'||f.tr==='pco');c.aM=c.fx.some(f=>f.op==='cm');c.aH=c.fx.some(f=>f.tr==='H'||f.tr==='Hc');c.aD=c.fx.some(f=>f.op==='sd');c.aL=c.fx.find(f=>f.op==='los')?.a[0];c.gd=c.fx.find(f=>f.op==='god')?.a;c.aN=c.fx.some(f=>f.tr==='N'&&(f.op==='N'||f.op==='bs'));c.aura=/\bAura\b/.test(t);c.eq=c.fx.some(f=>f.op==='at');
  for(const f of c.fx)if(f.tr==='N'&&f.op==='f')c.gy={k:f.a[0],cost:f.a[1],flt:f.a[2],cnt:+f.a[3]||1};
  c.sl=+(c.fx.find(f=>f.tr==='N'&&f.op==='z')?.a[0]||0);if(c.sl){c.z=Object.assign(Object.create(Object.getPrototypeOf(c)),c,{cr:false,land:true,t:t.replace('Creature','Land')})}c.leg=t.includes('Legendary');
  c.col=[...'WUBRG'].filter(x=>cost.includes(x)).join('');
  return c;
}
// Spielstein nach Beschreibung '{Name~p/q~Farben~Fähigkeiten~Typ' suchen oder anlegen
function tokIx(s){const[n,pt,col,kw,t]=s.slice(1).split('~'),S=x=>[...x].sort().join('');let k=TOK.findIndex(c=>pt?c.p+'/'+c.q===pt&&S(c.col)===S(col)&&S(c.kw)===S(kw)&&(c.n===n||c.t.endsWith('Creature '+n)):c.n===n);if(k<0){const c=mkCard([n,'',t||(pt?'Token Creature '+n:'Token Artifact '+n),pt,col,kw,'',TFX[n]||''].join('\t'));c.col=col;c.tok=true;k=TOK.push(c)-1}return k}
function loadDB(txt){
  const [a,b]=txt.split('\n===\n');let last=null;loadTok(b);
  for(const l of a.split('\n')){
    const c=mkCard(l);
    if(l[0]==='>'){if(last){last.back=c;c.front=last;const k=norm(c.n);if(!DB.has(k))DB.set(k,last)}continue}
    last=c;DB.set(norm(c.n),c);NAMES.push(c.n);
  }
}
const PIL='N:cwp,2',TFX={Pilot:PIL,Pest:'dS:H,1',Lander:'a2|Ts:R,1,b',Mechtitan:'lv:rx','Emblem Elspeth':'N:N,,2,2,F,',Blood:'a1|Ts&D!1:D,1,Y',Clue:'a2|s:D,1,Y',Food:'a2|Ts:H,3',Junk:'a|Ts:im,1',Map:'a1|Ts:ep'};
function loadTok(b){
  for(const l of b.split('\n')){
    const [n,col,t,pt,kw,mana]=l.split('\t'),c=mkCard([n,'',t,pt||'',col,kw||'',mana||'',TFX[n]||''].join('\t'));c.col=col;c.tok=true;TOK.push(c);
  }
}
const find=n=>DB.get(norm(n))||DB.get(norm(n.split('//')[0]))||DB.get(norm(n.split('/')[0]));

// ---------- Decklisten ----------
function suggest(n){
  const a=norm(n),A=new Set(),bi=s=>{const r=[];for(let i=0;i<s.length-1;i++)r.push(s.slice(i,i+2));return r};
  bi(a).forEach(x=>A.add(x));let best=null,bs=.55;
  for(const m of NAMES){const b=norm(m);if(Math.abs(b.length-a.length)>6)continue;const B=bi(b);let h=0;for(const x of B)if(A.has(x))h++;const s=2*h/(A.size+B.length);if(s>bs){bs=s;best=m}}
  return best;
}
function parseDeck(txt){
  const d={cards:[],unknown:[],cmd:[],n:0};let sec='main';
  for(let l of txt.split(/\r?\n/)){
    l=l.trim();if(!l)continue;
    const h=l.replace(/^[\/#\s]+/,'').replace(/[:\s]*(\(\d+\))?[:\s]*$/,'').toLowerCase();
    if(/^(commander|kommandeur|commanders)$/.test(h)){sec='cmd';continue}
    if(/^(sideboard|maybeboard|considering|tokens?)$/.test(h)){sec='skip';continue}
    if(/^(deck|main|mainboard|creatures?|lands?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|kreaturen|länder|about|name .*|spontanzauber|hexereien|artefakte|verzauberungen|battles?|ramp|draw|removal)$/.test(h)){sec='main';continue}
    if(/^(\/\/|#)/.test(l))continue;
    if(/^SB:/i.test(l)||sec==='skip')continue;
    const m=l.match(/^(?:(\d+)\s*x?\s+)?(.+)$/i);let q=+(m[1]||1),n=m[2],isC=sec==='cmd'||/\*CMDR\*|\[Commander/i.test(n);
    n=n.replace(/\*[^*]*\*/g,'').replace(/\^.*$/,'').replace(/\[[^\]]*\]/g,'').replace(/\s+#.*$/,'').trim();
    let c=find(n);
    if(!c){n=n.replace(/\s+\([^)]*\).*$/,'').trim();c=find(n)}
    if(!c){d.unknown.push({n,q});continue}
    if(isC){d.cmd.push(c.n);d.n+=q;continue}
    d.cards.push([c.n,q]);d.n+=q;
  }
  const can=c=>c&&((c.leg&&c.cr)||c.kw.includes('!'));
  d.can=[...new Set([...d.cmd,...d.cards.map(x=>x[0])])].filter(n=>can(find(n)));
  if(!d.cmd.length&&d.can.length){
    const ci=new Set(d.cards.flatMap(([n])=>[...find(n).ci])),first=d.cards[0]?.[0],lastC=d.cards.at(-1)?.[0];
    const fit=d.can.filter(n=>[...ci].every(x=>find(n).ci.includes(x)));
    const pick=fit.includes(first)?first:fit.includes(lastC)?lastC:fit[0]||d.can[0];
    setCmd(d,pick);
  }
  return d;
}
function setCmd(d,n){
  for(const c of d.cmd)d.cards.unshift([c,1]);
  d.cmd=n?[n]:[];
  const i=d.cards.findIndex(x=>x[0]===n);
  if(i>=0){if(d.cards[i][1]>1)d.cards[i][1]--;else d.cards.splice(i,1)}
}

// ---------- Zustand ----------
let G=null,RND=Math.random;
const rnd=()=>RND(),pick=a=>a[Math.floor(rnd()*a.length)];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const crv=c=>c.av||(c.av=Object.assign({},c,{cr:true,t:/Creature/.test(c.t)?c.t:c.t+(c.t.includes('Artifact')?'':' Artifact')+' Creature'+(c.p==null?' Construct':''),p:c.p??'4',q:c.q??'4'}));
const anC=new Map(),anv=(c,s)=>{const k=c.n+'|'+s;if(!anC.has(k)){const[p,q,kw,t]=s.split('~');anC.set(k,Object.assign({},c,{cr:true,p,q,kw:c.kw+kw,t:c.t+(c.cr?'':' Creature')+(t?' '+t:'')}))}return anC.get(k)};
const noC=new Map(),nocv=c=>{if(!noC.has(c))noC.set(c,Object.assign({},c,{cr:false,p:null,q:null,t:(c.leg?'Legendary ':'')+'Artifact',mana:{c:'U',n:'1',f:''}}));return noC.get(c)};
const card=i=>i.noc?nocv(card0(i)):i.an?anv(card0(i),i.an):i.ac?crv(card0(i)):card0(i);
const KC=new Map(),dbk=k=>{let c=KC.get(k);if(!c){c=DB.get(norm(k));if(c)KC.set(k,c)}return c};DB.set=function(k,v){KC.clear();return Map.prototype.set.call(this,k,v)};DB.clear=function(){KC.clear();return Map.prototype.clear.call(this)};
// besondere Zustände: m = Imprisoned in the Moon, b = beide Räume offen, g = Gott ohne genug Hingabe, v = Kopie als Fahrzeug
const vrC=new Map(),MOON=()=>vrC.get('moon')||(vrC.set('moon',mkCard(['Mondgefängnis','','Land','','','','C:1:'].join('\t'))),vrC.get('moon'));
function cardV(i){if(i.vr==='m')return MOON();const b=card0({...i,vr:null}),k=i.vr+'|'+b.n+'|'+(i.f||0);let c=vrC.get(k);if(c&&c.src===b)return c;
  if(i.vr==='b'){const o=b.back||b.front;c=Object.assign({},b,{n:(b.back?b.n+' // '+o.n:o.n+' // '+b.n),fx:b.back?[...b.fx,...o.fx]:[...o.fx,...b.fx]})}
  else if(i.vr==='g')c=Object.assign({},b,{cr:false,t:b.t.replace('Creature ','')});
  else c=Object.assign({},b,{cr:false,leg:b.leg,t:(b.leg?'Legendary ':'')+'Artifact Vehicle',fx:[...b.fx,parseFx('a|:cw,3')]});
  c.av=null;c.src=b;vrC.set(k,c);return c}
const card0=i=>i.vr?cardV(i):i.sl>0?dbk(i.k).z:i.t!=null?TOK[i.t]:i.t2!=null?TOK[i.t2]:i.cu?CUSTOM(i):(i.f&&dbk(i.k).back)||dbk(i.k);
const CUSTOM=i=>mkCard([i.cu.n,'','Token Creature '+i.cu.n,i.cu.pt,'',i.cu.kw||''].join('\t'));
const CT={0:6,1:4.2,2:2.9};
const THR={0:6.2,1:4.8,2:3.4};
const log=(p,s,k)=>{G.lc=(G.lc||0)+1;G.log.push({p,s,k,r:G.round,n:G.lc});if(G.log.length>700)G.log.shift()};
const mk=(k,o)=>({id:G.nid++,k,o,c:o});
function newGame(decks,opts){
  G={round:0,active:-1,players:[],stack:[],tasks:[],prompts:[],log:[],nid:1,opts,cb:null,over:null,st:{ctr:0,rem:0,wipe:0,dmg:0}};
  decks.forEach((d,i)=>{
    const p={i,name:d.name,ai:d.ai,sm:d.sm,life:40,lib:[],hand:[],bf:[],gy:[],ex:[],cmd:[],tax:{},cd:{},land:0,pool:{},dead:false,tr:[],mull:0};
    G.players.push(p);
    for(const [n,q] of d.deck.cards)for(let j=0;j<q;j++)p.lib.push(mk(n,i));
    for(const n of d.deck.cmd){const c=mk(n,i);c.cmd=1;p.cmd.push(c)}
    {const m={};for(const c of p.lib){const x=card(c);if(x.cr)for(const t of(x.t.split('Creature ')[1]||'').split(' '))if(t&&!/Human/.test(t))m[t]=(m[t]||0)+1}p.typ=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'Human'}
    {const m={};for(const c of[...p.lib,...p.cmd])for(const x of card(c).col)if(card(c).cr)m[x]=(m[x]||0)+1;p.mcol=Object.entries(m).sort((a,b)=>b[1]-a[1])[0]?.[0]||'W'}
    p.ctl=p.lib.filter(c=>card(c).fx.some(f=>f.op==='C')).length;p.rea=Math.min(.35,[...p.lib,...p.cmd].filter(c=>card(c).fx.some(f=>f.op==='J'||f.op==='zg')).length*.035);
    shuffle(p.lib);p.hand=p.lib.splice(0,7);
  });
  for(const p of G.players)if(p.ai){
    for(let m=0;m<(opts.mull==='free'?6:3);m++){const l=p.hand.filter(c=>card(c).land).length;if(smart(p)?kiMull(p.hand):l>=2&&l<=5)break;p.lib.push(...p.hand);shuffle(p.lib);p.hand=p.lib.splice(0,7);p.mull=m+1}
    if(opts.mull!=='free')for(let k=1;k<p.mull;k++){const w=worst(p);p.lib.push(...p.hand.splice(p.hand.indexOf(w),1))}
  }
  for(const p of G.players)if(p.cmd.some(c=>c.k==='The Noble Serpent'))for(let k=4;k-->0;)p.gy.push(p.lib.shift());
  G.start=opts.start==='me'?0:Math.floor(rnd()*G.players.length);
  if(G.players.some(p=>!p.ai))G.prompts.push({t:'mull'});
  G.tasks=[{t:'turn',p:G.start}];
  log(-1,`${G.players[G.start].name} ${G.players[G.start].ai?'beginnt':'beginnst'}.`);
  return G;
}
const alive=()=>G.players.filter(p=>!p.dead),foes=p=>alive().filter(q=>q!==p);
const all=()=>G.players.flatMap(p=>p.em?.length?[...p.bf,...p.em]:p.bf);
const byId=id=>{if(id==null)return;for(const p of G.players)for(const c of p.bf)if(c.id===id)return c};
let AC=null,ATC=null,ANC=null; // Zwischenspeicher, solange sich am Feld nichts ändert
function pure(f){if(AC)return f();const A=all();AC=A.filter(i=>card(i).aN);ANC=new Map();if(G.at){ATC=new Map();for(const s of A)if(s.at!=null)ATC.has(s.at)?ATC.get(s.at).push(s):ATC.set(s.at,[s])}try{return f()}finally{AC=ATC=ANC=null}}
function where(id){for(const p of G.players)for(const z of['bf','hand','gy','ex','lib','cmd']){const i=p[z].findIndex(c=>c.id===id);if(i>=0)return{p,z,i,c:p[z][i]}}return null}
const CW={White:'W',Blue:'U',Black:'B',Red:'R',Green:'G'};
const isT=(c,w)=>CW[w]?c.col.includes(CW[w]):w==='Legendary'?c.leg:w==='Creature'?c.cr:w==='Permanent'?true:c.t.split(' ').includes(w)||(w[0]==='C'&&c.t.includes(w));
function atts(i){return ATC?ATC.get(i.id)||[]:G.at?all().filter(s=>s.at===i.id):[]}
function anthems(i){if(ANC){let r=ANC.get(i.id);if(!r)ANC.set(i.id,r=anthems0(i));return r}return anthems0(i)}
function anthems0(i){
  const c=card(i),r={p:0,q:0,k:''},NC=!c.cr;if(NC&&!i.kw&&!(AC||all()).some(s=>card(s).aN&&s.c===i.c))return r;const P=G.players[i.c];
  for(const s of AC||all()){if(!card(s).aN)continue;if(s.c===i.c)for(const f of card(s).fx)if(f.op==='bs'&&costHit(c,f.a[0],P,i)){r.b=[+f.a[1],+f.a[2]];r.k+=f.a[3]||''}for(const f of card(s).fx)if(f.tr==='N'&&f.op==='N'&&(s.c===i.c||f.a[5]==='A')){
    const [w,p,q,k,o]=f.a;if(o&&s.id===i.id)continue;if(f.cnd&&!cond(f.cnd,G.players[s.c],s))continue;if(NC&&!/Artifact|perm|Enchantment|Vehicle|Treasure|Planeswalker/.test(w||''))continue;if(w&&!costHit(c,w,P,i))continue;
    const v=x=>x[0]==='-'?-(num(x.slice(1),P,s)||0):num(x,P,s)||0;r.p+=v(p);r.q+=v(q);r.k+=k||''}}
  for(const f of c.fx)if(f.tr==='N'&&f.op==='B'&&(!f.cnd||cond(f.cnd,P,i))){const v=x=>x[0]==='-'?-(num(x.slice(1),P,i)||0):num(x,P,i)||0;r.p+=v(f.a[0]);r.q+=v(f.a[1]);r.k+=f.a[2]||''}
  for(const s of atts(i))if(card(s).t.includes('Treasure')&&stat(G.players[s.c],'gem').length)r.p+=2;
  for(const s of atts(i))for(const f of card(s).fx)if(f.op==='A'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[s.c],s))){const v=x=>x[0]==='-'?-(num(x.slice(1),G.players[s.c],s)||0):num(x,G.players[s.c],s)||0;r.p+=v(f.a[0]);r.q+=v(f.a[1]);r.k+=f.a[2]||'';r.f=(r.f||'')+(f.a[3]||'')}
  return r;
}
const locked=(i,k)=>!!G.at&&(anthems(i).f||'').includes(k);
// Bedingungen einzelner Karten
function cond(c,p,s,it){
  if(c[0]==='>')c=c.slice(1);if(c.includes('&'))return c.split('&').every(x=>cond(x,p,s,it));if(c[0]==='^')return!cond(c.slice(1),p,s,it);const more=(f)=>{const d=G.players[it?.def??it?.xc??-1];return!!d&&alive().every(q=>q===d||f(d)>f(q))};
  const a=c.split('!');switch(a[0]){
    case'ctl':return p.bf.filter(i=>fit(i,a[1],p)).length>=+a[2];
    case'evo':{const u=it?.subj;return!!u&&(u.p>pow(s)||u.q>tou(s))}case'o1':if(s.oc===G.turns)return false;{const b=byId(s.id);if(b)b.oc=G.turns;s.oc=G.turns}return true;
    case'lt':return foes(p).some(q=>lands(q)>lands(p));case'nl':return!p.lost;case'mon':return G.mon===p.i;case'nmon':return G.mon!==p.i;
    case'gy7':return p.gy.length>=7;case'ngy7':return p.gy.length<7;case'l47':return p.life>=47;case'ml':return(cxo(it).ml||[]).map(id=>where(id)?.c).filter(i=>i&&fit(i,a[1],p)).length>=+(a[2]||1);case'did':return!!cxo(it).did;case'dz':return(cxo(it).dc||[]).some(d=>d.t.includes(a[1]));case'gyn':return p.gy.length>=+a[1];case'del':return new Set(p.gy.flatMap(i=>card(i).t.split(' ').filter(x=>/^(Artifact|Battle|Creature|Enchantment|Instant|Kindred|Land|Planeswalker|Sorcery)$/.test(x)))).size>=4;
    case'g3':return(p.gained||0)>=3;case'dh':return more(q=>q.hand.length);case'dl':return more(lands);case'df':return more(q=>q.life);case'noc':return!all().some(i=>card(i).cr);case'mld':return!s.f&&s.o===p.i&&p.bf.some(i=>i.k===a[1].replace(/‚/g,',')&&i.o===p.i);case'mat':{const A=(G.cb?.atks||[]).map(x=>byId(x.id)).filter(Boolean);return A.some(i=>i.id===s.id)&&A.some(i=>i.k===a[1].replace(/‚/g,',')&&i.c===p.i)}case'fgy':return(byId(s.id)||s).ff==='gy';case'kik':return!!it?.kick;case'cst':return it?.from!=null;case'nh':return it?.fz!=='hand';case'mp':return G.active===p.i&&!G.cb;
    case'fn':return G.players[it?.subj?.c]?.ns===1;case'my':return G.active===p.i;case'xl':return lands(G.players[it?.subj?.c??p.i])>lands(p);case'isc':return(p.isc||0)>=+a[1];case'slv':return!!(byId(s.id)||s).slv;case'lv':return((byId(s.id)||s).lv||1)>=+a[1];case'die':return(G.died||0)>0;case'exd':return(G.exd||[]).some(c=>c!==p.i);case'cmd':return hasCmd(p);case'dth':{const d=G.players[it?.def??-1];return!!d&&alive().every(q=>q.life<=d.life)}
    case'att':return s.at!=null;case'amt':return(it?.amt||0)>=+a[1];case'atm':return(G.cb?.atks||[]).filter(x=>byId(x.id)?.c===p.i).length>=+a[1];case'atf':return(G.cb?.atks||[]).some(x=>{const i=byId(x.id);return i&&i.c===p.i&&fit(i,a[1],p)});case'tgf':{const i=byId(cxo(it).tg?.id);return!!i&&fit(i,a[1],p)}case'tgt':return(cxo(it).tg?.t||'').includes(a[1]);case'dml':{const d=G.players[it?.def??-1];return!!d&&lands(d)>lands(p)}
    case'cov':return new Set(p.bf.filter(i=>card(i).cr).map(pow)).size>=3;case'sp0':return!p.sp;case'gyc':return p.gy.filter(i=>fit(i,a[1],p)).length>=+a[2];case'dsc':return p.dsc===G.turns;case'fex':return it?.fz==='ex';case'tpa':return(byId(s.id)||s).tpa===G.an;case'd7':return foes(p).some(q=>(q.lost||0)>=7);case'oll':return foes(p).some(q=>q.lost>0);case'hle':return p.hand.length<=+a[1];case'cbl':if(p.bf.length>=10)p.cbl=1;return!!p.cbl;case'tct':return!!p.lib[0]&&card(p.lib[0]).cr&&fit(p.lib[0],'@',p);case'asc2':return(byId(s.id)||s).mgn===+a[1];case'c1':return cnt(byId(s.id)||s,'p1')>=+a[1];case'cn':return cnt(byId(s.id)||s,a[1])>=+(a[2]||1);case'cs':return allC(byId(s.id)||s)>=+(a[1]||1);case'hc':return(it?.subj?.cc||0)>0;case'hp1':return(it?.subj?.p1c||0)>0;case'x':return(it?.x||0)>=+a[1];case'sad':return(byId(s.id)||s).sad===G.turns;case'pf':return!!it?.first;case'ev':return!!it?.evk;case'fh':return it?.from==='hand';case'trn':return(G.cb?.atks||[]).some(x=>x.id!==s.id&&byId(x.id)?.c===p.i&&pow(byId(x.id))>pow(byId(s.id)||s));case'mk':return(p.pm?.[a[1]]||0)>=+a[2];case'ut':{const i=byId(s.id);return!!i&&!i.tap}case'al':return G.cb?.atks.length===1;case'hl':{const h=byId(s.at);return!!h&&card(h).leg}case'hh':{const h=byId(s.at);return!!h&&card(h).t.includes('Human')}case'hu':{const h=byId(s.at);return!!h&&!h.tap}case'tcr':return!!p.lib[0]&&card(p.lib[0]).cr;case'qc':return((byId(s.id)||s).qc||0)>=+a[1];case'fly':return!!it?.subj&&!!byId(it.subj.id)&&has(byId(it.subj.id),'F');case'zh':return!!p.zh;}
  return true;
}
const lands=p=>p.bf.filter(i=>card(i).land).length;
const star=(v,i)=>{if(/^-?\d+$/.test(v))return +v;const f=card(i).fx.find(f=>f.tr==='N'&&f.op==='p');if(f)return (num(f.a[0],G.players[i.c],i)||0)+(parseInt(v)||0);return (i.star??Math.max(1,card(i).cmc))+(parseInt(v)||0)};
const pow=i=>{const c=card(i);if(!c.cr)return 0;const A=anthems(i);return Math.max(0,(A.b?A.b[0]:i.bp??star(c.p,i))+(i.p1||0)+(i.mp||0)+A.p)};
const tou=i=>{const c=card(i);if(!c.cr)return 0;const A=anthems(i);return(A.b?A.b[1]:i.bq??star(c.q,i))+(i.p1||0)+(i.mq||0)+A.q};
const has=(i,k)=>!(i.nul===G.turns&&k!=='j')&&!(G.los&&k in G.los&&G.los[k].some(o=>o!==i.c))&&!(k==='X'&&G.nohx!=null&&i.c!==G.nohx)&&hasK(i,k);
const hasK=(i,k)=>card(i).kw.includes(k)||(i.kx||'').includes(k)||!!i.ct&&i.ct[k]>0||(i.kw||'').includes(k)||anthems(i).k.includes(k);
const tl=c=>(c.cr?'c':'')+(c.t.includes('Artifact')?'a':'')+(c.t.includes('Enchantment')?'e':'')+(c.loy!=null?'p':'')+(c.land?'l':'');
const matches=(i,ts)=>[...tl(card(i))].some(x=>ts.includes(x))&&!(card(i).land&&!ts.includes('l'));
function num(s,p,it){
  if(s==null||s==='')return 1;if(/^\d+$/.test(s))return +s;
  const m=s.match(/^(.*?)([*+])(-?[\d.]+)$/);if(m){const b=num(m[1],p,it);return b==null?null:m[2]==='*'?Math.floor(b*m[3]):Math.max(0,b+ +m[3])}
  const u=it?.subj;
  switch(s){case'x':return it?.x??null;case'ms':return it?.ms??null;case'@':return it?.amt??null;case'tp':return u?.p??null;case'tt':return u?.q??null;case'tm':return u?.mv??null;
    case'sp':return it?.sac?.p??null;case'st':return it?.sac?.q??null;case'sm':return it?.sac?.mv??null;case'ang':return it?.sac?(it.sac.ang?it.sac.q:1):null;
    case'Tp':return cxo(it).tg?.p??null;case'Tt':return cxo(it).tg?.q??null;case'Tm':return cxo(it).tg?.mv??null;case'lg':return p.gained||0;case'o2d':return foes(p).filter(q=>(q.dw||0)>=2).length;case'o2l':return foes(p).filter(q=>(q.le||0)>=2).length;case'gp':return Math.max(0,...p.bf.filter(i=>card(i).cr).map(pow));case'gpn':return Math.max(0,...p.bf.filter(i=>card(i).cr&&!card(i).t.includes('Human')).map(pow));case'gpa':return Math.max(0,...(G.cb?.atks||[]).filter(a=>a.id!==it?.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i).map(pow));case'oat':return(G.cb?.atks||[]).filter(a=>a.id!==it?.id&&byId(a.id)?.c===p.i).length;case'mxd':return G.mxd||0;case'isc':return p.isc||0;case'qc':return(it?.id!=null&&byId(it.id)?.qc)||0;case'cv':return Math.min(3,new Set(sources({...p,bf:p.bf.map(i=>({...i,tap:0}))}).flatMap(s=>s.c.length<5?[...s.c]:['W','U','B'])).size);case'eau':return(it?.au||[]).filter(c=>c===p.i).length;case'kk':return it?.kick||0;
    case'sid':return it?.id??0;case'op':{const i=it?.id!=null&&byId(it.id);return i?pow(i):null}case'dn':return G.died||0;case'hn':return p.hand.length;case'fo':return foes(p).length;case'sc':return p.sp||0;case'sa':return G.players.reduce((a,q)=>a+(q.sp||0),0);case'nh':return p.hand.length;case'oll':return foes(p).reduce((a,q)=>a+(q.lost||0),0);case'atn':return(G.cb?.atks||[]).filter(a=>byId(a.id)?.c===p.i).length;case'shr':{const S=u&&byId(u.id);if(!S)return 0;const T=x=>(card(x).t.split('Creature ')[1]||'').split(' ').filter(Boolean),A=T(S);return(G.cb?.atks||[]).filter(a=>a.id!==S.id).map(a=>byId(a.id)).filter(i=>i&&i.c===p.i&&T(i).some(t=>A.includes(t))).length}case'wk':return cxo(it).wk||0;case'mho':return Math.max(0,...foes(p).map(q=>q.hand.length));case'mxl':return Math.max(0,...foes(p).map(q=>q.lost||0));case'hdf':return Math.max(0,...foes(p).map(q=>q.hand.length-p.hand.length));case'otl':return foes(p).reduce((a,q)=>a+q.bf.filter(i=>card(i).land&&i.tap).length,0);case'cct':return Object.values(p.tax||{}).reduce((a,b)=>a+b/2,0);case'c1':return cnt(byId(it?.id)||it,'p1');case'cs':return allC(byId(it?.id)||it);case'tc':return u?.p1c??null;case'tca':return u?.cc??null;case'tcn':return p.bf.reduce((a,i)=>a+(card(i).cr?cnt(i,'p1'):0),0);case'net':return p.bf.filter(i=>card(i).cr&&!isTok(i)&&i.ent===G.turns).length;case'po':return foes(p).reduce((a,q)=>a+(q.pm?.poison||0),0);case'pen':return p.pm?.energy||0;case'pex':return p.pm?.experience||0}if(s.startsWith('c:'))return cnt(byId(it?.id)||it,s.slice(2))
  ;if(s[0]==='v'){let n=0;for(const i of p.bf){for(const x of symbols(card(i).cost))if([...s.slice(1)].some(k=>x.includes(k)))n++;for(const f of card(i).fx)if(f.op==='dvp')n++}return n}
  if(s[0]==='n')return p.bf.filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='a')return all().filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='g')return p.gy.filter(i=>fit(i,s.slice(1),p)).length;
  if(s[0]==='h')return Math.max(0,...p.bf.filter(i=>fit(i,s.slice(1),p)).map(i=>card(i).cmc));
  if(s[0]==='M')return p.bf.filter(i=>fit(i,s.slice(1),p)).reduce((a,i)=>a+card(i).cmc,0);
  return null;
}
// ---------- Marken ----------
// p1 = +1/+1-Marken (negativ: −1/−1), loy = Loyalität, lo = Kapitel, qc = eigene Marken der Karte, ct = alle übrigen nach Namen (stun, shield, finality, charge …; einzelne Buchstaben = Fähigkeitsmarken)
const kq=(i,k)=>k.length>2&&card(i).qn===k?'qc':k; // eigene Markenart der Karte (Ladung, Sporen …)
const cnt=(i,k)=>!i?0:(k=kq(i,k),0)||k==='p1'?Math.max(0,i.p1||0):k==='m1'?Math.max(0,-(i.p1||0)):k==='loy'||k==='lo'||k==='qc'?i[k]||0:i.ct?.[k]||0;
const allC=i=>{if(!i)return 0;let n=Math.abs(i.p1||0)+(i.qc||0)+(i.lo||0)+(i.loy||0)+(i.sl>0?i.sl:0)+(i.age||0);if(i.ct)for(const k in i.ct)n+=i.ct[k]>0?i.ct[k]:0;return n};
const modif=i=>allC(i)-(i.loy||0)>0||atts(i).some(s=>card(s).eq||card(s).aura&&s.c===i.c);
// Ersatzeffekte wie Hardened Scales (+1) oder Doubling Season (x2)
function ctMore(i,k,n){if(n<=0)return n;const P=G.players[i.c];let a=0,m=1;for(const s of P.bf)if(card(s).aM)for(const f of card(s).fx)if(f.op==='cm'&&f.tr==='N'&&(f.a[2]?f.a[2]==='*'||f.a[2]===k:k==='p1')&&fit(i,f.a[0],P)&&(!f.cnd||cond(f.cnd,P,s))){if(f.a[1][0]==='x')m*=+f.a[1].slice(1);else a+=+f.a[1]}n=(n+a)*m;for(const q of foes(P))if(q.bf.some(s=>card(s).fx.some(f=>f.op==='chf')))n=Math.floor(n/2);return n}
function rawC(i,k,n){k=kq(i,k);if(k==='p1')i.p1=(i.p1||0)+n;else if(k==='m1')i.p1=(i.p1||0)-n;else if(k==='loy'||k==='lo'||k==='qc')i[k]=Math.max(0,(i[k]||0)+n);else{const c=i.ct={...i.ct};c[k]=Math.max(0,(c[k]||0)+n);if(!c[k])delete c[k];if(!Object.keys(c).length)delete i.ct}}
// Marken legen: mit Ersatzeffekten und Auslösern. Liefert, wie viele es wurden
function put(i,k,n){if(!i||!n||n<0)return 0;n=ctMore(i,k,n);rawC(i,k,n);if(k==='p1')ctEv(i,n);return n}
function take(i,k,n){if(i)rawC(i,k,-n)}
function ctEv(i,n){if((G.ced||0)>6||!byId(i.id))return;G.ced=(G.ced||0)+1;const first=i.pt!==G.turns;i.pt=G.turns;const P=G.players[i.c];let u=null;for(const s of[...P.bf]){if(!s.gx&&!card(s).aP)continue;const L=[...fl(s,'pc'),...(s.id!==i.id?fl(s,'pco'):[])].filter(f=>fit(i,f.flt,P));if(L.length&&where(s.id)?.z==='bf')queue(P,s,L,{subj:u??=info(i),amt:n,first})}G.ced--}
// Marken, mit denen etwas ins Spiel kommt
function entC(n,p,x,cast){const c=card(n);let b=0;for(const f of c.fx)if(f.tr==='N'&&f.op==='e'&&(!f.cnd||cond(f.cnd,p,n,{x,from:cast?.from??null,fz:cast?.from,kick:cast?.kick}))){const k=f.a[1]||'p1',v=num(f.a[0],p,{x,id:n.id,kick:cast?.kick,ms:cast?.ms??0})??(p.ai?2:0);if(k==='p1')b+=v;else if(v>0)rawC(n,k,ctMore(n,k,v))}
  if(c.cr||b)for(const s of p.bf)if(s.id!==n.id)for(const f of card(s).fx)if(f.tr==='N'&&f.op==='xe'&&fit(n,f.a[0],p)&&!(f.a[3]==='c'&&!cast)&&(!f.cnd||cond(f.cnd,p,s)))b+=num(f.a[1],p,{id:s.id})||0;
  if(b>0){b=ctMore(n,'p1',b);n.p1=(n.p1||0)+b;n.pe=b}n.ent=G.turns}
const marks=p=>p.pm||(p.pm={});
function putP(q,k,n,why){if(q.dead||n<=0)return;const m=marks(q);m[k]=(m[k]||0)+n;log(q.i,`${q.ai?q.name+' erhält':'Du erhältst'} ${n}× ${({poison:'Gift',energy:'Energie',experience:'Erfahrung'})[k]||k}${k==='poison'?` (${m[k]} von 10)`:` (jetzt ${m[k]})`}.`,k==='poison'&&!q.i?'bad':'q');if(k==='poison'&&m[k]>=10)lose(q,'10 Giftmarken')}
const unt=i=>{if(!i.tap)return;if(cnt(i,'stun')){take(i,'stun',1);log(i.c,`${card(i).n}: Eine Betäubungsmarke weniger statt zu enttappen.`,'q')}else i.tap=0};
// beliebige Marken als Kosten: zuerst, was am wenigsten wehtut
const anyPick=(p,o,self)=>p.bf.filter(i=>allC(i)-(i.loy||0)-(i.lo||0)>0&&(!o||i.id!==self&&card(i).cr)).sort((a,b)=>(cnt(b,'m1')+cnt(b,'stun')-cnt(a,'m1')-cnt(a,'stun'))||(b.qc||0)-(a.qc||0)||val(a)-val(b));
const anyKind=i=>cnt(i,'m1')?'m1':cnt(i,'stun')?'stun':i.qc?'qc':Object.keys(i.ct||{})[0]||(i.p1>0?'p1':null);
const info=i=>({...(i.p1||i.ct?{cl:[...(i.p1>0?[['p1',i.p1]]:i.p1<0?[['m1',-i.p1]]:[]),...Object.entries(i.ct||{})]}:{}),p1c:cnt(i,'p1'),cc:allC(i)-(i.loy||0),id:i.id,c:i.c,n:card(i).n,p:pow(i),q:tou(i),mv:card(i).cmc,ang:card(i).t.includes('Angel'),t:card(i).t});
const numAI=(s,p,it)=>num(s,p,it)??2;

// ---------- Mana ----------
function sources(p){
  const r=[],st=all().flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='l'&&(f.a[1]==='A'||s.c===p.i))),ex=p.bf.flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op==='g'));
  const ln=p.bf.some(s=>card(s).fx.some(f=>f.op==='ln'));const LC={Plains:'W',Island:'U',Swamp:'B',Mountain:'R',Forest:'G'};
  const gmL=stat(p,'gm');for(const i of p.bf){const c=card(i);let m=c.mana;if(!m&&gmL.length&&c.cr){const g=gmL.find(({f})=>fit(i,f.a[0],p));if(g)m={c:g.f.a[1],n:'1',f:''}}const add=c.land?[...new Set(st.map(f=>f.a[0]))]:[];
    if(ln&&c.land)m={c:'WUBRG',n:m?.n||'1',f:m?.f||''};if(atts(i).some(s=>card(s).fx.some(f=>f.op==='isw')))m={c:'B',n:m?.n||'1',f:''};if(add.length)m={c:[...new Set((m?.c||'')+add.map(t=>LC[t]).join(''))].join(''),n:m?.n||'1',f:m?.f||''};
    if(!m||i.tap||(c.cr&&i.sick&&!has(i,'H')))continue;
    const mq=c.fx.find(f=>f.op==='mq');if(mq&&!cond(mq.a[0],p,i)){if(!mq.a[1])continue;m={...m,c:mq.a[1]}}
    let n;const x=m.n.match(/^(.*?)-(\d+)$/);let bon=0,fee=0,full=0,pl='';
    if(m.f.includes('h'))m={...m,c:p.mcol};if(c.t.includes('Treasure')&&stat(p,'gsp').length)m={...m,n:'2'};
    for(const f of ex)if(c.land&&(!f.a[0]||c.t.includes(f.a[0])||add.includes(f.a[0])))bon++;
    let cc=m.c;if(x){const own=(m.f.match(/[WUBRGC]/g)||[]).join('');pl=[...new Set(own+add.map(t=>LC[t]).join(''))].join('');cc=(c.mana?.c||m.c);if(own==='C')cc=cc.replace('C','')||'C';full=num(x[1],p,{id:i.id})||0;fee=+x[2];if(full+bon<=fee&&pl)fee=full=0;else if(full<1)continue;n=fee?full:1;if(!fee)cc=pl}else n=num(m.n,p,{id:i.id})??(p.ai?2:1);
    n+=bon;if(c.land)for(const a of atts(i))for(const f of card(a).fx)if(f.op==='xm'){n++;cc=[...new Set(cc+f.a[0])].join('')}
    if(n<1)continue;
    if(p.ht&&c.land&&c.t.includes('Island')){n+=p.ht;cc=[...new Set(cc+'U')].join('')}if(m.f.includes('o')){const O=[...new Set(foes(p).flatMap(q=>q.bf.filter(x=>card(x).land)).flatMap(x=>[...(card(x).mana?.c||'')]))].join('');if(!O)continue;cc=O}r.push({i,c:cc,n,s:m.f.includes('s'),d:m.f.includes('d'),...(fee?{fee,pl,pn:1+bon}:{})})}
  return r.sort((a,b)=>a.s-b.s||(a.d||0)-(b.d||0)||a.c.length-b.c.length||a.n-b.n);
}
const avail=p=>{const S=sources(p);let a=S.reduce((a,s)=>a+(s.fee?0:s.n),0)+Object.values(p.pool).reduce((a,b)=>a+b,0);for(const s of S.filter(s=>s.fee).sort((x,y)=>y.n-x.n))if(a>=s.fee&&s.n-s.fee>(s.pl?s.pn:0))a+=s.n-s.fee;else if(s.pl)a+=s.pn;return a};
const fits=(pip,c)=>[...pip].some(x=>x==='P'||x==='2'||c.includes(x));
// liefert Plan {tap:[ids],pool,life} oder null
function planPay(p,cost,extra=0,x=0){
  const S=sources(p),F=S.filter(s=>s.fee).sort((a,b)=>b.n-a.n),g=Math.max(0,cost.g+extra+cost.x*x);if(!F.length)return planP(p,cost.pips,g,S);
  const N=S.filter(s=>!s.fee),pl=L=>L.filter(s=>s.pl).map(s=>({...s,n:s.pn,c:s.pl})),ok=planP(p,cost.pips,g,N)||planP(p,cost.pips,g,[...N,...pl(F)]);if(ok)return ok;
  for(let k=1;k<=F.length;k++){const r=planP(p,cost.pips,g,[...N,...pl(F.slice(k))],F.slice(0,k));if(r)return r}return null}
// act = Länder wie Cabal Coffers, deren Kosten vorher bezahlt werden
function planP(p,pips0,g,src,act=[]){
  const pool={...p.pool},use=[];let life=0;const left=src.map(s=>s.n);
  const pips=[...pips0].sort((a,b)=>a.length-b.length);
  const pip1=pip=>{
    const pk=Object.keys(pool).filter(k=>pool[k]>0&&[...pip].some(q=>k.includes(q))).sort((a,b)=>a.length-b.length)[0];if(pk){pool[pk]--;return true}
    for(let j=0;j<src.length;j++)if(left[j]>0&&[...pip].some(k=>src[j].c.includes(k))){left[j]--;if(!use.includes(j))use.push(j);if(src[j].d&&!/C/.test(pip))life++;return true}
    if(pip.includes('P')&&p.life>6){life+=2;return true}return false};
  const gen=g=>{
    for(const j of use)while(g>0&&left[j]>0){left[j]--;g--}
    for(const k of Object.keys(pool).sort((a,b)=>(a!=='C')-(b!=='C')||a.length-b.length))while(g>0&&pool[k]>0){pool[k]--;g--}
    const rest=src.map((s,j)=>j).filter(j=>!use.includes(j)).sort((a,b)=>src[a].s-src[b].s||(src[a].c!=='C')-(src[b].c!=='C')||src[a].c.length-src[b].c.length);
    while(g>0){
      if(!rest.length)return false;
      const fit=rest.filter(j=>left[j]<=g&&!src[j].s),pool1=fit.length?fit:rest.filter(j=>!src[j].s).length?rest.filter(j=>!src[j].s):rest;
      let j=fit.length?fit.reduce((a,b)=>left[b]>left[a]?b:a):pool1.reduce((a,b)=>left[b]<left[a]?b:a);
      rest.splice(rest.indexOf(j),1);use.push(j);while(g>0&&left[j]>0){left[j]--;g--}}
    return true};
  const ac=act.map(s=>s.c).join(''),late=act.length?pips.filter(q=>[...q].some(k=>ac.includes(k))):[];
  for(const q of pips)if(!late.includes(q)&&!pip1(q))return null;
  for(const s of act){if(!gen(s.fee))return null;pool[s.c]=(pool[s.c]||0)+s.n}
  for(const q of late)if(!pip1(q))return null;
  if(!gen(g))return null;
  const over={};use.forEach(j=>{if(left[j]>0){const k=src[j].c;over[k]=(over[k]||0)+left[j]}});
  return{tap:[...use.map(j=>src[j].i.id),...act.map(s=>s.i.id)],pool,life,over};
}
const tmA=(p,i)=>{for(const f of card(i).fx)if(f.tr==='tm'&&(!f.cnd||cond(f.cnd,p,i)))apply(f,p,i,undefined,{id:i.id})};
function doPay(p,pl){
  p.pool=pl.pool;if(!p.ai)for(const k in pl.over)p.pool[k]=(p.pool[k]||0)+pl.over[k];
  if(pl.life)hurt(p,pl.life,'Schmerzland');
  for(const id of pl.tap){const i=byId(id);if(!i)continue;i.tap=1;i.tpa=G.an;i.pm=null;tmA(p,i);for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xt'),{xc:p.i});if(card(i).mana?.f.includes('s'))sacr(i);else if(card(i).land&&all().some(s=>card(s).fx.some(f=>f.op==='sca')))move(i,'hand')}
}
const BLT=/^(Plains|Island|Swamp|Mountain|Forest)$/;
const landT=i=>{const r=[];for(const s of all())for(const f of card(s).fx)if(f.tr==='N'&&f.op==='l'&&(f.a[1]==='A'||s.c===i.c))r.push(f.a[0]);for(const s of atts(i))if(card(s).fx.some(f=>f.op==='isw'))r.push('Swamp');return r};
const hatT=(c,t,i)=>isT(c,t)||!!i&&c.land&&BLT.test(t)&&i.id!=null&&byId(i.id)===i&&landT(i).includes(t);
const costHit=(c,flt,p,i)=>!flt||flt.split('/').some(a=>!a||a.split('.').every(m=>{
  if(m==='@')return !!p&&isT(c,p.typ);if(m==='token')return!!i&&isTok(i);if(m==='fly'||m==='nofly')return(c.kw.includes('F')||!!i?.kw?.includes('F'))===(m==='fly');if(m==='nontoken')return!i||!isTok(i);
  if(m==='perm')return c.perm;if(/^mv\d/.test(m))return c.cmc===+m.slice(2);if(m==='multi')return(c.col||'').length>1;if(m==='onc'){const h=i?.at!=null&&byId(i.at);return!!h&&card(h).cr}if(/^no\d/.test(m))return i?.id!==+m.slice(2);if(/^pl\d/.test(m))return c.cr&&(i?pow(i):+c.p||0)<+m.slice(2);if(m==='atkr')return!!i?.wa||!!G.cb?.atks.some(a=>a.id===i?.id);if(m==='blkr')return!!G.cb&&(Object.values(G.cb.bl).some(b=>b.includes(i?.id)));if(m==='p1c')return i?.p1>0;if(m==='m1c')return i?.p1<0;if(m==='ctr')return!!i&&allC(i)>0;if(m==='mod')return!!i&&modif(i);if(m==='pgb')return!!i&&c.cr&&pow(i)>(i.bp??star(c.p,i));if(m==='dtt')return!!i&&(G.dt||[]).includes(i.id);if(m.startsWith('cn:'))return cnt(i,m.slice(3))>0;if(m==='even')return c.cmc%2===0;if(m==='atkd')return!!i&&i.atk===G.turns;if(m==='dmgd')return!!i&&(i.dmg>0||i.dmt===G.turns);if(m==='hme')return!!i&&i.hy===(p?.i??0)+'-'+G.turns;if(m==='dfd')return c.kw.includes('d');if(m==='nown')return!!i&&i.o!==(p?.i??i.c);if(m==='pir3'){const d=i&&G.players[i.c]?.pdn;return d?.t===G.turns&&d.L.length>=3}if(m==='chc')return!!p&&c.col.includes(p.mcol);if(m==='maxs')return!!i&&G.players[i.c].spd>=4;if(m==='opp')return!!i&&!!p&&i.c!==p.i;if(m.startsWith('id:'))return i?.id===+m.slice(3);if(m==='nocmd')return !i?.cmd;if(m==='tapped')return !!i?.tap;if(/^eq\d/.test(m))return c.cmc===+m.slice(2);if(/^mv\d/.test(m))return c.cmc>=+m.slice(2);if(/^lt\d/.test(m))return c.cmc<+m.slice(2);if(/^pw\d/.test(m))return i?pow(i)>=+m.slice(2):(+c.p||0)>=+m.slice(2);
  return m.startsWith('non')?!hatT(c,m.slice(3),i):m==='Colorless'?!c.col:hatT(c,m,i)}));
const isTok=i=>i.t!=null||!!i.cu&&!i.k||!!i.tk;
const fit=(i,flt,p)=>costHit(card(i),flt,p,i);
const total=o=>o.cost.pips.length+Math.max(0,o.cost.g+o.extra);
function costOf(p,i,alt){
  const c=card(i);
  if(alt)return{cost:parseCost(alt),extra:0};
  let extra=i.cmd&&p.cmd.includes(i)?(p.tax[i.id]||0):0,cost=c.c;
  for(const s of all())for(const f of card(s).fx)if(f.op==='c'&&(f.a[2]==='A'||(f.a[2]==='Y')===(s.c===p.i))&&costHit(c,f.a[0],G.players[s.c],i)&&(!f.cnd||cond(f.cnd,G.players[s.c],s))){const x=f.a[1];extra+=x[0]==='-'?-(num(x.slice(1),G.players[s.c],s)||0):num(x,G.players[s.c],s)||0}
  if(p.nx)extra-=Math.min(cost.g,p.bf.filter(i=>card(i).t.includes('Artifact')).length);if(stat(p,'kl').length&&((c.aura&&!/^[PlL]/.test(c.fx.find(f=>f.op==='K'&&f.tr==='N')?.a[0]||''))||c.fx.some(f=>f.tr==='S'&&(f.op==='p'||f.op==='K'&&f.a[0].includes('c')))))extra-=Math.min(cost.g,2);
  for(const f of c.fx)if(f.tr==='N'&&f.op==='r'&&(!f.cnd||cond(f.cnd,p,i)))extra-=Math.min(cost.g,num(f.a[0],p,i)||0);
  if(i.xp?.any)cost={...cost,g:cost.g+cost.pips.length,pips:[]};return{cost,extra};
}
// Quelle von Hand tappen: Mana wandert in den Vorrat, Enttappen nimmt es zurück
const feePlan=(p,s,S)=>planP(p,[],s.fee,(S||sources(p)).filter(x=>!x.fee));
function tapMana(p,i,o={}){
  if(i.tap){const m=i.pm;if(m&&(p.pool[m.k]||0)>=m.n){p.pool[m.k]-=m.n;if(m.l)p.life++}i.pm=null;i.tap=0;return}
  const S=sources(p),s=S.find(x=>x.i===i);let c=s?.c,n=s?.n;
  if(s?.fee){const q=o.pl?null:feePlan(p,s,S);if(q){doPay(p,q);log(p.i,`${card(i).n}: ${s.fee} Mana bezahlt, ${s.n}× ${s.c} im Vorrat.`,'q')}else if(s.pl){c=s.pl;n=s.pn}else return}
  i.tap=1;tmA(p,i);if(s){p.pool[c]=(p.pool[c]||0)+n;i.pm={k:c,n};if(card(i).mana?.f.includes('p')&&!c.includes('C')){i.pm.l=1;hurt(p,1,card(i).n)}if(s.s)sacr(i)}
}
const hasCmd=p=>p.bf.some(i=>i.cmd);
const dvv=i=>card(i).cr?5+val(i):card(i).gy?4:card(i).land?0:1;
// Opfer- und Abwurfkosten: 'T&S!Creature!3'
function extras(str){const o={fl:'',sac:null,disc:0,life:0};const[a,...b]=(str||'').split('&');o.fl=a;const l=a.match(/p(\d+)/);if(l)o.life=+l[1];for(const x of b){const q=x.split('!');if(q[0]==='S')o.sac={flt:q[1],n:+q[2],o:!!q[3]};if(q[0]==='D'){o.disc=+q[1];if(q[2])o.dfl=q[2]}if(q[0]==='T')o.tapc={flt:q[1],n:+q[2]};if(q[0]==='R')o.ret={flt:q[1],n:+q[2]};if(q[0]==='C')o.ctr={n:+q[1],k:q[2]||'qc'};if(q[0]==='c'){o.any=+q[1];o.anyo=q[2]?1:0}if(q[0]==='K')o.each=+q[1];if(q[0]==='E')o.en=+q[1];if(q[0]==='Z')o.zx={flt:q[1],n:+q[2]};if(q[0]==='H')o.hx={flt:q[1],n:+q[2]};if(q[0]==='G')o.gyx={flt:q[1],n:+q[2]}}return o}
const sacPool=(p,s,self)=>p.bf.filter(i=>fit(i,s.flt==='Permanent'?'':s.flt,p)&&!(s.o&&i.id===self));
const gyLand=(p,i)=>card(i).land&&(stat(p,'lg').length?1:stat(p,'sp').some(({s,f})=>s.spt!==G.turns&&fit(i,f.a[0],p))?2:0);
const xpOk=(p,i)=>{const x=i.xp;if(!x||x.p!==p.i)return false;if(x.t==='e')return G.active===p.i&&p.snt===G.turns&&!!byId(x.s);return x.t==null||G.turns<=x.t};
const xpL=p=>G.players.flatMap(q=>[...q.ex,...q.gy].filter(i=>i.xp&&xpOk(p,i)||q===p&&i.im===G.turns));
const topOk=(p,i)=>stat(p,'tp').some(({f})=>fit(i,f.a[0],p));
const escL=(p,i)=>{if(card(i).land)return null;if(p.fcl===G.turns)return{k:'gc'};const s=stat(p,'esc').find(({f})=>fit(i,f.a[0],p));if(s)return{k:'Es',cost:card(i).cost+'|&G!!'+s.f.a[2]};if(p.esc?.t===G.turns&&fit(i,p.esc.flt,p))return{k:'Es',cost:p.esc.cost};return null};
const gyInfo=(p,i)=>card(i).gy||escL(p,i)||(G.active===p.i&&!card(i).land&&card(i).perm&&stat(p,'sp').some(({s,f})=>s.spt!==G.turns&&fit(i,f.a[0],p))?{k:'sp'}:null)||(card(i).t.includes('Artifact')&&p.bf.some(s=>card(s).fx.some(f=>f.op==='ua'))?{k:'Un',cost:'1BR|'}:null);
function unearth(p,i,pl){doPay(p,pl);const r=move(i,'bf',{c:p.i});if(!r)return;r.kw='H';r.eot='x';log(p.i,`${card(r).n} kehrt per Unearth bis zum Zugende zurück.`);etb(r)}
function gyCast(p,i){const g=gyInfo(p,i);if(!g)return null;if(g.k==='sp'){const c=canCast(p,i),s=stat(p,'sp').find(({s,f})=>s.spt!==G.turns&&fit(i,f.a[0],p)),x=s?.f.a[2]?extras(s.f.a[2].slice(1)):null;if(x&&!exOk(p,x,i.id))return null;return c&&{...c,gk:'sp',...(x?{ex:x}:{})}}if(g.k==='gc'){if(g.flt&&p.bf.filter(x=>fit(x,g.flt,p)).length<(g.cnt||1))return null;const c=canCast(p,i);return c&&{...c,gk:'gc'}}
  const [m,e]=g.cost.split('|'),x=extras(e);if(!exOk(p,x,i.id))return null;if(g.k==='Ha'){const C=parseCost(m),q=planPay(p,C);if(q)return{pl:q,x:0,gk:'Ha',ex:x};for(const h of p.bf.filter(h=>card(h).cr&&!h.tap).sort((a,b)=>pow(a)-pow(b))){h.tap=1;const y=planPay(p,C,-Math.min(C.g,pow(h)));h.tap=0;if(y)return{pl:y,x:0,gk:'Ha',ex:x,tp:[h.id]}}return null}const pl=planPay(p,parseCost(m));return pl?{pl,x:0,gk:g.k,ex:x}:null}
const addL=c=>{const f=c.fx.find(f=>f.op==='ac');return f?f.a[0].split('/|').map((s,k)=>extras((k?'|'+s:s).split('|')[1])):null};
const addc=(c,k)=>{const L=addL(c);return L?L[k||0]:null};
const addCost=(a,b,n=1)=>{const r={g:a.g,pips:[...a.pips],x:a.x,cmc:a.cmc};for(let k=0;k<n;k++){r.g+=b.g;r.pips.push(...b.pips);r.cmc+=b.cmc}return r};
const kickOf=c=>c.fx.find(f=>f.tr==='N'&&f.op==='kk');
// Spree und Tiered: Zusatzkosten je gewählter Möglichkeit
const spr=c=>{const f=c.fx.find(f=>f.op==='spr');if(!f)return null;const t=f.a.at(-1)==='t';return{t,L:(t?f.a.slice(0,-1):f.a).map(parseCost)}};
const mdL=c=>{const R=[];for(const f of c.fx)if(f.tr==='S'){if(f.m===1)R.push([f]);else if(f.m===2)R.at(-1)?.push(f)}return R};
const mdFx=(c,md,fs)=>md?[...fs.filter(f=>!f.m),...md.flatMap(k=>(mdL(c)[k]||[]).map(f=>({...f,m:0})))]:fs;
function sprPay(p,i,c,s,co,md){const M=mdL(c),go=K=>{let C=co.cost;for(const k of K)C=addCost(C,s.L[k]);const pl=planPay(p,C,co.extra);return pl&&{pl,x:0,md:K}};if(md)return go(md);
  if(!p.ai){for(let k=0;k<M.length;k++){const r=go([k]);if(r)return r}return null}
  const v=M.map(F=>F.reduce((a,f)=>a+fxScore(p,{...f,m:0},{self:i}),0)),O=M.map((_,k)=>k).filter(k=>v[k]>.2).sort((a,b)=>v[b]-v[a]);if(!O.length)return null;if(s.t){for(const k of O){const r=go([k]);if(r)return r}return null}
  let R=[],b=null;for(const k of O){const r=go([...R,k].sort());if(r){R=r.md;b=r}}return b}
const altX=f=>f.a[1]==='ev'?{ev:1}:f.a[1]==='warp'?{warp:1}:f.a[1]==='off'?{}:{pt:f.a[1]};
const altOf=(c,p,i)=>{const L=c.fx.filter(f=>f.tr==='N'&&f.op==='aw');if(!p||!i)return L;
  if(p.hand.includes(i))for(const{f}of stat(p,'warp'))if(fit(i,f.a[0],p)){L.push({tr:'N',op:'aw',a:[f.a[1]+'|','warp']});break}
  const o=c.fx.find(f=>f.op==='off');if(o){const C=c.c,seen=new Set();for(const s of p.bf.filter(x=>fit(x,o.a[0],p)).sort((a,b)=>card(b).cmc-card(a).cmc)){const k=card(s).n;if(seen.has(k)||seen.size>5)continue;seen.add(k);const g=Math.max(0,C.g-card(s).cmc);L.push({tr:'N',op:'aw',a:[(g?'('+g+')':'')+C.pips.map(x=>x.length>1?`(${x})`:x).join('')+`|&S!id:${s.id}!1`,'off']})}}
  return L};
function forbid(p,c){if(p.ncs===G.turns&&p.sp>0)return p.bf.find(i=>card(i).fx.some(f=>f.op==='ncs'))||p.bf[0];if(G.ncp>=G.turns&&(c.cr||c.loy!=null))return G;for(const s of all())if(s.c!==p.i)for(const f of card(s).fx)if(f.op==='nc'&&f.tr==='N'&&costHit(c,f.a[0])&&(!f.cnd||cond(f.cnd,G.players[s.c],s)))return s;return null}
// kann gewirkt werden? o: {kick, ac}
function canCast(p,i,alt,o={}){
  const c=card(i);if(forbid(p,c))return null;if(p.ai&&csNur(c)&&!c.perm&&!csZiel(p,'a'))return null;const rq=c.fx.find(f=>f.op==='rq');if(rq&&(num(rq.a[0],p,i)||0)<+rq.a[1])return null;
  const L=addL(c);let r=null,ex=null;if(L){ex=(o.ac!=null?[L[o.ac]]:L).find(x=>exOk(p,x,i.id));if(!ex)return null}
  r=canCast0(p,i,alt,o);
  if(!r&&!alt&&p.ai)for(const f of altOf(c,p,i)){const[m,e]=f.a[0].split('|'),x=extras(e);if(f.cnd&&!cond(f.cnd,p,i))continue;if(!exOk(p,x,i.id))continue;const pl=planPay(p,parseCost(m));if(pl){r={pl,x:0,ex:x,...altX(f)};break}}
  if(r&&c.fx.some(f=>f.op==='xlf')){let b=0,bs=0;const f=c.fx.find(f=>f.op==='W');if(!f&&p.ai)b=Math.max(0,Math.min(8,Math.floor(p.life/3)));if(f)for(let x=1;x<=Math.min(15,p.life-5);x++){const s=wipeDelta(p,f,{x})-x*.35;if(s>bs){bs=s;b=x}}if(p.ai&&!b)return null;r={...r,x:b||1,xl:1}}
  return r&&{...r,ex:r.ex||ex}}
function canCast0(p,i,alt,o={}){
  const c=card(i);
  if(!alt&&c.kw.includes('z')&&hasCmd(p))return{free:1};
  let {cost,extra}=costOf(p,i,alt),x=0;const sp0=!alt&&spr(c);if(sp0)return sprPay(p,i,c,sp0,{cost,extra},o.md);const kk=!alt&&kickOf(c);if(kk&&(p.ai||o.kick)){const kc=parseCost(kk.a[0]);for(let n=o.kick||(kk.a[1]==='m'?6:1);n>0;n--){const pl=planPay(p,addCost(cost,kc,n),extra);if(pl)return{pl,x:0,kick:n};if(o.kick)return null}}
  if(cost.x){x=Math.max(0,Math.floor((avail(p)-cost.cmc-extra)/cost.x));if(!x)return null}
  const pl=planPay(p,cost,extra,x);
  if(pl)return{pl,x};
  if(c.kw.includes('v')){const G0=p.gy.filter(h=>h.id!==i.id);for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),G0.length);n++){const q=planPay(p,cost,extra-n,x);if(q)return{pl:q,x,dv:G0.sort((a,b)=>dvv(a)-dvv(b)).slice(0,n).map(h=>h.id)}}}
  for(const [k,T] of[['%','Artifact'],['$','Creature']])if(c.kw.includes(k)){const L=p.bf.filter(h=>isT(card(h),T)&&!h.tap).sort((a,b)=>!!card(a).mana-!!card(b).mana||pow(a)-pow(b));
    for(let n=1;n<=Math.min(cost.g+Math.max(0,extra),L.length);n++){const U=L.slice(0,n);U.forEach(h=>h.tap=1);const q=planPay(p,cost,extra-n,x);U.forEach(h=>h.tap=0);if(q)return{pl:q,x,tp:U.map(h=>h.id)}}}
  if(!alt&&c.kw.includes('Z')&&p.ai&&G.round>3&&!altOf(c).length){const f=p.hand.find(h=>h!==i&&card(h).col.includes(c.col[0]));if(f)return{pitch:f.id}}
  return null;
}

// ---------- Zonen ----------
function move(i,z,o={}){
  const w=where(i.id);if(!w)return;i=w.c;
  if(i.tmpc)return;const from=w.z,ctrl=G.players[i.c],c=card(i),u=from==='bf'?info(i):null,un=from==='bf'&&z==='gy'&&c.cr&&!isTok(i)&&((has(i,'u')&&!(i.p1>0))?1:(has(i,'p')&&!(i.p1<0))?-1:0);
  const A=from==='bf'?atts(i):[];if(from==='bf'&&z==='gy'&&!isTok(i)&&(cnt(i,'finality')||i.spx)){z='ex';if(i.spx)gain(ctrl,2)}if(from==='hand'&&z==='gy'&&stat(G.players[i.o],'dx').length)z='ex';w.p[w.z].splice(w.i,1);
  const own=G.players[i.o];
  const wa=from==='bf'&&!!G.cb?.atks.some(a=>a.id===i.id);if(from==='bf'&&G.cb){G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);for(const k in G.cb.bl)G.cb.bl[k]=G.cb.bl[k].filter(x=>x!==i.id)}
  if(z==='gy'&&!isTok(i)&&dbk(i.k0||i.k)?.fx.some(f=>f.op==='shl')){z='lib';log(i.o,`${c.n} wird in die Bibliothek gemischt.`,'q');own.shl=1}
  if(z==='gy'&&!isTok(i)&&(own.fcl===G.turns))z='ex';
  if(z==='gy'&&!isTok(i)){for(const s of all())for(const f of card(s).fx)if(f.op==='Y'&&(f.a[0]==='A'||s.c!==i.o))z='ex'}
  if(from==='bf'){if(c.aura&&i.ra&&i.at!=null){const h=byId(i.at);if(h)sacr(h)}for(const s of A)if(byId(s.id))queue(G.players[s.c],s,fl(s,'xlv'),{subj:u,xc:ctrl.i});ev('lb',ctrl,i,u)}
  if(from==='bf'&&fl(i,'lv').length)queue(ctrl,{...i},fl(i,'lv'),{subj:u});
  const snap=wa?{...i,wa:1}:{...i},died=from==='bf'&&(z==='gy'||(isTok(i)&&z==='gy'));let ret;
  if(!isTok(i)){
    const n={id:i.id,k:i.k0||i.k,o:i.o,c:i.o};if(i.cmd)n.cmd=1;
    if(i.mel!=null){const m=where(i.mel);if(m?.z==='ex'){m.p.ex.splice(m.i,1);G.players[m.c.o][z==='bf'?'bf':z==='top'||z==='lib'?'lib':z].push(m.c)}}
    if(from==='gy'&&z!=='gy'&&!own.dead)evp('gl',own,{subj:{...info(i),t:c.t},gf:i});
    if(from==='bf'&&z==='hand'&&!c.cr)evp('rb',ctrl);
    if(z==='bf'){Object.assign(n,{c:o.c??i.o,sick:1});if(i.f)n.f=i.f;if(o.f)n.f=1;if(o.tf)n.f=1;n.ff=from;enter(n,o.x??i.x,o);G.players[n.c].bf.push(n)}
    else if(n.cmd&&!o.force&&z!=='cmd'&&from!=='cmd'){own.cmd.push(n);if(from==='bf')log(own.i,`${c.n} geht in die Kommandozone.`)}
    else if(z==='top')own.lib.unshift(n);else if(z==='lib')own.lib.push(n);
    else own[z].push(n);
    if(z==='bf')ret=n;
    if(own.shl){own.shl=0;shuffle(own.lib)}if(z==='gy'){if(from==='hand'||from==='lib')n.gd=G.turns;if(dbk(n.k)?.perm)own.dsc=G.turns;if(G.active>=0&&!own.dead)for(const s of[...own.bf]){if(s.iga!=null&&s.iga===G.an)continue;const L=fl(s,'ig').filter(f=>fit(n,f.flt,own));if(L.length){s.iga=G.an;queue(own,s,L,{subj:{...info(n),t:dbk(n.k)?.t||''}})}}}if(died)(G.dt??=[]).push(i.id);if(from==='hand'&&(z==='gy'||z==='ex'&&stat(own,'dx').length)&&!own.dead&&G.active>=0)evp('wx',own);
  }
  if(died){if(c.cr)G.died=(G.died||0)+1;fireDeath(snap,ctrl,u,A);
    if(un&&where(i.id)?.z==='gy'){const n=move(i,'bf',{c:ctrl.i});(un>0?put:rawC)(n,'p1',un);log(ctrl.i,`${c.n} kehrt zurück (${un>0?'Undying':'Persist'}).`);etb(n)}}
  return ret;
}
// Wie eine bleibende Karte ins Spiel kommt
function enter(n,x,o={}){
  const c=card(n),p=G.players[n.c];if(c.sl){n.sl=c.sl;n.tap=1}
  if(c.kw.includes('t')||o.tap)n.tap=1;if(x)n.x=x;
  if(c.loy!=null)n.loy=c.loy;
  for(const f of c.fx)if(f.tr==='N'){if(f.op==='y')n.loy=num(f.a[0],p)||0;
    if(f.op==='t'&&c.land&&!o.tap){const k=f.a[0],L=p.bf.filter(i=>card(i).land&&i.id!==n.id);
      if(k[0]==='$'){if(p.ai?p.life>12&&G.round<9:o.pay){hurt(p,+k.slice(1)||2,c.n)}else{n.tap=1;if(!p.ai&&o.pay===undefined&&G.active>=0)G.prompts.push({t:'shock',id:n.id,n:+k.slice(1)||2,s:c.n})}}
      else if(k[0]==='#'?L.filter(i=>card(i).t.includes(k.slice(1,-1))).length<+k.at(-1):k==='b2'?L.filter(i=>card(i).t.startsWith('Basic')).length<2:k==='f2'?L.length>2:k==='s2'?L.length<2:k[0]==='h'?!p.hand.some(h=>k.split('/').slice(1).some(t=>card(h).t.includes(t))):!k.split('/').some(t=>L.some(i=>card(i).t.includes(t))))n.tap=1}}
  entC(n,p,x,o.cast);if(c.p==='0'&&c.cr&&x&&!n.p1)n.p1=n.pe=x;
  if(c.cr&&all().some(s=>s.atp===n.c&&card(s).fx.some(f=>f.op==='tt')))n.tap=1;if(ttO(n,p))n.tap=1;if(n.tap&&stat(p,'av').some(({f})=>!f.a[0]||fit(n,f.a[0],p)))n.tap=0;if(c.fx.some(f=>f.op==='spd'))p.spd??=1;
}
const ttO=(n,p)=>foes(p).some(q=>q.bf.some(s=>card(s).fx.some(f=>f.op==='tto'&&fit(n,f.a[0],p))));
function sacr(i){const p=G.players[i.c],u=info(i),tk=isTok(i),sn={...i};if(!tk)p.snt=G.turns;move(i,'gy');ev('X',p,sn,u);for(const q of alive())ev('XA',q,sn,u);return u}
function gain(p,n){if(n<=0||p.dead||p.lk)return;p.life+=n;p.gained=(p.gained||0)+n;evp('lg',p,{amt:n});if(p.vz)for(const q of foes(p))hurt(q,n*p.vz,'Vizkopa Guildmage')}
function draw(p,n){
  for(let k=0;k<n;k++){if(!p.lib.length){if(!p.dead)lose(p,'Bibliothek leer');return}p.hand.push(p.lib.shift());if(!p.ai&&G.active>=0&&!G.sim)for(const g of p.gy){const d=card(g).fx.find(f=>f.op==='drg');if(d&&p.lib.length+1>=+d.a[0]){p.tr.push({id:G.nid++,s:g.id,n:card(g).n,src:{...g},f:{tr:'N',op:'drr',a:[d.a[0],card(p.hand.at(-1)).n.replace(/,/g,'‚')],pay:'|'},it:{dr:p.hand.at(-1).id},g:G.nid++});break}}if(G.active>=0&&!p.dead){p.dw=(p.dw||0)+1;evp('wd',p);if(p.dw===2)evp('w2',p);for(const q of foes(p))evp('wO',q,{xc:p.i})}}
}
function lose(p,why){
  if(p.dead)return;{const g=stat(p,'gth')[0];if(g){move(g.s,'ex');p.life=1;log(p.i,`${card(g.s).n} verhindert die Niederlage: ${p.ai?p.name+' hat':'Du hast'} 1 Leben.`,'good');return}}p.dead=true;log(p.i,p.ai?`${p.name} ist raus (${why}).`:`Du bist raus (${why}).`,'dead');
  G.stack=G.stack.filter(s=>s.p!==p.i);
  if(G.cb){G.cb.atks=G.cb.atks.filter(a=>a.def!==p.i);if(G.cb.p===p.i)G.cb=null}
  p.bf=[];p.hand=[];
  const a=alive();
  if(!p.ai)G.over={win:false,why};
  else if(a.length===1)G.over={win:!a[0].ai,why,w:a[0].i};
}
function hurt(p,n,src,dmg){
  if(n<=0||p.dead||p.lk)return;{const A=G.players[G.active];if(A&&A!==p&&A.spd&&A.spd<4&&A.spt!==G.turns){A.spd++;A.spt=G.turns}}
  if(dmg&&p.bf.some(i=>card(i).fx.some(f=>f.op==='S'&&f.tr==='N'))){log(p.i,`Schaden verhindert, ${n*2} Karten gemillt.`);for(let k=n*2;k-->0&&p.lib.length;)move(p.lib[0],'gy',{force:1});return}
  p.life-=n;p.lost=(p.lost||0)+n;if(!p.ai)G.st.dmg+=n;if(p.life<=0){lose(p,src||'0 Leben');return}evp('ll',p,{amt:n});
}
function sba(){
  {let L=null;for(const i of all()){const c=i.k?dbk(i.k):null;
      if(i.vr==='m'&&!atts(i).some(s=>card(s).fx.some(f=>f.op==='moon')))i.vr=i.vr0||null;
      if(c?.gd&&i.vr!=='m'){const q=G.players[i.c],g=(num('v'+c.gd[0],q,i)||0)<+c.gd[1];if(g!==(i.vr==='g'))i.vr=g?'g':null}
      const l=card(i).aL;if(l)((L??={})[l]??=[]).push(i.c)}G.los=L}
  for(let k=0;k<20;k++){
    const d=pure(()=>all().filter(i=>{const c=card(i);if(c.cr){const q=tou(i);return q<=0||((i.dmg||0)>=q&&!has(i,'I'))}return c.loy!=null&&i.loy<=0}));
    for(const s of G.at?all():[])if(s.at!=null&&(!byId(s.at)||(card(s).aura?false:!card(byId(s.at)).cr))){s.lat=s.at;s.at=null;if(card(s).aura)move(s,'gy')}
    if(!d.length)break;
    for(const i of d){if(where(i.id)){if(card(i).cr&&tou(i)>0&&i.rg){i.rg--;i.tap=1;i.dmg=0;log(i.c,`${card(i).n} regeneriert sich.`);continue}log(i.c,`${card(i).n} stirbt.`);move(i,'gy')}}
  }
}
function token(p,t,n,tap){
  const r=[];for(const _ of all().filter(s=>card(s).aT&&(s.c===p.i||card(s).fx.some(f=>f.op==='tdb'&&f.a[0]==='A'))))n*=2;n=Math.min(n,40);for(let k=0;k<n;k++){const i={id:G.nid++,t,o:p.i,c:p.i,sick:1};if(tap||ttO(i,p))i.tap=1;entC(i,p);p.bf.push(i);r.push(i)}
  if((G.td||0)<3){G.td=(G.td||0)+1;for(const i of r){evp('tc',p,{subj:info(i)});arrive(i);queue(p,i,fl(i,'e'),{subj:info(i)})}G.td--}
  return r;
}

// ---------- Bewertung ----------
const FXV={K:2.2,W:4,C:1,D:1.2,O:1.1,L:.8,E:1.6,J:2.5,U:1.8,S:3,N:1.6,R:1,Z:5,G:.8,Q:1,B:2,H:.3,P:.6};
const val=i=>{const c=card(i);if(c.land)return .6+c.fx.length*.2;if(i.t!=null||i.cu)return c.cr?pow(i)*.5+.3:.5;
  return c.cmc*.5+(c.cr?pow(i)*.55:c.cmc*.25)+c.fx.filter(f=>'uzcCdnNaLkhHmX'.includes(f.tr[0])).reduce((a,f)=>a+(FXV[f.op]||.4),0)*.7+(c.eq?.6:0)+(i.p1||0)*.3+(i.cmd?1.5:0)+(i.loy||0)*.4+((i.qc||0)+Object.entries(i.ct||{}).reduce((a,[k,n])=>a+(k==='stun'||k==='finality'?-.6:.6)*n,0))*.3};
const board=p=>pure(()=>p.bf.reduce((a,i)=>a+val(i),0));
function threat(p){return board(p)+Math.max(0,p.life)*.08+p.hand.length*.4+(!p.ai?[-4,0,5][G.opts.lvl]:0)}
const isTop=p=>pure(()=>threat(p)>=Math.max(...alive().map(threat))-.01);
const K=(c,op,tr)=>c.fx.filter(f=>f.op===op&&(tr==null||f.tr===tr));
function worst(p){return [...p.hand].sort((a,b)=>hv(p,a)-hv(p,b))[0]}
function hv(p,i){const c=card(i),l=p.bf.filter(x=>card(x).land).length;if(c.land)return l+p.hand.filter(x=>card(x).land).length>6?0:5-l*.4;return c.cmc<=l+2?c.cmc*.6+c.fx.length+1:1}
function kills(i,m,p,it){
  if(has(i,'X')&&i.c!==p.i)return false;
  if(m==='d')return !has(i,'I');
  if(m[0]==='#')return card(i).loy!=null?(i.loy<=numAI(m.slice(1),p,it)):tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I');
  if(m[0]==='-')return tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it);
  return true;
}
const srcC=it=>it?.c&&typeof it.c==='object'?card(it.c):it?.k||it?.t!=null?card(it):it?.self?card(it.self):null;
const protL=i=>[...fl(i,'N').filter(f=>f.op==='pr2'),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.op==='xp'))];
const prot=(i,it)=>{const L=protL(i);if(!L.length)return false;const c=srcC(it);return!!c&&L.some(f=>costHit(c,f.a[0]))};
function bestTarget(p,f,it,only){
  const [ts,m,,ex,fx2]=f.a;let b=null,bs=0;
  for(const q of foes(p)){const w=isTop(q)?1.25:1;
    for(const i of q.bf){if(only&&!only(i))continue;if(!matches(i,ts)||!kills(i,m,p,it))continue;if(ex&&[...ex].some(x=>card(i).col.includes(x)))continue;if(fx2&&!fit(i,dynF(fx2,p,it),p))continue;if(locked(i,'a')&&locked(i,'b')&&m!=='d')continue;if(prot(i,it))continue;const wd=q.i!==p.i&&wardOf(i);if(wd&&!wardPay(p,i.id,1))continue;if(f.a[5]==='Y')continue;if(f.no?.includes(i.id)||f.a[6]==='D'&&f.no?.some(x=>byId(x)?.c===i.c))continue;
      if(!(card(i).cr||card(i).loy!=null)&&/^[#-]/.test(m))continue;
      const s=(val(i)+(q.ai?0:[-1.5,0,1][G.opts.lvl]))*w*(m==='h'?.75:1);if(s>bs){bs=s;b=i}}}
  return b?{i:b,s:bs}:null;
}
function wipeDelta(p,f,it){
  const [ts,m,sc,ft]=f.a;let mine=0,th=0;
  for(const i of all()){if(!matches(i,ts)||(ft&&!fit(i,ft,p)))continue;const me=i.c===p.i;if(me&&sc==='O')continue;
    const x={...i};if(m!=='q'&&m!=='x'&&m!=='h'&&m!=='s'&&!killsW(x,m,p,it))continue;
    const v=val(i)*(m==='h'?.6:1);if(me)mine+=v;else th+=isTop(G.players[i.c])?v*1.1:v*.8}
  return th-mine*1.4;
}
const killsW=(i,m,p,it)=>m==='d'?!has(i,'I'):m[0]==='#'?tou(i)-(i.dmg||0)<=numAI(m.slice(1),p,it)&&!has(i,'I'):m[0]==='-'?tou(i)<=numAI(m.slice(1),p,it):true;
// Nutzen, wenn eine eigene Kreatur stirbt (Atlas Eier, Grave Pact …) oder Schaden nimmt (Enrage)
let DB0=0;
function deathBonus(p,i){if(DB0)return 0;DB0=1;let v=0;const it={subj:info(i)};for(const s of p.bf)for(const f of card(s).fx)if((f.tr==='dY'||f.tr==='dA')&&fit(i,f.flt,p))v+=Math.max(0,fxScore(p,f,it));for(const f of card(i).fx)if(f.tr==='dS')v+=Math.max(0,fxScore(p,f,it));DB0=0;return Math.min(5,v)}
function rageBonus(p,i,n){if(DB0||tou(i)-(i.dmg||0)<=n)return 0;DB0=1;let v=0;for(const f of card(i).fx)if(f.tr==='dd'&&f.flt==null)v+=Math.max(0,fxScore(p,f,{...i,subj:info(i)}));for(const s of p.bf)for(const f of card(s).fx)if(f.tr==='dd'&&f.flt!=null&&fit(i,f.flt,p))v+=.7;DB0=0;return Math.min(4,v)}
function fxScore(p,f,it){return pure(()=>fxScore0(p,f,it))}
function fxScore0(p,f,it){
  const n=numAI(f.a[0],p,it);
  switch(f.op){
    case'K':{const t=bestTarget(p,f,it);if(t)return t.s>=2.2?t.s*.9:0;return f.a[0].includes('f')?1:0}
    case'W':{const d=wipeDelta(p,f,it);if(f.a[1]==='#1'){const e=p.bf.filter(i=>card(i).cr&&matches(i,f.a[0])).reduce((a,i)=>a+rageBonus(p,i,1),0);if(d+e>1.5)return d+e}return d>7?d:-6}
    case'pds':{const y=pdZ(p);return y&&y.p!==p.i&&card(y.c).fx.some(f=>f.tr==='S'&&f.a.some(a=>(''+a)[0]==='#'))?4:0}case'zfk':return 1;case'bra':return 3;case'crf':return 2.4;case'hfr':return 3.2;case'stn':return .9;case'fcx':return 3;case'pbi':return 2;case'ncp':return 0;case'rfc':case'mc':return 0;case'brd':return 3.4;case'im':return n*1.1;case'pk':return f.a[3]==='bf'?3:1.5;case'dg':return f.a[2]==='bf'||f.a[2]==='cast'?3:1.3*numAI(f.a[1]||'1',p,it);case'fg':case'fc':return 3;case'cn':return .9*n;case'kb':{const m=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>matches(i,f.a[0])).length))-p.bf.filter(i=>matches(i,f.a[0])).length;return m>2?m*2:-3}case'kp':return 8;case'tx':return .8;case'ox':return numAI(f.a[2],p,it)*.7;case'fof':return 4;case'kd':return 3.5;case'shc':case'rg':return .3;case'fz':return 1;case'obs':return 3;case'tsh':return 3;case'xi':return .5;case'ben':return 5;case'sa':return-1;case'dm':return 1;case'cln':return 2;case'ss':return -val(it?.id!=null&&byId(it.id)||{k:'Forest',id:-1,o:0,c:0})*.6;case'pr':return 1;case'ep':return 1.4;case'D':return f.a[1]==='T'?n*.8:n*1.4;case'h':return p.gy.some(i=>fit(i,f.a[1],p))?1.8:0;case'v':case'w':return .5*n;case'm':return G.mon===p.i?0:3;case't':return .6;case'e':return f.a[0]==='1'?.8:-3;case'i':return 1.5;case'b':return .5;case'p':return .3;case'nec':return p.life>22&&p.hand.length<5?4:0;case'zg':return 0;case'pl':return p.hand.some(h=>card(h).land)?2.5:0;case'tf':return 3;case'qc':return 1;case'px':return 4;case'n':return .5;case'at':return 0;case'F':{const m=f.a[0]==='S'?it?.id!=null&&byId(it.id):p.bf.filter(i=>card(i).cr).sort((x,y)=>pow(y)-pow(x))[0];const P=m?pow(m):it?.self?+card(it.self).p||0:0;const b=foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&tou(i)<=P);return b.length?Math.max(...b.map(val))*.8:0}case'dc':return numAI(f.a[0],p,it)*.9;case'du':return 4;case'et2':return 5;case'cp':{const L=(f.a[0]==='A'?all():p.bf).filter(i=>fit(i,f.a[1],p)&&!card(i).land);return f.a[0]==='S'?3:L.length?Math.max(...L.map(val))*(f.a[2]?.7:1)+1:0}case'ut':return .7;case'pa':{const L=p.hand.filter(h=>fit(h,f.a[1],p)&&card(h).perm);return L.length?Math.max(...L.map(val))*.9:0}case'cw':return 0;case'et':return -1;case'sv':return 3;case'dt':return (G.dt||[]).length>1?3:-2;case'R':return(f.a[1]==='b'?3:1.8)+(G.round<6?3:0);
    case'O':return f.a[2]==='C'?0:n*(TOK[+f.a[1]].cr?(+TOK[+f.a[1]].p||1)*.9+.3:.8);
    case'L':return f.a[1]==='Y'?-.2:n*.5+(foes(p).some(q=>q.life<=n)?20:0);case'H':return f.a[0]==='a'?.5:n*.2;
    case'E':return f.a[2]==='X'||f.a[2]==='P'?2:foes(p).some(q=>q.bf.some(i=>card(i).cr&&(!f.a[3]||fit(i,f.a[3],q))))?2.6:0;case'Q':return 1.5;
    case'U':return f.a[0]==='t'?2.2:3.4;case'J':{const g=reanT(p,f);return g?val(g)*1.1:-3}
    case'S':{const t=bestTarget(p,{a:[f.a[0],'x']});return t?t.s*1.5:0}
    case'G':{const g=Math.max(0,...foes(p).map(q=>q.gy.filter(i=>card(i).cr).length));return g>3?g*.6:.2}
    case'B':return p.bf.filter(i=>card(i).cr&&!i.sick).length*numAI(f.a[0],p,it)*.5;
    case'X':{const g=q=>gv(q)-q.bf.filter(i=>card(i).cr).reduce((a,i)=>a+val(i),0);const d=g(p)-Math.max(0,...foes(p).map(g));return d>5?d:-6}case'P':case'ct':case'dbc':{const w=ctWho(f),L=w==='A'?p.bf.filter(i=>card(i).cr).length:1,k=f.op==='ct'?1:f.op==='dbc'?3:Math.abs(n);return w==='T'&&f.op!=='ct'&&!ctAim(p,f,it).length?-1:k*.75*Math.min(8,L)}case'bol':case'adp':case'mons':return n*.75;case'spm':return n*(f.a[0]==='poison'?1.2:.4);case'sdl':return.2;case'brw':return 3;case'nop':return 6;case'xp':return n*1.1;case'kpa':return wipeDelta(p,{a:['caep','q','A','']},it)>4?5:-5;case'kln':return 2;case'dpw':return 1.5;case'emb':return 6;case'rng':return 1.2;case'wmf':return p.hand.length<3?3:-1;case'rsk':return 3;case'cgh':return 3.5;case'dar':return 2;case'xtf':return 2;case'ulk':return 2.2;case'win':return 50;case'htk':return 5;case'thl':return 2;case'xgy':case'grp':return 1.5;case'zar':return 4;case'anv':case'ana':return .3;case'mwc':return 0;case'lgi':return-5;case'jc1':return 1.5;case'j8':return 8;case'gxt':return .8;case'par':return 2;case'enc':return 4;case'cbn':return hasCmd(p)?-1:.2;case'mbs':return 2;case'fcl':return 1;case'ez':return 0;case'ren':return n*.75;case'van':return 0;case'rmc':return-.2;case'Z':return 9;case'N':return 2;default:return 0;
  }
}
const reanT=(p,f)=>{const z=f.a[1]!=='A'?p.gy:G.players.flatMap(q=>q.gy);return z.filter(i=>f.a[2]?fit(i,f.a[2],p)&&card(i).perm:card(i).cr).sort((a,b)=>val(b)-val(a))[0]};
function imp(it){ // Wie wichtig ist ein Zauber auf dem Stapel?
  const p=G.players[it.p],c=card(it.c);let s=c.cmc*.75+(it.c.cmd?1.5:0);
  if(c.cr)s+=Math.max(0,(+c.p||c.cmc)-3)*.4;
  for(const f of c.fx){if(f.m)continue;if(f.op==='W'||f.op==='X')s+=3.5;else if('JUSZ'.includes(f.op))s+=2;else if(f.op==='K'||f.op==='D')s+=.8;else if(f.op==='L'&&f.a[1]!=='Y')s+=numAI(f.a[0],p,it)*.35;else if(f.op==='N'||f.op==='B')s+=1}
  return s;
}

// ---------- Effekte ----------
const WI={E:2,Q:1,L:1,I:1,D:1};
const hits0=(f,it)=>{ // trifft der Effekt dich?
  const me=G.players[0];if(me.ai||me.dead||it.p===0)return false;
  switch(f.op){
    case'K':case'S':{const t=f.tg!=null&&byId(f.tg);return f.tf===0||!!(t&&t.c===0)}
    case'W':return me.bf.some(i=>matches(i,f.a[0])&&(!f.a[3]||fit(i,f.a[3],me)));case'X':return true;
    case'E':case'Q':{const w=f.a[WI[f.op]];return(w==='O'||w==='A'||f.tf===0||(w==='X'&&(it.it?.xc??it.it?.subj?.c)===0)||(w==='P'&&G.active===0)||(w==='F'&&it.it?.def===0))&&(f.op==='Q'?me.hand.length>0:me.bf.some(i=>matches(i,f.a[0])&&(!f.a[3]||fit(i,f.a[3],me))))}
    case'G':return (f.a[0]==='A'||f.tf===0)&&me.gy.length>0;
    case'L':return f.tf===0;
    default:return false;
  }
};
const ctWho=f=>f.op==='P'?f.a[1]:f.op==='ct'?f.a[2]:f.op==='dbc'?f.a[0]:null;
function ctAim(p,f,it){const ft=dynF(f.op==='dbc'?f.a[1]:f.op==='ct'?f.a[3]:f.a[2],p,it),ng=f.op==='P'&&f.a[0][0]==='-';
  if(ng||f.op==='ct'&&f.a[0]==='stun'){const b=bestTarget(p,{a:['c',ng?f.a[0]:'x','1','',ft]},it)||bestTarget(p,{a:['c','x','1','',ft]},it);return b?[b.i]:[]}
  const e=i=>(f.op==='dbc'?cnt(i,'p1')*3:0)+val(i)*.3+(has(i,'F')||has(i,'0')||has(i,'T')?2:0)+(has(i,'2')?2:0)+(has(i,'d')||locked(i,'a')?-4:0)-(i.sick?.3:0)-(i.eot?6:0);return p.bf.filter(i=>card(i).cr&&fit(i,ft,p)).sort((x,y)=>e(y)-e(x))}
const muAdd=(i,op)=>{if(i.mu?.t!==G.turns)i.mu={t:G.turns,L:[]};i.mu.L.push(op)};
function aim(p,fs,it){ // KI wählt Ziele
  const r=fs.filter(f=>!f.m).map(f=>({...f})),M=[];for(const f of fs){if(f.m===1)M.push([f]);else if(f.m===2&&M.length)M.at(-1).push(f)}
  const me0=it?.id!=null&&byId(it.id),mu1=me0&&card(me0).fx.some(f=>f.op==='mxu')?me0:null;if(mu1&&mu1.mu?.t===G.turns)for(let k=M.length;k--;)if(mu1.mu.L.includes(M[k][0].op))M.splice(k,1);
  const pw=M.length&&srcC(it)?.fx.find(f=>f.op==='pw')?.a.map(Number);
  if(pw){let best=[0,[]];const S=M.map(g=>g.reduce((a,f)=>a+fxScore(p,f,it),0)),go=(k,rest,sum,L)=>{if(sum>best[0])best=[sum,L];for(let j=k;j<M.length;j++)if(pw[j+1]<=rest&&S[j]>0)go(j,rest-pw[j+1],sum+S[j],[...L,j])};go(0,pw[0],0,[]);for(const j of best[1])r.push(...M[j].map(f=>({...f,m:0})))}
  else if(M.length){const c=srcC(it),x=c?.fx.find(f=>f.op==='mx')?.a[0],mx=x==='k'?(it?.kick?2:1):x==='c'?(hasCmd(p)?2:1):+(x||1),b=M.map(g=>[g.reduce((a,f)=>a+fxScore(p,f,it),0),g]).sort((a,b)=>b[0]-a[0]);b.slice(0,mx).forEach(([s,g],k)=>{if(!k||s>1.5||(x==='2'&&k<2)){if(mu1)muAdd(mu1,g[0].op);r.push(...g.map(f=>({...f,m:0})))}})}
  for(const f of r){
    if(f.op==='K'){const t=bestTarget(p,f,it);if(f.a[0].includes('f')&&f.a[1][0]==='#'){const n=numAI(f.a[1].slice(1),p,it),q=foes(p).find(q=>q.life<=n);if(q||!t)f.tf=(q||top(p)).i}if(t&&f.tf==null){f.tg=t.i.id;const k=numAI(f.a[2]||'1',p,it);if(k>1){f.tgs=[f.tg];while(f.tgs.length<k){const y=bestTarget(p,{...f,no:f.tgs},it);if(!y)break;f.tgs.push(y.i.id)}}}}
    else if(f.op==='S'){const t=bestTarget(p,{a:[f.a[0],'x','1','',f.a[2]||'']},it);if(t)f.tg=t.i.id;if(t&&f.a[3]){f.tgs=[];for(const q of foes(p)){const y=bestTarget(p,{a:[f.a[0],'x','1','',f.a[2]||'']},it,i=>i.c===q.i);if(y)f.tgs.push(y.i.id)}}}
    else if('gwk rsk cgh'.includes(f.op)||f.op==='xp'&&f.a[1]==='T')f.tf=top(p).i;
    else if(f.op==='nbl'){const t=bestTarget(p,{a:['c','x']},it);if(t)f.tg=t.i.id}
    else if(f.op==='G'&&f.a[0]!=='A'){const q=[...foes(p)].sort((a,b)=>gv(b)-gv(a))[0];if(q)f.tf=q.i}
    else if(ctWho(f)==='T'){const L=ctAim(p,f,it),k=f.op==='P'?numAI(f.a[3]||'1',p,it):1;if(L[0]){f.tg=L[0].id;if(k>1&&L.length>1&&f.a[4]!=='d')f.tgs=L.slice(0,k).map(i=>i.id)}}
    else if(f.op==='P'&&f.a[1]==='G')f.tf=f.a[0][0]==='-'?top(p).i:p.i;
    else if(f.op==='fz'){const t=bestTarget(p,{a:['c','x']},it);if(t)f.tg=t.i.id}
    else if(f.op==='H'&&f.a[1]==='T')f.tf=p.i;
    else if(f.op==='O'&&f.a[2]==='T')f.tf=foes(p).sort((a,b)=>threat(a)-threat(b))[0]?.i;
    else if((f.op==='L'||f.op==='E'||f.op==='Q'||f.op==='I')&&f.a[WI[f.op]]==='T')f.tf=f.op==='L'?(foes(p).find(q=>q.life<=numAI(f.a[0],p,it))||top(p)).i:top(p).i;
  }
  return r;
}
const gv=q=>q.gy.filter(i=>card(i).cr).reduce((a,i)=>a+val(i),0);
const top=p=>[...foes(p)].sort((a,b)=>threat(b)-threat(a))[0]||p;
const whoP=(w,p,f,it)=>w==='O'?foes(p):w==='A'?alive():w==='Y'?[p]:w==='P'?[G.players[G.active]]:w==='X'?[G.players[it?.xc??it?.subj?.c??-1]].filter(Boolean):w==='F'?[G.players[it?.def??-1]].filter(Boolean):w==='U'?[G.players[cxo(it).tp??p.i]]:w==='Z'?[G.players[cxo(it).tg?.c??-1]].filter(Boolean):f.tf!=null?[G.players[f.tf]]:[];
// n überschreibt die Zahl (für dich einstellbar)
const MI={v:(f,p,it)=>.35*numAI(f.a[0],p,it),w:(f,p,it)=>.3*numAI(f.a[0],p,it),Z:()=>10,nu:f=>f.a[0]==='D'&&f.a[3]!=='C'?1.8*f.a[1]:0,hi:()=>1,im:(f,p,it)=>-.6*numAI(f.a[0],p,it),lvu:()=>1.5,slv:()=>1,dg:f=>f.a[2]==='hand'?.9:0,pk:()=>.9,sus:()=>2,hx:()=>1,U:f=>f.a[0]==='t'?2.2:f.a[0]==='x'?2.4:0};
let AD=0;
function apply(f,p,src,n,it){if(AD>60)return;it??={};if(f.cnd?.[0]==='>'&&!cond(f.cnd,p,src,it))return;const S0=SRC;SRC=src;if(!AD)G.an=(G.an||0)+1;if(G.sim&&p.i===G.me&&MI[f.op])G.mi+=MI[f.op](f,p,it);AD++;try{if(f.tgs&&f.op==='P'&&f.a[4]==='d'){const z=n??num(f.a[0],p,it)??1,L=f.tgs;L.forEach((x,k)=>{const m=Math.floor(z/L.length)+(k<z%L.length?1:0);if(m)apply0({...f,tgs:null,tg:x},p,src,m,it)})}else if(f.tgs&&!NOLOOP.has(f.op))for(const x of f.tgs)apply0({...f,tgs:null,mlt:f.tgs.length>1,...tgo(x)},p,src,f.op==='J'?1:n,it);else apply0(f,p,src,n,it)}finally{AD--;SRC=S0}}
function apply0(f,p,src,n,it){
  it??={};if(it.id==null&&src)it.id=src.id;if(G.over)return;const a=f.a,N=s=>n??(p.ai?numAI(s,p,it):num(s,p,it)??1),me=p.ai?p.name:'Du',sn=src?card(src).n:'';
  const t=f.tg!=null?byId(f.tg):null,X=cxo(it);if(f.tf!=null)X.tp=f.tf;if(f.tg!=null&&f.op!=='rt'){const w=t?{c:t}:where(f.tg);if(w)X.tg={...info(w.c),o:w.c.o}}
  if(apply1(f,p,src,n,it)){sba();return}
  switch(f.op){
    case'K':
      if(f.tf!=null){const q=G.players[f.tf],d=dmgP(q,N(a[1].slice(1)),p,src,sn);log(p.i,`${sn}: ${d} Schaden an ${nm(q)}.`,q.i===0?'bad':'');break}
      if(t){const dz=strike(t,a[1],p,it||src,sn,n);if(dz>0&&!f.mlt&&src&&(card(src).inst||card(src).sorc))evp('ic',p,{amt:dz});if(a[6]==='L'&&!t.t){const w=where(t.id);if(w?.z==='ex')w.c.av=src.id}}break;
    case'S':if(t){const w=where(t.id);if(a[1]==='e'&&t.rb==null)t.rb=t.c;w.p.bf.splice(w.i,1);t.c=p.i;t.sick=1;p.bf.push(t);if(a[1]==='e'){t.tap=0;t.kw=(t.kw||'')+'H'}if(a[1]==='L'&&p.bf.some(i=>i!==t&&i.id!==src.id&&card(i).col.includes('W')&&!card(i).land))put(t,'L',1);log(p.i,`${me} ${p.ai?'übernimmt':'übernimmst'} ${card(t).n}.`,w.p.i===0?'bad':'')}break;
    case'W':{
      const L=all().filter(i=>matches(i,a[0])&&!(a[4]==='o'&&i.id===src?.id)&&!(a[2]==='O'&&i.c===p.i)&&!(a[2]==='X'&&i.c!==it?.xc)&&(!a[3]||fit(i,a[3],p)));if(!L.length)break;log(p.i,`${sn} räumt das Feld ab (${L.length} betroffen).`,'bad');
      if(p.i!==0&&L.some(i=>i.c===0))G.st.wipe++;
      X.wk=L.filter(i=>!isTok(i)&&!(a[1]==='d'&&has(i,'I'))).length;for(const i of L)if(where(i.id))strike(i,a[1],p,it||src,null,n);break}
    case'G':{const Q=a[0]==='A'?alive():f.tf!=null?[G.players[f.tf]]:[];
      if(a[0]==='1'){const q=Q[0],i=f.tg!=null?where(f.tg)?.c:q&&[...q.gy].sort((x,y)=>val(y)-val(x))[0];if(i){X.tg=info(i);move(i,'ex');log(p.i,`${sn} exiliert ${card(i).n} aus dem Friedhof.`,q.i===0?'bad':'')}}
      else for(const q of Q){if(q.gy.length)log(p.i,`${sn} exiliert den Friedhof von ${vnm(q)} (${q.gy.length}).`,q.i===0?'bad':'');q.ex.push(...q.gy);q.gy=[]}break}
    case'D':for(const q of whoP(a[1]==='T'&&f.tf==null?'Y':a[1],p,f,it))draw(q,N(a[0]));break;
    case'R':{const q=a[4]==='Z'?G.players[X.tg?.c??p.i]:p;for(let k=0;k<(q===p?N(a[0]):+a[0]||1);k++){const L=q.lib.filter(i=>card(i).land&&fit(i,a[2]||'Basic',q)),i=q.ai?bestLand(q,L):L[0];if(!i)break;if(a[1]==='b'){const r=move(i,'bf',{tap:a[3]==='u'?0:1});if(r){log(q.i,`${sn}: ${card(r).n} kommt ins Spiel.`,'q');etb(r);if(a[3]==='q')fractal(r)}}else move(i,'hand')}shuffle(q.lib);break}
    case'O':{const c=TOK[+a[1]];if('CZT'.includes(a[2]||'-')){const q=a[2]==='T'?G.players[f.tf??-1]:G.players[a[2]==='Z'?X.tg?.c??-1:it?.ctl??X.tg?.c??-1];if(q&&!q.dead){token(q,+a[1],N(a[0]));log(p.i,`${q.ai?q.name+' erhält':'Du erhältst'} ${N(a[0])}× ${c.n}.`)}break}const k=N(a[0]);if(k>0){if(a[2]==='A'){for(const q of alive())token(q,+a[1],k,a[3]==='t');log(p.i,`${sn}: Jeder Spieler erhält ${k}× ${c.n}.`);break}const R=token(p,+a[1],k,(a[3]||'').includes('t')||(a[3]||'').includes('a'));X.tok=R[0]?.id;if((a[3]||'').includes('a')&&G.cb?.p===p.i){const d=it.def??G.cb.atks[0]?.def;if(d!=null)for(const i of R)G.cb.atks.push({id:i.id,def:d})}if((a[3]||'').includes('x'))for(const i of R)i.eot='x';log(p.i,`${me} ${p.ai?'erzeugt':'erzeugst'} ${k}× ${c.n}${c.p?` ${c.p}/${c.q}`:''}.`)}break}
    case'L':{const k0=N(a[0]),DM=a[2]==='d';let k=k0;if(it)it.drain=0;const Q=whoP(a[1],p,f,it),z=Q.length===1&&Q[0].i===0;for(const q of Q){if(DM)k=dmgP(q,k0,p,src,sn);else hurt(q,k,sn);if(it)it.drain+=k}if(DM){if(k0>0&&Q.length)log(p.i,`${sn}: ${k} Schaden an ${Q.length>1?a[1]==='O'?'jedem Gegner':'allen':nm(Q[0])}.`,Q.some(q=>q.i===0)&&p.i?'bad':'')}else if(a[1]!=='Y'&&k>0&&Q.length)log(p.i,`${sn}: ${z?'du verlierst':Q.length===1?Q[0].name+' verliert':a[1]==='O'?'jeder Gegner verliert':'alle verlieren'} ${k} Leben.`,Q.some(q=>q.i===0)&&p.i?'bad':'');break}
    case'H':{const k=a[0]==='a'?(n??it?.drain??0):N(a[0]);if(a[1]&&a[1]!=='Y'){for(const q of whoP(a[1],p,f,it)){gain(q,k);log(q.i,`${q.ai?q.name+' erhält':'Du erhältst'} ${k} Leben.`,'q')}break}gain(p,k);if(k>2)log(p.i,`${me} ${p.ai?'erhält':'erhältst'} ${k} Leben dazu.`,'q');break}
    case'E':for(const q of whoP(a[2],p,f,it))edict(q,a[0],N(a[1]),sn,a[3],a[4],src.id);break;
    case'Q':if(a[2]==='r'){for(let k=Math.min(p.hand.length,N(a[0]));k-->0;){const h=pick(p.hand);(X.dc??=[]).push(info(h));log(p.i,`${sn}: ${card(h).n} wird zufällig abgeworfen.`,'q');move(h,'gy')}break}if(a[0]==='9')G.mxd=0;for(const q of whoP(a[1],p,f,it)){const k=Math.min(q.hand.length,N(a[0]));if(a[0]==='9')G.mxd=Math.max(G.mxd,q.hand.length);if(!k)continue;if(q.ai||a[0]==='9')for(let j=0;j<k;j++)move(a[0]==='9'?q.hand[0]:worst(q),'gy');else G.prompts.push({t:'disc',n:k,s:sn});log(p.i,`${sn}: ${q.i===0?'du wirfst':q.name+' wirft'} ${k} ab.`,q.i===0?'bad':'')}break;
    case'U':{if(!p.ai)break;const F=dynF(a[2],p,it),C=p.lib.filter(i=>!F||fit(i,F,p));for(let k=a[1]?numAI(a[1],p,it):1;k-->0;){const L=C.filter(i=>where(i.id)?.z==='lib'),i=L.length&&(G.sim||smart(p))&&!'gxb'.includes(a[0]||'-')?kiTutor(p,L,a[0]==='t'?'t':'hand'):L.sort((x,y)=>'gx'.includes(a[0]||'-')?(card(y).cr?val(y):0)-(card(x).cr?val(x):0):card(y).cmc+card(y).fx.length-card(x).cmc-card(x).fx.length)[0];if(!i)break;if(a[0]==='x'){move(i,'ex',{force:1});const w=where(i.id);if(w)w.c.av=src.id}else if(a[0]==='b'&&card(i).perm){const r=move(i,'bf',{c:p.i});if(r)etb(r)}else if(a[0]==='t'){shuffle(p.lib);move(i,'top',{force:1});log(p.i,`${sn}: eine Karte auf die Bibliothek.`,'q');return sba()}else{move(i,a[0]==='g'?'gy':'hand',{force:1});if(G.sim&&a[0]!=='g'){const w=where(i.id);if(w)w.c.tu=1}}}shuffle(p.lib);log(p.i,`${sn} durchsucht die Bibliothek.`,'q');break}
    case'J':{let k=n??(a[0]==='9'?99:numAI(a[0],p,it));const got=[];
      for(const q of a[1]==='E'?alive():[p]){let m=k;const ff={a:[a[0],a[1]==='E'?'Y':a[1],dynF(a[2],p,it)]};while(m-->0){const own=f.tg!=null&&q===p,i=own?(where(f.tg)?.z==='gy'?where(f.tg).c:null):reanT(q,ff);if(!i)break;const x=move(i,'bf',{c:q.i,tap:(a[3]||'').includes('t')?1:0});if(x){got.push(x);const z=a[3]||'';if(z.includes('f'))rawC(x,'finality',1);if(z.includes('-'))rawC(x,'m1',1);if(z.includes('+'))put(x,'p1',1);if(z.includes('h'))x.kw='H';if(z.includes('4')){x.bp=x.bq=4;if(!card(x).cr)x.ac=x.acp=1}if(z.includes('v')&&card(x).t.includes('Vehicle'))x.ac=x.acp=1;if(z.includes('e'))x.eot='x';if(z.includes('a')){const s=byId(src.id);if(s){s.at=x.id;s.ra=1;G.at=1;if(z.includes('n')&&(G.active!==p.i||G.cb))x.eot='s'}}}if(own)break}}
      if((a[3]||'').includes('a')&&!got.length){const s=byId(src.id);if(s)move(s,'gy')}
      if(got.length){if(!it.subj)it.subj=info(got[0]);X.tg??=info(got[0]);log(p.i,`${sn}: ${group(got.map(x=>card(x).n))} ${got.length>1?'kommen':'kommt'} aus dem Friedhof ins Spiel.`,p.ai?'bad':'');for(const x of got)if(byId(x.id))etb(x)}break}
    case'h':{let k=n??numAI(a[0],p,it);if(a[4]==='o'){const C=p.gy.filter(i=>fit(i,a[1],p)).sort((x,y)=>hv(p,x)-hv(p,y))[0];if(C){move(C,'hand');log(p.i,`${sn}: ${card(C).n} zurück auf die Hand.`)}break}if(f.tgs){for(const id of f.tgs){const w=where(id);if(w?.z==='gy'){move(w.c,a[2]==='t'?'top':'hand');log(p.i,`${sn}: ${card(w.c).n} ${a[2]==='t'?'auf die Bibliothek':'zurück auf die Hand'}.`)}}break}while(k-->0){const i=f.tg!=null&&where(f.tg)?.z==='gy'?where(f.tg).c:p.gy.filter(i=>fit(i,a[1],p)&&(a[3]!=='<'||card(i).cmc<(it.subj?.mv??99))).sort((x,y)=>hv(p,y)-hv(p,x))[0];if(!i)break;move(i,a[2]==='t'?'top':'hand');log(p.i,`${sn}: ${card(i).n} ${a[2]==='t'?'auf die Bibliothek':'zurück auf die Hand'}.`);if(f.tg!=null)break}break}
    case'i':{const w=where(src.id);if(w&&w.z!=='hand'&&w.z!=='lib'){move(w.c,'hand');log(p.i,`${sn} kehrt auf die Hand zurück.`)}break}
    case'v':for(let k=N(a[0]);k-->0&&p.lib.length;){const c=card(p.lib[0]);if(c.gy||(c.cr&&c.cmc>lands(p)+1)||(c.land&&lands(p)>5))move(p.lib[0],'gy',{force:1});else break}break;
    case'w':{const c=p.lib[0]&&card(p.lib[0]);if(c&&(c.land?lands(p)>5:c.cmc>lands(p)+3))p.lib.push(p.lib.shift());break}
    case'm':G.mon=p.i;log(p.i,p.ai?`${p.name} wird Monarch.`:'Du wirst Monarch.');break;
    case'k':{if(a[2]==='!'&&!t&&!p.ai){const i=byId(src.id);if(i)sacr(i);break}const L=p.bf.filter(i=>(a[1]?fit(i,a[1],p):card(i).land)&&i.id!==src.id),i=t||L.sort((x,y)=>(y.tap||0)-(x.tap||0)||(card(x).t.startsWith('Basic')?-1:1))[0];if(i)move(i,'hand');else if(a[2]==='!'){const j=byId(src.id);if(j)sacr(j)}break}
    case't':{const i=t||foes(p).flatMap(q=>q.bf).filter(i=>matches(i,a[0])&&!i.tap&&!has(i,'X')).sort((x,y)=>val(y)-val(x))[0];if(i){i.tap=1;log(p.i,`${sn} tappt ${card(i).n}.`,i.c===0&&p.i?'bad':'q')}break}
    case'n':for(const i of p.bf)if(fit(i,a[0],p)&&!(a[1]==='o'&&i.id===src.id))unt(i);break;
    case'b':{const i=byId(src.id);if(i){i.mp=(i.mp||0)+N(a[0]);i.mq=(i.mq||0)+(n??numAI(a[1],p,it));i.kw=(i.kw||'')+(a[2]||'')}break}
    case'p':{if(p.ai&&!t&&!a[3]&&a[4]){const c=p.bf.filter(i=>card(i).cr&&fit(i,a[4],p)).sort((x,y)=>val(y)-val(x))[0];if(!c)break;f={...f,tg:c.id};return apply0(f,p,src,n,it)}const i=a[3]==='Z'?byId(X.tg?.id):a[3]==='J'?byId(it.subj?.id):t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0];if(i){i.mp=(i.mp||0)+N(a[0]);i.mq=(i.mq||0)+(n??numAI(a[1],p,it));i.kw=(i.kw||'')+(a[2]||'')}break}
    case'e':{if(a[2]&&!t&&!f.tgs)break;const L=f.tgs?f.tgs.map(byId).filter(Boolean):a[0]==='A'?p.bf.filter(i=>card(i).cr):[t||p.bf.filter(i=>!card(i).land&&i.id!==src.id&&fl(i,'e').length).sort((x,y)=>val(y)-val(x))[0]].filter(Boolean);if(!L.length)break;
      log(p.i,`${sn}: ${L.length===1?card(L[0]).n+' blinkt':L.length+' Kreaturen gehen bis zum Zugende ins Exil'}.`);
      for(const i of L){const c=i.c;move(i,'ex',{force:1});if(a[0]==='A')(G.blk??=[]).push({id:i.id,c});else if(where(i.id)){const x=move(i,'bf',{c});if(x)etb(x)}}break}
    case'zg':if(p.ai){const L=p.gy.filter(i=>fit(i,a[0],p)&&canCast(p,i)).sort((x,y)=>spellScore(p,y)-spellScore(p,x));if(L[0]){const q=canCast(p,L[0]);cast(p,L[0],{pay:q,x:q.x})}}else if(t||f.tg!=null){const w=where(f.tg);if(w){w.c.gc=1;log(0,`${card(w.c).n} darf diesen Zug aus dem Friedhof gewirkt werden.`)}}break;
    case'nec':{const k=n??(p.ai?Math.max(0,Math.min(7-p.hand.length,p.life-16)):1);p.life-=p.ai?Math.max(0,k-1):Math.max(0,k-1);p.nec=(p.nec||0)+k;log(p.i,`${sn}: ${k} Karte${k===1?'':'n'} am Zugende.`);break}
    case'qc':{const i=byId(src.id);if(i){put(i,'qc',a[0]?N(a[0]):1);log(p.i,`${sn}: ${i.qc} Marken.`,'q')}break}
    case'tf':{const i=byId(src.id);if(i&&(card0(i).back||i.f)){i.f=i.f?0:1;i.tap=0;if(card(i).loy!=null)i.loy=card(i).loy;log(p.i,`${sn} verwandelt sich in ${card(i).n}.`,p.ai?'bad':'')}break}
    case'px':{const L=p.ex.filter(i=>i.av===src.id);for(const i of L){if(card(i).cr){const x=move(i,'bf',{c:p.i});if(x)etb(x)}else move(i,'hand');log(p.i,`${sn} bringt ${card(i).n}.`)}break}
    case'pl':for(let k=N(a[0]);k-->0;){const i=t||(f.tg!=null?where(f.tg)?.c:null)||bestLand(p,p.hand.filter(h=>card(h).land&&fit(h,a[1],p)));if(!i)break;const x=move(i,'bf',{tap:a[2]==='u'?0:1});if(!x)break;log(p.i,`${sn}: ${card(x).n} kommt ins Spiel.`,'q');etb(x);if(f.tg!=null)break}break;
    case'dt':{const L=(G.dt||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&(a[0]==='A'||w.p===p));const R=[];for(const w of L){const x=move(w.c,'bf',{c:w.p.i});if(x)R.push(x)}if(R.length)log(p.i,`${sn}: ${R.length} Karten kehren zurück.`,'bad');for(const x of R)etb(x);break}
    case'F':{const A=p.bf.filter(i=>card(i).cr),me1=a[0]==='S'?byId(src.id):f.me!=null?byId(f.me):A.filter(i=>fit(i,a[1],p)).sort((x,y)=>pow(y)-pow(x))[0];if(!me1||!card(me1).cr)break;
      const b=t||foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr&&!has(i,'X')&&tou(i)-(i.dmg||0)<=pow(me1)&&!has(i,'I')).sort((x,y)=>val(y)-val(x))[0];if(!b)break;if(a[3]){me1.mp=(me1.mp||0)+ +a[3];me1.mq=(me1.mq||0)+ +a[3]}const bz=x=>schad(G.players[x.c],x,G.players[(x===me1?b:me1).c],x===me1?b:me1,pow(x),0);if(a[2]){log(p.i,`${card(me1).n} fügt ${card(b).n} ${bz(me1)} Schaden zu.`,b.c===0&&p.i?'bad':'');hurtCr(b,bz(me1));break}
      log(p.i,`${card(me1).n} kämpft gegen ${card(b).n}.`,b.c===0&&p.i?'bad':'');const x=bz(me1),y=bz(b);hurtCr(b,x);if(byId(me1.id))hurtCr(me1,y);break}
    case'dc':case'du':{const mv=f.op==='dc'?N(a[0]):0,L=[];let hit=null;while(p.lib.length&&!hit){const i=p.lib.shift(),c=card(i);if(f.op==='dc'?!c.land&&c.cmc<=mv:fit(i,a[0],p))hit=i;else L.push(i)}
      p.lib.push(...shuffle(L));if(!hit)break;p.lib.unshift(hit);const c=card(hit);
      if(f.op==='du'){if(a[1]==='b'){const x=move(hit,'bf',{c:p.i});log(p.i,`${sn} bringt ${c.n} ins Spiel.`,p.ai?'bad':'');if(x)etb(x)}else{move(hit,'hand');log(p.i,`${sn}: ${c.n} auf die Hand.`)}}
      else{log(p.i,`${sn}: Discover ${mv} findet ${c.n}.`,p.ai?'bad':'');cast(p,hit,{pay:{},x:0})}break}
    case'fcx':{const w=where(f.tg);if(w)freeCast(p,w.c);break}
    case'et2':if(!p.ai){for(const q of alive()){const i=q.lib[0];if(!i)continue;move(i,'ex',{force:1});log(p.i,`${sn} exiliert ${card(i).n} von ${vnm(q)}.`,'q');if(!card(i).land)p.tr.unshift({id:G.nid++,s:src.id,n:sn,src:{...src},f:{tr:'k',op:'fcx',a:[card(i).n.replace(/,/g,'‚')],pay:'|',tg:i.id},it:{},g:G.nid++})}break}
    for(const q of alive()){const i=q.lib[0];if(!i)continue;const c=card(i);move(i,'ex',{force:1});log(p.i,`${sn} exiliert ${c.n} von ${vnm(q)}.`,'q');const w=where(i.id);if(!c.land&&w&&K(c,'C').length===0&&(!c.aura||p.ai))cast(p,w.c,{pay:{},x:0})}break;
    case'cp':{if(!it.nd){const z=all().filter(s=>card(s).aT&&(s.c===p.i||card(s).fx.some(f=>f.op==='tdb'&&f.a[0]==='A'))).length;if(z){const T0=t?.id??f.tg;for(let k=Math.min(8,2**z);k-->0;)apply0({...f,tg:T0},p,src,undefined,{...it,nd:1});break}}const[w,flt,e,k,pt,ac]=a;let o=t;if(w==='S')o=byId(src.id)||src;else if(!o){const L=(w==='A'?all():p.bf).filter(i=>fit(i,flt,p)&&i.id!==src.id&&!card(i).land&&!card(i).aura&&!(card(i).leg&&!pt&&i.c===p.i));o=L.sort((x,y)=>val(y)+fl(y,'e').length*1.5-val(x)-fl(x,'e').length*1.5)[0]}
      if(!o||p.bf.length>70)break;const n={id:G.nid++,o:p.i,c:p.i,sick:1,tk:1};if(o.t!=null)n.t=o.t;else if(o.cu)n.cu=o.cu;else{n.k=o.k;if(o.f)n.f=1}X.tok=n.id;
      if(ac)n.ac=1,n.acp=1;if(o.prt){n.prt=1;n.bp=o.bp;n.bq=o.bq}if(a[6]==='t')n.tap=1;if(pt){const[x,y]=pt.split('/');n.bp=+x;n.bq=+y}if(k)n.kw=k;if(e)n.eot=e;if(card(n).loy!=null)n.loy=card(n).loy;entC(n,p);p.bf.push(n);log(p.i,`${sn}: Kopie von ${card(n).n}${pt?' als '+pt:''}${e?' bis zum Zugende':''}.`,'');evp('tc',p,{subj:info(n)});etb(n);break}
    case'ut':{if(a[1]&&p.ai){for(const i of p.bf.filter(i=>i.tap&&fit(i,a[0],p)).slice(0,+a[1]))unt(i);break}const i=t||p.bf.filter(i=>i.tap&&fit(i,a[0],p)).sort((x,y)=>(card(y).mana?1:0)-(card(x).mana?1:0)||val(y)-val(x))[0];if(i)unt(i);break}
    case'pa':for(let k=N(a[0]);k-->0;){const L=p.hand.filter(h=>fit(h,a[1],p)&&card(h).perm),i=t||(f.tg!=null?where(f.tg)?.c:L.sort((x,y)=>val(y)-val(x))[0]);if(!i)break;const x=move(i,'bf',{c:p.i,tap:a[2]?1:0});if(x){const z=a[2]||'';log(p.i,`${sn}: ${card(x).n} kommt aus der Hand ins Spiel.`,p.ai?'bad':'');if(z.includes('h'))x.eot='h';if(z.includes('a')&&G.cb?.p===p.i){const d=it.def??G.cb.atks[0]?.def;if(d!=null)G.cb.atks.push({id:x.id,def:d})}etb(x)}if(f.tg!=null)break}break;
    case'cw':{const i=byId(src.id);if(i){i.ac=1;log(p.i,`${sn} wird bemannt.`,'q');for(const id of i.cwl||[]){const x=byId(id);if(x)queue(p,x,fl(x,'cr'),{subj:info(i)})}queue(p,i,fl(i,'cwd'),{subj:info(i)})}break}
    case'et':for(const i of p.bf)i.eot=null;if(G.active===p.i){G.ett=1;log(p.i,`${me} ${p.ai?'beendet':'beendest'} den Zug vorzeitig (${sn}). Kopien auf Zeit bleiben.`,p.ai?'bad':'')}else log(p.i,`${sn}: Zug von ${vnm(G.players[G.active])} wird beendet.`);
      G.stack=[];if(G.active!==p.i||!p.ai)G.ett=1;break;
    case'sv':{const mv=it.sac?.mv??3,L=p.lib.splice(0,8);let left=mv,n=2;const R=[];for(const i of [...L].filter(i=>{const c=card(i);return c.t.includes('Artifact')&&!c.cr&&!c.land}).sort((x,y)=>card(y).cmc-card(x).cmc))if(n&&card(i).cmc<=left){left-=card(i).cmc;n--;R.push(i)}
      p.lib.push(...shuffle(L.filter(i=>!R.includes(i))));for(const i of R){p.lib.unshift(i);const x=move(i,'bf',{c:p.i});log(p.i,`${sn}: ${card(x).n} kommt ins Spiel.`);etb(x)}break}
    case'at':if(t)attach(byId(src.id)||src,t);break;
    case'?':if(p.ai)log(p.i,`${sn}: „${(a.join(',')||'Wirkung').replace(/‚/g,',').replace(/\u037e/g,';')}“ (nicht automatisch)`,'q');break;
    case'ss':{const i=byId(src.id);if(i){log(p.i,`${sn} wird geopfert.`,'q');sacr(i)}break}
    case'xs':{const w=where(src.id);if(w)move(w.c,'ex');break}
    case'us':{const i=byId(src.id);if(i)unt(i);break}
    case'pr':{let k=a[0]?N(a[0]):1;const z=k;for(;k-->0;){for(const i of[...p.bf]){if(i.p1>0)put(i,'p1',1);if(i.loy>0)put(i,'loy',1);if(i.qc)put(i,'qc',1);for(const q in i.ct||{})if(!/^(stun|finality|.)$/.test(q))put(i,q,1)}
      for(const q of foes(p)){for(const i of q.bf){if(i.p1<0)rawC(i,'m1',1);if(cnt(i,'stun'))rawC(i,'stun',1)}if(q.pm?.poison)putP(q,'poison',1)}for(const q of['energy','experience'])if(p.pm?.[q])putP(p,q,1)}if(z)log(p.i,`${sn}: Proliferate${z>1?` ${z}-mal`:''}.`,p.ai?'bad':'');break}
    case'ep':{const i=byId(src.id),c=p.lib[0];if(!c)break;if(card(c).land){move(c,'hand');log(p.i,`${sn} erkundet: ${card(c).n} auf die Hand.`)}else{if(i)put(i,'p1',1);log(p.i,`${sn} erkundet und wächst.`);if(p.ai&&hv(p,c)<3)move(c,'gy',{force:1})}break}
    case'im':{const k=N(a[0]);if(p.ai){draw(p,k);break}for(let j=0;j<k&&p.lib.length;j++){const c=p.lib[0];move(c,'ex',{force:1});const w=where(c.id);if(w)w.c.im=G.turns;log(0,`${sn}: ${card(c).n} liegt im Exil und darf gespielt werden.`)}break}
    case'B':{const x=N(a[0]),y=n??numAI(a[1],p);for(const i of p.bf)if(a[4]==='o'&&i.id===src.id)continue;else if(a[3]==='P*'||card(i).cr&&fit(i,a[3],p)){i.mp=(i.mp||0)+x;i.mq=(i.mq||0)+y;i.kw=(i.kw||'')+(a[2]||'')}log(p.i,`${sn}: ${a[3]&&a[3]!=='P*'?'Passende Kreaturen':'Team'} erhält ${x||y?`+${x}/+${y}`:'Fähigkeiten'} bis zum Zugende.`.replace('Passende Kreaturen erhält','Passende Kreaturen erhalten'));break}
    case'P':case'ct':case'dbc':{const ng=f.op==='P'&&a[0][0]==='-',K0=f.op==='ct'?a[0]:ng?'m1':'p1',w=f.op==='dbc'?a[0]:f.op==='ct'?a[2]:a[1],ft=f.op==='dbc'?a[1]:f.op==='ct'?a[3]:a[2],nv=f.op==='ct'?a[1]:a[0],own=p.bf.filter(x=>card(x).cr&&fit(x,dynF(ft,p,it),p)),hst=ng||K0==='stun';
      const L=w==='A'?own:w==='O'?own.filter(x=>x.id!==src.id):w==='X'?[byId(byId(src.id)?.at)]:w==='J'?[byId(it.subj?.id)]:w==='Z'?[byId(X.tg?.id)]:w==='N'?[byId(X.tok)]:w==='G'?(f.tf!=null?G.players[f.tf]:p).bf.filter(x=>card(x).cr):w==='Q'?foes(p).flatMap(q=>q.bf).filter(x=>card(x).cr&&fit(x,ft,p)):w==='T'?[t||(p.ai||f.auto?ctAim(p,f,it)[0]:null)]:[byId(src.id)];
      const D=[];for(const j of L){if(!j||!byId(j.id))continue;const v=f.op==='dbc'?cnt(j,'p1'):nv==='its'?tou(j):n??(p.ai?numAI:(x,q,z)=>num(x,q,z)??1)(ng?nv.slice(1):nv,p,it),k=put(j,K0,v);if(k)D.push([j,k])}
      if(D.length)log(p.i,`${sn}: ${D.length>3?`${D.length} Kreaturen erhalten Marken`:D.map(([j,k])=>`${card(j).n} erhält ${k}× ${ctN(K0)}`).join(', ')}.`,hst&&D.some(([j])=>!j.c)&&p.i?'bad':'q');break}
    case'bol':{const i=p.bf.filter(x=>card(x).cr).sort((x,y)=>tou(x)-tou(y)||val(y)-val(x))[0];if(i){const k=put(i,'p1',N(a[0]));log(p.i,`${sn}: Bolster, ${card(i).n} erhält ${k}× +1/+1.`,'q')}break}
    case'adp':{const i=byId(src.id);if(i&&!cnt(i,'p1')){const k=put(i,'p1',N(a[0]));log(p.i,`${sn} passt sich an: ${k}× +1/+1.`)}break}
    case'mons':{const i=byId(src.id);if(i&&!i.mons){i.mons=1;const k=put(i,'p1',N(a[0]));log(p.i,`${sn} wird monströs: ${k}× +1/+1.`,p.ai?'bad':'');queue(p,i,fl(i,'mo'),{subj:info(i),amt:k})}break}
    case'mva':{const von=a[0]==='S'?byId(src.id):null,zu=t||(p.ai?ctAim(p,{op:'P',a:['1','T']},it)[0]:null);if(!von||!zu||von===zu)break;const K=[];if(von.p1>0)K.push(['p1',von.p1]);if(von.p1<0)K.push(['m1',-von.p1]);for(const k in von.ct||{})K.push([k,von.ct[k]]);for(const[k,n]of K){take(von,k,n);put(zu,k,n)}if(K.length)log(p.i,`Alle Marken wandern von ${card(von).n} auf ${card(zu).n}.`);break}
    case'erb':{const i=byId(src.id),s=it.subj;if(i&&s?.cl)for(const[k,n]of s.cl)put(i,k,n);if(i&&s?.cl?.length)log(p.i,`${sn} übernimmt die Marken von ${s.n}.`,'q');break}
    case'ren':{const i=byId(src.id);if(i&&!i.ren){i.ren=1;const k=put(i,'p1',N(a[0]));log(p.i,`${sn} wird ruhmreich: ${k}× +1/+1.`)}break}
    case'van':{const i=byId(src.id);if(!i)break;if(a[0]==='f'?!cnt(i,'fade'):cnt(i,'time')===1){if(a[0]!=='f')take(i,'time',1);log(p.i,`${sn}: Die letzte Zeitmarke ist weg.`,'q');sacr(i)}else take(i,a[0]==='f'?'fade':'time',1);break}
    case'pds':{const y=pdZ(p);if(y){if(G.pds?.t!==G.turns)G.pds={t:G.turns,L:[]};G.pds.L.push(y.c.id);log(p.i,`${sn}: ${card(y.c).n} fügt diesen Zug keinen Schaden zu.`,p.ai?'bad':'good')}break}
    case'zfk':{const z=X.tg&&byId(X.tg.id);if(!z)break;const L=[];if(src.p1>0)L.push(['p1',src.p1]);if(src.qc)L.push(['qc',src.qc]);for(const k in src.ct||{})L.push([k,src.ct[k]]);for(const[k,n]of L)put(z,k,n);if(L.length)log(p.i,`${sn}: Die Marken gehen auf ${card(z).n}.`,'q');const q=p.bf.find(s=>card(s).eq&&s.at==null&&s.lat===src.id);if(q)attach(q,z);break}
    case'rmc':{const i=a[2]==='T'?t:byId(src.id);if(i){const k=Math.min(cnt(i,a[0]),a[1]==='a'?99:N(a[1]));if(k){take(i,a[0],k);log(p.i,`${card(i).n}: ${k}× ${ctN(a[0])} entfernt.`,'q')}}break}
    case'spm':for(const q of whoP(a[2],p,f,it))putP(q,a[0],N(a[1]));break;
    case'sdl':{const i=byId(src.id);if(i){i.sad=G.turns;log(p.i,`${sn} ist bis zum Zugende gesattelt.`,'q')}break}
    case'gf':{const q=foes(p).sort((x,y)=>threat(x)-threat(y))[0];if(q){draw(q,1);log(p.i,`${sn}: ${q.name} bekommt das Geschenk und zieht eine Karte.`)}break}
    case'brw':{const Q=f.tgs?f.tgs.map(x=>G.players[+String(x).slice(1)]).filter(Boolean):p.ai?foes(p):[];for(const q of Q)draw(q,1);const i=byId(src.id);if(i)put(i,'qc',1+Q.length);log(p.i,`${sn}: ${Q.length?Q.map(q=>q.name).join(', ')+(Q.length>1?' ziehen':' zieht')+' je eine Karte, ':''}${1+Q.length} Zutatenmarken.`);break}
    case'M':{const dv=a[1]==='dv'&&[...'WUBRG'].sort((x,y)=>(num('v'+y,p,it)||0)-(num('v'+x,p,it)||0))[0],k=dv?num('v'+dv,p,it)||0:N(a[1]),ky=dv||a[0];if(!p.ai||G.sim||smart(p)){p.pool[ky]=(p.pool[ky]||0)+k;log(p.i,`${sn}: ${k} Mana${p.ai?'':' im Vorrat'}.`,'q')}break}
    case'I':if(p.ai&&a[1]==='Y'&&p.lib.length<25)break;for(const q of whoP(a[1],p,f,it)){const L=[];for(let k=N(a[0]);k-->0&&q.lib.length;){L.push(q.lib[0]);move(q.lib[0],'gy',{force:1})}(X.ml??=[]).push(...L.map(i=>i.id));if(L.length)log(p.i,`${sn}: ${q.ai?q.name+' millt':'du millst'} ${q.ai&&L.length>4?L.length:group(L.map(i=>card(i).n))}.`,q.i===0&&p.i?'bad':'q')}break;
    case'Z':G.tasks.unshift({t:'turn',p:p.i,x:1});log(p.i,`${me} ${p.ai?'bekommt':'bekommst'} einen Extrazug.`,p.ai?'bad':'');break;
    case'V':G.fog=1;break;
    case'X':{const back=alive().map(q=>[q,q.gy.filter(i=>card(i).cr)]);for(const i of all())if(card(i).cr&&where(i.id))move(i,'gy');for(const [q,L] of back)for(const i of L)if(where(i.id)?.z==='gy'){const r=move(i,'bf',{c:q.i});etb(r)}log(p.i,`${sn}: Alle Kreaturen tauschen mit den Friedhöfen.`,'bad');break}
  }
  sba();
}
const CN={ingredient:'Zutat',supply:'Vorrat',verse:'Vers',spore:'Sporen',storage:'Speicher',depletion:'Erschöpfung',ice:'Eis',wish:'Wunsch',divinity:'Göttlichkeit',fade:'Schwund',level:'Stufe',p1:'+1/+1',m1:'−1/−1',loy:'Loyalität',lo:'Kapitel',qc:'Marke',stun:'Betäubung',shield:'Schild',finality:'Finality',charge:'Ladung',oil:'Öl',time:'Zeit',quest:'Quest',F:'Flug',R:'Reichweite',T:'Trampel',H:'Eile',V:'Wachsam',D:'Todesber.',L:'Lebensv.',1:'Erstschlag',2:'Doppelschlag',I:'Unzerstörbar',X:'Fluchsicher',M:'Bedrohlich'};
const ctN=k=>CN[k]||k[0].toUpperCase()+k.slice(1);
const nm=q=>q.ai?q.name:'dich',vnm=q=>q.ai?q.name:'dir';
// Schadensverdoppler und Verhinderung: P fügt mit Quelle s dem Spieler q (oder dessen Karte t) n Schaden zu
let SRC=null;
// geholtes Land wird dauerhaft eine 0/0-Fractal-Kreatur mit einer Marke je Land, das diesen Zug kam
function fractal(i){const p=G.players[i.c],n=p.bf.filter(x=>card(x).land&&x.ent===G.turns).length;i.an=i.anp='0~0~~Fractal';put(i,'p1',n);log(p.i,`${card(i).n} wird eine Fractal-Kreatur mit ${n} Marke${n===1?'':'n'}.`,'q')}
function schad(P,s,q,t,n,cb){
  if(n<=0)return 0;if(s&&G.pds?.t===G.turns&&G.pds.L.includes(s.id))return 0;if(s&&t&&t.id!=null&&(s.k||s.t!=null)&&protL(t).some(f=>costHit(card(s),f.a[0])))return 0;if(cb&&t&&t.ndm===G.turns)return 0;let m=1,add=0,h=0;
  for(const z of all()){if(!card(z).aD)continue;for(const f of card(z).fx)if(f.op==='sd'&&f.tr==='N'&&(!f.cnd||cond(f.cnd,G.players[z.c],z))){const a=f.a;
    if(a[1]==='Y'&&z.c!==P.i||a[1]==='a'&&(z.c!==P.i||s?.id===z.id)||a[2]==='O'&&q.i===z.c||a[2]==='Y'&&q.i!==z.c||a[3]==='n'&&cb||a[4]&&!(s&&fit(s,a[4],P))||a[5]&&!(t&&fit(t,a[5],q))||a[6]&&t?.id===z.id)continue;
    if(a[0][0]==='x')m*=+a[0].slice(1);else if(a[0][0]==='+')add+=+a[0].slice(1);else if(a[0]==='h')h++;else return 0}}
  n=n*m+add;while(h-->0)n=Math.floor(n/2);return n}
function dmgEv(P,s,q,n,cb){ // Auslöser „fügt einem Spieler Schaden zu“
  const i=s&&byId(s.id);if(i)i.hy=q.i+'-'+G.turns;if(!s)return;const X={subj:info(s),xc:q.i,def:q.i,amt:n};if(i)queue(P,i,fl(i,'dpS'),X);
  for(const z of[...P.bf]){queue(P,z,fl(z,'dp').filter(f=>fit(s,f.flt,P)),X);const L=fl(z,'dp1').filter(f=>fit(s,f.flt,P));if(L.length){const k='d'+z.id+':'+q.i+':'+(cb?'c'+cb:G.an);if(!(G.once??={})[k]){G.once[k]=1;queue(P,z,L,X)}}}}
function dmgP(q,n,P,s,sn){
  n=schad(P,s,q,null,n,0);if(n<=0||q.dead)return 0;if(q.palm&&P!==q){q.palm=0;log(q.i,`Deflecting Palm verhindert ${n} Schaden und wirft ihn zurück.`,'good');dmgP(P,n,q,{k:'Deflecting Palm',id:-1,c:q.i,o:q.i},'Deflecting Palm');return 0}
  hurt(q,n,sn,1);const i=s&&byId(s.id);if(i&&has(i,'L'))gain(P,n);if(n>=5)evp('d5',P);dmgEv(P,s,q,n,0);return n}
const shield=(t,n)=>n>1&&G.players[t.c].bf.some(s=>s.id!==t.id&&card(s).fx.some(f=>f.op==='pv'&&fit(t,f.a[0],G.players[t.c])))?1:n;
function hurtCr(t,n,late){if(n<=0)return;n=shield(t,n);if(cnt(t,'shield')){take(t,'shield',1);log(t.c,`Die Schildmarke schützt ${card(t).n}.`,'q');return}t.dmg=(t.dmg||0)+n;if(t.dmg>tou(t)&&!(G.exd??=[]).includes(t.c))G.exd.push(t.c);if(late){late.push([t,n]);return}enrage(t,n)}
function enrage(t,n){const p=G.players[t.c],u=info(t),it={subj:u,amt:n};if((G.ed||0)>7)return;G.ed=(G.ed||0)+1;queue(p,t,fl(t,'dd').filter(f=>f.flt==null),it);for(const s of atts(t))queue(G.players[s.c],s,fl(s,'xdd'),{...it,xc:p.i});for(const s of[...p.bf])if(where(s.id)?.z==='bf')queue(p,s,fl(s,'dd').filter(f=>f.flt!=null&&fit(t,f.flt,p)),it);G.ed--}
function strike(i,m,p,it,sn,n){
  const c=card(i),me=i.c===0&&p.i!==0;
  if(m==='d'&&has(i,'I')){if(sn)log(p.i,`${c.n} ist unzerstörbar.`);return}
  if(m[0]==='#'){const z=SRC&&byId(SRC.id),d=schad(p,SRC,G.players[i.c],i,n??numAI(m.slice(1),p,it),0);if(sn)log(p.i,`${sn}: ${d} Schaden an ${c.n}.`,me?'bad':'');if(d<=0)return 0;i.dmt=G.turns;if(c.loy!=null)i.loy-=d;else{hurtCr(i,d);if(z&&has(z,'D')&&!has(i,'I'))i.dmg=999}if(z&&has(z,'L'))gain(p,d);return d}
  if(m[0]==='-'){const d=n??numAI(m.slice(1),p,it);i.mp=(i.mp||0)-d;i.mq=(i.mq||0)-d;if(sn)log(p.i,`${sn}: ${c.n} erhält −${d}/−${d}.`,me?'bad':'');return}
  if(m==='d'&&(i.rg||cnt(i,'shield'))){const sh=cnt(i,'shield');if(sh)take(i,'shield',1);else{i.rg--;i.tap=1;i.dmg=0}log(i.c,`${c.n} überlebt (${sh?'Schildmarke':'Regeneration'}).`);return}
  if(me&&sn)G.st.rem++;
  if(sn)log(p.i,`${sn} ${{d:'zerstört',x:'exiliert',h:'schickt auf die Hand:',s:'mischt weg:',q:'opfert'}[m]} ${c.n}.`,me?'bad':'');
  if(m==='q')sacr(i);else move(i,{d:'gy',x:'ex',h:'hand',s:'lib'}[m]);
}
function edict(q,ts,n,sn,flt,g,xid){
  let L=q.bf.filter(i=>matches(i,ts)&&!(g==='o'&&i.id===xid)&&(!flt||fit(i,flt,q)));if(g==='g'&&L.length){const m=Math.max(...L.map(i=>card(i).cmc));L=L.filter(i=>card(i).cmc===m);flt='mv'+m}if(!L.length)return;
  if(q.ai)for(const i of L.sort((a,b)=>val(a)-val(b)).slice(0,n)){log(q.i,`${q.name} opfert ${card(i).n}.`);sacr(i)}
  else G.prompts.push({t:'sac',n:Math.min(n,L.length),ts,flt,s:sn,no:g==='o'?xid:undefined});
}
// Trigger
const RNG=[[],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y'],['k:D,1,Y','k:Q,1,Y','h:L,3,O']];
const fl=(i,tr)=>i.ring&&(tr==='k'||tr==='h')?[...card(i).fx,...(i.gx||[]).map(pfx),...RNG[Math.min(3,(G.players[i.c].ring||1)-1)].map(pfx)].filter(f=>f.tr===tr):i.gx?[...card(i).fx,...i.gx.map(pfx)].filter(f=>f.tr===tr):card(i).fx.filter(f=>f.tr===tr);
// Ereignis für eigene Karten (evp) oder mit betroffener Karte und Filter (ev)
function lgiB(){for(const b of(G.bk2||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'){const x=move(w.c,'bf',{c:w.c.o});if(x){x.kw='H';etb(x)}}}}
function evp(tr,p,it={}){if(tr==='bc'&&G.bk2?.length)lgiB();if((G.ed||0)>7)return;G.ed=(G.ed||0)+1;for(const s of[...p.bf])if(fl(s,tr).length&&where(s.id)?.z==='bf'){if(tr==='gl'){if(s.gla===G.an)continue;const L=fl(s,tr).filter(f=>fit(it.gf,f.flt,p));if(L.length){s.gla=G.an;queue(p,s,L,{subj:it.subj})}continue}queue(p,s,fl(s,tr),{...it})}G.ed--}
function ev(tr,p,i,u,it={}){if((G.ed||0)>7)return;G.ed=(G.ed||0)+1;for(const s of[...p.bf]){if(where(s.id)?.z!=='bf')continue;queue(p,s,fl(s,tr).filter(f=>fit(i,f.flt,p)&&!(s.atp!=null&&s.atp!==i.c)),{...it,subj:u})}G.ed--}
const payable=(p,f,src)=>{if(f.pay[0]==='^'&&!f.tgs)return reanL(p,f,{...src}).some(i=>i.id!==src.id)&&exOk(p,extras(f.pay.split('|')[1]),src.id)?{first:1}:null;const x=extras(f.pay.split('|')[1]),pl=planPay(p,parseCost(payStr(p,f)));if(!pl||!exOk(p,x,src.id)||x.fl.includes('x'))return null;return{pl,ex:x}};
function aiSac(p,s,self){return sacPool(p,s,self).sort((a,b)=>val(a)-val(b)).slice(0,s.n)}
function queue(p,src,fs,it={}){
  if(fs.some(f=>f.cnd)){const C={};fs=fs.filter(f=>!f.cnd||f.cnd[0]==='>'||(C[f.cnd]??=cond(f.cnd,p,src,it)))}
  if(!fs.length||p.dead)return;
  // Auslöser verdoppeln (Harmonic Prodigy, Wayta)
  if(!it.db&&fs[0].tr!=='S'&&!/^[aLqoy]/.test(fs[0].tr))for(const{s,f}of stat(p,'db'))if((!f.a[0]||fit(src,f.a[0],p)&&s.id!==src.id)&&(!f.a[1]||f.a[1]===fs[0].tr)&&(!f.a[2]||(it.subj?.t||'').includes(f.a[2])))queue(p,src,fs,{...it,db:1,g:null});
  it={...it,g:it.g??G.nid++};
  if(!p.ai){const gs={};let mo=null;for(const f of fs){const g=f.pay?(gs[f.pay]??=G.nid++):0;
      if('DOLHP'.includes(f.op)&&/^(n|a|g|sp|st|dn|o2|eau|lg|c1|cs|c:|tc|pe)/.test(f.a[0])&&!f.pay&&f.m!==1&&!fs.slice(0,fs.indexOf(f)).some(g=>['P','ct','J','O','I','E','U'].includes(g.op))&&num(f.a[0],p,{...it,id:src.id})===0)continue;
      if(f.m===1){if(!mo){const x=card(src).fx.find(f=>f.op==='mx')?.a[0];mo={id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{tr:f.tr,op:'mo',a:[x==='k'?(it.kick?'2':'1'):x==='c'?(hasCmd(p)?'2':'1'):x||'1'],pay:f.pay,cnd:f.cnd},it:{...it},x:it.x,ctl:it.ctl,g,opts:[]};const pw=card(src).fx.find(f=>f.op==='pw');if(pw)mo.pw=pw.a.map(Number);p.tr.push(mo)}const mu=card(src).fx.some(f=>f.op==='mxu')&&byId(src.id);if(mu&&mu.mu?.t===G.turns&&mu.mu.L.includes(f.op)){mo.skip=1;continue}mo.skip=0;mo.opts.push([{...f,m:0,pay:null}]);continue}
      if(f.m===2&&mo){if(mo.skip)continue;mo.opts.at(-1).push({...f,m:0,pay:null});continue}
      const o=p.tr.find(t=>t.s===src.id&&t.f.tr===f.tr&&t.f.op===f.op&&t.f.a.join()===f.a.join()&&!f.pay&&!f.cnd&&fs.length===1&&JSON.stringify(t.it.subj?.p)===JSON.stringify(it.subj?.p)&&t.it.amt===it.amt);
      if(o&&'OLHDPIb'.includes(f.op)&&f.a[0]!=='@'&&!needT2(f)){o.k=(o.k||1)+1;continue}
      p.tr.push({id:G.nid++,s:src.id,n:card(src).n,src:{...src},f:{...f},it:{...it},x:it.x,ctl:it.ctl,g})}return}
  if(fs[0].pay){const F=fs.filter(f=>f.pay===fs[0].pay),q=payAI(p,src,F,it);if(q){if(q.sac)it.sac=q.sac;Object.assign(cxo(it),{did:1,dc:q.dc});for(const f of F)if(F[0].tgs)f.tgs=F[0].tgs}else{fs=fs.filter(f=>f.pay!==F[0].pay);if(!fs.length)return}fs=fs.map(f=>f.pay===F[0].pay?{...f,pay:null}:f)}
  const c0={...src,...it,id:src.id},tf=aim(p,fs,c0);if(G.fix?.id===src.id){const f=tf.find(f=>'KS'.includes(f.op));if(f){f.tg=G.fix.tg;f.tf=G.fix.tf;if(f.tgs)f.tgs=null}}for(const f of tf)if(f.tg!=null&&!wardPay(p,f.tg))f.tg=f.tgs=null;
  if(tf.some(f=>hits0(f,{p:p.i,it})))G.stack.push({id:G.nid++,p:p.i,c:{...src},trig:1,fx:tf,ai:1,it});
  else runFx(p,src,tf,{...it,id:src.id})
}
const needT2=f=>f.a.includes('T')||f.op==='cp';
const trigs=fl;
function arrive(i){ // andere Karten reagieren auf das Erscheinen
  if(i.pe){const n=i.pe;delete i.pe;ctEv(i,n)}
  const p=G.players[i.c],u=info(i);if(card(i).land)p.le=(p.le||0)+1;
  for(const s of[...p.bf])if(s.id!==i.id)queue(p,s,fl(s,'n').filter(f=>fit(i,f.flt,p)),{subj:u});
  for(const s of all())if(s.id!==i.id)queue(G.players[s.c],s,fl(s,'nA').filter(f=>fit(i,f.flt,G.players[s.c])),{subj:u});
  for(const q of foes(p)){ev('m',q,i,u);if(!G.plg)ev('mq',q,i,u)}
}
// Hinweis, wenn ein Teil deiner Karte nicht von selbst läuft und es dafür keinen eigenen Haltepunkt gibt
function hint(p,i,c){if(!p.ai&&c.un&&!i.tk&&!c.fx.some(f=>f.op==='?'))p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:{tr:'S',op:'?',a:[]},it:{}})}
function etb(i,it={}){
  const p=G.players[i.c],c=card(i);if(!where(i.id))return;it={...it,g:null};
  if(c.aura&&c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')));else if(c.aura&&!p.ai)p.tr.push({id:G.nid++,s:i.id,n:c.n,src:{...i},f:{tr:'e',op:'at',a:[(k=>k==='L'?'l':k==='P'||k==='l'?k:'')(c.fx.find(f=>f.op==='K'&&f.tr==='N')?.a[0])]},it:{}});
  queue(p,i,fl(i,'e').filter(f=>f.op!=='C'),{...it,subj:info(i)});
  if(it.em)queue(p,i,p.bf.flatMap(s=>fl(s,'ne')),it);if(c.t.includes('Room'))queue(p,i,fl(i,'ul'),it);
  if(c.aura&&p.ai&&!c.fx.some(f=>f.op==='J'&&(f.a[3]||'').includes('a')))attach(i,auraHost(p,i));
  if(c.fx.some(f=>/^C1$/.test(f.tr))){i.lo=1;chapter(i)}
  hint(p,i,c);arrive(i);sba();
}
function chapter(i){const p=G.players[i.c],c=card(i),mx=Math.max(...c.fx.map(f=>+(f.tr.match(/^C(\d)$/)||[])[1]||0));log(p.i,`${c.n}: Kapitel ${i.lo}.`,'q');queue(p,i,fl(i,'C'+i.lo));if(i.lo>=mx&&byId(i.id))i.end=1}
function hostile(c){const k=c.fx.find(f=>f.op==='K'&&f.tr==='N');return k?.a[0]==='-'||c.fx.some(f=>f.op==='A'&&(/^-/.test(f.a[0])||/[ab]/.test(f.a[3]||'')))||c.fx.some(f=>/^x[ukz]/.test(f.tr)&&f.op==='L')}
function auraHost(p,i){const c=card(i),k=c.fx.find(f=>f.op==='K'&&f.tr==='N')?.a[0];if(k==='P')return{pl:top(p).i};if(k==='l')return p.bf.filter(x=>card(x).land&&(!/Forest/.test('')||1)).sort((a,b)=>atts(a).length-atts(b).length||(card(b).t.includes('Forest')?1:0)-(card(a).t.includes('Forest')?1:0))[0];if(k==='L')return foes(p).flatMap(q=>q.bf).filter(x=>card(x).land)[0];
  const D=c.fx.find(f=>f.op==='A'),dq=D&&/^-\d/.test(D.a[1])?-D.a[1]:0;
  if(hostile(c)){const L=foes(p).flatMap(q=>q.bf).filter(x=>card(x).cr&&!has(x,'X')&&!locked(x,'a'));return L.sort((a,b)=>val(b)+(dq&&tou(b)<=dq?2:0)-val(a)-(dq&&tou(a)<=dq?2:0))[0]}
  return p.bf.filter(x=>card(x).cr).sort((a,b)=>val(b)-val(a))[0]}
function attach(i,h){G.at=1;if(!h){if(card(i).aura)move(i,'gy');return}if(h.pl!=null){i.atp=h.pl;log(i.c,`${card(i).n} verflucht ${nm(G.players[h.pl])}.`,h.pl===0?'bad':'');return}i.at=h.id;i.ra=0;if(card(i).fx.some(f=>f.op==='moon')&&h.vr!=='m'){h.vr0=h.vr;h.vr='m'}if(card(i).aura&&h.c===i.c)queue(G.players[h.c],h,fl(h,'hr'));log(i.c,`${card(i).n} → ${card(h).n}.`,h.c===0&&i.c!==0?'bad':'');sba()}
function fireDeath(i,p,u,A=[]){
  if((G.dep||0)>6)return;G.dep=(G.dep||0)+1;const it={subj:u,au:A.filter(s=>card(s).aura).map(s=>s.c)};
  for(const s of A)if(where(s.id))queue(G.players[s.c],s,fl(s,'xd'),{...it,xc:p.i});
  {const D=fl(i,'dS'),same=f=>D.some(g=>g.op===f.op&&g.a.join()===f.a.join());queue(p,i,[...D,...[...fl(i,'dY'),...fl(i,'dA')].filter(f=>fit(i,f.flt,p)&&!same(f))],it)}
  for(const q of alive())for(const s of[...q.bf]){if(!where(s.id))continue;
    if(q===p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    if(q!==p&&card(i).cr)for(const a of atts(s))if(card(a).fx.some(f=>f.op==='A'&&(f.a[3]||'').includes('w')))s.tap=0;
    queue(q,s,fl(s,'dA').filter(f=>fit(i,f.flt,q)),it);if(q===p)queue(q,s,fl(s,'dY').filter(f=>fit(i,f.flt,q)),it);else queue(q,s,fl(s,'dO').filter(f=>fit(i,f.flt,q)),it)}
  G.dep--;
}

// ---------- Erweiterte Regeln ----------
// Gemeinsamer Kontext aller Effekte eines Auslösers: getroffenes Ziel (tg), gemillte Karten (ml), abgeworfene (dc), neuer Spielstein (tok)
const cxo=it=>it?.g!=null?((G.cx??={})[it.g]??={}):{};
const dynF=(flt,p,it)=>flt&&flt.includes('#')?flt.replace(/#([\w@]+(?:[*+]-?\d+)?)/g,(_,c)=>num(c,p,it)??0):flt;
const tgo=x=>typeof x==='string'?{tf:+x.slice(1),tg:null}:{tg:x,tf:null};
const NOLOOP=new Set(['pk','dg','dev','kd','e','mo','fof','fg','fc','zx','cpg','gsh','brd','brw','kpa','dar','gxt','mbs']);
const landMax=p=>1+all().reduce((a,s)=>a+card(s).fx.filter(f=>f.tr==='N'&&f.op==='xl'&&(f.a[1]==='A'||s.c===p.i)).reduce((b,f)=>b+ +f.a[0],0),0);
const stat=(p,op)=>p.bf.flatMap(s=>card(s).fx.filter(f=>f.tr==='N'&&f.op===op&&(!f.cnd||cond(f.cnd,p,s))).map(f=>({s,f})));
const sh2=s=>s.replace(/@/g,',');
const grants=i=>{const r=[];const P=G.players[i.c];for(const s of P.bf)for(const f of card(s).fx)if(f.op==='ga'&&f.tr==='N'&&fit(i,f.a[0],P)&&!(f.a[2]&&s.id===i.id))r.push(pfx(sh2(f.a[1])));for(const g of i.gx||[])r.push(pfx(g));return r};
// Ward: zusätzliche Kosten für gegnerische Ziele
function wardOf(i){const c=card(i);let f=c.fx.find(f=>f.op==='wd'&&f.tr==='N');if(f)return f.a[0];const P=G.players[i.c];for(const s of P.bf)for(const g of card(s).fx)if(g.op==='wa'&&fit(i,g.a[0],P)&&!(g.a[2]&&s.id===i.id))return g.a[1];return null}
function wardPay(p,id,dry){const i=id!=null&&byId(id);if(!i||i.c===p.i)return true;const w=wardOf(i);if(!w)return true;const[m,e]=w.split('|'),x=extras(e),pl=planPay(p,parseCost(m));if(!pl||!exOk(p,x,null))return false;if(!dry){doPay(p,pl);exPay(p,x,null);log(p.i,`${p.ai?p.name+' zahlt':'Du zahlst'} die Ward-Kosten von ${card(i).n}.`,'q')}return true}
// Zusatzkosten prüfen und bezahlen
const tapPool=(p,t)=>p.bf.filter(i=>fit(i,t.flt,p)&&!i.tap).sort((a,b)=>val(a)-val(b));
const eachPick=p=>p.bf.filter(i=>card(i).cr&&i.p1>0).sort((a,b)=>(tou(a)<2)-(tou(b)<2)||b.p1-a.p1);
function exOk(p,x,self){
  if(x.sac&&sacPool(p,x.sac,x.sac.o?self:null).length<x.sac.n)return false;if(x.ret&&p.bf.filter(i=>fit(i,x.ret.flt,p)).length<x.ret.n)return false;
  if(x.tapc&&tapPool(p,x.tapc).length<x.tapc.n)return false;if(x.gyx&&p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).length<x.gyx.n)return false;
  if(x.zx&&p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).length<x.zx.n)return false;
  if(x.hx&&p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).length<x.hx.n)return false;
  if(x.ctr&&cnt(byId(self),x.ctr.k)<x.ctr.n||x.en&&(p.pm?.energy||0)<x.en||x.each&&eachPick(p).length<x.each||x.any&&anyPick(p,x.anyo,self).reduce((a,i)=>a+allC(i)-(i.loy||0)-(i.lo||0),0)<x.any)return false;
  if(x.disc>p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))).length)return false;if(x.life&&x.life>=p.life)return false;if(x.fl.includes('X')&&where(self)?.z!=='gy')return false;return true}
function exPay(p,x,self,ch={}){
  const r={};if(x.life)hurt(p,x.life,'Lebenskosten');if(x.ctr)take(byId(self),x.ctr.k,x.ctr.n);if(x.en)p.pm.energy-=x.en;for(let k=0;k<(x.any||0);k++){const i=byId(ch.M?.[k])||anyPick(p,x.anyo,self)[0],z=i&&anyKind(i);if(z){take(i,z,1);log(p.i,`Eine Marke von ${card(i).n} entfernt.`,'q')}}
  if(x.each)for(const id of ch.K||eachPick(p).slice(0,x.each).map(i=>i.id)){const i=byId(id);if(i){take(i,'p1',1);log(p.i,`Eine +1/+1-Marke von ${card(i).n} entfernt.`,'q')}}
  if(x.tapc)for(const id of ch.T||tapPool(p,x.tapc).slice(0,x.tapc.n).map(i=>i.id)){const i=byId(id);if(i){i.tap=1;r.sac=info(i);queue(p,i,fl(i,'bt'))}}
  if(x.ret)for(const id of ch.R||p.bf.filter(i=>fit(i,x.ret.flt,p)).sort((a,b)=>(b.tap||0)-(a.tap||0)||val(a)-val(b)).slice(0,x.ret.n).map(i=>i.id)){const i=byId(id);if(i)move(i,'hand')}
  if(x.gyx)for(const i of ch.G?ch.G.map(id=>where(id)?.c).filter(Boolean):p.gy.filter(i=>fit(i,x.gyx.flt,p)&&i.id!==self).sort((a,b)=>val(a)-val(b)).slice(0,x.gyx.n)){log(p.i,`${card(i).n} wird aus dem Friedhof exiliert.`,'q');move(i,'ex',{force:1})}
  if(x.sac)for(const id of ch.S?.length?ch.S:aiSac(p,x.sac,x.sac.o?self:null).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} wird geopfert.`,'q');r.sac=sacr(i)}}
  if(x.disc){r.dc=[];for(let k=0;k<x.disc;k++){const h=ch.D?.length?where(ch.D[k])?.c:p.hand.filter(h=>h.id!==self&&(!x.dfl||fit(h,x.dfl,p))).sort((a,b)=>hv(p,a)-hv(p,b))[0];if(h){r.dc.push(info(h));log(p.i,`${card(h).n} wird abgeworfen.`,'q');move(h,'gy')}}}
  if(x.zx){r.zx=[];for(const id of ch.Z||p.bf.filter(i=>i.id!==self&&fit(i,x.zx.flt,p)).sort((a,b)=>val(a)-val(b)).slice(0,x.zx.n).map(i=>i.id)){const i=byId(id);if(i){log(p.i,`${card(i).n} wird exiliert.`,'q');move(i,'ex',{force:1});r.zx.push(id)}}G.zxl=r.zx}
  if(x.hx)for(const id of ch.H||p.hand.filter(h=>h.id!==self&&fit(h,x.hx.flt,p)).sort((a,b)=>hv(p,a)-hv(p,b)).slice(0,x.hx.n).map(h=>h.id)){const h=where(id)?.c;if(h){log(p.i,`${card(h).n} wird aus der Hand exiliert.`,'q');move(h,'ex',{force:1})}}
  if(x.fl.includes('X')){const w=where(self);if(w)move(w.c,'ex',{force:1})}
  return r}
const payStr=(p,f)=>{let m=f.pay.split('|')[0].replace('^','');if(m==='T'){const w=where(f.tgs?.[0]??f.tg);m=String(w?card(w.c).cmc:0)}return m.replace('X','')};
// KI bezahlt für „du darfst …, dann“
function payAI(p,src,F,h){
  const f=F[0],x=extras(f.pay.split('|')[1]);
  if(f.pay[0]==='^'){const L=reanL(p,f,h).filter(i=>i.id!==src.id),n=Math.max(1,numAI(f.a[0],p,h)||1),pick=payStr(p,{...f,tgs:null})==='0'&&f.pay.startsWith('^T')?L.filter(i=>planPay(p,parseCost(String(card(i).cmc)))):L;f.tgs=pick.slice(0,n).map(i=>i.id);if(!f.tgs.length)return null}
  if(!exOk(p,x,src.id))return null;const pl=planPay(p,parseCost(payStr(p,f)));if(!pl)return null;
  const S=x.sac?aiSac(p,x.sac,x.sac.o?src.id:null):[],v=f.tgs?f.tgs.reduce((a,id)=>a+val(where(id).c),0):F.reduce((a,g)=>a+fxScore(p,g,{...src,...h}),0);
  if(v<(f.pay==='|'?.1:1.2)+S.reduce((a,i)=>a+val(i)*.8,0)+pl.tap.length*.25+(x.life||0)*(p.life<12?.8:.2)+(x.disc||0))return null;
  doPay(p,pl);return exPay(p,x,src.id)}
function runFx(p,src,fs,h){const D={};for(const f of fs){if(f.pay){if(!(f.pay in D)){D[f.pay]=f.cnd?.[0]==='>'&&!cond(f.cnd,p,src,h)?null:payAI(p,src,fs.filter(g=>g.pay===f.pay),h);if(D[f.pay]){Object.assign(h,D[f.pay].sac?{sac:D[f.pay].sac}:{});Object.assign(cxo(h),{did:1,dc:D[f.pay].dc})}}if(!D[f.pay])continue}apply({...f,pay:null},p,src,undefined,h)}}
const reanL=(p,f,it)=>{const z=f.a[1]!=='A'?p.gy:G.players.flatMap(q=>q.gy),F=dynF(f.a[2],p,it);return z.filter(i=>F?fit(i,F,p)&&card(i).perm:card(i).cr).sort((a,b)=>val(b)-val(a))};
// Kandidaten für Auswahl aus Friedhof, gemillten oder oben liegenden Karten
function pool(f,p,it){const X=cxo(it);switch(f.op){
  case'pk':if(f.a[0]==='ex')return p.ex.filter(i=>i.av===it?.id&&fit(i,f.a[1],p));return(X.ml||[]).map(id=>where(id)).filter(w=>w?.z==='gy'&&fit(w.c,dynF(f.a[1],p,it),p)).map(w=>w.c);
  case'dg':{const F=dynF(f.a[4],p,it);return p.lib.slice(0,num(f.a[0],p,it)||0).filter(i=>!F||fit(i,F,p))}
  case'fg':return(f.a[0]==='X'?[G.players[it?.xc??it?.subj?.c??-1]].filter(Boolean):f.a[0]==='Y'?[p]:foes(p)).flatMap(q=>q.gy).filter(i=>!card(i).land&&fit(i,dynF(f.a[1],p,it),p));
  case'fc':return p.hand.filter(i=>!card(i).land&&!K(card(i),'C','S').length&&fit(i,dynF(f.a[0],p,it),p));
  case'crf':return[...p.gy.filter(i=>fit(i,f.a[0],p)),...p.bf.filter(i=>fit(i,f.a[0],p)&&i.id!==it?.id)];case'brd':return p.lib.filter(i=>card(i).n!=='Burning-Rune Demon');case'eva':return p.hand.filter(i=>card(i).aura&&card(i).cmc<=(it?.x||0));
  case'zx':return p.gy.filter(i=>card(i).inst);
  case'cpg':return p.gy.filter(i=>fit(i,dynF(f.a[0],p,it),p));
  case'grp':return G.players.flatMap(q=>q.gy).filter(i=>i.gd===G.turns);
  case'xgy':return foes(p).flatMap(q=>q.gy).filter(i=>fit(i,f.a[0],p));
  case'nrf':return G.players.flatMap(q=>q.gy).filter(i=>card(i).cr||card(i).loy!=null);
  case'j8':return alive().flatMap(q=>q.lib).filter(i=>!card(i).land);
  case'zar':return(G.players[it?.def??-1]?.hand||[]).filter(i=>card(i).cr);
  case'dar':return p.hand.filter(h=>h.id!==it?.id);
  case'gsh':return p.gy}return[]}
function freeCast(p,i,o={}){const c=card(i);if(c.land)return;const w=where(i.id);if(!w)return;log(p.i,`${c.n} wird kostenlos gewirkt.`,'q');cast(p,w.c,{pay:{},x:0,...o})}
// Kopie eines Zaubers wirken, ohne die Karte zu bewegen
function castCopy(p,k,o={}){const n={id:G.nid++,k,o:p.i,c:p.i,tmpc:1};p.ex.push(n);cast(p,n,{pay:{},x:0,copy:1,...o})}
const isAtkE=i=>!!G.cb?.atks.some(a=>a.id===i.id);
const tokEx=(p,ix,P,Q,kw,eot,atk)=>{const r=token(p,ix,1,atk);const i=r[0];if(!i)return;if(P!=null){i.bp=P;i.bq=Q}if(kw)i.kx=kw;if(eot)i.eot=eot;if(atk&&G.cb&&G.cb.p===p.i){const d=G.cb.atks[0]?.def??foes(p)[0]?.i;G.cb.atks.push({id:i.id,def:d})}sba();return i};
function apply1(f,p,src,n,it){ // true = erledigt
  const a=f.a,X=cxo(it),N=s=>n??(p.ai?numAI(s,p,it):num(s,p,it)??1),me=p.ai?p.name:'Du',sn=src?card(src).n:'',t=f.tg!=null?byId(f.tg):null;
  const L=()=>{const c=pool(f,p,it);if(f.tgs)return f.tgs.map(id=>where(id)?.c).filter(Boolean);if(f.tg!=null)return[where(f.tg)?.c].filter(Boolean);return p.ai||f.auto?c:[]};
  switch(f.op){
    case'pk':{const k=numAI(a[2]||'1',p,it),C=L().sort((x,y)=>a[3]==='bf'?val(y)-val(x):hv(p,y)-hv(p,x)).slice(0,k);for(const i of C){log(p.i,`${sn}: ${card(i).n} ${a[3]==='bf'?'kommt ins Spiel':a[3]==='top'?'kommt auf die Bibliothek':'auf die Hand'}.`);const r=move(i,a[3]||'hand',a[3]==='bf'?{c:p.i,tap:a[4]==='t'?1:0}:{force:1});if(r)etb(r)}break}
    case'dg':{const k=num(a[0],p,it)||0,top=p.lib.slice(0,k),m=numAI(a[1]||'1',p,it),C0=L().sort((x,y)=>p.ai?hv(p,y)-hv(p,x):0).slice(0,m);let C=C0;if(a[6]){let R=num(a[6],p,it)??0;C=C.filter(i=>card(i).cmc<=R&&(R-=card(i).cmc,1))}let got=0;
      for(const i of C){got++;if(a[2]==='cast'){freeCast(p,i);continue}const r=move(i,{hand:'hand',bf:'bf',top:'top',hx:'ex',ex:'ex',gy:'gy',xp:'ex'}[a[2]],a[2]==='bf'?{c:p.i,tap:a[5]==='t'?1:0}:{force:1});if(a[2]==='hx'){const w=where(i.id);if(w)w.c.av=src.id}if(a[2]==='xp'){const w=where(i.id);if(w)w.c.xp={p:p.i,t:G.turns}}log(p.i,a[2]==='hx'?`${sn} exiliert eine Karte verdeckt.`:`${sn}: ${p.ai&&a[2]==='hand'?'eine Karte':card(i).n} ${{hand:'auf die Hand',bf:'kommt ins Spiel',top:'nach oben',gy:'in den Friedhof',ex:'ins Exil',xp:'ins Exil, diesen Zug spielbar'}[a[2]]}.`);if(r)etb(r)}
      const rest=top.filter(i=>!C.includes(i)&&where(i.id)?.z==='lib');if(a[3]==='gy')for(const i of rest)move(i,'gy',{force:1});else if(a[3]!=='top'){p.lib=p.lib.filter(i=>!rest.includes(i));p.lib.push(...shuffle(rest))}break}
    case'fg':{const s=new Set();for(const i of L().sort((x,y)=>card(y).cmc-card(x).cmc)){if(s.has(i.o)||K(card(i),'C','S').length)continue;s.add(i.o);freeCast(p,i,{ex:1});if(a[0]==='X'||s.size>=numAI(a[2]||'9',p,it))break}break}
    case'fc':{const i=L().sort((x,y)=>card(y).cmc-card(x).cmc)[0];if(i)freeCast(p,i);break}
    case'zx':for(const i of L().slice(0,it.kick||0)){move(i,'ex',{force:1});const w=where(i.id);if(w)w.c.av=src.id;log(p.i,`${sn} exiliert ${card(i).n}.`)}break;
    case'zc':for(const i of p.ex.filter(i=>i.av===src.id))if(!K(card(i),'C','S').length)castCopy(p,i.k);break;
    case'cpg':{const i=L().sort((x,y)=>val(y)-val(x))[0];if(!i)break;move(i,'ex',{force:1});const y={id:G.nid++,k:i.k,o:p.i,c:p.i,tk:1,sick:1};if(a[1]){[y.bp,y.bq]=a[1].split('/').map(Number)}p.bf.push(y);log(p.i,`${sn}: Kopie von ${card(y).n}.`);etb(y);break}
    case'gsh':for(const i of L()){move(i,'lib',{force:1})}shuffle(p.lib);break;
    case'hw':{for(const i of p.ex.filter(i=>i.av===src.id)){if(card(i).land){const r=move(i,'bf',{c:p.i});if(r)etb(r)}else freeCast(p,i)}break}
    case'lx':for(const i of p.ex.filter(i=>i.av===src.id)){log(p.i,`${sn} deckt ${card(i).n} auf.`);if(card(i).cr)hurt(p,card(i).cmc,sn)}break;
    case'rx':for(const q of G.players)for(const i of[...q.ex].filter(i=>i.av===src.id)){const r=move(i,'bf',{c:i.o});if(r){log(p.i,`${card(r).n} kehrt zurück.`);etb(r)}}break;
    case'mld':{const q=p.bf.find(i=>i.k===a[0].replace(/‚/g,',')&&i.o===p.i),i=byId(src.id);if(!q||!i)break;const m={id:q.id,k:q.k,o:q.o,c:q.o};if(q.cmd)m.cmd=1;p.bf.splice(p.bf.indexOf(q),1);p.ex.push(m);i.mel=m.id;i.f=1;i.tap=a[1]==='a'?1:0;i.p1=a[1]==='a'?0:(i.p1||0)+(q.p1||0);if(a[1]==='a'&&G.cb)G.cb.atks=G.cb.atks.filter(x=>x.id!==q.id);log(p.i,`${card(q).n} und ${sn} verschmelzen zu ${card(i).n}.`,p.ai?'bad':'good');if(a[1]==='a')queue(p,i,fl(i,'e'));break}
    case'cn':{const i=a[1]==='T'?t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0]:byId(src.id),k=N(a[0]);if(!k)break;draw(p,k);log(p.i,`${i?card(i).n:sn}: Connive ${k}.`,'q');if(p.ai)for(let j=0;j<k&&p.hand.length;j++){const h=worst(p),l=card(h).land;move(h,'gy');if(!l&&i&&byId(i.id))put(i,'p1',1)}else G.prompts.push({t:'disc',n:Math.min(k,p.hand.length),s:`Connive (${sn})`,cn:i?.id});break}
    case'kp':for(const q of foes(p)){const keep=new Set();for(const y of'caepl'){const b=q.bf.filter(i=>matches(i,y)).sort((x,z)=>val(z)-val(x))[0];if(b)keep.add(b.id)}const R=q.bf.filter(i=>!keep.has(i.id));if(q.ai)for(const i of R){if(byId(i.id))sacr(i)}else if(R.length)G.prompts.push({t:'sac',n:R.length,ts:'caepl',s:sn});log(p.i,`${sn}: ${nm(q)==='dich'?'Du behältst':q.name+' behält'} nur eine bleibende Karte je Typ.`,q.i?'':'bad')}break;
    case'kb':for(const q of alive()){const C=q.bf.filter(i=>matches(i,a[0])).sort((x,z)=>val(z)-val(x));if(C.length<2)continue;if(q.ai)for(const i of C.slice(1))strike(i,a[1],p,it||src,null);else G.prompts.push({t:'keep',n:1,ts:a[0],m:a[1],s:sn})}log(p.i,`${sn}: Jeder Spieler behält nur eine.`,'bad');break;
    case'rg':{const i=t||byId(src.id);if(i){i.rg=(i.rg||0)+1;log(p.i,`${card(i).n} hat einen Regenerationsschild.`,'q')}break}
    case'shc':{const i=t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0];if(i){put(i,'shield',1);log(p.i,`${card(i).n} erhält eine Schildmarke.`,'q')}break}
    case'lk':p.lk=1;log(p.i,`${sn}: Lebenspunkte können sich diesen Zug nicht ändern.`);break;
    case'tx':{const q=G.players[it.subj?.c??it.xc??-1],k=N(a[0]),e={tr:f.tr,op:a[1],a:a.slice(2)};if(!q||q.dead)break;if(q.ai){const pl=planPay(q,{g:k,pips:[],x:0});if(pl&&rnd()<(G.round<5?.3:.55)){doPay(q,pl);log(q.i,`${q.name} zahlt ${k} für ${sn}.`,'q')}else apply(e,p,src,undefined,it)}else G.prompts.push({t:'tax',n:k,s:sn,p:p.i,src:{...src},f:e,it:{...it}});break}
    case'dm':{const q=foes(p).sort((x,y)=>gv(x)-gv(y))[0];if(q){log(p.i,`${sn}: ${q.name} bekommt ebenfalls eine Kopie.`);for(const g of card(src).fx.filter(g=>g.tr==='S'&&g.op!=='dm'))apply({...g,pay:null},q,src,undefined,{g:G.nid++})}const F=card(src).fx.filter(g=>g.tr==='S'&&g.op!=='dm');queue(p,src,F,{g:G.nid++});break}
    case'brd':{const C=(f.tgs?f.tgs.map(id=>where(id)?.c).filter(Boolean):p.ai?[...p.lib]:[]).sort((x,y)=>hv(p,y)+card(y).cmc-hv(p,x)-card(x).cmc).slice(0,2);if(C.length===2)log(p.i,`${sn}: Der Gegner gibt ${card(C[1]).n} auf die Hand, ${card(C[0]).n} geht in den Friedhof.`);for(const[j,i]of C.entries())move(i,j?'hand':'gy',{force:1});shuffle(p.lib);break}
    case'bra':for(const q of foes(p)){const ty=tl({...it.sac,t:it.sac?.t||'',cr:/Creature/.test(it.sac?.t||''),land:/Land/.test(it.sac?.t||''),loy:/Planeswalker/.test(it.sac?.t||'')?1:null}),C=q.bf.filter(i=>[...tl(card(i))].some(x=>ty.includes(x))).sort((x,y)=>val(x)-val(y))[0];if(q.ai){if(C&&val(C)<1.3){log(q.i,`${q.name} opfert ${card(C).n}.`,'q');sacr(C)}else{hurt(q,2,sn);draw(p,1)}}else if(C)G.prompts.push({t:'bra',s:sn,p:p.i,ty});else{hurt(q,2,sn);draw(p,1)}}log(p.i,`${sn}: Wer nichts opfert, verliert 2 Leben.`);break;
    case'ox':for(let k=N(a[0]);k-->0;){const P=numAI(a[2],p,it),Q=numAI(a[3],p,it),ix=+a[1];const i=tokEx(p,ix,P,Q,a[4],a[5],a[6]==='a');if(i){X.tok=i.id;log(p.i,`${me} ${p.ai?'erzeugt':'erzeugst'} ${card(i).n} ${P}/${Q}.`)}}break;
    case'bru':{const i=t||p.bf.filter(isTok).sort((x,y)=>val(y)-val(x))[0];if(!i)break;for(const o of p.bf.filter(isTok))if(o!==i){for(const k of['t','cu','k','f','bp','bq','ac','acp','tk'])delete o[k];for(const k of['t','cu','k','f','bp','bq','ac','acp','tk'])if(i[k]!=null)o[k]=i[k]}log(p.i,`${sn}: Alle deine Spielsteine werden zu ${card(i).n}.`.replace('deine',p.ai?'':'deine'));break}
    case'crf':{const c=(f.tg!=null?where(f.tg)?.c:null)||p.gy.filter(i=>fit(i,a[0],p)).sort((x,y)=>val(x)-val(y))[0]||p.bf.filter(i=>fit(i,a[0],p)&&i.id!==src.id).sort((x,y)=>val(x)-val(y))[0],i=byId(src.id);if(!c||!i)break;log(p.i,`${sn}: ${card(c).n} wird verarbeitet.`);move(c,'ex',{force:1});const r=(move(i,'ex',{force:1}),where(i.id));if(r){const x=move(r.c,'bf',{c:p.i,f:1});if(x)etb(x)}break}
    case'cwp':{const q=G.players[X.tg?.o??X.tg?.c??-1];if(!q)break;shuffle(q.lib);const i=q.lib[0];if(i){log(p.i,`${sn}: ${nm(q)==='dich'?'Du deckst':q.name+' deckt'} ${card(i).n} auf.`);if(card(i).perm){const r=move(i,'bf',{c:q.i});if(r)etb(r)}}break}
    case'atl':{const i=byId(X.tok),s=byId(src.id);const o=a[0]==='J'?byId(it.subj?.id):s;if(i&&o)attach(o,i);break}
    case'wc':{const C=p.gy.filter(i=>!card(i).land),i=C.length&&pick(C);if(!i)break;log(p.i,`${sn} exiliert zufällig ${card(i).n} und kopiert sie.`);move(i,'ex',{force:1});if(!K(card(i),'C','S').length)castCopy(p,i.k);break}
    case'cpa':for(const i of p.bf.filter(i=>fit(i,a[0],p))){if(p.bf.length>80)break;const y={id:G.nid++,o:p.i,c:p.i,tk:1,eot:a[1],kx:a[2]};if(i.t!=null)y.t=i.t;else{y.k=i.k;if(i.f)y.f=1}p.bf.push(y);etb(y)}log(p.i,`${sn} kopiert alles Passende.`);break;
    case'nx':p.nx=1;log(p.i,`${sn}: Der nächste Zauber wird billiger.`,'q');break;
    case'xt':{const i=p.lib[0];if(i){move(i,'ex',{force:1});log(p.i,`${sn} exiliert ${card(i).n}.`,'q')}break}
    case'xi':for(const q of whoP(a[1],p,f,it)){const k=N(a[0]);for(let j=0;j<k&&q.lib.length;j++)move(q.lib[0],'ex',{force:1});log(p.i,`${sn}: ${k} Karten von ${vnm(q)} ins Exil.`,q.i?'':'bad')}break;
    case'tsh':for(const q of foes(p)){let s=0,k=0;while(q.lib.length&&s<20){s+=card(q.lib[0]).cmc;k++;move(q.lib[0],'ex',{force:1})}log(p.i,`${sn}: ${k} Karten von ${vnm(q)} ins Exil.`,q.i?'':'bad')}break;
    case'sr':{const y=p.tr[0];if(y){p.tr.splice(1,0,{...y,id:G.nid++,f:{...y.f},it:{...y.it}});log(p.i,`${sn} kopiert den Effekt von ${y.n}.`)}else log(p.i,`${sn}: Gerade wartet kein eigener Effekt.`,'q');break}
    case'cs':{const y=csZiel(p,a[0]);if(y){G.stack.push({...y,p:p.i,fx:p.ai?aim(p,card(y.c).fx.filter(f=>f.tr==='S'),y):y.p===p.i?y.fx:undefined,ok:0,id:G.nid++,c:{...y.c,id:G.nid++},copy:1,sh:0,g:G.nid++});mgc(p,card(y.c));log(p.i,`${sn} kopiert ${card(y.c).n}.`)}else log(p.i,`${sn}: Kein passender eigener Zauber auf dem Stapel.`,'q');break}
    case'cq':{const k=N(a[0]),y=G.stack.find(s=>s.c.id===src.id);for(let j=0;j<k&&y;j++)G.stack.push({...y,id:G.nid++,c:{...y.c,id:G.nid++},copy:1,sh:1,g:G.nid++}),mgc(p,card(y.c));if(k&&y)log(p.i,`${sn} wird ${k}-mal kopiert.`);break}
    case'ben':{const B=foes(p).map(q=>q.bf.filter(i=>card(i).cr).sort((x,y)=>pow(y)-pow(x))[0]).filter(Boolean);if(!B.length)break;const b=[...B].sort((x,y)=>val(y)-val(x))[0],y={id:G.nid++,o:p.i,c:p.i,tk:1,sick:1,bp:B.reduce((s,i)=>s+pow(i),0),bq:B.reduce((s,i)=>s+tou(i),0)};if(b.t!=null)y.t=b.t;else{y.k=b.k;if(b.f)y.f=1}p.bf.push(y);log(p.i,`${sn}: Kopie von ${card(y).n} als ${y.bp}/${y.bq}.`);etb(y);break}
    case'cla':{const d=G.players[it.def??-1]||foes(p)[0],x=p.lib[0],y=d?.lib[0];if(!x||!y)break;const w=card(x).cmc>card(y).cmc;log(p.i,`Clash: ${card(x).n} (${card(x).cmc}) gegen ${card(y).n} (${card(y).cmc}), ${w?'gewonnen':'nicht gewonnen'}.`);if(w)queue(p,src,fl(src,'cw'),{g:G.nid++});break}
    case'an':{const i=byId(src.id);if(!i)break;const[P,Q]=a[0].split('/');i.an=[P,Q,a[1]||'',a[2]||''].join('~');log(p.i,`${card(i).n} wird bis zum Zugende eine ${P}/${Q}-Kreatur.`);break}
    case'gr':for(const i of p.bf)if(fit(i,a[0],p))(i.gx??=[]).push(sh2(a[1]));log(p.i,`${sn}: ${a[0]||'Deine Karten'} erhalten eine Fähigkeit bis zum Zugende.`);break;
    case'hi':{const i=t||(a[1]==='Z'?byId(X.tg?.id):p.ai?p.bf.filter(x=>canAtk(x)).sort((x,y)=>pow(y)-pow(x))[0]:null);if(i)(i.gx??=[]).push('h:D,'+(a[0]||'@')+',Y');break}
    case'fz':if(t||f.auto){t.tap=1;t.frz=1;if(a[0]==='s')t.fzb=src.id;log(p.i,`${sn} tappt ${card(t).n}, es enttappt im nächsten Zug nicht.`,t.c?'':'bad')}break;
    case'pt':if(p.ai)for(let k=N(a[0]);k-->0&&p.hand.length;)move(worst(p),'top');else G.prompts.push({t:'top',n:Math.min(N(a[0]),p.hand.length),s:sn});break;
    case'rj':{const i=byId(it.subj?.id);if(i)move(i,'hand');break}
    case'nh':G.nohx=p.i;log(p.i,`${sn}: Gegnerische Kreaturen verlieren Fluchsicherheit bis zum Zugende.`);break;
    case'slv':{const i=byId(src.id);if(i&&!i.slv){i.slv=1;log(p.i,`${sn} ist gelöst.`)}break}
    case'ht':p.ht=(p.ht||0)+1;log(p.i,`${sn}: Inseln geben diesen Zug 1 blaues Mana mehr.`);break;
    case'nu':(G.nu??=[]).push({p:a[3]==='C'?it.ctl??p.i:p.i,f:{op:a[0],a:a.slice(1,3),tr:'S'},src:{...src}});break;
    case'vz':p.vz=(p.vz||0)+1;log(p.i,`${sn}: Wenn du diesen Zug Leben erhältst, verlieren die Gegner so viel.`);break;
    case'lvu':{const i=byId(src.id);if(i){i.lv=(i.lv||1)+1;log(p.i,`${sn} ist jetzt Stufe ${i.lv}.`)}break}
    case'wl3':for(const q of foes(p))if(q.lost)hurt(q,q.lost,sn);break;
    case'wld':{const k=Math.min(n??99,it.amt||0,avail(p)),pl=k>0&&planPay(p,{g:k,pips:[],x:0});if(pl){doPay(p,pl);draw(p,k);log(p.i,`${sn}: ${k} bezahlt, ${k} gezogen.`)}break}
    case'dbl':{const i=byId(byId(src.id)?.at),q=i?G.players[i.c]:p;log(p.i,`${sn} verdoppelt das Leben von ${vnm(q)}.`);gain(q,q.life);break}
    case'rwt':{const w=where(src.id);if(w?.z!=='gy')break;const q=f.tf!=null?G.players[f.tf]:top(p),r=move(w.c,'bf',{c:p.i,f:1});if(r){attach(r,{pl:q.i});arrive(r)}break}
    case'bre':{const w=where(src.id);if(w?.z!=='gy')break;if(a[0]==='0'){const r=move(w.c,'bf',{c:p.i,tap:a[1]==='t'?1:0});if(r)etb(r)}else(G.blk??=[]).push({id:src.id,c:p.i});break}
    case'nv':{const s=byId(src.id),h=byId(s?.at);if(!s||!h)break;const q=G.players[h.c];s.at=null;log(p.i,`${card(h).n} wird geopfert (${sn}).`,h.c?'':'bad');sacr(h);const y=q.bf.filter(i=>(card(i).cr||card(i).land)&&!card(i).fx.some(f=>f.op==='xx')).sort((x,z)=>p.ai?val(z)-val(x):val(x)-val(z))[0];if(byId(s.id)){if(y)attach(s,y);else move(s,'gy')}break}
    case'dev':{const C=f.tgs?f.tgs.map(byId).filter(Boolean):[];const i=byId(X.tok);for(const c of C){sacr(c);if(i)put(i,'p1',+a[0])}break}
    case'kd':{let d=a[1]==='x'?it.x??N('x'):N(a[1]);const C=f.tgs?f.tgs.map(x=>typeof x==='string'?G.players[+x.slice(1)]:byId(x)).filter(Boolean):(()=>{const r=[];let k=d;for(const i of foes(p).flatMap(q=>q.bf).filter(i=>matches(i,a[0])&&!has(i,'X')).sort((x,y)=>val(y)-val(x))){const q=card(i).loy!=null?i.loy:tou(i)-(i.dmg||0);if(q<=k&&q>0){r.push(i);k-=q}}return r})();
      C.forEach((i,j)=>{if(d<=0)return;const q=i.lib?99:card(i).loy!=null?i.loy:Math.max(1,tou(i)-(i.dmg||0)),k=j===C.length-1?d:Math.min(d,q);d-=k;if(i.lib)dmgP(i,k,p,src,sn);else strike(i,'#',p,it,sn,k)});break}
    case'xcb':{if(G.active!==p.i)break;if(a[0]!=='-')for(const a of G.cb?.atks||[]){const i=byId(a.id);if(i&&i.c===p.i)i.tap=0}G.xc=(G.xc||0)+1;if(p.ai){const k=G.tasks.findIndex(t=>t.t==='dmg');G.tasks.splice(k+1,0,{t:'attack',p:p.i})}log(p.i,`${sn}: zusätzliche Kampfphase.`,p.ai?'bad':'');break}
    case'fof':{const T=p.lib.slice(0,+a[0]||5).sort((x,y)=>hv(p,y)-hv(p,x)),A=T.slice(0,1),R=T.slice(1),w=p.ai?(R.reduce((s,i)=>s+hv(p,i),0)>hv(p,A[0]||0)?R:A):f.pile===1?R:A;for(const i of T)move(i,w.includes(i)?'hand':a[1]==='bot'?'lib':'gy',{force:1});log(p.i,`${sn}: ${w.length} auf die Hand, ${T.length-w.length} ${a[1]==='bot'?'unter die Bibliothek':'in den Friedhof'}.`);break}
    case'thr':{if(a[0]){if(p.ai){const b=p.hand.find(h=>fit(h,a[0],p));if(b)move(b,'gy');else for(let k=2;k-->0&&p.hand.length;)move(worst(p),'gy')}else if(p.hand.length)G.prompts.push({t:'disc',n:Math.min(2,p.hand.length),s:sn+': 2 Karten oder 1× '+a[0],bl:a[0]});break}if(p.ai){const b=p.hand.find(h=>card(h).t.startsWith('Basic'));if(b&&lands(p)>4)move(b,'gy');else for(let k=2;k-->0&&p.hand.length;)move(worst(p),'gy')}else if(p.hand.length)G.prompts.push({t:'disc',n:Math.min(2,p.hand.length),s:sn+': 2 Karten oder 1 Standardland',bl:1});break}
    case'eh':{const i=byId(src.id);if(i)i.eot='h';break}
    case'obs':{const q=f.tf!=null?G.players[f.tf]:foes(p).sort((x,y)=>y.ex.length-x.ex.length)[0];if(!q)break;for(let j=0;j<4&&q.lib.length;j++)move(q.lib[0],'ex',{force:1});const C=q.ex.filter(i=>card(i).land);for(const i of C){const r=move(i,'bf',{c:p.i});if(r)etb(r)}log(p.i,`${sn}: ${C.length} Länder von ${vnm(q)}.`,q.i?'':'bad');break}
    case'sus':{const w=where(src.id);const i=w?.c;if(i){move(i,'ex',{force:1});const x=where(src.id);if(x)x.c.sus=+a[0];log(p.i,`${sn} liegt mit ${a[0]} Zeitmarken im Exil.`)}break}
    case'cln':{const i=byId(src.id),o=t||(p.ai?all().filter(x=>x.id!==src.id&&fit(x,a[0],p)).sort((x,y)=>val(y)-val(x))[0]:null);if(!i||!o||o.t!=null||o.cu){if(i&&o&&o.t!=null){i.k0=i.k0||i.k;i.t2=o.t}break}i.k0=i.k0||i.k;i.k=o.k;if(o.f)i.f=1;if(a[2]==='e'){i.cle=1;i.kw='H'}if(a[2]==='v')i.vr='v';log(p.i,`${sn} wird eine Kopie von ${card(i).n}.`);if(a[1])i.noc=1;else queue(p,i,fl(i,'e').filter(f=>f.op!=='C'&&f.op!=='cln'),{subj:info(i)});break}
    case'rt':{const y=[...G.stack].reverse().find(s=>s.p!==p.i&&(s.fx||[]).filter(g=>g.tg!=null||g.tf!=null).length===1);if(!y||f.tg==null&&f.tf==null)break;X.tg={mv:card(y.c).cmc,c:y.p};const g=y.fx.find(g=>g.tg!=null||g.tf!=null);g.tg=f.tg;g.tf=f.tf;y.ok=0;log(p.i,`${sn}: ${card(y.c).n} trifft jetzt ${f.tg!=null?card(byId(f.tg)).n:nm(G.players[f.tf])}.`,'good');break}
    case'rs':{const k=G.stack.findLastIndex(s=>s.p!==p.i&&!s.trig);if(k>=0){const y=G.stack.splice(k,1)[0];log(p.i,`${sn} schickt ${card(y.c).n} auf die Hand zurück.`);if(!y.copy)toZone(y.c,'hand')}break}
    case'spd':p.spd??=1;break;
    // --- Fahrzeuge und Verwandlungen
    case'anv':{const L=a[0]==='J'?[byId(it.subj?.id)]:a[0]==='S'?[byId(src.id)]:[t||(p.ai?p.bf.filter(i=>fit(i,a[1]||'Vehicle',p)&&!i.ac&&!i.tap&&!i.sick&&i.id!==src.id).sort((x,y)=>val(y)-val(x))[0]:null)];for(const i of L)if(i){i.ac=1;log(p.i,`${card(i).n} ist bis zum Zugende eine Artefaktkreatur.`,'q')}break}
    case'ana':{const L=a[0]==='A'?p.bf.filter(i=>fit(i,a[1],p)&&!card(i).cr):[t||(p.ai?p.bf.filter(i=>fit(i,a[1],p)&&!card(i).cr&&!i.tap).sort((x,y)=>val(y)-val(x))[0]:null)];for(const i of L)if(i){if(card(i).t.includes('Vehicle')&&a[0]!=='A'){i.ac=1;i.kw=(i.kw||'')+(a[3]||'')}else i.an=[...a[2].split('/'),a[3]||'',''].join('~')}log(p.i,`${sn}: ${a[0]==='A'?'Deine Artefakte werden':(L[0]?card(L[0]).n:'Nichts')+' wird'} bis zum Zugende ${a[2]}.`);break}
    case'sdt':if(t){t.sad=G.turns;log(p.i,`${card(t).n} ist gesattelt.`,'q')}break;
    case'mtv':for(const id of G.zxl||[]){const w=where(id);if(w?.z==='ex')w.c.av=X.tok}break;
    case'mlm':{const i=byId(src.id),C=(i?.cwl||[]).map(byId).filter(x=>x&&!card(x).leg&&card(x).cr).sort((x,y)=>val(y)-val(x)),o=C[0];if(!i||!o||i.mlt===G.turns)break;i.mlt=G.turns;i.k0=i.k0||i.k;if(o.t!=null)i.t2=o.t;else{i.k=o.k;if(o.f)i.f=1}i.cle=1;i.ac=1;i.bp=4;i.bq=3;i.kx='F';log(p.i,`${sn} wird bis zum Zugende eine 4/3-Kopie von ${card(o).n} mit Flugfähigkeit.`);break}
    case'ulk':{const i=byId(src.id);if(i&&!i.vr){const c=card0(i),o=c.back||c.front;i.vr='b';log(p.i,`${me} ${p.ai?'öffnet':'öffnest'} ${o.n}.`);queue(p,i,o.fx.filter(g=>g.tr==='ul'),{})}break}
    case'fcl':p.fcl=G.turns;log(p.i,`${sn}: Diesen Zug darfst du Zauber aus deinem Friedhof wirken.`);break;
    case'xtf':{const w=where(src.id);if(w?.z!=='bf')break;const fz=w.c.f?0:1,o=w.c.o;move(w.c,'ex',{force:1});const x=where(src.id);if(!x)break;const r=move(x.c,'bf',{c:o,...(fz?{f:1}:{})});if(r){log(p.i,`${sn} kehrt als ${card(r).n} zurück.`,p.ai?'bad':'');etb(r)}break}
    // --- Schaden und Schutz
    case'ndm':{const i=t||byId(X.tg?.id);if(i)i.ndm=G.turns;break}
    case'palm':p.palm=1;log(p.i,`${sn}: Der nächste Schaden an ${p.ai?p.name:'dir'} wird zurückgeworfen.`,p.ai?'bad':'good');break;
    case'kz':{const i=byId(X.tg?.id);if(i)strike(i,a[0],p,it||src,sn);break}
    case'dpw':{const i=t||(p.ai?ctAim(p,{op:'P',a:['1','T']},it)[0]:null);if(i){X.tg=info(i);i.mp=(i.mp||0)+pow(i);log(p.i,`${card(i).n} hat jetzt Stärke ${pow(i)}.`,'q')}break}
    case'nbl':for(const i of[t].filter(Boolean)){i.kw=(i.kw||'')+'j';log(p.i,`${card(i).n} kann diesen Zug nicht blocken.`,'q')}break;
    case'rkc':for(const q of alive()){const k=q.bf.filter(i=>card(i).cr).length;if(k)for(const i of q.bf.filter(i=>card(i).cr))if(!q.dead)dmgP(q,1,q,i,sn);if(k)log(p.i,`${sn}: ${k} Schaden an ${nm(q)}.`,q.i?'':'bad')}break;
    case'thl':for(const q of alive())hurt(q,Math.ceil(q.life/3),sn);log(p.i,`${sn}: Jeder Spieler verliert ein Drittel seines Lebens.`,p.ai?'bad':'');break;
    case'ash':{const i=byId(src.id);if(!i)break;if(i.mgt!==G.turns){i.mgt=G.turns;i.mgn=0}i.mgn++;if(i.mgn===2){for(const q of foes(p)){dmgP(q,2,p,src,sn)}for(const i of foes(p).flatMap(q=>q.bf).filter(i=>card(i).cr))if(byId(i.id))strike(i,'#2',p,it,null);log(p.i,`${sn}: 2 Schaden an jedem Gegner und seinen Kreaturen.`,p.ai?'bad':'')}if(i.mgn===3){p.pool.R=(p.pool.R||0)+4;log(p.i,`${sn}: 4 rotes Mana.`)}break}
    case'gwk':{const q=f.tf!=null?G.players[f.tf]:top(p);dmgP(q,3,p,src,sn);for(const i of q.bf.filter(i=>card(i).cr))if(byId(i.id))strike(i,'#3',p,it,null);log(p.i,`${sn}: 3 Schaden an ${nm(q)} und seinen Kreaturen.`,q.i?'':'bad');break}
    case'wkt':{const i=t||(p.ai?G.players[it.def??-1]?.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0]:null);if(i){i.mp=(i.mp||0)-pow(i);i.mq=(i.mq||0)+1-tou(i);i.nul=G.turns;log(p.i,`${card(i).n} ist bis zum Zugende 0/1 ohne Fähigkeiten.`,i.c?'':'bad')}break}
    // --- Opfern, behalten
    case'kln':for(const q of alive()){const n0=q.bf.filter(i=>card(i).land).length-a[0];if(n0>0){if(q.ai)edict(q,'l',n0,sn);else G.prompts.push({t:'keep',n:+a[0],ts:'l',m:'opf',s:sn})}}log(p.i,`${sn}: Jeder Spieler behält höchstens ${a[0]} Länder.`,'bad');break;
    case'kpa':{const ok=(q,L)=>{const K0=[];for(const y of['c','p','a','e']){const b=L.filter(i=>!K0.includes(i)&&matches(i,y)&&!card(i).land).sort((x,z)=>val(z)-val(x))[0];if(b)K0.push(b)}return K0};
      for(const q of alive()){const M=q.bf.filter(i=>!card(i).land),pk=q===p&&f.tgs?f.tgs.map(byId).filter(Boolean):M,keep=ok(q,pk);for(const i of M)if(!keep.includes(i)&&byId(i.id))sacr(i)}log(p.i,`${sn}: Jeder Spieler behält höchstens ein Artefakt, eine Kreatur, eine Verzauberung und einen Planeswalker.`,'bad');break}
    case'nop':break;
    // --- Karten spielen dürfen
    case'xp':{const q=a[1]==='X'?G.players[it.xc??-1]:a[1]==='T'?(f.tf!=null?G.players[f.tf]:top(p)):p;if(!q||q.dead)break;const T=a[2]==='*'?null:a[2]==='e'?'e':a[2]==='n'?G.turns+alive().length:G.turns,R=[];for(let k=N(a[0]);k-->0&&q.lib.length;){const i=q.lib[0],id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.av=src.id;w.c.xp={p:p.i,t:T,s:src.id,...(a[3]?{any:1}:{})};R.push(card(w.c).n)}}if(R.length)log(p.i,`${sn}: ${group(R)} im Exil, ${p.ai?p.name+' darf':'du darfst'} ${R.length>1?'sie':'die Karte'} spielen${a[2]==='0'?' (nur diesen Zug)':a[2]==='n'?' (bis Ende deines nächsten Zugs)':''}.`,q!==p&&!q.i?'bad':'');break}
    case'xpz':{const w=where(X.tg?.id);if(w?.z==='ex')w.c.xp={p:p.i,t:null,s:src.id,any:1};break}
    case'xpa':for(const q of G.players)for(const i of q.ex)if(i.av===src.id)i.xp={p:p.i,t:G.turns,s:src.id,any:1};log(p.i,`${sn}: Die exilierten Karten dürfen diesen Zug gewirkt werden.`);break;
    case'xgy':{const i=L().sort((x,y)=>card(y).cmc-card(x).cmc)[0];if(!i)break;const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.xp={p:p.i,t:G.turns,s:src.id,any:1,ex:1};log(p.i,`${sn}: ${card(w.c).n} darf diesen Zug gewirkt werden.`)}break}
    case'nrf':{const s=new Set();for(const i of L().sort((x,y)=>val(y)-val(x))){if(s.has(i.o))continue;s.add(i.o);const id=i.id;move(i,'ex',{force:1});const w=where(id);if(w){w.c.av=src.id;log(p.i,`${sn} exiliert ${card(w.c).n}.`)}}break}
    case'j8':{const s=new Set();for(const i of L().sort((x,y)=>card(y).cmc-card(x).cmc)){if(s.has(i.o)||K(card(i),'C','S').length)continue;s.add(i.o);freeCast(p,i)}for(const q of G.players)shuffle(q.lib);break}
    case'gw3':for(const q of G.players)for(const i of q.gy)if(card(i).inst||card(i).sorc)i.xp={p:p.i,t:G.turns,s:src.id,ex:1};log(p.i,`${sn}: Diesen Zug dürfen Spontanzauber und Hexereien aus jedem Friedhof gewirkt werden.`,p.ai?'bad':'');break;
    case'vke':{let k=0;for(const i of[...p.ex])if(i.av===src.id){move(i,'gy');k++}if(k){for(const q of foes(p))dmgP(q,k,p,src,sn);log(p.i,`${sn}: ${k} Schaden an jedem Gegner.`,p.ai?'bad':'')}break}
    case'ez':(G.ez??=[]).push({p:p.i,f:{op:a[0],a:a.slice(1),tr:'S'},src:{...src}});break;
    case'gli':{let k=0;for(const i of[...p.ex])if(i.av===src.id){move(i,'gy');k++}if(k){token(p,+a[0],k);log(p.i,`${sn}: ${k}× Eldrazi Spawn.`)}break}
    case'esc':p.esc={t:G.turns,flt:a[0],cost:a[1]};log(p.i,`${sn}: Kreaturen in ${p.ai?'seinem':'deinem'} Friedhof haben diesen Zug Escape.`);break;
    case'ncs':p.ncs=G.turns;break;
    case'zar':{const i=f.tgs||f.tg!=null?where(f.tgs?f.tgs[0]:f.tg)?.c:L().sort((x,y)=>val(y)-val(x))[0];if(!i)break;const r=move(i,'bf',{c:p.i,tap:1});if(r){r.eot='h';log(p.i,`${sn} bringt ${card(r).n} ins Spiel.`,p.ai?'bad':'');if(G.cb)G.cb.atks.push({id:r.id,def:it.def});etb(r)}break}
    case'grp':{const i=L().sort((x,y)=>hv(p,y)-hv(p,x))[0];if(i){log(p.i,`${sn}: ${card(i).n} auf die Hand von ${vnm(G.players[i.o])}.`);move(i,'hand',{force:1})}break}
    case'dar':{const C=p.ai?p.hand.filter(h=>hv(p,h)<2.2):L(),k=C.length;for(const h of[...C])move(h,a[1]==='lib'?'lib':'gy');log(p.i,`${sn}: ${k} ${a[1]==='lib'?'unter die Bibliothek':'abgeworfen'}, ${k+ +a[0]} gezogen.`);draw(p,k+ +a[0]);break}
    case'drr':{const w=where(src.id),h=where(it.dr);if(w?.z!=='gy'||h?.z!=='hand')break;move(h.c,'top',{force:1});for(let k=+a[0];k-->0&&p.lib.length;)move(p.lib[0],'gy',{force:1});const x=where(src.id);if(x)move(x.c,'hand');log(p.i,`Dredge: ${sn} auf die Hand, ${a[0]} gemillt.`);break}
    case'cbn':{const i=p.cmd[0];if(i){p.cmd.splice(0,1);p.hand.push(i);log(p.i,`${card(i).n} kommt auf die Hand.`)}break}
    case'xld':p.land-=N(a[0]);log(p.i,`${sn}: ${N(a[0])} zusätzliche${N(a[0])>1?' Länder':'s Land'} diesen Zug.`,'q');break;
    case'slb':{const w=where(src.id);if(w&&w.z!=='lib'){move(w.c,'lib',{force:1})}break}
    case'lb3':{const w=where(src.id);if(w&&(w.z==='gy'||w.z==='ex')){const q=w.p,id=w.c.id;move(w.c,'top',{force:1});const i=q.lib.findIndex(c=>c.id===id);if(i===0){const[y]=q.lib.splice(0,1);q.lib.splice(2,0,y);log(p.i,`${sn} liegt an dritter Stelle der Bibliothek.`,'q')}}break}
    case'tps':{const i=byId(src.id);if(i)i.tap=1;break}
    case'exr':{const i=byId(src.id);if(i){i.frz=1;log(p.i,`${sn} wird angestrengt und enttappt nächstes Mal nicht.`,'q')}break}
    case'frc':G.frc=G.turns;log(p.i,`${sn}: Gegnerische Kreaturen müssen diesen Zug angreifen.`);break;
    case'mwc':if(G.active===p.i){G.nob=G.turns;log(p.i,`${sn}: Diesen Zug blockt niemand.`,p.ai?'bad':'good')}else{G.mwc={t:G.turns,p:p.i};log(p.i,`${sn}: Diesen Zug greift niemand ${p.ai?p.name:'dich'} an.`)}break;
    case'lgi':{const C=p.bf.filter(i=>card(i).cr);for(const i of C){const id=i.id;move(i,'ex',{force:1});if(where(id)?.z==='ex')(G.bk2??=[]).push({id})}log(p.i,`${sn}: ${C.length} Kreaturen sind bis zum nächsten Kampf im Exil.`);break}
    case'emb':{(p.em??=[]).push({id:G.nid++,t:+a[0],o:p.i,c:p.i});log(p.i,`${sn}: ${me} ${p.ai?'erhält':'erhältst'} ein Emblem.`,p.ai?'bad':'good');break}
    case'jc1':p.jc=G.turns+alive().length-1;log(p.i,`${sn}: Angreifer gegen ${p.ai?p.name:'dich'} haben −1/−0 bis zum nächsten Zug.`,'q');break;
    case'win':G.over={win:!p.ai,why:sn,w:p.i};log(p.i,`${sn}: ${p.ai?p.name+' gewinnt':'Du gewinnst'} das Spiel!`,p.ai?'dead':'good');break;
    case'gxt':{const L0=f.tgs?f.tgs.map(byId).filter(Boolean):t?[t]:p.bf.filter(i=>canAtk(i)).sort((x,y)=>pow(y)-pow(x)).slice(0,N(a[0]));for(const i of L0)(i.gx??=[]).push(sh2(a[1]));log(p.i,`${sn}: ${group(L0.map(i=>card(i).n))||'niemand'} ${L0.length>1?'erhalten':'erhält'} eine Fähigkeit bis zum Zugende.`);break}
    case'par':{let k=0;for(const q of alive())if(q.lib[0]&&!card(q.lib[0]).land)k++;log(p.i,`${sn}: ${k} Nichtland-Karten aufgedeckt.`);if(k)token(p,+a[0],k);for(const q of alive())draw(q,1);break}
    case'rng':{p.ring=Math.min(4,(p.ring||0)+1);const i=t||p.bf.filter(i=>card(i).cr).sort((x,y)=>(y.ring||0)-(x.ring||0)||val(y)-val(x))[0];for(const x of p.bf)if(x!==i)delete x.ring;if(i)i.ring=1;log(p.i,`Der Ring verführt ${p.ai?p.name:'dich'} (Stufe ${p.ring})${i?`, Ringträger ist ${card(i).n}`:''}.`);break}
    case'wmf':{const W=alive().map(q=>({q,n:q.ai?Math.floor(rnd()*(q.life>25?8:q.life>12?5:2)):Math.max(0,Math.min(99,n??0))})),hi=Math.max(...W.map(w=>w.n)),lo=Math.min(...W.map(w=>w.n));log(p.i,`${sn}: ${W.map(w=>`${w.q.ai?w.q.name:'du'} ${w.n}`).join(', ')}.`);for(const w of W){if(w.n===hi&&hi>0)dmgP(w.q,hi,p,src,sn)}for(const w of W)if(w.n!==lo&&!w.q.dead){for(const h of[...w.q.hand])move(h,'gy');draw(w.q,7)}break}
    case'rsk':case'cgh':{const q=f.tf!=null?G.players[f.tf]:top(p);if(!q)break;const R=f.op==='rsk',A=R?{op:'L',a:['4','T','d'],tr:'S',tf:q.i}:{op:'D',a:['3','Y'],tr:'S'},B=R?{op:'D',a:['3','Y'],tr:'S'}:{op:'cg2',a:[],tr:'S',tf:q.i};
      if(q.ai){const g=R?q.life>13||p.hand.length>6&&q.life>6:q.life<22;log(p.i,`${q.name} entscheidet: ${R?(g?'4 Schaden':'3 Karten für '+(p.ai?p.name:'dich')):(g?(p.ai?p.name:'du')+' zieht 3':'Karten millen')}.`.replace('du zieht','du ziehst'));apply(g?A:B,p,src,undefined,{g:G.nid++,...(g?{}:{})})}else G.prompts.push({t:'w2',s:sn,p:p.i,src:{...src},A,B,l:R?['4 Schaden nehmen',p.name+' zieht 3 Karten']:[p.name+' zieht 3 Karten','3 Karten millen, Schaden in Höhe der Manawerte']});break}
    case'cg2':{const L0=[];for(let k=3;k-->0&&p.lib.length;){L0.push(card(p.lib[0]));move(p.lib[0],'gy',{force:1})}const d=L0.reduce((s,c)=>s+c.cmc,0),q=G.players[f.tf];log(p.i,`${sn}: ${group(L0.map(c=>c.n))} gemillt, ${d} Schaden an ${nm(q)}.`,q.i?'':'bad');dmgP(q,d,p,src,sn);break}
    case'pwb':{const i=p.lib[0];if(!i)break;log(p.i,`${sn} deckt ${card(i).n} auf.`,'q');if(!card(i).land&&card(i).cmc===it.subj?.mv&&!K(card(i),'C','S').length)freeCast(p,i);break}
    case'tbt':{const q=G.players[it.ctl??-1];if(!q)break;for(let k=1+Math.floor(rnd()*3);k-->0&&q.lib.length;)move(q.lib[0],'gy',{force:1});const B=[];let h=null;while(q.lib.length&&!h){const i=q.lib.shift();if(!card(i).land)h=i;else B.push(i)}q.lib.push(...shuffle(B));if(h){q.lib.unshift(h);log(p.i,`${sn}: ${q.ai?q.name+' findet':'Du findest'} ${card(h).n}.`);if(!K(card(h),'C','S').length)freeCast(q,h)}break}
    case'mbs':{const C=(f.tgs?f.tgs.map(byId):p.ai?p.bf.filter(i=>fit(i,'Myr',p)&&!i.tap&&(i.sick||pow(i)<2)&&!isAtkE(i)):[]).filter(Boolean),i=byId(src.id);for(const x of C)x.tap=1;if(i&&C.length){i.mp=(i.mp||0)+C.length;const q=G.players[it.def??-1];if(q)dmgP(q,C.length,p,src,sn);log(p.i,`${sn}: ${C.length} Myr getappt, +${C.length}/+0 und ${C.length} Schaden.`,p.ai?'bad':'')}break}
    case'enc':for(const q of foes(p)){const y={id:G.nid++,k:src.k,o:p.i,c:p.i,tk:1,kw:'H',eot:'s'};p.bf.push(y);log(p.i,`${sn}: Kopie für ${nm(q)}.`,'q');etb(y)}break;
    case'cvc':{const C=(it.cvo||[]).map(byId).filter(i=>i&&card(i).cr);for(const i of C)apply({tr:'S',op:'cn',a:['1']},p,i,undefined,{id:i.id,g:G.nid++});break}
    case'ctx':{const k=G.stack.findLastIndex(s=>s.p!==p.i&&((s.fx||[]).some(g=>g.tf===p.i||g.tg!=null&&byId(g.tg)?.c===p.i&&card(byId(g.tg)).cr)));if(k<0){log(p.i,`${sn}: Nichts auf dem Stapel zielt auf ${p.ai?p.name:'dich'}.`,'q');break}const y=G.stack.splice(k,1)[0];log(p.i,`${sn} neutralisiert ${card(y.c).n}.`,'good');if(!y.copy&&!y.trig)toZone(y.c,'gy');break}
    case'htk':{const q=G.players[it.xc??-1];if(!q)break;const C=q.bf.filter(i=>card(i).t.includes('Artifact'));for(const i of C){q.bf.splice(q.bf.indexOf(i),1);i.c=p.i;i.sick=1;p.bf.push(i)}if(C.length)log(p.i,`${sn} übernimmt ${C.length} Artefakte.`,q.i?'':'bad');break}
    case'ovm':p.ovm=1;log(p.i,`${sn}: Der nächste Spontanzauber oder die nächste Hexerei ist nicht neutralisierbar.`,'q');break;
    case'ifx':break;
    case'mc':{const i=t,m=f.me!=null?byId(f.me):null;if(!i||!m)break;const k=m.p1>0?'p1':m.p1<0?'m1':m.qc>0?'qc':Object.keys(m.ct||{})[0]||(m.loy>0?'loy':m.lo?'lo':null);if(!k)break;take(m,k,1);put(i,k,1);log(p.i,`${sn}: eine Marke von ${card(m).n} auf ${card(i).n}.`);break}
    case'stn':{const i=byId(src.id);if(!i)break;i.qc=(i.qc||0)+(it.sac?.p||0);log(p.i,`${sn}: ${i.qc} von ${a[0]} Ladungsmarken.`,'q');if(i.qc>=+a[0]&&!i.acp){i.ac=1;i.acp=1;i.kx=(i.kx||'')+(a[1]||'');log(p.i,`${sn} ist jetzt eine Kreatur.`,p.ai?'bad':'good')}break}
    case'kc':{const i=t||byId(X.tg?.id);if(i)for(const k of a[0])put(i,k,1);break}
    case'pc':{const i=t||p.bf.filter(i=>card(i).cr).sort((x,y)=>val(y)-val(x))[0];if(i){(i.gx??=[]).push('N:pr2,'+a[0]);log(p.i,`${card(i).n} hat bis zum Zugende Schutz vor ${({White:'Weiß',Blue:'Blau',Black:'Schwarz',Red:'Rot',Green:'Grün'})[a[0]]}.`)}break}
    case'shs':{const w=where(src.id);if(w?.z==='gy'){move(w.c,'lib',{force:1});shuffle(p.lib);log(p.i,`${sn} wird in die Bibliothek gemischt.`,'q')}break}
    case'mnf':for(let k=a[0]?N(a[0]):1;k-->0;){const q=a[1]==='Y'?p:G.players[X.tg?.c??-1],i=q?.lib[0];if(!i)break;q.lib.shift();q.bf.push({id:i.id,k:i.k,o:i.o,c:q.i,sick:1,cu:{n:'Manifest',pt:'2/2'}});log(p.i,`${q.ai?q.name+' manifestiert':'Du manifestierst'} die oberste Karte als 2/2.`)}break;
    case'eva':{const w=where(src.id);if(w?.z!=='bf')break;const c=f.tg!=null?where(f.tg)?.c:null;if(!c){move(w.c,'ex',{force:1});log(p.i,`${sn} wird exiliert.`,'q');break}const x=move(c,'bf',{c:p.i});attach(x,w.c);queue(p,x,fl(x,'e'),{subj:info(x)});arrive(x);break}
    case'cbc':{const y=G.stack.at(-1),h=byId(byId(src.id)?.at),L=(y?.fx||[]).filter(g=>g.tg!=null||g.tf!=null);if(!y||!h||y.p===p.i||L.length!==1||L[0].op!=='K'&&L[0].op!=='S'||!matches(h,L[0].a[0])||L[0].a[4]&&!fit(h,L[0].a[4],p)||L[0].tg===h.id)break;L[0].tg=h.id;L[0].tf=L[0].tgs=null;log(p.i,`${sn} lenkt ${card(y.c).n} auf ${card(h).n} um.`,'good');break}
    case'hfr':for(const s of atts(byId(src.id)||{id:-1}))if(card(s).fx.some(g=>g.op==='hfr')){const q=G.players[s.c];log(p.i,`${card(s).n} wird geopfert, ${nm(q)==='dich'?'du ziehst':q.name+' zieht'} eine Karte.`);sacr(s);draw(q,1)}break;
    case'ramp':{const b=(G.cb?.bl[src.id]||[]).length-1,i=byId(src.id);if(i&&b>0){i.mp=(i.mp||0)+b*a[0];i.mq=(i.mq||0)+b*a[0]}break}
    case'pbi':{const R=[];for(const q of alive())for(const i of q.gy.filter(i=>card(i).t.startsWith('Basic'))){const x=move(i,'bf',{tap:1});if(x)R.push(x)}log(p.i,`${sn}: ${R.length} Standardländer kehren zurück.`);for(const x of R)etb(x);break}
    case'rfc':{const i=t||(p.ai&&G.cb?.p!==p.i?(G.cb?.atks||[]).filter(a=>a.def===p.i).map(a=>byId(a.id)).sort((x,y)=>pow(y)-pow(x))[0]:null);if(!i||!G.cb)break;i.tap=0;G.cb.atks=G.cb.atks.filter(a=>a.id!==i.id);delete G.cb.bl[i.id];log(p.i,`${sn} entfernt ${card(i).n} aus dem Kampf.`,'good');break}
    case'ncp':G.ncp=G.turns+alive().length;log(p.i,`${sn}: Bis zum Ende ${p.ai?'des nächsten Zugs von '+p.name:'deines nächsten Zugs'} darf niemand Kreaturen oder Planeswalker wirken.`,'bad');break;
    default:return false}
  return true}
// Echo und kumulative Versorgung
const dueOf=i=>{const c=card(i),e=c.fx.find(f=>f.op==='ec'&&f.tr==='N');if(e&&!i.ecd)return{c:e.a[0],e:1};const u=c.fx.find(f=>f.op==='cu'&&f.tr==='N');if(u)return{c:u.a[0].repeat((i.age||0)+1),u:1};return null};
function dues(p){for(const i of[...p.bf]){const d=dueOf(i);if(!d)continue;const c=d.u?{g:+card(i).fx.find(f=>f.op==='cu').a[0]*((i.age||0)+1)||0,pips:[],x:0}:parseCost(d.c);c.cmc??=c.g;if(d.e)i.ecd=1;else i.age=(i.age||0)+1;
  if(p.ai){const pl=planPay(p,c);if(pl&&(d.e?val(i)>3&&G.round>4:i.age<4)){doPay(p,pl);log(p.i,`${p.name} zahlt für ${card(i).n}.`,'q')}else{log(p.i,`${card(i).n} wird nicht bezahlt und geopfert.`,'q');sacr(i)}}
  else G.prompts.push({t:'due',id:i.id,c,s:card(i).n,w:d.e?'Echo':'Kumulative Versorgung'})}}

// ---------- Stapel ----------
const mgc=(p,c)=>{if(c.inst||c.sorc)for(const s of[...p.bf])queue(p,s,fl(s,'mg'),{subj:{id:-1,c:p.i,n:c.n,mv:c.cmc,t:c.t,p:0,q:0}})};
function cast(p,i,o={}){
  // o: {pay, x, alt, f(face), gk(aus dem Friedhof), em(Emerge)}
  G.an=(G.an||0)+1;const w=where(i.id),c=o.f?card(i).back:card(i);let sc=o.sacs||[];
  const ms=c.fx.some(f=>f.op==='e'&&f.a[0]==='ms')?(o.pay?.pl?total(costOf(p,i))+(o.x||0)*(c.c.x||0):0):null;
  if(w.z==='cmd')p.tax[i.id]=(p.tax[i.id]||0)+2;w.p[w.z].splice(w.i,1);if(o.pay?.pl)doPay(p,o.pay.pl);if(o.pay?.xl)hurt(p,o.x||0,c.n);p.nx=0;let ep={};if(o.pay?.gk==='sp'){const q=stat(p,'sp').find(({s,f})=>s.spt!==G.turns&&fit(i,f.a[0],p));if(q)q.s.spt=G.turns}
  if(o.pay?.ex)ep=exPay(p,o.pay.ex,i.id,{S:sc,D:o.discs,...o.ch});else for(const id of sc){const x=byId(id);if(x){log(p.i,`${card(x).n} wird geopfert.`,'q');ep.sac=sacr(x)}}
  for(const id of o.pay?.tp||[]){const h=byId(id);if(h)h.tap=1}if(o.pay?.tp?.length)log(p.i,`Getappt als Hilfe: ${group(o.pay.tp.map(id=>card(byId(id)).n))}.`,'q');
  for(const id of o.pay?.dv||[]){const h=where(id);if(h?.z==='gy'){move(h.c,'ex',{force:1});const y=where(id);if(y)y.c.av=i.id}}
  if(o.pay?.pitch){const h=p.hand.find(x=>x.id===o.pay.pitch);if(h){move(h,'ex');p.life--}}
  const it={id:G.nid++,p:p.i,c:{id:i.id,k:i.k,o:i.o,c:p.i,cmd:i.cmd,t:i.t},x:o.x||0,from:w.z};if(ms!=null)it.ms=ms;if(o.pay?.pt)it.c.pt=o.pay.pt;if(o.pay?.ev)it.evk=1;if(o.pay?.warp)it.warp=1;if(o.pay?.tp)it.cvo=o.pay.tp;if((c.inst||c.sorc)&&p.ovm){it.nc=1;p.ovm=0}it.g=it.id;if(ep.sac)it.sac=ep.sac;if(o.kick||o.pay?.kick)it.kick=o.kick||o.pay.kick;if(o.copy)it.copy=1;if(o.pay?.md)it.md=o.pay.md;if(o.ex)it.fb=1;if(o.pay?.gk==='sp')it.spx=stat(p,'sp').some(({f})=>f.a[1])?1:0;if(!c.cr)p.ns=(p.ns||0)+1;if(c.inst||c.sorc)p.isc=(p.isc||0)+1;
  if(o.pay?.gk==='Fl'||o.pay?.gk==='Ha'||o.pay?.gk==='Js'||(w.z==='gy'&&!c.perm&&!i.gc&&o.pay?.gk!=='Es')||i.xp?.ex||c.fx.some(f=>f.op==='fbx'))it.fb=1;if(o.em)it.em=1;p.sp=(p.sp||0)+1;
  if(o.f)it.c.f=1;if(it.x)it.c.x=it.x;
  if(p.ai){const fs=c.fx.filter(f=>o.alt?f.tr==='o'+o.alt:f.tr==='S');it.fx=aim(p,mdFx(c,it.md,fs.filter(f=>f.op!=='C')),it);if(o.fx)it.fx=o.fx;for(const f of it.fx){if(f.tg!=null&&!wardPay(p,f.tg))f.tg=f.tgs=null;const t=f.tg!=null&&byId(f.tg);if(t&&t.c===p.i)queue(p,t,fl(t,'hr'));if(t)zielt(p,t)}}
  else if(o.alt)it.alt=o.alt;
  if(o.ctr!=null){it.ctr=o.ctr;it.ctl=G.stack.find(s=>s.id===o.ctr)?.p}
  G.stack.push(it);
  log(p.i,`${p.ai?p.name+' wirkt':'Du wirkst'} ${c.n}${it.x?` (X=${it.x})`:''}.`);
  const u={id:i.id,c:p.i,n:c.n,p:+c.p||0,q:+c.q||0,mv:c.cmc+it.x*(c.c.x||0),t:c.t},X={subj:u,fz:w.z},S0=G.stack.length;
  queue(p,{...it.c,bf:0},c.fx.filter(f=>f.tr==='cs'),X);
  if(!p.ai)for(const t of[...p.tr])if(t.f.op==='cq'&&t.s===i.id&&!t.f.pay){p.tr=p.tr.filter(y=>y!==t);apply(t.f,p,{...it.c},undefined,{...t.it})}
  for(const q of alive())for(const s of[...q.bf]){if(s.sl>0&&q===p){s.sl--;if(!s.sl)log(p.i,`${card(s).n} erwacht.`)}
    for(const f of card(s).fx){const e=f.tr;if(!/^[cC](A|2|A2)?$/.test(e))continue;if(e.endsWith('2')&&p.sp!==2)continue;
      if(!e.includes('A')&&(e[0]==='c')!==(q===p))continue;if(!costHit(c,f.flt,q,i))continue;if(f.pay&&card(s).fx.find(g=>g.tr===f.tr&&g.pay===f.pay)!==f)continue;queue(q,s,f.pay?card(s).fx.filter(g=>g.tr===f.tr&&g.pay===f.pay):[f],X)}}
  mgc(p,c);return it;
}
const zielt=(p,i)=>{queue(G.players[i.c],i,fl(i,'zs'),{subj:info(i)});if(i.c===p.i)return;const P=G.players[i.c];for(const s of[...P.bf])queue(P,s,fl(s,'zi').filter(f=>fit(i,f.flt,P)),{subj:info(i)})};
function canCounter(q,it){
  const c=card(it.c);if(it.trig||it.nc||c.kw.includes('U'))return null;
  const L=[];
  for(const h of q.hand)for(const f of K(card(h),'C','S')){
    const k=f.a[0];if(!(k==='A'||(k==='c'&&c.cr)||(k==='n'&&!c.cr)||(k==='i'&&(c.inst||c.sorc))||(k==='s'&&!c.cr&&!c.land)))continue;
    const pay=canCast(q,h);if(pay)L.push({h,f,pay});
  }
  return L.sort((a,b)=>card(a.h).cmc-card(b.h).cmc)[0]||null;
}
// Zauber, den ein Kopierzauber treffen kann; Kopierzauber selbst zählen nicht, sonst kopieren sie sich endlos gegenseitig
const csNur=c=>c.fx.some(f=>f.tr==='S'&&f.op==='cs'&&!f.m);
const csZiel=(p,w)=>[...G.stack].reverse().find(s=>(s.p===p.i||w==='a')&&!s.trig&&s.ctr==null&&!csNur(card(s.c))&&(w==='p'?card(s.c).perm:!card(s.c).perm));
function aiKopie(it){const q=G.players[it.p];if(!q.ai||q.dead||it.trig||it.copy||it.ctr!=null||card(it.c).perm||csNur(card(it.c))||imp(it)<3)return false;
  for(const h of q.hand)if(card(h).inst&&csNur(card(h))){const pay=canCast(q,h);if(pay){cast(q,h,{pay,x:0});return true}}return false}
const pdZ=p=>{const L=[...G.stack].reverse().filter(s=>!s.trig&&s.ctr==null&&!card(s.c).perm);return L.find(s=>s.p!==p.i)||L[0]};
function aiCounter(it){
  const who=G.players[it.p],order=[];for(let k=1;k<G.players.length;k++)order.push(G.players[(it.p+k)%G.players.length]);
  for(const q of order){
    if(!q.ai||q.dead)continue;if(smart(q)){if(kiCounter(it,q))return true;continue}const x=canCounter(q,it);if(!x)continue;
    let go=false;
    if(it.ctr!=null){const t=G.stack.find(s=>s.id===it.ctr);go=!!t&&t.p===q.i&&imp(t)>=5&&rnd()<.75}
    else{
      let s=imp(it);const aimMe=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i);
      if(aimMe)s+=1.5;if(isTop(who))s+=.7;else s-=.8;
      if(!who.ai)s+=[-1,0,.8][G.opts.lvl];
      go=s>=CT[G.opts.lvl]&&rnd()<[.6,.8,.95][G.opts.lvl];
    }
    if(go){const u=x.f.a[1];cast(q,x.h,{pay:x.pay,ctr:it.id,fx:aim(q,card(x.h).fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!f.m),it)});if(u)G.stack.at(-1).un=numAI(u,q);return true}
  }
  return false;
}
function needMe(it){
  const me=G.players[0];if(me.ai||me.dead)return false;
  if(it.p===0)return!it.trig&&!it.copy&&!card(it.c).perm&&!csNur(card(it.c))&&me.hand.some(h=>{const c=card(h);return(c.inst||c.kw.includes('f'))&&c.fx.some(f=>f.op==='cs')&&!!canCast(me,h)});
  if(it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===0)return true;
  if((it.fx||[]).some(f=>hits0(f,it)))return true;
  if(it.trig)return false;
  if(G.opts.stop==='all')return true;
  return imp(it)>=3&&!!canCounter(me,it);
}
function resolve(){
  const it=G.stack.pop();if(!it)return;if(G.players[it.p].ai)for(const f of it.fx||[])if(f.tg!=null){const t=byId(f.tg);if(t&&t.c!==it.p&&has(t,'X')){log(it.p,`${card(t).n} ist fluchsicher, ${card(it.c).n} verliert dieses Ziel.`,'q');f.tg=-1;f.tgs=null}}
  const p=G.players[it.p],c=card(it.c);
  if(it.trig){const src=byId(it.c.id)||it.c,h={...it.it,id:it.c.id};runFx(p,src,it.fx,h);return}
  if(it.ctr!=null){
    const k=G.stack.findIndex(s=>s.id===it.ctr);
    if(k>=0){const t=G.stack[k],q=G.players[t.p];
      let paid=false;if(it.un&&q.ai){const pl=planPay(q,{g:it.un,pips:[],x:0});if(pl){doPay(q,pl);paid=true;log(q.i,`${q.name} zahlt ${it.un}.`)}}
      if(!paid){G.stack.splice(k,1);log(it.p,`${c.n} neutralisiert ${card(t.c).n}.`,t.p===0?'bad':'good');if(t.p===0)G.st.ctr++;if(!t.copy)toZone(t.c,t.fb?'ex':'gy')}}
  }
  if(c.perm){
    const i={id:it.c.id,k:it.c.k,o:it.c.o,c:p.i,sick:1};if(it.c.cmd&&!it.copy)i.cmd=1;if(it.copy)i.tk=1;if(it.spx)i.spx=1;if(it.c.f)i.f=1;
    if(it.c.pt)[i.bp,i.bq]=it.c.pt.split('/').map(Number);if(it.c.pt)i.prt=1;if(it.warp)i.eot='w';enter(i,it.x,{cast:{from:it.from,kick:it.kick,ms:it.ms}});p.bf.push(i);etb(i,it);
    if(byId(i.id)&&!c.land)aiInstants('perm',i);
  }else{
    if(p.ai){if(!it.copy&&!c.fx.some(f=>f.op==='sus'))toZone(it.c,it.fb?'ex':'gy');for(const f of it.fx||[])if(f.tg!=null)it.ctl=byId(f.tg)?.c??it.ctl;runFx(p,it.c,(it.fx||[]).filter(f=>!f.cnd||f.cnd[0]==='>'||cond(f.cnd,p,it.c,it)),it);if(!it.copy&&c.fx.some(f=>f.op==='sus')){toZone(it.c,'gy');apply(c.fx.find(f=>f.op==='sus'),p,it.c,undefined,it)}}
    else{queue(p,it.c,mdFx(c,it.md,c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C')),it);if(!it.copy)hint(p,it.c,c);if(!it.copy)toZone(it.c,it.fb?'ex':'gy')}
    if(!p.ai&&c.fx.some(f=>f.op==='W'))G.wiped=1;
  }
  sba();
}
function toZone(c,z){ // Karte vom Stapel in eine Zone
  if(c.t!=null)return;const own=G.players[c.o],n={id:c.id,k:c.k,o:c.o,c:c.o};
  if(c.cmd){n.cmd=1;own.cmd.push(n);return}
  if(c.f&&z==='gy'&&card({k:c.k}).mode==='Adv'){z='ex';n.adv=1}
  if(z==='gy')for(const s of all())for(const f of card(s).fx)if(f.op==='Y'&&(f.a[0]==='A'||s.c!==c.o))z='ex';
  own[z].push(n);
}

// ---------- KI ----------
function aiInstants(ev,i){
  const ctrl=i?i.c:G.active;
  const only=ev==='perm'?x=>x===i:ev==='atk'?x=>G.cb?.atks.some(a=>a.id===x.id):null;
  for(let k=1;k<G.players.length;k++){
    const q=G.players[(ctrl+k)%G.players.length];if(!q.ai||q.dead||q.i===ctrl)continue;if(smart(q)){if(kiInstants(ev,i,q))return true;continue}
    for(const h of[...q.hand]){const c=card(h);if(!c.inst||K(c,'C').length)continue;
      const f=c.fx.find(f=>f.op==='K'&&f.tr==='S');if(!f)continue;
      const pay=canCast(q,h);if(!pay)continue;
      const t=bestTarget(q,f,{x:pay.x},only);if(!t)continue;
      const atkMe=ev==='atk'&&G.cb.atks.some(a=>a.id===t.i.id&&a.def===q.i);
      const thr=THR[G.opts.lvl]-.3-(ev==='end'?.9:0)-(atkMe?1:0);
      if(t.s<thr||rnd()>.8)continue;
      cast(q,h,{pay,x:pay.x,fx:[{...f,tg:t.i.id},...c.fx.filter(g=>g!==f&&g.tr==='S'&&!g.m&&g.op!=='K')]});return true}
  }
  if(ev==='end'){const q=G.players[(G.active+1)%G.players.length];if(q.ai&&!q.dead&&!smart(q))for(const h of[...q.hand]){const c=card(h);
    if((c.inst||(c.cr&&c.kw.includes('f')))&&!K(c,'C').length&&!K(c,'K').length&&(K(c,'D').length||c.cr)){const pay=canCast(q,h);if(pay){cast(q,h,{pay,x:pay.x});return true}}}}
  return false;
}
function bestLand(p,L){
  const have=p.bf.filter(i=>card(i).mana).map(i=>card(i).mana.c).join(''),need={};
  for(const h of[...p.hand,...p.cmd])for(const s of card(h).c.pips)for(const x of s)need[x]=(need[x]||0)+1;
  const sc=i=>{const c=card(i),m=c.mana?.c||'';let s=c.mana?1:.5;for(const x of m)s+=(need[x]?1:0)*(have.includes(x)?.4:3);if(c.kw.includes('t'))s+=G.round<3?.5:-.6;return s+c.fx.length*.1};
  return [...L].sort((a,b)=>sc(b)-sc(a))[0];
}
function playLand(p,i,f,pay){
  p.land++;const gl=p.gy.includes(i)&&gyLand(p,i)===2&&stat(p,'sp').find(({s,f})=>s.spt!==G.turns&&fit(i,f.a[0],p));const n=move(i,'bf',f?{f:1,pay,c:p.i}:{pay,c:p.i});if(gl){gl.s.spt=G.turns;if(gl.f.a[1])n.spx=1}G.plg=1;log(p.i,`${p.ai?p.name+' spielt':'Du spielst'} ${card(n).n}.`,'q');
  const fe=card(n).fx.find(f=>f.tr[0]==='a'&&/T.*s/.test(f.tr)&&f.op==='R'&&f.a[1]==='b');
  if(p.ai&&fe&&!card(n).mana){const L=p.lib.filter(x=>card(x).land&&fit(x,fe.a[2]||'Basic',p)),b=bestLand(p,L);move(n,'gy');if(b){if(/p1/.test(fe.tr))hurt(p,1,card(n).n);const r=move(b,'bf',{tap:fe.a[3]==='u'?0:1});etb(r)}shuffle(p.lib);G.plg=0;return}
  etb(n);G.plg=0;
}
const ncol=p=>new Set([...p.cmd,...p.bf,...p.gy,...p.ex,...p.hand].filter(c=>c.cmd).flatMap(c=>[...(dbk(c.k)?.ci||card(c).col)])).size||1;
function abil(p,i,f,o={}){
  if(f.tr[0]==='L'){if(i.used)return null;const k=f.tr.slice(1).replace(/[a-z]$/,''),d=k[1]==='X'?0:+k;if(i.loy+d<0)return null;return{loy:d}}
  if(!/^[aqg]/.test(f.tr))return null;if(locked(i,'x'))return null;
  if(f.cnd&&f.cnd[0]!=='>'&&(f.cnd==='o1'?i.oc===G.turns:!cond(f.cnd,p,i)))return null;
  const [cs,e0]=f.tr.slice(1).split('|'),e=(e0||'').replace('pC','p'+ncol(p)),x=extras(e),fl=x.fl;if(fl.includes('x')&&p.ai)return null;if(fl.includes('b')&&(i.atk!==G.turns||i.used))return null;if(fl.includes('m')&&!(p.spd>=4))return null;{const v=fl.match(/v(\d)/);if(v&&(i.lv||1)!==+v[1])return null}
  if(fl.includes('T')&&(i.tap||(card(i).cr&&i.sick&&!has(i,'H'))))return null;
  {const q=fl.match(/[qQ](\d+)/);if(q&&!((i.qc||0)>=+q[1]))return null}if(f.op==='sdl'&&(i.sad===G.turns||G.active!==p.i))return null;if(f.op==='cw'||f.op==='sdl'){if(i.ac&&f.op==='cw')return null;const C=crew(p,i,+f.a[0]);if(!C)return null;return{pl:planPay(p,parseCost(cs)),cw:C}}
  if(p.ai&&(i.used||0)>=(x.sac?3:1))return null;
  const was=i.tap;if(fl.includes('T'))i.tap=1;const ok=exOk(p,x,i.id);let C=parseCost(cs),X=0;for(const q of card(i).fx)if(q.op==='abr'&&q.tr==='N'){const n=Math.min(C.g,num(q.a[0],p,i)||0);C={...C,g:C.g-n,cmc:C.cmc-n}}if(C.cmc>1&&C.g&&stat(p,'acl').some(({f})=>fit(i,f.a[0],p)))C={...C,g:C.g-1,cmc:C.cmc-1};if(f.op==='et'&&f.a[0]==='y'&&G.active!==p.i)return null;if(f.op==='at'&&f.a[0]==='leg'&&!p.bf.some(x=>card(x).cr&&card(x).leg))return null;if(C.x){X=o.x??Math.max(0,avail(p)-C.cmc)}const pl=ok&&planPay(p,C,0,X);i.tap=was;
  return pl?{pl,tap:fl.includes('T'),sac:fl.includes('s'),exs:fl.includes('E'),oth:fl.includes('x'),life:x.life,S:x.sac,D:x.disc,ex:{...x,life:0},x:C.x?X:undefined,rq:(fl.match(/Q(\d+)/)||[])[1]}:null;
}
function aiSaddle(p){for(const i of p.bf)for(const f of card(i).fx)if(f.op==='sdl'&&i.sad!==G.turns&&canAtk(i)){const C=crew(p,i,+f.a[0]);if(C&&C.every(id=>!canAtk(byId(id))||pow(byId(id))<2)){for(const id of C)byId(id).tap=1;i.sad=G.turns;log(p.i,`${card(i).n} wird gesattelt.`,'q')}}}
// wer ein Fahrzeug bemannt: schwache oder frisch gekommene Kreaturen zuerst
const cwP=x=>pow(x)+card(x).fx.reduce((a,f)=>a+(f.op==='cwp'?+f.a[0]:0),0);
function crew(p,i,n){if(card(i).t.includes('Vehicle')){const k=stat(p,'cwn')[0];if(k)n=Math.min(n,+k.f.a[0])}const L=p.bf.filter(x=>x.id!==i.id&&card(x).cr&&!x.tap).sort((a,b)=>(b.sick||0)-(a.sick||0)||cwP(a)-cwP(b)),R=[];let s=0;for(const x of L){if(s>=n)break;s+=cwP(x);R.push(x.id)}return s>=n?R:null}
function payAbil(p,i,a,S,D){ // gibt Infos über Geopfertes zurück
  for(const id of a.cw||[])byId(id).tap=1;if(a.cw)i.cwl=a.cw;
  if(a.pl)doPay(p,a.pl);if(a.tap)i.tap=1;i.used=(i.used||0)+1;if(a.loy!=null)i.loy+=a.loy;if(a.rq)i.qc-=+a.rq;if(a.life)hurt(p,a.life,card(i).n);let u=null;
  if(a.ex){const r=exPay(p,a.ex,i.id,{S,D,R:a.R,T:a.T,G:a.G,M:a.M});u=r.sac||null;a.dc=r.dc}
  if(a.sac)sacr(i);if(a.exs)move(i,'ex',{force:1});sba();return u}
function spellScore(p,i,x){
  const c=card(i),it={x,self:i,subj:c.cr?{p:+c.p||0,q:+c.q||0,mv:c.cmc}:null};let s;
  const E=c.fx.filter(f=>f.op!=='?'&&(c.perm?f.tr==='e':f.tr==='S')),mod=E.filter(f=>f.m),nm=E.filter(f=>!f.m);
  const es=nm.reduce((a,f)=>a+fxScore(p,f,it),0)+(mod.length?Math.max(...mod.map(f=>fxScore(p,f,it))):0);
  if(c.perm){
    if(c.leg&&p.bf.some(b=>b.k===i.k))return -1;
    if(c.aura&&!auraHost(p,i))return -1;if(c.eq&&p.bf.filter(x=>card(x).eq).length>2)return -1;
    s=2+c.cmc*.8+es*.6+c.fx.filter(f=>'uzcCdnNL'.includes(f.tr[0])).length*.8+(i.cmd?2:0);
    if(c.mana&&G.round<7)s+=5;
    if(c.kw.includes('f')&&c.cr&&!i.cmd)s-=1.5;
    return s;
  }
  if(K(c,'C').length)return -1;
  if(c.inst&&K(c,'K').length&&es<6.5)return -1;
  if(K(c,'M').length||K(c,'V').length)return -1;
  if(!E.length)return c.inst?-.5:.6;
  return es;
}
const SEA='Kraken/Leviathan/Octopus/Serpent/Whale',SEA4='Kraken/Leviathan/Octopus/Serpent';
// alle aktivierbaren Fähigkeiten, auch durch Ausrüstung verliehene
const gyAb=i=>card(i).fx.filter(f=>f.tr[0]==='g'&&f.tr!=='gl');
const ulkF=i=>{if(i.vr||i.t!=null)return[];const c=card0(i),o=c.back||c.front;return c.t.includes('Room')&&o?[{tr:'a'+o.cost+'|',op:'ulk',a:[o.n.replace(/,/g,'‚')],m:0}]:[]};
const abils=i=>[...ulkF(i),...[...card(i).fx,...grants(i)].filter(f=>'aLq'.includes(f.tr[0])),...atts(i).flatMap(s=>card(s).fx.filter(f=>f.tr[0]==='G').map(f=>({...f,tr:f.tr.slice(1)})))];
function aiCycle(p){if(lands(p)<3&&G.round<5)return false;for(const h of p.hand)for(const f of card(h).fx)if(f.tr[0]==='y'&&f.tr.length>1){const c=card(h);if(c.land?lands(p)<5:c.cmc<=lands(p)+1)continue;const [m,e]=f.tr.slice(1).split('|'),pl=planPay(p,parseCost(m));if(!pl||extras(e).sac)continue;doPay(p,pl);cyc(p,h,f);return true}return false}
function cyc(p,h,f){const c=card(h);move(h,'gy');log(p.i,`${p.ai?p.name+' nutzt':'Du nutzt'} ${f.op==='sus'?'Suspend':f.op==='U'?'Transmute':f.op==='D'||f.op==='R'?'Cycling':'die Fähigkeit aus der Hand'}: ${c.n}.`);queue(p,{...h},c.fx.filter(g=>g.tr===f.tr&&f.tr!=='y').map(g=>({...g,pay:null})),{x:h.cx});queue(p,{...h},c.fx.filter(g=>g.tr==='y'),{x:h.cx})}
function aiAct(p){
  if(smart(p))return kiAct(p);
  const M=G.opts.lvl;
  if(p.land<landMax(p)){const L=[...p.hand,...xpL(p),...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land);let l=bestLand(p,L),f=0;
    if(!l){l=p.hand.find(i=>card(i).back?.land);f=1}
    if(l){playLand(p,l,f);return true}}
  const av=avail(p),ctr=p.hand.filter(h=>K(card(h),'C','S').length||(card(h).inst&&K(card(h),'K','S').length)).map(h=>card(h).cmc).sort((a,b)=>a-b)[0];
  if(p.hold==null)p.hold=p.ctl>=5&&ctr&&G.round>2&&rnd()<[.4,.65,.8][M]?ctr:0;
  let b=null;
  const alts=h=>[null,...new Set(card(h).fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1)))];
  const sea=p.bf.some(i=>card(i).fx.some(f=>f.op==='E'&&f.tr==='N'));
  if(sea)for(const h of p.hand){const c=card(h);if(!c.cr||!costHit(c,SEA))continue;for(const v of p.bf.filter(i=>card(i).cr&&!i.cmd).sort((a,b)=>card(b).cmc-card(a).cmc).slice(0,3)){const pl=planPay(p,c.c,-card(v).cmc);if(!pl||pl.tap.includes(v.id)||val(v)>c.cmc*.8)continue;const s=spellScore(p,h)+3-val(v)*.6;if(!b||s>b.s)b={s,h,pay:{pl,x:0},sacs:[v.id],em:1}}}
  for(const h of[...p.hand,...p.cmd,...xpL(p).filter(h=>!p.gy.includes(h)),...p.gy.filter(h=>gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])])for(const alt of alts(h)){
    const c=card(h),ig=p.gy.includes(h);if(c.land||(ig&&alt))continue;
    const gk=ig&&gyInfo(p,h).k;if(ig&&!['Fl','Ha','Js','Es','gc','Di','Un','sp'].includes(gk))continue;
    const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay)continue;
    if(pay.pitch)continue;
    let s=alt?c.fx.filter(f=>f.tr==='o'+alt).reduce((a,f)=>a+fxScore(p,f,{}),0):spellScore(p,h,pay.x);if(pay.gk==='Un')s=c.cr?s*.6:c.fx.some(f=>f.tr==='e')?s*.45:-1;if(pay.ex?.disc)s-=pay.ex.disc*1.5;if(pay.ex?.sac)s-=aiSac(p,pay.ex.sac).reduce((a,i)=>a+val(i),0);
    const co=costOf(p,h,alt),tot=total(co);
    if(p.hold&&av-tot<p.hold&&s<9)continue;
    s+=rnd()*.8;if(s>0&&(!b||s>b.s))b={s,h,pay,alt};
  }
  for(const i of[...p.bf,...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))])for(const f of p.bf.includes(i)?abils(i):gyAb(i))if(f.op!=='M'&&f.op!=='cw'&&f.op!=='?'&&f.op!=='et'){
    const a=abil(p,i,f);if(!a)continue;
    if(f.op==='at'){if(i.used)continue;const L=p.bf.filter(x=>card(x).cr&&!x.sick&&x.id!==i.at&&(f.a[0]!=='leg'||card(x).leg)).sort((x,y)=>val(y)-val(x))[0],cur=i.at&&byId(i.at);if(!L||(cur&&val(cur)>=val(L)-1))continue;if(!b||2.4>b.s)b={s:2.4,i,f,a,h2:L.id};continue}
    if(f.op==='zg'){const L=p.gy.filter(x=>fit(x,f.a[0],p)),o=i.tap;i.tap=1;const best=Math.max(0,...L.map(x=>canCast(p,x)?spellScore(p,x):0));i.tap=o;if(best>1&&(!b||best>b.s))b={s:best+.5,i,f,a};continue}
    const S=a.S?aiSac(p,a.S,a.S.o?i.id:null):[],ctx=S.length?{...i,sac:info(S[0])}:i;
    let s=fxScore(p,f,ctx)*(a.loy!=null?1.6:1);if(a.sac)s-=val(i)*.7;if(f.op==='P')s=1.1;s-=S.reduce((x,y)=>x+val(y)*.95,0)+(a.D||0)*1.2+(a.life||0)*.25;for(const y of S)s+=deathBonus(p,y);if(S.length&&f.op==='P')s=S.length&&deathBonus(p,S[0])>1.5?deathBonus(p,S[0]):-1;
    if(a.loy>0)s+=1.5;if(s>1&&(!b||s>b.s))b={s,i,f,a};
  }
  if(!b)return aiCycle(p);
  if(b.h&&b.pay.gk==='Un')unearth(p,b.h,b.pay.pl);
  else if(b.h)cast(p,b.h,{pay:b.pay,x:b.pay.x,alt:b.alt,sacs:b.sacs,em:b.em});
  else if(b.h2){payAbil(p,b.i,b.a);const h=byId(b.h2);if(h&&byId(b.i.id))attach(b.i,h)}
  else{const src={...b.i},tr=b.f.tr,F=(p.gy.some(x=>x.id===b.i.id)?gyAb(b.i):abils(b.i)).filter(f=>f.tr===tr);log(p.i,`${p.name} aktiviert ${card(src).n}.`);const u=payAbil(p,b.i,b.a);const g=G.nid++;if(b.a.dc)((G.cx??={})[g]={dc:b.a.dc});queue(p,src,F,{sac:u,g,x:b.a.x})}
  return true;
}
const swampy=p=>p.bf.some(i=>card(i).t.includes('Swamp'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Swamp'&&f.a[1]==='A'));
const canAtk=i=>card(i).cr&&!i.tap&&(!i.sick||has(i,'H'))&&!has(i,'d')&&!locked(i,'a')&&!(!has(i,'F')&&!has(i,'w')&&all().some(s=>card(s).fx.some(f=>f.op==='St')));
const canBlock=(b,a)=>!(G.nob===G.turns)&&!(has(a,'q')&&isTok(b))&&!(has(a,'y')&&!card(b).t.includes('Spirit'))&&!(has(a,'x')&&tou(b)>=3)&&!(has(a,'g')&&G.mon===b.c)&&!(a.ring&&pow(b)>pow(a))&&!b.tap&&card(b).cr&&!(has(a,'w')&&(G.players[b.c].bf.some(i=>card(i).t.includes('Island'))||all().some(s=>card(s).fx.some(f=>f.tr==='N'&&f.op==='l'&&f.a[0]==='Island'&&f.a[1]==='A'))))&&!(has(a,'S')&&!costHit(card(b),SEA4))&&!protL(a).some(f=>costHit(card(b),f.a[0],null,b))&&!has(b,'j')&&!locked(b,'b')&&!has(a,'0')&&!(has(a,'s')&&swampy(G.players[b.c]))&&!(has(a,'i')&&!card(b).t.includes('Artifact')&&![...card(a).col].some(x=>card(b).col.includes(x)))&&!(has(a,'F')&&!has(b,'F')&&!has(b,'R'));
function kiCrew(p){for(const i of[...p.bf])for(const f of card(i).fx)if(f.op==='cw'&&!i.ac&&!i.tap&&!i.sick){const C=crew(p,i,+f.a[0]);if(C&&C.reduce((a,id)=>{const x=byId(id);return a+(x.sick?0:pow(x))},0)<numAI(card(i).p,p,i)){for(const id of C)byId(id).tap=1;i.cwl=C;apply(f,p,i,undefined,{})}}}
function aiAttack(p){
  if(smart(p))return kiAttack(p);kiCrew(p);const L=pure(()=>pickAtk(p));if(!L)return false;declare(p,L);return true}
function pickAtk(p){
  const A=p.bf.filter(i=>canAtk(i)&&pow(i)>0);
  if(!A.length)return false;
  let best=null;const avgL=foes(p).reduce((a,q)=>a+q.life,0)/foes(p).length;
  for(const d of foes(p)){
    const er=stat(d,'er').length,B=d.bf.filter(i=>card(i).cr&&!i.tap),set=[];let dmg=0;
    const tot=A.reduce((s,a)=>s+pow(a),0),thru=[...A].sort((x,y)=>pow(x)-pow(y)).slice(0,Math.max(0,A.length-B.length)).reduce((s,a)=>s+pow(a),0);
    const alpha=thru>=d.life||(A.length>B.length*2+2&&tot>d.life*.5);
    for(const a of A){if(er&&atts(a).some(s=>card(s).aura&&s.c===d.i))continue;
      const bl=B.filter(b=>canBlock(b,a)),kill=bl.filter(b=>pow(b)>=tou(a)||has(b,'D')),trade=kill.length&&kill.every(b=>(pow(a)>=tou(b)||has(a,'D'))&&val(b)>=val(a)*.8);
      const safe=!kill.length||has(a,'I')||(has(a,'M')&&B.length<2);
      if(locked(a,'g')){if(atts(a).some(s=>s.c===d.i&&card(s).fx.some(f=>(f.a[3]||'').includes('g')))&&foes(p).length>1)continue;set.push(a);dmg+=pow(a)*(bl.length?.3:1);continue}
      if(alpha||safe||(trade&&rnd()<.6)){set.push(a);if(!bl.length||(has(a,'M')&&B.length<2))dmg+=pow(a);else dmg+=has(a,'T')?pow(a)*.5:pow(a)*.15}
    }
    if(!set.length)continue;
    const s=dmg*1.2+(dmg>=d.life?100:0)+(isTop(d)?5:0)+(d.life-avgL)*.22+(d.ai?0:[-4,-1,3][G.opts.lvl])+rnd()*6;
    if(!best||s>best.s)best={s,d,set,alpha,dmg};
  }
  if(!best||best.dmg<1&&!best.alpha)return false;
  // Verteidiger zurückhalten
  const inc=Math.max(0,...foes(p).map(q=>q.bf.filter(i=>card(i).cr&&!i.tap).reduce((s,i)=>s+pow(i),0)));
  if(!best.alpha&&inc>=p.life*.6){const keep=best.set.filter(a=>!has(a,'V')).sort((a,b)=>tou(b)-tou(a)).slice(0,Math.ceil(best.set.length/2));best.set=best.set.filter(a=>!keep.includes(a))}
  if(!best.set.length)return false;
  return best.set.map(a=>({id:a.id,def:best.d.i}));
}
const darf=(i,d)=>!!i&&!(i.agz?.[0]===G.turns&&i.agz.includes('d'+d))&&!(G.mwc?.t===G.turns&&G.mwc.p===d);
function declare(p,atks){
  const N0=atks.length;atks=atks.filter(a=>darf(byId(a.id),a.def));if(N0>atks.length&&!p.ai)log(0,'Ein Angriff war nicht erlaubt und entfällt.','q');if(!atks.length)return;
  for(const a of atks){const i=byId(a.id);if(card(i).fx.some(f=>f.op==='noag')){if(i.agz?.[0]!==G.turns)i.agz=[G.turns];i.agz.push('d'+a.def)}const J=G.players[a.def];if(J.jc>=G.turns)i.mp=(i.mp||0)-1}
  G.cb={p:p.i,atks,bl:{},s:0};
  for(const a of atks){const i=byId(a.id);if(!has(i,'V')){i.tap=1;queue(p,i,fl(i,'bt'))}}
  const d=[...new Set(atks.map(a=>a.def))];
  log(p.i,`${p.ai?p.name+' greift':'Du greifst'} ${d.map(x=>G.players[x].ai?G.players[x].name:'dich').join(' und ')} an: ${group(atks.map(a=>card(byId(a.id)).n))}.`,d.includes(0)?'bad':'');
  for(const d of new Set(atks.map(a=>a.def)))for(const s of all())if(s.atp===d)queue(G.players[s.c],s,fl(s,'ka'),{xc:d});
  for(const a of[...atks]){const i=byId(a.id);if(!i)continue;i.atk=G.turns;const u=info(i);queue(p,i,trigs(i,'k').filter(f=>f.flt==null||fit(i,f.flt,p)),{def:a.def,subj:u});
    for(const s of[...p.bf])queue(p,s,fl(s,'k').length&&s.id===i.id?[]:card(s).fx.filter(f=>f.tr==='k'&&f.flt!=null&&fit(i,f.flt,p)),{subj:u,def:a.def});
    for(const s of atts(i))queue(G.players[s.c],s,fl(s,'xk'),{subj:u,xc:p.i,def:a.def});
    if(has(i,'&'))for(let my=card(i).fx.some(f=>f.op==='my2')?2:1;my-->0;)for(const q of foes(p))if(q.i!==a.def&&G.cb){const n={id:G.nid++,k:i.k,o:p.i,c:p.i,tk:1,tap:1,my:1};if(i.t!=null)n.t=i.t;p.bf.push(n);G.cb.atks.push({id:n.id,def:q.i})}}
  for(const i of[...p.bf])queue(p,i,trigs(i,'k2'),{def:atks[0].def});
  for(const q of alive())for(const s of[...q.bf])queue(q,s,fl(s,'kA'),{xc:p.i,def:atks[0].def,amt:atks.length});
  G.tasks.unshift({t:'atkwin'},{t:'block'},{t:'dmg'});
}
const group=L=>{const m={};for(const n of L)m[n]=(m[n]||0)+1;return Object.entries(m).map(([n,q])=>q>1?`${q}× ${n}`:n).join(', ')};
function aiBlock(d){if(smart(d))return kiBlock(d);return pure(()=>aiBlock0(d))}
function aiBlock0(d){
  const A=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean).sort((a,b)=>pow(b)-pow(a));
  let free=d.bf.filter(i=>card(i).cr&&!i.tap),inc=A.reduce((s,a)=>s+pow(a),0);
  const use=(a,b)=>{(G.cb.bl[a.id]??=[]).push(b.id);free=free.filter(x=>x!==b)};
  for(const a of A){
    const L=free.filter(b=>canBlock(b,a));if(!L.length)continue;if(has(a,'M')){if(L.length>1&&inc>=d.life){use(a,L[0]);use(a,L[1]);inc-=pow(a)}continue}
    const kl=b=>(pow(b)>=tou(a)-(a.dmg||0)||has(b,'D'))&&!has(a,'I'),sv=b=>has(b,'I')||(pow(a)<tou(b)&&!has(a,'D'));
    let b=L.filter(b=>kl(b)&&sv(b)).sort((x,y)=>val(x)-val(y))[0]||L.filter(sv).sort((x,y)=>val(x)-val(y))[0]||L.filter(b=>kl(b)&&val(b)<=val(a)*1.1).sort((x,y)=>val(x)-val(y))[0];
    if(!b&&inc>=d.life-(d.life>15?0:4))b=L.sort((x,y)=>val(x)-val(y))[0];
    if(b){use(a,b);inc-=pow(a)}
  }
}
const main2=p=>{if(!p||p.dead||G.m2===G.turns)return;G.m2=G.turns;evp('M',p)}; // zweite Hauptphase
function blocked(){ // Auslöser beim Blocken
  const cb=G.cb,p=G.players[cb.p];for(const k in cb.bl){const a=byId(+k),B=cb.bl[k].map(byId).filter(Boolean);if(!a||!B.length)continue;const d=cb.atks.find(x=>x.id===a.id)?.def,it={subj:info(a),def:d,xc:p.i};
    queue(p,a,fl(a,'bl').filter(f=>f.flt==null),it);for(const s of[...p.bf])queue(p,s,fl(s,'bl').filter(f=>f.flt!=null&&fit(a,f.flt,p)),it);
    for(const b of B)for(const s of atts(b))queue(G.players[s.c],s,fl(s,'xb'),{subj:info(b),xc:b.c})}}
// Kampfzeilen: je Angreifer, was an Blocker geht (b.z), was er einsteckt (x), was beim Spieler ankommt (p) und wie viel davon trampelt (t)
const kRows=cb=>cb.atks.map(a=>{const i=byId(a.id),L=cb.bl[a.id]||[];return i&&{id:a.id,n:card(i).n,k:pow(i)+'/'+tou(i),d:a.def,p:0,t:0,x:0,g:L.length?1:0,b:L.map(byId).filter(Boolean).map(b=>({id:b.id,n:card(b).n,z:0}))}}).filter(Boolean);
// Vorschau: rechnet den Kampfschaden mit den bisherigen Blocks durch, ohne etwas zu verändern
function kampfV(){const cb=G.cb;if(!cb)return[];return pure(()=>{
  const bl={};for(const k in cb.bl){const i=byId(+k),L=cb.bl[k];bl[k]=i&&L.length===1&&has(i,'M')?[]:L}
  const R=kRows({atks:cb.atks,bl}),dm={},tot=new Set(),weh=(s,t,n)=>{dm[t.id]=(dm[t.id]||0)+n;if((dm[t.id]+(t.dmg||0)>=tou(t)||has(s,'D'))&&!has(t,'I'))tot.add(t.id)};if(G.fog)return R;
  for(const pass of[1,2]){const act=i=>pass===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2'),H=[];
    for(const r of R){if(tot.has(r.id))continue;const i=byId(r.id),q=G.players[r.d],P=G.players[i.c],B=r.b.filter(b=>!tot.has(b.id));
      if(act(i)){let n=pow(i);if(!r.g)r.p+=schad(P,i,q,null,n,1);else{for(const b of B){const c=byId(b.id),need=has(i,'D')?1:Math.max(0,tou(c)-(c.dmg||0)-(dm[c.id]||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need),z=schad(P,i,G.players[c.c],c,k,1);b.z+=z;if(z>0)H.push([i,c,z]);n-=k}
        if(has(i,'T')&&n>0){const z=schad(P,i,q,null,n,1);r.p+=z;r.t+=z}}}
      for(const b of B){const c=byId(b.id);if(act(c)){const z=schad(G.players[c.c],c,P,i,pow(c),1);r.x+=z;if(z>0)H.push([c,i,z])}}}
    for(const x of H)weh(...x)}
  for(const r of R){if(tot.has(r.id))r.tot=1;for(const b of r.b)if(tot.has(b.id))b.tot=1}return R})}
const kSum=(L,f)=>{const m=new Map();for(const b of L)m.set(b.n,(m.get(b.n)||0)+b[f]);return[...m].filter(x=>x[1])};
function combatDmg(){
  const cb=G.cb;if(!cb)return;
  if(G.fog){G.fog=0;log(cb.p,'Der Kampfschaden wird verhindert.')}
  else{
  for(const d of new Set(cb.atks.map(a=>a.def)))if(d!==cb.p&&cb.atks.some(a=>a.def===d&&byId(a.id)&&!(cb.bl[a.id]||[]).length))for(const s of[...G.players[d].bf])if(card(s).fx.some(f=>f.op==='jwl')){const q=G.players[cb.p];G.players[d].bf.splice(G.players[d].bf.indexOf(s),1);s.c=q.i;s.tap=0;q.bf.push(s);log(q.i,`${nm(q)==='dich'?'Du übernimmst':q.name+' übernimmt'} ${card(s).n} und zieht drei Karten.`.replace('übernimmst Coveted Jewel und zieht','übernimmst Coveted Jewel und ziehst'),d?'':'bad');draw(q,3)}
  const p=G.players[cb.p],blocked=new Set(Object.keys(cb.bl).filter(k=>cb.bl[k].length).map(Number));
  const sum={},KS=G.sim?null:kRows(cb),trp={};let dop=0;
  const rec=(s,t,n,iP,tr)=>{if(!KS)return;const r=KS.find(r=>r.id===s.id);if(r){if(iP){r.p+=n;if(tr){r.t+=n;r.t1=(r.t1||0)+n;trp[t.i]=(trp[t.i]||0)+n}}else{const b=r.b.find(b=>b.id===t.id);if(b){b.z+=n;b.z1=(b.z1||0)+n}}r.j=1}else{const q=!iP&&KS.find(r=>r.id===t.id);if(q){q.x+=n;q.x1=(q.x1||0)+n;q.j=1}}};
  const zeile=pass=>{if(!KS)return;const Z={};for(const r of KS){if(r.g&&(r.j||pass===2&&!r.gz)){r.gz=1;const t=kSum(r.b,'z1').map(([n,z],k)=>`${z}${k?'':' Schaden'} an ${n}`);if(r.t1)t.push(`${r.t1} trampel${r.t1===1?'t':'n'} durch an ${nm(G.players[r.d])}`);const s=`${r.n} geblockt${r.b.length?' von '+group(r.b.map(b=>b.n)):''}: ${[...t,...(r.x1?[`bekommt ${r.x1}${t.length?'':' Schaden'}`]:[])].join(', ')||'kein Schaden'}.`;Z[s]=(Z[s]||0)+1}r.j=r.t1=r.x1=0;for(const b of r.b)b.z1=0}
    for(const s in Z){log(cb.p,(dop||pass===1?(pass===1?'Erstschlag: ':'Danach: '):'')+(Z[s]>1?Z[s]+'× ':'')+s,'');G.log.at(-1).ks=1}if(pass===1)dop=1};
  for(const pass of[1,2]){
    const act=i=>pass===1?has(i,'1')||has(i,'2'):!has(i,'1')||has(i,'2');
    if(pass===1&&![...cb.atks.map(a=>a.id),...Object.values(cb.bl).flat()].some(id=>{const i=byId(id);return i&&act(i)}))continue;
    const hit=[];
    for(const a of cb.atks){const i=byId(a.id);if(!i)continue;const d=G.players[a.def];
      const B=(cb.bl[a.id]||[]).map(byId).filter(Boolean);
      if(act(i)){let n=pow(i);
        if(!blocked.has(a.id)){hit.push([i,d,n])}
        else{for(const b of B){const need=has(i,'D')?1:Math.max(0,tou(b)-(b.dmg||0)),k=b===B.at(-1)&&!has(i,'T')?n:Math.min(n,need);hit.push([i,b,k]);n-=k}if(has(i,'T')&&n>0)hit.push([i,d,n,1])}}
      for(const b of B)if(act(b))hit.push([b,i,pow(b)]);
    }
    const late=[];for(const [s,t,n0,tr] of hit){const iP=t.life!==undefined&&!!t.lib,n=schad(G.players[s.c],s,iP?t:G.players[t.c],iP?null:t,n0,1);if(n<=0)continue;if(iP&&t.palm){t.palm=0;log(t.i,`Deflecting Palm verhindert ${n} Schaden von ${card(s).n}.`,'good');dmgP(G.players[s.c],n,t,{k:'Deflecting Palm',id:-1,c:t.i,o:t.i},'Deflecting Palm');continue}
      rec(s,t,n,iP,tr);
      if(has(s,'L'))gain(G.players[s.c],n);
      if(t.life!==undefined&&t.lib){sum[t.i]=(sum[t.i]||0)+n;if(s.cmd){t.cd[s.id]=(t.cd[s.id]||0)+n}
        {const tx=card(s).fx.filter(f=>f.op==='tox').reduce((a,f)=>a+ +f.a[0],0);if(has(s,'n'))putP(t,'poison',n+tx);else{hurt(t,n,'Kampfschaden',1);if(tx&&!t.dead)putP(t,'poison',tx)}}const P=G.players[s.c];if(card(s).t.includes('Pirate')){if(t.pdn?.t!==G.turns)t.pdn={t:G.turns,L:[]};if(!t.pdn.L.includes(s.id))t.pdn.L.push(s.id)}if(!G.sim){const k=t.i+'-'+P.i;(G.grud??={})[k]=Math.min(6,(G.grud[k]||0)+n*.15)}if(n>=5)evp('d5',P);if(card(s).t.includes('Human')&&stat(t,'mik').length&&byId(s.id))strike(s,'d',t,s,'Mikaeus, the Unhallowed');if(G.mon===t.i){G.mon=P.i;log(P.i,P.ai?`${P.name} wird Monarch.`:'Du wirst Monarch.')}if(card(s).t.includes('Zombie'))P.zh=1;if(s.cmd&&t.cd[s.id]>=21)lose(t,'21 Kommandeursschaden');
        if(G.over)break;const X={subj:info(s),xc:t.i,def:t.i,amt:n};queue(P,s,trigs(s,'h'),X);for(const z of atts(s))queue(G.players[z.c],z,fl(z,'xh'),X);dmgEv(P,s,t,n,pass);const HB=P.bf.filter(z=>z.gx||z.ring||card(z).aH);for(const z of HB)queue(P,z,fl(z,'Hc').filter(f=>fit(s,f.flt,P)),X);for(const z of HB)for(const f of fl(z,'H')){const key=z.id+':'+t.i;if((G.once??={})[key])continue;if(fit(s,f.flt,P)){G.once[key]=1;queue(P,z,fl(z,'H').filter(g=>fit(s,g.flt,P)),X)}}}
      else if(has(s,'n')||has(s,'o')){put(t,'m1',n);late.push([t,n])}else{hurtCr(t,n,late);if(has(s,'D')&&!has(t,'I'))t.dmg=999}}
    if(G.over)break;for(const t of new Set(late.map(x=>x[0])))enrage(t,late.filter(x=>x[0]===t).reduce((a,x)=>a+x[1],0));zeile(pass);if(G.over)break;sba();
  }
  for(const k in sum){log(cb.p,`${sum[k]} Kampfschaden an ${nm(G.players[k])}${trp[k]?sum[k]===trp[k]?', alles durch Trampeln':`, davon ${trp[k]} durch Trampeln`:''}.`,k==='0'?'bad':'');if(KS)G.log.at(-1).ks=1}
  if(KS?.length){const w=id=>where(id)?.z!=='bf';for(const r of KS){if(w(r.id))r.tot=1;for(const b of r.b)if(w(b.id))b.tot=1;delete r.j;delete r.gz}G.ks={t:G.turns,n:G.lc,c:cb.p,R:KS}}
  }
  G.once={};for(const i of all())if(i.my)move(i,'ex');G.cb=null;sba();if(!G.xc)main2(G.players[G.active]);
}
/*KI-ANFANG*/
// ---------- Kluge Gegner ----------
// Die KI spielt ihre Möglichkeiten auf einer Kopie des Spiels durch und nimmt die beste. Verdeckte Karten anderer und die Reihenfolge der Bibliotheken nutzt sie nicht.
// Bei riesigen Feldern rechnet die KI nicht mehr alles durch, sondern spielt nach einfachen Regeln
const smart=p=>!G.sim&&p.ai&&(p.sm??G.opts.lvl>0)&&G.players.reduce((a,q)=>a+q.bf.length,0)<260;
const cl=x=>{if(x===null||typeof x!=='object')return x;if(Array.isArray(x)){const r=new Array(x.length);for(let i=0;i<x.length;i++)r[i]=cl(x[i]);return r}const r={};for(const k in x)r[k]=cl(x[k]);return r};
let NS=0,DL=0;const uhr=()=>performance.now(),frist=ms=>{DL=uhr()+ms},spaet=()=>uhr()>DL; // höchstens so lange nachdenken
// Gewichte der Bewertung, in Vergleichspartien eingestellt
let KP={wA:.2,wB:.5,hand:1.6,mana:.1,life:4.5,risk:26,tempo:.45,thr:.12,land:7,rsv:1.5,big:.75};const KV={};const KQ=()=>KV[G.sm]||KP;
// f auf einer Kopie ausführen; p ist der Spieler, aus dessen Sicht gedacht wird
function sim(p,f,base){
  const g=G,ad=AD;NS++;AC=ATC=ANC=null;const L=g.log;g.log=[];G=cl(base||g);g.log=L;
  if(!G.sim){G.sim=1;G.mi=0;G.me=p.i;G.sm=p.sm;G.prompts=[];G.kn=null;for(const q of G.players){q.ai=true;q.tr=[];shuffle(q.lib)}for(const it of G.stack)if(!it.fx){const c=card(it.c);it.fx=c.perm?[]:aim(G.players[it.p],c.fx.filter(f=>(it.alt?f.tr==='o'+it.alt:f.tr==='S')&&f.op!=='C'),it)}for(const h of G.players[p.i].hand)h.kn=1}
  try{return f(G.players[p.i])}catch(e){if(globalThis.KIERR)throw e;return null}finally{G=g;AD=ad;AC=ATC=ANC=null}}
const flush=()=>{for(let n=0;n<40&&G.stack.length&&!G.over;n++)resolve();G.prompts=[]};
// ---- Stellungswert
const lifeV=l=>l<=0?0:KQ().life*Math.sqrt(l);
function sval(i){const c=card(i);let v;
  if(c.aura)return i.at!=null||i.atp!=null?c.cmc*.35:0;
  v=val(i);if(c.land)return c.fx.length*.15;if(c.mana&&!c.cr)return .4+c.fx.length*.2;
  if(c.cr){const w=pow(i);if(has(i,'F')||has(i,'0')||has(i,'w')||has(i,'s'))v+=w*.16;if(has(i,'T'))v+=w*.06;if(has(i,'D'))v+=.6;if(has(i,'I'))v+=1;if(has(i,'X'))v+=.6;if(has(i,'L'))v+=w*.12;if(has(i,'2'))v+=w*.35;if(i.frz)v*=.8;
    if(G.at){const a=locked(i,'a'),b=locked(i,'b');if(a&&b)v*=locked(i,'x')?.15:.35;else if(a||b)v*=.65}}
  if(i.eot)v*=i.eot==='h'?.5:.12;return v}
const manaCap=q=>{let m=0;for(const i of q.bf){const c=card(i);if(c.land)m+=/^\d+$/.test(c.mana?.n||'')?+c.mana.n:1;else if(c.mana&&!/token/i.test(c.t))m+=parseInt(c.mana.n)||1;else if(c.mana)m+=.35}return m};
function strength(q,me){
  if(q.dead)return 0;let b=0;for(const i of q.bf)b+=sval(i);if(b>26)b=26+(b-26)*KQ().big;let s=b+lifeV(q.life)+KQ().land*Math.log(1+manaCap(q));
  if(me){let h=0,n=0;const l=lands(q);for(const i of q.hand){n++;const c=card(i);h+=(i.tu?3.4:!i.kn?2:c.land?(l<6?1.7:.6):c.cmc>l+4?KQ().hand*.7:KQ().hand)*(n>6?.45:1)}s+=h}else s+=2*Math.min(q.hand.length,7);
  if(G.mon===q.i)s+=3;if(q.rea&&q.gy.length){let a=0,c=0;for(const i of q.gy)if(card(i).cr){const v=card(i).cmc;if(v>a){c=a;a=v}else if(v>c)c=v}s+=(a+c*.5)*q.rea}
  for(const k in q.cd){const d=q.cd[k];s-=10*(d/21)**2}return s}
const evas=(i,d)=>{const B=d.bf;for(const b of B)if(card(b).cr&&!b.tap&&canBlock(b,i))return false;return true};
// Was könnte q nächste Runde durchbringen?
function threatOf(q,p){let un=0;const R=[];for(const i of q.bf){if(!card(i).cr||has(i,'d')||locked(i,'a'))continue;const w=pow(i)*(has(i,'2')?2:1);if(w<=0)continue;if(evas(i,p))un+=w;else R.push(w)}
  let b=0;for(const i of p.bf)if(card(i).cr&&!i.tap&&!has(i,'j')&&!locked(i,'b'))b++;R.sort((x,y)=>y-x);return un+R.slice(b).reduce((a,x)=>a+x,0)}
const evalS=p=>{AC=ATC=ANC=null;return pure(()=>evalS0(p))};
function evalS0(p){
  if(p.dead)return-400;const F=G.players.filter(q=>q!==p&&!q.dead);if(!F.length)return 400;
  const S=F.map(q=>strength(q)+(G.grud?.[p.i+'-'+q.i]||0)),T=S.reduce((a,x)=>a+x*x,0)||1;let v=strength(p,1)+(G.mi||0);
  const mx=Math.max(...S),lead=v>=mx;F.forEach((q,k)=>{v-=S[k]*(KQ().wA+KQ().wB*S[k]*S[k]/T);});v-=F.length*7;
  let worst=0;for(const q of F){const d=threatOf(q,p),pr=lead?.6:.42;if(d>=p.life)worst=Math.max(worst,KQ().risk*pr);else v-=pr*KQ().tempo*(lifeV(p.life)-lifeV(p.life-d))}v-=worst;
  if(G.active===p.i||G.rsv)for(const h of p.hand){const c=card(h);if(c.inst&&!c.kw.includes('Z')&&(K(c,'C','S').length||K(c,'K','S').length)&&canCast(p,h)){v+=KQ().rsv;break}}
  return v}
// Stellung nach einem vernünftigen Angriff bewerten (zählt Eile, Verstärkung, weggeräumte Blocker mit)
function fight(p){if(G.active!==p.i||G.m2===G.turns||G.atkd2===G.turns)return;aiAttack(p);if(!G.cb)return;runCb()}
function runCb(skip){flush();if(!G.cb)return;for(const d of new Set(G.cb.atks.map(a=>a.def)))if(d!==skip&&!G.players[d].dead)aiBlock(G.players[d]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush()}
// ---- Züge aufzählen und ausführen
const isM=f=>f.op==='M';
function targetsFor(p,f,it,n){const L=[];if(!'KS'.includes(f.op)||f.a[5]==='Y')return L;const no=[];for(let k=0;k<n;k++){const t=bestTarget(p,f.op==='S'?{a:[f.a[0],'x'],no}:{...f,no},it);if(!t)break;L.push({tg:t.i.id});no.push(t.i.id)}
  if(f.a[0].includes('f')&&f.a[1]?.[0]==='#')for(const q of foes(p))L.push({tf:q.i});return L}
const moves=(p,inst)=>pure(()=>moves0(p,inst));
function moves0(p,inst){
  const R=[],own=G.active===p.i&&!inst;
  for(const h of[...p.hand,...p.cmd,...p.gy.filter(h=>gyInfo(p,h)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])]){
    const c=card(h),ig=p.gy.includes(h);if(c.land||K(c,'C','S').length||c.fx.some(f=>f.op==='V'))continue;if(!own&&!c.inst&&!c.kw.includes('f')&&!stat(p,'fls').some(({f})=>fit(h,f.a[0],p)))continue;if(c.leg&&c.perm&&p.bf.some(b=>b.k===h.k))continue;
    const gk=ig&&gyInfo(p,h).k;if(ig&&!['Fl','Ha','gc','Di','Un','sp'].includes(gk))continue;if(gk==='Un'&&!own)continue;
    for(const alt of[null,...(ig?[]:new Set(c.fx.filter(f=>f.tr[0]==='o').map(f=>f.tr.slice(1))))]){
      const pay=ig?gyCast(p,h):canCast(p,h,alt);if(!pay||pay.pitch)continue;const f=alt||c.perm?null:c.fx.find(f=>f.tr==='S'&&'KS'.includes(f.op)&&!f.m&&!f.pay);
      const T=f?targetsFor(p,f,{x:pay.x,self:h},inst?3:4):[];if(T.length)for(const t of T)R.push({k:'c',id:h.id,alt,t});else R.push({k:'c',id:h.id,alt})}}
  for(const i of[...p.bf,...p.gy.filter(i=>card(i).fx.some(f=>f.tr[0]==='g'&&f.tr!=='gl'))]){const on=p.bf.includes(i),seen=new Set();for(const f of on?abils(i):gyAb(i)){if(seen.has(f.tr)||['cw','?','et','sr','cs'].includes(f.op))continue;seen.add(f.tr);
    if(!own&&(f.tr[0]!=='a'||card(i).fx.some(f=>f.op==='sor')))continue;if(!abil(p,i,f))continue;
    if(f.op==='at'){if(i.used)continue;for(const x of p.bf.filter(x=>card(x).cr&&x.id!==i.at&&x.id!==i.id&&(f.a[0]!=='leg'||card(x).leg)).sort((x,y)=>val(y)-val(x)).slice(0,3))R.push({k:'a',id:i.id,tr:f.tr,h:x.id});continue}
    const T=!f.m&&'KS'.includes(f.op)?targetsFor(p,f,{...i},3):[];if(T.length)for(const t of T)R.push({k:'a',id:i.id,tr:f.tr,t});else R.push({k:'a',id:i.id,tr:f.tr})}}
  return R}
function doMove(p,m,o={}){
  const w=where(m.id);if(!w)return false;const i=w.c;
  if(m.k==='c'){const ig=w.z==='gy',pay=ig?gyCast(p,i):canCast(p,i,m.alt);if(!pay)return false;if(pay.gk==='Un'){unearth(p,i,pay.pl);return true}
    let fx;if(m.t||o.ctr!=null){const c=card(i),it={x:pay.x,self:i,kick:pay.kick};fx=aim(p,c.fx.filter(f=>f.tr==='S'&&f.op!=='C'&&!(o.ctr!=null&&f.m)),it);if(m.t){const f=fx.find(f=>'KS'.includes(f.op));if(f){f.tg=m.t.tg;f.tf=m.t.tf;if(f.tgs)f.tgs=[m.t.tg,...f.tgs.filter(x=>x!==m.t.tg)].slice(0,f.tgs.length)}}}
    cast(p,i,{pay,x:pay.x,alt:m.alt,fx,ctr:o.ctr});if(o.ctr!=null){const u=card(i).fx.find(f=>f.op==='C')?.a[1];if(u)G.stack.at(-1).un=numAI(u,p)}return true}
  const F=(w.z==='gy'?gyAb(i):abils(i)).filter(f=>f.tr===m.tr),a=F.length&&abil(p,i,F[0]);if(!a)return false;
  if(m.h!=null){payAbil(p,i,a);const h=byId(m.h);if(h&&byId(i.id))attach(i,h);return true}
  const src={...i};log(p.i,`${p.name} aktiviert ${card(src).n}.`);const u=payAbil(p,i,a),g=G.nid++;if(a.dc)((G.cx??={})[g]={dc:a.dc});
  if(F.every(isM)){for(const f of F)apply(f,p,src,undefined,{sac:u});return true}
  if(m.t)G.fix={id:src.id,...m.t};queue(p,src,F,{sac:u,g,x:a.x});G.fix=null;return true}
const jit=()=>G.opts.lvl>1?0:rnd()*1.1-.3;
function kiAct(p){
  if(p.land<landMax(p)){const L=[...p.hand,...p.gy.filter(i=>gyLand(p,i)),...(p.lib[0]&&topOk(p,p.lib[0])?[p.lib[0]]:[])].filter(i=>card(i).land);let l=bestLand(p,L),f=0;
    if(!l&&(lands(p)<7)){l=p.hand.find(i=>card(i).back?.land);f=1}if(l){playLand(p,l,f);return true}}
  const M=moves(p);if(!M.length)return aiCycle(p);frist(450);
  const pre=G.m2!==G.turns,v0=sim(p,q=>{const a=evalS(q);if(pre){fight(q);return Math.max(a,evalS(q))}return a});
  // Stufe 1: jeder Zug einzeln, Stufe 2: die besten mit einem Folgezug
  const run=(m,b,full)=>sim(p,q=>{const a=avail(q);if(!doMove(q,m))return null;flush();if(q.dead)return-400;const sp=Math.max(0,a-avail(q))*KQ().mana;G.mi+=sp;let v=evalS(q);const st=G;if(full===1&&pre){fight(q);v=Math.max(v,evalS(q))}return full===2?{v,g:st}:v},b);
  let R=M.slice(0,40).map(m=>({m,v:run(m,null,0)})).filter(x=>x.v!=null);if(!R.length)return aiCycle(p);
  R.sort((a,b)=>b.v-a.v);
  for(const x of R.slice(0,6))if(pre)x.v=run(x.m,null,1)??x.v;
  const ri=R.filter(x=>x.m.k==='a'?card(where(x.m.id).c).fx.some(f=>f.tr===x.m.tr&&isM(f)):card(where(x.m.id).c).fx.some(f=>f.tr==='S'&&isM(f))).slice(0,2);
  for(const x of[...new Set([...R.slice(0,3),...ri])]){if(spaet())break;const s=run(x.m,null,2);if(!s)continue;let b=x.v,bm=null;
    const Q=sim(p,q=>moves(q).filter(y=>!(y.id===x.m.id&&y.k===x.m.k)).slice(0,ri.includes(x)?14:8),s.g)||[];for(const y of Q){if(spaet())break;const v=run(y,s.g,0);if(v!=null&&v>b){b=v;bm=y}}if(bm&&pre)b=Math.max(b,run(bm,s.g,1)??-999);x.v2=b}
  for(const x of R)x.s=Math.max(x.v,(x.v2??-999)-.15)+jit();R.sort((a,b)=>b.s-a.s);
  if(R[0].s<=v0+KP.thr)return aiCycle(p);
  return doMove(p,R[0].m)||aiCycle(p)}
// ---- Angriff
function kiAttack(p){
  kiCrew(p);frist(500);const A=p.bf.filter(i=>canAtk(i)&&(pow(i)>0||card(i).fx.some(f=>f.tr==='k'))).sort((a,b)=>pow(b)-pow(a));if(!A.length)return false;const F=foes(p);
  const key=s=>A.map(a=>s[a.id]??'-').join(),seen=new Map();let n=0;
  const er=d=>stat(G.players[d],'er').length,legal=(a,d)=>!(er(d)&&atts(a).some(s=>card(s).aura&&s.c===d));
  const ev=s=>{const k=key(s);if(seen.has(k))return seen.get(k);n++;const L=Object.entries(s).map(([id,d])=>({id:+id,def:d}));const v=sim(p,q=>{if(L.length){declare(q,L);runCb()}return evalS(q)})??-999;seen.set(k,v);return v};
  const v0=ev({});let C=[{}];const h=sim(p,q=>{aiAttack(q);return G.cb?G.cb.atks.filter(a=>A.some(x=>x.id===a.id)).map(a=>[a.id,a.def]):null});if(h)C.push(Object.fromEntries(h));
  for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)).map(a=>[a.id,d.i])));for(const d of F)C.push(Object.fromEntries(A.filter(a=>legal(a,d.i)&&evas(a,d)).map(a=>[a.id,d.i])));
  C=C.map(s=>[ev(s),s]).sort((a,b)=>b[0]-a[0]);let[v,s]=C[0];const X=A.slice(0,9),cap=G.opts.lvl>1?90:55;
  for(let r=0;r<2;r++){let ch=false;for(const a of X){for(const d of[null,...F.map(q=>q.i)]){if(n>cap||spaet())break;if((s[a.id]??null)===d||d!=null&&!legal(a,d))continue;const t={...s};if(d==null)delete t[a.id];else t[a.id]=d;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}if(!ch)break}
  // gezwungene Angreifer
  for(const a of A)if((locked(a,'g')||G.frc===G.turns)&&s[a.id]==null){const d=F.find(q=>!atts(a).some(x=>x.c===q.i))||F[0];if(d)s[a.id]=d.i}
  const L=Object.entries(s).map(([id,def])=>({id:+id,def}));if(!L.length||v<=v0+.05&&G.frc!==G.turns&&!A.some(a=>locked(a,'g')))return false;declare(p,L);return true}
// ---- Blocken, auch zu mehreren
function kiBlock(d){
  const at=G.cb.atks.filter(a=>a.def===d.i).map(a=>byId(a.id)).filter(Boolean),B=d.bf.filter(i=>card(i).cr&&!i.tap).sort((a,b)=>pow(b)-pow(a)).slice(0,9);if(!at.length||!B.length)return;frist(450);
  const can={};for(const b of B)can[b.id]=at.filter(a=>canBlock(b,a)).map(a=>a.id);const seen=new Map();let n=0;
  const ev=s=>{const bl={};for(const b in s)(bl[s[b]]??=[]).push(+b);for(const a of at)if(bl[a.id]?.length===1&&has(a,'M'))return-999;const k=B.map(b=>s[b.id]??'-').join();if(seen.has(k))return seen.get(k);n++;
    const v=sim(d,q=>{for(const a of at)delete G.cb.bl[a.id];for(const a in bl)G.cb.bl[a]=bl[a];for(const e of new Set(G.cb.atks.map(a=>a.def)))if(e!==d.i&&!G.players[e].dead&&!G.cb.atks.some(a=>a.def===e&&G.cb.bl[a.id]?.length))aiBlock(G.players[e]);if(Object.values(G.cb.bl).some(b=>b.length)){blocked();flush()}if(G.cb)combatDmg();flush();return evalS(q)})??-999;seen.set(k,v);return v};
  const h=sim(d,q=>{aiBlock(q);const r={};for(const a in G.cb.bl)for(const b of G.cb.bl[a])if(B.some(x=>x.id===b))r[b]=+a;return r})||{};let s={},v=ev(s);const vh=ev(h);if(vh>v){v=vh;s=h}
  for(let r=0;r<2;r++){let ch=false;for(const b of B)for(const a of[null,...can[b.id]]){if(n>70||spaet())break;if((s[b.id]??null)===a)continue;const t={...s};if(a==null)delete t[b.id];else t[b.id]=a;const w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}
    // zwei Blocker zusammen
    if(!r)for(const a of at.slice(0,3)){const fr=B.filter(b=>s[b.id]==null&&can[b.id].includes(a.id)).slice(0,4);for(let x=0;x<fr.length;x++)for(let y=x+1;y<fr.length;y++){if(n>70||spaet())break;const t={...s,[fr[x].id]:a.id,[fr[y].id]:a.id},w=ev(t);if(w>v+.02){v=w;s=t;ch=true}}}
    if(!ch)break}
  for(const b in s)(G.cb.bl[s[b]]??=[]).push(+b)}
// ---- Antworten auf den Stapel
function kiCounter(it,q){
  const me=it.p===q.i;if(me)return false;const aimed=(it.fx||[]).some(f=>f.tg!=null&&byId(f.tg)?.c===q.i)||it.ctr!=null&&G.stack.find(s=>s.id===it.ctr)?.p===q.i,w=imp(it);if(!aimed&&w<(it.trig?99:2.4))return false;
  const M=[];const ct=canCounter(q,it);if(ct)M.push({k:'c',id:ct.h.id,ctr:it.id});
  if(aimed||card(it.c).fx.some(f=>'WXE'.includes(f.op)))M.push(...moves(q,1).slice(0,10));if(!M.length)return false;
  const v0=sim(q,p=>{flush();return evalS(p)});if(v0==null)return false;let b=null,thr=G.opts.lvl>1?.5:1.2;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m,{ctr:m.ctr}))return null;flush();return evalS(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&rnd()<.12)return false;return doMove(q,b.m,{ctr:b.m.ctr})}
// ---- Spontanzauber und Fähigkeiten in fremden Zügen
function kiInstants(ev,i,q){
  const nx=ev==='end'&&nextP(G.active)===q.i,M=moves(q,1).slice(0,14);if(!M.length)return false;const thr=nx?.1:ev==='end'?2.2:ev==='perm'?2.4:.9;
  const fin=p=>{if(ev==='atk')runCb();else flush();return evalS(p)},v0=sim(q,fin);if(v0==null)return false;let b=null;
  for(const m of M){const v=sim(q,p=>{if(!doMove(p,m))return null;flush();return fin(p)});if(v!=null&&v>(b?.v??v0+thr))b={v,m}}
  if(!b||G.opts.lvl<2&&!nx&&rnd()<.15)return false;return doMove(q,b.m)}
// ---- Suchen: Karte, die jetzt am meisten bringt
function kiTutor(p,C,z){
  const l=lands(p);if((z==='hand'||z==='t')&&l<4&&!p.hand.some(h=>card(h).land)){const L=C.filter(i=>card(i).land);if(L.length)return bestLand(p,L)}
  const seen=new Set(),U=C.filter(i=>!card(i).land&&!seen.has(i.k)&&seen.add(i.k));if(!U.length)return C[0];const h=i=>{const c=card(i);return spellScore(p,i)-(Math.max(0,c.cmc-l-2))*1.5};U.sort((a,b)=>h(b)-h(a));if(G.sim||z!=='hand'&&z!=='t')return U[0];
  let b=U[0],bv=-999;for(const i of U.slice(0,10)){const v=sim(p,q=>{const w=where(i.id);if(!w)return null;if(card(w.c).cmc>l+3)return-500+card(w.c).cmc*.1;q.pool={WUBRG:card(w.c).cmc+1};cast(q,w.c,{pay:{},x:0});flush();return evalS(q)-card(i).cmc*.35});if(v!=null&&v>bv){bv=v;b=i}}return b}
const kiMull=h=>{const l=h.filter(c=>card(c).land).length,r=h.filter(c=>card(c).mana&&!card(c).land&&card(c).cmc<3).length,s=h.filter(c=>!card(c).land&&card(c).cmc<=4).length;return l>=2&&l<=5&&l+r>=3&&s>=1||l===2&&r>=1};
/*KI-ENDE*/
// ---------- Ablauf ----------
function startTurn(p,x){
  if(!x){G.turns=(G.turns||0)+1}if(G.grud)for(const k in G.grud)G.grud[k]*=.9;
  if(!x){const o=(p.i-G.start+G.players.length)%G.players.length;if(G.lo==null||o<=G.lo)G.round++;G.lo=o}
  G.active=p.i;p.land=0;p.pool=stat(p,'krm').length?{R:p.pool.R||0}:{};p.hold=null;
  for(const q of G.players)if(q!==p)q.pool={};
  let un=0;const orb=all().some(s=>card(s).fx.some(f=>f.op==='o'&&f.tr==='N'));
  G.xc=0;G.nohx=null;G.exd=[];if(!G.stack.length&&!G.players.some(q=>q.tr.length))G.cx={};for(const i of p.bf){if(i.frz||i.fzb&&byId(i.fzb)){i.frz=0}else if(i.tap){unt(i);if(!i.tap)un++}i.sick=0;i.used=0;i.pm=null}
  for(const q of G.players){q.ns=0;q.isc=0;q.le=0;q.ht=0;q.vz=0;q.nx=0;q.dw=0;q.lost=0;q.gained=0;q.sp=0;q.zh=0}G.died=0;G.dt=[];G.once={};for(const i of G.players.flatMap(q=>q.gy))if(i.gc)i.gc=0;
  log(p.i,`Runde ${G.round}: ${p.ai?p.name:'Dein Zug'}${x?' (Extrazug)':''}`,'turn');
  if(orb&&un){log(p.i,`Mesmeric Orb: ${p.ai?p.name+' millt':'du millst'} ${un}.`,'q');while(un-->0&&p.lib.length)move(p.lib[0],'gy',{force:1})}
  dues(p);phase('u',p);
  for(const d of(G.nu||[]).splice(0)){const q=G.players[d.p];if(!q.dead)apply(d.f,q,d.src,undefined,{g:G.nid++})}
  for(const i of[...p.ex])if(i.sus){i.sus--;log(p.i,`${card(i).n}: noch ${i.sus} Zeitmarken.`,'q');if(!i.sus){delete i.sus;freeCast(p,i)}}
}
function turn2(p){ // Ziehsegment, danach erste Hauptphase
  if(p.bf.some(i=>card(i).fx.some(f=>f.tr==='N'&&f.op==='s')))log(p.i,'Ziehsegment übersprungen (Necropotence).','q');else draw(p,1);for(const i of[...p.bf])if(i.lo&&!i.end){i.lo++;chapter(i)}evp('f1',p);
  for(const i of[...p.bf])if(i.end&&i.end++>1){log(p.i,`${card(i).n} ist abgeschlossen.`,'q');move(i,'gy')}
}
function phase(k,p){ // Versorgungs- und Endsegment mit allen Beteiligten
  evp(k,p);for(const q of alive()){evp(k+'A',q);if(q!==p)evp(k+'O',q);
    for(const s of[...q.bf])if(s.at!=null&&byId(s.at)?.c===p.i||s.atp===p.i)queue(q,s,fl(s,'x'+k),{xc:p.i})}
}
function cleanup(){for(const i of all().filter(i=>i.rb!=null)){const q=G.players[i.rb],w=where(i.id);delete i.rb;if(!q||q.dead||!w||w.z!=='bf'||i.c===q.i)continue;w.p.bf.splice(w.i,1);i.c=q.i;i.sick=1;q.bf.push(i);log(q.i,`${card(i).n} kehrt zu ${q.ai?q.name:'dir'} zurück.`,'q')}
  for(const i of all()){if(i.cle){if(i.k0)i.k=i.k0;for(const k of['k0','cle','t2','bp','bq','kx','f'])delete i[k]}i.dmg=0;i.mp=0;i.mq=0;i.rg=0;if(i.an){if(i.anp)i.an=i.anp;else delete i.an}if(i.gx)delete i.gx;if(i.ac&&!i.acp)i.ac=0;if(i.kw)i.kw=''}for(const q of G.players)q.lk=0;G.fog=0}
function nextP(i){for(let k=1;k<=G.players.length;k++){const q=G.players[(i+k)%G.players.length];if(!q.dead)return q.i}return i}
// läuft, bis du am Zug bist oder entscheiden musst
function advance(max=1e5){
  while(max-->0){
    if(G.over)return'over';
    if(G.prompts.length&&!(G.prompts[0].t==='block'&&G.stack.length)){ // unerfüllbare Abfragen (z. B. zweites Opfer ohne Kreatur) fallen weg
      const P=G.prompts[0],p=G.players[0],n=P.t==='sac'?p.bf.filter(i=>matches(i,P.ts)&&(!P.flt||fit(i,P.flt,p))).length:P.t==='keep'?p.bf.filter(i=>matches(i,P.ts)).length:'due shock'.includes(P.t)?(byId(P.id)?1:0):'tax bra'.includes(P.t)?99:P.t==='disc'||P.t==='bottom'||P.t==='top'?p.hand.length:P.t==='block'&&!G.cb?.atks.some(a=>a.def===0)?0:99;
      if(!n){G.prompts.shift();continue}if(P.n>n&&'disc sac bottom top keep'.includes(P.t))P.n=n;return'prompt'}
    const it=G.stack.at(-1);
    if(it){
      if(!it.ai){it.ai=1;if(aiCounter(it)||aiKopie(it))continue}
      if(!it.ok&&needMe(it))return'stack';
      resolve();continue;
    }
    if(G.mine)return'main';
    const t=G.tasks.shift();
    if(!t){G.tasks.push({t:'turn',p:nextP(G.active)});continue}
    const p=G.players[t.p??G.active];
    if(p.dead&&t.t!=='next'){if(t.t==='turn')G.tasks.unshift({t:'turn',p:nextP(t.p)});continue}
    switch(t.t){
      case'turn':startTurn(p,t.x);if(p.dead)break;G.tasks.unshift({t:'t2',p:p.i});break;
      case't2':turn2(p);if(p.dead)break;if(p.ai)G.tasks.unshift({t:'main',p:p.i,n:0},{t:'attack',p:p.i},{t:'main',p:p.i,n:0,m2:1},{t:'end',p:p.i});else{G.mine=1;G.tasks.unshift({t:'end',p:p.i})}break;
      case'main':if(t.m2)main2(p);if(t.n<14&&aiAct(p))G.tasks.unshift({t:'main',p:p.i,n:t.n+1});break;
      case'attack':aiSaddle(p);evp('bc',p);G.tasks.unshift({t:'attack2',p:p.i});break;
      case'attack2':aiAttack(p);break;
      case'atkwin':if(G.cb)aiInstants('atk');break;
      case'block':if(!G.cb)break;for(const d of new Set(G.cb.atks.map(a=>a.def))){const q=G.players[d];if(q.ai)aiBlock(q);else if(G.cb.atks.some(a=>a.def===d))G.prompts.push({t:'block'})}break;
      case'dmg':if(G.cb&&!t.b&&Object.values(G.cb.bl).some(b=>b.length)){blocked();G.tasks.unshift({t:'dmg',b:1});break}combatDmg();if(p&&!p.ai&&!p.dead)G.mine=1;break;
      case'end':G.bc=0;if(p.ai&&p.bf.some(i=>i.eot&&val(i)>1.5))for(const i of[...p.bf]){const f=abils(i).find(f=>f.op==='et'),a=f&&abil(p,i,f);if(a){payAbil(p,i,a);apply(f,p,i);break}}
        if(G.ett){G.ett=0;G.tasks.unshift({t:'end2',p:p.i});break}
        for(const i of all())if(i.eot){if(i.eot==='s')sacr(i);else{const z=i.eot,id=i.id;i.eot=null;move(i,z==='h'?'hand':'ex',{force:1});if(z==='w'){const w=where(id);if(w?.z==='ex'){w.c.xp={p:w.c.o,t:null};log(w.c.o,`${card(w.c).n} geht ins Exil und darf von dort gewirkt werden (Warp).`,'q')}}}}
        for(const z of(G.ez||[]).splice(0)){const q=G.players[z.p];if(!q.dead)apply(z.f,q,z.src,undefined,{g:G.nid++})}
        for(const b of(G.blk||[]).splice(0)){const w=where(b.id);if(w?.z==='ex'||w?.z==='gy'){const x=move(w.c,'bf',{c:b.c});if(x)etb(x)}}
        phase('z',p);if(G.mon===p.i)draw(p,1);if(p.nec){draw(p,p.nec);p.nec=0}G.tasks.unshift({t:'ei',n:0},{t:'end2',p:p.i});break;
      case'ei':if(!p.dead&&aiInstants('end')&&t.n<5)G.tasks.unshift({t:'ei',n:t.n+1});break;
      case'end2':if(p.bf.some(i=>card(i).fx.some(f=>f.op==='M'&&f.tr==='N')));else if(p.ai)while(p.hand.length>7)move(worst(p),'gy');else if(p.hand.length>7)G.prompts.push({t:'disc',n:p.hand.length-7,s:'Handkartenlimit'});cleanup();G.tasks.unshift({t:'turn',p:nextP(p.i)});break;
    }
    sba();
  }
  return'limit';
}
if(typeof module!=='undefined')module.exports={playLand,altOf,xpL,tapMana,avail,feePlan,cnt,allC,put,take,rawC,putP,ctN,sim:(...a)=>sim(...a),evalS:p=>evalS(p),moves:(...a)=>moves(...a),get NS(){return NS},KV,get KP(){return KP},gyAb,gyLand,topOk,main2,addL,cond,pool,canBlock,exOk,wardOf,landMax,parseFx,hurtCr2:hurtCr,addc,mkCard,loadTok,tokIx,parseCost,norm,loadDB,DB,TOK,NAMES,find,parseDeck,setCmd,suggest,newGame,advance,get G(){return G},set G(x){G=x},set RND(f){RND=f},card,pow,tou,has,tapMana,planPay,costOf,total,sources,cast,canCast,board,threat,resolve,imp,val,where,byId,etb,move,declare,apply,abil,abils,payAbil,queue,gyCast,attach,gain,hurt,sacr,info,token,evp,hurtCr,unearth,canAtk,gyInfo};
