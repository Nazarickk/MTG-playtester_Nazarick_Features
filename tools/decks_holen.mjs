// Holt die Decklisten aus decks.config.json von Archidekt und schreibt docs/decks.json.
// Aufruf: node tools/decks_holen.mjs   (läuft auch täglich als GitHub Action)
// Schlägt ein Deck fehl, bleibt seine letzte Liste erhalten. Schlagen alle fehl, endet das Skript mit Fehler.
import { readFileSync, writeFileSync } from 'node:fs';

const ZIEL = 'docs/decks.json';
const { decks: WUNSCH } = JSON.parse(readFileSync('decks.config.json', 'utf8'));
let alt = { decks: [] };
try { alt = JSON.parse(readFileSync(ZIEL, 'utf8')); } catch {}
const vorher = new Map(alt.decks.map(d => [+d.id, d]));

export function liste(j) {
  const kat = new Map((j.categories || []).map(c => [c.name, c]));
  const cmd = [], rest = new Map();
  for (const e of j.cards || []) {
    const name = e.card?.oracleCard?.name, n = +e.quantity || 0, k = (e.categories || [])[0];
    if (!name || !n || e.deletedAt) continue;
    const c = kat.get(k);
    // Wie auf der Archidekt-Seite: Es zählt die erste Kategorie einer Karte.
    // Sideboard und Maybeboard zählen nie mit, auch wenn Archidekt das Sideboard als enthalten meldet.
    if (c?.includedInDeck === false || /^(maybeboard|sideboard)$/i.test(k || '')) continue;
    if (c?.isPremier || k === 'Commander') cmd.push(`${n} ${name}`);
    else rest.set(name, (rest.get(name) || 0) + n);
  }
  const deck = [...rest].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([name, n]) => `${n} ${name}`);
  const anzahl = cmd.length + [...rest.values()].reduce((x, y) => x + y, 0);
  return { t: `Commander\n${cmd.join('\n')}\n\nDeck\n${deck.join('\n')}`, anzahl, cmd: cmd.length };
}

const neu = [];
let fehler = 0;
for (const w of WUNSCH) {
  try {
    const r = await fetch(`https://archidekt.com/api/decks/${w.id}/`, {
      headers: { accept: 'application/json', 'user-agent': 'MTG-playtester (github.com/mi3kk1/MTG-playtester)' },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json(), l = liste(j);
    if (l.anzahl < 40 || !l.cmd) throw new Error(`unvollständig: ${l.anzahl} Karten, ${l.cmd} Commander`);
    neu.push({ id: w.id, name: w.name, owner: w.owner, updated: String(j.updatedAt || '').slice(0, 10), t: l.t });
    console.log(`${l.anzahl === 100 ? 'ok     ' : 'PRÜFEN '} ${w.name}: ${l.anzahl} Karten`);
  } catch (e) {
    fehler++;
    if (vorher.has(w.id)) neu.push(vorher.get(w.id));
    console.log(`FEHLER  ${w.name} (${w.id}): ${e.message}`);
  }
  await new Promise(r => setTimeout(r, 2000)); // Archidekt nicht überlasten
}
if (fehler === WUNSCH.length) { console.error('Kein Deck war erreichbar, decks.json bleibt unverändert.'); process.exit(1); }
const stand = new Date().toISOString().slice(0, 16);
const gleich = JSON.stringify(neu) === JSON.stringify(alt.decks), tage = (Date.now() - Date.parse(alt.stand || 0)) / 864e5;
if (gleich && tage < 7) console.log('Keine Änderungen.');
else { writeFileSync(ZIEL, JSON.stringify({ stand, decks: neu }, null, 1) + '\n'); console.log(gleich ? 'Nur der Stand wurde erneuert.' : 'decks.json aktualisiert.'); }
