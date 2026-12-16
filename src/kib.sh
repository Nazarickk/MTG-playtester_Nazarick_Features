python3 - <<'P'
s=open('engine.js').read();a=s.index('/*KI-ANFANG*/\n')+len('/*KI-ANFANG*/\n');b=s.index('/*KI-ENDE*/')
open('engine.js','w').write(s[:a]+open('ki.js').read()+s[b:])
P
