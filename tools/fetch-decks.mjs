// Fetches the decklists in decks.config.json from Archidekt and writes docs/decks.json.
// Usage: node tools/fetch-decks.mjs   (also runs daily as a GitHub Action)
// If one deck fails, its last list is kept. If all of them fail, the script exits with an error.
import { readFileSync, writeFileSync } from 'node:fs';

const TARGET = 'docs/decks.json';
const { decks: WANTED } = JSON.parse(readFileSync('decks.config.json', 'utf8'));
let old = { decks: [] };
try { old = JSON.parse(readFileSync(TARGET, 'utf8')); } catch {}
const previous = new Map(old.decks.map(d => [+d.id, d]));

export function decklist(j) {
  const cats = new Map((j.categories || []).map(c => [c.name, c]));
  const cmd = [], main = new Map();
  for (const e of j.cards || []) {
    const name = e.card?.oracleCard?.name, n = +e.quantity || 0, k = (e.categories || [])[0];
    if (!name || !n || e.deletedAt) continue;
    const c = cats.get(k);
    // Same as on the Archidekt page: only a card's first category counts.
    // Sideboard and maybeboard never count, even if Archidekt reports the sideboard as included.
    if (c?.includedInDeck === false || /^(maybeboard|sideboard)$/i.test(k || '')) continue;
    if (c?.isPremier || k === 'Commander') cmd.push(`${n} ${name}`);
    else main.set(name, (main.get(name) || 0) + n);
  }
  const deck = [...main].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([name, n]) => `${n} ${name}`);
  const count = cmd.length + [...main.values()].reduce((x, y) => x + y, 0);
  return { t: `Commander\n${cmd.join('\n')}\n\nDeck\n${deck.join('\n')}`, count, cmd: cmd.length };
}

const next = [];
let failed = 0;
for (const w of WANTED) {
  try {
    const r = await fetch(`https://archidekt.com/api/decks/${w.id}/`, {
      headers: { accept: 'application/json', 'user-agent': 'MTG-playtester (github.com/mi3kk1/MTG-playtester)' },
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json(), l = decklist(j);
    if (l.count < 40 || !l.cmd) throw new Error(`incomplete: ${l.count} cards, ${l.cmd} Commander`);
    next.push({ id: w.id, name: w.name, owner: w.owner, updated: String(j.updatedAt || '').slice(0, 10), t: l.t });
    console.log(`${l.count === 100 ? 'ok     ' : 'CHECK  '} ${w.name}: ${l.count} cards`);
  } catch (e) {
    failed++;
    if (previous.has(w.id)) next.push(previous.get(w.id));
    console.log(`ERROR   ${w.name} (${w.id}): ${e.message}`);
  }
  await new Promise(r => setTimeout(r, 2000)); // go easy on Archidekt
}
if (failed === WANTED.length) { console.error('No deck could be reached, decks.json stays unchanged.'); process.exit(1); }
const stand = new Date().toISOString().slice(0, 16);
const same = JSON.stringify(next) === JSON.stringify(old.decks), days = (Date.now() - Date.parse(old.stand || 0)) / 864e5;
if (same && days < 7) console.log('No changes.');
else { writeFileSync(TARGET, JSON.stringify({ stand, decks: next }, null, 1) + '\n'); console.log(same ? 'Only the date was renewed.' : 'decks.json updated.'); }
