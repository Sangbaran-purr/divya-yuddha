// CLIP-LOAD-1 (owner rulings, 22 Dec 2026) — PACKS FIRST. The shipped page, booted in jsdom, with a network the test holds:
//   1 the pick asks for the match's packs (both armies, the right seat's clip) · 2 a changed army · 3 the pack size before the board exists
//   4 the sheets and figures wait, and the time limit · 5 no sheet converted while a clip plays · 6 a needed sheet is never starved · 7 the roads
// Nothing here reaches a network: every fetch and image is answered from disk or held. jsdom comes from the site checkout (DY_WEB).
//   node src/test_clipload.js            node src/test_clipload.js --mutants   (each breakage must turn a check red)
const fs = require('fs'), path = require('path');
const GAME = path.resolve(__dirname, '..'), WEB = process.env.DY_WEB || path.resolve(GAME, '..', 'divya-yuddha-web');
let HTML = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const MUT = {
  seat:     ["out.push(fxSeatKey(c.id, seat)); if(FX.routes[c.id].drain) out.push(c.id+':drain'); } };\n  add(", "out.push(c.id); if(FX.routes[c.id].drain) out.push(c.id+':drain'); } };\n  add("],
  drop:     ["CL.keys.filter(k=>keys.indexOf(k)<0).forEach(fxDrop);", ""],
  stale:    ["if(FX.blobP[u]===p) FX.blobs[u]=b;", "FX.blobs[u]=b;"],
  board:    ["if(bare){ c=document.createElement('div');", "if(false){ c=document.createElement('div');"],
  nowait:   ["VFX.loadMatchSheets(facA, facB), !!CL.hold)", "VFX.loadMatchSheets(facA, facB), false)"],
  figures:  ["if(CL.hold){ CL.rung=want; return; }", ""],
  rung:     ["mfPrefetchHands(CL.rung)", "mfPrefetchHands()"],
  limit:    ["t:setTimeout(()=>clRelease(id, 'limit'), CL_LIMIT_MS)", "t:0"],
  convert:  ["if(!clPlaying()){ fn(); return; }", "fn(); return;"],
  starve:   ["CL.wait.splice(i, 1)[0].go();\n  if(!clPlaying()) clLand(n.must);", "0;"],
  lanes:    ["CL.live<CL_LANES && ", ""],
  ceiling:  ["performance.now()-CL.landed[0].at>=CL_HOLD_MS", "false"],
  guardQuick: ["try{ clMatch(currentFactions.p0, currentFactions.p1); }catch(e){}", "clMatch(currentFactions.p0, currentFactions.p1);"],
  guardStory: ["try{ clMatch(currentFactions.p0, currentFactions.p1, 'story'); }catch(e){}", "clMatch(currentFactions.p0, currentFactions.p1, 'story');"],
  guardWire: ["try{ clMatch(hasView ? st.view.myFaction : (seat ? st.p1Faction : st.p0Faction), hasView ? st.view.oppFaction : (seat ? st.p0Faction : st.p1Faction), 'wire'); }catch(e){}", "clMatch(hasView ? st.view.myFaction : (seat ? st.p1Faction : st.p0Faction), hasView ? st.view.oppFaction : (seat ? st.p0Faction : st.p1Faction), 'wire');"],
};
if (process.argv.includes('--mutants')) {
  // only a named check going red counts: not a breakage that no longer applies, nor a hang
  const { spawn } = require('child_process'), names = Object.keys(MUT), queue = [...names]; let miss = 0, left = names.length;
  const next = () => { const n = queue.shift(); if (!n) return; let out = ''; const c = spawn(process.execPath, [__filename], { env: Object.assign({}, process.env, { CL_BREAK: n }) }); c.stdout.on('data', (b) => out += b);
    c.on('close', () => { const red = out.split('\n').filter((l) => /^\s*✖ C\d/.test(l)); if (!red.length) miss++; console.log((red.length ? '  ✓ CAUGHT ' : '  ✖ MISSED ') + n + ' → ' + (red[0] || (out.split('\n').find((l) => /✖/.test(l)) || 'nothing turned red')).trim().slice(0, 150)); if (--left) return next(); console.log(miss ? '✖ ' + miss + ' MISSED' : '✓ ALL ' + names.length + ' BREAKAGES CAUGHT'); process.exit(miss ? 1 : 0); }); };
  next(); next(); next(); return;
}
if (process.env.CL_BREAK) { const m = MUT[process.env.CL_BREAK]; if (HTML.split(m[0]).length !== 2) { console.log('✖ the breakage does not apply'); process.exit(1); } HTML = HTML.replace(m[0], () => m[1]); }
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✖ ' + name + (detail !== undefined ? '\n      ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify, sorted = (a) => [...a].sort();
const { JSDOM, VirtualConsole } = require(require.resolve('jsdom', { paths: [path.join(WEB, 'tests')] }));
const REG = JSON.parse(fs.readFileSync(path.join(GAME, 'assets/manifest/registry.json'), 'utf8')), E = require(path.join(GAME, 'src/engine.js'));
const open = [];

