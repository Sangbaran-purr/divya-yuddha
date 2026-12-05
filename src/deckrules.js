/* deckrules.js — HALL-CARDS-1 stage 0: THE SHARED DECK RULES (one pure function).
   The Deck Forge (index.html validateDeck, inlined between the DECKRULES markers by `node src/build.js`) and the
   match server (a byte-copy, sha256-pinned like engine.js) judge a deck with THIS code, so the two can never drift.
   validate(DECKS, faction, ids, ownedSet) — DECKS is the engine's DECKS map; ids are 22 engine card ids; ownedSet is a
   Set of the wave card ids the player may use (launch cards are always allowed). The checks run IN ORDER and the
   reason strings are the Forge's own (unchanged from S-DECK-1); `code` is the same answer for a machine.
   No storage, no globals, no rng: the caller decides what "owned" means (the Forge: the site-handed holdings; the
   server: held + bought + not in another match). */
(function(root){

const NEED   = { hero:3, unit:12, astra:3, mantra:2, artifact:2 };
const ORDER  = ['hero','unit','astra','mantra','artifact'];
const PLURAL = { hero:'heroes', unit:'units', astra:'astras', mantra:'mantras', artifact:'artifacts' };

function validate(DECKS, faction, ids, ownedSet){
  if(!Array.isArray(ids) || ids.length!==22) return { valid:false, reason:'a deck needs exactly 22 cards', code:'size' };          // (a)
  if(new Set(ids).size!==ids.length)          return { valid:false, reason:'a card is listed twice', code:'duplicate' };              // (b)
  const src = DECKS && DECKS[faction];
  if(!src) return { valid:false, reason:'unknown faction', code:'faction' };
  const byId = {}; for(const c of src) byId[c.id]=c;
  for(const id of ids){ if(!byId[id]) return { valid:false, reason:'a card does not belong to this faction', code:'not-in-faction' }; }   // (c) faction-pure + real
  const got = { hero:0, unit:0, astra:0, mantra:0, artifact:0 };                                                                    // (d) composition EXACT vs c.t
  for(const id of ids){ got[byId[id].t]++; }
  for(const t of ORDER){
    if(got[t]!==NEED[t]) return { valid:false, reason:`a deck needs exactly ${NEED[t]} ${PLURAL[t]}`, code:'composition-'+t };
  }
  const owned = ownedSet instanceof Set ? ownedSet : new Set();                                                                     // (e) wave ids must be owned; launch exempt
  for(const id of ids){ if(byId[id].wave && !owned.has(id)) return { valid:false, reason:'a card in this deck was sold', code:'not-owned', card:id }; }
  return { valid:true };
}

const OUT = { validate, NEED, ORDER };
if (typeof module!=='undefined' && module.exports) module.exports = OUT;
else root.DeckRules = OUT;

})(typeof window!=='undefined'?window:this);
