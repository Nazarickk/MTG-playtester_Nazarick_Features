# Kartennummern je Karte (Reihenfolge wie in cards.txt) → ids.bin. Quelle: github.com/JustJakeOne/mtg-card-index
import gzip,csv,re,unicodedata,uuid,collections
csv.field_size_limit(10**7)
def norm(s):
  s=''.join(c for c in unicodedata.normalize('NFD',s) if not('̀'<=c<='ͯ')).lower();return re.sub(r'[^a-z0-9/]+',' ',re.sub("[’']",'',s)).strip()
best={}
BAD={'sld','slp','plst','mb1','mb2','cmb1','cmb2','fmb1','30a','wc97','wc98','wc99','wc00','wc01','wc02','wc03','wc04','ptc','cei','ced','sum','fbb','4bb','past','olep','ovnt','prm','td0','me1','me2','me3','me4','vma','tpr','pz1','pz2','oana','oarc'}
def score(p):
  n=p['collector_number'];d=n.isdigit();return(p['digital']=='1',p['set'] in BAD or len(p['set'])!=3,not d,int(n)>400 if d else 1,p['usd']=='',int(n) if d else 9999)
for p in csv.DictReader(gzip.open('/tmp/ids/printings.csv.gz','rt',encoding='utf8')):
  s=score(p);f=p['name'].split(' // ')
  for k in{norm(p['name']),norm(f[0])}:
    if k not in best or s<best[k][0]:best[k]=(s,p['scryfall_id'])
out=bytearray();miss=[]
for l in open('cards.txt',encoding='utf8').read().split('\n===\n')[0].split('\n'):
  if l[0]=='>':continue
  n=l.split('\t')[0];b=best.get(norm(n));out+=uuid.UUID(b[1]).bytes if b else bytes(16)
  if not b:miss.append(n)
open('ids.bin','wb').write(out);print(len(out)//16,'Karten, ohne Nummer',len(miss),miss[:25])
