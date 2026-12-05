#!/usr/bin/env node
/* Inlines the canonical rules engine (src/engine.js) into index.html between the
   <!-- ENGINE:START --> / <!-- ENGINE:END --> markers. Run after every engine change:
     node src/build.js
   The engine's Node-only `module.exports` guard is harmless in the browser. */
const fs = require('fs');
const path = require('path');

const root   = path.join(__dirname, '..');
const engine = fs.readFileSync(path.join(__dirname, 'engine.js'), 'utf8').replace(/\s+$/, '');
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const START = '<!-- ENGINE:START';
const END   = '<!-- ENGINE:END -->';
const sIdx = html.indexOf(START);
const eIdx = html.indexOf(END);
if (sIdx < 0 || eIdx < 0) { console.error('build: ENGINE markers not found in index.html'); process.exit(1); }

const sEnd = html.indexOf('-->', sIdx) + 3;                 // end of the START comment
const block = `\n<script>\n${engine}\n</script>\n`;
html = html.slice(0, sEnd) + block + html.slice(eIdx);
// HALL-CARDS-1 stage 0 — the shared deck rules (src/deckrules.js) are inlined the same way, between their own markers.
const deckrules = fs.readFileSync(path.join(__dirname, 'deckrules.js'), 'utf8').replace(/\s+$/, '');
const DSTART = '<!-- DECKRULES:START';
const DEND   = '<!-- DECKRULES:END -->';
const dS = html.indexOf(DSTART), dE = html.indexOf(DEND);
if (dS < 0 || dE < 0) { console.error('build: DECKRULES markers not found in index.html'); process.exit(1); }
const dSEnd = html.indexOf('-->', dS) + 3;
html = html.slice(0, dSEnd) + `\n<script>\n${deckrules}\n</script>\n` + html.slice(dE);
fs.writeFileSync(htmlPath, html);

console.log(`build: inlined ${engine.split('\n').length} lines of engine.js and ${deckrules.split('\n').length} lines of deckrules.js into index.html`);
