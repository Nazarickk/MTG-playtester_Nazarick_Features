import base64,os
b=base64.b64encode(open('cards.gz','rb').read()).decode()
eng=open('engine.js').read().split("if(typeof module")[0]+open('learn.js').read();dk=open('decks.js').read().split("if(typeof module")[0]
VN,VD=open('VERSION').read().split()
VT=f'Version {VN} vom {VD}'
H='''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Commander-Testtisch</title>
<meta name="claude:search" content="Playtester und Goldfish-Simulator für Magic: The Gathering Commander. Man fügt die eigene Deckliste und bis zu drei gegnerische Listen ein und spielt gegen simulierte Gegner, die kontern, Kreaturen entfernen, Boardwipes wirken und angreifen. Dunkler, petrolfarbener Spieltisch mit Karten, Stapel, Protokoll und Rückgängig-Funktion.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;700&family=Grenze:wght@600;700&display=swap">
</head><body>
'''
ui=open('ui.html').read();js='<script>{\n'+eng+dk+open('ui.js').read().replace('/*LERNEN*/',open('lernen.js').read()).replace('/*VERSION*/',VT)+'}</script></body></html>'
os.makedirs('art',exist_ok=True);os.makedirs('out',exist_ok=True)
open('out/Commander-Testtisch.html','w').write(H+ui+'<script>window.CARDS="'+b+'";window.IDS="'+base64.b64encode(open('ids.bin','rb').read()).decode()+'"</script>'+js)
# Testfassung mit Zugriff auf den Spielzustand
T='''globalThis.TT={get G(){return G},get U(){return U},E:(s)=>eval(s),id:9e5,
neu(my='shil',op='rith'){RND=Math.random;newGame([{name:'Du',ai:false,deck:parseDeck(preList(my))},{name:'Geg',ai:true,deck:parseDeck(preList(op))},{name:'Geg2',ai:true,deck:parseDeck(preList(op))}],{lvl:0,stop:'smart',start:'me'});U=U0();undo=[];G.prompts=[];G.players.forEach(p=>{p.lib.push(...p.hand,...p.gy);p.bf=[];p.hand=[];p.gy=[]});advance();G.players.forEach(p=>{p.lib.push(...p.hand);p.hand=[]});G.prompts=[];G.mine=1;go()},
put(k,z='bf',o=0,x={}){const i={id:this.id++,k,o,c:o,...x};if(!find(k))throw k;if(z==='top')G.players[o].lib.unshift(i);else G.players[o][z].push(i);return i.id},
tok(s,n=1,o=0){const R=[];for(let j=0;j<n;j++){const i={id:this.id++,t:tokIx(s),o,c:o};G.players[o].bf.push(i);R.push(i.id)}return R},
L(k,n,o=0){for(let j=0;j<n;j++)this.put(k,'bf',o)},turn(p=0){act(()=>{G.mine=0;G.stack=[];G.tasks=[{t:'turn',p}]})},go(){go()},act(f){act(f)},
hat:(n,z='bf',p=0)=>G.players[p][z].filter(i=>card(i).n===n).length,pow:n=>{const i=all().find(i=>card(i).n===n);return i&&pow(i)+'/'+tou(i)}};
'''
open('out/test.html','w').write(H+ui+'<script>window.CARDS="'+b+'";window.IDS="'+base64.b64encode(open('ids.bin','rb').read()).decode()+'"</script>'+js.replace('}</script></body></html>',T+'}</script></body></html>'))

# Auslieferung: Versionsnummer im Dateinamen (Nummer und Datum stehen in VERSION)
import shutil;Z='/mnt/user-data/outputs/';os.makedirs(Z,exist_ok=True);shutil.copy('out/Commander-Testtisch.html','out/Commander-Testtisch_v'+VN+'.html');print(VT)
