#!/usr/bin/env node
/* test_deckrules.js — HALL-CARDS-1 stage 0: the shared deck rules (src/deckrules.js) answer EXACTLY as the Forge's
   validateDeck did before the move. A FROZEN copy of that function (quoted from main a919839, index.html 7832–7849;
   its one storage read replaced by a parameter) is run against the new one over every reason in all four factions,
   randomised decks and varied owned sets; {valid, reason} must be byte-equal on every input.
   Planted bugs (each must make the equality fail): a swapped check order, a changed reason string, a dropped
   composition type. The dropped type is `hero`: dropping `artifact` changes NO answer, because with exactly 22 cards
   a wrong artifact count always makes an earlier type wrong first ("a deck needs exactly 2 artifacts" is unreachable
   in the old function too — S3b proves it on the corpus).
   Also pinned: the inlined block in index.html IS src/deckrules.js, the wrapper calls it, and the rule sentence
   (owner ruling 5 of 2 Dec 2026) stands in docs/BATTLE_WIRE_DESIGN_v1.md.
   Run: node src/test_deckrules.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const E = require('./engine.js');
const DECKS = E.DECKS;
const FACTIONS = ['devas', 'asuras', 'vanaras', 'nagas'];
const SRC = fs.readFileSync(path.join(__dirname, 'deckrules.js'), 'utf8');

let pass = 0, fail = 0;
function ok(name, cond, detail) { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✖ ' + name + (detail ? '  [' + detail + ']' : '')); } }

// ── THE FROZEN COPY (main a919839, index.html validateDeck). Verbatim except `ownedIds` stands in for the
//    readHandedWaveOwned() read: `const wo = readHandedWaveOwned(); const ownedSet = new Set(wo ? wo.cards : []);`
function frozenValidateDeck(faction, ids, ownedIds){
  if(!Array.isArray(ids) || ids.length!==22) return { valid:false, reason:'a deck needs exactly 22 cards' };            // (a)
  if(new Set(ids).size!==ids.length)          return { valid:false, reason:'a card is listed twice' };                 // (b)
  const src = DECKS[faction];
  if(!src) return { valid:false, reason:'unknown faction' };
  const byId = {}; for(const c of src) byId[c.id]=c;
  for(const id of ids){ if(!byId[id]) return { valid:false, reason:'a card does not belong to this faction' }; }       // (c) faction-pure + real
  const need = { hero:3, unit:12, astra:3, mantra:2, artifact:2 };                                                     // (d) composition EXACT vs c.t
  const got  = { hero:0, unit:0, astra:0, mantra:0, artifact:0 };
  for(const id of ids){ got[byId[id].t]++; }
  const plural = { hero:'heroes', unit:'units', astra:'astras', mantra:'mantras', artifact:'artifacts' };
  for(const t of ['hero','unit','astra','mantra','artifact']){
    if(got[t]!==need[t]) return { valid:false, reason:`a deck needs exactly ${need[t]} ${plural[t]}` };
  }
  const ownedSet = new Set(ownedIds || []);                                                                            // (e) wave ids must be owned NOW; launch exempt
  for(const id of ids){ if(byId[id].wave && !ownedSet.has(id)) return { valid:false, reason:'a card in this deck was sold' }; }
  return { valid:true };
}

function load(src) {   // a fresh module instance from source text (the real file, or a planted-bug copy)
  const m = { exports: {} };
  vm.runInNewContext(src, { module: m, Set: Set, Array: Array }, { filename: 'deckrules.js' });
  return m.exports;
}

// ── the corpus: every reason in all four factions, then randomised decks and owned sets (a fixed-seed PRNG) ──
function prng(seed) { let s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = prng(20261205);
const pick = (a) => a[Math.floor(R() * a.length)];
function shuffled(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function launchIds(f) { return DECKS[f].filter(c => !c.wave).map(c => c.id); }
function waveIds(f) { return DECKS[f].filter(c => c.wave).map(c => c.id); }
function ofType(f, t, wave) { return DECKS[f].filter(c => c.t === t && !!c.wave === wave).map(c => c.id); }
// a composition-exact deck that takes `nWave` wave cards (swapping like for like by type)
function legalDeck(f, nWave) {
  const ids = launchIds(f).slice();
  const waves = shuffled(waveIds(f));
  let swapped = 0;
  for (const w of waves) {
    if (swapped >= nWave) break;
    const t = DECKS[f].find(c => c.id === w).t;
    const i = ids.findIndex(id => { const d = DECKS[f].find(c => c.id === id); return d.t === t && !d.wave; });
    if (i < 0) continue;
    ids[i] = w; swapped++;
  }
  return shuffled(ids);
}

const cases = [];   // [label, faction, ids, ownedIds]
for (const f of FACTIONS) {
  const base = launchIds(f), other = FACTIONS.find(x => x !== f);
  cases.push(['valid launch 22', f, base, []]);
  cases.push(['size 21', f, base.slice(0, 21), []]);
  cases.push(['size 23', f, base.concat([waveIds(f)[0]]), []]);
  cases.push(['size 0', f, [], []]);
  cases.push(['not an array', f, 'deck', []]);
  cases.push(['null ids', f, null, []]);
  cases.push(['duplicate', f, base.slice(0, 21).concat([base[0]]), []]);
  cases.push(['not in faction', f, base.slice(0, 21).concat([launchIds(other)[0]]), []]);
  cases.push(['unreal id', f, base.slice(0, 21).concat(['no-such-card']), []]);
  for (const t of ['hero', 'unit', 'astra', 'mantra', 'artifact']) {
    // too few of type t: swap one t (launch) for a wave card of another type that the deck lacks
    const ids = base.slice(), i = ids.findIndex(id => DECKS[f].find(c => c.id === id).t === t);
    const otherType = ['hero', 'unit', 'astra', 'mantra', 'artifact'].find(x => x !== t && ofType(f, x, true).length);
    ids[i] = ofType(f, otherType, true)[0];
    cases.push(['composition (' + t + ' short)', f, ids, waveIds(f)]);
  }
  const w = legalDeck(f, 4);
  const inDeckWave = w.filter(id => DECKS[f].find(c => c.id === id).wave);
  cases.push(['wave deck, all owned', f, w, inDeckWave]);
  cases.push(['wave deck, none owned', f, w, []]);
  cases.push(['wave deck, one missing', f, w, inDeckWave.slice(1)]);
  cases.push(['wave deck, owned are other factions', f, w, waveIds(other)]);
  cases.push(['wave deck, every wave owned', f, w, waveIds(f)]);
}
cases.push(['unknown faction', 'rishis', launchIds('devas'), []]);
cases.push(['empty faction name', '', launchIds('devas'), []]);
// randomised: legal decks with 0..22 wave cards, then broken on purpose half the time; random owned sets
for (let n = 0; n < 4000; n++) {
  const f = pick(FACTIONS);
  let ids = legalDeck(f, Math.floor(R() * 12));
  const r = R();
  if (r < 0.10) ids = ids.slice(0, 22 - 1 - Math.floor(R() * 3));
  else if (r < 0.18) ids = ids.concat([pick(DECKS[f]).id]);
  else if (r < 0.26) { ids = ids.slice(); ids[Math.floor(R() * 22)] = ids[Math.floor(R() * 22)]; }
  else if (r < 0.34) { ids = ids.slice(); ids[Math.floor(R() * 22)] = pick(DECKS[pick(FACTIONS.filter(x => x !== f))]).id; }
  else if (r < 0.50) { ids = shuffled(DECKS[f].map(c => c.id)).slice(0, 22); }   // random 22 of the 44: composition usually off
  const owned = waveIds(f).filter(() => R() < 0.5).concat(R() < 0.3 ? waveIds(pick(FACTIONS)) : []);
  cases.push(['random', f, ids, owned]);
}

function compare(rules) {
  const bad = [], seenReasons = new Set(), codeOf = {};
  let codeConflict = null;
  for (const [label, f, ids, owned] of cases) {
    const a = frozenValidateDeck(f, ids, owned);
    const b = rules.validate(DECKS, f, ids, new Set(owned));
    const bb = b.valid ? { valid: true } : { valid: false, reason: b.reason };
    if (JSON.stringify(a) !== JSON.stringify(bb)) bad.push(label + ' ' + f + ': ' + JSON.stringify(a) + ' vs ' + JSON.stringify(bb));
    if (!a.valid) { seenReasons.add(a.reason); if (b.code) { if (codeOf[a.reason] && codeOf[a.reason] !== b.code) codeConflict = a.reason; codeOf[a.reason] = b.code; } }
  }
  return { bad, seenReasons, codeOf, codeConflict };
}

const args = process.argv.slice(2);
const MUTANTS = [
  ['swapped check order (ownership before composition)', (s) => {
    const own = "  const owned = ownedSet instanceof Set ? ownedSet : new Set();";
    const i = s.indexOf("  const got = { hero:0"), j = s.indexOf(own), k = s.indexOf("  return { valid:true };");
    return s.slice(0, i) + s.slice(j, k) + s.slice(i, j) + s.slice(k);
  }],
  ['changed reason string', (s) => s.replace("'a card in this deck was sold'", "'a card in this deck is not yours'")],
  ['dropped composition type (hero)', (s) => s.replace("const ORDER  = ['hero','unit','astra','mantra','artifact'];", "const ORDER  = ['unit','astra','mantra','artifact'];")],
];

console.log('── HALL-CARDS-1 stage 0 · the shared deck rules · ' + cases.length + ' decks ──');
const real = load(SRC);
const r0 = compare(real);
ok('S1 · src/deckrules.js loads as a module and exports validate(DECKS, faction, ids, ownedSet)', typeof real.validate === 'function' && real.validate.length === 4);
ok('S2 · byte-equal {valid, reason} with the frozen validateDeck on all ' + cases.length + ' decks', r0.bad.length === 0, r0.bad.slice(0, 3).join(' | '));
const expectReasons = ['a deck needs exactly 22 cards', 'a card is listed twice', 'unknown faction', 'a card does not belong to this faction',
  'a deck needs exactly 3 heroes', 'a deck needs exactly 12 units', 'a deck needs exactly 3 astras', 'a deck needs exactly 2 mantras', 'a card in this deck was sold'];
ok('S3 · the corpus reaches every one of the 9 reachable reasons', expectReasons.every(x => r0.seenReasons.has(x)), expectReasons.filter(x => !r0.seenReasons.has(x)).join(', '));
for (const f of FACTIONS) {
  const fr = new Set();
  for (const [, cf, ids, owned] of cases) if (cf === f) { const a = frozenValidateDeck(f, ids, owned); fr.add(a.valid ? 'valid' : a.reason); }
  ok('S4 · ' + f + ': every faction-level reason and a valid answer are exercised', ['valid'].concat(expectReasons.filter(x => x !== 'unknown faction')).every(x => fr.has(x)));
}
ok('S3b · "a deck needs exactly 2 artifacts" is unreachable in BOTH functions (22 cards: a wrong artifact count makes an earlier type wrong first)',
  !r0.seenReasons.has('a deck needs exactly 2 artifacts') && (function () {
    // exhaustive over the composition counts: any (h,u,a,m,x) summing to 22 with h,u,a,m exact forces x = 2
    for (let h = 0; h <= 22; h++) for (let u = 0; u + h <= 22; u++) for (let a = 0; a + u + h <= 22; a++) for (let m = 0; m + a + u + h <= 22; m++) {
      const x = 22 - h - u - a - m; if (h === 3 && u === 12 && a === 3 && m === 2 && x !== 2) return false; }
    return true; })());
ok('S5 · every reason carries exactly one machine code', r0.codeConflict === null && expectReasons.every(x => typeof r0.codeOf[x] === 'string'), r0.codeConflict || JSON.stringify(r0.codeOf));
ok('S6 · launch cards need no ownership; a wave card not owned is refused, owned is allowed',
  real.validate(DECKS, 'devas', launchIds('devas'), new Set()).valid === true
  && real.validate(DECKS, 'devas', legalDeck('devas', 3), new Set()).code === 'not-owned'
  && (function () { const d = legalDeck('devas', 3); return real.validate(DECKS, 'devas', d, new Set(d)).valid === true; })());
ok('S7 · a missing or non-Set owned set is treated as owning nothing (never a throw)',
  (function () { try { const d = legalDeck('nagas', 2); return real.validate(DECKS, 'nagas', d, undefined).code === 'not-owned' && real.validate(DECKS, 'nagas', d, ['x']).code === 'not-owned'; } catch (e) { return false; } })());
ok('S8 · pure: the same input twice gives the same answer, and the input arrays and sets are untouched',
  (function () { const d = legalDeck('asuras', 5), copy = d.slice(), s = new Set(d.slice(0, 3)); const a = JSON.stringify(real.validate(DECKS, 'asuras', d, s)); const b = JSON.stringify(real.validate(DECKS, 'asuras', d, s)); return a === b && JSON.stringify(d) === JSON.stringify(copy) && s.size === 3; })());
ok('S9 · no storage, no window, no Math.random in src/deckrules.js', !/localStorage|sessionStorage|document\.|Math\.random|readHanded/.test(SRC));

// the inlined copy and the wrapper
const HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const ds = HTML.indexOf('<!-- DECKRULES:START'), de = HTML.indexOf('<!-- DECKRULES:END -->');
const block = ds >= 0 && de > ds ? HTML.slice(HTML.indexOf('-->', ds) + 3, de) : '';
ok('S10 · index.html carries src/deckrules.js inlined between the DECKRULES markers, byte for byte (node src/build.js)', block === '\n<script>\n' + SRC.replace(/\s+$/, '') + '\n</script>\n');
ok('S11 · validateDeck is the two-line wrapper over DeckRules.validate (callers unchanged)',
  /function validateDeck\(faction, ids\)\{[^\n]*\n  const wo = readHandedWaveOwned\(\); return DeckRules\.validate\(DECKS, faction, ids, new Set\(wo \? wo\.cards : \[\]\)\);\n\}/.test(HTML)
  && (HTML.match(/validateDeck\(/g) || []).length === (HTML.match(/function validateDeck\(/g) || []).length + 3);

// the rule (owner ruling 5 of 2 Dec 2026)
const RULE = 'Only wave cards bought from the Store or the card sale can be put in a deck. Cards earned in the game stay on hold.';
ok('S12 · docs/BATTLE_WIRE_DESIGN_v1.md states the rule verbatim (N5 lifted for bought cards)', fs.readFileSync(path.join(ROOT, 'docs', 'BATTLE_WIRE_DESIGN_v1.md'), 'utf8').indexOf(RULE) >= 0);

// planted bugs: each must break the equality
for (const [name, mut] of MUTANTS) {
  const src = mut(SRC);
  let bit;
  if (src === SRC) bit = false; else { try { bit = compare(load(src)).bad.length > 0; } catch (e) { bit = true; } }
  ok('M · planted bug "' + name + '" is caught by S2', bit);
}

console.log('\n' + (fail ? '✖ ' + fail + ' FAILED, ' : '') + pass + ' passed');
process.exit(fail ? 1 : 0);
