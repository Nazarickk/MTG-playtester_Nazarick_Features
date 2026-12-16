import json
A=[]
LA="for(const l of['Plains','Forest'])TT.L(l,8);"
def t(n,s,q,c,a=None,l=1):A.append(dict(n=n,s=(LA if l else '')+s,q=q,c=c,a=a,d=['hamza','rith']))
B="TT.E('ME().bf.find(i=>card(i).n===\"%s\")?.p1')"
t('Season of Gathering: 1+1+3 pawprints',"TT.put('Grizzly Bears');TT.put('Season of Gathering','hand')",['sel:Season of Gathering','btn:Cast','btn:+1/+1 counter on','btn:+1/+1 counter on','btn:3 pawprints','btn:Confirm','Grizzly Bears','Grizzly Bears'],(B%'Grizzly Bears')+"===2&&P.hand.length>=3")
t("Dromoka's Command: counter and fight","TT.put('Canopy Gargantuan');TT.put('Grizzly Bears','bf',1);TT.put(\"Dromoka's Command\",'hand')",["sel:Dromoka's Command",'btn:Cast','btn:+1/+1 counter','btn:ight','btn:Confirm','Canopy Gargantuan','Canopy Gargantuan','Grizzly Bears'],(B%'Canopy Gargantuan')+"===1")
t('Emergent Sequence: Fractal land',"TT.put('Emergent Sequence','hand')",['sel:Emergent Sequence','btn:Cast','Forest'],"TT.E('ME().bf.some(i=>i.anp&&card(i).cr&&i.p1>0)')")
t('Zack Fair: pass on counters',"TT.put('Grizzly Bears');TT.put('Zack Fair');TT.E('ME().bf.at(-1).p1=3')",['sel:Zack Fair','btn:ndestructible','Grizzly Bears'],(B%'Grizzly Bears')+"===3&&!TT.hat('Zack Fair')")
t('Hexavus: take a counter back',"TT.put('Hexavus');TT.E('ME().bf.at(-1).p1=6');TT.put('Grizzly Bears');TT.E('ME().bf.at(-1).p1=1')",['sel:Hexavus','btn:another creature','Grizzly Bears'],(B%'Hexavus')+"===7")
t('Gala Greeters: choice',"TT.put('Gala Greeters');TT.put('Grizzly Bears','hand')",['sel:Grizzly Bears','btn:Cast','btn:Treasure'],"TT.E('ME().bf.some(i=>card(i).n===\"Treasure\"&&i.tap)')")
t('Cut a Deal',"TT.put('Cut a Deal','hand')",['sel:Cut a Deal','btn:Cast'],"P.hand.length===2")
t('Scholar of New Horizons: Plains',"TT.put('Scholar of New Horizons');TT.E('ME().bf.at(-1).p1=1')",['sel:Scholar of New Horizons'],"true")
t('Agonasaur Rex: cycling',"TT.put('Grizzly Bears');TT.put('Agonasaur Rex','hand')",['sel:Agonasaur Rex','btn:raw','Grizzly Bears'],(B%'Grizzly Bears')+"===2")
t('cast Hamza',"TT.put('Hamza, Guardian of Arashin','hand')",['sel:Hamza, Guardian of Arashin','btn:Cast'],"TT.hat('Hamza, Guardian of Arashin')===1")
json.dump(A,open('u8.json','w'))
