// STANDIN-1 (owner ruling, 25 Dec 2026) — THE LIGHT STAND-IN: a ring or an oval drawn by code when an effect's picture has not arrived.
// The shipped page, booted in jsdom, playing real cards through runAction; no sheet and no pack arrives unless the test lands it.
//   1 the map · 2 every card from both seats · 3 only on a miss, never with a clip, a figure or a painted effect · 4 the beat · 5 late arrival
//   6 reduced motion, skip, new match · 7 fail-open · 8 the roads
// Nothing here reaches a network. jsdom comes from the site checkout (DY_WEB).
//   node src/test_standin.js            node src/test_standin.js --mutants   (each breakage must turn its own named check red)
const fs = require('fs'), path = require('path');
const GAME = path.resolve(__dirname, '..'), WEB = process.env.DY_WEB || path.resolve(GAME, '..', 'divya-yuddha-web');
let HTML = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const MUT = {   // name: [the check that must catch it, from, to]
  unmapped:  ['S1', "sprMohini:[1,'mohini'], ", ""],
  wrongid:   ['S1', "sprSudarshana:[-1,'sudarshana',380]", "sprSudarshana:[-1,'Sudarshana',380]"],
  faction:   ['S2', "sprGandiva:[-1,'gandiva']", "sprGandiva:[-1,'vajra']"],
  half:      ['S2', "y>=h.top && y<=h.bottom);\n  const spot", "y<h.top || y>h.bottom);\n  const spot"],
  offcard:   ['S2', "r={ left:x-w/2, top:y-w/2,", "r={ left:x, top:y-w/2,"],
  twice:     ['S2', "e._spot===spot && now-e._at<50", "false"],
  markred:   ['S3', "sprDamage:[-1,'#ff3131']", "sprDamage:[-1,'devas']"],
  markgreen: ['S3', "sprVenomTick:[-1,'#a8f01f']", "sprVenomTick:[1,'#ff3131']"],
  always:    ['S4', "if(r===false){ try{ siDraw", "if(true){ try{ siDraw"],
  clip:      ['S5', "fire=()=>VFX.sprKavacha(r.left+r.width/2, r.top+r.height*0.5, r.width*1.04); if(!fxOwnsMoment('kavacha', fire)) fire();", "fire=()=>VFX.sprKavacha(r.left+r.width/2, r.top+r.height*0.5, r.width*1.04); fxOwnsMoment('kavacha', fire); fire();"],
  clipown:   ['S13', "if(fxOwnsMoment('nagastra')) FX.pendingFire=fire; else fire();", "if(fxOwnsMoment('nagastra')) FX.pendingFire=fire; fire();"],
  noclipmark: ['S13', "if(reducedMotion() || choreoSkip ||", "if(clPlaying() || reducedMotion() || choreoSkip ||"],
  lead:      ['S6', "sprKavacha:['half','kavacha',700]", "sprKavacha:['half','kavacha']"],
  lateclock: ['S7', "SI.at+beat*vfxT()-now", "beat*vfxT()"],
  reduced:   ['S9', "if(reducedMotion() || choreoSkip ||", "if(choreoSkip ||"],
  skip:      ['S10', "choreoSkip=true; siClear();", "choreoSkip=true;"],
  afterskip: ['S10', "if(reducedMotion() || choreoSkip ||", "if(reducedMotion() ||"],
  newmatch:  ['S10', "try{ VS.cast=null; }catch(e){} siClear();", "try{ VS.cast=null; }catch(e){}"],
  latestart: ['S8', "try{ siDraw(k, a); }catch(e){} } return r;", "try{ siDraw(k, a); }catch(e){} setTimeout(()=>painted.apply(this, a), 320); } return r;"],
  failopen:  ['S11', "try{ siDraw(k, a); }catch(e){}", "siDraw(k, a);"],
  answer:    ['S11', "try{ siDraw(k, a); }catch(e){} } return r;", "try{ siDraw(k, a); }catch(e){} return true; } return r;"],
  road:      ['S12', "if(reducedMotion() || choreoSkip ||", "if(PUZZLE_MODE || reducedMotion() || choreoSkip ||"],
};
if (process.argv.includes('--mutants')) {   // only the named check going red counts: not a breakage that no longer applies, nor a hang
  const { spawn } = require('child_process'), names = Object.keys(MUT), queue = [...names]; let miss = 0, left = names.length;
  const next = () => { const n = queue.shift(); if (!n) return; let out = ''; const c = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { SI_BREAK: n }) }); c.stdout.on('data', (b) => out += b);
    c.on('close', () => { const red = out.split('\n').filter((l) => /^\s*✖ S\d/.test(l)), hit = red.find((l) => l.trim().startsWith('✖ ' + MUT[n][0] + ' ')); if (!hit) miss++; console.log((hit ? '  ✓ CAUGHT ' : '  ✖ MISSED ') + n + ' by ' + MUT[n][0] + ' → ' + (hit || red[0] || (out.split('\n').find((l) => /✖/.test(l)) || 'nothing turned red')).trim().slice(0, 130)); if (--left) return next(); console.log(miss ? '✖ ' + miss + ' MISSED' : '✓ ALL ' + names.length + ' BREAKAGES CAUGHT'); process.exit(miss ? 1 : 0); }); };
  next(); next(); next(); return;
}
if (process.env.SI_BREAK) { const m = MUT[process.env.SI_BREAK]; if (HTML.split(m[1]).length !== 2) { console.log('✖ the breakage does not apply'); process.exit(1); } HTML = HTML.replace(m[1], () => m[2]); }
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✖ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 1200) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify;
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < (ms || 8000)) { if (f()) return true; await sleep(4); } return false; };
const { JSDOM, VirtualConsole } = require(require.resolve('jsdom', { paths: [path.join(WEB, 'tests')] }));
const E = require(path.join(GAME, 'src/engine.js')), REG = JSON.parse(fs.readFileSync(path.join(GAME, 'assets/manifest/registry.json'), 'utf8'));
const FAC = { devas: '#e0b040', asuras: '#e0483c', vanaras: '#6fc257', nagas: '#3fb9a8' }, HOME = {}, DEF = {};   // the page's faction colours, written here again on purpose
for (const f in E.DECKS) for (const c of E.DECKS[f]) { HOME[c.id] = f; DEF[c.id] = c; }
const MARK = { sprDamage: '#ff3131', sprVenomTick: '#a8f01f', sprBuff: '#ffab2e', sprShieldForm: '#ffc64c', sprChaosMark: '#ff2714' };
const webpWH = (b) => { const t = b.toString('ascii', 12, 16); if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; if (t === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; } return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; };
const open = [];
function boot(query, o) {
  o = o || {}; open.splice(0).forEach((w) => { try { w.close(); } catch (e) {} });
  const scripts = [], errs = [], vc = new VirtualConsole(); vc.on('jsdomError', (e) => errs.push(String(e && e.message))); vc.on('error', (...a) => errs.push(a.join(' ')));
  const markup = HTML.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (m, at, body) => { const s = /\bsrc="([^"?]+)/.exec(at); scripts.push(s ? fs.readFileSync(path.join(GAME, s[1]), 'utf8') : body); return ''; });
  const dom = new JSDOM(markup, { url: 'https://game.test/index.html' + query, pretendToBeVisual: true, runScripts: 'outside-only', virtualConsole: vc }), w = dom.window; open.push(w);
  w.localStorage.setItem('dy_guide', J({ v: 1, done: true })); w.localStorage.setItem('dy_profile', J({ name: 'T', matches: 5, wins: 1, winsDay: '', winsToday: 0 }));
  w.matchMedia = (q) => ({ matches: !!o.reduce && /reduce/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const P = { w, errs, images: [], packs: !!o.packs, clip: 0, seen: [] };
  const gcs = w.getComputedStyle.bind(w); w.getComputedStyle = (el, ps) => el && el.classList && el.classList.contains('zbody') ? { paddingTop: '0px', paddingBottom: '0px', rowGap: '0px', gap: '0px', getPropertyValue: () => '' } : gcs(el, ps);   // jsdom's slow cascade (see E9-PAUSE-1); nothing here judges the board's fit
  const fn = { measureText: () => ({ width: 10 }), createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), createPattern: () => ({}), getImageData: () => ({ data: new Uint8ClampedArray(4) }) };
  w.HTMLCanvasElement.prototype.getContext = function () { const cv = this; return new Proxy({}, { get: (t, k) => k === 'drawImage' ? (...a) => { if (cv.id === 'effectclip' && a.length === 9) P.clip++; } : k in t ? t[k] : fn[k] || (() => {}), set: (t, k, v) => { t[k] = v; return true; } }); };
  w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {}; w.HTMLMediaElement.prototype.load = () => {}; w.scrollTo = () => {};
  w.fetch = (u) => { const rel = decodeURIComponent(new URL(String(u), 'https://game.test/index.html').pathname).slice(1), f = path.join(GAME, rel), have = rel.startsWith('assets/manifest/') && fs.existsSync(f) && (P.packs || !/atlas/.test(rel)); if (!have) return Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}), text: () => Promise.resolve(''), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) });
    const buf = fs.readFileSync(f); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(JSON.parse(buf.toString('utf8'))), text: () => Promise.resolve(buf.toString('utf8')), blob: () => { const b = new w.Blob([buf]); b.__wh = webpWH(buf); return Promise.resolve(b); } }); };
  w.createImageBitmap = (b) => Promise.resolve({ width: b.__wh[0], height: b.__wh[1], close() {} });
  Object.defineProperty(w.HTMLImageElement.prototype, 'src', { configurable: true, get() { return this.__src || ''; }, set(v) { this.__src = String(v); P.images.push(this); } });   // an image loads only when the test lands it
  Object.defineProperty(w.HTMLImageElement.prototype, 'naturalWidth', { get() { return 2048; } }); Object.defineProperty(w.HTMLImageElement.prototype, 'naturalHeight', { get() { return 1365; } });
  const R = (l, t, wd, h) => ({ left: l, top: t, width: wd, height: h, right: l + wd, bottom: t + h, x: l, y: t });   // a phone's board: the field at 100, the opponent's half on top
  w.Element.prototype.getBoundingClientRect = function () { const cl = this.classList; if (this.id === 'field') return R(0, 100, 390, 460); if (cl && cl.contains('half')) return cl.contains('opp') ? R(0, 100, 390, 229) : R(0, 331, 390, 229);
    if (this.parentElement && this.parentElement.id === 'victimlayer') { const s = this.style, n = (v) => parseFloat(v) || 0; return R(n(s.left), n(s.top) + 100, n(s.width), n(s.height)); }   // a held victim lies where it was drawn
    if (cl && cl.contains('bc')) { const row = this.closest('.row'), top = this.closest('.half.me') ? 331 : this.closest('.half.opp') ? 100 : null; if (row && top != null) return R(20 + [...row.children].indexOf(this) * 66, top + (/heroes/.test(row.id) ? 5 : 100), 60, 80); } return R(0, 0, 0, 0); };
  const css = Object.getOwnPropertyDescriptor(w.CSSStyleDeclaration.prototype, 'cssText'), raw = new WeakMap(); Object.defineProperty(w.CSSStyleDeclaration.prototype, 'cssText', { configurable: true, get: css.get, set(v) { raw.set(this, String(v)); css.set.call(this, v); } });   // jsdom drops gradients: keep the text the page wrote
  w.Element.prototype.animate = function (k, t) { if (this.parentElement && this.parentElement.id === 'standin') { const s = this.style, n = (v) => parseFloat(v); P.seen.push({ el: this, k: this.dataset.k, col: this.dataset.col, bg: (raw.get(s) || '').split('background:')[1] || '', at: w.performance.now(), beat: k[2].offset * t.duration, dur: t.duration, open: parseFloat(k[0].transform.slice(6)) < 1, r: [n(s.left), n(s.top) + 100, n(s.width), n(s.height)] }); } return {}; };
  w.eval(scripts.join('\n;\n') + '\n;window.__T = { VFX, FX, SI_MAP, CARD_BY_NAME, fxReady, ASSET_RETRY, CL, get G(){ return G; }, get active(){ return choreoActive; }, get ME(){ return ME; }, get PUZZLE(){ return PUZZLE_MODE; }, pace(m){ speedMult=m; applyVfxT(); }, quiet(){ pump=function(){}; } };');
  P.T = w.__T; P.T.quiet(); P.$ = (id) => w.document.getElementById(id); P.live = () => P.$('standin').childElementCount;
  return P;
}
const mk = (P, id, x) => Object.assign(P.w.mkCard(DEF[id]), x || {});
const UNITS = { devas: ['yama', 'marut', 'kubera'], asuras: ['tataka', 'kalanemi', 'maricha'], vanaras: ['tara', 'nala', 'neela'], nagas: ['nagawarrior', 'nagaarcher', 'manasa'] }, HERO = { devas: 'indra', asuras: 'ravana', vanaras: 'hanuman', nagas: 'takshaka' };
// a full board for any card: both sides hold Units, a Hero and a fallen Unit
function lay(P, id, seat, o) {
  o = o || {}; const mine = HOME[id], theirs = o.foe || (mine === 'asuras' ? 'devas' : 'asuras'), w = P.w, T = P.T; w.resetChoreo(); w.startGame(seat ? theirs : mine, seat ? mine : theirs); T.quiet();
  const G = T.G; G.realm = 'mrityulok'; P.$('mulligan').classList.add('hidden'); G.players.forEach((p, i) => { const f = i === seat ? mine : theirs; p.mulliganed = true; p.manualShield = true; p.units = UNITS[f].slice(0, o.n || 3).filter((x) => x !== id).map((x) => mk(P, x)); p.heroes = o.noHero || (HERO[f] === 'hanuman') ? [] : [mk(P, HERO[f])]; if (DEF[id].t === 'hero' && i === seat) p.heroes = []; p.artifact = null; p.hand = []; p.discard = [mk(P, UNITS[f][2])]; p.passed = false; p.astrasThisRound = 0; p.chaosThisRound = !o.surge; });
  G.lastKillThisRound = { owner: 1 - seat, unit: G.players[1 - seat].discard[0] }; G.players[seat].hand = [mk(P, id)]; G.turn = seat; G.over = false; if (o.prep) o.prep(G, G.players[seat], G.players[1 - seat]); w.render(); return G;
}
const rects = (P) => { const m = {}; P.w.document.querySelectorAll('#field .row .bc[data-uid]').forEach((el) => { const r = el.getBoundingClientRect(); m[el.dataset.uid] = [r.left + r.width / 2, r.top + r.height / 2]; }); return m; };
async function play(P, id, seat, o) { const G = lay(P, id, seat, o), pre = rects(P), n = G.events.length; P.seen.length = 0; P.clip = 0; const cards = G.players.map((p) => p.hand.concat(p.units, p.heroes, p.discard)); P.w.runAction(() => P.w.playCard(G, seat, 0, null), { actor: seat }); const done = await until(() => !P.T.active, 25000); await sleep(o && o.tail || 15); const post = rects(P); return { G, done, evs: G.events.slice(n), pre, post, cards, seen: P.seen.slice() }; }
const inHalf = (r, seat) => r[0] === 0 && r[1] === (seat ? 100 : 331) && r[2] === 390 && r[3] === 229;
const land = (P, re) => P.images.forEach((im) => { if (/vfx\/game\/sheets/.test(im.src) && !im.__in && (!re || re.test(im.src))) { im.__in = 1; im.dispatchEvent(new P.w.Event('load')); } });
const allSheets = async (P) => { for (let i = 0; i < 40; i++) { land(P); await sleep(2); } };
const ONLY = process.env.SI_BREAK ? MUT[process.env.SI_BREAK][0] : null, on = (...ids) => !ONLY || ids.includes(ONLY);   // a breakage run plays only the section that must catch it
(async () => {
  const P = boot('?play=free'), T = P.T; await until(() => T.FX.routes); T.pace(0.04);
  console.log('── 1 · the map ──');
  if (on('S1')) { const mod = HTML.slice(HTML.indexOf('const VFX = (()=>{'), HTML.indexOf('/* STANDIN-1 (owner')), code = HTML.slice(HTML.indexOf('/* STANDIN-1 (owner')), legacy = ['sprAura', 'sprBloom', 'sprRing', 'sprSmoke', 'sprLightning', 'sprShield', 'sprVenom', 'sprSurge', 'sprStreak'];   // the pre-T77 set: called only behind LEGACY_VFX
    const all = Object.keys(T.VFX).filter((k) => /^spr[A-Z]/.test(k) && k !== 'sprCount'), miss = all.filter((k) => !legacy.includes(k) && !T.SI_MAP[k]), ghost = Object.keys(T.SI_MAP).filter((k) => !all.includes(k)), both = legacy.filter((k) => T.SI_MAP[k]);
    const ungated = legacy.filter((k) => code.split('\n').some((l) => l.includes('VFX.' + k + '(') && !/LEGACY_VFX|tfac/.test(l)));
    const bad = Object.entries(T.SI_MAP).filter(([k, v]) => k !== 'sprLanding' && !(HOME[v[1]] || FAC[v[1]] || /^#[0-9a-f]{6}$/.test(v[1]))).map(([k, v]) => [k, v[1]]);
    ok('S1 · every painted effect the game can call (' + (all.length - legacy.length) + ') has a stand-in, and each names a card by its ID, a faction, or the real mark\'s colour', mod.length > 1000 && all.length > 50 && !miss.length && !ghost.length && !both.length && !ungated.length && !bad.length, { miss, ghost, both, ungated, bad }); }

  console.log('── 2 · every card, from both seats ──');
  // written from the card texts: whose half (own / foe) or which card (a target of the action's events)
  const own = 'own', foe = 'foe', card = 'card', PLAYS = { brahmastra: { sprBrahmastra: foe }, pashupata: { sprPashupatastra: foe }, tamasa: { sprTamasa: foe }, nagastra: { sprNagastra: foe }, lankadahan: { sprLankaFire: foe, sprLankaWash: own }, pavamana: { sprPavamana: own }, kavacha: { sprKavacha: own }, venomstrike: { sprVenomSurge: own }, vajra: { sprVajra: card }, sudarshana: { sprSudarshana: card }, agneyastra: { sprDamage: card }, sanjivani: { sprSanjivani: card },
    gayatri: { sprGayatri: own }, ramanaam: { sprRamanaam: own }, amrita: { sprAmritaBless: own }, kishkindhacrown: { sprKishkindhacrown: own }, ramasignet: { sprRamasignet: own }, chandrahas: { sprChandrahas: own }, patala: { sprPatala: own }, anantacoil: { sprAnantacoil: own }, tripura: { sprTripuraRise: own }, sarpasatra: { sprSarpaA: card, sprSarpaB: foe }, gandiva: { sprGandiva: card }, nagapasha: { sprNagapasha: card }, kishkindhaoath: { sprOathCast: card }, sanjeevani: { sprSanjeevani: card }, mrityunjaya: { sprMrityunjaya: card }, mohini: { sprMohini: card }, ahamkara: { sprAhamkara: card } };
  if (on('S2')) { const bad = []; let n = 0; const notRouted = Object.keys(REG.routes).filter((r) => !PLAYS[r]);
    for (const id in PLAYS) for (const seat of [0, 1]) { const r = await play(P, id, seat, { prep: id === 'sanjeevani' ? (G, me) => { G.lastKillThisRound = { owner: seat, unit: me.discard[0] }; } : id === 'gandiva' ? (G, me, op) => { op.units.forEach((u) => { u.power = 2; }); } : null }); n++;
      for (const k in PLAYS[id]) { const s = r.seen.filter((x) => x.k === k), want = PLAYS[id][k], col = MARK[k] || FAC[HOME[id]]; const T0 = r.evs.flatMap((e) => (e.targetUids || [])).concat(r.evs.map((e) => e.sourceUid)).map(String), same = (p, q) => p && Math.abs(p[0] - q[0]) < 1.5 && Math.abs(p[1] - q[1]) < 1.5;
        const spot = (x) => { const c = [x.r[0] + x.r[2] / 2, x.r[1] + x.r[3] / 2]; if (want !== card) return inHalf(x.r, want === own ? seat : 1 - seat); return T0.concat(r.G.players.flatMap((p) => p.units).filter((u) => u.ward).map((u) => String(u.uid))).some((u) => same(r.pre[u], c) || same(r.post[u], c)); };
        if (!r.done || !s.length || !s.every((x) => x.col === col && x.bg.includes(col) && spot(x)) || (id === 'agneyastra' && s.length !== 1)) bad.push({ id, seat, k, n: s.length, got: s.map((x) => [x.col, x.r]), seen: r.seen.map((x) => x.k), evs: r.evs.map((e) => e.type + ':' + e.abilityName), done: r.done }); } }
    for (const id of ['kubera', 'indra', 'tataka', 'ravana', 'tara', 'sugriva', 'nagaarcher', 'vasuki']) for (const seat of [0, 1]) { const r = await play(P, id, seat), uid = String(r.evs.find((e) => e.type === 'play').sourceUid), s = r.seen.filter((x) => x.k === 'sprLanding'), c = s[0] && [s[0].r[0] + s[0].r[2] / 2, s[0].r[1] + s[0].r[3] / 2]; n++; if (s.length !== 1 || s[0].col !== FAC[HOME[id]] || !s[0].open || !r.post[uid] || Math.abs(c[0] - r.post[uid][0]) > 1.5 || Math.abs(c[1] - r.post[uid][1]) > 1.5) bad.push({ id, seat, land: s.map((x) => [x.col, x.r]), at: r.post[uid] }); }
    ok('S2 · ' + n + ' real plays with nothing arrived — every routed clip card, every card with a painted effect, Units and Heroes of the four armies, from both seats: each shows its stand-in on the right card or the right half, in the colour of the card\'s own faction (Sudarshana gold, Gandiva green); Agneyastra\'s one target gets one ring', !bad.length && !notRouted.length && !P.errs.length, { bad: bad.slice(0, 4), count: bad.length, notRouted, errs: P.errs.slice(0, 2) }); }
  if (on('S3')) { lay(P, 'yama', 0, { foe: 'nagas' }); const G = T.G, bad = [], u = (s) => G.players[s].units[0].uid, at = rects(P);
    for (const [ev, k, opens] of [['damage', 'sprDamage', false], ['venom', 'sprVenomTick', false], ['token', 'sprVenomTick', false], ['buff', 'sprBuff', true], ['shield', 'sprShieldForm', true], ['buff:Chaos Surge', 'sprChaosMark', true]]) for (const s of [0, 1]) { const [type, ab] = ev.split(':'), e = { type, abilityName: ab || 'X', targetUids: [u(s)], amount: 1, text: '1' }; P.seen.length = 0; await P.w.playEvent(e, P.w.snapshotBoard(), [e]); await sleep(40); const x = P.seen.filter((q) => q.k === k)[0], c = x && [x.r[0] + x.r[2] / 2, x.r[1] + x.r[3] / 2], w0 = ab && P.seen.find((q) => q.k === 'sprChaosWash'); if (!x || x.col !== MARK[k] || !x.bg.includes(MARK[k]) || x.open !== opens || Math.abs(c[0] - at[u(s)][0]) > 1.5 || Math.abs(c[1] - at[u(s)][1]) > 1.5 || (ab && !(w0 && inHalf(w0.r, s) && w0.col === FAC.asuras))) bad.push({ ev, s, x: x && [x.k, x.col, x.open, x.r, x.bg.slice(0, 80)] }); }
    ok('S3 · the small marks keep the real mark\'s colour on the right card of either side: damage red and venom green close in; buff gold, shield gold and the surge\'s red open; Chaos Surge\'s oval on the surging half', !bad.length, bad); }

  console.log('── 3 · only on a miss ──');
  if (on('S4')) { const Q = boot('?play=free'); await until(() => Q.T.FX.routes); Q.T.pace(0.04); const bad = []; let calls = 0;
    for (const k in Q.T.SI_MAP) { const f = Q.T.VFX[k]; Q.T.VFX[k] = function () { const r = f.apply(this, arguments); if (r === true) calls++; return r; }; }
    for (const id of ['kubera', 'indra', 'gayatri', 'amrita', 'kavacha', 'chandrahas', 'tamasa', 'ahamkara']) { lay(Q, id, 0); await sleep(30); for (let i = 0; i < 8; i++) { await allSheets(Q); await sleep(10); if (!Q.T.CL.hold && !Q.T.CL.wait.length && !Q.T.CL.landed.length) break; } const c0 = calls, r = await play(Q, id, 0, {}); if (r.seen.length || calls === c0) bad.push({ id, seen: r.seen.map((x) => x.k), painted: calls - c0 }); }
    ok('S4 · with the painted sheets in, the painted effect draws and no stand-in does (' + calls + ' painted effects over eight plays)', !bad.length && calls >= 8, bad); }
  if (on('S5')) { const Q = boot('?play=free', { packs: true }); await until(() => Q.T.FX.routes); const rows = [];
    for (const [id, k] of [['kavacha', 'sprKavacha'], ['pavamana', 'sprPavamana'], ['nagastra', 'sprNagastra'], ['vajra', 'sprVajra']]) { Q.T.pace(1); lay(Q, id, 0); Q.w.fxPrefetchHands(); const ready = await until(() => Q.T.fxReady(id), 6000); Q.T.pace(0.25); const r = await play(Q, id, 0); rows.push({ id, ready, clip: Q.clip, own: r.seen.filter((x) => x.k === k).length }); }
    let fig = 0; Q.w.mfRouted = () => true; Q.w.mfManifest = async () => { fig++; return true; }; const h = await play(Q, 'indra', 0);
    ok('S5 · where a clip plays the effect, or a Hero figure rises, no stand-in is drawn for it — ' + rows.map((r) => r.id + ' ' + r.clip + ' cells').join(' · '), rows.every((r) => r.ready && r.clip > 5 && r.own === 0) && fig === 1 && !h.seen.some((x) => x.k === 'sprLanding'), { rows, fig, h: h.seen.map((x) => x.k) }); }

  if (on('S13')) { const Q = boot('?play=free', { packs: true }); await until(() => Q.T.FX.routes); const rows = [], bad = []; let marks = 0;   // owner's reading, 25 Dec 2026: never for the effect the clip draws; a small mark is its own effect
    for (const id of Object.keys(REG.routes)) for (const seat of [0, 1]) { const key = seat && REG.routes[id].opp ? id + ':opp' : id; Q.T.pace(1); lay(Q, id, seat, { n: 3 }); Q.w.fxPrefetch(key); const ready = await until(() => Q.T.fxReady(key), 6000); Q.T.pace(0.25); let during = 0; const an = Q.w.Element.prototype.animate; Q.w.Element.prototype.animate = function () { const f = Q.T.FX.run; if (this.dataset.k in MARK && f && !f.done) during++; return an.apply(this, arguments); };
      const r = await play(Q, id, seat, { surge: id === 'nagastra', prep: (G, me, op) => op.units.forEach((u) => { u.power += 6; }) }); Q.w.Element.prototype.animate = an; marks += during;
      const ownRing = r.seen.filter((x) => id === 'agneyastra' ? x.k === 'sprDamage' && x.r[2] > 60 * 2.1 * 1.3 : PLAYS[id][x.k] && !(x.k in MARK)); if (!ready || Q.clip < 5 || ownRing.length || !r.done) bad.push({ id, seat, ready, cells: Q.clip, ring: ownRing.map((x) => x.k), done: r.done }); rows.push(Q.clip); }
    ok('S13 · every routed clip, played from both seats with its pack in and no painted sheet (' + rows.length + ' plays, ' + rows.reduce((a, b) => a + b, 0) + ' cells drawn): no ring or oval ever shows for the clip\'s own effect; the small marks whose picture is missing still get theirs while a clip plays (' + marks + ')', rows.length === 24 && !bad.length && marks > 0, { bad, marks }); }

  console.log('── 4 · the beat ──');
  if (on('S6', 'S7')) { const Q = boot('?play=free'); await until(() => Q.T.FX.routes); Q.T.pace(0.6); const rows = [];   // Fast, a speed the player can choose; every ruled time scales with it
    let beats = []; const pe = Q.w.playEvent; Q.w.playEvent = function (ev) { const t0 = Q.w.performance.now(), r = pe.apply(this, arguments); Promise.resolve(r).then(() => beats.push({ type: ev.type, ab: ev.abilityName, t0, t1: Q.w.performance.now() })); return r; };
    const sv = Q.w.showcaseVictim; let bite = 0; Q.w.showcaseVictim = function (u, how) { if (how === 'removal') bite = Q.w.performance.now(); return sv.apply(this, arguments); };
    for (const [id, k] of [['kavacha', 'sprKavacha'], ['pavamana', 'sprPavamana'], ['tamasa', 'sprTamasa'], ['brahmastra', 'sprBrahmastra'], ['pashupata', 'sprPashupatastra'], ['sudarshana', 'sprSudarshana']]) { beats = []; const r = await play(Q, id, 0); const x = r.seen.find((y) => y.k === k), b = beats.find((y) => y.type === 'play'); if (!x || !b) { rows.push({ id, off: 999 }); continue; } const beat = id === 'sudarshana' ? bite - 100 * 1.3 * 0.6 : b.t1; rows.push({ id, off: Math.round(x.at + x.beat - beat), took: Math.round(b.t1 - b.t0) }); }
    for (const [id, k, type] of [['nagastra', 'sprNagastra', 'token'], ['sanjivani', 'sprSanjivani', 'passive']]) { beats = []; const r = await play(Q, id, 0); const x = r.seen.find((y) => y.k === k), b = beats.find((y) => y.type === type); rows.push({ id, off: x && b ? Math.round(x.at - b.t0) : 999, peak: x && Math.round(x.beat) }); }
    const turn = { kavacha: 546, pavamana: 546, tamasa: 600.6 };
    ok('S6 · the light peaks on the ruled beat, or starts on it (Nagastra, Sanjivani), and the turn keeps its time — ms off: ' + rows.map((r) => r.id + ' ' + r.off).join(' · '), rows.every((r) => Math.abs(r.off) <= 45) && rows.slice(6).every((r) => r.peak <= 100) && rows.every((r) => !turn[r.id] || Math.abs(r.took - turn[r.id]) <= 45), rows);
    // a clip that fails part-way through its cast: the light still peaks on the same beat, not one lead late
    lay(Q, 'kavacha', 0); Q.seen.length = 0; const e = { type: 'play', abilityName: 'Dharma Kavacha', sourceUid: Q.T.G.players[0].hand[0].uid }; const fo = Q.w.fxOwnsMoment; let late = null; Q.w.fxOwnsMoment = (id, fire) => { if (id !== 'kavacha') return false; late = fire; return true; }; const t0 = Q.w.performance.now(), done = Q.w.playEvent(e, Q.w.snapshotBoard(), [e]); await sleep(240); late(); const x = Q.seen.find((y) => y.k === 'sprKavacha'), off = x ? Math.round(x.at + x.beat - t0 - 546) : 999; await done; Q.w.fxOwnsMoment = fo;
    ok('S7 · a clip that fails 0.24 s into its cast hands over to a light that still peaks on the beat (' + off + ' ms off)', Math.abs(off) <= 45, { off }); }

  console.log('── 5 · late arrival ──');
  if (on('S8')) { const Q = boot('?play=free'); await until(() => Q.T.FX.routes); Q.T.pace(1); let drew = 0; const f = Q.T.VFX.sprGayatri, sprites = () => { const n = Q.T.VFX.sprCount; return typeof n === 'function' ? n() : n; }; Q.T.VFX.sprGayatri = function () { const r = f.apply(this, arguments); if (r === true) drew++; return r; };
    lay(Q, 'gayatri', 0); await until(() => Q.images.some((im) => /vfx_gayatri/.test(im.src)), 1500); const at = async () => { const p = play(Q, 'gayatri', 0, { tail: 1100 }); await until(() => Q.seen.some((x) => x.k === 'sprGayatri'), 4000); const el = Q.seen.find((x) => x.k === 'sprGayatri').el; await sleep(120); await until(() => Q.images.some((im) => /vfx_gayatri/.test(im.src)), 1500); land(Q, /vfx_gayatri/); await sleep(320); const still = el.isConnected, drawn = drew + sprites(); await p; return { still, drawn, after: drew, gone: !el.isConnected }; };
    const a = await at(); await until(() => !Q.T.CL.landed.length); await sleep(100); drew = 0; const b = await play(Q, 'gayatri', 0), next = { painted: drew, ring: b.seen.filter((x) => x.k === 'sprGayatri').length };
    // the same for a clip: the pack lands during the cast
    const V = boot('?play=free'); await until(() => V.T.FX.routes); V.T.pace(1); const p = play(V, 'kavacha', 0); await until(() => V.seen.some((x) => x.k === 'sprKavacha'), 4000); V.packs = true; V.T.ASSET_RETRY.s = {}; const el = V.seen[0].el; V.w.fxPrefetch('kavacha'); await until(() => V.T.fxReady('kavacha'), 600); const c = { ready: V.T.fxReady('kavacha'), run: !!V.T.FX.run, still: el.isConnected }; await p; c.cells = V.clip; const d = await play(V, 'kavacha', 0); c.next = V.clip; c.ring = d.seen.filter((x) => x.k === 'sprKavacha').length;
    ok('S8 · a sheet or a clip that arrives while the light shows: the light plays out, nothing starts late, and the next use plays the real effect', a.still && a.drawn === 0 && a.after === 0 && a.gone && next.painted === 1 && next.ring === 0 && c.ready && c.still && !c.run && c.cells === 0 && c.next > 5 && c.ring === 0, { a, next, c }); }

  console.log('── 6 · reduced motion, skip, new match ──');
  if (on('S9')) { const Q = boot('?play=free', { reduce: true }); Q.T.pace(0.04); let n = 0; for (const id of ['kubera', 'kavacha', 'nagastra', 'sanjivani', 'indra']) n += (await play(Q, id, 0)).seen.length; lay(Q, 'yama', 0); const u = Q.T.G.players[0].units[0].uid; for (const type of ['damage', 'buff', 'shield', 'venom']) { const e = { type, abilityName: 'X', targetUids: [u], amount: 1 }; await Q.w.playEvent(e, Q.w.snapshotBoard(), [e]); } Q.T.VFX.sprKavacha(195, 445, 390);
    ok('S9 · reduced motion: five plays and four marks, no stand-in', Q.seen.length === 0 && n === 0 && Q.live() === 0, { n, seen: Q.seen.length }); }
  if (on('S10')) { const Q = boot('?play=free'); await until(() => Q.T.FX.routes); Q.T.pace(1); const go = async (id) => { const G = lay(Q, id, 0); Q.seen.length = 0; Q.w.runAction(() => Q.w.playCard(G, 0, 0, null), { actor: 0 }); await until(() => Q.live() > 0, 4000); return Q.live(); };
    const a = await go('kavacha'); Q.w.skipChoreo(); const b = Q.live(), n1 = Q.seen.length; Q.T.VFX.sprKavacha(195, 445, 390); const during = Q.seen.length - n1; await until(() => !Q.T.active); const c = await go('kavacha'); Q.w.startGame('devas', 'asuras'); const d = Q.live();
    ok('S10 · a tap to skip clears the light at once and none is drawn for the rest of that play; a new match starts with none', a === 1 && b === 0 && during === 0 && c === 1 && d === 0, { a, b, during, c, d }); }

  console.log('── 7 · fail-open ──');
  if (on('S11')) { const Q = boot('?play=free'); await until(() => Q.T.FX.routes); Q.T.pace(0.04); const rows = [], one = async (name, on, off) => { on(); let r = null, threw = null, ans = null; try { ans = Q.T.VFX.sprKavacha(195, 445, 390); r = await play(Q, 'nagastra', 0); } catch (e) { threw = String(e && e.message); } off(); rows.push({ name, threw, ans, done: !!(r && r.done), venom: !!r && r.G.players[1].units.every((u) => u.venom > 0), beats: r && r.G.players[0].hand.length === 0, layer: Q.$('choreolayer').classList.contains('locked') }); };
    const an = Q.w.Element.prototype.animate, host = Q.$('standin'), par = host.parentElement, map = Q.T.SI_MAP, keep = J(map);
    await one('no Web Animations', () => { Q.w.Element.prototype.animate = undefined; }, () => { Q.w.Element.prototype.animate = an; }); await one('the layer is gone', () => host.remove(), () => par.appendChild(host)); await one('a broken entry', () => { for (const k in map) map[k] = null; }, () => Object.assign(map, JSON.parse(keep)));
    ok('S11 · any error in the stand-in is swallowed: the play and the match go on, and the painted effect\'s own "not drawn" goes back unchanged — ' + rows.map((r) => r.name).join(' · '), rows.every((r) => !r.threw && r.ans === false && r.done && r.venom && r.beats && !r.layer) && !Q.errs.length, { rows, errs: Q.errs.slice(0, 2) }); }

  console.log('── 8 · the roads ──');
  if (on('S12')) { const rows = [], see = async (name, Q) => { Q.T.pace(0.04); Q.seen.length = 0; const G = Q.T.G, c = G && G.players[0].hand[0]; if (!c) return rows.push({ name, n: -1 }); const u = mk(Q, 'kubera'); G.players[0].units.push(u); Q.w.render(); const e = { type: 'play', abilityName: 'Kubera', sourceUid: u.uid }, d = { type: 'buff', abilityName: 'X', targetUids: [u.uid], amount: 1 }; await Q.w.playEvent(e, Q.w.snapshotBoard(), [e]); await Q.w.playEvent(d, Q.w.snapshotBoard(), [d]); rows.push({ name, n: Q.seen.map((x) => x.k).join('+') }); };
    let Q = boot('?play=free'); Q.w.startGame('devas', 'asuras'); await see('quick play', Q); Q = boot(''); Q.w.startStoryChapter('b1c3'); await see('story', Q);
    Q = boot('?puzzle=1'); Q.w.startGame('devas', 'asuras'); const pz = Q.T.PUZZLE; await see('Daily Puzzle', Q);
    Q = boot('?wire=1'); Q.w.startWireMatch({ matchId: 'm', seat: 0, seed: 7, p0Faction: 'devas', p1Faction: 'nagas', names: ['a', 'b'], realm: 'mrityulok' }); await see('online', Q);
    // the staked road swaps views but plays its events through the same playEvent
    const one = (HTML.match(/async function playEvent\(/g) || []).length === 1 && !/isViewState|Wire|PUZZLE_MODE|Story/.test(HTML.slice(HTML.indexOf('/* STANDIN-1 (owner'), HTML.indexOf('function cpulse(')));
    ok('S12 · it shows on every road — ' + rows.map((r) => r.name).join(' · ') + '; the staked road plays through the same one playEvent, and the stand-in asks about no road', pz === true && one && rows.length === 4 && rows.every((r) => r.n === 'sprLanding+sprBuff'), { rows, pz, one }); }
  console.log('\n' + (fail ? '✖ ' + fail + ' FAILURES / ' + pass + ' passed' : '✓ ALL ' + pass + ' STAND-IN CHECKS PASS')); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('✖ THE SUITE THREW: ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { console.log('✖ THE SUITE HUNG'); process.exit(1); }, 170000).unref();
