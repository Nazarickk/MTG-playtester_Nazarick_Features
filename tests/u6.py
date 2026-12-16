import json
A=[]
def t(n,s,q,c,a=None):A.append(dict(n=n,s=s,q=q,c=c,a=a,d=['shil','rith']))
SZ="TT.L('Swamp',1);TT.put('Snuff Out','hand');TT.put('Serra Angel','bf',1);"
t('Snuff Out für 4 Leben im eigenen Zug',SZ,['sel:Snuff Out','btn:Stattdessen: 4 Leben','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)&&P.bf.every(i=>!i.tap)")
t('Snuff Out während gegnerischem Zauber',SZ+"TT.L('Forest',4,1);TT.put('Grizzly Bears','hand',1);",['sel:Snuff Out','btn:Stattdessen: 4 Leben','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];const q=G.players[1],h=q.hand.at(-1);TT.E('cast')(q,h,{pay:TT.E('canCast')(q,h),x:0})})")
t('Snuff Out gegen Angreifer, vor dem Blocken',"TT.L('Swamp',1);TT.put('Snuff Out','hand');TT.put('Serra Angel','bf',1);",['sel:Snuff Out','btn:Stattdessen: 4 Leben','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];TT.E('declare')(G.players[1],[{id:G.players[1].bf[0].id,def:0}])})")
t('Snuff Out per Doppelklick',SZ+"TT.E('quick')(P.hand[0].id)",['Serra Angel'],"P.life===36")
t('Coffers von Hand',"TT.put('Cabal Coffers');TT.put('Urborg, Tomb of Yawgmoth');TT.L('Forest',3)",['sel:Cabal Coffers','btn:2 Mana zahlen'],"P.pool.B===5&&P.bf.filter(i=>i.tap).length===3")
t('Coffers nur als Swamp',"TT.put('Cabal Coffers');TT.put('Urborg, Tomb of Yawgmoth');TT.L('Forest',3)",['sel:Cabal Coffers','btn:Nur tappen'],"P.pool.B===1&&P.bf.filter(i=>i.tap).length===1")
t('Vorrat verringern',"P.pool={B:3,G:1};TT.E('U.pl=0;render()');document.querySelector('[data-a=pool][data-k=B][data-n=\"-1\"]').click()",[],"P.pool.B===2&&P.pool.G===1&&!!document.querySelector('[data-a=pool]')")
t('Vorrat leeren',"P.pool={B:3,WUBRG:1};TT.E('U.pl=0;render()');document.querySelector('[data-a=pool][data-k=\"*\"]').click()",[],"Object.values(P.pool).every(n=>!n)")
t('Force of Will: blaue Karte wählen',"TT.put('Force of Will','hand');TT.put('Counterspell','hand');TT.put('Swords to Plowshares','hand');TT.L('Forest',4,1);TT.put('Colossal Dreadmaw','hand',1);",['sel:Force of Will','btn:Stattdessen','Counterspell'],"TT.hat('Counterspell','ex')===1&&P.life===39&&!TT.hat('Colossal Dreadmaw','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];const q=G.players[1],h=q.hand.at(-1);TT.E('cast')(q,h,{pay:{},x:0})})")
t('Evoke anbieten',"TT.L('Island',3);TT.put('Mulldrifter','hand')",['sel:Mulldrifter','btn:Evoke'],"P.hand.length===2&&!TT.hat('Mulldrifter')")
json.dump(A,open('u6.json','w'))
