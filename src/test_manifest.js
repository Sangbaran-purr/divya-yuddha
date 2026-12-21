#!/usr/bin/env node
'use strict';
// src/test_manifest.js — EXPORT-1/3: the premium effects in the live game (Vajra, Sudarshana Chakra, Pashupatastra; Brahmastra from EXPORT-3;
//   Agneyastra and Nagastra from WAVE1-CLIPS-1 batch 1 — section V; Pavamana, Tamasa and Dharma Kavacha from batch 2 — section K).
//
//   node src/test_manifest.js
//
// What it proves, from the SHIPPED files (index.html, assets/manifest/, src/engine.js) — never a copy of them:
//   R · ROUTING       registry.json routes exactly the four effects (Brahmastra joined in EXPORT-3); Meghnad is absent and pinned
//   A · ASSETS        every routed manifest validates under the page's own player, atlases match their manifests, E1 holds
//   T · TIMING        the clip's impact lands on the game's OWN resolution cue at every speed, read from the beat code's
//                     own constants; no wire-clock cost
//   F · FAIL-OPEN     the shipped glue, run on a fake clock: the beats never wait, a clip that is not ready or fails at its
//                     moment hands the moment back to the classic sprite, a registry that cannot load plays every sprite
//   W · THE WIRE      no new wire message types
//   P · PINS          src/engine.js and the inlined engine unchanged; Brahmastra's sprite (now its fallback) and the Unit landing path
//                     byte-identical to the pre-export game; the inlined effect player is the exported module, verbatim
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const GAME = path.resolve(__dirname, '..'), MAN = path.join(GAME, 'assets', 'manifest');
const HTML = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const J = JSON.stringify;
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✖ ' + name + (detail ? '\n      ' + detail : '')); } };

// ── the pre-export game (c0b57ee), recorded when the export was built: these lines must never move ──
const PIN = {
  engineJs: '3613706f3b736b3e367bfc063575902037b9b05e02ed1de9422bad7ee46520b9',
  inlinedEngine: 'd70e94b34248bf85c9a3bf00724a724e0997580fdadb16f3d8bfa753d79d8791',
  sprBrahmastra: 'ca7898c5da25a7ec39b5beb28fb5196e14f111a5d69b3b812f03b41bca80166a',
  unitLanding: 'cd4ed62d5f7b67d61599a5f7d6e67c0ab9606adea88bc08d3bf5a6636e813011',
  effectPlayer: '9f1a88fcd90cd83f5613d209ea30c0f20195ce67c206d63ca3f8c52c11aa0f79',   // WAVE1-CLIPS-1 batch 3 (owner rulings, 21 Dec 2026): + the theft plate (V9 takes it out with the rest); was 5dc4047dbce2… · WAVE1-CLIPS-1 (owner rulings 2026-11-25/26): the LAB-25 player + batch 1-2's half-plate span centring + the REBUILD's board-sized plates (FINAL ruling 2; KAVACHA-ANCHOR's order on a phone) + the large-screen cap (FINAL ruling 5) + the NO-CUT ruling's whole-in-half plate on a wide board (its constant, placement and clipped draw) — V9 proves that with those lines taken out it is ad4f573c2e2f… again
  effectPlayer25: 'ad4f573c2e2f23bac1be225a42da34290f0de7b216861dba72e29f62c5bee8c7',   // EXPORT-7 (the LAB-25 player, verbatim): the afterglow role, the strike-afterglow chain and its timeline, the second-segment handoff, divider-flush halves; EXPORT-6 3b6efc548057…: the arming and empowered-drain moments, height-fit, bottom-flush halves, the ready-anchored rise; EXPORT-5 5d3ba4b04935…: the beat gate (hold · cap · beat()); EXPORT-4 0be2d7225a54…: the fitted law + the card floor; EXPORT-3 shipped 3a780fe5ec52…, EXPORT-1 30219bcb370e…
  wireTypes: ['leap', 'mulligan', 'pass', 'play', 'shield'],
  // EXPORT-2: the nine actor modules and the faction effects, as certified in the manifestation lab when the export was built
  // (recorded here, never read from the lab: nothing outside the lab may name it — its own rule G2)
  actorModules: {"boarddiff": "879fe41a315d53122fd1d9b03d7f47a5643f2e1c59e7a14bb7f9973d57957ede", "clashcontext": "eb87c50dc6cee9726445fa066aafc0a47ad3ca382cad20ba5c8cca185e6f6d94", "director": "7027e197441e3cc3b8cb9df104585eeb51300f761263b434a3403252961b51c0", "runner": "7a0b80b824ed294493d53360c2c1a93997068897394fd7b400bb5faa151ebc35", "manifest": "077314c6a55483546f06b08e83a453c174d5636366bb5079d981a2c8b3396408", "stagemath": "9d19889fc525c78e0c98309b44f3ed1deb388d59dd34aaddde1e2c755934d0c6", "dissolve": "8e4efc39f2714ca917c8b8da5095d50c58b2237280c137b05ca63ffd53a59e59", "actorstage": "f45c14306901a0fe714b35dcf4aa1785c31675c263c227e1f5c512e17b606456", "playback": "c05f13af1e9fe2d72d00f7a77fa604e201ea83364cd8a78deff685128b8f0201"},
  factionFx: '7254d128bcec6c2d433281f4daa027d81b74b022dbe13fe81ba2be3efbf310dc',
  // EXPORT-5 · THE DESIGN FREEZE: one digest over every certified file in assets/manifest (73 files — every atlas, manifest, chain, the
  // registry and the faction effects), recorded at 03b1e45. Nothing a resilience rung does may move it
  certifiedAssets: 'e0e131e84c6bc96a95e9661983e376fbd8d2a96daa3dc5044b5ddaa6d6844f60',
  // EXPORT-6 · THE CERTIFIED SET EXTENDS 73 → 77 (owner ruling "Export Vasuki Venom in live game."): the four Vasuki Venom Strike pack files,
  // byte-identical to the LAB-24 certified packs (hashes recorded here, never read from the lab — G2); the original 73 stay proven by the digest above
  certifiedAssets77: '0458d8c9a47fbff23d9c705da4765de983135f15aa1a3308dc6fca2deb0e8e9e',
  vasukiPacks: { 'effects/venomstrike_rise/atlas.webp': '785162af06d4bcd84de61660ac8a14141db6ef074d063decd582f162597fc447', 'effects/venomstrike_rise/manifest.json': '4e6cd20451e4cfbd6febb284a38b35ce8753c47ec9840b8c00a57d1b9e5e127c',
                 'effects/venomstrike_flood/atlas.webp': '79f13107684a03a0c5154138ba2798c0e8ef875ff9ee8ed425fd999bf7502cac', 'effects/venomstrike_flood/manifest.json': 'e54b298bc8d0c0c75d140551302c606f73bb4e216006c5535848550b8de71928' },
  // EXPORT-7 · THE CERTIFIED SET EXTENDS 77 → 82 (owner rulings "Export." then "Go."): Lanka Dahan's chain and its two packs, byte-identical to the
  // LAB-25 certified packs (hashes recorded here, never read from the lab — G2); the 77 and the 73 stay proven by the digests above
  certifiedAssets82: '61464fbc935158c3261856fb62a185105fa82a32044f95b943b7c86a702d5cca',
  lankaPacks: { 'effects/lankadahan/chain.json': '3b5008108ab3dfb82998d330e5cf23b3830ad11c960faae21895cb978abf2a09',
                'effects/lankadahan_fire/manifest.json': '9b4f186f112e72fa9afd9466c935a525bfade4b7e225c2e1389f9f356219d267', 'effects/lankadahan_fire/atlas.webp': 'dbf204d87c2241b139943474f06ed5307849196a9a3a0e6242c3b3ddf1875f21',
                'effects/lankadahan_gold/manifest.json': 'dc843358b241d8cdb0c7ef0252cdd81c30a228040024f08d9ba9561bf0684c70', 'effects/lankadahan_gold/atlas.webp': '06a0a8e0cfc618142e096851e3fb1df935f44625cf8461dc26b618789ca1525a' },
  // PASHU-V2 (owner rulings 2026-11-21) · Pashupatastra's pack REPLACED by the v2 clip, byte-identical to the lab's certified pack (hashes recorded
  // here, never read from the lab — G2). The 82, 77 and 73 still reproduce their digests with the v1 pair substituted back in
  certifiedAssets82p2: '5c2d4e3e91dc40b348baf66138b15972e29a9a77384a13347909b0e02b47e2c7',
  pashupataV2: { 'effects/pashupata/atlas.webp': '2c10cc2ce393b16619f39f8b1b97ba6b2949eed56e3873029d5fbee98e8136f7', 'effects/pashupata/manifest.json': '600ff83e485c4d499dd9f62d5bc0e2d7618832ab816f6bbc2e3f5e005d17dd8e' },
  // WAVE1-CLIPS-1 · THE REBUILD (owner FINAL rulings, 2026-11-25 23:29) · THE CERTIFIED SET IS 82 + 16: Agneyastra, Pavamana and Dharma Kavacha rebuilt whole and lifted, each with
  // its large-screen (x1.5) set, and the kept, unrouted Nagastra and Tamasa packs — byte-identical to the lab packs (hashes recorded here, never read from the lab — G2).
  // The 82 reproduce their digest with all sixteen out and the registry without its three routes. (Batch 1 and 2's packs and digests, 86 and 92, are retired by the rebuild.)
  // NO-CUT ruling (owner, 2026-11-26 18:04): the regenerated Nagastra and Tamasa replace the kept packs and gain their large-screen sets (twenty files); Pavamana's and
  // Kavacha's manifests gain their litBox; the 82 still reproduce their digest with all twenty out and the registry without its five routes.
  rebuildPacks: {
    'effects/agneyastra/atlas.webp': '035ed497b9ed466c76e8cde09a56923e17407e97700476260f0e08e976c8f6bc',
    'effects/agneyastra/manifest.json': '99a489cfab8829d405b673fdeb639ec788b8f3ae968465a8d59eeaf663f69981',
    'effects/agneyastra_hi/atlas.webp': '34ce9e740454b2b390f3cd20f1d90369bbd54fda9209736a74f4619ef99e015b',
    'effects/agneyastra_hi/manifest.json': 'f0a9fc0567f579bfddbfb90680d448ccd1716745b0d21edf926b20e9159bea29',
    'effects/pavamana/atlas.webp': '8f7b91b5f33e16d161929eed5c26852b19bdc88f0aa26a9a4eb8835d7ebe530d',
    'effects/pavamana/manifest.json': 'f6adafd220571cb5c1f535332c4b5f734f5b949ad10b79f31d3d02ea3b1f68e5',
    'effects/pavamana_hi/atlas.webp': 'e81069a4c4869dbd5ab5844f6092fc831f5c666e372e9ee2afc638dc623100db',
    'effects/pavamana_hi/manifest.json': 'a804a973aa0d3d8cad7cabe47962e52f2b86934ac2560a2ba646ca2fcf73ea73',
    'effects/kavacha/atlas.webp': '2eae06431d03f0684d74c1411fb996e11e95ac0db6c950fc9537bc666e5dfd41',
    'effects/kavacha/manifest.json': 'ac1d68f4c98fb92c7f2c52543b18912b297f3972d3c8319e5bf3e8fd2061d8a5',
    'effects/kavacha_hi/atlas.webp': '7e3079c71dc8a4f7f812090a9276c8b9deb8bc1f3136c1d55d98f4c0b1571c07',
    'effects/kavacha_hi/manifest.json': 'e0ea6e9efdb56e5fcb8ff1afcb09714bea7ff85459dadd3483056a745ae66537',
    'effects/nagastra/atlas.webp': 'bf9275de8e6435ec80002fc719b14d4111b4038fb8f0031e30a35a9d0308678b',
    'effects/nagastra/manifest.json': '67ecc96db05f105cc1a50f43300edc18c5f6f81f36d8e2761207ac85cf521f9a',
    'effects/nagastra_hi/atlas.webp': '6fe37c9093a5dd969c3d9b46db9a90e47e4fc09bd18157c88c82237932d5bd64',
    'effects/nagastra_hi/manifest.json': '4f12ff27c30cbc710c3abfc6be73017f06865a6293884f2a028711ac4b9868c7',
    'effects/tamasa/atlas.webp': 'ea0a45d15612884cf83ec51960949bd1da47dc97c8541014aafeb85950b7306e',
    'effects/tamasa/manifest.json': 'e1afc22b05a39356fcc09d0358973664be2804ccc57cafdebecaf19d8c55df09',
    'effects/tamasa_hi/atlas.webp': '550e7d82b8e47f0393d21b81f8ae983ca0ad593f5f765febe0c40cc64334b981',
    'effects/tamasa_hi/manifest.json': 'c3b2af4697b8d3f5572b57a4356ce5b199aa5492365b99be71be587425f1a46e',
  },

  certifiedAssets98: '98895dcaa2c5bed748abab7f5bb9775d5efb3a237bd0b27d97318abb01f76f01',   // the NO-CUT ruling (owner, 2026-11-26 18:04): 102 files — the regenerated Nagastra and Tamasa (+ their large-screen sets) and Pavamana's and Kavacha's lit boxes
  // WAVE1-CLIPS-1 · BATCH 3 (owner rulings, 21 Dec 2026) · THE CERTIFIED SET IS 102 + 8: Sanjivani Corruption's two seat clips (the bottom seat's and the top seat's, both
  // upright) and their large-screen sets — byte-identical to the lab packs (hashes recorded here, never read from the lab — G2). The 102 reproduce their digest
  // with all eight out and the registry without its sanjivani route; every earlier set the same way.
  batch3Packs: {
    'effects/sanjivani/atlas.webp': 'db5ebfe0c206f28f67564440a07599c51afbbc985525a7d7fd56e9b229da68d1',
    'effects/sanjivani/manifest.json': '3c4fb9f1efcf9e0173ed5a87d2b9e28d1a6c0708d159195c175d3628a02728a6',
    'effects/sanjivani_hi/atlas.webp': '25dbd58d7119b503efa98450fdd6d0e6ea9bc198ff128e811959f8c515b51964',
    'effects/sanjivani_hi/manifest.json': '773a056765a1cab7af925e06582afd5eef1a8703e74cded28b109f6d43b9ae7f',
    'effects/sanjivani_opp/atlas.webp': '04f2ca87b06fa8da218a04d2dbc7bcbfc5dedbae3116a6ced694a4088e9e9648',
    'effects/sanjivani_opp/manifest.json': '869d3c1a0cc444a6d658df3c34e75417267510fcfd16fb6e1b3a43228269b2fb',
    'effects/sanjivani_opp_hi/atlas.webp': 'dc03070064be4a345cd7a0326bb9533036190b75f53996206d5b1c8a44778f98',
    'effects/sanjivani_opp_hi/manifest.json': '93fd3c4f4c76f3be3e6a5733dead348d34d763420f1efb3c68141bc9dc98b315',
  },
  certifiedAssets110: '6a3512f0e15fd48bf679bc4720919e2b952779f6ddddccb4dc5a1ce4043e7436',   // batch 3 (owner rulings, 21 Dec 2026): 110 files — + Sanjivani Corruption's eight pack files and its registry route
  pashupataV1: { 'effects/pashupata/atlas.webp': '2d0b7ff6f297efb59337e8e8329a7616a2678c8149a2d6c6605b647c931b50fc', 'effects/pashupata/manifest.json': '067e9c823b3b02291c1ab85276b62a396ab0423d87563b5c2f7bb130a1c7402b' },
};
const ROUTED = ['brahmastra', 'pashupata', 'sudarshana', 'vajra'];
const lineOf = (needle) => HTML.split('\n').find((l) => l.indexOf(needle) >= 0) || null;
function fnBody(name) { const i = HTML.indexOf('function ' + name + '('); if (i < 0) return null; let d = 0; for (let k = HTML.indexOf('{', i); k < HTML.length; k++) { if (HTML[k] === '{') d++; else if (HTML[k] === '}' && !--d) return HTML.slice(i, k + 1); } return null; }
function between(a, b) { const i = HTML.indexOf(a), j = HTML.indexOf(b, i + 1); return i >= 0 && j > i ? HTML.slice(i, j) : null; }

// the page's own effect player, exactly as it ships inside index.html
const PLAYER_SRC = (() => { const s = between('/* ===== EFFECTCLIP VERBATIM BEGIN', '/* ===== EFFECTCLIP VERBATIM END ===== */'); return s ? s.slice(s.indexOf('\n') + 1) : null; })();
const EC = (() => { const m = { exports: {} }; vm.runInNewContext(PLAYER_SRC || '', { module: m, exports: m.exports, window: {}, Math, JSON, Object, Array, Promise, String, Number }); return m.exports; })();
const E = require('./engine.js');
const REG = JSON.parse(fs.readFileSync(path.join(MAN, 'registry.json'), 'utf8'));
function loadSpec(rel) {
  const p = path.join(MAN, rel), m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (m.class !== 'effect-chain') { m.__file = p; return m; }
  const clips = m.clips.map((c) => { const cp = path.join(path.dirname(p), c.manifest), cm = JSON.parse(fs.readFileSync(cp, 'utf8')); cm.__file = cp; return cm; });
  return { class: 'effect-chain', chain: m, clips, cardId: m.cardId, __file: p };
}
const clipsOf = (s) => (s.class === 'effect-chain' ? s.clips : [s]);
function webpSize(b) {
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const k = b.toString('ascii', 12, 16);
  if (k === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (k === 'VP8L') { const v = b.readUInt32LE(21); return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) }; }
  if (k === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  return null;
}