function boot(query, o) {
  o = o || {}; open.splice(0).forEach((w) => { try { w.close(); } catch (e) {} });   // one page at a time: a page left open keeps animating
  let html = HTML; if (o.limit) html = html.replace('const CL_LIMIT_MS=20000;', 'const CL_LIMIT_MS=' + o.limit + ';'); if (o.ceiling) html = html.replace('const CL_HOLD_MS=12000;', 'const CL_HOLD_MS=' + o.ceiling + ';');
  const scripts = [], errs = [], vc = new VirtualConsole(); vc.on('jsdomError', (e) => errs.push(String(e && e.message)));
  const markup = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (m, at, body) => { const s = /\bsrc="([^"?]+)/.exec(at); scripts.push(s ? fs.readFileSync(path.join(GAME, s[1]), 'utf8') : body); return ''; });
  const dom = new JSDOM(markup, { url: 'https://game.test/index.html' + query, pretendToBeVisual: true, runScripts: 'outside-only', virtualConsole: vc }), w = dom.window; open.push(w);
  w.localStorage.setItem('dy_guide', J({ v: 1, done: true })); if (!o.first) w.localStorage.setItem('dy_profile', J({ name: 'T', matches: 5, wins: 1, winsDay: '', winsToday: 0 }));   // a returning player; { first } = a first battle
  w.matchMedia = (q) => ({ matches: !!o.reduce && /reduce/.test(q), media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
  const P = { w, errs, asked: [], aborted: [], images: [], held: [], hold: o.hold || null, fail: o.fail || null, size: o.size || [390, 535] };
  const ctx = new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /^create(Linear|Radial)Gradient$|^createPattern$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {}; w.HTMLMediaElement.prototype.load = () => {}; w.scrollTo = () => {};
  w.fetch = (u, opt) => { const rel = decodeURIComponent(new URL(String(u), 'https://game.test/index.html').pathname).slice(1), f = path.join(GAME, rel), have = /^assets\/(manifest|guide)\//.test(rel) && fs.existsSync(f) && !(P.fail && P.fail(rel));
    P.asked.push(rel); const res = have ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(f, 'utf8'))), blob: () => Promise.resolve({ size: 1, rel }) } : { ok: false, status: 404, json: () => Promise.reject(new Error('404')), blob: () => Promise.reject(new Error('404')), text: () => Promise.resolve(''), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) };
    const sig = opt && opt.signal; return new Promise((go, no) => { if (sig) sig.addEventListener('abort', () => { P.aborted.push(rel); if (!o.deafAbort) no(new Error('AbortError')); }); if (P.hold && P.hold(rel)) P.held.push({ rel, go: () => go(res) }); else go(res); }); };
  // images never load by themselves; the test lands them
  Object.defineProperty(w.HTMLImageElement.prototype, 'src', { configurable: true, get() { return this.__src || ''; }, set(v) { this.__src = String(v); P.images.push({ u: String(v), im: this }); } });
  Object.defineProperty(w.HTMLImageElement.prototype, 'naturalWidth', { get() { return 2048; } }); Object.defineProperty(w.HTMLImageElement.prototype, 'naturalHeight', { get() { return 1365; } });
  // the board as Chrome lays it out (measured, CLIP-LOAD-1): no size while the battle screen is hidden; ~165 px taller while the hand is empty
  const gbr = w.Element.prototype.getBoundingClientRect;
  w.Element.prototype.getBoundingClientRect = function () { const isF = this.id === 'field', isH = this.classList && this.classList.contains('half'); if (P.cardH && this.classList && this.classList.contains('bc')) return { left: 0, top: 0, width: P.cardH * 0.75, height: P.cardH, right: P.cardH * 0.75, bottom: P.cardH, x: 0, y: 0 }; if (!isF && !isH) return gbr.call(this);
    const hid = w.document.getElementById('hudwrap').classList.contains('hidden'), W = hid ? 0 : P.size[0], H = hid ? 0 : P.size[1] + (w.document.querySelector('#hand .hc') ? 0 : 165), h = isF ? H : Math.round(H / 2);
    return { left: 0, top: 0, width: W, height: h, right: W, bottom: h, x: 0, y: 0 }; };
  w.eval(scripts.join('\n;\n') + '\n;window.__T = { fxReady, FX, MF, CL, VFX, clNeeds, clPlaying, clGate, get G(){ return G; }, get choice(){ return fselChoice; }, get plates(){ return ["damage","buff","shield","venom","chaos_wash","chaos_mark","deva_hero_entry"].concat(Object.values(PZ_PLAY_SHEETS).flat(), Object.values(PZ_LANDING), Object.values(PZ_HERO_ENTRY)); }, pick(a,b){ fselChoice={ p0:a, p1:b }; fselSyncStart(); }, quiet(){ pump=function(){}; } };');
  P.T = w.__T; P.T.quiet(); P.$ = (id) => w.document.getElementById(id);
  P.atl = () => P.asked.filter((r) => /effects\/.*atlas\.webp$/.test(r)); P.sheets = () => P.images.filter((i) => /vfx\/game\/sheets/.test(i.u)); P.key = (i) => /vfx_(\w+)\.png/.exec(i.u)[1];
  P.landAll = async () => { for (let i = 0; i < P.sheets().length; i++) P.land(P.sheets()[i]); await sleep(5); };
  P.figs = () => P.asked.filter((r) => /actors\/.*atlas/.test(r)); P.land = (i) => i.im.dispatchEvent(new w.Event('load'));
  return P;
}
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < (ms || 6000)) { if (f()) return true; await sleep(10); } return false; };
const settle = () => sleep(60);
// the packs a match can play, derived here from the registry and the engine's decks — never from the page
function want(mine, theirs, hi) {
  const out = [], one = (rt) => { const sp = hi && hi(rt) ? rt.hi : rt.spec, m = JSON.parse(fs.readFileSync(path.join(GAME, 'assets/manifest', sp), 'utf8')), dir = path.dirname(sp); const clips = m.clips || m.chain; 
    const parts = Array.isArray(clips) ? clips.map((c) => path.join(dir, c.manifest || c.spec || c)) : null; (parts || [sp]).forEach((q) => { const mm = JSON.parse(fs.readFileSync(path.join(GAME, 'assets/manifest', q), 'utf8')); out.push(path.join('assets/manifest', path.dirname(q), mm.atlas && (mm.atlas.file || mm.atlas) && typeof (mm.atlas.file || mm.atlas) === 'string' ? (mm.atlas.file || mm.atlas) : 'atlas.webp')); }); };
  const add = (f, seat) => (E.DECKS[f] || []).filter((c) => !c.wave && REG.routes[c.id]).forEach((c) => { const rt = REG.routes[c.id]; one(seat && rt.opp ? rt.opp : rt); if (rt.drain) one(rt.drain); });
  add(mine, 0); add(theirs, 1); return sorted(new Set(out));
}
(async () => {
  const F = ['devas', 'asuras', 'vanaras', 'nagas'];
  console.log('── 1 · the pick ──');
  { const bad = []; let n = 0;
    for (const a of F) for (const b of F) { const P = boot('?play=free'); await until(() => P.T.FX.routes); P.asked.length = 0; P.T.pick(a, b); await until(() => P.atl().length >= want(a, b).length); await settle(); const got = sorted(P.atl()); n += got.length; if (J(got) !== J(want(a, b))) bad.push([a, b, got, want(a, b)]); if (P.T.G) bad.push('a match exists'); P.w.close(); }
    ok('C1 · picking the armies asks for every routed card\'s pack of both, once each, before any match exists — all 16 pairings, the lists derived from the registry and the decks (' + n + ' packs)', n > 0 && bad.length === 0, bad[0]);
    const s = (a, b) => want(a, b).filter((x) => /sanjivani/.test(x)).map((x) => x.split('/')[3]);
    const P = boot('?play=free'); await until(() => P.T.FX.routes); P.T.pick('asuras', 'asuras'); await settle(); await settle(); const got = P.atl().map((x) => x.split('/')[3]).filter((x) => /sanjivani/.test(x)).sort();
    ok('C2 · the right seat\'s Sanjivani clip: yours for your army, the top seat\'s for the opponent\'s, both in a mirror', J(s('asuras', 'devas')) === '["sanjivani"]' && J(s('devas', 'asuras')) === '["sanjivani_opp"]' && J(got) === '["sanjivani","sanjivani_opp"]', { got });
  }
  { const P = boot('?play=free'); await until(() => P.T.FX.routes); P.T.pick('devas', 'random'); await settle(); await settle(); const first = sorted(P.atl());
    P.w.startGame('devas', 'nagas'); await until(() => P.atl().length >= want('devas', 'nagas').length); await settle(); const all = P.atl();
    ok('C3 · an opponent still "random" at the pick: your packs start, the opponent\'s follow at Begin Battle, and nothing is asked for twice', J(first) === J(want('devas', 'none')) && J(sorted(all)) === J(want('devas', 'nagas')) && new Set(all).size === all.length, { first, all }); }

  { const P = boot('?play=free', { first: true }); await until(() => P.T.FX.routes); P.$('fsel-army').querySelector('.ftile[data-f="devas"]').click(); await until(() => P.atl().length >= 6); await settle(); await settle(); const foe = P.T.choice.p1;
    ok('C3b · a first battle, the real tile tapped: the random enemy the screen chose is the one whose packs start', ['asuras', 'vanaras'].includes(foe) && J(sorted(P.atl())) === J(want('devas', foe)), { foe, got: P.atl() }); }

  console.log('── 2 · a changed army ──');
  { const P = boot('?play=free', { hold: (r) => /atlas\.webp$/.test(r), deafAbort: true }); await until(() => P.T.FX.routes); P.T.pick('asuras', 'devas'); await until(() => P.held.length >= want('asuras', 'devas').length);
    P.T.pick('vanaras', 'devas'); await until(() => P.atl().some((r) => /lankadahan/.test(r))); const gone = want('asuras', 'none'), kept = want('devas', 'none');
    const cut = sorted(P.aborted); P.held.forEach((h) => h.go()); await settle();   // a browser that cannot cancel: the late bytes arrive anyway
    const ready = Object.keys(P.T.FX.blobs).map((u) => decodeURIComponent(new URL(u).pathname).slice(1)), fx = P.T.FX;
    ok('C4 · the army changes with the downloads in flight: exactly the packs no longer wanted are cancelled, the shared ones run on', J(cut) === J(gone) && !P.aborted.some((r) => kept.includes(r)), { cut, gone });
    ok('C5 · a dropped pack is never marked ready, even when its bytes still arrive; no failure is noted and no backoff started', J(sorted(ready)) === J(want('vanaras', 'devas')) && !fx.diag.some((d) => /failed/.test(d.kind)), { ready, diag: fx.diag });
    P.hold = null; P.T.pick('asuras', 'devas'); await until(() => Object.keys(fx.blobs).length >= want('asuras', 'devas').length); await settle();
    ok('C6 · picked again, the dropped packs are asked for again and become ready', J(sorted(Object.keys(fx.blobs).map((u) => decodeURIComponent(new URL(u).pathname).slice(1)))) === J(want('asuras', 'devas'))); }

  console.log('── 3 · the pack size ──');
  { const rows = []; // the board of a match in Chrome at each window (measured): [width, height]
    for (const [name, size] of [['390×844', [388, 535]], ['820×1180', [518, 844]], ['1280×800', [998, 462]], ['1920×1080', [998, 742]]]) { let same = true, his = 0, n = 0;
      for (const [a, b] of [['devas', 'asuras'], ['asuras', 'devas']]) { const P = boot('?play=free', { size }); await until(() => P.T.FX.routes); P.T.pick(a, b); await until(() => Object.keys(P.T.FX.specs).length >= 5); await settle(); const rung = Object.assign({}, P.T.FX.rung), hud = P.$('hudwrap'), clean = hud.classList.contains('hidden') && !hud.style.visibility && !P.$('hand').children.length;
        P.w.startGame(a, b); await settle(); for (const k of Object.keys(rung)) { const now = P.w.fxHiPick(P.w.fxRoute(k)) ? 'hi' : 'normal'; n++; if (now === 'hi') his++; if (now !== rung[k] || P.T.FX.rung[k] !== rung[k]) same = false; } if (!clean) same = false; P.w.close(); }
      rows.push({ name, same, n, his }); }
    ok('C7 · the size chosen at the pick (the board measured unseen, one card\'s room in the hand) is the size the cast picks in the match: ' + rows.map((r) => r.name + ' ' + r.his + ' large of ' + r.n).join(' · ') + '; the hidden screen is left as it was', rows.every((r) => r.same && r.n >= 8) && rows[0].his === 0 && rows[3].his > rows[2].his, rows); }
  { const P = boot('?play=free', { size: [388, 535] }); await until(() => P.T.FX.routes); P.$('factionselect').classList.remove('hidden'); P.T.pick('devas', 'asuras'); await settle(); await settle(); const a = P.T.FX.rung.pavamana; P.size = [998, 742]; P.w.dispatchEvent(new P.w.Event('resize')); await sleep(350); await settle(); const b = P.T.FX.rung.pavamana, one = Object.keys(P.T.FX.blobs).filter((u) => /pavamana/.test(u));
    P.w.startGame('devas', 'asuras'); await settle(); P.$('factionselect').classList.add('hidden'); P.size = [388, 535]; P.w.dispatchEvent(new P.w.Event('resize')); await sleep(350); P.w.render(); await settle();
    ok('C8 · a window resized on the army screen fetches the other size and drops the first; one resized in a match keeps the packs it has (as before)', a === 'normal' && b === 'hi' && one.length === 1 && /pavamana_hi/.test(one[0]) && P.T.FX.rung.pavamana === 'hi', { a, b, one, c: P.T.FX.rung.pavamana }); }

  console.log('── 4 · the sheets and figures wait ──');
  { const P = boot('?play=free', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); P.T.G.players[0].hand.push(P.w.mkCard(E.DECKS.devas.find((c) => c.id === 'indra'))); P.w.render(); await until(() => P.T.MF.reg); P.w.render(); await settle();
    const w0 = { sheets: P.sheets().length, figs: P.figs().length, waiting: P.T.CL.wait.length, cards: P.images.filter((i) => /assets\/(cards|board)\//.test(i.u)).length }; const last = P.held.pop(); P.held.forEach((h) => h.go()); await settle(); const w1 = P.sheets().length; last.go(); await settle(); await until(() => P.figs().length); const four = P.sheets().length; P.land(P.sheets()[0]); const five = P.sheets().length; await P.landAll();
    ok('C9 · while a pack is on its way no painted sheet and no Hero figure is asked for (' + w0.waiting + ' sheets wait), the card art is; the last pack\'s arrival starts them, four at a time, until all are in', four === 4 && five === 5 && w0.sheets === 0 && w0.figs === 0 && w0.waiting > 10 && w0.cards > 0 && w1 === 0 && P.sheets().length === w0.waiting && P.figs().length > 0 && P.T.CL.hold === null, { w0, w1, s: P.sheets().length, f: P.figs().length }); }
  { const P = boot('?play=free', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); P.w.devicePixelRatio = 3; await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); const G = P.T.G, d = (id) => P.w.mkCard(E.DECKS.devas.find((c) => c.id === id)); G.players[0].hand.push(d('indra')); G.players[0].units.push(d('yama')); P.cardH = 97; await until(() => P.T.MF.reg); P.w.render(); await settle();
    P.cardH = 104; P.held.forEach((h) => h.go()); await until(() => P.figs().length); await settle();   // the release lands while a card is lifted
    ok('C9b · a phone never asks for the large figure set because the release landed on a lifted card: the size is the last render\'s, at rest (97 px a card → 256)', P.figs().length > 0 && P.figs().every((f) => /atlas_256/.test(f)), P.figs()); }
  { const P = boot('?play=free', { fail: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); await until(() => P.sheets().length, 4000);
    ok('C10 · packs that fail (a 404) release them too', P.sheets().length === 4 && P.T.FX.diag.some((d) => d.kind === 'packs-first' && d.why === 'packs')); }
  { const P = boot('?play=free', { limit: 2000, hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); const t0 = Date.now(); await sleep(250); const before = P.sheets().length, slept = Date.now() - t0; await until(() => P.sheets().length, 15000);   // a busy machine runs the timers late: wait for the release, judge its cause
    ok('C11 · a stalled pack holds them no longer than the limit (20 s in the shipped page; 2 s here)', /const CL_LIMIT_MS=20000;/.test(HTML) && before === 0 && P.sheets().length === 4 && P.T.FX.diag.some((d) => d.kind === 'packs-first' && d.why === 'limit'), { before, slept, sheets: P.sheets().length, took: Date.now() - t0, routes: !!P.T.FX.routes, hold: !!P.T.CL.hold, diag: P.T.FX.diag }); }
  { const P = boot('?play=free', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); await settle(); P.hold = null; P.w.startGame('devas', 'vanaras'); await settle(); const early = P.sheets().length; P.held.forEach((h) => h.go()); await until(() => P.sheets().length, 1500); await settle(); await P.landAll(); const ks = P.sheets().map(P.key);
    ok('C12 · a new match started while they wait: the first match\'s sheets are let go, the new match loads exactly its own, each once', early === 0 && new Set(ks).size === ks.length && ks.includes('landing_vanara') && ks.includes('damage') && !ks.includes('landing_asura'), ks); }

  console.log('── 5 · no sheet is converted while a clip plays ──');
  { const P = boot('?play=free', { ceiling: 700 }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); await until(() => P.sheets().length); P.T.CL.wait.splice(0).forEach((x) => x.go()); const S = P.sheets(), conv = []; let cur = null;
    
    const t0 = Date.now(); P.w.document.createElement = ((ce) => function (t) { if (String(t).toLowerCase() === 'canvas') conv.push(Date.now() - t0); return ce.apply(this, arguments); })(P.w.document.createElement.bind(P.w.document));
    P.land(S[0]); const free = conv.length; const run = P.T.FX.run = { done: false, log: { loadErrors: [] } }; S.slice(1, 5).forEach(P.land); await sleep(250); const during = conv.length - free, held = P.T.CL.landed.length;
    run.done = true; const a = conv.length; await sleep(75); const step = conv.length - a; await sleep(350); const after = conv.length - a;
    ok('C13 · with no clip a landed sheet is converted at once; landed mid-clip, none is until the clip ends, then one at a time', free >= 1 && during === 0 && held === 4 && step <= Math.ceil(after / 4) * 2 && after >= 4 && P.T.CL.landed.length === 0, { free, during, held, step, after });
    P.T.MF.runner = { done: false }; P.land(S[6]); const fig = P.T.CL.landed.length; P.T.MF.runner = null; await sleep(120);
    P.T.FX.run = { done: false, log: { loadErrors: [] } }; P.land(S[7]); await sleep(300); const mid = P.T.CL.landed.length; await sleep(700);
    ok('C14 · a Hero figure on the screen holds them too; and a clip that never ends cannot keep a sheet past the ceiling (12 s in the page; 0.7 s here)', fig === 1 && mid === 1 && P.T.CL.landed.length === 0 && /const CL_HOLD_MS=12000;/.test(HTML), { fig, mid, end: P.T.CL.landed.length }); }

  console.log('── 6 · a needed sheet is never starved ──');
  { const P = boot('?play=free', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); await settle(); const G = P.T.G, c = P.w.mkCard(E.DECKS.devas.find((x) => x.id === 'vajra')); G.players[0].hand.push(c);
    P.w.clPlay([{ type: 'play', sourceUid: c.uid, abilityName: 'Vajra' }, { type: 'destroy', targetUids: [] }]); const k1 = P.sheets().map(P.key);
    P.w.clPlay([{ type: 'toast', abilityName: 'Chaos Surge' }, { type: 'token', abilityName: 'Nagastra', targetUids: [] }]); const k2 = P.sheets().map(P.key).slice(k1.length).sort();
    ok('C15 · a play whose pack is not ready starts its own waiting sheet at once, and only that one (Vajra → ' + J(k1) + '); a surge and a token start theirs', J(k1) === '["vajra"]' && ['chaos_mark', 'chaos_wash', 'nagastra', 'venom'].every((k) => k2.includes(k)) && k2.length === 4 && P.T.CL.hold !== null, { k1, k2 });
    P.T.CL.landed.push({ key: 'buff', rung: P.T.VFX.currentRung(), at: P.w.performance.now(), fn: () => { P.b = 1; } }, { key: 'gayatri', rung: P.T.VFX.currentRung(), at: P.w.performance.now(), fn: () => { P.g = 1; } }, { key: 'damage', rung: 'other', at: P.w.performance.now(), fn: () => { P.d = 1; } });
    P.w.clPlay([{ type: 'buff' }, { type: 'damage' }]);
    ok('C16 · one landed but held is converted before the play\'s first beat; the others go on waiting; a sheet of a quality no longer in use is let go', P.b === 1 && !P.g && !P.d && P.T.CL.landed.length === 1, P.T.CL.landed.length); }
  { const P = boot('?play=free'); await until(() => P.T.FX.routes); P.w.startGame('devas', 'asuras'); await until(() => P.T.fxReady('vajra')); const c = P.w.mkCard(E.DECKS.devas.find((x) => x.id === 'vajra')); P.T.G.players[0].hand.push(c);
    const n = P.T.clNeeds([{ type: 'play', sourceUid: c.uid, abilityName: 'Vajra' }]); let fired = 0, had = 0; P.T.CL.need = n.must.concat(n.spare); P.T.CL.landed.push({ key: 'vajra', rung: P.T.VFX.currentRung(), at: P.w.performance.now(), fn: () => { had = 1; } });
    P.T.FX.pendingFire = () => { fired = had ? 2 : 1; }; P.T.FX.owner = 'vajra'; P.w.fxOnError({ message: 'decode refused' });
    ok('C17 · a ready clip\'s classic plate is not needed (spare), but if the clip fails its held sheet is converted before the classic fires', !n.must.includes('vajra') && n.spare.includes('vajra') && fired === 2, { n, fired });
    // the needs map names every sheet the module can load for a match
    const mod = HTML.slice(HTML.indexOf('const VFX = (()=>{')), lm = mod.slice(mod.indexOf('function loadMatchSheets('), mod.indexOf('\n  }', mod.indexOf('function loadMatchSheets('))), all = new Set([...lm.matchAll(/loadSheet\('(\w+)'\)/g)].map((x) => x[1]));
    const known = new Set(P.T.plates);
    const miss = [...all].filter((k) => !known.has(k)); ok('C18 · every sheet the module loads for a match (' + all.size + ') is one a play can call for', all.size > 25 && miss.length === 0, miss); }

  console.log('── 7 · the roads ──');
  { const rows = []; for (const seat of [0, 1]) { const P = boot('?wire=1', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); await until(() => P.T.FX.routes || P.T.FX.boot === null, 800); P.w.fxBoot(); await until(() => P.T.FX.routes);
      P.w.startWireMatch({ matchId: 'm', seat, seed: 7, p0Faction: 'asuras', p1Faction: 'nagas', names: ['a', 'b'], realm: 'mrityulok' }); await settle(); await settle(); const mine = seat ? 'nagas' : 'asuras', theirs = seat ? 'asuras' : 'nagas'; const got = sorted(new Set(P.atl())), s0 = P.sheets().length; P.held.forEach((h) => h.go()); await settle(); await settle(); rows.push({ seat, ok: J(got) === J(want(mine, theirs)), once: P.atl().length === new Set(P.atl()).size, s0, s1: P.sheets().length, got }); }
    ok('C19 · the wire: both armies\' packs start with the start message, the right seat\'s clip from either seat, and the sheets wait behind them', rows.every((r) => r.ok && r.once && r.s0 === 0 && r.s1 === 4), rows);
    const src = HTML.slice(HTML.indexOf('function startWireMatch('), HTML.indexOf('\nfunction ', HTML.indexOf('function startWireMatch(') + 9)); const i = src.indexOf('clMatch(hasView ? st.view.myFaction');
    ok('C20 · the staked road names the armies from the view (myFaction / oppFaction, public) before anything else of the match loads', i > 0 && i < src.indexOf('newGame(') && i < src.indexOf('viewToState(') && i < src.indexOf('prefetchFactionPool(')); }
  { const P = boot('?play=free', { reduce: true }); await settle(); P.w.fxBoot(); await until(() => P.T.FX.routes); P.asked.length = 0; P.T.pick('devas', 'asuras'); await settle(); await settle(); const early = P.atl().length; P.w.startGame('devas', 'asuras'); await settle();
    ok('C21 · reduced motion: nothing is asked for at the pick and nothing waits', early === 0 && P.T.CL.hold === null && P.T.CL.wait.length === 0, { early }); }
  { const P = boot(''); await until(() => P.T.FX.routes); P.w.startStoryChapter('b1c3'); await settle(); await settle(); const got = P.atl(), hands = new Set(P.T.G.players.flatMap((p) => p.hand.map((c) => c.id)));
    ok('C22 · Story asks for the packs its dealt hands hold, no pool, and its sheets follow them', got.every((r) => [...hands].some((h) => r.includes('/' + h))) && P.sheets().length > 0, { got });
    ok('C23 · the Daily Puzzle keeps its own exact list: only the conversion hold is added', HTML.split('clGate(()=>{ VFX.loadSheets(sheets); });').length === 2 && !/function pz\w+\([^)]*\)\{[^\n]*cl(Match|Pick|Sheets)\(/.test(HTML)); }
  { const rows = [];   // a real throw inside the shipped clMatch, before it sets the hold: the last match's waiting sheet cannot be let go, and that match's own hold is still up
    for (const road of ['quick play', 'story', 'wire']) { const P = boot(road === 'wire' ? '?wire=1' : road === 'story' ? '' : '?play=free', { hold: (r) => /effects\/.*atlas\.webp$/.test(r) }); P.w.fxBoot(); await until(() => P.T.FX.routes); await settle();
      let threw = 0, out = null; P.T.CL.hold = { id: -1, at: 0, t: 0 }; P.T.CL.wait.push({ key: 'x', go() {}, drop() { threw++; throw new Error('planted'); } }); const n0 = P.sheets().length;
      try { if (road === 'wire') P.w.startWireMatch({ matchId: 'm', seat: 0, seed: 7, p0Faction: 'asuras', p1Faction: 'nagas', names: ['a', 'b'], realm: 'mrityulok' }); else if (road === 'story') P.w.startStoryChapter('b1c3'); else P.w.startGame('devas', 'asuras'); } catch (e) { out = String(e && e.message); }
      const G = P.T.G, asked = P.sheets().length - n0;   // read at once, before any timer can run
      rows.push({ road, threw, out, asked, waiting: P.T.CL.wait.length, hold: P.T.CL.hold, on: !!G && !G.over && G.players.every((p) => p.hand.length > 0) && !P.$('hudwrap').classList.contains('hidden') && P.w.document.querySelectorAll('#hand .hc').length > 0 }); }
    ok('C24 · if the packs-first step itself throws, the match still starts and its sheets are asked for at once — ' + rows.map((r) => r.road + ' ' + r.asked).join(' · '), rows.every((r) => r.threw === 1 && r.out === null && r.on && r.asked > 10 && r.waiting === 0 && r.hold === null), rows); }
  console.log('\n' + (fail ? '✖ ' + fail + ' FAILURES / ' + pass + ' passed' : '✓ ALL ' + pass + ' CLIP-LOAD CHECKS PASS')); process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('✖ THE SUITE THREW: ' + (e && e.stack || e)); process.exit(1); });
setTimeout(() => { console.log('✖ THE SUITE HUNG'); process.exit(1); }, 170000).unref();
