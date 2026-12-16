import sys,json
from playwright.sync_api import sync_playwright
F=sys.argv[1]
txt=open(F,encoding='utf8',newline='').read()
with sync_playwright() as p:
  b=p.chromium.launch();g=b.new_page();E=[];g.on('pageerror',lambda e:E.append(str(e)));g.goto('file://'+__import__('os').path.abspath('out/test.html')+'');g.wait_for_timeout(2500);print(E)
  r=g.evaluate('''t=>{const r=TT.E("pruefText")(t);return{n:r.ok.length,er:r.er}}''',txt);print(r['n'],'gelesen');print('\n'.join(r['er']));print(E)