// ═══ R · ROUTING ═══
console.log('── R · the routing table (assets/manifest/registry.json) ──');
{
  const routes = REG.routes || {};
  ok('R1 · exactly twelve routes — Vajra, Sudarshana Chakra, Pashupatastra, (EXPORT-3) Brahmastra, (EXPORT-6) Vasuki Venom Strike, (EXPORT-7) Lanka Dahan, (WAVE1-CLIPS-1, rebuilt) Agneyastra, Pavamana and Dharma Kavacha, (the NO-CUT ruling, 26 Nov 2026) the regenerated Nagastra and Tamasa, and (batch 3, 21 Dec 2026) Sanjivani Corruption with its top-seat clip (' + J(Object.keys(routes).sort()) + ')', J(Object.keys(routes).sort()) === J(ROUTED.concat(['venomstrike', 'lankadahan', 'agneyastra', 'pavamana', 'kavacha', 'nagastra', 'tamasa', 'sanjivani']).sort()));
  ok('R2 · each route names the classic sprite it replaces and the beat it owns: vajra → sprVajra at the destroy, sudarshana → sprSudarshana at the passive (the bite), pashupata → sprPashupatastra and brahmastra → sprBrahmastra at the play (the cast)',
     routes.vajra && routes.vajra.replaces === 'sprVajra' && routes.vajra.moment === 'destroy' && routes.sudarshana && routes.sudarshana.replaces === 'sprSudarshana' && routes.sudarshana.moment === 'passive' &&
     routes.pashupata && routes.pashupata.replaces === 'sprPashupatastra' && routes.pashupata.moment === 'play' && routes.brahmastra && routes.brahmastra.replaces === 'sprBrahmastra' && routes.brahmastra.moment === 'play', J(routes));
  ok('R3 · MEGHNAD IS NOT ROUTED — he is the only pinned entry and has no effect folder; BRAHMASTRA IS ROUTED (EXPORT-3: its pin is reversed now that the rebuilt LAB-22 clip re-ran the template) and ships its effect folder',
     !routes.meghnad && REG.pinned && REG.pinned.meghnad && !REG.pinned.brahmastra && J(Object.keys(REG.pinned)) === J(['meghnad']) &&
     !fs.existsSync(path.join(MAN, 'effects', 'meghnad')) && fs.existsSync(path.join(MAN, 'effects', 'brahmastra', 'manifest.json')));
  const castHook = "    if(c && (isAstra || c.t==='mantra' || c.t==='artifact')) fxCast(c, ev, evs, snap);", bLine = lineOf("if(isAstra && c && c.id==='brahmastra')");
  const lines = HTML.split('\n'), hi = lines.findIndex((l) => l.indexOf(castHook) === 0);
  ok('R4 · the cast hook starts a routed clip on the play beat of an Astra — and, from WAVE1-CLIPS-1 batch 2, of a routed Mantra or Artifact — on the line immediately above Brahmastra\'s (now gated) line',
     hi >= 0 && lines[hi + 1] === bLine && /if\(!fxOwnsMoment\('brahmastra', fire\)\) fire\(\);/.test(bLine));
  const gates = { pashupata: /if\(!fxOwnsMoment\('pashupata', fire\)\) fire\(\);/.test(HTML), vajra: /if\(ev\.abilityName==='Vajra' && dp && !fxOwnsMoment\('vajra'\)\) VFX\.sprVajra\(/.test(HTML),
                  sudarshana: /if\(!fxOwnsMoment\('sudarshana'\)\) VFX\.sprSudarshana\(/.test(HTML),
                  brahmastra: /fire=\(\)=>VFX\.sprBrahmastra\(r\.left\+r\.width\/2, r\.top\+r\.height\*0\.5, r\.width\*1\.04\); if\(!fxOwnsMoment\('brahmastra', fire\)\) fire\(\);/.test(HTML) };
  const bare = { vajra: (HTML.match(/VFX\.sprVajra\(/g) || []).length, sudarshana: (HTML.match(/VFX\.sprSudarshana\(/g) || []).length, brahmastra: (HTML.match(/VFX\.sprBrahmastra\(/g) || []).length };
  ok('R5 · each routed card\'s classic sprite is still called at its own moment, behind the clip\'s ownership test — and only there (sprVajra ' + bare.vajra + ' call site, sprSudarshana ' + bare.sudarshana + ', sprBrahmastra ' + bare.brahmastra + ')',
     Object.values(gates).every(Boolean) && bare.vajra === 1 && bare.sudarshana === 1 && bare.brahmastra === 1, J({ gates, bare }));
  ok('R6 · skipping the choreography (tap, backgrounding, the watchdog) and starting a new match both stand the clip down',
     /revealAllMaterializingHeroes\(\); \}catch\(e\)\{\} try\{ fxSkip\(\); \}catch\(e\)\{\} \}/.test(HTML) && /function resetChoreo\(\)\{ try\{ fxSkip\(\); \}catch\(e\)\{\}/.test(HTML));
  ok('R7 · the effect-clip canvas sits in the field at z6 with the flash moved to z7 (the GPU layer #vfxgpu shares z6; all below the choreography lock at z64)',
     /<canvas id="vfxcanvas"><\/canvas>\n    <canvas id="effectclip"><\/canvas>/.test(HTML) && /#effectclip\{ position:absolute; inset:0; z-index:6; pointer-events:none;/.test(HTML) && /#vfxflash\{ position:absolute; inset:0; z-index:7;/.test(HTML));
}

// ═══ A · ASSETS ═══
console.log('\n── A · the shipped assets validate under the page\'s own player ──');
const SPECS = {}, ALLFILES = [];
{
  const bad = [];
  for (const id of ROUTED) {
    try { const s = loadSpec(REG.routes[id].spec); SPECS[id] = s;
      const v = s.class === 'effect-chain' ? EC.validateChain(s.chain, s.clips) : EC.validate(s);
      if (!v.ok) bad.push(id + ': ' + v.errors.join('; ')); } catch (e) { bad.push(id + ': ' + e.message); }
  }
  ok('A1 · every routed spec loads and validates (' + ROUTED.map((id) => id + (SPECS[id] && SPECS[id].class === 'effect-chain' ? ' — a chain of ' + SPECS[id].clips.length : '')).join(', ') + ')', bad.length === 0, bad.join(' | '));
  const rows = [];
  for (const id of ROUTED) for (const m of clipsOf(SPECS[id] || { class: '', clips: [] })) {
    const ap = path.join(path.dirname(m.__file), m.atlas), exists = fs.existsSync(ap), px = exists ? webpSize(fs.readFileSync(ap)) : null;
    rows.push({ clip: path.basename(path.dirname(m.__file)), exists, px, want: m.atlasSize, bytes: m.atlasSize.w * m.atlasSize.h * 4, file: exists ? fs.statSync(ap).size : 0 });
  }
  ok('A2 · every atlas is present and decodes to exactly the size its manifest records (' + rows.map((r) => r.clip + ' ' + (r.px ? r.px.w + '×' + r.px.h : '?')).join(', ') + ')',
     rows.length === 5 && rows.every((r) => r.exists && r.px && r.px.w === r.want.w && r.px.h === r.want.h), J(rows));
  ok('A3 · E1: each clip decodes under the effect layer\'s cap of ' + (EC.E1.capBytes / 1048576).toFixed(2) + ' MB (' + rows.map((r) => r.clip + ' ' + (r.bytes / 1048576).toFixed(2)).join(', ') + ' MB) and the player holds one clip decoded at a time',
     rows.every((r) => r.bytes <= EC.E1.capBytes) && EC.E1.oneAtATime === true);
  const all = [], walk = (d) => fs.readdirSync(d).forEach((n) => { const q = path.join(d, n); if (fs.statSync(q).isDirectory()) walk(q); else all.push(path.relative(MAN, q)); });
  walk(MAN);
  const fxFiles = all.filter((f) => f.indexOf('effects/') === 0).sort();
  ok('A4 · assets/manifest/effects holds exactly the two chains and the twenty-three clips (WAVE1-CLIPS-1: + Agneyastra, Pavamana, Dharma Kavacha, the regenerated Nagastra and Tamasa, and their large-screen sets; batch 3: + Sanjivani Corruption\'s two seat clips and their large-screen sets) (' + fxFiles.length + ' files, ' + (rows.reduce((a, r) => a + r.file, 0) / 1048576).toFixed(2) + ' MB of atlas) — the actors (EXPORT-2) are inventoried in H3',
     J(fxFiles) === J(['effects/agneyastra/atlas.webp', 'effects/agneyastra/manifest.json', 'effects/agneyastra_hi/atlas.webp', 'effects/agneyastra_hi/manifest.json', 'effects/brahmastra/atlas.webp', 'effects/brahmastra/manifest.json', 'effects/kavacha/atlas.webp', 'effects/kavacha/manifest.json', 'effects/kavacha_hi/atlas.webp', 'effects/kavacha_hi/manifest.json', 'effects/lankadahan/chain.json', 'effects/lankadahan_fire/atlas.webp', 'effects/lankadahan_fire/manifest.json', 'effects/lankadahan_gold/atlas.webp', 'effects/lankadahan_gold/manifest.json', 'effects/nagastra/atlas.webp', 'effects/nagastra/manifest.json', 'effects/nagastra_hi/atlas.webp', 'effects/nagastra_hi/manifest.json', 'effects/pashupata/atlas.webp', 'effects/pashupata/manifest.json', 'effects/pavamana/atlas.webp', 'effects/pavamana/manifest.json', 'effects/pavamana_hi/atlas.webp', 'effects/pavamana_hi/manifest.json', 'effects/sanjivani/atlas.webp', 'effects/sanjivani/manifest.json', 'effects/sanjivani_hi/atlas.webp', 'effects/sanjivani_hi/manifest.json', 'effects/sanjivani_opp/atlas.webp', 'effects/sanjivani_opp/manifest.json', 'effects/sanjivani_opp_hi/atlas.webp', 'effects/sanjivani_opp_hi/manifest.json', 'effects/sudarshana/chain.json', 'effects/sudarshana_invoke/atlas.webp', 'effects/sudarshana_invoke/manifest.json',
                       'effects/sudarshana_strike/atlas.webp', 'effects/sudarshana_strike/manifest.json', 'effects/tamasa/atlas.webp', 'effects/tamasa/manifest.json', 'effects/tamasa_hi/atlas.webp', 'effects/tamasa_hi/manifest.json', 'effects/vajra/atlas.webp', 'effects/vajra/manifest.json',
                       'effects/venomstrike_flood/atlas.webp', 'effects/venomstrike_flood/manifest.json', 'effects/venomstrike_rise/atlas.webp', 'effects/venomstrike_rise/manifest.json']), J(fxFiles));   /* EXPORT-6: + Vasuki Venom Strike's rise and flood; EXPORT-7: + Lanka Dahan's chain, fire and gold */
  ALLFILES.push(...all);
}

// ═══ T · TIMING — the impact lands on the game's own cue ═══
console.log('\n── T · the impact lands on the game\'s own resolution cue, at every speed ──');
// the beat code's own numbers, read from the page
const BEAT = (() => {
  const hold0 = +(/let hold=(\d+), hitStop=0;/.exec(HTML) || [])[1];
  const spec = /if\(tier==='spectacle'\)\{ hold \+= heroServed \? (\d+) : (\d+); hitStop=(\d+);/.exec(HTML) || [];
  const legacy = /const LEGACY_VFX = (true|false);/.exec(HTML), choreo = +(/const CHOREO_SPEED = ([\d.]+);/.exec(HTML) || [])[1];
  const speeds = (/const SPEEDS=\{ relaxed:([\d.]+), normal:([\d.]+), fast:([\d.]+) \};/.exec(HTML) || []).slice(1).map(Number);
  const flight = +(/VFX\.sprSudarshana\(dp\.cx, dp\.rect\.top\+dp\.rect\.height\/2, dp\.rect\.width, fx, fy, (\d+)\);[^\n]*\n\s*await cDelay\((\d+)\);/.exec(HTML) || [])[2];
  const heroServed = legacy && legacy[1] === 'true';   // the GPU hero moment only runs behind LEGACY_VFX
  return { hitStop: +spec[3], hold: hold0 + (heroServed ? +spec[1] : +spec[2]), choreo, speeds: { relaxed: speeds[0], normal: speeds[1], fast: speeds[2] }, flight, legacy: legacy && legacy[1] };
})();
ok('T1 · the game\'s beat constants read from the page: a spectacle cast is a ' + BEAT.hitStop + ' ms hit-stop + a ' + BEAT.hold + ' ms hold (LEGACY_VFX ' + BEAT.legacy + ' → no GPU hero moment), the disc flies ' + BEAT.flight + ' ms, CHOREO_SPEED ' + BEAT.choreo + ', speeds ' + J(BEAT.speeds) + ' — and every routed contract carries exactly those numbers',
   BEAT.hitStop === 110 && BEAT.hold === 1000 && BEAT.flight === 380 && BEAT.choreo === 1.3 &&
   ROUTED.every((id) => { const k = SPECS[id].class === 'effect-chain' ? SPECS[id].chain.contract : SPECS[id].contract; return k.castHitStopMs === BEAT.hitStop && k.castHoldMs === BEAT.hold && (id === 'sudarshana' ? k.flightMs === BEAT.flight : !k.flightMs); }), J(BEAT));
// a real cast of each, through the engine
function cast(which) {
  const deva = ['Yama', 'Marut', 'Chandra Dev', 'Gandharva', 'Deva Soldier', 'Kubera', 'Urvashi', 'Brihaspati', 'Narada', 'Vishwakarma', 'Indra'];
  const asura = ['Kumbhakarna', 'Mahabali', 'Ravana', 'Vibhishana', 'Kalanemi', 'Narakasura', 'Bana Asura', 'Maricha', 'Tataka', 'Hiranyakashipu', 'Meghnad'];
  const setups = {
    vajra: { mine: ['Vajra'].concat(deva), theirs: asura, fac: ['devas', 'asuras'], lay: [[1, 'Kumbhakarna']], card: 'Vajra' },
    sudarshana: { mine: ['Sudarshana Chakra'].concat(deva), theirs: asura, fac: ['devas', 'asuras'], lay: [[1, 'Mahabali']], card: 'Sudarshana Chakra' },
    pashupata: { mine: ['Pashupatastra'].concat(asura), theirs: deva, fac: ['asuras', 'devas'], lay: [[1, 'Yama'], [0, 'Kumbhakarna'], [1, 'Marut']], card: 'Pashupatastra' },
    brahmastra: { mine: ['Brahmastra'].concat(deva), theirs: asura, fac: ['devas', 'asuras'], lay: [[1, 'Kumbhakarna'], [0, 'Yama'], [1, 'Ravana']], card: 'Brahmastra' },
  }, S = setups[which];
  for (let seed = 1; seed < 500; seed++) {
    let x = seed; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const g = E.newGame({ rng, realm: 'mrityulok', p0Faction: S.fac[0], p1Faction: S.fac[1], scenario: { p0Deck: S.mine.slice(0, 12), p1Deck: S.theirs.slice(0, 12), p0Hand: S.mine.slice(0, 10), p1Hand: S.theirs.slice(0, 10), mulligan: 0 } });
    if (g.turn !== S.lay[0][0]) continue;
    let okLay = true; for (const [s, n] of S.lay) { if (g.turn !== s) { okLay = false; break; } const i = g.players[s].hand.findIndex((c) => c.n === n); if (i < 0) { okLay = false; break; } E.playCard(g, s, i); }
    if (!okLay || g.turn !== 0) continue;
    const h = g.players[0].hand.findIndex((c) => c.n === S.card); if (E.playableIndices(g, 0).indexOf(h) < 0) continue;
    const e0 = g.events.length; E.playCard(g, 0, h); return { events: g.events.slice(e0), casterSeat: 0 };
  }
  return null;
}
const BATCH = {}; for (const id of ROUTED) BATCH[id] = cast(id);
ok('T2 · a real cast of each, through the engine: ' + ROUTED.map((id) => id + ' → ' + (BATCH[id] ? BATCH[id].events.map((e) => e.type).join('+') : 'NO BOARD')).join(' · '), ROUTED.every((id) => BATCH[id] && BATCH[id].events[0].type === 'play'));
const T = [];
for (const id of ROUTED) for (const sp of ['relaxed', 'normal', 'fast']) {
  const vfxT = BEAT.speeds[sp] * BEAT.choreo, p = EC.plan(BATCH[id], SPECS[id], { mode: 'full', choreoSpeed: vfxT, casterSeat: 0 });
  const gameCue = (BEAT.hitStop + BEAT.hold + (id === 'sudarshana' ? BEAT.flight : 0)) * vfxT;   // the moment the destroy / damage / bite beat fires
  T.push({ id, sp, clip: p.clip, impact: +p.timeline.impactAt.toFixed(2), gameCue: +gameCue.toFixed(2), cost: p.timeline.waitCostMs, start: +(p.timeline.clipStart != null ? p.timeline.clipStart : p.timeline.invokeStart).toFixed(1) });
}
ok('T3 · THE IMPACT IS THE GAME\'S CUE: at Relaxed, Normal and Fast the clip\'s planned impact equals the moment the game\'s own beat fires — ' + T.filter((x) => x.sp === 'normal').map((x) => x.id + ' ' + x.impact + ' ms').join(', ') + ' at Normal; ' + T.filter((x) => x.sp === 'fast').map((x) => x.id + ' ' + x.impact).join(', ') + ' at Fast',
   T.every((x) => x.clip && Math.abs(x.impact - x.gameCue) < 0.01), J(T));
ok('T4 · 0 ms OF WIRE CLOCK: every clip starts after the cast (' + T.filter((x) => x.sp === 'fast').map((x) => x.id + ' ' + x.start + ' ms').join(', ') + ' at Fast), so no beat ever waits on it',
   T.every((x) => x.cost === 0 && x.start >= 0), J(T.map((x) => [x.id, x.sp, x.start, x.cost])));

// ═══ F · FAIL-OPEN — the shipped glue on a fake clock ═══
console.log('\n── F · fail-open falls back to yesterday\'s game, never to absence ──');
const GLUE = between('/* ══ EXPORT-1 — THE PREMIUM EFFECTS', 'function runAction(mutate, opts={}){');
function sandbox(o) {
  o = o || {};
  let now = 1000; const logs = [], warns = [], files = {}, fetched = [];
  const rect = o.fieldRect || { left: 0, top: 0, width: 355, height: 420, right: 355, bottom: 420 };
  const veil = { style: { opacity: '0' } };   // WAVE1-CLIPS-1 FINAL ruling 4: #fxveil
  const el = { getBoundingClientRect: () => rect, width: 0, height: 0, getContext: () => ({ setTransform() {}, clearRect() {}, drawImage() {}, globalCompositeOperation: 'source-over', globalAlpha: 1, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(4) }), putImageData() {} }) };
  const abs = (u) => new URL(u, 'https://game.test/index.html');
  const read = (u) => { const rel = decodeURIComponent(abs(u).pathname).replace(/^\//, ''); const p = path.join(GAME, rel); return fs.existsSync(p) ? p : null; };
  const ctx = {
    console: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => warns.push(a.join(' ')), error: (...a) => warns.push(a.join(' ')) },
    location: { href: 'https://game.test/index.html' }, URL, Blob, Promise, Math, JSON, Object, Array, Date, String, Number, Error, setTimeout,
    performance: { now: () => now }, requestAnimationFrame: () => 1, devicePixelRatio: 2,
    fetch: (u) => { const rel0 = decodeURIComponent(abs(u).pathname).replace(/^\//, ''); fetched.push([rel0, now]);
      if (o.fetch404 || (o.fetchFail && o.fetchFail(rel0))) return Promise.resolve({ ok: false, status: 404 });
      const rel = abs(u).pathname; if (o.hold && o.hold(rel)) return new Promise(() => {});
      const p = read(u); if (!p) return Promise.resolve({ ok: false, status: 404 });
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, 'utf8'))), blob: () => Promise.resolve(new Blob([fs.readFileSync(p)])) }); },
    createImageBitmap: (b) => (o.decodeFails === true || (typeof o.decodeFails === 'function' && o.decodeFails())) ? Promise.reject(new Error('decode refused')) : (o.decodeGate ? o.decodeGate.then(() => ({ width: 64, height: 32, close() {} })) : Promise.resolve({ width: 64, height: 32, close() {} })),
    Image: function () { const im = this; setTimeout(() => { if (im.onerror) im.onerror(); }, 0); },
    document: { createElement: () => el, querySelectorAll: () => [], querySelector: (sel) => o.halves && o.halves[sel] ? Object.assign({}, el, { getBoundingClientRect: () => o.halves[sel] }) : o.halfRect ? Object.assign({}, el, { getBoundingClientRect: () => o.halfRect }) : el },
    $: (id) => (id === 'fxveil' ? veil : el), EffectClip: EC, G: { players: [{ hand: [] }, { hand: [] }] }, BLog: { fx: null },
    posOf: () => ({ cx: 120, top: 60, rect: { top: 40, height: 90, width: 64, left: 88 } }), halfSel: (s) => s ? '.half.opp' : '.half.me',
    ownerPiOfUid: (u) => (o.ownerPi ? o.ownerPi(u) : 0), playSeatOf: (u) => (o.ownerPi ? o.ownerPi(u) : 0), actionActorSeat: null, ME: 0, reducedMotion: () => !!o.reduced, vfxT: () => 1.3, choreoSkip: false,
  };
  ctx.window = ctx; ctx.URL.createObjectURL = ctx.URL.createObjectURL || (() => 'blob:x'); ctx.URL.revokeObjectURL = ctx.URL.revokeObjectURL || (() => {});
  vm.createContext(ctx);
  vm.runInContext(GLUE + '\n;globalThis.__fx = { fxVeil, fxVeilOff, fxHiPick, fxWideBoard, fxSpec, fxImpactWait, FX, fxBoot, fxPrefetch, fxPrefetchHands, fxReady, fxCast, fxOwnsMoment, fxOnError, fxSkip, fxClips, fxAtlasUrl, fxBeatFrom, fxLoadAtlas, ASSET_RETRY, fxRoute, VS, vsNoteCasts, vsStriker, vsDrainPick, fxVenomDrain, fxCastDrain, fxGlow, fxSeatFromTarget, fxChainLive, fxLankaBurn };', ctx);
  return { ctx, veil, fx: ctx.__fx, logs, warns, fetched, advance: (ms) => { now += ms; }, get now() { return now; }, tick: (ms) => { now += ms; if (ctx.__fx.FX.player && ctx.__fx.FX.run) ctx.__fx.FX.player.frame(now); } };
}
const flush = () => new Promise((r) => setTimeout(r, 5));
// a hang is a failure, loudly: the whole suite must finish (a manifestation that waits forever would otherwise just never end)
setTimeout(() => { console.log('✖ THE SUITE HUNG past 180 s — something awaited forever (' + pass + ' passed so far, ' + fail + ' failed)'); process.exit(1); }, 180000).unref();
const castEv = (id) => BATCH[id].events;
const card = (id) => ({ id, n: id, t: 'astra' });
(async () => {
  // F1 · no registry → every card plays its sprite
  { const S = sandbox({ fetch404: true }); const r = await S.fx.fxBoot(); await flush();
    const runs = ROUTED.map((id) => S.fx.fxCast(card(id), castEv(id)[0], castEv(id), {}));
    ok('F1 · NO REGISTRY (a 404, an offline copy, a page not given the assets): the routes stay empty, every cast returns null and every card plays its classic sprite — and a missing registry is silent (0 warnings, 0 console.log)',
       r === null && S.fx.FX.routes === null && runs.every((x) => x === null) && S.warns.length === 0 && S.logs.length === 0, J({ r, warns: S.warns, logs: S.logs })); }
  // F2 · not ready at the cast
  { const S = sandbox(); await S.fx.fxBoot();
    const r = S.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {});
    ok('F2 · NOT READY AT THE CAST (the atlas bytes never arrived): the cast returns null — the classic sprVajra keeps its moment — and the fall-back is noted to the console and the battle log\'s diagnostics, not narrated',
       r === null && S.fx.FX.diag.some((d) => d.kind === 'not-ready-at-cast') && S.ctx.BLog.fx && S.ctx.BLog.fx.some((d) => d.kind === 'not-ready-at-cast') && S.warns.length === 1 && S.logs.length === 0, J({ diag: S.fx.FX.diag, warns: S.warns })); }
  // F3 · ready: the clip owns its moment, and the cast never waited on the decode
  { const S = sandbox(); await S.fx.fxBoot(); await S.fx.fxPrefetch('vajra'); await flush();
    const ready = S.fx.fxReady('vajra'), r = S.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {});
    const decodedAtCast = r && r.log.ready.strike != null;
    await flush(); S.tick(16);
    const owns = S.fx.fxOwnsMoment('vajra');
    ok('F3 · READY: the cast starts the clip at once — the decode still in flight when fxCast returns (the beat does not wait) — the atlas decodes alongside, and at the destroy beat the clip OWNS the moment, so sprVajra stands down',
       ready && !!r && r.plan.clip && !decodedAtCast && r.log.ready.strike != null && owns === true, J({ ready, clip: r && r.plan.clip, decodedAtCast, readyAfter: r && r.log.ready, owns })); }
  // F4 · the decode fails before the moment → the sprite takes it back
  { const S = sandbox({ decodeFails: true }); await S.fx.fxBoot(); await S.fx.fxPrefetch('vajra'); await flush();
    const r = S.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {}); await flush(); await flush(); S.tick(16);
    const owns = S.fx.fxOwnsMoment('vajra');
    ok('F4 · THE CLIP FAILS BEFORE ITS MOMENT (the atlas will not decode): at the destroy beat the clip does NOT own the moment — sprVajra fires, as yesterday — and the clip is stood down, nothing left running',
       !!r && r.log.loadErrors.length === 1 && owns === false && S.fx.FX.run === null && S.fx.FX.diag.some((d) => d.kind === 'fell-back'), J({ errs: r && r.log.loadErrors, owns, diag: S.fx.FX.diag.map((d) => d.kind) })); }
  // F5 · still decoding at the moment → the sprite takes it
  { const S = sandbox({ hold: () => false }); await S.fx.fxBoot(); await S.fx.fxPrefetch('vajra'); await flush();
    S.ctx.createImageBitmap = () => new Promise(() => {});   // a decode that never settles
    const r = S.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {}); S.tick(16);
    const owns = S.fx.fxOwnsMoment('vajra');
    ok('F5 · STILL DECODING AT ITS MOMENT (the decode never settles): the clip does not own the destroy beat — sprVajra fires — and the clip is stood down so a late decode can never draw over it',
       !!r && owns === false && S.fx.FX.run === null && S.fx.FX.diag.some((d) => d.kind === 'fell-back' && /not decoded/.test(d.why)), J({ owns, diag: S.fx.FX.diag })); }
  // F6 · Pashupatastra: its moment IS the cast — a failure after it fires the sprite late
  { const S = sandbox({ decodeFails: true }); await S.fx.fxBoot(); await S.fx.fxPrefetch('pashupata'); await flush();
    const r = S.fx.fxCast(card('pashupata'), castEv('pashupata')[0], castEv('pashupata'), {});
    let fired = 0; const owns = S.fx.fxOwnsMoment('pashupata', () => { fired++; });
    const firedAtCast = fired; await flush(); await flush(); S.tick(16);
    ok('F6 · A MOMENT THAT IS THE CAST (Pashupatastra): the clip holds the cast provisionally (the decode is in flight), and when the decode then fails the classic sprPashupatastra FIRES LATE, once — never absent',
       !!r && owns === true && firedAtCast === 0 && fired === 1 && S.fx.FX.diag.some((d) => d.kind === 'fell-back' && /fired late/.test(d.why)), J({ owns, firedAtCast, fired, diag: S.fx.FX.diag.map((d) => d.kind) })); }
  // F7 · reduced motion and unrouted cards
  { const S = sandbox({ reduced: true }); await S.fx.fxBoot(); await S.fx.fxPrefetch('vajra'); await flush();
    const r1 = S.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {});
    const S2 = sandbox(); await S2.fx.fxBoot(); const r2 = S2.fx.fxCast(card('gandiva'), castEv('vajra')[0], castEv('vajra'), {}), r3 = S2.fx.fxCast(card('meghnad'), castEv('vajra')[0], castEv('vajra'), {});
    ok('F7 · REDUCED MOTION plays no clip (the page\'s reduced path skips playEvent entirely; the glue refuses too), and an UNROUTED card — Gandiva Arrow, Meghnad — returns at once with nothing noted: its presentation is exactly the old one',
       r1 === null && r2 === null && r3 === null && S2.fx.FX.diag.length === 0 && S.logs.length + S2.logs.length === 0); }
  // F9 · EXPORT-3: Brahmastra's moment IS the cast (like Pashupatastra) — a failure after it fires the classic sprite late, once
  { const S = sandbox({ decodeFails: true }); await S.fx.fxBoot(); await S.fx.fxPrefetch('brahmastra'); await flush();
    const r = S.fx.fxCast(card('brahmastra'), castEv('brahmastra')[0], castEv('brahmastra'), {});
    let fired = 0; const owns = S.fx.fxOwnsMoment('brahmastra', () => { fired++; });
    const firedAtCast = fired; await flush(); await flush(); S.tick(16);
    const S2 = sandbox(); await S2.fx.fxBoot(); const r2 = S2.fx.fxCast(card('brahmastra'), castEv('brahmastra')[0], castEv('brahmastra'), {});
    let fired2 = 0; const owns2 = S2.fx.fxOwnsMoment('brahmastra', () => { fired2++; });
    ok('F9 · BRAHMASTRA FAILS OPEN (EXPORT-3): its clip holds the cast provisionally, and when the decode then fails the classic sprBrahmastra FIRES LATE, once — never absent; and a clip that is NOT READY at the cast never starts, so the sprite fires on the cast exactly as before',
       !!r && owns === true && firedAtCast === 0 && fired === 1 && S.fx.FX.diag.some((d) => d.kind === 'fell-back' && /fired late/.test(d.why)) &&
       r2 === null && owns2 === false && fired2 === 0, J({ owns, firedAtCast, fired, r2: r2 === null, owns2 })); }
  // F10 · EXPORT-3: the rebuilt plate hangs TOP-FLUSH on the enemy half at 0.93 of its width, through the game's own halfOf
  { const S = sandbox(); await S.fx.fxBoot(); await S.fx.fxPrefetch('brahmastra'); await flush();
    const r = S.fx.fxCast(card('brahmastra'), castEv('brahmastra')[0], castEv('brahmastra'), {});
    const pl = r && r.places && r.places[0], seg = r && r.plan.segments[0];
    const S2 = sandbox(); await S2.fx.fxBoot(); await S2.fx.fxPrefetch('brahmastra'); await flush();
    S2.ctx.document.querySelector = () => null;   // a board with no enemy half to hang on
    const r2 = S2.fx.fxCast(card('brahmastra'), castEv('brahmastra')[0], castEv('brahmastra'), {});
    ok('F10 · THE REBUILT PLATE HANGS TOP-FLUSH (EXPORT-3, LAB-22 ruling 4): the segment places "enemy-half-top" and the game\'s halfOf now reports the half\'s top and width, so the plate\'s top sits on the half\'s top edge (' + (pl && pl.y.toFixed(1)) + ' px), horizontally centred, ' + (pl && (pl.w / 355).toFixed(3)) + ' of the half\'s width (the ruled 0.93); with no half to hang on the player plays no plate (' + J(r2 && r2.places) + ') and the classic sprite keeps the moment',
       !!pl && seg.place === 'enemy-half-top' && Math.abs(pl.y) < 0.01 && Math.abs(pl.x + pl.w / 2 - 177.5) < 0.01 && Math.abs(pl.w / 355 - 0.93) < 0.001 &&
       /return \{ cx:r\.left-f\.left\+r\.width\/2, cy:r\.top-f\.top\+r\.height\/2, top:r\.top-f\.top, w:r\.width, h:r\.height \}; \}/.test(GLUE) &&
       (r2 === null || !r2.places || r2.places[0] === null), J({ pl, place: seg && seg.place, r2: r2 && r2.places })); }
  // F11 · EXPORT-4: on a LANDSCAPE half (wide and short) both row weapons are fitted inside it, through the game's own halfOf — Pashupatastra now top-flush too
  { const S = sandbox({ halfRect: { left: 0, top: 0, width: 998, height: 230, right: 998, bottom: 230 } }); await S.fx.fxBoot();
    const got = {};
    for (const id of ['brahmastra', 'pashupata']) { await S.fx.fxPrefetch(id); await flush(); const r = S.fx.fxCast(card(id), castEv(id)[0], castEv(id), {}); const pl = r && r.places && r.places[0]; got[id] = pl ? { w: +pl.w.toFixed(1), h: +pl.h.toFixed(1), y: +pl.y.toFixed(2), place: r.plan.segments[0].place } : null; S.fx.fxSkip(); }
    const B = got.brahmastra, P = got.pashupata;
    ok('F11 · THE FITTED LAW ON A LANDSCAPE HALF (EXPORT-4 rulings 1 and 3): on the 998×230 half of a 1280×800 laptop the width fractions alone would hang Brahmastra 928 px wide and 522 px tall and Pashupatastra 1045×588 — both far taller than the half; fitted, each is exactly as tall as the half and inside it (Brahmastra ' + (B && B.w + '×' + B.h) + ', Pashupatastra ' + (P && P.w + '×' + P.h) + '), and BOTH hang top-flush ("' + (P && P.place) + '", top at ' + (P && P.y) + ' px) — the token top band\'s hard cut hides at the half boundary',
       !!B && !!P && Math.abs(B.h - 230) < 0.05 && Math.abs(P.h - 230) < 0.05 && B.w < 998 && P.w < 998 && Math.abs(B.y) < 0.01 && Math.abs(P.y) < 0.01 && P.place === 'enemy-half-top' && B.place === 'enemy-half-top', J(got)); }
  // F8 · the diagnostics never narrate and never console.log
  const NARR = /BLog\.lines\.push/.test(GLUE), LOGS = /console\.log\(/.test(GLUE);
  ok('F8 · THE DIAGNOSTICS ARE QUIET: the glue writes the console (warn, never log) and the battle log\'s BLog.fx field — never a narrated line, never a banner', !NARR && !LOGS && /BLog\.fx=BLog\.fx\|\|\[\]/.test(GLUE));

  // ═══ H · THE HEROES (EXPORT-2) ═══
  console.log('\n── H · twenty Heroes manifest in the live game (EXPORT-2) ──');
  const MODS = ['boarddiff', 'clashcontext', 'director', 'runner', 'manifest', 'stagemath', 'dissolve', 'actorstage', 'playback'];
  const modSrc = (n) => { const s = between('/* ===== ACTOR MODULE VERBATIM BEGIN · ' + n + ' ===== */', '/* ===== ACTOR MODULE VERBATIM END · ' + n + ' ===== */'); return s ? s.slice(s.indexOf('\n') + 1) : null; };
  const DEFS = []; for (const f of Object.keys(E.DECKS)) for (const c of E.DECKS[f]) DEFS.push(Object.assign({ fac: f }, c));
  const HEROES = DEFS.filter((c) => c.t === 'hero').map((c) => c.id).sort();
  const ACT = REG.actors || {};
  ok('H1 · THE ROUTING TABLE NAMES EXACTLY THE TWENTY HEROES — every Hero the engine has (launch and wave), each carrying both rungs [512, 256] (EXPORT-4) with a native exit, none an effect route, the rung rule 512 above 420 device px; Meghnad (a Unit) is not among them (' + Object.keys(ACT).length + ' actors)',
     J(Object.keys(ACT).sort()) === J(HEROES) && HEROES.length === 20 && REG.actorRungRule && REG.actorRungRule.drawnPxOver === 420 && HEROES.every((id) => J(ACT[id].rungs) === J([512, 256]) && ACT[id].exit === 'native' && ACT[id].manifest === 'actors/' + id + '/manifest.json' && !(REG.routes || {})[id]) &&
     !ACT.meghnad && DEFS.find((c) => c.id === 'meghnad').t === 'unit', J(Object.keys(ACT)));
  const modBad = MODS.filter((n) => { const src = modSrc(n); return !src || sha(src) !== PIN.actorModules[n]; });
  ok('H2 · THE NINE ACTOR MODULES ARE THE LAB\'S, VERBATIM — each inlined block is byte-identical to the certified module (sha256 recorded at export) (' + MODS.join(', ') + ')', modBad.length === 0, 'differ: ' + J(modBad));

  // the page's own modules and glue, in a sandbox with a fake clock and a stub DOM
  const WD = between('const CHOREO_WATCHDOG_MS=', '// choreoForce: finishers');
  const WD_TICK = (() => { const i = HTML.indexOf('setInterval(()=>{ if(choreoActive && choreoStartedAt'); return i < 0 ? null : HTML.slice(i, HTML.indexOf('}, 1500);', i) + 9); })();
  function actorSandbox(o) {
    o = o || {};
    let now = 1000; const warns = [], logs = [], floats = [], sfx = [], fetched = [], blobFile = new WeakMap(), decodes = [];   // fetched: every URL asked for (EXPORT-5 counts retries)
    const g2d = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'getImageData' || k === 'createImageData') ? (x, y, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, (w | 0) * (h | 0)) * 4), width: w, height: h })
      : k === 'measureText' ? () => ({ width: 0 }) : (k === 'createRadialGradient' || k === 'createLinearGradient') ? () => ({ addColorStop() {} }) : k === 'canvas' ? {} : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
    const canvas = () => { const c = { width: 1, height: 1, style: {}, getContext: () => (c.__g = c.__g || g2d()), getBoundingClientRect: () => ({ left: 0, top: 0, width: 355, height: 420, right: 355, bottom: 420 }) }; return c; };
    const CH = o.cardH || 80, TOP = (seat) => (o.cellTop ? o.cellTop[seat] : seat === 0 ? 270 : 70), cellRect = (seat, i) => ({ left: 20 + i * 62, top: TOP(seat), width: 56, height: CH, right: 76 + i * 62, bottom: TOP(seat) + CH });   // HERO-FIT-1: o.cellTop / o.field set a sideways phone's geometry
    const cellsOf = (seat) => { const pl = ctx.G.players[seat]; return (pl.units || []).concat(pl.heroes || []).map((c, i) => ({ uid: c.uid, getBoundingClientRect: () => cellRect(seat, i) })); };
    const FW = o.field ? o.field.w : 355, FH = o.field ? o.field.h : 420;
    const field = Object.assign(canvas(), { clientWidth: FW, clientHeight: FH, getBoundingClientRect: () => ({ left: 0, top: 0, width: FW, height: FH, right: FW, bottom: FH }), querySelector: (sel) => { const m = /data-uid="([^"]+)"/.exec(sel); if (!m) return null; for (const s of [0, 1]) { const c = cellsOf(s).find((x) => String(x.uid) === m[1]); if (c) return c; } return null; } });
    const els = { field, actorunder: canvas(), actorcanvas: canvas(), actorgpu: canvas(), actorover: canvas(), effectclip: canvas() };
    const abs = (u) => new URL(u, 'https://game.test/index.html');
    const ctx = {
      console: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => warns.push(a.join(' ')), error: (...a) => warns.push(a.join(' ')) },
      location: { href: 'https://game.test/index.html' }, URL, Blob, Promise, Math, JSON, Object, Array, Date, String, Number, Error, Map, Set, WeakMap, Uint8ClampedArray, Float32Array, Int32Array, Uint8Array, Uint16Array, Symbol, Proxy, Reflect, isFinite, isNaN, parseInt, parseFloat, setTimeout, clearTimeout,
      performance: { now: () => now }, devicePixelRatio: o.dpr || 2,
      requestAnimationFrame: (f) => { setImmediate(() => { now += 16; f(now); }); return 1; }, cancelAnimationFrame: () => {},
      fetch: (u) => { const rel = decodeURIComponent(abs(u).pathname).replace(/^\//, ''); fetched.push(rel);
        if (o.noActors && /registry\.json$/.test(rel)) { const j = JSON.parse(fs.readFileSync(path.join(GAME, rel), 'utf8')); delete j.actors; return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(j) }); }
        if (o.missing && o.missing(rel)) return Promise.resolve({ ok: false, status: 404 });
        const p = path.join(GAME, rel); if (!fs.existsSync(p)) return Promise.resolve({ ok: false, status: 404 });
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, 'utf8'))), blob: () => { const b = new Blob([fs.readFileSync(p)]); blobFile.set(b, p); return Promise.resolve(b); } }); },
      createImageBitmap: (b) => { decodes.push(now); if (o.decodeFails === true || (typeof o.decodeFails === 'function' && o.decodeFails())) return Promise.reject(new Error('decode refused')); if (o.decodeHangs) return new Promise(() => {});
        const px = webpSize(fs.readFileSync(blobFile.get(b))); return Promise.resolve({ width: px.w, height: px.h, close() {} }); },
      Image: function () { const im = this; setTimeout(() => { if (im.onerror) im.onerror(); }, 0); },
      document: { createElement: () => canvas(), querySelector: (sel) => { if (/\.bc/.test(sel)) { const c = cellsOf(0).concat(cellsOf(1)); return c[0] || null; } const seat = /opp/.test(sel) ? 1 : 0; return { querySelectorAll: () => cellsOf(seat) }; } },
      $: (id) => els[id] || null, EffectClip: EC, BLog: { fx: null }, Q: { effPower: E.effPower }, ME: 0,
      G: { players: [{ hand: [] }, { hand: [] }] }, choreoForce: [],
      posOf: () => null, halfSel: (s) => s ? '.half.opp' : '.half.me', ownerPiOfUid: () => 0, reducedMotion: () => !!o.reduced, vfxT: () => o.vfxT || 1.3,
      floatText: (n, d) => floats.push({ uid: n.uid, delta: d, at: now }), Audio2: { sfx: (k) => sfx.push({ k, at: now }) }, VFX: { cardLand() {} },
    };
    ctx.window = ctx; vm.createContext(ctx);
    for (const n of MODS) vm.runInContext(modSrc(n), ctx, { filename: n + '.js' });
    vm.runInContext(WD + '\n', ctx);
    vm.runInContext(GLUE + '\n;globalThis.__mf = { MF, mfBoot, mfManifest, mfPrefetch, mfPrefetchHands, mfReady, mfRouted, mfSnap, mfStage, mfWantRung, mfPickRung, mfDrawnPx, MF_RUNG_PX, mfDecode, ASSET_RETRY, get budget(){ return choreoBudgetMs; } };', ctx);
    return { ctx, mf: ctx.__mf, warns, logs, floats, sfx, fetched, decodes, advance: (ms) => { now += ms; }, get now() { return now; } };
  }
  // a real play of each Hero through the engine: two friendly Units down, then the Hero
  function heroPlay(id) {
    const d = DEFS.find((c) => c.id === id), opp = d.fac === 'asuras' ? 'devas' : 'asuras';
    const units = (f) => E.DECKS[f].filter((c) => c.t === 'unit' && !c.wave).slice(0, 9).map((c) => c.n);
    for (let seed = 1; seed < 400; seed++) {
      let x = seed; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      const mine = [d.n].concat(units(d.fac)), theirs = units(opp).concat([E.DECKS[opp].find((c) => c.t === 'unit' && !c.wave && units(opp).indexOf(c.n) < 0).n]);
      const g = E.newGame({ rng, realm: 'mrityulok', wave1: true, p0Faction: d.fac, p1Faction: opp, scenario: { p0Deck: mine, p1Deck: theirs, p0Hand: mine, p1Hand: theirs, mulligan: 0 } });
      let guard = 0;
      while (!g.over && guard++ < 12 && !(g.turn === 0 && g.players[0].units.length >= 2)) {
        const s = g.turn, pl = g.players[s], pi = E.playableIndices(g, s).filter((i) => pl.hand[i].t === 'unit'); if (!pi.length) break; E.playCard(g, s, pi[0]);
      }
      if (g.turn !== 0 || g.players[0].units.length < 2) continue;
      const h = g.players[0].hand.findIndex((c) => c.id === id); if (E.playableIndices(g, 0).indexOf(h) < 0) continue;
      return { g, h, rarity: d.r };
    }
    return null;
  }
  async function manifest(S, id, opt) {
    opt = opt || {};
    const P = opt.play || heroPlay(id); if (!P) return { err: 'no board' };
    const { g, h } = P; S.ctx.G = g;
    await S.mf.mfBoot(); if (!opt.noPrefetch) { await S.mf.mfPrefetch(id); }
    S.mf.MF.before = S.mf.mfSnap(g);
    const e0 = g.events.length; E.playCard(g, 0, h); const evs = g.events.slice(e0), ev = evs[0];
    const c = g.players[0].heroes.find((x) => x.uid === ev.sourceUid);
    const tier = opt.tier || ((P.rarity === 'L' || P.rarity === 'M') ? 'spectacle' : 'combat');
    const f0 = S.floats.length, s0 = S.sfx.length, t0 = S.now;
    const r = await S.mf.mfManifest(c, ev, evs, tier);
    const L = S.mf.MF.last, plan = L && L.card === id ? L.plan : null, before = S.mf.MF.before, after = S.mf.mfSnap(g);
    return { r, plan, before, after, ms: L && L.ms, t0: L && L.t0, evs, tier, floats: S.floats.slice(f0), sfx: S.sfx.slice(s0), decoded: S.mf.mfStage && S.mf.MF.stage ? S.mf.MF.stage.decodedBytes() : 0, budget: S.mf.budget, g, c, ranFrom: t0 };
  }

  // H3 · assets
  {
    const S = actorSandbox(); const AM = S.ctx.ActorManifest, rows = [], bad = [];
    for (const id of HEROES) {
      const dir = path.join(MAN, 'actors', id), files = fs.existsSync(dir) ? fs.readdirSync(dir).sort() : [];
      let m = null; try { m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')); } catch (e) { bad.push(id + ': no manifest'); continue; }
      const v = AM.validate(m); if (!v.ok) bad.push(id + ': ' + v.errors.join('; '));
      for (const rung of [512, 256]) {
        const r = AM.forRung(m, rung), ap = path.join(dir, r.atlas), px = fs.existsSync(ap) ? webpSize(fs.readFileSync(ap)) : null;
        if ((r.rung || r.cellMax) !== rung || !px || px.w !== r.atlasSize.w || px.h !== r.atlasSize.h) bad.push(id + ': rung-' + rung + ' atlas ' + J(px) + ' vs ' + J(r.atlasSize));
        rows.push({ id, rung, bytes: fs.existsSync(ap) ? fs.statSync(ap).size : 0, decoded: AM.decodedBytes(r) });
      }
      if (J(files) !== J(['atlas.webp', 'atlas_256.webp', 'manifest.json'])) bad.push(id + ': files ' + J(files));
    }
    const ffx = JSON.parse(fs.readFileSync(path.join(MAN, REG.factionFx), 'utf8'));
    const extra = ALLFILES.filter((f) => !/^effects\//.test(f) && !/^actors\/[a-z]+\/(manifest\.json|atlas_256\.webp|atlas\.webp)$/.test(f) && f !== 'registry.json' && f !== REG.factionFx);
    const at = (rg) => rows.filter((x) => x.rung === rg), mb = (rg) => at(rg).reduce((a, x) => a + x.bytes, 0) / 1048576, peak = (rg) => Math.max(...at(rg).map((x) => x.decoded)) / 1048576;
    ok('H3 · EVERY ACTOR SHIPS BOTH RUNGS (EXPORT-4) — each folder holds exactly its manifest, atlas.webp (512) and atlas_256.webp, each manifest validates under the page\'s ActorManifest and BOTH atlases decode to the sizes their rungs record; factionfx.json is the certified one (sha256 pinned); nothing else in assets/manifest (' + at(512).length + ' actors: 512 = ' + mb(512).toFixed(2) + ' MB compressed, the largest decoding to ' + peak(512).toFixed(2) + ' MB; 256 = ' + mb(256).toFixed(2) + ' MB, the largest ' + peak(256).toFixed(2) + ' MB)',
       bad.length === 0 && at(512).length === 20 && at(256).length === 20 && extra.length === 0 && sha(fs.readFileSync(path.join(MAN, REG.factionFx))) === PIN.factionFx && ['devas', 'asuras', 'vanaras', 'nagas'].every((f) => JSON.stringify(ffx).indexOf(f) >= 0), J({ bad, extra }));
  }

  // H4–H9 · every Hero, manifested through the shipped glue on the fake clock
  const S = actorSandbox(), RUN = {};
  for (const id of HEROES) RUN[id] = await manifest(S, id);
  const MFS = (id) => S.mf.MF.specs[id];
  const noPlay = HEROES.filter((id) => RUN[id].err);
  ok('H4 · A REAL PLAY OF EACH OF THE TWENTY, through the engine and the shipped glue: every one manifests (mfManifest resolves true) and runs its plan\'s length on the page clock — ' + HEROES.map((id) => id + ' ' + (RUN[id].plan ? Math.round(RUN[id].plan.total) : '?')).join(', ') + ' ms',
     noPlay.length === 0 && HEROES.every((id) => RUN[id].r === true && RUN[id].plan && Math.abs(RUN[id].ms - RUN[id].plan.total) <= 48), J(HEROES.map((id) => [id, RUN[id].err || RUN[id].r, RUN[id].plan && RUN[id].plan.total, RUN[id].ms])) + ' ' + J(S.mf.MF.diag));
  const cdiag = HEROES.map((id) => { const p = RUN[id].plan, cc = p && p.cues.find((c) => c.cue === 'contact'), m = MFS(id); return { id, cell: cc && cc.contactCell, want: m && m.contact, at: cc && cc.t, mode: p && p.mode }; });
  ok('H5 · THE CONTACT LANDS ON EACH ACTOR\'S CONTACT CELL: every plan\'s contact cue carries the manifest\'s own contact cell, and the plan is the Full one (mode full, prior 0 — AWAKEN, EMERGE, ACT, SETTLE, a native exit)',
     cdiag.every((d) => d.cell != null && d.cell === d.want) && HEROES.every((id) => { const p = RUN[id].plan, ph = p.cues.filter((c) => c.cue === 'actor-phase').map((c) => c.phase); return ph.indexOf('emerge') >= 0 && ph.indexOf('act') >= 0 && !p.cues.some((c) => c.cue === 'queue'); }), J(cdiag));
  const snd = HEROES.map((id) => { const R = RUN[id], cc = R.plan.cues.find((c) => c.cue === 'contact'); return { id, tier: R.tier, booms: R.sfx.filter((x) => x.k === 'boom').map((x) => Math.round(x.at - R.t0 - cc.t)), other: R.sfx.filter((x) => x.k !== 'boom').length }; });
  ok('H6 · SOUNDS (ruling 5): a Legendary Hero\'s spectacle boom fires ONCE, on the frame its contact cell is drawn (' + snd.filter((x) => x.tier === 'spectacle').map((x) => x.id + ' +' + x.booms[0]).join(', ') + ' ms after the contact cue); an Epic Hero\'s manifestation makes no sound; native exits are silent',
     snd.every((x) => x.other === 0 && (x.tier === 'spectacle' ? x.booms.length === 1 && x.booms[0] >= 0 && x.booms[0] <= 48 : x.booms.length === 0)) && snd.filter((x) => x.tier === 'spectacle').length >= 10, J(snd));
  const mem = HEROES.map((id) => RUN[id].decoded), peakAll = S.mf.MF.stage.stats ? S.mf.MF.stage.stats().peakDecoded : S.mf.MF.stage.stat.peakDecoded;
  const bigOne = Math.max(...HEROES.map((id) => S.ctx.ActorManifest.decodedBytes(S.ctx.ActorManifest.forRung(MFS(id), 256))));
  ok('H7 · ONE ACTOR DECODED AT A TIME (A5): after each manifestation the stage holds 0 bytes, and across all twenty the most ever held at once is one actor (' + (peakAll / 1048576).toFixed(2) + ' MB peak = the largest single actor)',
     mem.every((b) => b === 0) && peakAll === bigOne && Object.keys(S.mf.MF.art).length === 0, J({ mem, peakAll, bigOne }));
  // GL-4 · Indra's aura: +1 on every friendly Unit, carried by no event, floats at SETTLE
  {
    // the split, per Unit: what the SETTLE float lands + what the batch's later events carry = the Unit's whole change of power
    const effOf = (snap, uid) => { for (const st of snap.seats) for (const u of st.units.concat(st.heroes)) if (u && String(u.uid) === String(uid)) return u.eff; return null; };
    const split = (Rr) => { const rows = [], all = new Set(); Rr.after.seats.forEach((st) => st.units.forEach((u) => all.add(String(u.uid))));
      for (const uid of all) { const b0 = effOf(Rr.before, uid), a0 = effOf(Rr.after, uid); if (b0 == null || a0 == null) continue;
        const evs = Rr.evs.slice(1).filter((e) => (e.targetUids || []).some((t) => String(t) === uid)), odd = evs.some((e) => e.type !== 'damage' && e.type !== 'buff'); if (odd) continue;
        const carried = evs.reduce((a, e) => a + (e.type === 'damage' ? -Math.abs(e.amount || 0) : Math.abs(e.amount || 0)), 0), fl = Rr.floats.filter((f) => String(f.uid) === uid).reduce((a, f) => a + f.delta, 0);
        rows.push({ uid, net: a0 - b0, carried, floated: fl, ok: fl + carried === a0 - b0 }); } return rows; };
    const R = RUN.indra, g = R.g, units = g.players[0].units.filter((u) => !u.ghost).map((u) => String(u.uid)), settle = R.plan.cues.find((c) => c.cue === 'settle');
    const sp = split(R), fl = R.floats.map((f) => [String(f.uid), f.delta, Math.round(f.at - R.t0)]);
    ok('H8 · GL-4 — INDRA\'S AURA FLOATS, on a real board: his play carries no event for the +1 his aura gives each friendly Unit, so at SETTLE (' + Math.round(settle.t) + ' ms) the board difference lands +1 on each (' + fl.map((x) => '+' + x[1]).join(' ') + ') and nothing on Indra; the batch\'s later events (here Kumbhakarna waking: ' + sp.map((x) => x.carried).join(', ') + ') are left to the game\'s own loop — float + carried = each Unit\'s whole change (' + sp.map((x) => x.floated + '+(' + x.carried + ')=' + x.net).join(', ') + ')',
       units.length >= 2 && units.every((u) => fl.some((x) => x[0] === u && x[1] === 1)) && fl.every((x) => x[2] >= Math.round(settle.t) - 1) && !fl.some((x) => x[0] === String(R.c.uid)) && sp.length >= 2 && sp.every((x) => x.ok), J({ fl, sp, evs: R.evs.map((e) => [e.type, e.targetUids, e.amount, e.abilityName]) }));
    const law = HEROES.map((id) => ({ id, rows: split(RUN[id]) })), broken = law.filter((x) => x.rows.some((r) => !r.ok));
    ok('H9 · THE LAW OVER ALL TWENTY: for every Unit a play changes, the SETTLE float plus what the batch\'s later events carry equals its whole change of power — nothing landed twice, nothing lost (' + law.reduce((a, x) => a + x.rows.length, 0) + ' Units checked, ' + law.reduce((a, x) => a + x.rows.filter((r) => r.floated).length, 0) + ' floated)',
       broken.length === 0 && law.reduce((a, x) => a + x.rows.length, 0) >= 20, J(broken));
  }
  // ONE SPEED EVERYWHERE — the player's speed does not reach an actor
  {
    const body = fnBody('mfManifest');
    const Sf = actorSandbox({ vfxT: 0.6 * 1.3 }), Sr = actorSandbox({ vfxT: 1.5 * 1.3 });
    const a = await manifest(Sf, 'vasuki'), b = await manifest(Sr, 'vasuki');
    ok('H10 · ONE SPEED EVERYWHERE (ruling 1 as amended): the manifestation asks the Director for mode \'full\' with prior 0 and never reads the speed setting (no vfxT, speedMult or cDelay in mfManifest) — Vasuki runs ' + Math.round(a.plan.total) + ' ms at Fast and ' + Math.round(b.plan.total) + ' ms at Relaxed',
       /mode:'full', prior:0/.test(body) && !/vfxT|speedMult|cDelay|CHOREO_SPEED/.test(body) && a.r && b.r && a.plan.total === b.plan.total && a.plan.total === RUN.vasuki.plan.total);
  }
  // THE WATCHDOG — plan-aware, falsifiably
  {
    const vas = RUN.vasuki.plan.total;
    const trial = (src, budgetOf, elapsed) => { let ff = 0; const c = { performance: { now: () => 1000 + elapsed }, fastForwardChoreo: () => { ff++; }, setTimeout: () => {}, render() {}, pump() {}, $: () => null, Math, Number };
      let tick = null; c.setInterval = (f) => { tick = f; }; vm.createContext(c);
      vm.runInContext(WD + '\n' + src + '\n;var choreoActive=true, choreoStartedAt=1000; choreoBudgetMs=(' + budgetOf + ')(choreoBudgetFor);', c); tick(); return ff; };
    const flat = WD_TICK.replace('>choreoBudgetMs)', '>CHOREO_WATCHDOG_MS)');
    const r = { shipped: trial(WD_TICK, 'f=>f(' + vas + ')', vas + 50), doctored: trial(flat, 'f=>f(' + vas + ')', vas + 50),
                stuckActor: trial(WD_TICK, 'f=>f(' + vas + ')', vas + 2100), stuckStep: trial(WD_TICK, 'f=>' + 8000, 8100), liveStep: trial(WD_TICK, 'f=>8000', 7000) };
    ok('H11 · THE PLAN-AWARE WATCHDOG (built first): Vasuki\'s Full plan is ' + Math.round(vas) + ' ms — past the old flat 8,000 ms cap — and the shipped watchdog gives his step ' + (Math.round(vas) + 2000) + ' ms, so at ' + (Math.round(vas) + 50) + ' ms it lets him finish; the SAME tick doctored to the flat cap trips on him (falsifiable); a manifestation stuck past plan + margin, and an ordinary step stuck past 8 s, still trip',
       vas > 8000 && RUN.vasuki.budget === Math.max(8000, Math.ceil(vas) + 2000) && r.shipped === 0 && r.doctored === 1 && r.stuckActor === 1 && r.stuckStep === 1 && r.liveStep === 0 && flat !== WD_TICK, J(r));
    ok('H12 · the budget belongs to ONE step: runAction\'s loop, both choreography starts and resetChoreo put it back to 8,000 ms, and only mfManifest raises it (to its own plan)',
       /for \(const ev of evs\)\{ if\(choreoSkip\) break; choreoStartedAt=performance\.now\(\); choreoBudgetMs=CHOREO_WATCHDOG_MS;/.test(HTML) && (HTML.match(/choreoActive=true; choreoSkip=false; choreoStartedAt=performance\.now\(\); choreoBudgetMs=CHOREO_WATCHDOG_MS;/g) || []).length === 2 &&
       /function resetChoreo\(\)\{[^\n]*choreoBudgetMs=CHOREO_WATCHDOG_MS;/.test(HTML) && (HTML.match(/choreoBudgetMs = choreoBudgetFor\(/g) || []).length === 1 && /choreoBudgetMs = choreoBudgetFor\(plan\.total\)/.test(fnBody('mfManifest')));
  }
  // FAIL-OPEN — every failure hands the Hero back to today's path
  {
    const hook = "    if(isBody && src && c && c.t==='hero' && mfRouted(c.id)){ if(await mfManifest(c, ev, evs, tier)) return; }";
    const lines = HTML.split('\n'), hi = lines.findIndex((l) => l.indexOf(hook) === 0);
    ok('H13 · THE HOOK: a routed Hero\'s play beat asks for its manifestation and RETURNS only when it played; on false the very next lines are today\'s path (the painted-sprite landing, the tier hit-stop/hold), untouched',
       hi > 0 && /^    \/\/ T67 painted sprite layer/.test(lines[hi + 1]) && (HTML.match(/await mfManifest\(/g) || []).length === 1);
    const within = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r({ hung: true }), 4000))]);   // a hand-back that waits forever is a failure, not a hang
    const S1 = actorSandbox(); const a = await within(manifest(S1, 'garuda', { noPrefetch: true }));
    const S2 = actorSandbox({ decodeFails: true }); const b = await within(manifest(S2, 'rahu'));
    const S3 = actorSandbox({ decodeHangs: true }); const c = await within(manifest(S3, 'indra'));
    const S4 = actorSandbox({ noActors: true }); await S4.mf.mfBoot(); const d = await within(manifest(S4, 'indra'));
    const S5 = actorSandbox({ reduced: true }); const e = await within(manifest(S5, 'indra'));
    const S6 = actorSandbox({ missing: (rel) => /actors\/vasuki\/manifest\.json$/.test(rel) }); const f = await within(manifest(S6, 'vasuki'));
    const kinds = (Sx) => Sx.mf.MF.diag.map((q) => q.kind);
    ok('H14 · FAIL-OPEN = TODAY\'S PATH (ruling 7): NOT READY at the play (bytes never prefetched) → false at once, noted not-ready-at-play; the atlas REFUSES to decode → false after EMERGE (decode-failed, fell-back), nothing left decoded; a decode that NEVER SETTLES → false at EMERGE, the beat never waits on it; NO ACTORS in the registry, REDUCED MOTION, or a MISSING manifest → false — every one hands the Hero back to the classic landing',
       a.r === false && kinds(S1).indexOf('not-ready-at-play') >= 0 && S1.decodes.length === 0 &&
       b.r === false && kinds(S2).indexOf('decode-failed') >= 0 && kinds(S2).indexOf('fell-back') >= 0 && (S2.mf.MF.stage ? S2.mf.MF.stage.decodedBytes() : 0) === 0 &&
       !c.hung && c.r === false && kinds(S3).indexOf('fell-back') >= 0 &&
       d.r === false && S4.mf.MF.reg === null && S4.mf.mfRouted('indra') === false && S4.mf.MF.diag.length === 0 &&
       e.r === false && S5.decodes.length === 0 && f.r === false && kinds(S6).indexOf('spec-failed') >= 0,
       J([a, b, c, d, e, f].map((x) => x.hung ? 'HUNG' : x.r)));
    ok('H15 · the actor diagnostics are quiet: console.warn and BLog.fx (layer \'actor\') only — no console.log, no narrated line, no banner — across every sandbox above',
       [S, S1, S2, S3, S4, S5, S6].every((Sx) => Sx.logs.length === 0) && S2.ctx.BLog.fx && S2.ctx.BLog.fx.every((q) => q.layer === 'actor') && !/BLog\.lines\.push|console\.log\(/.test(between('/* ══ EXPORT-2 — THE HERO MANIFESTATIONS', 'function runAction(')));
  }
  // EVERY OTHER CARD IS UNTOUCHED, and the prefetch takes compressed bytes only
  {
    const notRouted = DEFS.filter((c) => c.t !== 'hero').map((c) => c.id).filter((id) => S.mf.mfRouted(id));
    ok('H16 · ONLY HEROES ROUTE: of the ' + DEFS.length + ' cards the engine has, mfRouted is true for exactly the twenty Heroes — every Unit (Meghnad included), Astra, Mantra and Artifact plays today\'s path (' + notRouted.length + ' non-Heroes routed)',
       notRouted.length === 0 && HEROES.every((id) => S.mf.mfRouted(id)));
    const Sp = actorSandbox(); await Sp.mf.mfBoot(); const P = heroPlay('hanuman'); Sp.ctx.G = P.g; Sp.fetched.length = 0;
    Sp.mf.mfPrefetchHands(); await flush(); await flush(); await flush();
    const got = Sp.fetched.filter((f) => /^assets\/manifest\/actors\//.test(f));
    ok('H17 · HAND-ENTRY PREFETCH: a routed Hero in a hand fetches its manifest and its 256 atlas as COMPRESSED BYTES — no decode until the play (' + J(got) + ', ' + Sp.decodes.length + ' decodes)',
       J(got) === J(['assets/manifest/actors/hanuman/manifest.json', 'assets/manifest/actors/hanuman/atlas_256.webp']) && Sp.decodes.length === 0 && Sp.mf.mfReady('hanuman'));
    ok('H18 · THE STAGE: three canvases in the field at z8–10 (below the choreography lock at z64, above the effect clip at z6 and the flash at z7), Canvas 2D — the stage never asks for a second GPU context (no useBackend in the glue)',
       /<canvas id="effectclip"><\/canvas>\n    <canvas id="actorunder"><\/canvas>\n    <canvas id="actorcanvas"><\/canvas>\n    <canvas id="actorgpu"><\/canvas>\n    <canvas id="actorover"><\/canvas>/.test(HTML) &&
       /#actorunder\{ position:absolute; inset:0; z-index:8;/.test(HTML) && /#actorcanvas, #actorgpu\{ position:absolute; inset:0; z-index:9;/.test(HTML) && /#actorover\{ position:absolute; inset:0; z-index:10;/.test(HTML) &&
       !/useBackend|pickBackend/.test(between('/* ══ EXPORT-2 — THE HERO MANIFESTATIONS', 'function runAction(')) && S.mf.MF.stage.backend === 'canvas2d');
    ok('H19 · A SKIP LANDS IT: resetChoreo and the choreography fast-forward stand a running manifestation down (mfSkip, and its runner.skip in choreoForce)',
       /function resetChoreo\(\)\{ try\{ fxSkip\(\); \}catch\(e\)\{\} try\{ mfSkip\(\); \}catch\(e\)\{\}/.test(HTML) && /choreoForce\.push\(\(\)=>\{ if\(!runner\.done\) runner\.skip\(\); \}\);/.test(fnBody('mfManifest')));
  }

  // ═══ H20–H21 · EXPORT-4: THE DEVICE MATRIX ═══
  {
    const DM = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8'));
    const S0 = actorSandbox(), want = (h, dpr) => S0.mf.mfWantRung(h * 2.1 * Math.min(2, dpr));
    const table = DM.viewports.map((v) => ({ vp: v.vw + 'x' + v.vh, tier: v.tier, px2: Math.round(v.card.h * 2.1 * 2), d1: want(v.card.h, 1), d2: want(v.card.h, 2), d3: want(v.card.h, 3) }));
    const at512 = table.filter((x) => x.d2 === 512).map((x) => x.vp);
    const run = async (cardH, dpr, rungs) => {
      const S2 = actorSandbox({ cardH, dpr }), P = heroPlay('mahabali'); S2.ctx.G = P.g; await S2.mf.mfBoot();
      for (const rg of rungs) await S2.mf.mfPrefetch('mahabali', rg);
      const R = await manifest(S2, 'mahabali', { play: P, noPrefetch: true }), L = S2.mf.MF.last;
      return { ok: R.r, rung: L && L.card === 'mahabali' ? L.rung : null, px: L && L.drawnPx, peakMB: S2.mf.MF.stage ? +(S2.mf.MF.stage.stat.peakDecoded / 1048576).toFixed(2) : 0, diag: S2.mf.MF.diag.map((d) => d.kind) };
    };
    const a = await run(94.8, 2, [256]), f = await run(94.8, 3, [512, 256]), b = await run(151.4, 2, [512, 256]), c = await run(151.4, 1, [256]), d = await run(151.4, 2, [256]), e = await run(151.4, 2, []);
    ok('H20 · EXPORT-4 · THE RUNG BY DRAWN SIZE (ruling 4): an actor takes 512 when card height × 2.1 × min(DPR, 2) exceeds ' + S0.mf.MF_RUNG_PX + ' device px. On the ' + DM.viewports.length + ' measured screens EVERY PHONE draws 256 at DPR 1, 2 and 3 (the most any phone draws is ' + Math.max(...table.filter((x) => x.tier === 'phone').map((x) => x.px2)) + ' px), every DPR-1 screen draws 256, and at DPR 2 the 512 rung goes to ' + at512.join(', ') + '. Driven through the glue on Mahabali: a 375 px phone card at DPR 2 draws ' + a.px + ' px on ' + a.rung + ', and at DPR 3 — with BOTH rungs in hand — still ' + f.px + ' px on ' + f.rung + ' (the stage caps DPR at 2); a laptop card at DPR 2 draws ' + b.px + ' px on ' + b.rung + ' (the stage\'s peak ' + b.peakMB + ' MB — one actor); the same card at DPR 1 draws ' + c.px + ' px on ' + c.rung + '; with only the 256 bytes in hand the 512 play FALLS BACK to ' + d.rung + ' and still manifests (' + d.diag.join('+') + '); with neither it hands the Hero to the classic path (' + e.ok + ', ' + e.diag.join('+') + ')',
       table.filter((x) => x.tier === 'phone').every((x) => x.d1 === 256 && x.d2 === 256 && x.d3 === 256) && table.every((x) => x.d1 === 256) &&
       J(at512) === J(['1024x1366', '1194x834', '1366x1024', '1440x900', '1680x1050', '1920x1080']) &&
       a.ok === true && a.rung === 256 && f.ok === true && f.rung === 256 && f.px === a.px && b.ok === true && b.rung === 512 && b.peakMB > 50 && c.rung === 256 && d.ok === true && d.rung === 256 && d.diag.indexOf('rung-fell-back') >= 0 &&
       e.ok === false && e.diag.indexOf('not-ready-at-play') >= 0, J({ table, a, f, b, c, d, e }));
    // H21 · every plate on every measured screen, through the game's own inlined player
    const L = (id) => JSON.parse(fs.readFileSync(path.join(MAN, 'effects', id, 'manifest.json'), 'utf8'));
    const MB = L('brahmastra'), MP = L('pashupata'), MV = L('vajra'), SI = L('sudarshana_invoke'), SS = L('sudarshana_strike');
    const law = (m, w) => m.scaleRule.cardWidths * w / (m.scaleRule.spanCell || m.scaleRule.ringDiameterCell) * m.cellSize.w;   // the pre-EXPORT-4 card-width law
    const rows = DM.viewports.map((v) => { const H = { cx: 0, cy: 0, halfW: v.half.w, halfH: v.half.h }, pl = (m, w) => EC.place(m, Object.assign({ w }, H));
      return { v, b: pl(MB, v.card.w), pa: pl(MP, v.card.w), va: pl(MV, v.card.w), si: pl(SI, v.hero.w), ss: pl(SS, v.hero.w), floor: 0.294 * v.half.h > Math.min(v.card.w, v.hero.w) }; });
    const p375 = rows.find((x) => x.v.vw === 375), phones = rows.filter((x) => x.v.tier === 'phone');
    const dz = (x, y) => Math.abs(x - y);
    ok('H21 · EXPORT-4 · EVERY SCREEN GETS ITS TRUE SIZE, through the game\'s own player on all ' + rows.length + ' measured screens. THE 375 PHONE IS UNCHANGED: Brahmastra ' + p375.b.w.toFixed(1) + ' (0.93 of the half, unclamped), Vajra ' + p375.va.w.toFixed(1) + ', the Sudarshana invocation ' + p375.si.w.toFixed(1) + ' and strike ' + p375.ss.w.toFixed(1) + ' — each exactly the card-width law, the floor idle — and Pashupatastra ' + p375.pa.w.toFixed(1) + ' against its certified 390.6. On EVERY phone the height clamp never engages (ruling 1) and the floor is idle through 390 px; on EVERY screen both row weapons sit inside the half (landscape laptops: Brahmastra ' + rows.filter((x) => x.v.tier === 'laptop').map((x) => x.b.w.toFixed(0) + '×' + x.b.h.toFixed(0)).join(', ') + '); where the floor engages (' + rows.filter((x) => x.floor).map((x) => x.v.vw + 'x' + x.v.vh).join(', ') + ') Vajra\'s height sits at ' + rows.filter((x) => x.floor).map((x) => (x.va.h / x.v.half.h).toFixed(2)).join(' / ') + ' of the half',
       dz(p375.b.w, 0.93 * p375.v.half.w) < 1e-9 && dz(p375.va.w, law(MV, p375.v.card.w)) < 1e-9 && dz(p375.si.w, law(SI, p375.v.hero.w)) < 1e-9 && dz(p375.ss.w, law(SS, p375.v.hero.w)) < 1e-9 && dz(p375.pa.w, 390.6) < 0.1 &&
       phones.every((x) => x.b.h < x.v.half.h && x.pa.h < x.v.half.h && dz(x.b.w, 0.93 * x.v.half.w) < 1e-9) &&
       rows.filter((x) => x.v.vw <= 390).every((x) => !x.floor && dz(x.va.w, law(MV, x.v.card.w)) < 1e-9 && dz(x.si.w, law(SI, x.v.hero.w)) < 1e-9 && dz(x.ss.w, law(SS, x.v.hero.w)) < 1e-9) &&
       rows.every((x) => x.b.h <= x.v.half.h + 1e-6 && x.pa.h <= x.v.half.h + 1e-6) &&
       rows.filter((x) => x.floor).every((x) => x.va.h / x.v.half.h >= 0.8 && x.va.h / x.v.half.h <= 0.99),
       J(rows.map((x) => ({ vp: x.v.vw + 'x' + x.v.vh, b: [+x.b.w.toFixed(1), +x.b.h.toFixed(1)], pa: [+x.pa.w.toFixed(1), +x.pa.h.toFixed(1)], va: +x.va.w.toFixed(1), floor: x.floor }))));
  }

  // ═══ H22 · HERO-FIT-1 A7: TOO SMALL TO SHOW — the classic path, and nothing waits ═══
  {
    const sideways = [['844x390', 73, 43.5], ['740x360', 43, 28.5]], runs = [];
    for (const [k, fh, top0] of sideways) for (const id of ['mahabali', 'indra']) {
      const S = actorSandbox({ field: { w: 518, h: fh }, cardH: 56, cellTop: { 0: top0, 1: -4 } }), b0 = S.mf.budget, d0 = S.decodes.length;
      const R = await manifest(S, id), diag = S.mf.MF.diag.filter((x) => x.card === id).map((x) => x.kind);
      runs.push({ k, id, r: R.r, diag, plan: !!R.plan, decodes: S.decodes.length - d0, budget: S.mf.budget === b0, waited: S.now - R.ranFrom, warns: S.warns.length, floats: R.floats.length });
    }
    const S1 = actorSandbox(), up = await manifest(S1, 'mahabali');
    const GL = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8'), at = GL.indexOf('async function mfManifest('), ask = GL.indexOf('if(mfTooSmall(id, ev, srcEl)){', at), firstAwait = GL.indexOf('await ', at);
    ok('H22 · HERO-FIT-1 A7 · TOO SMALL TO SHOW (owner ruling 2026-11-21): on a phone held sideways (the field 518×73 and 518×43 px, Hero cards 56 px) the glue asks Playback.placeFor FIRST — before any wait, decode or plan — and the field cannot hold the whole figure even at 1.4 card heights, so mfManifest hands the Hero straight back (false) to today\'s classic presentation: noted "too-small" (quiet, not a warning), no plan built, no atlas decoded, the watchdog budget untouched and no time spent (' + runs.map((x) => x.id + ' ' + x.k + ': ' + x.waited + ' ms').join(', ') + '); the same Hero on an upright field still manifests (' + up.r + ')',
       runs.every((x) => x.r === false && x.diag.indexOf('too-small') >= 0 && x.diag.indexOf('not-ready-at-play') < 0 && x.diag.indexOf('fell-back') < 0 && !x.plan && x.decodes === 0 && x.budget && x.waited === 0 && x.warns === 0 && x.floats === 0) &&
       up.r === true && at > 0 && ask > at && (firstAwait < 0 || ask < firstAwait) && /function mfTooSmall\(id, ev, srcEl\)\{/.test(GL), J({ runs, up: up.r, ask, firstAwait }));
  }

  // ═══ X · EXPORT-5: RESILIENCE — beats and clips keep each other honest ═══
  console.log('\n── X · resilience: the beat gate and the retry (EXPORT-5) ──');
  {
    // X1 · THE DESIGN FREEZE
    const all = []; (function walk(d) { fs.readdirSync(d).forEach((n) => { const q = path.join(d, n); if (fs.statSync(q).isDirectory()) walk(q); else all.push(q); }); })(MAN); all.sort();
    const digest = sha(all.map((f) => path.relative(MAN, f) + ' ' + sha(fs.readFileSync(f))).join('\n'));
    // EXPORT-7: the 77 reproduce their digest (the five Lanka files out, the registry without its one new route), and the ORIGINAL 73 theirs
    const esc = (t) => t.replace(/[\u007f-\uffff]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
    const regWithout = (drop) => { const r = JSON.parse(fs.readFileSync(path.join(MAN, 'registry.json'), 'utf8')); drop.forEach((k) => delete r.routes[k]); return esc(JSON.stringify(r, null, 2)) + '\n'; };
    // PASHU-V2: the earlier sets are reproduced with the v1 Pashupatastra pair substituted back (its recorded hashes)
    const fileSha = (f) => { const rel = path.relative(MAN, f); return rel === 'registry.json' ? null : (PIN.pashupataV1[rel] || sha(fs.readFileSync(f))); };
    const W1 = Object.keys(PIN.rebuildPacks), W1R = ['agneyastra', 'pavamana', 'kavacha', 'nagastra', 'tamasa'];   // WAVE1-CLIPS-1 (the rebuild): out of every earlier set
    const B3 = Object.keys(PIN.batch3Packs), B3R = ['sanjivani'];   // WAVE1-CLIPS-1 batch 3: out of every earlier set
    const digestOf = (out, drop) => sha(all.filter((f) => out.concat(W1, B3).indexOf(path.relative(MAN, f)) < 0).map((f) => path.relative(MAN, f) + ' ' + (path.relative(MAN, f) === 'registry.json' ? sha(regWithout(drop.concat(W1R, B3R))) : fileSha(f))).join('\n'));
    const digest82 = digestOf([], []);
    const digest82p2 = sha(all.filter((f) => W1.concat(B3).indexOf(path.relative(MAN, f)) < 0).map((f) => path.relative(MAN, f) + ' ' + (path.relative(MAN, f) === 'registry.json' ? sha(regWithout(W1R.concat(B3R))) : sha(fs.readFileSync(f)))).join('\n'));
    const digest102 = sha(all.filter((f) => B3.indexOf(path.relative(MAN, f)) < 0).map((f) => path.relative(MAN, f) + ' ' + (path.relative(MAN, f) === 'registry.json' ? sha(regWithout(B3R)) : sha(fs.readFileSync(f)))).join('\n'));
    const b3ok = B3.length === 8 && B3.every((rel) => sha(fs.readFileSync(path.join(MAN, rel))) === PIN.batch3Packs[rel]);
    const wok = W1.every((rel) => sha(fs.readFileSync(path.join(MAN, rel))) === PIN.rebuildPacks[rel]);
    const v2ok = Object.keys(PIN.pashupataV2).every((rel) => sha(fs.readFileSync(path.join(MAN, rel))) === PIN.pashupataV2[rel]);
    const NEW7 = Object.keys(PIN.lankaPacks), NEW6 = Object.keys(PIN.vasukiPacks);
    const digest77 = digestOf(NEW7, ['lankadahan']), digest73 = digestOf(NEW7.concat(NEW6), ['lankadahan', 'venomstrike']);
    ok('X1 · THE DESIGN FREEZE (owner, binding; batch 3 makes it 102 → 110: Sanjivani Corruption\'s eight pack files byte-identical to the lab\'s: ' + b3ok + ', and the 102 reproduce their digest with them out and the registry without its sanjivani route; WAVE1-CLIPS-1 made it 82 → 102: the twenty pack files — the five clips (Agneyastra, Pavamana, Dharma Kavacha and the regenerated Nagastra and Tamasa) and their large-screen sets — byte-identical to the lab\'s: ' + wok + ', and the 82 reproduce their digest with them out and the registry without its five routes) — every certified file in assets/manifest — ' + all.length + ' atlases, manifests, the chains, the registry and the faction effects — is byte-identical to the certified set (digest ' + digest.slice(0, 12) + '…); PASHU-V2 replaces Pashupatastra\'s pack (atlas + manifest, each byte-identical to the lab\'s certified v2 pack: ' + v2ok + ') and, with the v1 pair substituted back, the 82 reproduce their EXPORT-7 digest (' + digest82.slice(0, 12) + '…); EXPORT-7 extends it 77 → 82 with Lanka Dahan\'s chain and its two packs, the 77 still reproduce their digest (' + digest77.slice(0, 12) + '…, the registry without its one new route) and the ORIGINAL 73 theirs (' + digest73.slice(0, 12) + '…)',
       digest === PIN.certifiedAssets110 && all.length === 110 && b3ok && digest102 === PIN.certifiedAssets98 && wok && digest82p2 === PIN.certifiedAssets82p2 && v2ok && digest82 === PIN.certifiedAssets82 && digest77 === PIN.certifiedAssets77 && digest73 === PIN.certifiedAssets, J({ digest, digest102, digest82p2, digest82, digest77, digest73, v2ok, wok, b3ok }));

    // the player on a fake clock: every drawn cell with its time, and the cues as they fired
    const RATE = 1000 / 60;
    function drive(id, vfxT, gate, beatAt, capMs) {
      const spec = SPECS[id], clips = clipsOf(spec), cellIx = (sx, sy) => { for (let c = 0; c < clips.length; c++) { const k2 = clips[c].cells.findIndex((q) => q.x === sx && q.y === sy); if (k2 >= 0) return c + ':' + k2; } return '?'; };
      let now = 0, caps = 0; const draws = [];
      const g = { _op: 'source-over', setTransform() {}, clearRect() {}, drawImage(img, sx, sy) { draws.push([Math.round(now * 1000) / 1000, cellIx(sx, sy)]); }, set globalCompositeOperation(v) { this._op = v; }, get globalCompositeOperation() { return this._op; }, globalAlpha: 1 };
      const env = { now: () => now, canvas: { width: 710, height: 840, getContext: () => g }, dpr: 2, cardOf: (uid) => ({ cx: 120, cy: 60, w: 64, uid }), halfOf: (st) => ({ cx: 177.5, cy: st ? 104.5 : 314.5, top: st ? 0 : 210, w: 355, h: 209 }),
        loadAtlas: (m) => ({ source: {}, bytes: m.atlasSize.w * m.atlasSize.h * 4, close() {} }), render() {}, sound() {}, crack() {}, removal() {}, callout() {}, onDone() {}, onBeatLateCap: () => { caps++; } };
      const P = EC.createPlayer(env), run = P.play({ events: BATCH[id].events }, spec, { before: null, after: null }, { mode: 'full', choreoSpeed: vfxT, casterSeat: 0, beatGate: gate, beatCapMs: capMs });
      const impactT = run.plan.cues.find((c) => c.cue === 'impact').t; let beaten = beatAt == null, n = 0;
      while (!run.done && n++ < 6000) { const next = now + RATE; if (!beaten && next >= beatAt) { now = beatAt; P.beat(); beaten = true; } now = next; P.frame(now); }
      if (!beaten && gate) { now = beatAt; P.beat(); }
      return { run, draws, impactT, caps, impactDrawnAt: run.log.impactDrawnAt, cues: run.log.cues.map((c) => [c.cue, Math.round(c.at * 1000) / 1000]), travel: run.log.travel.map((q) => [Math.round(q.t), +q.x.toFixed(3), +q.y.toFixed(3), +q.rot.toFixed(5)]) };
    }
    const IDS = ['brahmastra', 'pashupata', 'sudarshana', 'vajra'], SPEEDS2 = [['normal', 1.3], ['fast', 0.78]];
    const impactCell = (id) => { const sp = SPECS[id]; return (sp.class === 'effect-chain' ? 1 : 0) + ':' + clipsOf(sp)[clipsOf(sp).length - 1].impact; };
    const preCell = (id) => { const sp = SPECS[id]; return (sp.class === 'effect-chain' ? 1 : 0) + ':' + (clipsOf(sp)[clipsOf(sp).length - 1].impact - 1); };

    // X2 · on time = byte-identical (the beat at the planned impact, or before it)
    const same = []; for (const id of IDS) for (const [sp, v] of SPEEDS2) {
      const base = drive(id, v, false, null), onT = drive(id, v, true, base.impactT), just = drive(id, v, true, base.impactT - 1);
      const key = (x) => J({ d: x.draws, c: x.cues, i: x.impactDrawnAt, t: x.travel });
      same.push({ id, sp, onTime: key(onT) === key(base), justBefore: key(just) === key(base), impactAt: Math.round(base.impactDrawnAt), cells: base.draws.length });
    }
    ok('X2 · ON-TIME BEATS ARE BYTE-IDENTICAL, all four effects at Normal AND Fast: with the beat arriving at the planned impact (or a millisecond before it) every drawn cell, every draw time, every cue, the impact instant and the chain\'s travel samples equal the ungated player\'s exactly — ' + same.map((x) => x.id + ' ' + x.sp + ' ' + x.cells + ' draws, impact ' + x.impactAt + ' ms').join(' · '),
       same.every((x) => x.onTime && x.justBefore), J(same));

    // X3 · a beat 1000 ms late: the pre-impact cell holds, the impact lands ON the beat, nothing is skipped, everything after shifts
    const late = IDS.map((id) => { const base = drive(id, 1.3, false, null), L = drive(id, 1.3, true, base.impactT + 1000);
      const inHold = L.draws.filter((d) => d[0] > base.impactT && d[0] < base.impactT + 1000);
      const post = (x, from) => x.draws.filter((d) => d[0] >= from).map((d) => d[1]).filter((c, i, a) => i === 0 || c !== a[i - 1]);
      const settle = (x) => (x.cues.find((c) => c[0] === 'settle') || [0, NaN])[1];
      return { id, beat: Math.round(base.impactT + 1000), impactDrawnAt: Math.round(L.impactDrawnAt), heldCells: [...new Set(inHold.map((d) => d[1]))], wantHeld: preCell(id), held: inHold.length,
               postSame: J(post(L, L.impactDrawnAt)) === J(post(base, base.impactDrawnAt)), settleShift: Math.round(settle(L) - settle(base)), shift: L.run.log.beat && Math.round(L.run.log.beat.shift) }; });
    ok('X3 · A BEAT 1000 ms LATE: each clip FREEZES on its pre-impact cell (the weapon at maximum tension) for the whole wait, lands its impact ON the beat, skips nothing, and runs its after-impact cells shifted by exactly the lateness — ' + late.map((x) => x.id + ': held ' + J(x.heldCells) + ' ×' + x.held + ', impact at ' + x.impactDrawnAt + ' for a beat at ' + x.beat + ', settle +' + x.settleShift).join(' · '),
       late.every((x) => J(x.heldCells) === J([x.wantHeld]) && x.held > 30 && x.impactDrawnAt >= x.beat && x.impactDrawnAt - x.beat <= RATE + 1 && x.postSame && Math.abs(x.settleShift - 1000) <= 1 && Math.abs(x.shift - 1000) <= 1), J(late));

    // X4 · THE NEGATIVE: the same late beat with the gate OFF lands the impact 1000 ms early — X3 can fail
    const early = IDS.map((id) => { const base = drive(id, 1.3, false, null), off = drive(id, 1.3, false, base.impactT + 1000); return { id, impactDrawnAt: Math.round(off.impactDrawnAt), beat: Math.round(base.impactT + 1000) }; });
    ok('X4 · THE NEGATIVE (falsifiable): with the hold disabled the same 1000 ms-late beat finds each impact already drawn ~1000 ms EARLY (' + early.map((x) => x.id + ' ' + x.impactDrawnAt + ' vs ' + x.beat).join(' · ') + ') — exactly the defect X3 catches',
       early.every((x) => x.beat - x.impactDrawnAt > 950));

    // X5 · the cap: no beat within 1500 ms → the clip stands down, no impact drawn; X7 · an early beat is today's behaviour
    const capped = IDS.map((id) => { const base = drive(id, 1.3, false, null), C = drive(id, 1.3, true, base.impactT + 5000); return { id, done: C.run.done, capAt: C.run.log.beatLateCap && Math.round(C.run.log.beatLateCap - base.impactT), impact: C.impactDrawnAt, caps: C.caps }; });
    const earlyBeat = IDS.map((id) => { const base = drive(id, 1.3, false, null), E = drive(id, 1.3, true, base.impactT - 300); const key = (x) => J({ d: x.draws, c: x.cues }); return { id, same: key(E) === key(base) }; });
    ok('X5 · THE CAP: a beat that has not come 1500 ms after the planned impact stands the clip down — cleared and released, its impact NEVER drawn, the glue told once (' + capped.map((x) => x.id + ' at +' + x.capAt + ' ms').join(' · ') + '); and X7 · an EARLY beat is today\'s behaviour exactly (' + earlyBeat.map((x) => x.id + ' ' + (x.same ? 'identical' : 'DIFFERS')).join(' · ') + ')',
       capped.every((x) => x.done && x.capAt >= 1500 && x.capAt <= 1500 + RATE + 1 && x.impact == null && x.caps === 1) && earlyBeat.every((x) => x.same), J({ capped, earlyBeat }));

    // X6 · Sudarshana's bite 800 ms late: the strike impact lands on the bite; the travel pose is frozen at its arrival through the hold
    { const base = drive('sudarshana', 1.3, false, null), L = drive('sudarshana', 1.3, true, base.impactT + 800);
      const held = L.travel.filter((q) => q[0] > base.impactT && q[0] < base.impactT + 800), poses = [...new Set(held.map((q) => q.slice(1).join(',')))];
      ok('X6 · SUDARSHANA\'S BITE 800 ms LATE: the strike\'s impact lands on the bite (' + Math.round(L.impactDrawnAt) + ' for a bite at ' + Math.round(base.impactT + 800) + ') and through the whole hold the disc keeps ONE pose — its arrival point (' + (poses[0] || '?') + ', ' + held.length + ' frames)',
         L.impactDrawnAt >= base.impactT + 800 && L.impactDrawnAt - (base.impactT + 800) <= RATE + 1 && poses.length === 1 && held.length > 30, J({ poses, n: held.length })); }

    // X8 · the glue: the classic sprite takes a beat that comes past the cap; an on-time beat is heard by the clip
    { const run2 = async (id, beatLate) => { const S = sandbox(); await S.fx.fxBoot(); await S.fx.fxPrefetch(id); await flush();
        const r = S.fx.fxCast(card(id), castEv(id)[0], castEv(id), {}); let fired = 0; const owns = id === 'vajra' ? null : S.fx.fxOwnsMoment(id, () => { fired++; });   // the play-moment route is asked at the cast; Vajra is asked at its destroy beat
        await flush(); const t0 = S.now, impactT = r.plan.cues.find((c) => c.cue === 'impact').t;
        const stepTo = (ms) => { while (S.now - t0 < ms) S.tick(16); };
        stepTo(beatLate ? impactT + 1600 : impactT - 5);
        const ownsAtBeat = id === 'vajra' ? S.fx.fxOwnsMoment('vajra') : null;
        const beatEv = castEv(id).find((e) => e.type === (id === 'pashupata' ? 'damage' : 'destroy'));
        S.fx.fxBeatFrom(beatEv); stepTo((beatLate ? impactT + 1600 : impactT) + 200);
        return { id, owns, fired, ownsAtBeat, capped: !!r.log.beatLateCap, impact: r.log.impactDrawnAt != null, diag: S.fx.FX.diag.map((d) => d.kind) }; };
      const B = await run2('brahmastra', true), V = await run2('vajra', true), OT = await run2('brahmastra', false);
      ok('X8 · THE CLASSIC PATH TAKES A BEAT PAST THE CAP, through the live glue: Brahmastra (its sprite held since the cast) fires its classic sprite ONCE, on the late beat (' + B.fired + '); Vajra\'s destroy-moment ownership test fails once the clip has stood down (' + V.ownsAtBeat + '), so its classic sprite fires as yesterday; beat-late-cap is a diagnostic, never narrated; and an ON-TIME beat is heard by the clip, which lands its impact (' + OT.impact + ', sprite ' + OT.fired + ')',
         B.capped && B.fired === 1 && !B.impact && B.diag.indexOf('beat-late-cap') >= 0 && V.capped && V.ownsAtBeat === false && OT.impact && OT.fired === 0 && !OT.capped, J({ B, V, OT })); }

    // X9 · THE RETRY (effects): a 404 once is retried after the backoff; a permanent 404 costs exactly 1 + 3 fetches however often the hand
    // renders; bad bytes are evicted and refetched, and the next cast plays
    { const u = 'assets/manifest/effects/vajra/atlas.webp', countOf = (S) => S.fetched.filter((f) => f[0] === u).length;
      let once = true; const S1 = sandbox({ fetchFail: (rel) => { if (rel === u && once) { once = false; return true; } return false; } }); await S1.fx.fxBoot();
      await S1.fx.fxPrefetch('vajra'); await flush(); const afterFail = { ready: S1.fx.fxReady('vajra'), n: countOf(S1) };
      await S1.fx.fxPrefetch('vajra'); await flush(); const tooSoon = countOf(S1);
      S1.advance(2001); await S1.fx.fxPrefetch('vajra'); await flush(); const retried = { ready: S1.fx.fxReady('vajra'), n: countOf(S1) };
      const S2 = sandbox({ fetchFail: (rel) => rel === u }); await S2.fx.fxBoot(); S2.ctx.G = { players: [{ hand: [card('vajra')] }, { hand: [] }] };
      for (let k = 0; k < 300; k++) { S2.fx.fxPrefetchHands(); await flush(); S2.advance(250); }   // 300 renders over 75 s
      const permanent = { n: countOf(S2), gaveUp: !!(S2.fx.ASSET_RETRY.s[Object.keys(S2.fx.ASSET_RETRY.s).find((k2) => /vajra\/atlas/.test(k2))] || {}).gaveUp };
      let bad = true; const S3 = sandbox({ decodeFails: () => { if (bad) { bad = false; return true; } return false; } }); await S3.fx.fxBoot();
      await S3.fx.fxPrefetch('vajra'); await flush();
      const r1 = S3.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {}); await flush(); await flush(); S3.tick(16);
      const evicted = { ready: S3.fx.fxReady('vajra'), errors: r1 && r1.log.loadErrors.length };
      await S3.fx.fxPrefetch('vajra'); await flush(); const soon = S3.fx.fxReady('vajra');
      S3.advance(2001); await S3.fx.fxPrefetch('vajra'); await flush(); const refetched = S3.fx.fxReady('vajra');
      const r2 = S3.fx.fxCast(card('vajra'), castEv('vajra')[0], castEv('vajra'), {}); await flush(); await flush(); S3.tick(16);
      const plays = !!r2 && r2.log.loadErrors.length === 0 && r2.log.ready.strike != null;
      ok('X9 · THE RETRY, effects (owner ruling 3): a 404 once leaves Vajra not ready (' + J(afterFail) + '), asking again inside the backoff fetches nothing (' + tooSoon + '), and after 2 s the retry lands it (' + J(retried) + '); a PERMANENT 404 costs exactly ' + permanent.n + ' fetches across 300 hand renders in 75 s (1 + 3 retries at 2/8/30 s) and then gives up (' + permanent.gaveUp + ') — never a fetch per render; BAD BYTES are evicted at the failed decode (ready ' + evicted.ready + '), not refetched inside the backoff (' + soon + '), refetched after it (' + refetched + '), and the next cast plays its clip (' + plays + ')',
         afterFail.ready === false && afterFail.n === 1 && tooSoon === 1 && retried.ready === true && retried.n === 2 && permanent.n === 4 && permanent.gaveUp &&
         evicted.ready === false && evicted.errors === 1 && soon === false && refetched === true && plays, J({ afterFail, tooSoon, retried, permanent, evicted, soon, refetched, plays })); }

    // X10 · THE RETRY (actors): the EXPORT-4 per-render retry is bounded; bad actor bytes are evicted and refetched
    { const u = 'assets/manifest/actors/hanuman/atlas_256.webp';
      const S = actorSandbox({ missing: (rel) => rel === u }); await S.mf.mfBoot(); const P = heroPlay('hanuman'); S.ctx.G = P.g;
      for (let k = 0; k < 300; k++) { S.mf.mfPrefetchHands(); await flush(); S.advance(250); }
      const n = S.fetched.filter((f) => f === u).length;
      let bad = true; const S2 = actorSandbox({ decodeFails: () => { if (bad) { bad = false; return true; } return false; } }); await S2.mf.mfBoot();
      const P2 = heroPlay('hanuman'); S2.ctx.G = P2.g; await S2.mf.mfPrefetch('hanuman', 256); await flush();
      let threw = false; try { await S2.mf.mfDecode('hanuman', 256); } catch (e) { threw = true; }
      const evicted = !S2.mf.mfReady('hanuman', 256);
      S2.advance(2001); await S2.mf.mfPrefetch('hanuman', 256); await flush(); const back = S2.mf.mfReady('hanuman', 256);
      let decoded = false; try { await S2.mf.mfDecode('hanuman', 256); decoded = true; } catch (e) {}
      ok('X10 · THE RETRY, actors (owner ruling 4 — the EXPORT-4 per-render retry fixed): a permanently missing actor atlas costs exactly ' + n + ' fetches across 300 hand renders in 75 s, never one per render; a refused decode evicts the actor\'s bytes (' + evicted + '), the refetch after the backoff restores them (' + back + ') and they decode (' + decoded + ')',
         n === 4 && threw && evicted && back && decoded, J({ n, threw, evicted, back, decoded })); }
  }

  // ═══ Y · EXPORT-6: VASUKI VENOM STRIKE — the rise at the cast, the flood at the empowered drain ═══
  console.log('\n── Y · Vasuki Venom Strike in the live game (EXPORT-6) ──');
  {
    const VSR = loadSpec(REG.routes.venomstrike.spec), VSF = loadSpec(REG.routes.venomstrike.drain.spec);
    const shaOf = (rel) => sha(fs.readFileSync(path.join(MAN, rel)));
    // Y1 · the packs are the certified lab packs (recorded here, never read from the lab — G2), registered as one route with a nested drain
    const packs = Object.keys(PIN.vasukiPacks).map((rel) => ({ rel, ok: shaOf(rel) === PIN.vasukiPacks[rel] }));
    const rt = REG.routes.venomstrike;
    const sizes = [VSR, VSF].map((m) => { const b = fs.readFileSync(path.join(path.dirname(m.__file), m.atlas)), px = webpSize(b); return { px, want: m.atlasSize, bytes: b.length, dec: m.atlasSize.w * m.atlasSize.h * 4 }; });
    ok('Y1 · THE TWO VASUKI PACKS ARE THE CERTIFIED LAB PACKS: all four files match the hashes recorded from the LAB-24 certification (' + packs.map((x) => x.rel.split('/')[1] + '/' + x.rel.split('/')[2] + (x.ok ? ' ✓' : ' ✗')).join(', ') + '), both validate under the page\'s own player — the RISE an arming clip (no impact), the FLOOD an empowered-drain clip (impact cell ' + VSF.impact + ' = f' + String(VSF.cells[VSF.impact].src).padStart(3, '0') + '), each sized as a HEIGHT fraction of its half (' + VSR.scaleRule.heightFraction + ') — and they are registered as ONE route: venomstrike → ' + rt.replaces + ' at the ' + rt.moment + ', its nested drain → ' + rt.drain.replaces + ' at the ' + rt.drain.moment + '. Atlases ' + sizes.map((z) => (z.bytes / 1024).toFixed(0) + ' KB, ' + (z.dec / 1048576).toFixed(2) + ' MB decoded').join(' · ') + ', each under the E1 cap',
       packs.length === 4 && packs.every((x) => x.ok) && EC.validate(VSR).ok && EC.validate(VSF).ok && VSR.moment === 'arming' && VSR.impact === null && VSF.moment === 'empowered-drain' && VSF.impact === 14 && VSF.cells[14].src === 77 &&
       VSR.scaleRule.heightFraction === 1 && VSF.scaleRule.heightFraction === 1 && VSR.scaleRule.halfFraction == null && rt.spec === 'effects/venomstrike_rise/manifest.json' && rt.replaces === 'sprVenomSurge' && rt.moment === 'play' &&
       rt.drain && rt.drain.spec === 'effects/venomstrike_flood/manifest.json' && rt.drain.replaces === 'sprVenomDrain' && rt.drain.moment === 'drain' && sizes.every((z) => z.px && z.px.w === z.want.w && z.px.h === z.want.h && z.dec <= EC.E1.capBytes), J({ packs, sizes }));

    // the engine's own Venom Strike boards (a small builder — the lab's fixtures are not read from here, G2)
    function vsBuild(seat, o) {
      o = o || {};
      const deva = 1 - seat, nagaUnits = ['Naga Warrior', 'Naga Sadhu', 'Naga Archer', 'Naga Enchantress', 'Kaliya', 'Ulupi', 'Naga Hatchling', 'Ashvatara'];
      const nd = (o.noStrike ? [] : ['Vasuki Venom Strike']).concat(o.twoStrikes ? ['Vasuki Venom Strike'] : [], o.karkotaka ? ['Karkotaka'] : [], nagaUnits).slice(0, 12);
      const dd = ['Marut', 'Gandharva', 'Chandra Dev', 'Deva Soldier', 'Kubera', 'Narada', 'Urvashi', 'Brihaspati', 'Vishwakarma', 'Agni', 'Yama', 'Indra'];
      for (let seed = 1; seed < 2000; seed++) {
        let x = seed; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
        const decks = seat === 0 ? [nd, dd] : [dd, nd], sc = { p0Deck: decks[0], p1Deck: decks[1], p0Hand: decks[0].slice(0, 10), p1Hand: decks[1].slice(0, 10), mulligan: 0 };
        if (o.deciding) sc.winTarget = 1;
        const g = E.newGame({ rng, p0: 'You', p1: 'Opponent', realm: 'mrityulok', p0Faction: seat === 0 ? 'nagas' : 'devas', p1Faction: seat === 1 ? 'nagas' : 'devas', scenario: sc });
        if (g.turn !== deva) continue;
        let good = true; const act = (who, name) => { if (!good || g.turn !== who) { good = false; return; } if (name === 'pass') { E.pass(g, who); return; } const h = g.players[who].hand.findIndex((c) => c.n === name); if (h < 0 || E.playableIndices(g, who).indexOf(h) < 0) { good = false; return; } E.playCard(g, who, h); };
        const out = { seat, casts: [] };
        const dl = o.noEnemyUnits ? [] : ['Marut', 'Gandharva', 'Chandra Dev'], nl = (o.karkotaka ? ['Karkotaka'] : ['Naga Warrior']).concat(o.noStrike ? ['Naga Sadhu'] : ['Vasuki Venom Strike'], o.twoStrikes ? ['Vasuki Venom Strike'] : []);
        if (o.noEnemyUnits) act(deva, 'pass');
        for (let i = 0; i < Math.max(dl.length, nl.length) && good; i++) {
          if (i < dl.length && g.turn === deva) act(deva, dl[i]);
          if (i < nl.length && good) { const e0 = g.events.length; act(seat, nl[i]); if (nl[i] === 'Vasuki Venom Strike') out.casts.push(g.events.slice(e0)); }
        }
        if (!good) continue;
        const rec = () => ({ round: g.round, striker: g.players[seat].venomStrike === g.round ? seat : (g.players[deva].venomStrike === g.round ? deva : -1), e0: g.events.length });
        if (!g.players[1 - g.turn].passed) { const r = rec(); act(g.turn, 'pass'); if (!good) continue; out.firstPass = { events: g.events.slice(r.e0), striker: r.striker }; }
        if (g.round !== 1 || g.over) continue;
        const r = rec(); act(g.turn, 'pass'); if (!good || (g.round === 1 && !g.over)) continue;
        out.drain = { events: g.events.slice(r.e0), striker: r.striker, over: !!g.over };
        out.names = [g.players[0].name, g.players[1].name];
        return out;
      }
      return null;
    }
    const VSB = [0, 1].map((s) => vsBuild(s));
    const HALVES = { '.half.me': { left: 0, top: 322, width: 373, height: 229, right: 373, bottom: 551 }, '.half.opp': { left: 0, top: 91, width: 373, height: 229, right: 373, bottom: 320 } };
    const gFor = (names, round, flags) => ({ round: round || 1, players: [0, 1].map((i) => ({ name: names[i], venomStrike: flags ? flags[i] : 0, units: [], heroes: [], discard: [], hand: [] })) });

    // Y2 · the rise through the live glue, both seats: ready → the clip owns the cast (the classic surge held); not ready → the classic surge
    const Y2 = [];
    for (const seat of [0, 1]) {
      const ev = VSB[seat].casts[0], S = sandbox({ halves: HALVES, ownerPi: () => seat }); await S.fx.fxBoot(); await S.fx.fxPrefetch('venomstrike'); await flush();
      const r = S.fx.fxCast({ id: 'venomstrike', n: 'Vasuki Venom Strike', t: 'astra' }, ev[0], ev, {}); let fired = 0; const owns = S.fx.fxOwnsMoment('venomstrike', () => { fired++; });
      const pl = r && r.places[0], half = seat === 0 ? HALVES['.half.me'] : HALVES['.half.opp'];
      const Sn = sandbox({ halves: HALVES, ownerPi: () => seat }); await Sn.fx.fxBoot();
      const rn = Sn.fx.fxCast({ id: 'venomstrike', n: 'Vasuki Venom Strike', t: 'astra' }, ev[0], ev, {}); let firedN = 0; const ownsN = Sn.fx.fxOwnsMoment('venomstrike', () => { firedN++; }); if (!ownsN) firedN++;
      Y2.push({ seat, clip: !!(r && r.plan.clip), arming: !!(r && r.plan.arming), impactCues: r ? r.plan.cues.filter((c) => c.cue === 'impact').length : -1, place: r && r.plan.segments[0].place, owns, fired,
                onCasterHalf: !!pl && Math.abs(pl.h - half.height) < 1e-6 && Math.abs(pl.y - half.top) < 1e-6 && Math.abs(pl.y + pl.h - half.bottom) < 1e-6, beatWant: S.fx.FX.beatWant, notReady: rn === null && !ownsN && firedN === 1 });
    }
    ok('Y2 · THE RISE, through the live glue, both seats: Venom Strike\'s cast starts an ARMING clip (no impact cue, no beat to wait for) on the CASTER\'s half — height-fit, top and bottom on the half\'s borders — and the clip owns the cast, so the classic sprVenomSurge is held (fired ' + Y2.map((x) => x.fired).join(' / ') + '); a cast whose bytes never arrived (a staked opponent\'s first cast: no hand to prefetch from) returns null and the classic surge fires, exactly as yesterday',
       Y2.every((x) => x.clip && x.arming && x.impactCues === 0 && x.place === 'caster-half-bottom' && x.owns === true && x.fired === 0 && x.onCasterHalf && x.beatWant === null && x.notReady), J(Y2));

    // Y3 · the ready-anchored rise (ruling A): a slow decode still opens on cell 0; past the cast beat's settle the classic surge fires once
    const riseWith = async (seat, decodeAtMs) => {
      let release = null; const gate = new Promise((res) => { release = res; });
      const S = sandbox({ halves: HALVES, ownerPi: () => seat, decodeGate: gate }); await S.fx.fxBoot(); await S.fx.fxPrefetch('venomstrike'); await flush();
      const ev = VSB[seat].casts[0], r = S.fx.fxCast({ id: 'venomstrike', n: 'Vasuki Venom Strike', t: 'astra' }, ev[0], ev, {});
      let fired = 0; S.fx.fxOwnsMoment('venomstrike', () => { fired++; });
      const t0 = S.now; let n = 0;
      while (r && !r.done && n++ < 400) { if (decodeAtMs != null && release && S.now - t0 >= decodeAtMs) { release(); release = null; await flush(); await flush(); } S.tick(1000 / 60); }
      return { r, first: r && r.log.drawn[0], cells: r && new Set(r.log.drawn).size, started: r && r.log.clipStartedAt, late: r && r.log.armingLate, fired, bound: r && r.plan.timeline.castBeatMs };
    };
    const y3 = [await riseWith(0, 300), await riseWith(1, 700)], y3late = [await riseWith(0, null), await riseWith(1, null)];
    ok('Y3 · THE RISE IS NEVER PARTIAL (ruling A): with the decode landing ' + [300, 700].join(' / ') + ' ms after the cast, the rise still opens on CELL ' + y3.map((x) => x.first).join(' / ') + ' and plays all ' + VSR.cells.length + ' cells, its clock started at the decode (' + y3.map((x) => Math.round(x.started)).join(' / ') + ' ms) — and with no decode by the cast beat\'s settle (' + Math.round(y3late[0].bound) + ' ms) the rise stands down, never drawing a cell, and the classic sprVenomSurge fires ONCE (' + y3late.map((x) => x.fired).join(' / ') + ')',
       y3.every((x) => x.first === 0 && x.cells === 55 && x.started >= 300 - 1 && x.late == null && x.fired === 0) && y3late.every((x) => x.r && x.r.log.drawn.length === 0 && x.late != null && x.fired === 1), J(y3.concat(y3late).map((x) => [x.first, x.cells, x.started && Math.round(x.started), x.late && Math.round(x.late), x.fired])));

    // Y4 · the flood through the live glue: armed at the empowered toast, its eruption heard on the FIRST venom event (the EXPORT-5 gate)
    const flood = async (seat, beatDelay) => {
      const d = VSB[seat].drain, S = sandbox({ halves: HALVES, ownerPi: (u) => (VSB[seat].names && d.events.some((e) => e.type === 'venom' && e.targetUids.indexOf(u) >= 0)) ? 1 - seat : seat });
      S.ctx.G = gFor(VSB[seat].names); await S.fx.fxBoot(); await S.fx.fxPrefetch('venomstrike:drain'); await flush();
      const toast = d.events.find((e) => e.type === 'toast'); let fired = 0;
      const picked = S.fx.vsDrainPick(toast, d.events, d.striker), owned = picked && S.fx.fxVenomDrain(toast, d.events, d.striker, {}, () => { fired++; });
      const r = S.fx.FX.run; if (!r) return { picked, owned, fired, r: null };
      const impactT = r.plan.cues.find((c) => c.cue === 'impact').t, t0 = S.now, firstVenom = d.events.find((e) => e.type === 'venom');
      let beaten = beatDelay == null, n = 0;
      while (!r.done && n++ < 600) { if (!beaten && S.now - t0 >= impactT + beatDelay) { S.fx.fxBeatFrom(firstVenom); beaten = true; } await flush(); S.tick(1000 / 60); }
      if (!beaten) S.fx.fxBeatFrom(firstVenom);
      const held = [...new Set((r.log.bySegment.strike || []).filter((c, i, a) => true))];
      return { picked, owned, fired, r, impactT, impactAt: r.log.impactDrawnAt, beat: r.log.beat, cap: r.log.beatLateCap, place: r.plan.segments[0].place, seq: r.log.bySegment.strike || [] };
    };
    const onT = [await flood(0, -1000 / 60), await flood(1, -1000 / 60)], lateF = await flood(0, 1000), capF = await flood(1, 5000);
    const heldCell = (x) => x.seq && x.seq.indexOf(14) > 0 ? x.seq[x.seq.indexOf(14) - 1] : null;
    ok('Y4 · THE FLOOD, through the live glue: the empowered drain\'s toast is picked, the flood is armed on the ENEMY half (' + onT.map((x) => x.place).join(' / ') + ') and holds the classic plate; its eruption (cell 14 = f077) lands on the drain\'s FIRST venom beat — on time at ' + onT.map((x) => Math.round(x.impactAt)).join(' / ') + ' ms for a planned ' + Math.round(onT[0].impactT) + ' (no hold); a beat 1000 ms late holds the pre-impact cell (cell ' + heldCell(lateF) + ' = f076) and erupts on it (' + Math.round(lateF.impactAt) + ' ms); past the 1500 ms cap the flood stands down and the classic sprVenomDrain fires ONCE, on the late beat (' + capF.fired + ')',
       onT.concat([lateF, capF]).every((x) => !!x.r) && onT.every((x) => x.picked && x.owned && x.fired === 0 && x.place === 'enemy-half-bottom' && x.beat === null && Math.abs(x.impactAt - x.impactT) <= 1000 / 60 + 1) &&
       lateF.beat && Math.abs(lateF.beat.late - 1000) < 1000 / 60 + 1 && heldCell(lateF) === 13 && lateF.impactAt >= lateF.impactT + 1000 - 1 && lateF.fired === 0 && capF.cap != null && capF.impactAt == null && capF.fired === 1,
       J({ onT: onT.map((x) => [x.impactAt, x.beat]), late: [lateF.beat, heldCell(lateF), lateF.impactAt], cap: [capF.cap, capF.fired] }));

    // Y5–Y7 · THE TRUTH TABLE, from the engine: which drains flood (the pick), once per drain
    const rows = [];
    for (const seat of [0, 1]) for (const [k, o] of [['empowered', {}], ['twoStrikes', { twoStrikes: true }], ['deciding', { deciding: true }], ['ordinary', { noStrike: true }], ['karkotaka', { karkotaka: true }], ['noEnemyUnits', { noEnemyUnits: true }]]) {
      const b = vsBuild(seat, o); if (!b) { rows.push({ seat, k, built: false }); continue; }
      const S = sandbox({ halves: HALVES }); S.ctx.G = gFor(b.names);
      const pickIn = (x) => x ? x.events.filter((e) => S.fx.vsDrainPick(e, x.events, x.striker)).length : 0;
      rows.push({ seat, k, built: true, drainPicks: pickIn(b.drain), firstPassPicks: pickIn(b.firstPass), toasts: b.drain.events.filter((e) => e.type === 'toast').map((e) => e.text), venoms: b.drain.events.filter((e) => e.type === 'venom').length, striker: b.drain.striker, over: b.drain.over, casts: b.casts.length });
    }
    const R = (s, k) => rows.find((x) => x.seat === s && x.k === k);
    ok('Y5 · THE FLOOD PLAYS where the engine empowers the drain (both seats): the empowered round-end drain (toast "' + R(0, 'empowered').toasts[0] + '", ' + R(0, 'empowered').venoms + ' Units drained) — picked ONCE; two Venom Strikes in one round (one flag, one drain) — once; the round that ends the match (the drain precedes the match check) — once',
       [0, 1].every((s) => ['empowered', 'twoStrikes', 'deciding'].every((k) => R(s, k).built && R(s, k).drainPicks === 1 && R(s, k).striker === s)) && [0, 1].every((s) => R(s, 'twoStrikes').casts === 2 && R(s, 'deciding').over), J(rows));
    ok('Y6 · NO FLOOD where the engine does not empower the drain (both seats): an ORDINARY drain (toast −1, no striker), a KARKOTAKA round (the round-end drain is skipped; only the flat −1 early tick fires, on the first pass) and NO enemy Units (no drain, no toast) — the pick never fires, so neither the flood nor the classic plate plays',
       [0, 1].every((s) => R(s, 'ordinary').built && R(s, 'ordinary').drainPicks === 0 && R(s, 'ordinary').striker === -1 && R(s, 'karkotaka').drainPicks === 0 && R(s, 'karkotaka').firstPassPicks === 0 && R(s, 'karkotaka').toasts.length === 0 && R(s, 'noEnemyUnits').drainPicks === 0 && R(s, 'noEnemyUnits').toasts.length === 0), J(rows.filter((x) => ['ordinary', 'karkotaka', 'noEnemyUnits'].indexOf(x.k) >= 0)));
    const one = onT.map((x, i) => ({ venoms: VSB[i].drain.events.filter((e) => e.type === 'venom').length, impacts: x.r ? x.r.plan.cues.filter((c) => c.cue === 'impact').length : 0, starts: x.r ? x.r.plan.cues.filter((c) => c.cue === 'clip-start').length : 0 }));
    { const S = sandbox({ halves: HALVES, ownerPi: () => 1 }); S.ctx.G = gFor(VSB[0].names); await S.fx.fxBoot(); await S.fx.fxPrefetch('venomstrike:drain'); await flush();
      const d = VSB[0].drain, toast = d.events.find((e) => e.type === 'toast'); S.fx.fxVenomDrain(toast, d.events, 0, {}, () => {});
      const wants = []; for (const e of d.events.filter((x) => x.type === 'venom')) { wants.push(!!S.fx.FX.beatWant); S.fx.fxBeatFrom(e); }
      ok('Y7 · ONE FLOOD PER DRAIN: the empowered drain hits ' + one.map((x) => x.venoms).join(' / ') + ' Units, one venom beat each, and the flood is ONE half-plate — one clip-start, one impact cue — and it hears only the FIRST venom beat (listening before each: ' + J(wants) + ')',
         one.every((x) => x.venoms === 3 && x.impacts === 1 && x.starts === 1) && J(wants) === J([true, false, false]), J({ one, wants })); }

    // Y8 · THE SIDE CHECK (ruling B): the striker's OWN drain names the drained player; a −3 toast naming the striker's own side is never picked
    const y8 = [0, 1].map((seat) => { const d = VSB[seat].drain, S = sandbox(); S.ctx.G = gFor(VSB[seat].names);
      const decoy = { type: 'toast', abilityName: 'Venom', text: 'Venom drains ' + VSB[seat].names[seat] + '’s Units −3' }, real = d.events.find((e) => e.type === 'toast'), evs = [decoy].concat(d.events);
      return { seat, decoy: S.fx.vsDrainPick(decoy, evs, seat), real: S.fx.vsDrainPick(real, evs, seat) }; });
    const site = between("if(ev.abilityName==='Venom'){", "factionToast(ev.abilityName, ev.text); await cDelay(620); return; }") || '';
    ok('Y8 · THE DRAIN SIDE-CHECK (ruling B — it also corrects the classic plate in Naga mirrors): a −3 Venom toast that drains the STRIKER\'s own side (placed first) is not picked (' + y8.map((x) => x.decoy).join(' / ') + '), the real one is (' + y8.map((x) => x.real).join(' / ') + '); the drain site asks vsDrainPick and hands the moment to fxVenomDrain — sprVenomDrain is called only as that function\'s classic fallback, and sprVenomSurge only behind the rise\'s ownership test',
       y8.every((x) => x.decoy === false && x.real === true) && /if\(vsDrainPick\(ev, evs, np\)\)\{/.test(site) && /fxVenomDrain\(ev, evs, np, snap, \(\)=>VFX\.sprVenomDrain\(/.test(site) &&
       (HTML.match(/VFX\.sprVenomDrain\(/g) || []).length === 1 && (HTML.match(/VFX\.sprVenomSurge\(/g) || []).length === 1 && /fire=\(\)=>VFX\.sprVenomSurge\([^;]+\); if\(!fxOwnsMoment\('venomstrike', fire\)\) fire\(\);/.test(HTML), J(y8));

    // Y9 · THE STAKED ROAD (ruling C): the striker from the cast's own play event, by ABSOLUTE seat
    const y9 = (() => { const S = sandbox(); const ev = VSB[1].casts[0];
      S.ctx.G = gFor(['You', 'Opponent'], 1); S.fx.vsNoteCasts(ev, 1); const fromEvent = S.fx.vsStriker();
      S.ctx.G.round = 2; const stale = S.fx.vsStriker();
      S.ctx.G = gFor(['You', 'Opponent'], 1, [1, 0]); const fromFlag = S.fx.vsStriker();
      return { fromEvent, stale, fromFlag, cast: S.fx.VS.cast }; })();
    const vsSrc = fnBody('vsStriker') || '', runA = HTML.slice(HTML.indexOf('function runAction(mutate, opts={}){'), HTML.indexOf('function runAction(mutate, opts={}){') + 3000);   // (fnBody stops at the opts={} default)
    ok('Y9 · THE STAKED ROAD (ruling C): the staked view carries no venomStrike flag, so the cast\'s own play event is recorded (seat ' + (y9.cast && y9.cast.seat) + ', round ' + (y9.cast && y9.cast.round) + ') and names the striker (' + y9.fromEvent + '); a record from another round names no one (' + y9.stale + '); on the engine roads the flag answers (' + y9.fromFlag + '). The striker is an ABSOLUTE seat (vsStriker never reads ME/OPP — the old capture\'s relative seat is gone), captured before the mutate, the casts noted after it, and a new match forgets the last one\'s cast',
       y9.fromEvent === 1 && y9.stale === -1 && y9.fromFlag === 0 && !/\bME\b|\bOPP\b/.test(vsSrc) && /venomStrikeNpAtAction = vsStriker\(\);/.test(runA) && /vsNoteCasts\(evs, opts\.actor\)/.test(runA) &&
       runA.indexOf('venomStrikeNpAtAction = vsStriker()') < runA.indexOf('mutate();') && runA.indexOf('vsNoteCasts(evs') > runA.indexOf('mutate();') && /function resetChoreo\(\)\{[^\n]*VS\.cast=null;/.test(HTML), J(y9));

    // Y10 · THE PREFETCH (ruling A: hand entry only): both packs' bytes arrive with the card; a failed drain fetch rides the shared retry, and fails open
    const y10 = await (async () => { const S = sandbox(); S.ctx.G = { round: 1, players: [{ name: 'You', hand: [{ id: 'venomstrike' }] }, { name: 'Opponent', hand: [] }] }; await S.fx.fxBoot();
      S.fx.fxPrefetchHands(); await flush(); await flush(); await flush();
      const got = S.fetched.map((f) => f[0]), both = ['assets/manifest/effects/venomstrike_rise/atlas.webp', 'assets/manifest/effects/venomstrike_flood/atlas.webp'].every((u) => got.indexOf(u) >= 0);
      const u = 'assets/manifest/effects/venomstrike_flood/atlas.webp', S2 = sandbox({ fetchFail: (rel) => rel === u, halves: HALVES }); S2.ctx.G = gFor(VSB[0].names); S2.ctx.G.players[0].hand = [{ id: 'venomstrike' }];
      await S2.fx.fxBoot(); S2.fx.fxPrefetchHands(); await flush(); await flush(); await flush();
      const rec = S2.fx.ASSET_RETRY.s[Object.keys(S2.fx.ASSET_RETRY.s).find((k) => /venomstrike_flood\/atlas/.test(k))] || null;
      const d = VSB[0].drain, toast = d.events.find((e) => e.type === 'toast'); let fired = 0; const owned = S2.fx.fxVenomDrain(toast, d.events, 0, {}, () => { fired++; });
      return { both, ready: [S.fx.fxReady('venomstrike'), S.fx.fxReady('venomstrike:drain')], retry: rec && { attempts: rec.attempts, inMs: Math.round(rec.nextAt - S2.now) }, owned, fired, riseReady: S2.fx.fxReady('venomstrike') }; })();
    ok('Y10 · THE PREFETCH (ruling A — hand entry only, no match-start prefetch): Venom Strike entering a visible hand fetches BOTH packs\' bytes (rise and flood — decoded only at their own moments; ready ' + J(y10.ready) + '); a drain atlas that fails rides the shared retry (attempt ' + (y10.retry && y10.retry.attempts) + ', again in ' + (y10.retry && y10.retry.inMs) + ' ms), and a drain met without its bytes fails open — the classic sprVenomDrain fires (' + y10.fired + ') while the rise, fetched fine, stays ready',
       y10.both && J(y10.ready) === J([true, true]) && y10.retry && y10.retry.attempts === 1 && y10.retry.inMs === 2000 && y10.owned === false && y10.fired === 1 && y10.riseReady === true && !/matchStart|startGame[^\n]*fxPrefetch/.test(fnBody('fxPrefetchHands') || ''), J(y10));

    // Y11 · THE DEVICE MATRIX: both plates height-fit on all 16 measured screens; the side feather inside the portrait overhang
    const DM = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports, fitRows = [];
    DM.forEach((v) => [VSR, VSF].forEach((m) => { const H = v.half, p = EC.place(m, { cx: 0, cy: H.h, w: 0, halfW: H.w, halfH: H.h }), over = (p.w - H.w) / 2, fz = m.audit.vignette.left.px * p.w / m.audit.box[2];
      fitRows.push({ vp: v.vw + 'x' + v.vh, m: m.moment, h: p.h, halfH: H.h, top: p.y, bottom: p.y + p.h, over: +over.toFixed(2), clear: +(over - fz).toFixed(2), layout: v.layout }); }));
    const portrait = fitRows.filter((x) => x.over > 0);
    ok('Y11 · THE DEVICE MATRIX: both plates placed on all ' + DM.length + ' measured screens (' + fitRows.length + ' placements) — each plate\'s height IS its half\'s height, its top and bottom on the half\'s borders; on the ' + (portrait.length / 2) + ' portrait screens it overhangs the half and its 54 px side feather lies wholly in that overhang (tightest clearance ' + Math.min(...portrait.map((x) => x.clear)).toFixed(2) + ' CSS px, the 360 px phone); on the ' + (fitRows.filter((x) => x.over <= 0).length / 2) + ' landscape screens it fits inside the half',
       fitRows.length === 32 && fitRows.every((x) => Math.abs(x.h - x.halfH) < 1e-9 && Math.abs(x.top) < 1e-9 && Math.abs(x.bottom - x.halfH) < 1e-9) && portrait.length === 14 && portrait.every((x) => x.layout === 'portrait' && x.clear >= 0) &&
       fitRows.filter((x) => x.over <= 0).every((x) => x.layout === 'landscape'), J(fitRows.filter((x) => x.clear < 0)));
  }

  // ═══ Z · EXPORT-7: LANKA DAHAN — the fire at the first damage beat, released, then the gold on the classic wash timer ═══
  console.log('\n── Z · Lanka Dahan in the live game (EXPORT-7) ──');
  {
    const LK = loadSpec(REG.routes.lankadahan.spec), LF = LK.clips[0], LG = LK.clips[1], rt = REG.routes.lankadahan, K = LK.chain.contract;
    const lkCard = { id: 'lankadahan', n: 'Lanka Dahan', t: 'astra' };
    const LK_NONE = { done: true, places: [null, null], plan: { clip: false, casterSeat: null, segments: [{}, {}], cues: [] }, log: { bySegment: {}, cues: [], ready: {}, loadErrors: [], drawn: [], impactDrawnAt: null, beat: null, beatLateCap: null } };
    // the engine's own Lanka Dahan boards (a small builder — the lab's fixtures are not read from here, G2)
    function lkBuild(seat, o) {
      o = o || {};
      const V = ['Lanka Dahan', 'Nala', 'Neela', 'Angad', 'Sugriva', 'Tara', 'Jambavan', 'Vanara Warrior', 'Vanara Scout', 'Riksha', 'Mainda', 'Kesari'];
      const A = ['Ravana', 'Kalanemi', 'Narakasura', 'Tataka', 'Maricha', 'Kumbhakarna', 'Meghnad', 'Asura Berserker', 'Kali Asura', 'Mahabali', 'Bana Asura', 'Vibhishana'];
      let x = 7; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      const decks = seat === 0 ? [V, A] : [A, V];
      const g = E.newGame({ rng, p0: 'You', p1: 'Opponent', realm: 'mrityulok', p0Faction: seat === 0 ? 'vanaras' : 'asuras', p1Faction: seat === 1 ? 'vanaras' : 'asuras',
        scenario: { p0Deck: decks[0], p1Deck: decks[1], p0Hand: decks[0].slice(0, 10), p1Hand: decks[1].slice(0, 10), mulligan: 0 } });
      const put = (pl, names, pw) => names.forEach((n) => { const i = pl.hand.findIndex((c) => c.n === n); const c = pl.hand.splice(i, 1)[0]; if (pw != null) { c.power = pw; c.base = pw; } pl.units.push(c); });
      put(g.players[1 - seat], o.foes || ['Ravana', 'Kalanemi', 'Narakasura'], o.foePw); put(g.players[seat], o.friends || ['Nala', 'Neela']);
      g.turn = seat; const e0 = g.events.length, h = g.players[seat].hand.findIndex((c) => c.id === 'lankadahan'), legal = E.playableIndices(g, seat).indexOf(h) >= 0;
      if (legal) E.playCard(g, seat, h);
      const own = {}; g.players.forEach((pl, pi) => pl.units.concat(pl.heroes, pl.discard).forEach((c) => { if (c && c.uid != null) own[c.uid] = pi; }));
      return { seat, legal, events: g.events.slice(e0), own };
    }
    const LKB = [0, 1].map((s) => lkBuild(s));
    const HL = { '.half.me': { left: 0, top: 322, width: 373, height: 229, right: 373, bottom: 551 }, '.half.opp': { left: 0, top: 91, width: 373, height: 229, right: 373, bottom: 320 } };
    const halfOfSeat = (s) => (s ? HL['.half.opp'] : HL['.half.me']);
    const firstDmg = (b) => b.events.find((e) => e.type === 'damage' && e.abilityName === 'Lanka Dahan');
    const timersOn = (S) => { const q = []; S.ctx.setTimeout = (fn, ms) => { q.push({ fn, ms }); return q.length; }; return { q, run: () => { while (q.length) q.shift().fn(); } }; };
    // one Lanka cast through the live glue on a fake clock. The engine's own beat reaches fxBeatFrom at the planned impact + beatDelay
    async function lkRun(seat, o) {
      o = o || {};
      const b = o.b || LKB[seat], decodes = [];
      const S = sandbox(Object.assign({ halves: HL, ownerPi: o.ownerPi || ((u) => (b.own[u] != null ? b.own[u] : 0)) }, o.sb || {}));
      if (o.vfxT) S.ctx.vfxT = () => o.vfxT;
      await S.fx.fxBoot(); await S.fx.fxPrefetch('lankadahan'); await flush();
      const cib = S.ctx.createImageBitmap; S.ctx.createImageBitmap = (x) => { decodes.push(S.fx.FX.player ? S.fx.FX.player.stats().loadedRole : null); return cib(x); };
      const r = S.fx.fxCast(lkCard, b.events[0], b.events, {});
      if (!r) return { S, r: LK_NONE, decodes, frames: [], impactT: NaN, t0: S.now };   // not cast: a dead run that fails every check honestly (never a throw)
      const impactT = r.plan.cues.find((c) => c.cue === 'impact').t, t0 = S.now, fd = firstDmg(b), frames = [];
      let beaten = o.beatDelay === undefined ? false : false, n = 0;
      const delay = o.beatDelay == null ? -1000 / 60 : o.beatDelay;
      while (!r.done && n++ < (o.maxTicks || 700)) {
        if (!beaten && S.now - t0 >= impactT + delay) { S.fx.fxBeatFrom(fd); beaten = true; }
        const a = (r.log.bySegment.strike || []).length, g0 = (r.log.bySegment.afterglow || []).length;
        await flush(); S.tick(1000 / 60);
        frames.push([((r.log.bySegment.strike || []).length > a) ? 1 : 0, ((r.log.bySegment.afterglow || []).length > g0) ? 1 : 0]);
        if (o.stopAt && S.now - t0 >= o.stopAt) break;
      }
      return { S, r, b, impactT, t0, decodes, frames };
    }

    // Z1 · the packs are the certified lab packs, registered as ONE route with its nested wash
    const packs = Object.keys(PIN.lankaPacks).map((rel) => ({ rel, ok: sha(fs.readFileSync(path.join(MAN, rel))) === PIN.lankaPacks[rel] }));
    const sizes = [LF, LG].map((m) => { const b2 = fs.readFileSync(path.join(path.dirname(m.__file), m.atlas)), px = webpSize(b2); return { px, want: m.atlasSize, bytes: b2.length, dec: m.atlasSize.w * m.atlasSize.h * 4 }; });
    ok('Z1 · LANKA DAHAN\'S CHAIN AND TWO PACKS ARE THE CERTIFIED LAB FILES: all five match the hashes recorded from the LAB-25 certification (' + packs.map((x) => x.rel.split('/').slice(1).join('/') + (x.ok ? ' ✓' : ' ✗')).join(', ') + '); the chain validates under the page\'s own player — shape strike-afterglow, the FIRE (impact cell ' + LF.impact + ' = f' + String(LF.cells[LF.impact].src).padStart(3, '0') + ') then the GOLD (no impact, f000–f' + String(LG.cells[LG.cells.length - 1].src).padStart(3, '0') + '), each a WIDTH fraction of its half; registered as one route: lankadahan → ' + rt.replaces + ' at the ' + rt.moment + ', its nested wash → ' + rt.wash.replaces + '. Atlases ' + sizes.map((z) => (z.bytes / 1024).toFixed(0) + ' KB, ' + (z.dec / 1048576).toFixed(2) + ' MB decoded').join(' · ') + ' — each under E1, together past it (one at a time)',
       packs.length === 5 && packs.every((x) => x.ok) && EC.validateChain(LK.chain, LK.clips).ok && LK.chain.shape === 'strike-afterglow' && LF.role === 'strike' && LF.impact === 26 && LF.cells[26].src === 88 && LG.role === 'afterglow' && LG.impact === null &&
       LG.cells[LG.cells.length - 1].src === 109 && LF.scaleRule.halfFraction === 1 && LG.scaleRule.halfFraction === 1 && rt.spec === 'effects/lankadahan/chain.json' && rt.replaces === 'sprLankaFire' && rt.moment === 'damage' &&
       rt.wash && rt.wash.spec === 'effects/lankadahan_gold/manifest.json' && rt.wash.replaces === 'sprLankaWash' && sizes.every((z) => z.px && z.px.w === z.want.w && z.px.h === z.want.h && z.dec <= EC.E1.capBytes) && sizes[0].dec + sizes[1].dec > EC.E1.capBytes, J({ packs, sizes }));

    // Z2 · the page's player is the LAB-25 player, verbatim, and knows the new shape
    const sw = JSON.parse(JSON.stringify(LK.chain));
    ok('Z2 · THE PAGE\'S PLAYER IS THE LAB-25 PLAYER, VERBATIM, + WAVE1-CLIPS-1\'s ruled lines (V9) (sha256 ' + sha(PLAYER_SRC || '').slice(0, 12) + '…): it knows the strike-afterglow shape — the Lanka chain validates, the same clips in the wrong order are refused, a chain without its afterglow delay is refused — and the Sudarshana invoke→strike chain still validates',
       sha(PLAYER_SRC || '') === PIN.effectPlayer && EC.validateChain(LK.chain, LK.clips).ok && !EC.validateChain(sw, [LG, LF]).ok && (() => { const c = JSON.parse(JSON.stringify(LK.chain)); delete c.contract.afterglowDelayMs; return !EC.validateChain(c, LK.clips).ok; })() &&
       (() => { const su = loadSpec(REG.routes.sudarshana.spec); return EC.validateChain(su.chain, su.clips).ok; })());

    // Z3 · registration only
    ok('Z3 · REGISTRATION ONLY: the registry gains exactly one route (lankadahan; WAVE1-CLIPS-1 then appends agneyastra, pavamana, kavacha, nagastra and tamasa after it, and batch 3 sanjivani, proven in V3) and nothing else moves — with it taken out, the registry is byte-identical to the certified 77 (X1 proves the digest); the route names the chain, the beat it owns (the damage) and the classic pair it replaces',
       J(Object.keys(REG.routes)) === J(['vajra', 'sudarshana', 'pashupata', 'brahmastra', 'venomstrike', 'lankadahan', 'agneyastra', 'pavamana', 'kavacha', 'nagastra', 'tamasa', 'sanjivani']) && J(Object.keys(rt).sort()) === J(['anchor', 'moment', 'replaces', 'spec', 'wash']) && J(Object.keys(rt.wash).sort()) === J(['anchor', 'moment', 'replaces', 'spec']));

    // Z4 · the fire's impact on the FIRST damage beat through the EXPORT-5 gate; past the cap the gold never decodes and the classic pair fires once each
    const onT = [await lkRun(0), await lkRun(1)], lateR = await lkRun(0, { beatDelay: 1000 }), capR = await lkRun(1, { beatDelay: 5000, maxTicks: 260 });
    const held = (x) => { const q = x.r.log.bySegment.strike || [], i = q.indexOf(26); return i > 0 ? q[i - 1] : null; };
    const capPair = (() => { const T = timersOn(capR.S); let fire = 0, wash = 0, fl = 0; capR.S.fx.fxBeatFrom(firstDmg(LKB[1])); capR.S.fx.fxLankaBurn(() => fire++, () => wash++, () => fl++); T.run(); return { fire, wash, fl }; })();
    ok('Z4 · THE FIRE ON THE FIRST DAMAGE BEAT (the EXPORT-5 gate): on time its impact cell f088 is drawn within a frame of the planned impact (' + onT.map((x) => Math.round(x.r.log.impactDrawnAt) + ' for ' + Math.round(x.impactT)).join(' / ') + ' ms), no hold; a beat 1000 ms LATE holds cell ' + held(lateR) + ' (f087) and lands f088 on the beat; past the 1500 ms cap the fire stands down — f088 never drawn, the GOLD NEVER DECODED (' + capR.decodes.length + ' decode) — and at the late beat the classic pair fires once each (fire ' + capPair.fire + ', wash ' + capPair.wash + ', floaters ' + capPair.fl + ')',
       onT.every((x) => x.r && x.r.plan.clip && x.r.log.beat === null && Math.abs(x.r.log.impactDrawnAt - x.impactT) <= 1000 / 60 + 1) && held(lateR) === 25 && lateR.r.log.beat && Math.abs(lateR.r.log.beat.late - 1000) <= 1000 / 60 + 1 &&
       lateR.r.log.impactDrawnAt >= lateR.impactT + 1000 - 1 && capR.r.log.beatLateCap != null && capR.r.log.impactDrawnAt == null && capR.decodes.length === 1 && capR.r.log.ready.afterglow == null &&
       capPair.fire === 1 && capPair.wash === 1 && capPair.fl === 1, J({ onT: onT.map((x) => [x.r.log.impactDrawnAt, x.impactT]), held: held(lateR), cap: [capR.r.log.beatLateCap, capR.decodes], capPair }));

    // Z5 · the gold on the classic wash timer, positional, released-before-decode, never two, never both in one frame
    const fastR = await lkRun(0, { vfxT: 0.78 });
    const hand = (x) => { const h = x.r.log.cues.find((c) => c.cue === 'handoff'), i = x.r.log.cues.find((c) => c.cue === 'impact'); return h && i ? h.planned - i.planned : null; };
    const lateGold = (() => { const h = lateR.r.log.cues.find((c) => c.cue === 'handoff'); return h && lateR.r.log.beat ? h.at - lateR.r.log.beat.at : null; })();   // the handoff after the REAL (late) beat
    const burnSrc = fnBody('fxLankaBurn') || '';
    ok('Z5 · THE GOLD ON THE GAME\'S OWN WASH TIMER: it starts the burn + ' + [hand(onT[0]), hand(fastR)].map((v) => v && v.toFixed(1)).join(' / ') + ' ms (Normal / Fast = (18/16) x vfxT x 1000 — the page\'s own timer, the same one the classic wash rides), POSITIONAL: behind a late beat it follows the REAL burn (handoff ' + (lateGold != null ? lateGold.toFixed(0) : '?') + ' ms after it); the fire is RELEASED before the gold decodes (the player\'s loaded atlas at each decode: ' + J(onT[0].decodes) + '), never two decoded, and no frame draws both plates (' + onT[0].frames.filter((f) => f[0] && f[1]).length + ' frames)',
       [0, 1].every((i) => Math.abs(hand(onT[i]) - 1462.5) < 1e-6) && Math.abs(hand(fastR) - 877.5) < 1e-6 && lateGold != null && Math.abs(lateGold - 1462.5) <= 1000 / 60 + 1 &&
       K.afterglowDelayMs === 18 / 16 * 1000 && /\(18\/16\)\*vfxT\(\)\*1000/.test(burnSrc) && onT.every((x) => J(x.decodes) === J([null, null]) && !x.frames.some((f) => f[0] && f[1]) && (x.r.log.bySegment.afterglow || [])[0] === 0) &&
       onT.every((x) => x.r.plan.segments[1].impact === null && x.r.plan.cues.filter((c) => c.cue === 'impact').length === 1), J({ n: [hand(onT[0]), hand(fastR)], lateGold, decodes: onT.map((x) => x.decodes) }));

    // Z6 · the damage beat: the chain owns the burn when its FIRE is decoded (the gold decodes later); the floaters always; never both, never neither
    const owned = await (async () => { const x = await lkRun(0, { stopAt: 1500 }), T = timersOn(x.S); let fire = 0, wash = 0, fl = 0; const f = () => fire++, w = () => wash++;
      x.S.fx.fxLankaBurn(f, w, () => fl++); const pendAfterBeat = x.S.fx.FX.pendingFire === f; T.run(); return { fire, wash, fl, pendAfterBeat, pendWash: x.S.fx.FX.pendingFire === w, gold: x.r.log.ready.afterglow }; })();
    const notDecoded = await (async () => { const S = sandbox({ halves: HL, ownerPi: (u) => (LKB[0].own[u] != null ? LKB[0].own[u] : 0), decodeGate: new Promise(() => {}) }); await S.fx.fxBoot(); await S.fx.fxPrefetch('lankadahan'); await flush();
      S.fx.fxCast(lkCard, LKB[0].events[0], LKB[0].events, {}); S.tick(16); const T = timersOn(S); let fire = 0, wash = 0, fl = 0; S.fx.fxLankaBurn(() => fire++, () => wash++, () => fl++); T.run(); return { fire, wash, fl, run: S.fx.FX.run }; })();
    const goldFails = await (async () => { let k = 0; const x = await lkRun(0, { stopAt: 1500, sb: { decodeFails: () => ++k === 2 } }), T = timersOn(x.S); let fire = 0, wash = 0, fl = 0;
      x.S.fx.fxLankaBurn(() => fire++, () => wash++, () => fl++); T.run(); for (let i = 0; i < 120 && !x.r.done; i++) { await flush(); x.S.tick(1000 / 60); } return { fire, wash, fl, errs: x.r.log.loadErrors.length }; })();
    ok('Z6 · THE BURN BEAT IS OWNED BY THE FIRE: with the fire decoded the chain owns the moment even though its GOLD is not (' + owned.gold + ') — the classic burn and wash stay silent (' + owned.fire + ' / ' + owned.wash + '), each held as the late fallback, and the +1 floaters still ride the classic timer (' + owned.fl + '); the fire NOT decoded by the beat → the classic pair, once each (' + notDecoded.fire + ' / ' + notDecoded.wash + ', floaters ' + notDecoded.fl + '), the chain stood down; a GOLD that fails to decode after the fire owned the burn fires the classic wash late, once (' + goldFails.wash + ', the burn ' + goldFails.fire + ')',
       owned.fire === 0 && owned.wash === 0 && owned.fl === 1 && owned.pendAfterBeat && owned.pendWash && owned.gold == null && notDecoded.fire === 1 && notDecoded.wash === 1 && notDecoded.fl === 1 && notDecoded.run === null &&
       goldFails.errs === 1 && goldFails.wash === 1 && goldFails.fire === 0 && goldFails.fl === 1, J({ owned, notDecoded, goldFails }));

    // Z7 · the caster seat from the FIRST damage target (both seats, and a staked-shaped view whose spent Astra has no uid)
    const z7 = [];
    for (const seat of [0, 1]) for (const staked of [false, true]) {
      const b = LKB[seat], src = b.events[0].sourceUid, S = sandbox({ halves: HL, ownerPi: (u) => (staked && u === src ? 0 : (b.own[u] != null ? b.own[u] : 0)) });
      await S.fx.fxBoot(); await S.fx.fxPrefetch('lankadahan'); await flush();
      const r = S.fx.fxCast(lkCard, b.events[0], b.events, {}), e = halfOfSeat(1 - seat), c = halfOfSeat(seat), pf = r && r.places[0], pg = r && r.places[1];
      const flush2 = (p, h, upper) => !!p && Math.abs(p.w - Math.min(h.width, p.w)) < 1e-6 && (upper ? Math.abs(p.y + p.h - h.bottom) < 1e-6 : Math.abs(p.y - h.top) < 1e-6);
      z7.push({ seat, staked, caster: r && r.plan.casterSeat, fireOnEnemy: flush2(pf, e, 1 - seat === 1), goldOnCaster: flush2(pg, c, seat === 1) });
    }
    ok('Z7 · THE CASTER SEAT FROM THE FIRST DAMAGE TARGET (ruling): both seats, the engine\'s own events, and a STAKED-shaped view whose spent Astra carries no uid (the lookup would answer seat 0): the caster is ' + z7.map((x) => x.caster).join(' / ') + ' — the FIRE sits divider-flush on the ENEMY half and the GOLD on the CASTER\'s, every time',
       z7.every((x) => x.caster === x.seat && x.fireOnEnemy && x.goldOnCaster), J(z7));

    // Z8 · the engine's edge cases
    const allDie = lkBuild(0, { foes: ['Ravana', 'Kalanemi'], foePw: 2 }), emptyMine = lkBuild(0, { friends: [] }), noFoes = lkBuild(0, { foes: [] });
    const z8 = await (async () => { const S = sandbox({ halves: HL, ownerPi: (u) => (allDie.own[u] != null ? allDie.own[u] : 0) }); await S.fx.fxBoot(); await S.fx.fxPrefetch('lankadahan'); await flush();
      const r = S.fx.fxCast(lkCard, allDie.events[0], allDie.events, {}), wants = []; for (const e of allDie.events.filter((x) => x.type === 'damage' || x.type === 'destroy')) { wants.push([e.type, !!S.fx.FX.beatWant]); S.fx.fxBeatFrom(e); }
      const S2 = sandbox({ halves: HL, ownerPi: (u) => (emptyMine.own[u] != null ? emptyMine.own[u] : 0) }); await S2.fx.fxBoot(); await S2.fx.fxPrefetch('lankadahan'); await flush();
      const r2 = S2.fx.fxCast(lkCard, emptyMine.events[0], emptyMine.events, {});
      const S3 = sandbox({ halves: HL }); await S3.fx.fxBoot(); await S3.fx.fxPrefetch('lankadahan'); await flush();
      const r3 = S3.fx.fxCast(lkCard, { type: 'play', abilityName: 'Lanka Dahan', sourceUid: 1 }, [{ type: 'play', abilityName: 'Lanka Dahan', sourceUid: 1 }], {});
      return { types: allDie.events.map((e) => e.type).join(','), clip: !!(r && r.plan.clip), wants, empty: { clip: !!(r2 && r2.plan.clip), gold: !!(r2 && r2.places[1]) }, zero: r3 }; })();
    const branch = between("else if (ev.type==='damage' && ev.abilityName==='Lanka Dahan')", "ft=ev.text||String(ev.amount); fk='down heavy'; }") || '';
    ok('Z8 · THE ENGINE\'S EDGE CASES: every enemy dies (' + z8.types + ') — the gate hears ONLY the first damage (listening before each: ' + J(z8.wants) + '); the caster\'s board EMPTY — the chain still plays and the gold washes the empty half, as the classic wash does (ruling); NO enemy Unit — the engine refuses the cast (' + noFoes.legal + '); a ZERO-damage cast (every hit prevented: only the play event) plans no clip and the burn branch never runs — nothing plays, as classic (ruling)',
       z8.clip && J(z8.wants) === J([['damage', true], ['destroy', false], ['damage', false], ['destroy', false]]) && z8.empty.clip && z8.empty.gold && noFoes.legal === false && z8.zero === null &&
       /if\(ev===evs\.find\(e=>e\.type==='damage'&&e\.abilityName==='Lanka Dahan'\)\)\{/.test(branch) && /fxLankaBurn\(fire, wash, floats\);/.test(branch) && (HTML.match(/fxLankaBurn\(fire, wash, floats\);/g) || []).length === 1 &&
       (HTML.match(/VFX\.sprLankaFire\(/g) || []).length === 1 && (HTML.match(/VFX\.sprLankaWash\(/g) || []).length === 1, J(z8));

    // Z9 · the prefetch: both packs with the card; both-ready rule; fails open to the classic pair
    const z9 = await (async () => { const S = sandbox(); S.ctx.G = { round: 1, players: [{ name: 'You', hand: [{ id: 'lankadahan' }] }, { name: 'Opponent', hand: [] }] }; await S.fx.fxBoot();
      S.fx.fxPrefetchHands(); await flush(); await flush(); await flush();
      const got = S.fetched.map((f) => f[0]), both = ['assets/manifest/effects/lankadahan_fire/atlas.webp', 'assets/manifest/effects/lankadahan_gold/atlas.webp'].every((u) => got.indexOf(u) >= 0);
      const u = 'assets/manifest/effects/lankadahan_gold/atlas.webp', S2 = sandbox({ fetchFail: (rel) => rel === u, halves: HL, ownerPi: (x) => (LKB[0].own[x] != null ? LKB[0].own[x] : 0) });
      S2.ctx.G = { round: 1, players: [{ name: 'You', hand: [{ id: 'lankadahan' }] }, { name: 'Opponent', hand: [] }] }; await S2.fx.fxBoot(); S2.fx.fxPrefetchHands(); await flush(); await flush(); await flush();
      const rec = S2.fx.ASSET_RETRY.s[Object.keys(S2.fx.ASSET_RETRY.s).find((k) => /lankadahan_gold\/atlas/.test(k))] || null;
      const r = S2.fx.fxCast(lkCard, LKB[0].events[0], LKB[0].events, {}), T = timersOn(S2); let fire = 0, wash = 0; S2.fx.fxLankaBurn(() => fire++, () => wash++, () => {}); T.run();
      return { both, ready: S.fx.fxReady('lankadahan'), fireOnly: S2.fx.fxReady('lankadahan'), retry: rec && { attempts: rec.attempts, inMs: Math.round(rec.nextAt - S2.now) }, cast: r, fire, wash }; })();
    ok('Z9 · THE PREFETCH (hand entry): Lanka Dahan entering a visible hand fetches BOTH packs\' bytes (ready ' + z9.ready + '); with the gold\'s bytes missing the chain is NOT ready (' + z9.fireOnly + ') — a failed atlas rides the shared retry (attempt ' + (z9.retry && z9.retry.attempts) + ', again in ' + (z9.retry && z9.retry.inMs) + ' ms) — the cast plans nothing and the classic pair plays, once each (' + z9.fire + ' / ' + z9.wash + '): a page whose fetches all fail sees today\'s game',
       z9.both && z9.ready === true && z9.fireOnly === false && z9.retry && z9.retry.attempts === 1 && z9.retry.inMs === 2000 && z9.cast === null && z9.fire === 1 && z9.wash === 1, J(z9));

    // Z10 · the device matrix, through the page's own player
    const DM = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports, fit = [];
    DM.forEach((v) => [0, 1].forEach((seat) => {
      const up = { cx: v.vw / 2, cy: 60 + v.half.h / 2, top: 60, w: v.half.w, h: v.half.h }, lo = { cx: v.vw / 2, cy: 60 + 1.5 * v.half.h, top: 60 + v.half.h, w: v.half.w, h: v.half.h }, H = { 1: up, 0: lo };
      const P = EC.createPlayer({ now: () => 0, canvas: null, dpr: 2, halfOf: (s) => H[s], loadAtlas: () => ({ source: {}, bytes: 0, close() {} }), render() {}, sound() {} });
      const run = P.play({ events: LKB[seat].events }, LK, { before: null, after: null }, { mode: 'full', casterSeat: seat });
      run.places.forEach((p, k) => { const hs = k === 0 ? 1 - seat : seat, h = H[hs], m = k === 0 ? LF : LG, wFit = h.w * m.cellSize.h / m.cellSize.w <= h.h;
        fit.push({ vp: v.vw + 'x' + v.vh, layout: v.layout, cover: p.w / h.w, ok: p.w <= h.w + 1e-6 && p.h <= h.h + 1e-6 && (hs === 1 ? Math.abs(p.y + p.h - (h.top + h.h)) < 1e-6 : Math.abs(p.y - h.top) < 1e-6) && Math.abs(p.x + p.w / 2 - h.cx) < 1e-6 && (wFit ? Math.abs(p.w - h.w) < 1e-6 : Math.abs(p.h - h.h) < 1e-6) }); });
      P.skip();
    }));
    const port = fit.filter((x) => x.layout === 'portrait'), capped = [...new Set(fit.filter((x) => x.cover < 0.999).map((x) => x.vp))];
    ok('Z10 · THE DEVICE MATRIX, through the page\'s own player: all ' + DM.length + ' measured screens × both seats × both plates (' + fit.length + ' placements) — divider-flush (the edge nearest the divider on it), centred, inside the half, the full width of the half unless that would be taller than the half and then exactly its height; portrait coverage ' + (Math.min(...port.map((x) => x.cover)) * 100).toFixed(0) + '% of the width; the height cap engages only on ' + capped.join(', '),
       fit.length === DM.length * 4 && fit.every((x) => x.ok) && port.length > 0 && port.every((x) => Math.abs(x.cover - 1) < 1e-9), J(fit.filter((x) => !x.ok).slice(0, 4)));

    // Z11 · a skipped action ends the chain and leaves no wash behind
    const z11 = await (async () => { const x = await lkRun(0, { stopAt: 3300 }), T = timersOn(x.S); let fire = 0, wash = 0, fl = 0; x.S.fx.fxLankaBurn(() => fire++, () => wash++, () => fl++);
      const goldDrawn = (x.r.log.bySegment.afterglow || []).length; x.S.fx.fxSkip(); x.S.ctx.choreoSkip = true; T.run(); const after = (x.r.log.bySegment.afterglow || []).length; x.S.tick(1000 / 60);
      return { goldDrawn, done: x.r.done, run: x.S.fx.FX.run, fire, wash, fl, grew: (x.r.log.bySegment.afterglow || []).length - after }; })();
    ok('Z11 · SKIP: a skipped action mid-gold (' + z11.goldDrawn + ' gold cells drawn) ends the chain — the run is done and released, nothing draws after — and the classic wash timer, finding the skip, fires nothing (wash ' + z11.wash + ', floaters ' + z11.fl + '); skipChoreo (through fastForwardChoreo) and resetChoreo both stand the clip down',
       z11.goldDrawn > 0 && z11.done && z11.run === null && z11.wash === 0 && z11.fl === 0 && z11.grew === 0 && /fastForwardChoreo\(\)/.test(fnBody('skipChoreo') || '') && /fxSkip\(\)/.test(fnBody('fastForwardChoreo') || '') && /fxSkip\(\)/.test(fnBody('resetChoreo') || '') && /if\(choreoSkip\) return;/.test(burnSrc), J(z11));

    // Z12 · reduced motion: the classic path
    const z12 = await (async () => { const S = sandbox({ halves: HL, reduced: true, ownerPi: (u) => (LKB[0].own[u] != null ? LKB[0].own[u] : 0) }); await S.fx.fxBoot(); await S.fx.fxPrefetch('lankadahan'); await flush();
      const r = S.fx.fxCast(lkCard, LKB[0].events[0], LKB[0].events, {}), T = timersOn(S); let fire = 0, wash = 0; S.fx.fxLankaBurn(() => fire++, () => wash++, () => {}); T.run(); return { r, fire, wash }; })();
    ok('Z12 · REDUCED MOTION keeps the classic path: no clip is cast (' + z12.r + '), the classic pair is asked for once each (' + z12.fire + ' / ' + z12.wash + ') and each sprite itself stands down under reduced motion, exactly as before',
       z12.r === null && z12.fire === 1 && z12.wash === 1 && /function sprLankaFire\(cxp,cyp,boardW\)\{ if\(reducedMotion\(\)\|\|!ready\) return false;/.test(HTML) && /function sprLankaWash\(cxp,cyp,boardW\)\{ if\(reducedMotion\(\)\|\|!ready\) return false;/.test(HTML), J(z12));
  }

  // ═══ U · EXPORT-9 — THE RUNG THE DEVICE ACTUALLY WANTS, AND THE ROOM A PHONE ACTUALLY HAS ═══
  //  STEP-0 measured the blur: the faction pool read its rung off a BOARD CARD, and at match start there is none,
  //  so every device pooled 256 — and because a ready rung beat a wanted one, nothing ever asked for 512 again.
  //  A retina laptop drew a 256 cell at 1.99x (1440x900) and 2.48x (1920x1080). These checks pin the three pieces
  //  of the fix and the phone cap that must not cross the rung's flip.
  console.log('\n── U · EXPORT-9: the device rung, the upgrade, the phone fit ──');
  {
    const DM = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports;
    const RUNG_PX = Number((HTML.match(/const MF_RUNG_PX = (\d+);/) || [])[1]);
    const MINI_MAX = Number((HTML.match(/const MINI_MIN=\d+, MINI_MAX=(\d+),/) || [])[1]);
    const MINI_MAX_DESK = Number((HTML.match(/MINI_MAX_DESK=(\d+)/) || [])[1]);
    const wantRung = (px) => (px > RUNG_PX ? 512 : 256);
    const drawn = (cardH, dpr) => cardH * 2.1 * Math.min(2, dpr);

    ok('U1 · the rung law is still the ruled one — card height × 2.1 × min(DPR,2), 512 above ' + RUNG_PX + 'px',
       RUNG_PX === 420 && /const mfWantRung = \(px\)=> px > MF_RUNG_PX \? 512 : 256;/.test(HTML));

    // U2 · the DEVICE rung: the empty board must no longer answer 256 for a retina desktop
    const cardHSrc = fnBody('mfCardH') || '';
    ok('U2 · mfCardH answers without a board card: a real card first, else the half\'s own --mini-h, else the cap this width would apply',
       /#field \.bc\[data-uid\]/.test(cardHSrc) && /--mini-h/.test(cardHSrc) && /MINI_MAX_DESK/.test(cardHSrc) && /MINI_MAX/.test(cardHSrc), cardHSrc.slice(0, 160));
    ok('U3 · and mfLayoutRung is computed from it, not from a board card that may not exist yet',
       /const mfLayoutRung = \(\)=> mfWantRung\(mfCardH\(\)\*2\.1\*Math\.min\(2, \(typeof window!=='undefined' && window\.devicePixelRatio\)\|\|1\)\);/.test(HTML));

    // U4 · the 16-matrix × DPR 1/2 table from STEP-0, recomputed here
    const rows = [];
    DM.forEach((v) => [1, 2].forEach((dpr) => {
      const capped = Math.min(v.card.h, v.vw >= 1024 ? MINI_MAX_DESK : MINI_MAX);
      rows.push({ vp: v.vw + 'x' + v.vh, dpr, px: drawn(v.card.h, dpr), want: wantRung(drawn(v.card.h, dpr)), phone: v.tier === 'phone', capped });
    }));
    const retinaBig = rows.filter((r) => r.dpr === 2 && r.want === 512);
    const phones2 = rows.filter((r) => r.phone && r.dpr === 2);
    ok('U4 · the matrix agrees with STEP-0: ' + retinaBig.length + ' retina screens want 512 (' + retinaBig.map((r) => r.vp).join(', ') + ') and every phone at DPR 2 still wants 256',
       retinaBig.length > 0 && retinaBig.every((r) => !r.phone) && phones2.length === 4 && phones2.every((r) => r.want === 256), J(phones2));
    const worst = Math.max(...retinaBig.map((r) => r.px / 256));
    ok('U5 · and that is the blur, in one number: those screens drew a 256 cell at up to ' + worst.toFixed(2) + '× — the 512 pool puts them at ' + (worst / 2).toFixed(2) + '×',
       worst >= 1.5 && worst / 2 < 1.5);

    // U6-U10 · READY NOW, RIGHT NEXT
    const pickSrc = fnBody('mfPickRung') || '', upSrc = fnBody('mfUpgradeRung') || '';
    ok('U6 · a cast that had to settle for the lower rung ASKS for the one it wanted — the first cast still draws, the next draws right',
       /if\(r !== want && rungs\.indexOf\(want\) >= 0\) mfUpgradeRung\(id, want\);/.test(pickSrc) && /return r;/.test(pickSrc), pickSrc.slice(0, 220));
    ok('U7 · and it asks ONCE — a cast is a trigger, never a fetch loop (the id:rung is latched before the fetch)',
       /if\(MF_UPGRADED\[k\]\) return false; MF_UPGRADED\[k\]=true;/.test(upSrc) && upSrc.indexOf('MF_UPGRADED[k]=true') < upSrc.indexOf('mfPrefetch'), upSrc);
    {   // behaviour: drive the REAL mfPickRung and mfUpgradeRung, as they ship
      const mk = (upgrade) => { const asked = [];
        const fn = new Function('mfWantRung', 'mfRungs', 'mfReady', 'mfNote', 'mfPrefetch',
          'const MF_UPGRADED = {};\n' + (upgrade ? upSrc : 'function mfUpgradeRung(){ return false; }') + '\n' + pickSrc + '\nreturn mfPickRung;');
        return { pick: fn((px) => (px > 420 ? 512 : 256), () => [256, 512], (id, r) => (r || 256) === 256, () => {}, (id, r) => asked.push(id + '@' + r)), asked }; };
      const live = mk(true);
      const first = live.pick('indra', 508), second = live.pick('indra', 508), third = live.pick('indra', 508);
      ok('U8 · driven: with only 256 ready a retina cast DRAWS 256 (never nothing) and asks for 512 exactly once across three casts',
         first === 256 && second === 256 && third === 256 && live.asked.length === 1 && live.asked[0] === 'indra@512', J({ first, second, third, asked: live.asked }));
      const phone = mk(true); const p1 = phone.pick('indra', 406);
      ok('U9 · a PHONE cast wants 256, gets 256, and asks for nothing — no 512 is ever pulled onto a phone',
         p1 === 256 && phone.asked.length === 0, J({ p1, asked: phone.asked }));
      const mutant = mk(false); mutant.pick('indra', 508); mutant.pick('indra', 508);
      ok('U10 · MUTANT: take the upgrade away and the cast asks for nothing — the screen stays at 256 for ever, which is the fault',
         mutant.asked.length === 0, J(mutant.asked));
    }

    // U11-U15 · THE PHONE FIT
    ok('U11 · the phone cap rose to ' + MINI_MAX + ' and stops UNDER the rung flip: ' + MINI_MAX + ' × 2.1 × 2 = ' + (MINI_MAX * 4.2) + ', not above ' + RUNG_PX,
       MINI_MAX === 100 && wantRung(MINI_MAX * 2.1 * 2) === 256 && /const mfPhoneCapUnderFlip = \(\)=> mfWantRung\(MINI_MAX\*2\.1\*2\) === 256;/.test(HTML));
    ok('U12 · MUTANT: one pixel more and the phone wants 512 — with no phone pool it would fall back to 256 at a WORSE upscale',
       wantRung((MINI_MAX + 1) * 2.1 * 2) === 512);
    ok('U13 · the desktop cap is untouched at ' + MINI_MAX_DESK, MINI_MAX_DESK === 150);

    // U15 · three cards still stand unscrolled on every phone row, with the trimmed rails
    const RAIL_L = Number((HTML.match(/\.zbody\{[^}]*padding:2px (\d+)px 2px (\d+)px/) || [])[2]);
    const RAIL_R = Number((HTML.match(/\.zbody\{[^}]*padding:2px (\d+)px 2px (\d+)px/) || [])[1]);
    const STACK_R = 47, PILLS_L = 63;
    const FIT_N = Number((HTML.match(/MINI_FIT_N=(\d+)/) || [])[1]);
    const ROW_PAD_X = Number((HTML.match(/ROW_PAD_X=(\d+)/) || [])[1]);
    const ROW_GAP_X = Number((HTML.match(/ROW_GAP_X=(\d+)/) || [])[1]);
    //  sizeBoard's OWN arithmetic, recomputed here: the cap is the height at which FIT_N cards still stand in this
    //  row, and never more than the phone cap. 360x800 is the one that binds — three cards did not stand there
    //  BEFORE this rung either (240 wanted, 234 available), so the width cap is what makes the promise true.
    const eff = (rowW) => Math.min(MINI_MAX, Math.floor(((rowW - 2 * ROW_PAD_X - (FIT_N - 1) * ROW_GAP_X) / FIT_N) / 0.75));
    const phones = DM.filter((v) => v.tier === 'phone').map((v) => {
      const rowW = v.half.w - RAIL_L - RAIL_R, h = eff(rowW);
      return { vp: v.vw + 'x' + v.vh, rowW: +rowW.toFixed(1), card: h, was: 96, need: +(FIT_N * (h * 0.75) + (FIT_N - 1) * ROW_GAP_X + 2 * ROW_PAD_X).toFixed(1), fits: FIT_N * (h * 0.75) + (FIT_N - 1) * ROW_GAP_X + 2 * ROW_PAD_X <= rowW };
    });
    ok('U14 · the rails clear their furniture by measurement: left ' + RAIL_L + ' > the deck stack\'s ' + STACK_R + ', right ' + RAIL_R + ' > the score pills\' ' + PILLS_L + ' (the ruled 44/58 would have put cards under both)',
       RAIL_L === 50 && RAIL_R === 66 && RAIL_L > STACK_R && RAIL_R > PILLS_L);
    ok('U15 · and ' + FIT_N + ' cards still stand unscrolled on EVERY phone row, at the card size each row can hold: ' + phones.map((t) => t.vp + ' → ' + t.card + 'px').join(', '),
       phones.length === 4 && phones.every((t) => t.fits) && phones.every((t) => t.card >= 96), J(phones));
    ok('U16 · and every phone but the narrowest takes the full ' + MINI_MAX + ' — the cap only gives way where three cards would not fit',
       phones.filter((t) => t.card === MINI_MAX).length === 3 && phones.filter((t) => t.card < MINI_MAX).every((t) => t.vp === '360x800'), J(phones));
  }

  // ═══ V · WAVE1-CLIPS-1 · BATCH 1: AGNEYASTRA AND NAGASTRA ═══
  console.log('\n── V · the rebuild: Agneyastra, Pavamana and Dharma Kavacha (WAVE1-CLIPS-1 FINAL rulings, 25 Nov 2026 23:29) ──');
  {
    const RB = { agneyastra: { card: 'Agneyastra', n: 73, imp: 3, beat: 'f003', fades: [2, 10], t: 'astra' },
                 pavamana: { card: 'Pavamana', n: 97, imp: 40, beat: 'f040', fades: [4, 10], t: 'mantra' },
                 kavacha: { card: 'Dharma Kavacha', n: 73, imp: 44, beat: 'f044', fades: [4, 8], t: 'artifact' } };
    const SPN = {}, SPH = {}; for (const id in RB) { SPN[id] = loadSpec(REG.routes[id].spec); SPH[id] = loadSpec(REG.routes[id].hi); }
    // V1 · the packs: the lab's files, the whole clip, the lift, both sets under their caps
    const packs = Object.keys(PIN.rebuildPacks).filter((rel) => /agneyastra|pavamana|kavacha/.test(rel)).map((rel) => ({ rel, ok: sha(fs.readFileSync(path.join(MAN, rel))) === PIN.rebuildPacks[rel] }));
    const facts = Object.keys(RB).map((id) => { const b = RB[id], one = (m, hi) => { const bz = fs.readFileSync(path.join(path.dirname(m.__file), m.atlas)), px = webpSize(bz), dec = m.atlasSize.w * m.atlasSize.h * 4;
        return { cell: m.cellSize.w + '×' + m.cellSize.h, mb: +(dec / 1048576).toFixed(2), kb: Math.round(bz.length / 1024),
                 ok: EC.validate(m).ok && px && px.w === m.atlasSize.w && px.h === m.atlasSize.h && dec <= (hi ? EC.E1.hiCapBytes : EC.E1.capBytes) && (hi ? m.rung === 'hi' : m.rung === undefined) &&
                     m.cells.length === b.n && m.cells[0].src === 0 && m.cells[b.n - 1].src === b.n - 1 && m.cells[m.impact].src === b.imp && m.lift === 0.6 && m.contract.veil === 0.45 &&
                     m.audit.fadeIn.length === b.fades[0] && m.audit.fadeTail.length === b.fades[1] }; };
      const N = one(SPN[id], false), H = one(SPH[id], true), r = SPH[id].cellSize.w / SPN[id].cellSize.w;
      const wh = REG.routes[id].wholeHalf, lb = SPN[id].litBox, litOk = id === 'agneyastra' ? !lb && !wh : !!lb && !!SPH[id].litBox && !!wh && wh.cellW === SPN[id].cellSize.w && wh.litW === lb.x1 - lb.x0 && wh.litH === lb.y1 - lb.y0 && wh.maxStretch === 1.5 && lb.thr === 40 && lb.minShare === 0.004;   // NO-CUT ruling: the lit box (rule 2) and the route's copy for the pack pick
      return { id, N, H, ratio: +r.toFixed(3), lit: lb ? [lb.x0, lb.y0, lb.x1, lb.y1] : null, ok: N.ok && H.ok && litOk && r > 1.45 && r <= 1.5 + 1e-9 && !EC.validate(Object.assign({}, SPH[id], { rung: undefined })).ok }; });
    ok('V1 · THE PACKS ARE THE LAB\'S, WHOLE AND LIFTED (FINAL rulings 1, 3, 5): the twelve files match the hashes recorded from the lab packs (' + packs.filter((x) => x.ok).length + '/12); each clip plays first frame to last (' + Object.keys(RB).map((id) => RB[id].card + ' ' + RB[id].n + ' cells, beat ' + RB[id].beat).join(', ') + ') with its fades, the mid-tone lift (gamma 0.6) and the 45% veil in its contract; Pavamana and Dharma Kavacha carry their lit box (NO-CUT ruling 2: luminance >= 40 on >= 0.4% of a row/column over all cells, after the lift) and their route a copy of it for the pack pick; the normal set decodes under E1 and the large-screen set (×1.5, rung "hi") under its ruled cap of ' + (EC.E1.hiCapBytes / 1048576).toFixed(2) + ' MB — and is refused without its rung — ' + facts.map((f) => f.id + ' ' + f.N.cell + ' ' + f.N.mb + ' MB ' + f.N.kb + ' KB / ' + f.H.cell + ' ' + f.H.mb + ' MB ' + f.H.kb + ' KB').join('; '),
       packs.length === 12 && packs.every((x) => x.ok) && facts.every((f) => f.ok) && EC.E1.hiCapBytes === EC.E1.capBytes * 9 / 4, J(facts.filter((f) => !f.ok)));
    // V2 · the routes and contracts
    const COMBAT = { hitStop: +(/else if\(tier==='combat'\)\{ hitStop=(\d+); \}/.exec(HTML) || [])[1], hold: +(/let hold=(\d+), hitStop=0;/.exec(HTML) || [])[1] };
    const U2 = Object.keys(RB).map((id) => { const r = REG.routes[id], k = SPN[id].contract, kh = SPH[id].contract, lead = RB[id].imp * 1000 / SPN[id].fps;
      return { id, moment: r.moment, replaces: r.replaces, hold: +(k.castHitStopMs + k.castHoldMs).toFixed(2), lead: +lead.toFixed(2), aspect: r.aspect,
               ok: r.spec === 'effects/' + id + '/manifest.json' && r.hi === 'effects/' + id + '_hi/manifest.json' && r.hiAbovePx === 500 && Math.abs(r.aspect - SPN[id].cellSize.w / SPN[id].cellSize.h) < 0.01 && J(k) === J(kh) &&
                   (id === 'agneyastra' ? r.moment === 'damage' && r.replaces === 'sprDamage' && k.trigger === 'damage' && k.anchor === 'target-card-centre' && k.castHitStopMs === COMBAT.hitStop && k.castHoldMs === COMBAT.hold && SPN[id].scaleRule.boardFit === true
                                        : r.moment === 'play' && r.replaces === (id === 'pavamana' ? 'sprPavamana' : 'sprKavacha') && k.trigger === 'play' && k.anchor === 'caster-board-row' && Math.abs(k.castHitStopMs + k.castHoldMs - lead) < 0.01) }; });
    ok('V2 · THE ROUTES AND THEIR BEATS: agneyastra → its damage beat on the target card (the combat tier, ' + COMBAT.hitStop + ' + ' + COMBAT.hold + ' ms, as before; its strike sized to the board — boardFit), pavamana and kavacha → the play, anchored on the caster\'s own card row, their hold the lead to the beat frame (' + U2.filter((x) => x.id !== 'agneyastra').map((x) => x.id + ' ' + x.lead + ' ms unscaled').join(', ') + '); each route names its large-screen pack, its threshold (500 CSS px) and its clip\'s aspect (' + U2.map((x) => x.id + ' ' + x.aspect).join(', ') + '); the two sets carry the same contract',
       COMBAT.hitStop === 70 && COMBAT.hold === 700 && U2.every((x) => x.ok), J(U2));
    // V3 · registration
    const prev = JSON.parse(fs.readFileSync(path.join(MAN, 'registry.json'), 'utf8')); ['agneyastra', 'pavamana', 'kavacha', 'nagastra', 'tamasa', 'sanjivani'].forEach((k) => delete prev.routes[k]);
    ok('V3 · REGISTRATION: the registry routes the three rebuilt clips after Lanka Dahan, then the regenerated Nagastra and Tamasa (section K), then (batch 3) Sanjivani Corruption (section S), and nothing else moves — with the six taken out it is the certified 82\'s registry, byte for byte (X1 proves the digest)',
       J(Object.keys(REG.routes).slice(6)) === J(['agneyastra', 'pavamana', 'kavacha', 'nagastra', 'tamasa', 'sanjivani']) && J(Object.keys(prev.routes)) === J(['vajra', 'sudarshana', 'pashupata', 'brahmastra', 'venomstrike', 'lankadahan']));
    // a real cast of each, through the engine
    const castR = (id) => { const deva = ['Yama', 'Marut', 'Chandra Dev', 'Deva Soldier', 'Kubera', 'Urvashi', 'Brihaspati', 'Narada', 'Vishwakarma', 'Indra', 'Gandharva'], asura = ['Bana Asura', 'Ravana', 'Vibhishana', 'Narakasura', 'Maricha', 'Tataka', 'Kumbhakarna', 'Mahabali', 'Kalanemi', 'Hiranyakashipu', 'Meghnad'];
      const b = RB[id], mine = [b.card].concat(deva), lay = id === 'agneyastra' ? [[1, 'Bana Asura']] : [];
      for (let seed = 1; seed < 500; seed++) { let x = seed; const rng = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
        const g = E.newGame({ rng, realm: 'mrityulok', wave1: true, p0Faction: 'devas', p1Faction: 'asuras', scenario: { p0Deck: mine.slice(0, 12), p1Deck: asura.slice(0, 12), p0Hand: mine.slice(0, 10), p1Hand: asura.slice(0, 10), mulligan: 0 } });
        if (g.turn !== (lay.length ? lay[0][0] : 0)) continue; let okL = true;
        for (const [s3, n] of lay) { if (g.turn !== s3) { okL = false; break; } const i = g.players[s3].hand.findIndex((c) => c.n === n); if (i < 0) { okL = false; break; } E.playCard(g, s3, i); }
        if (!okL || g.turn !== 0) continue; const h = g.players[0].hand.findIndex((c) => c.n === b.card); if (E.playableIndices(g, 0).indexOf(h) < 0) continue;
        const e0 = g.events.length; E.playCard(g, 0, h); return { events: g.events.slice(e0), casterSeat: 0 }; } return null; };
    const BR = {}; for (const id in RB) BR[id] = castR(id);
    // V4 · whole-clip turn times
    const TU = [];
    for (const id in RB) for (const sp of ['relaxed', 'normal', 'fast']) { const vfxT = BEAT.speeds[sp] * BEAT.choreo, p = BR[id] && EC.plan(BR[id], SPN[id], { mode: 'full', choreoSpeed: vfxT, casterSeat: 0 }), k = SPN[id].contract;
      TU.push(p ? { id, sp, clip: p.clip, impact: +p.timeline.impactAt.toFixed(1), want: +((k.castHitStopMs + k.castHoldMs) * vfxT).toFixed(1), start: +p.timeline.clipStart.toFixed(1), end: +p.timeline.clipEnd.toFixed(1), cost: p.timeline.waitCostMs } : { id, sp, clip: false }); }
    const nrm = (id) => TU.find((x) => x.id === id && x.sp === 'normal') || {};
    ok('V4 · THE WHOLE CLIP, ITS BEAT ON THE HELD BOARD (FINAL ruling 1): through the engine (' + Object.keys(RB).map((id) => RB[id].card + ' ' + (BR[id] ? BR[id].events.map((e) => e.type).join('+') : 'NO BOARD')).join(' · ') + '), at Relaxed, Normal and Fast each clip\'s beat cell lands at the end of its cast beat — the moment the held board turns — with 0 ms of wire clock. At Normal: Agneyastra ' + nrm('agneyastra').impact + ' ms (the classic\'s own beat, unchanged), Pavamana ' + nrm('pavamana').impact + ' ms and Dharma Kavacha ' + nrm('kavacha').impact + ' ms (the classic 910: the whole clip\'s lead to its beat); each plays to its last frame (' + Object.keys(RB).map((id) => id + ' ends ' + nrm(id).end + ' ms').join(', ') + ')',
       Object.values(BR).every(Boolean) && TU.every((x) => x.clip && Math.abs(x.impact - x.want) < 0.1 && x.cost < 1e-6 && x.start >= -0.1) && Math.abs(nrm('pavamana').impact - 2166.7) < 0.1 && Math.abs(nrm('kavacha').impact - 2383.3) < 0.1 && Math.abs(nrm('agneyastra').impact - 1001) < 0.1, J(TU));
    // V5 · THE STANDING PLACEMENT RULE (owner, NO-CUT ruling 2026-11-26 18:04), judged independently of the player's code on all 16 measured screens
    const DMV = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports, place = [];
    // a WIDE board = the large-screen test (the plate at "fit" wider than the route's hiAbovePx, 500), re-implemented here from the registry (V6: the page agrees)
    const WIDE = (w, h, m) => { const rt = REG.routes[m.cardId], a = rt && rt.aspect ? rt.aspect : m.cellSize.w / m.cellSize.h; return Math.min(w, h * a) > (rt && rt.hiAbovePx ? rt.hiAbovePx : 500); };
    const fenv = (w, h, halves, rows, card) => ({ now: () => 0, canvas: { width: w * 2, height: h * 4, getContext: () => ({ setTransform() {}, clearRect() {}, drawImage() {}, globalAlpha: 1, globalCompositeOperation: 'source-over' }) }, dpr: 2,
      cardOf: () => card, halfOf: (st) => halves[st], fieldOf: () => ({ w, h }), unitsOf: (st) => rows[st] || [], wideBoard: (m) => WIDE(w, h, m), loadAtlas: (m) => ({ source: {}, bytes: m.atlasSize.w * m.atlasSize.h * 4, close() {} }),
      render() {}, sound() {}, crack() {}, removal() {}, callout() {}, onDone() {} });
    // the whole-in-half expectation: the lit box fitted to the half with an 8 px margin, centred across it; clipped to the half, feathered 8 px there
    const halfFit = (m, hf) => { const lb = m.litBox, s2 = Math.min((hf.w - 16) / (lb.x1 - lb.x0), (hf.h - 16) / (lb.y1 - lb.y0)); return { scale: s2, x: hf.cx - (lb.x0 + lb.x1) / 2 * s2, y: hf.top + hf.h / 2 - (lb.y0 + lb.y1) / 2 * s2 }; };
    for (const id in RB) for (const v of DMV) for (const seat of [0, 1]) for (const n of [1, 3, 5]) {
      const w = v.half.w, hh = v.half.h, FH = 2 * hh + 2, halves = { 1: { cx: w / 2, cy: hh / 2, top: 0, w, h: hh }, 0: { cx: w / 2, cy: hh + 2 + hh / 2, top: hh + 2, w, h: hh } };
      const cw = v.card.w, ch = v.card.h, gap = 6, x0 = Math.min(0.06 * w, 40), row = (st) => Array.from({ length: n }, (_, k) => ({ cx: x0 + cw / 2 + k * (cw + gap), cy: halves[st].top + hh * 0.55, w: cw, h: ch }));
      const rows = { 0: row(0), 1: row(1) }, tgt = rows[1 - seat][Math.floor(n / 2)];
      const run = EC.createPlayer(fenv(w, FH, halves, rows, tgt)).play(Object.assign({}, BR[id], { casterSeat: seat }), SPN[id], { before: null, after: null }, { mode: 'full', choreoSpeed: 1.3, casterSeat: seat }), pl = run && run.places && run.places[0];
      const m = SPN[id], ax = pl ? pl.x + m.anchor.x * pl.scale : NaN, ay = pl ? pl.y + m.anchor.y * pl.scale : NaN, own = id === 'agneyastra' ? 1 - seat : seat, R = rows[own], hf = halves[own];
      const rtop = Math.min(...R.map((c) => c.cy - c.h / 2)), rbot = Math.max(...R.map((c) => c.cy + c.h / 2)), fit = Math.min(w / m.cellSize.w, FH / m.cellSize.h), wide = WIDE(w, FH, m);
      const mode = id === 'agneyastra' ? 'target' : wide ? 'half' : 'row';
      let ok2 = !!pl, extra = {};
      if (mode === 'target') ok2 = ok2 && Math.abs(pl.scale - fit) < 1e-6 && Math.abs(ax - tgt.cx) < 0.01 && Math.abs(ay - tgt.cy) < 0.01 && !pl.clip;
      else if (mode === 'half') {   // wide: the WHOLE picture inside the half it acts on — nothing outside it — the lit box 8 px inside its edges, centred across it
        const e = halfFit(m, hf), lb = m.litBox, L = pl.x + lb.x0 * pl.scale, T = pl.y + lb.y0 * pl.scale, Rr = pl.x + lb.x1 * pl.scale, B = pl.y + lb.y1 * pl.scale;
        extra = { drawn: [Math.round(pl.w), Math.round(pl.h)], ofHalf: +(pl.w / w).toFixed(3), lit: [+L.toFixed(1), +T.toFixed(1), +Rr.toFixed(1), +B.toFixed(1)] };
        ok2 = ok2 && Math.abs(pl.scale - e.scale) < 1e-9 && Math.abs(pl.x - e.x) < 0.01 && Math.abs(pl.y - e.y) < 0.01 && !!pl.clip && J(pl.clip) === J({ x: 0, y: hf.top, w, h: hh }) && pl.feather === 8 &&
          L >= 8 - 0.01 && Rr <= w - 8 + 0.01 && T >= hf.top + 8 - 0.01 && B <= hf.top + hh - 8 + 0.01 && (Math.abs(L - 8) < 0.01 && Math.abs(Rr - (w - 8)) < 0.01 || Math.abs(T - hf.top - 8) < 0.01 && Math.abs(B - (hf.top + hh - 8)) < 0.01);
      } else {   // a phone: "fit", the main action on the caster's row, at full size where the whole picture fits so, else shrunk just enough (never a cut)
        const feas = (s2) => m.cellSize.w * s2 <= w + 0.01 && Math.max(0, rtop - m.anchor.y * s2) <= Math.min(FH - m.cellSize.h * s2, rbot - m.anchor.y * s2) + 0.01;
        const full = Math.abs(pl.scale - fit) < 1e-6; extra = { full, frac: +(pl.scale / fit).toFixed(3) };
        ok2 = ok2 && !pl.clip && ay >= rtop - 0.01 && ay <= rbot + 0.01 && pl.x >= -0.01 && pl.x + pl.w <= w + 0.01 && pl.y >= -0.01 && pl.y + pl.h <= FH + 0.01 && pl.scale <= fit + 1e-9 && (full ? feas(fit) : !feas(fit) && !feas(pl.scale * 1.005));
      }
      place.push(Object.assign({ id, vp: v.vw + 'x' + v.vh, seat, n, wide, mode, pl: pl && [+pl.x.toFixed(1), +pl.y.toFixed(1), +pl.w.toFixed(1), +pl.h.toFixed(1)], ok: ok2 }, extra));
    }
    const wideVps = [...new Set(place.filter((x) => x.id === 'pavamana' && x.wide).map((x) => x.vp))], narrowVps = [...new Set(place.filter((x) => x.id === 'pavamana' && !x.wide).map((x) => x.vp))];
    const symm = ['pavamana', 'kavacha'].every((id2) => wideVps.every((vp) => { const a2 = place.filter((x) => x.id === id2 && x.vp === vp).map((x) => [x.pl[0], x.pl[2], x.pl[3]].join()); return new Set(a2).size === 1; }));
    const at = (id2, vp) => place.find((x) => x.id === id2 && x.vp === vp && x.seat === 0 && x.n === 3) || {};
    ok('V5 · THE STANDING PLACEMENT RULE (NO-CUT ruling, owner, 26 Nov 2026 18:04 — every earlier wide-board placement ruling withdrawn), on all ' + DMV.length + ' measured screens, both seats, with 1, 3 and 5 Units (' + place.length + ' placements), judged independently: on the ' + wideVps.length + ' WIDE screens (' + wideVps.join(', ') + ') Pavamana and Dharma Kavacha play WHOLE inside the caster\'s half — the lit box fitted to the half with an 8 px margin and centred across it, the plate clipped to the half and feathered 8 px there, nothing drawn outside it, the same size for both seats and any Units (' + symm + '); 1280x800: Pavamana ' + J(at('pavamana', '1280x800').drawn) + ' px (' + Math.round(100 * at('pavamana', '1280x800').ofHalf) + '% of the half\'s width), Kavacha ' + J(at('kavacha', '1280x800').drawn) + ' px (' + Math.round(100 * at('kavacha', '1280x800').ofHalf) + '%); on the ' + narrowVps.length + ' phones (' + narrowVps.join(', ') + ') the "fit" placement as built — the main action (Kavacha\'s domes\' base) on the caster\'s row, at full size where the whole picture fits so, else shrunk just enough, never a cut; Agneyastra stays large on its one target card on every screen',
       place.length === 3 * DMV.length * 6 && place.every((x) => x.ok) && symm && wideVps.length === 12 && narrowVps.length === 4, J(place.filter((x) => !x.ok).slice(0, 4)));
    // V6 · the pack pick, on the shipped glue, over every measured screen: the two tests of the NO-CUT ruling (owner, 26 Nov 2026) — the large-screen test decides
    // the PLACEMENT (fxWideBoard), the drawn stretch decides the PACK (fxHiPick): a whole-in-half clip takes the large-screen set only where its normal pack would be
    // stretched past x1.5 at the size it is drawn; Agneyastra keeps the old pick. The pick is made at hand entry, never at the cast (ruling 2 of stage 2).
    const picks = [];
    for (const v of DMV) { const w = v.half.w, hh = v.half.h, FH = 2 * hh + 2;
      const S = sandbox({ fieldRect: { left: 0, top: 0, width: w, height: FH }, halves: { '.half.opp': { left: 0, top: 0, width: w, height: hh }, '.half.me': { left: 0, top: hh + 2, width: w, height: hh } } }); await S.fx.fxBoot();
      const p = {}, want = {}, wb = {};
      for (const id in RB) { const m = SPN[id], lb = m.litBox, wide = WIDE(w, FH, m); p[id] = S.fx.fxHiPick(REG.routes[id]); wb[id] = S.fx.fxWideBoard(REG.routes[id].aspect, REG.routes[id].hiAbovePx) === wide;
        want[id] = id === 'agneyastra' ? wide : wide && Math.min((w - 16) / (lb.x1 - lb.x0), (hh - 16) / (lb.y1 - lb.y0)) > 1.5; }
      const spec = await S.fx.fxSpec('pavamana');
      picks.push({ vp: v.vw + 'x' + v.vh, tier: v.tier, p, want, wb, stretch: +Math.min((w - 16) / (SPN.pavamana.litBox.x1 - SPN.pavamana.litBox.x0), (hh - 16) / (SPN.pavamana.litBox.y1 - SPN.pavamana.litBox.y0)).toFixed(2),
                   fetched: S.fetched.filter((f) => /effects\//.test(f[0])).map((f) => f[0]), rung: spec && spec.rung }); }
    const S0 = sandbox({ fieldRect: { left: 0, top: 0, width: 0, height: 0 } }); await S0.fx.fxBoot(); const unlaid = Object.keys(RB).every((id) => S0.fx.fxHiPick(REG.routes[id]) === false);
    const phoneP = picks.filter((x) => x.tier === 'phone'), bigP = picks.filter((x) => x.tier !== 'phone');
    ok('V6 · THE TWO TESTS (NO-CUT ruling, owner, 26 Nov 2026), ON THE SHIPPED GLUE: the large-screen test (fxWideBoard) decides the placement and agrees with V5\'s on every screen; the PACK is the smallest that is sharp where it is drawn — Pavamana and Dharma Kavacha take the large-screen set only where their normal pack would be stretched past ×1.5 inside the half (' + bigP.map((x) => x.vp + ' ×' + x.stretch + (x.p.pavamana ? ' hi' : ' normal')).join(', ') + ' for Pavamana), Agneyastra keeps the old test; no phone ever picks it (' + phoneP.map((x) => x.vp).join(', ') + ' → normal, and only the normal manifest is fetched); each pick fetches only its own manifest; a board not yet laid out picks the normal pack',
       phoneP.length === 4 && phoneP.every((x) => !x.p.agneyastra && !x.p.pavamana && !x.p.kavacha && x.rung === undefined && J(x.fetched) === J(['assets/manifest/effects/pavamana/manifest.json'])) &&
       picks.every((x) => Object.values(x.wb).every(Boolean) && Object.keys(RB).every((id) => x.p[id] === x.want[id]) && J(x.fetched) === J(['assets/manifest/effects/' + (x.p.pavamana ? 'pavamana_hi' : 'pavamana') + '/manifest.json']) && (x.rung === (x.p.pavamana ? 'hi' : undefined))) &&
       bigP.some((x) => x.p.pavamana) && bigP.some((x) => !x.p.pavamana) && unlaid, J(picks.filter((x) => !(Object.keys(RB).every((id) => x.p[id] === x.want[id])))));
    // V7 · the veil, on the shipped glue and the real packs: off until the clip draws, in over cells 0–3, out with the fade tail, never stuck
    const veil = {};
    for (const id in RB) {
      const c = { id, n: RB[id].card, t: RB[id].t }, ev = BR[id].events, m = SPN[id], tail = m.audit.fadeTail.length - 1, nC = m.cells.length;
      const H7 = { '.half.opp': { left: 0, top: 0, width: 355, height: 209 }, '.half.me': { left: 0, top: 211, width: 355, height: 209 } };   // the default sandbox board, 355x420, in two halves
      const S = sandbox({ halves: H7 }); await S.fx.fxBoot(); await S.fx.fxPrefetch(id); await flush(); const r = S.fx.fxCast(c, ev[0], ev, {}); await flush();
      // NO-CUT ruling 8: the veil lies on the half the effect acts on (the caster's: the lower half for seat 0), softened at the middle line; Agneyastra's (one card) keeps the board
      const vs = S.veil.style, place8 = id === 'agneyastra' ? vs.top === '0' && vs.height === '100%' && !vs.maskImage : vs.top === '211px' && vs.height === '209px' && vs.maskImage === 'linear-gradient(to bottom, transparent 0, #000 24px)' && vs.webkitMaskImage === vs.maskImage;
      const before = S.veil.style.opacity; const seen = {}; let guard = 0;
      while (S.fx.FX.run && !S.fx.FX.run.done && guard++ < 4000) { S.tick(8); if (id === 'agneyastra' && guard === 140) S.fx.fxBeatFrom(ev.find((e) => e.type === 'damage' && e.abilityName === 'Agneyastra')); S.fx.fxVeil(); const dr = S.fx.FX.run && S.fx.FX.run.log.drawn; if (dr && dr.length) { const ix = dr[dr.length - 1]; if (seen[ix] == null) seen[ix] = +S.veil.style.opacity; } }
      S.fx.fxVeil(); const after = S.veil.style.opacity;
      const want = (ix) => +(0.45 * Math.max(0, Math.min(1, (ix + 1) / 4, (nC - 1 - ix) / tail))).toFixed(3);
      const ixs = Object.keys(seen).map(Number), bad = ixs.filter((ix) => Math.abs(seen[ix] - want(ix)) > 0.0015);
      // skip, error, fail-open: never left on, never shown with the classic
      const S2 = sandbox(); await S2.fx.fxBoot(); await S2.fx.fxPrefetch(id); await flush(); S2.fx.fxCast(c, ev[0], ev, {}); await flush(); for (let i = 0; i < 90; i++) S2.tick(16); S2.fx.fxVeil(); const mid2 = +S2.veil.style.opacity; S2.fx.fxSkip(); const skipped = S2.veil.style.opacity;
      const S3 = sandbox(); await S3.fx.fxBoot(); await S3.fx.fxPrefetch(id); await flush(); S3.fx.fxCast(c, ev[0], ev, {}); await flush(); for (let i = 0; i < 90; i++) S3.tick(16); S3.fx.fxVeil(); const mid3 = +S3.veil.style.opacity; S3.fx.fxOnError(new Error('x')); const errored = S3.veil.style.opacity;
      const S4 = sandbox({ decodeFails: true }); await S4.fx.fxBoot(); await S4.fx.fxPrefetch(id); await flush(); S4.fx.fxCast(c, ev[0], ev, {}); await flush(); await flush(); S4.tick(16); S4.fx.fxVeil(); const failed = S4.veil.style.opacity;
      const S5 = sandbox(); await S5.fx.fxBoot(); const nr = S5.fx.fxCast(c, ev[0], ev, {}); S5.fx.fxVeil(); const classic = S5.veil.style.opacity;
      veil[id] = { place8, at: [vs.top, vs.height], cells: ixs.length, first: seen[0], full: seen[10], last: seen[nC - 1], before, after, bad: bad.slice(0, 3), mid2, skipped, mid3, errored, failed, classic, nr: nr === null,
        ok: !!r && place8 && before === '0' && ixs.length >= nC - 2 && !bad.length && seen[10] === 0.45 && after === '0' && mid2 > 0 && skipped === '0' && mid3 > 0 && errored === '0' && failed === '0' && classic === '0' && nr === null };
    }
    ok('V7 · THE VEIL (FINAL ruling 4), ON THE SHIPPED GLUE AND THE REAL PACKS: #fxveil is off until the clip draws its first cell, rises over cells 0–3, holds at 45%, falls with the clip\'s own fade tail to 0 on its last cell — sampled cell by cell for all three (' + Object.keys(veil).map((id) => id + ' ' + veil[id].cells + ' cells: ' + veil[id].first + ' → ' + veil[id].full + ' → ' + veil[id].last).join('; ') + ') — and is 0 the moment the clip ends, is skipped, errors or fails to decode; a classic fallback (not ready at the cast) never shows it. NO-CUT ruling 8: it lies on the half the effect acts on only — Pavamana\'s and Kavacha\'s on the caster\'s half, softened over 24 px at the middle line (' + Object.keys(veil).map((id) => id + ' ' + veil[id].at.join('/')).join(', ') + '); Agneyastra\'s, aimed at one card, keeps the whole board',
       Object.values(veil).every((x) => x.ok), J(veil));
    // V8 · the page's lines and fail-open
    const has = (re) => re.test(HTML), fo = {};
    const u8 = { veilLayer: has(/<div id="victimlayer"><\/div>[^\n]*\n    <div id="fxveil"><\/div>[^\n]*\n    <canvas id="vfxcanvas"><\/canvas>\n    <canvas id="effectclip"><\/canvas>/) && has(/#fxveil\{ position:absolute; left:0; right:0; top:0; height:100%; z-index:4; background:#000; opacity:0; pointer-events:none; \}/) && has(/    try\{ fxVeilPlace\(\/-board-row\$\/\.test\(k\.anchor\|\|''\) \? \(k\.anchor==='enemy-board-row' \? 1-casterSeat : casterSeat\) : null\); \}catch\(e\)\{\}/) && has(/#victimlayer\{[^}]*z-index:4/),
      tick: has(/try\{ fxVeil\(\); \}catch\(e\)\{ fxVeilOff\(\); \}/) && has(/function fxSkip\(\)\{ fxVeilOff\(\);/) && has(/function fxOnError\(e\)\{\n  fxVeilOff\(\);/) && has(/FX\.raf=0; fxVeilOff\(\);/),
      noSwitches: !/__dyFx|sizeMode|enemyMode/.test(HTML),
      agneyastra: has(/if\(fxOwnsMoment\('agneyastra'\)\) FX\.pendingFire=fire; else fire\(\);/), pavamana: has(/if\(!fxOwnsMoment\('pavamana', fire\)\) fire\(\);/), kavacha: has(/if\(!fxOwnsMoment\('kavacha', fire\)\) fire\(\);/) };
    for (const id in RB) {
      const ev = BR[id].events, c = { id, n: RB[id].card, t: RB[id].t };
      const S1 = sandbox(); await S1.fx.fxBoot(); const notReady = S1.fx.fxCast(c, ev[0], ev, {});
      const S2 = sandbox(); await S2.fx.fxBoot(); await S2.fx.fxPrefetch(id); await flush(); const r2 = S2.fx.fxCast(c, ev[0], ev, {}); await flush(); S2.tick(16); const owns = S2.fx.fxOwnsMoment(id, () => {});
      const S3 = sandbox({ decodeFails: true }); await S3.fx.fxBoot(); await S3.fx.fxPrefetch(id); await flush(); const r3 = S3.fx.fxCast(c, ev[0], ev, {}); await flush(); await flush(); S3.tick(16); let f3 = 0; const owns3 = S3.fx.fxOwnsMoment(id, () => f3++); await flush(); if (!owns3) f3++;
      fo[id] = { notReady: notReady === null, ready: !!r2 && r2.plan.clip && owns === true, failed: !!r3 && f3 === 1 };
    }
    ok('V8 · THE PAGE\'S LINES AND FAIL-OPEN: the veil layer sits inside the board above the cards, the board art and the victim clones (z 4, after #victimlayer) and under both effect layers (#vfxcanvas z 5, #effectclip z 6) — the score plaques live in #hudwrap (fixed, z 95), above the board, so the veil never covers them; it is driven only by the clip\'s own frame loop and turned off on skip, error and finish; the cast places it on the half the effect acts on (NO-CUT ruling 8); the preview switches (tall, cut, whole) are gone; each classic plate stays behind its clip\'s ownership test; for all three a clip not ready at the cast never starts (the classic plays), a ready clip owns its moment, a clip that will not decode hands the moment back to the classic, once: ' + J(u8),
       Object.values(u8).every(Boolean) && Object.values(fo).every((x) => x.notReady && x.ready && x.failed), J({ u8, fo }));
  }

  // ═══ K · THE NO-CUT RULING (owner, 2026-11-26 18:04): THE REGENERATED NAGASTRA AND TAMASA, ROUTED BACK ON ═══
  console.log('\n── K · Nagastra and Tamasa: the regenerated clips (the NO-CUT ruling, 26 Nov 2026) ──');
  {
    const KB = { nagastra: { card: 'Nagastra', n: 72, imp: 32, trig: 'token', rep: 'sprNagastra', src: 'bfe80d47' }, tamasa: { card: 'Tamasa', n: 72, imp: 31, trig: 'play', rep: 'sprTamasa', src: 'fdbdfc78' } };
    const KS = {}, KH = {}; for (const id in KB) { KS[id] = loadSpec(REG.routes[id].spec); KH[id] = loadSpec(REG.routes[id].hi); }
    // K1 · the packs and routes: the lab's files, the owner's clips (the source hash in the manifest), the whole clip, the lift, 65% veil, the lit box
    const kp = Object.keys(PIN.rebuildPacks).filter((rel) => /nagastra|tamasa/.test(rel)).map((rel) => sha(fs.readFileSync(path.join(MAN, rel))) === PIN.rebuildPacks[rel]);
    const k1 = Object.keys(KB).map((id) => { const b = KB[id], r = REG.routes[id], one = (m, hi) => { const bz = fs.readFileSync(path.join(path.dirname(m.__file), m.atlas)), dec = m.atlasSize.w * m.atlasSize.h * 4, lb = m.litBox;
        return { cell: m.cellSize.w + '×' + m.cellSize.h, mb: +(dec / 1048576).toFixed(2), kb: Math.round(bz.length / 1024),
                 ok: EC.validate(m).ok && dec <= (hi ? EC.E1.hiCapBytes : EC.E1.capBytes) && (hi ? m.rung === 'hi' : m.rung === undefined) && m.source.indexOf(b.src) >= 0 && m.cells.length === b.n && m.cells[0].src === 0 && m.cells[b.n - 1].src === b.n - 1 &&
                     m.cells[m.impact].src === b.imp && m.lift === 0.6 && m.contract.veil === 0.65 && m.contract.trigger === b.trig && m.contract.anchor === 'enemy-board-row' && Math.abs(m.contract.castHitStopMs + m.contract.castHoldMs - b.imp * 1000 / 24) < 0.01 &&
                     m.audit.fadeIn.length === 4 && m.audit.fadeTail.length === 8 && !!lb && lb.thr === 40 }; };
      const N = one(KS[id], false), H = one(KH[id], true), lb = KS[id].litBox;
      return { id, N, H, ok: N.ok && H.ok && r.moment === b.trig && r.replaces === b.rep && r.hi === 'effects/' + id + '_hi/manifest.json' && r.hiAbovePx === 500 && Math.abs(r.aspect - KS[id].cellSize.w / KS[id].cellSize.h) < 0.01 &&
                         J(r.wholeHalf) === J({ cellW: KS[id].cellSize.w, litW: lb.x1 - lb.x0, litH: lb.y1 - lb.y0, maxStretch: 1.5 }) }; });
    ok('K1 · ROUTED BACK ON, FROM THE OWNER\'S CLIPS (the NO-CUT ruling, rule 7): nagastra → the Venom tokens\' beat (f032), tamasa → the play, its own beat f031 (the slam — the clip\'s largest picture change, measured); both packed from the owner\'s premium clips (sha256 bfe80d47…, fdbdfc78… in each manifest), the whole clip (72 cells, f000–f071), the mid-tone lift, fades 4/8, the 65% veil, their lit box and its route copy; all eight files byte-identical to the lab\'s (' + kp.filter(Boolean).length + '/8) — ' + k1.map((x) => x.id + ' ' + x.N.cell + ' ' + x.N.mb + ' MB ' + x.N.kb + ' KB / ' + x.H.cell + ' ' + x.H.mb + ' MB ' + x.H.kb + ' KB').join('; '),
       kp.length === 8 && kp.every(Boolean) && k1.every((x) => x.ok), J(k1.filter((x) => !x.ok)));
    // K2 · on the shipped glue: the hand-entry prefetch fetches them, the cast starts the clip and it owns its moment; not ready or a failed decode → the classic, once
    const evK = { nagastra: [{ type: 'play', sourceUid: 1, abilityName: 'Nagastra' }, { type: 'token', abilityName: 'Nagastra', targetUids: [5, 6] }], tamasa: [{ type: 'play', sourceUid: 2, abilityName: 'Tamasa' }] };
    const S = sandbox(); await S.fx.fxBoot(); S.ctx.G.players[0].hand.push({ id: 'nagastra', n: 'Nagastra' }, { id: 'tamasa', n: 'Tamasa' }); S.fx.fxPrefetchHands(); await flush(); await flush();
    const got = S.fetched.filter((f) => /nagastra|tamasa/.test(f[0])).map((f) => f[0]).sort(), k2 = {};
    for (const id in KB) { const Sx = sandbox(); await Sx.fx.fxBoot(); await Sx.fx.fxPrefetch(id); await flush(); const r = Sx.fx.fxCast({ id, n: KB[id].card, t: 'astra' }, evK[id][0], evK[id], {}); await flush(); Sx.tick(16); const owns = Sx.fx.fxOwnsMoment(id, () => {});
      const Sn = sandbox(); await Sn.fx.fxBoot(); const nr = Sn.fx.fxCast({ id, n: KB[id].card, t: 'astra' }, evK[id][0], evK[id], {}); let fn = 0; if (!Sn.fx.fxOwnsMoment(id, () => fn++)) fn++;
      const Sf = sandbox({ decodeFails: true }); await Sf.fx.fxBoot(); await Sf.fx.fxPrefetch(id); await flush(); const rf = Sf.fx.fxCast({ id, n: KB[id].card, t: 'astra' }, evK[id][0], evK[id], {}); await flush(); await flush(); Sf.tick(16); let ff = 0; const of = Sf.fx.fxOwnsMoment(id, () => ff++); await flush(); if (!of) ff++;
      k2[id] = { ready: !!r && r.plan.clip && owns === true, notReady: nr === null && fn === 1, failed: !!rf && ff === 1 }; }
    ok('K2 · ON THE SHIPPED GLUE: with both cards in hand the hand-entry prefetch fetches their manifests and atlases (' + got.length + ' fetches) — the pack is picked there, never at the cast; a ready clip starts at the cast and owns its moment; a clip not ready at the cast never starts and the classic plate fires once; a clip that will not decode hands the moment back to the classic, once: ' + J(k2),
       got.filter((f) => /manifest\.json$/.test(f)).length === 2 && got.filter((f) => /atlas\.webp$/.test(f)).length === 2 && Object.values(k2).every((x) => x.ready && x.notReady && x.failed), J({ got, k2 }));
    // K3 · the classic plates stay as the fail-open fallback, at their one call site behind the ownership test
    const has = (re) => re.test(HTML);
    const lines = { nagastra: has(/fire=\(\)=>VFX\.sprNagastra\(r\.left\+r\.width\/2, r\.top\+r\.height\*0\.5, r\.width\*1\.04\); if\(fxOwnsMoment\('nagastra'\)\) FX\.pendingFire=fire; else fire\(\);/) && (HTML.match(/VFX\.sprNagastra\(/g) || []).length === 1,
      tamasa: has(/fire=\(\)=>VFX\.sprTamasa\(r\.left\+r\.width\/2, r\.top\+r\.height\*0\.5, r\.width\*1\.04\); if\(!fxOwnsMoment\('tamasa', fire\)\) fire\(\);/) && (HTML.match(/VFX\.sprTamasa\(/g) || []).length === 1 };
    ok('K3 · THE CLASSIC PLATES ARE THE FAIL-OPEN FALLBACK, UNCHANGED: sprNagastra at the Venom tokens\' beat and sprTamasa at the cast, each at its one call site behind the clip\'s ownership test (one effect at a time): ' + J(lines), lines.nagastra && lines.tamasa);
    // K4 · the turn: the whole clip from the cast, the play beat ending on the beat frame — Nagastra 1733.3 ms, Tamasa 1679.2 ms at Normal (the classic 1001)
    const k4 = []; for (const id in KB) for (const sp of ['relaxed', 'normal', 'fast']) { const vfxT = BEAT.speeds[sp] * BEAT.choreo, pl = EC.plan({ events: evK[id], casterSeat: 0 }, KS[id], { mode: 'full', choreoSpeed: vfxT, casterSeat: 0 }), k = KS[id].contract;
      k4.push({ id, sp, impact: pl ? +pl.timeline.impactAt.toFixed(1) : null, want: +((k.castHitStopMs + k.castHoldMs) * vfxT).toFixed(1), start: pl ? +pl.timeline.clipStart.toFixed(1) : null }); }
    const kn = (id) => (k4.find((x) => x.id === id && x.sp === 'normal') || {}).impact;
    ok('K4 · THE WHOLE CLIP FROM THE CAST, ITS BEAT AT THE END OF THE PLAY BEAT: at Relaxed, Normal and Fast each clip starts at the cast and its beat cell lands where the play beat ends — at Normal Nagastra ' + kn('nagastra') + ' ms (f032, the Venom tokens) and Tamasa ' + kn('tamasa') + ' ms (f031, the turn indicator), against the classic 1001',
       k4.every((x) => x.impact != null && Math.abs(x.impact - x.want) < 0.1 && x.start === 0) && Math.abs(kn('nagastra') - 1733.3) < 0.1 && Math.abs(kn('tamasa') - 1679.2) < 0.1, J(k4));
    // K5 · placement (the standing rule): wide → whole inside the OPPOSITE half; a phone → the "fit" placement, the strike point on the opponent's card row, whole
    const DMV = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports, op = [];
    const WIDEK = (w, h, m) => { const rt = REG.routes[m.cardId], a2 = rt && rt.aspect ? rt.aspect : m.cellSize.w / m.cellSize.h; return Math.min(w, h * a2) > (rt && rt.hiAbovePx ? rt.hiAbovePx : 500); };
    for (const id in KB) for (const v of DMV) for (const seat of [0, 1]) { const w = v.half.w, hh = v.half.h, FH = 2 * hh + 2, halves = { 1: { cx: w / 2, cy: hh / 2, top: 0, w, h: hh }, 0: { cx: w / 2, cy: hh + 2 + hh / 2, top: hh + 2, w, h: hh } }, hit = halves[1 - seat];
      const cw = v.card.w, chh = v.card.h, x0 = Math.min(0.06 * w, 40), R = Array.from({ length: 3 }, (_, k) => ({ cx: x0 + cw / 2 + k * (cw + 6), cy: hit.top + hh * 0.55, w: cw, h: chh }));
      const env = { now: () => 0, canvas: { width: w * 2, height: FH * 2, getContext: () => ({ setTransform() {}, clearRect() {}, drawImage() {}, globalAlpha: 1, globalCompositeOperation: 'source-over' }) }, dpr: 2,
        cardOf: () => null, halfOf: (st) => halves[st], fieldOf: () => ({ w, h: FH }), unitsOf: (st) => (st === 1 - seat ? R : []), wideBoard: (m) => WIDEK(w, FH, m), loadAtlas: (m) => ({ source: {}, bytes: m.atlasSize.w * m.atlasSize.h * 4, close() {} }), render() {}, sound() {}, crack() {}, removal() {}, callout() {}, onDone() {} };
      const m = KS[id], run = EC.createPlayer(env).play({ events: evK[id], casterSeat: seat }, m, { before: null, after: null }, { mode: 'full', choreoSpeed: 1.3, casterSeat: seat }), pl = run && run.places && run.places[0];
      const wide = WIDEK(w, FH, m), whole = !!pl && pl.x >= -0.01 && pl.y >= -0.01 && pl.x + pl.w <= w + 0.01 && pl.y + pl.h <= FH + 0.01;
      let ok2 = !!pl;
      if (wide) { const lb = m.litBox, s2 = Math.min((w - 16) / (lb.x1 - lb.x0), (hh - 16) / (lb.y1 - lb.y0));
        ok2 = ok2 && Math.abs(pl.scale - s2) < 1e-9 && Math.abs(pl.x + (lb.x0 + lb.x1) / 2 * s2 - w / 2) < 0.01 && Math.abs(pl.y + (lb.y0 + lb.y1) / 2 * s2 - (hit.top + hh / 2)) < 0.01 && J(pl.clip) === J({ x: 0, y: hit.top, w, h: hh }) && pl.feather === 8; }
      else { const ay = pl ? pl.y + m.anchor.y * pl.scale : NaN, rtop = Math.min(...R.map((c) => c.cy - c.h / 2)), rbot = Math.max(...R.map((c) => c.cy + c.h / 2));
        ok2 = ok2 && whole && !pl.clip && ay >= rtop - 0.01 && ay <= rbot + 0.01 && pl.scale <= Math.min(w / m.cellSize.w, FH / m.cellSize.h) + 1e-9; }
      op.push({ id, vp: v.vw + 'x' + v.vh, seat, wide, pl: pl && [Math.round(pl.x), Math.round(pl.y), Math.round(pl.w), Math.round(pl.h)], ok: ok2 }); }
    const d8 = (id) => (op.find((x) => x.id === id && x.vp === '1280x800' && x.seat === 0) || {}).pl;
    ok('K5 · THE STANDING PLACEMENT RULE: on the ' + op.filter((x) => x.wide && x.id === 'nagastra' && x.seat === 0).length + ' wide screens each plays WHOLE inside the half it strikes — the OPPOSITE half, following the seat — its lit box fitted to the half with an 8 px margin, centred across it, clipped to the half and feathered there (1280x800: Nagastra ' + J(d8('nagastra')) + ', Tamasa ' + J(d8('tamasa')) + '); on the ' + op.filter((x) => !x.wide && x.id === 'nagastra' && x.seat === 0).length + ' phones the "fit" placement, the strike point on the opponent\'s card row, the whole picture inside the board',
       op.length === 64 && op.every((x) => x.ok), J(op.filter((x) => !x.ok).slice(0, 4)));
    // K6 · the held board: both held plays — the tokens and the turn indicator change on the clip's beat frame (test_roundend E2 and E9 prove it in play)
    ok('K6 · THE HELD BOARD (unchanged): Nagastra and Tamasa remain held plays — the Venom tokens change on f032 and the turn indicator on f031, the frame that draws the beat (test_roundend E2 and E9 prove it in play)',
       /const HELD_PLAYS=\{[^}]*'Nagastra':1[^}]*'Tamasa':1/.test(HTML) && /const HELD_SILENT=\{[^}]*'Tamasa':1/.test(HTML));
  }

  // K7 · ruling 4: the caster of a Mantra in the Rishi Mandala (it returns to the HAND) — the classic Gayatri, Rama Naam and Pavamana plates and the clip all read playSeatOf
  {
    const fnSrc = (n) => { const i = HTML.indexOf('function ' + n + '('); let d = 0; for (let k = HTML.indexOf('{', i); k < HTML.length; k++) { if (HTML[k] === '{') d++; else if (HTML[k] === '}') { d--; if (d === 0) return HTML.slice(i, k + 1); } } return ''; };
    const box = { G: { players: [{ units: [], heroes: [], discard: [], hand: [], artifact: null }, { units: [], heroes: [], discard: [], hand: [{ uid: 77 }], artifact: null }] }, actionActorSeat: null, ME: 0 };
    vm.createContext(box); vm.runInContext('var actionActorSeat = null, ME = 0;\n' + fnSrc('playSeatOf') + '\n' + fnSrc('ownerPiOfUid') + '\n;this.r = [playSeatOf(77), ownerPiOfUid(77), (actionActorSeat = 1, playSeatOf(999))];', box);
    const lines = { gayatri: /c\.id==='gayatri'\)\{ const cst=playSeatOf\(ev\.sourceUid\)/.test(HTML), ramanaam: /const cst=playSeatOf\(ev\.sourceUid\), mh=document\.querySelector\(halfSel\(cst\)\);[^\n]*\n      const buffed=/.test(HTML),
      pavamana: /c\.id==='pavamana'\)\{ const cst=playSeatOf\(ev\.sourceUid\)/.test(HTML), clip: /: playSeatOf\(ev\.sourceUid\);/.test(HTML) };
    ok('K7 · RULING 4 — THE CASTER IN THE RISHI MANDALA: a Mantra cast there returns to its caster\'s HAND, where the old lookup (ownerPiOfUid) does not look and answers seat 0 (' + box.r[1] + ' for a seat-1 Mantra in hand); playSeatOf finds the hand (' + box.r[0] + ') and, for a uid no zone holds, takes the action\'s own actor (' + box.r[2] + '). Gayatri\'s and Rama Naam\'s classic plates (and Rama Naam\'s +2 floaters, which read the same caster), Pavamana\'s, and the clip\'s caster all use it: ' + J(lines),
       box.r[0] === 1 && box.r[1] === 0 && box.r[2] === 1 && Object.values(lines).every(Boolean), J({ r: box.r, lines }));
  }

  // ═══ S · SANJIVANI CORRUPTION — ONE CLIP PER SEAT (WAVE1-CLIPS-1 batch 3, owner rulings 21 Dec 2026) ═══
  console.log('\n── S · Sanjivani Corruption: one clip per seat, both upright, the theft crossing the board (WAVE1-CLIPS-1 batch 3) ──');
  {
    const rt = REG.routes.sanjivani || {}, ro = rt.opp || {};
    const SB = { sanjivani: { n: 97, imp: 52, cell: '289×163', hi: '433×244', src: '5bc148e2', tail: 6, fin: 0, veilOut: null, edge: 'y1' },
                 sanjivani_opp: { n: 121, imp: 65, cell: '253×142', hi: '377×212', src: '8adb25c9', tail: 0, fin: 4, veilOut: [72, 108], edge: 'y0' } };
    const SP = { sanjivani: loadSpec(rt.spec), sanjivani_opp: loadSpec(ro.spec) }, SH = { sanjivani: loadSpec(rt.hi), sanjivani_opp: loadSpec(ro.hi) };
    // S1 · the packs: the owner's two clips, whole, lifted, the ruled repairs and beats, the theft placement fields, under E1
    const one = (id, m, hi) => { const b = SB[id], dec = m.atlasSize.w * m.atlasSize.h * 4, k = m.contract || {}, a = m.audit || {}, t = m.theft || {};
      return { id: id + (hi ? '_hi' : ''), cell: m.cellSize.w + '×' + m.cellSize.h, mb: +(dec / 1048576).toFixed(2), cells: m.cells.length, beat: m.cells[m.impact] && m.cells[m.impact].src,
        ok: EC.validate(m).ok && dec <= (hi ? EC.E1.hiCapBytes : EC.E1.capBytes) && (hi ? m.rung === 'hi' : m.rung === undefined) && m.cellSize.w + '×' + m.cellSize.h === (hi ? b.hi : b.cell) &&
            m.source.indexOf(b.src) >= 0 && m.cells.length === b.n && m.cells.every((c, i) => c.src === i) && m.cells[m.impact].src === b.imp && m.lift === 0.6 &&
            k.trigger === 'passive' && k.abilityName === 'Sanjivani Corruption' && k.anchor === 'theft' && k.veil === 0.45 && k.castHitStopMs === 0 && Math.abs(k.castHoldMs - b.imp * 1000 / 24) < 0.01 &&
            J(k.veilOut || null) === J(b.veilOut) && (a.fadeIn || []).length === b.fin && (a.fadeTail || []).length === b.tail && (!b.tail || a.fadeTail[b.tail - 1][1] === 0) &&
            !!(t.aim && t.vortexBox) && t.midRow > 0 && Math.abs(t.midRow - t.vortexBox[b.edge]) < 0.01 && a.box && a.box[0] === 0 && a.box[1] === 0 && a.box[3] === 1080 };
    };
    const s1 = Object.keys(SB).map((id) => one(id, SP[id], false)).concat(Object.keys(SB).map((id) => one(id, SH[id], true)));
    const r1 = rt.moment === 'passive' && rt.replaces === 'sprSanjivani' && rt.spec === 'effects/sanjivani/manifest.json' && rt.hi === 'effects/sanjivani_hi/manifest.json' && rt.hiAbovePx === 500 &&
               ro.moment === 'passive' && ro.replaces === 'sprSanjivani' && ro.spec === 'effects/sanjivani_opp/manifest.json' && ro.hi === 'effects/sanjivani_opp_hi/manifest.json' && ro.hiAbovePx === 500;
    ok('S1 · TWO SOURCES, ONE PER SEAT, BOTH UPRIGHT (batch 3 rulings): the route\'s own spec when the bottom seat casts (the owner\'s sanjivani_corruption.mp4, sha256 5bc148e2…, 97 frames, beat f052), its "opp" spec when the top seat casts (sanjivani_corruption_ai.mp4, 8adb25c9…, 121 frames, beat f065); each pack is the WHOLE clip, the whole frame (nothing cropped, nothing flipped or rotated), lifted (gamma 0.6), with its ruled input repairs (the bottom seat: the left-edge fade and the last 6 frames to black; the top seat: the two cut-line fades and a 4-frame fade-in), the beat on the stolen Unit\'s arrival (the passive "stolen" event, the play beat holding for the lead), a whole-board 45% veil (the top seat\'s out over f072–f108), the theft fields (the aim point, the vortex box, the middle row on its edge), each under its E1 cap (' + s1.map((x) => x.id + ' ' + x.cell + ' ' + x.mb + ' MB').join(', ') + ')',
       r1 && s1.length === 4 && s1.every((x) => x.ok), J({ r1, bad: s1.filter((x) => !x.ok) }));
    // S2 · on the shipped glue: the seat's own pack — picked by the hand that holds the card, played by the caster's seat, never the other seat's
    const S0 = sandbox(); await S0.fx.fxBoot();
    const ks = [S0.ctx.fxSeatKey('sanjivani', 0), S0.ctx.fxSeatKey('sanjivani', 1), S0.ctx.fxSeatKey('nagastra', 1), S0.ctx.fxSeatKey('pavamana', 0), S0.ctx.fxSeatKey('vajra', 1)];
    const hp = async (seats) => { const S = sandbox(); await S.fx.fxBoot(); seats.forEach((st) => S.ctx.G.players[st].hand.push({ id: 'sanjivani', n: 'Sanjivani Corruption' })); S.fx.fxPrefetchHands(); await flush(); await flush();
      return S.fetched.map((f) => f[0]).filter((f) => /\/sanjivani/.test(f)).sort(); };
    const h0 = await hp([0]), h1 = await hp([1]), h01 = await hp([0, 1]);
    const evS = [{ type: 'play', sourceUid: 1, abilityName: 'Sanjivani Corruption' }, { type: 'passive', abilityName: 'Sanjivani Corruption', targetUids: [9] }];
    const halves = { '.half.opp': { left: 0, top: 0, width: 355, height: 209, right: 355, bottom: 209 }, '.half.me': { left: 0, top: 211, width: 355, height: 209, right: 355, bottom: 420 } };
    const castAs = async (seat, prefetchKey) => { const S = sandbox({ ownerPi: () => seat, halves }); await S.fx.fxBoot(); await S.fx.fxPrefetch(prefetchKey); await flush();
      const r = S.fx.fxCast({ id: 'sanjivani', n: 'Sanjivani Corruption', t: 'mantra' }, evS[0], evS, {}); await flush(); S.tick(16);
      const want = seat ? 'sanjivani:opp' : 'sanjivani';
      return { seat, prefetched: prefetchKey, owner: S.fx.FX.owner, cells: r ? r.clips[0].cells.length : null, owns: r ? S.fx.fxOwnsMoment(want, () => {}) : false, otherOwns: S.fx.fxOwnsMoment(seat ? 'sanjivani' : 'sanjivani:opp', () => {}), started: !!(r && r.plan.clip) }; };
    const c0 = await castAs(0, 'sanjivani'), c1 = await castAs(1, 'sanjivani:opp'), cx = await castAs(1, 'sanjivani');   // the top seat casting with only the bottom seat's pack in hand: not ready, the classic
    const s2 = J(ks) === J(['sanjivani', 'sanjivani:opp', 'nagastra', 'pavamana', 'vajra']) &&
               J(h0) === J(['assets/manifest/effects/sanjivani/atlas.webp', 'assets/manifest/effects/sanjivani/manifest.json']) &&
               J(h1) === J(['assets/manifest/effects/sanjivani_opp/atlas.webp', 'assets/manifest/effects/sanjivani_opp/manifest.json']) && h01.length === 4 &&
               c0.started && c0.owner === 'sanjivani' && c0.cells === 97 && c0.owns === true && c0.otherOwns === false &&
               c1.started && c1.owner === 'sanjivani:opp' && c1.cells === 121 && c1.owns === true && c1.otherOwns === false && !cx.started && cx.owner === null && cx.owns === false;
    ok('S2 · THE RIGHT PACK PER SEAT, ON THE SHIPPED GLUE: the seat key is the card\'s own id for the bottom seat and its "opp" key for the top seat (every other route: its id, whatever the seat — ' + J(ks) + '); the card in the bottom seat\'s hand fetches only the bottom seat\'s pack, in the top seat\'s hand only the top seat\'s, in both hands both (' + h0.length + '/' + h1.length + '/' + h01.length + ' fetches); the caster\'s seat picks the clip at the cast (the bottom seat: ' + c0.cells + ' cells, the top seat: ' + c1.cells + '), it owns its own key\'s moment and never the other\'s, and a top-seat cast with only the bottom seat\'s pack in hand is not ready: no clip, the classic',
       s2, J({ ks, h0, h1, h01, c0, c1, cx }));
    // S3 · the wire (the staked road: the opponent's hand hidden behind the view) — the opponent's faction pool at match start fetches the TOP seat's clip, for an Asura opponent only
    // the page's own seats are let ME = 0, OPP = 1; the sandbox carries ME only, so OPP is given here
    const wire = async (fac) => { const S = sandbox(); S.ctx.DECKS = E.DECKS; S.ctx.OPP = 1; await S.fx.fxBoot(); const okp = S.ctx.prefetchFactionPool(fac); for (let i = 0; i < 6; i++) await flush();
      return { fac, okp, got: S.fetched.map((f) => f[0]).filter((f) => /\/sanjivani/.test(f)).sort(), notes: (S.ctx.BLog.fx || []).map((d) => d.kind + ':' + (d.error || '')), all: S.fetched.length }; };
    const wa = await wire('asuras'), wd = await wire('devas');
    const callLine = /try\{ prefetchFactionPool\(G\.players\[OPP\]\.faction\); \}catch\(e\)\{\}/.test(HTML), poolLine = /const sk=FX\.routes\[id\]\.opp \? id\+':opp' : id; if\(!fxReady\(sk\)\) fxPrefetch\(sk\);/.test(HTML);
    ok('S3 · THE WIRE (the opponent\'s hand hidden): at match start the opponent\'s faction pool (prefetchFactionPool, called with the opponent\'s faction the moment the view arrives) fetches the TOP seat\'s Sanjivani clip — manifest and atlas — for an Asura opponent (' + wa.got.length + ' fetches) and nothing of it for any other faction (devas: ' + wd.got.length + '); never the bottom seat\'s pack from the opponent\'s pool',
       callLine && poolLine && wa.okp === true && J(wa.got) === J(['assets/manifest/effects/sanjivani_opp/atlas.webp', 'assets/manifest/effects/sanjivani_opp/manifest.json']) && wd.got.length === 0, J({ callLine, poolLine, wa, wd }));
    // S4 · placement (the page's own player) on every measured screen, both seats: the whole picture inside the board, the vortex wholly in the losing half;
    // a phone: the vortex's edge on the losing half's edge (the midline anchor); a wide board: fit, the aim point toward the landing slot
    const DMV = JSON.parse(fs.readFileSync(path.join(GAME, 'src', 'device_matrix.json'), 'utf8')).viewports, pl4 = [];
    for (const v of DMV) for (const seat of [0, 1]) {
      const w = v.half.w, hh = v.half.h, FH = 2 * hh + 2, hv = { 1: { cx: w / 2, cy: hh / 2, top: 0, w, h: hh }, 0: { cx: w / 2, cy: hh + 2 + hh / 2, top: hh + 2, w, h: hh } };
      const wide = Math.min(w, FH * rt.aspect) > 500, r0 = seat === 0 ? rt : ro, m = loadSpec(wide ? r0.hi : r0.spec);   // the page's two tests: the wide board picks the large-screen set
      const cw = v.card.w, ch = v.card.h, x0 = Math.min(0.06 * w, 40), cast = hv[seat], lose = hv[1 - seat];
      const units = Array.from({ length: 3 }, (_, k) => ({ cx: x0 + cw / 2 + k * (cw + 6), cy: cast.top + hh * 0.55, w: cw, h: ch }));
      const env = { now: () => 0, dpr: 1, cardOf: () => null, halfOf: (st) => hv[st], fieldOf: () => ({ w, h: FH }), unitsOf: (st) => (st === seat ? units : []), wideBoard: () => wide, fieldCentreX: () => w / 2,
                    loadAtlas: () => new Promise(() => {}), render() {}, sound() {}, crack() {}, removal() {}, callout() {}, onDone() {}, onError() {}, diag() {} };
      const P = EC.createPlayer(env), run = P.play({ events: evS }, m, { before: null, after: null }, { mode: 'full', choreoSpeed: 1.3, casterSeat: seat, beatGate: true }), q = run.places[run.places.length - 1];
      const vb = m.theft.vortexBox, vy0 = q ? q.y + vb.y0 * q.scale : NaN, vy1 = q ? q.y + vb.y1 * q.scale : NaN, fit = Math.min(w / m.cellSize.w, FH / m.cellSize.h);
      const slot = { x: units[2].cx + (cw + 6), y: units[2].cy }, ax = q ? q.x + m.theft.aim.x * q.scale : NaN, ay = q ? q.y + m.theft.aim.y * q.scale : NaN;
      const edge = seat === 0 ? lose.top + lose.h : lose.top, onEdge = Math.abs((seat === 0 ? vy1 : vy0) - edge) < 0.01;
      pl4.push({ screen: v.vw + '×' + v.vh, seat, wide, pack: m.cellSize.w, inside: !!q && q.x >= -0.01 && q.y >= -0.01 && q.x + q.w <= w + 0.01 && q.y + q.h <= FH + 0.01,
                 vortexIn: vy0 >= lose.top - 0.01 && vy1 <= lose.top + lose.h + 0.01, onEdge, shrink: q ? +(100 * (1 - q.scale / fit)).toFixed(2) : null, toSlot: Math.round(Math.hypot(ax - slot.x, ay - slot.y)) });
      if (P.skip) P.skip();
    }
    const named = ['360×800', '390×844', '430×932', '1280×800', '1920×1080'], nm = pl4.filter((x) => named.indexOf(x.screen) >= 0);
    ok('S4 · THE PLACEMENT (batch 3 rulings), ON THE PAGE\'S OWN PLAYER, on all ' + DMV.length + ' measured screens × both seats (the five named: ' + named.join(', ') + ' — ' + nm.length + ' cases): the WHOLE picture inside the board (nothing cut) and the vortex wholly inside the LOSING half (' + pl4.filter((x) => x.vortexIn).length + '/' + pl4.length + '); on a phone the vortex\'s edge sits on the losing half\'s edge at the middle line (the midline anchor, ' + pl4.filter((x) => !x.wide && x.onEdge).length + '/' + pl4.filter((x) => !x.wide).length + '); on a wide board the plate is at fit — shrunk only where the vortex could not otherwise stay in its half (largest shrink ' + Math.max(...pl4.map((x) => x.shrink)) + '%) — with the aim point toward the landing slot (the remaining distance accepted, ruling 5: ' + Math.min(...pl4.map((x) => x.toSlot)) + '–' + Math.max(...pl4.map((x) => x.toSlot)) + ' px)',
       pl4.length === 2 * DMV.length && nm.length === 10 && pl4.every((x) => x.inside && x.vortexIn) && pl4.filter((x) => !x.wide).every((x) => x.onEdge && x.shrink === 0) && pl4.filter((x) => x.wide).every((x) => x.shrink < 1.5), J(pl4.filter((x) => !(x.inside && x.vortexIn) || (!x.wide && !x.onEdge))));
    // S5 · the classic emergence is the fail-open fallback: one gated call site, ownership by the caster's seat key; not ready / failing → the classic, once
    const n5 = (HTML.match(/VFX\.sprSanjivani\(/g) || []).length;
    const g5 = /const sjk=\(FX\.owner==='sanjivani:opp'\) \? FX\.owner : 'sanjivani';/.test(HTML) && /if\(fxOwnsMoment\(sjk\)\)\{ FX\.pendingFire=\(\)=>\{ const q=posOf\(u, snap\); if\(q\) VFX\.sprSanjivani\(q\.cx, q\.rect\.top\+q\.rect\.height\/2, q\.rect\.width\); \}; await cDelay\(1750\); return; \}/.test(HTML) &&
               /    if\(dp\)\{ VFX\.sprSanjivani\(dp\.cx, dp\.rect\.top\+dp\.rect\.height\/2, dp\.rect\.width\); await cDelay\(1750\); \}/.test(HTML);
    const fb = {}; for (const seat of [0, 1]) { const key = seat ? 'sanjivani:opp' : 'sanjivani';
      const Sn = sandbox({ ownerPi: () => seat, halves }); await Sn.fx.fxBoot(); const nr = Sn.fx.fxCast({ id: 'sanjivani', n: 'Sanjivani Corruption', t: 'mantra' }, evS[0], evS, {}); let fn = 0; if (!Sn.fx.fxOwnsMoment(key, () => fn++)) fn++;
      const Sf = sandbox({ ownerPi: () => seat, halves, decodeFails: true }); await Sf.fx.fxBoot(); await Sf.fx.fxPrefetch(key); await flush(); const rf = Sf.fx.fxCast({ id: 'sanjivani', n: 'Sanjivani Corruption', t: 'mantra' }, evS[0], evS, {}); await flush(); await flush(); Sf.tick(16); let ff = 0; if (!Sf.fx.fxOwnsMoment(key, () => ff++)) ff++;
      fb[seat] = { notReady: nr === null && fn === 1, failed: !!rf && ff === 1 }; }
    ok('S5 · THE CLASSIC EMERGENCE (sprSanjivani) IS THE FAIL-OPEN FALLBACK: its one beat (the passive "stolen" event) asks the caster\'s seat key whether the clip owns it — owned: the classic waits as the clip\'s pending fire (late, once, only if the clip fails after the beat); not owned: the classic line, unchanged (' + n5 + ' call sites: the fallback and the classic); a clip not ready at the cast, or one whose atlas will not decode, leaves the classic to play, once, in both seats',
       g5 && n5 === 2 && fb[0].notReady && fb[0].failed && fb[1].notReady && fb[1].failed, J({ g5, n5, fb }));
    // S6 · the veil: the WHOLE board (the clip crosses both halves), in over the first four cells, out with the bottom seat's fade tail / the top seat's own dimming (f072–f108)
    const v6 = {}; for (const seat of [0, 1]) { const key = seat ? 'sanjivani:opp' : 'sanjivani', S = sandbox({ ownerPi: () => seat, halves }); await S.fx.fxBoot(); await S.fx.fxPrefetch(key); await flush();
      const r = S.fx.fxCast({ id: 'sanjivani', n: 'Sanjivani Corruption', t: 'mantra' }, evS[0], evS, {}); const st = S.veil.style, n = r ? r.clips[0].cells.length : 0, at = {};
      for (const ix of [0, 1, 2, 3, 50, 71, 72, 90, 91, 94, 96, 107, 108, 120]) { if (ix >= n) continue; r.log.drawn = [ix]; r.current = 0; S.fx.fxVeil(); at[ix] = +st.opacity; }
      v6[seat] = { top: st.top, height: st.height, mask: st.maskImage || '', at }; S.fx.fxSkip(); v6[seat].off = st.opacity; }
    const want6 = (seat, ix) => { const n = seat ? 121 : 97, inA = (ix + 1) / 4, out = seat ? (108 - ix) / 36 : (n - 1 - ix) / 5; return +(0.45 * Math.max(0, Math.min(1, inA, out))).toFixed(3); };
    const ok6 = [0, 1].every((seat) => v6[seat].top === '0' && v6[seat].height === '100%' && v6[seat].mask === '' && v6[seat].off === '0' && Object.keys(v6[seat].at).every((ix) => Math.abs(v6[seat].at[ix] - want6(seat, +ix)) < 0.0015));
    ok('S6 · THE VEIL, WHOLE BOARD (batch 3 ruling): the theft crosses both halves, so the veil lies over the whole board (no half, no mask) at 45%, in over cells 0–3, out with the bottom seat\'s fade tail (f091–f096) and the top seat\'s own dimming (f072–f108, 0 from f108); off at once when the clip is skipped — ' + J({ bottom: v6[0].at, top: v6[1].at }),
       ok6, J(v6));
  }

  // ═══ W · THE WIRE ═══
  console.log('\n── W · the wire ──');
  const types = [...new Set([...HTML.matchAll(/wireSend\(\{\s*type:\s*'([a-z_]+)'/g)].map((m) => m[1]))].sort();
  ok('W1 · NO NEW WIRE MESSAGE: the page still sends exactly ' + J(types) + ' — an effect is local presentation on both frames, the server never learns of it', J(types) === J(PIN.wireTypes));
  ok('W2 · the glue sends nothing and reads no seat but the cast\'s own (no wireSend, no Wire state in the effect code)', !/wireSend|Wire\./.test(GLUE));

  // ═══ P · PINS ═══
  console.log('\n── P · the pins ──');
  const engInline = between('<!-- ENGINE:START', '<!-- ENGINE:END');
  ok('P1 · src/engine.js is byte-identical to the pre-export game (sha256 ' + PIN.engineJs.slice(0, 12) + '…), and so is the engine inlined in index.html',
     sha(fs.readFileSync(path.join(GAME, 'src', 'engine.js'))) === PIN.engineJs && engInline && sha(engInline) === PIN.inlinedEngine);
  ok('P2 · BRAHMASTRA\'S CLASSIC SPRITE IS ITS FALLBACK (EXPORT-3 reverses the pin): sprBrahmastra itself is byte-identical to the pre-export game, and its one call site is the gated line R5 checks', sha(fnBody('sprBrahmastra')) === PIN.sprBrahmastra && (HTML.match(/VFX\.sprBrahmastra\(/g) || []).length === 1);
  ok('P3 · MEGHNAD PINNED: his presentation is the Unit landing path, byte-identical to the pre-export game, and nothing in the export names him', sha(lineOf('} else VFX.sprLanding(fac,')) === PIN.unitLanding && !/meghnad/i.test(GLUE));
  ok('P4 · the inlined effect player is the exported module, verbatim (sha256 ' + PIN.effectPlayer.slice(0, 12) + '…)', PLAYER_SRC && sha(PLAYER_SRC) === PIN.effectPlayer);
  { // V9 · WAVE1-CLIPS-1 (owner rulings 2026-11-25: batch 1 ruling 2, batch 2, the REBUILD and its FINAL rulings 2 and 5): the page's player differs from the certified LAB-25 player by exactly the ruled lines
    const P = PLAYER_SRC || '', R = [];
    const swap = (nw, old) => R.push([nw, old]);
    swap("  var E1 = { capClass: 'the effect layer hi rung (the game sheet vfx_vajra hi: 3072x1536 RGBA)', capBytes: 3072 * 1536 * 4, oneAtATime: true,\n             hiCapBytes: 3072 * 1536 * 4 * 9 / 4, hiClass: 'WAVE1-CLIPS-1 FINAL ruling 5 (owner, 2026-11-25 23:29): the large-screen set (x1.5 each way) — a ruled exception for large screens only, never a phone' };",
         "  var E1 = { capClass: 'the effect layer hi rung (the game sheet vfx_vajra hi: 3072x1536 RGBA)', capBytes: 3072 * 1536 * 4, oneAtATime: true };");
    swap("    if (m.atlasSize && m.atlasSize.w * m.atlasSize.h * 4 > (m.rung === 'hi' ? E1.hiCapBytes : E1.capBytes)) e.push('the atlas decodes past the E1 cap');   // FINAL ruling 5: a large-screen pack (rung hi) has its own ruled cap",
         "    if (m.atlasSize && m.atlasSize.w * m.atlasSize.h * 4 > E1.capBytes) e.push('the atlas decodes past the E1 cap');");
    swap("    var HALF_PLACES = { 'enemy-half-centre': 'enemy-half', 'enemy-half-top': 'enemy-half-top', 'enemy-half-bottom': 'enemy-half-bottom', 'caster-half-bottom': 'caster-half-bottom', 'caster-half-centre': 'caster-half', 'enemy-board-row': 'enemy-board', 'caster-board-row': 'caster-board' };   // WAVE1-CLIPS-1 batch 2: + the caster's own half, centred; REBUILD: + the board-sized plates",
         "    var HALF_PLACES = { 'enemy-half-centre': 'enemy-half', 'enemy-half-top': 'enemy-half-top', 'enemy-half-bottom': 'enemy-half-bottom', 'caster-half-bottom': 'caster-half-bottom' };");
    swap("targetUid: b.targetUid, struckUids: (b.strike && b.strike.targetUids) ? b.strike.targetUids.slice() : [], casterSeat:", "targetUid: b.targetUid, casterSeat:");
    swap("        if (sg.place === 'target' && !(m.scaleRule && m.scaleRule.boardFit)) return target ? place(m, withHalf(target, hE)) : null;   // REBUILD: a board-fit strike is placed below",
         "        if (sg.place === 'target') return target ? place(m, withHalf(target, hE)) : null;");
    const a0 = P.indexOf('        // WAVE1-CLIPS-1 REBUILD (owner rulings 2026-11-25 20:49)'), a1 = P.indexOf('        return pc;\n', a0);
    const hunk = a0 >= 0 && a1 > a0 ? P.slice(a0, a1 + '        return pc;\n'.length) : '';
    swap(hunk, "        return hh && target ? place(m, { cx: hh.cx, cy: hh.cy, w: target.w, halfW: hh.w, halfH: hh.h }) : null;   // the card width still sets the scale (cardWidths), the half sets the centre\n");
    // the NO-CUT ruling (owner, 2026-11-26 18:04): the whole-in-half margin/feather constant and the clipped, feathered draw of a whole-in-half plate (its placement sits in the hunk above)
    { const w0 = P.indexOf('  var WHOLE_HALF = {'), w1 = P.indexOf('\n', w0) + 1; swap(w0 >= 0 ? P.slice(w0, w1) : '', ''); }
    { const d0 = P.indexOf('        else if (r.clip) {'), d1 = P.indexOf('        else g.drawImage(st.loaded.source, cell.x, cell.y, cell.w, cell.h, r.x * d, r.y * d, r.w * d, r.h * d);', d0); swap(d0 >= 0 && d1 > d0 ? P.slice(d0, d1) : '', ''); }
    // WAVE1-CLIPS-1 batch 3 (owner rulings, 21 Dec 2026): the theft plate (Sanjivani Corruption crosses both halves) — its HALF_PLACES line and its place block
    { const t0 = P.indexOf("    HALF_PLACES.theft = 'theft';"), t1 = P.indexOf('\n', t0) + 1; swap(t0 >= 0 ? P.slice(t0, t1) : '', ''); }
    { const t0 = P.indexOf('        // WAVE1-CLIPS-1 batch 3 (owner rulings, 21 Dec 2026) — THE THEFT'), t1 = P.indexOf('        // WAVE1-CLIPS-1 REBUILD (owner rulings 2026-11-25 20:49)', t0); swap(t0 >= 0 && t1 > t0 ? P.slice(t0, t1) : '', ''); }
    const once = R.every(([nw]) => nw && P.split(nw).length === 2);
    const back = R.reduce((t, [nw, old]) => t.split(nw).join(old), P);
    ok('V9 · THE PLAYER CHANGE IS EXACTLY THE RULED ONE (WAVE1-CLIPS-1): the page\'s player with its ruled lines taken out — batch 3\'s theft plate (its HALF_PLACES line and its place block), the large-screen cap (E1.hiCapBytes and the validate line, FINAL ruling 5), the board-sized anchors in HALF_PLACES, the plan\'s struckUids, the board-fit strike\'s target line, the NO-CUT ruling\'s whole-in-half constant (WHOLE_HALF) and its clipped, feathered draw, and the place hunk (' + hunk.split('\n').length + ' lines: the board-sized plates of the rebuild — the main action on its own row, FINAL ruling 2, or, where the whole picture cannot fit so, shrunk just enough, KAVACHA-ANCHOR — the whole-in-half plate of the NO-CUT ruling on a wide board — and the half-plate span centring of batches 1 and 2) — is the certified LAB-25 player again (sha256 ' + PIN.effectPlayer25.slice(0, 12) + '…): nothing else in the player moved; the lab\'s copy carries the same lines',
       !!hunk && once && sha(back) === PIN.effectPlayer25, sha(back));
  }
  ok('P5 · the page carries no console.log', !/console\.log\(/.test(HTML));

  console.log('\n' + (fail === 0 ? '✓ ALL ' + pass + ' EFFECT-EXPORT CHECKS PASS' : '✖ ' + fail + ' FAILURES / ' + pass + ' passed'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('✖ THE SUITE THREW: ' + (e && e.stack || e)); process.exit(1); });
