# Bot spielt eine volle Partie über die Oberfläche: t.py <deck> [tempo] [breite] [höhe]
import sys
from playwright.sync_api import sync_playwright,Locator
_c=Locator.click
def _k(s,**k):
  k['timeout']=min(k.get('timeout',4000),4000)
  try:return _c(s,**k)
  except Exception as X:
    g=s.page;g.screenshot(path='haenger.png');print('HAENGER',str(s)[:160],'|',g.locator('.dlg').first.inner_text()[:160] if g.locator('.dlg').count() else 'ohne Dialog',g.locator('.mb').first.inner_text() if g.locator('.mb').count() else '',str(X)[-400:]);raise
Locator.click=_k
dk=sys.argv[1];tempo=sys.argv[2] if len(sys.argv)>2 else 'k';W=int(sys.argv[3]) if len(sys.argv)>3 else 1440;Hh=int(sys.argv[4]) if len(sys.argv)>4 else 900
with sync_playwright() as p:
  b=p.chromium.launch();import atexit;pg=b.new_page(viewport={'width':W,'height':Hh})
  er=[];pg.on('pageerror',lambda e:er.append(str(e.stack)[:500]));pg.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' and 'ERR_' not in m.text else None)
  pg.goto('file://'+__import__('os').path.abspath('out/Commander-Testtisch.html'));pg.wait_for_selector('.seat',timeout=20000)
  pg.select_option('#seat0',dk);pg.select_option('#tempo',tempo);pg.select_option('#lvl',__import__('os').environ.get('LVL','1'));pg.evaluate("window.LT=[];new PerformanceObserver(l=>{for(const e of l.getEntries())LT.push(Math.round(e.duration))}).observe({type:'longtask',buffered:false})");pg.click('[data-a=start]');pg.wait_for_selector('[data-a=keep]');pg.click('[data-a=keep]')
  ev={};shot={};tried=set();rd='';atk=''
  n=lambda s:pg.locator(s).count()
  click=lambda s:(pg.mouse.move(5,5),pg.locator(s).first.click(timeout=3000))
  import time;t0=time.time()
  for step in range(1500):
    if time.time()-t0>int(__import__('os').environ.get('MAXT','200')):ev['zeit']=1;break
    if n('[data-a=again]'):break
    main=pg.locator('.mb').get_attribute('data-a');ttl=pg.locator('.det h2').first.inner_text() if n('.det h2') else ''
    k=main+(' '+ttl if main in('tr','cancel') else '');k=k[:30];ev[main]=ev.get(main,0)+1
    if main not in shot or (main in('end','ok') and int(pg.locator('header h1').inner_text()[6:])>=7 and main+'7' not in shot):
      kk=main if main not in shot else main+'7';shot[kk]=1;pg.screenshot(path=f's_{dk}_{kk}.png')
    if n('.dlg [data-a=pkok], .dlg [data-a=costok]'):
      ev['auswahl']=ev.get('auswahl',0)+1
      if 'pk' not in shot:shot['pk']=1;pg.screenshot(path=f's_{dk}_pk.png')
      for j in range(8):
        c=pg.locator('.dlg .g .c.ok:not(.atk):not(.pkd)')
        if not c.count():break
        b=pg.locator('.dlg [data-a=pkok], .dlg [data-a=costok]').first
        if j and b.is_enabled() and step%3:break
        try:c.first.click(position={'x':9,'y':6},timeout=4000)
        except Exception as X:pg.screenshot(path='haenger.png');print('KLICK',pg.locator('.dlg').inner_text()[:200],str(X)[-700:]);raise SystemExit
        if not n('.dlg [data-a=pkok], .dlg [data-a=costok]'):break
      b=pg.locator('.dlg [data-a=pkok], .dlg [data-a=costok]')
      if b.count():
        if b.first.is_enabled():b.first.click()
        elif not n('.dlg [data-a=cancel]'):pg.screenshot(path='haenger.png');print('HAENGER',pg.locator('.dlg').inner_text()[:300],[(e.get_attribute('data-a'),e.is_enabled()) for e in pg.locator('.dlg button.b').all()]);break
        else:click('.dlg [data-a=cancel]')
      continue
    if n('.dlg'):
      if n('.dlg [data-a=cancel]'):click('.dlg .g .c')
      elif n('.dlg .g .c') and ev.get('srch',0)<400:
        ev['srch']=ev.get('srch',0)+1;click('.dlg .g .c')
        if n('#pop [data-a=mv]'):click('#pop [data-a=mv]')
        elif n('#pop'):pg.keyboard.press('Escape');click('[data-a=dclose]')
      else:click('[data-a=dclose]')
      continue
    if main in('hold','fast'):pg.wait_for_timeout(30);continue
    if main=='ok':
      r=pg.locator('.hand .c.ok')
      if r.count() and step%2:
        r.first.click()
        if n('#pop .b.p:not([disabled])'):click('#pop .b.p:not([disabled])');ev['antwort']=ev.get('antwort',0)+1;continue
        pg.keyboard.press('Escape')
      click('[data-a=ok]');continue
    if main=='cancel':
      t=pg.locator('.foe .c.ok:visible, .fld .c.ok:visible, .hand .c.ok:visible')
      if t.count():t.nth(t.count()-1).click(position={'x':9,'y':6})
      elif n('.det [data-a=tp]'):click('.det [data-a=tp] >> nth=-1')
      else:ev['ohneZiel']=ev.get('ohneZiel',0)+1;click('.mb')
      continue
    if main=='costok':
      for j in range(12):
        if pg.locator('.mb').get_attribute('data-a')!='costok' or pg.locator('.mb').is_enabled():break
        c=pg.locator('.fld .c.ok:not(.atk):not(.pkd), .hand .c.ok:not(.atk):not(.pkd)')
        if not c.count():break
        try:c.first.click(position={'x':9,'y':6},timeout=4000)
        except Exception as X:pg.screenshot(path='haenger.png');print('KLICK',pg.locator('.dlg').inner_text()[:200],str(X)[-700:]);raise SystemExit
      if pg.locator('.mb').get_attribute('data-a')=='costok':click('.mb' if pg.locator('.mb').is_enabled() else '[data-a=cancel]')
      continue
    if main=='picked':
      for j in range(12):
        if pg.locator('.mb').is_enabled():break
        pg.locator('.hand .c.ok:not(.atk):not(.pkd), .fld .c.ok:not(.atk):not(.pkd)').first.click()
      click('.mb');continue
    if main=='blkgo':
      m=pg.locator('.fld .c.ok')
      if m.count() and step%2:
        m.first.click(position={'x':9,'y':6})
        if n('.bl [data-a=blk]'):click('.bl [data-a=blk]')
      click('.mb');continue
    if main in('tr','go','blkgo','fof','taxno','dueyes','braok'):
      if main in('dueyes',) and not pg.locator('.mb').is_enabled():click('.alt .b')
      elif main=='taxno' and step%2 and pg.locator('[data-a=taxyes]').is_enabled():click('[data-a=taxyes]')
      else:click('.mb')
      continue
    if n('.opt'):
      o=pg.locator('.opt .b:not([disabled])');ev['wahl']=ev.get('wahl',0)+1
      if 'wahl' not in shot:shot['wahl']=1;pg.screenshot(path=f's_{dk}_wahl.png')
      if o.count():
        o.nth(step%o.count()).click()
        if n('[data-a=mook]'):click('[data-a=mook]')
      else:click('[data-a=trx]')
      continue
    if main=='pkok':
      ev['auswahlFeld']=ev.get('auswahlFeld',0)+1
      for j in range(3):
        c=pg.locator('.foe .c.ok:not(.atk):not(.pkd):visible, .fld .c.ok:not(.atk):not(.pkd):visible')
        if not c.count() or pg.locator('.mb').get_attribute('data-a')!='pkok':break
        try:c.first.click(position={'x':9,'y':6},timeout=4000)
        except Exception as X:pg.screenshot(path='haenger.png');print('KLICK',pg.locator('.dlg').inner_text()[:200],str(X)[-700:]);raise SystemExit
      if pg.locator('.mb').get_attribute('data-a')=='pkok':click('.mb')
      continue
    if main=='atkgo':
      click('[data-a=atkall]');atk=rd
      click('.mb' if pg.locator('.mb').is_enabled() else '[data-a=cancel]');continue
    if main=='end':
      r=pg.locator('header h1').inner_text()
      if r!=rd:rd=r;tried=set()
      c=pg.locator('.hand .c.ok, .cz .c.ok');done=False
      for j in range(c.count()):
        i=c.nth(j).get_attribute('data-id')
        if i in tried:continue
        tried.add(i);c.nth(j).click()
        if n('#pop .b.p:not([disabled])'):click('#pop .b.p:not([disabled])');done=True;break
        pg.keyboard.press('Escape')
      if done:continue
      a=pg.locator('.fld .slot:not(.tap) .c')
      for j in range(14):
        if j>=a.count():break
        i='a'+a.nth(j).get_attribute('data-id')
        if i in tried:continue
        tried.add(i);a.nth(j).click(position={'x':9,'y':6})
        x=pg.locator('#pop [data-a=abil]:not([disabled])')
        if x.count():x.first.click();done=True;ev['abil']=ev.get('abil',0)+1;break
        if n('#pop'):pg.keyboard.press('Escape')
      if done:continue
      if atk!=rd and pg.locator('[data-a=atk]').is_enabled():click('[data-a=atk]');atk=rd if not n('[data-a=atkall]') and 0 else atk;continue
      click('.mb');continue
    click('.mb')
  print(dk,step,pg.locator('header h1').inner_text(),ttl,ev);print('FEHLER',er[:6]);L=sorted(pg.evaluate('LT'));print('Denkpausen ms: Median',L[len(L)//2] if L else 0,'90%',L[int(len(L)*.9)] if L else 0,'max',L[-1] if L else 0);pg.screenshot(path=f's_{dk}_over.png')
