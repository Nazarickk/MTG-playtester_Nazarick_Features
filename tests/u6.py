import json
A=[]
def t(n,s,q,c,a=None):A.append(dict(n=n,s=s,q=q,c=c,a=a,d=['shil','rith']))
SZ="TT.L('Swamp',1);TT.put('Snuff Out','hand');TT.put('Serra Angel','bf',1);"
t('Snuff Out for 4 life on your own turn',SZ,['sel:Snuff Out','btn:Instead: 4 life','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)&&P.bf.every(i=>!i.tap)")
t('Snuff Out during an opponent’s spell',SZ+"TT.L('Forest',4,1);TT.put('Grizzly Bears','hand',1);",['sel:Snuff Out','btn:Instead: 4 life','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];const q=G.players[1],h=q.hand.at(-1);TT.E('cast')(q,h,{pay:TT.E('canCast')(q,h),x:0})})")
t('Snuff Out against an attacker, before blocking',"TT.L('Swamp',1);TT.put('Snuff Out','hand');TT.put('Serra Angel','bf',1);",['sel:Snuff Out','btn:Instead: 4 life','Serra Angel'],"P.life===36&&!TT.hat('Serra Angel','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];TT.E('declare')(G.players[1],[{id:G.players[1].bf[0].id,def:0}])})")
t('Snuff Out by double click',SZ+"TT.E('quick')(P.hand[0].id)",['Serra Angel'],"P.life===36")
t('Coffers by hand',"TT.put('Cabal Coffers');TT.put('Urborg, Tomb of Yawgmoth');TT.L('Forest',3)",['sel:Cabal Coffers','btn:Pay 2 mana'],"P.pool.B===5&&P.bf.filter(i=>i.tap).length===3")
t('Coffers just as a Swamp',"TT.put('Cabal Coffers');TT.put('Urborg, Tomb of Yawgmoth');TT.L('Forest',3)",['sel:Cabal Coffers','btn:Just tap'],"P.pool.B===1&&P.bf.filter(i=>i.tap).length===1")
t('decrease the pool',"P.pool={B:3,G:1};TT.E('U.pl=0;render()');document.querySelector('[data-a=pool][data-k=B][data-n=\"-1\"]').click()",[],"P.pool.B===2&&P.pool.G===1&&!!document.querySelector('[data-a=pool]')")
t('empty the pool',"P.pool={B:3,WUBRG:1};TT.E('U.pl=0;render()');document.querySelector('[data-a=pool][data-k=\"*\"]').click()",[],"Object.values(P.pool).every(n=>!n)")
t('Force of Will: choose a blue card',"TT.put('Force of Will','hand');TT.put('Counterspell','hand');TT.put('Swords to Plowshares','hand');TT.L('Forest',4,1);TT.put('Colossal Dreadmaw','hand',1);",['sel:Force of Will','btn:Instead','Counterspell'],"TT.hat('Counterspell','ex')===1&&P.life===39&&!TT.hat('Colossal Dreadmaw','bf',1)","TT.act(()=>{G.mine=0;G.active=1;G.tasks=[{t:'end',p:1}];const q=G.players[1],h=q.hand.at(-1);TT.E('cast')(q,h,{pay:{},x:0})})")
t('offer evoke',"TT.L('Island',3);TT.put('Mulldrifter','hand')",['sel:Mulldrifter','btn:Evoke'],"P.hand.length===2&&!TT.hat('Mulldrifter')")
json.dump(A,open('u6.json','w'))
