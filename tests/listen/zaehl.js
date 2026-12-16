const fs=require('fs'),E=require('../engine.js');E.loadDB(fs.readFileSync(__dirname+'/../cards.txt','utf8'));
for(const k of['tannuk','shorikai','worldshaper','iroas','piraten','torwauki']){const d=E.parseDeck(fs.readFileSync(__dirname+'/'+k+'.txt','utf8'));console.log(k,d.n,'Kdr:',d.cmd.join(' + '),'| unbekannt:',d.unknown.map(u=>u.n).join(', ')||'-')}
