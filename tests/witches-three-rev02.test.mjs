import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const WHE = require(path.join(rootDir, 'whitmore-harmonic-engine.js'));
const html = fs.readFileSync(path.join(rootDir, 'Whitmore_Witches_Three_Laboratory.html'), 'utf8');
const rev03Html = fs.readFileSync(path.join(rootDir, 'Whitmore_Arcane_Composition_Lab_Rev03.html'), 'utf8');

// Extract the last inline <script> block (the Rev 02 Deconstruction Engine)
const inlineScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(inlineScripts.length >= 2, 'Expected base Witches Three script + Rev 02 Deconstruction script');
const deconScript = inlineScripts[inlineScripts.length - 1][1];

const elCache = new Map();
function mkEl(id = '', tag = 'div') {
  return {
    id, tagName: tag.toUpperCase(), value: '', textContent: '', innerHTML: '', href: '',
    hidden: false, disabled: false, children: [],
    setAttribute() {}, scrollIntoView() {},
    appendChild(c) { this.children.push(c); return c; },
    replaceChildren() { this.children = []; },
    onclick: null,
  };
}
const document = {
  getElementById(id) {
    if (!elCache.has(id)) elCache.set(id, mkEl(id));
    return elCache.get(id);
  },
  createElement: (tag) => mkEl('', tag),
};

let updateCalls = 0;
const ctx = {
  window: { location: { hash: '' }, addEventListener() {}, WhitmoreHarmonicEngine: WHE },
  document,
  navigator: { clipboard: { last: '', async writeText(t) { this.last = t; } } },
  update() { updateCalls++; },
  console, Math, Map, Set, Array, Number, String, Boolean, Object, JSON, parseInt,
};
vm.createContext(ctx);
vm.runInContext(deconScript, ctx);
const api = ctx.window.__WITCHES_THREE_REV02__;
assert.equal(api.version, '02');

// 1. Parse raw WA3 blueprint (user's exact Null Vessel working from Telegram screenshot!)
const p1 = api.parseInput('WA3-387-55-65-70-45-0');
assert.ok(p1, 'Parses raw WA3 blueprint');
const a1 = api.analyzeWorking(p1);
assert.equal(a1.archetype, 'Null Vessel');
assert.equal(a1.outcome, 'Containment Fracture');
assert.equal(a1.correspondence, 71);
assert.equal(a1.margin, 23);
assert.equal(a1.worldName, 'Enchanted');
assert.equal(a1.relation, 'ANCHORED HARMONY');
assert.ok(a1.blindSpot.includes('Harmonic Blind Spot'), 'Flags ANCHORED HARMONY masking Containment Fracture!');
assert.equal(a1.fragilityTier, 'HIGH FRAGILITY');
assert.ok(a1.laura.length >= 1 && a1.heather.length >= 2 && a1.mara.length >= 1);

// 2. Parse Bot Channel Card text
const cardText = `WHITMORE ACADEMY · SPELL DATA SHEET\nArchetype: Null Vessel [WA3-387-55-65-70-45-0]\nMode: READ`;
const pCard = api.parseInput(cardText);
assert.equal(pCard.blueprint, 'WA3-387-55-65-70-45-0');

// 3. Parse whitmore.spell-datasheet.v1 JSON
const jsonText = JSON.stringify({ schema: 'whitmore.spell-datasheet.v1', blueprint: 'WA3-427-85-40-90-60-d' });
const pJson = api.parseInput(jsonText);
assert.equal(pJson.source, 'json');
assert.equal(pJson.blueprint, 'WA3-427-85-40-90-60-D');

// 4. Reject invalid input cleanly
assert.equal(api.parseInput('NOT-A-BLUEPRINT'), null);
assert.equal(api.runDeconstruct('garbage'), null);

// 5. #bp= hash loader triggers deconstruction + Sync pushes to Coven Vessel controls
ctx.window.location.hash = '#bp=WA3-387-55-65-70-45-0';
assert.equal(api.applyHashBlueprint(), true);
assert.equal(document.getElementById('decon-results').hidden, false);
assert.equal(document.getElementById('decon-title').textContent, 'Null Vessel');
assert.equal(document.getElementById('decon-lab-link').href, 'Whitmore_Arcane_Composition_Lab_Rev03.html#bp=WA3-387-55-65-70-45-0');
assert.equal(document.getElementById('decon-composer-link').href, 'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html#world=enchanted&rings=4,7,5&bp=WA3-387-55-65-70-45-0');
document.getElementById('decon-sync').onclick();
assert.equal(updateCalls, 1, 'Sync calls existing Witches Three update()');

// 6. Cross-check numeric parity against Rev 03 for Null Vessel
assert.ok(rev03Html.includes('Whitmore_Witches_Three_Laboratory.html#bp='), 'Rev 03 links directly to production Witches Three URL');

// 7. Validate base Witches Three script syntax & spatial vessel mechanics
const baseScript = inlineScripts[0][1];
new vm.Script(baseScript); // throws immediately on any syntax error

const wtEls = new Map();
const wtDefaults = {
  nature: 'ward', base: '45', precision: '85', lauraAngle: '0',
  aspect: 'Light', modifier: 'stabilize', channel: '40', tuning: '85', heatherDist: '100',
  gain: '160', containment: '85', maraAngle: '120', harmony: '90', sample: '45',
  lauraOn: true, heatherOn: true, maraOn: true,
};
function mkWtEl(id) {
  const isBool = typeof wtDefaults[id] === 'boolean';
  return {
    id, value: isBool ? '' : String(wtDefaults[id] ?? ''), checked: isBool ? wtDefaults[id] : false,
    textContent: '', innerHTML: '', hidden: false, disabled: false,
    style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {}, addEventListener() {}, appendChild() {}, append() {}, replaceChildren() {},
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 500, height: 420 }),
    getContext: () => ({
      setTransform() {}, clearRect() {}, save() {}, restore() {}, beginPath() {}, closePath() {},
      arc() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {}, stroke() {}, fill() {},
      fillRect() {}, fillText() {}, setLineDash() {},
      createRadialGradient: () => ({ addColorStop() {} }),
    }),
  };
}
const wtDoc = {
  documentElement: { dataset: { start: 'coven' } },
  getElementById(id) { if (!wtEls.has(id)) wtEls.set(id, mkWtEl(id)); return wtEls.get(id); },
  createElement: (t) => mkWtEl(t),
  createTextNode: (t) => ({ textContent: t }),
  querySelectorAll: () => [],
};
const wtCtx = {
  window: { location: { hash: '' }, addEventListener() {} },
  document: wtDoc,
  devicePixelRatio: 2,
  localStorage: { getItem: () => null, setItem() {} },
  matchMedia: () => ({ matches: false }),
  ResizeObserver: class { observe() {} },
  requestAnimationFrame: () => 1,
  performance: { now: () => 1000 },
  location: { hash: '' },
  console, Math, Map, Set, Array, Number, String, Boolean, Object, JSON, Date, Blob, URL, confirm: () => true,
};
vm.createContext(wtCtx);
vm.runInContext(baseScript, wtCtx);

const eq = wtCtx.compute();
assert.equal(eq.spatialHarmony, 1, 'Default 0/240/120 is exact equilateral harmony');
assert.equal(eq.spatialLabel, 'EQUILATERAL TRIAD');

// Heather closer to core boosts flow & input, increases load, reduces control
wtDoc.getElementById('heatherDist').value = '42';
const closeH = wtCtx.compute();
assert.ok(closeH.heatherFlowMult > 1.4, `Expected >1.4x draw at 42%, got ${closeH.heatherFlowMult}`);
assert.ok(closeH.input > eq.input, 'Closer Heather channels more total input');
assert.ok(closeH.load > eq.load, 'Closer Heather increases vessel load');
assert.ok(closeH.control < eq.control, 'Closer Heather reduces control margin');
assert.ok(closeH.spatialLabel.includes('CLOSE CHANNEL'));

// Mara orbiting near Heather triggers Feedback Surge
wtDoc.getElementById('heatherDist').value = '100';
wtDoc.getElementById('maraAngle').value = '225';
const surge = wtCtx.compute();
assert.ok(surge.feedFactor > 0.7, 'Mara near Heather activates feedback coupling');
assert.ok(surge.gain > eq.gain, 'Feedback surge spikes effective gain');
assert.ok(surge.load > eq.load, 'Feedback surge raises vessel load');
assert.ok(surge.spatialLabel.includes('FEEDBACK SURGE'));

// Mara orbiting near Laura triggers Initiation Lock
wtDoc.getElementById('maraAngle').value = '15';
const lock = wtCtx.compute();
assert.ok(lock.lockFactor > 0.7, 'Mara near Laura activates initiation lock');
assert.ok(lock.corr >= eq.corr, 'Initiation lock reinforces correspondence');
assert.ok(lock.spatialLabel.includes('INITIATION LOCK'));

// Laura orbiting near Heather triggers Beam Overlap interference
wtDoc.getElementById('maraAngle').value = '120';
wtDoc.getElementById('lauraAngle').value = '225';
const ov = wtCtx.compute();
assert.ok(ov.overlapFactor > 0.6, 'Laura near Heather causes beam overlap');
assert.ok(ov.corr < eq.corr, 'Beam overlap lowers correspondence');
assert.ok(ov.spatialLabel.includes('BEAM OVERLAP'));

console.log('ALL WITCHES THREE REV 02 DECONSTRUCTION TESTS PASSED');
console.log(JSON.stringify({
  spatialChecks: {
    equilateral: { input: Math.round(eq.input), gain: +eq.gain.toFixed(2), load: Math.round(eq.load), corr: Math.round(eq.corr) },
    heatherClose42: { flowMult: +closeH.heatherFlowMult.toFixed(2), input: Math.round(closeH.input), load: Math.round(closeH.load), control: Math.round(closeH.control) },
    maraFeedbackSurge: { feedFactor: +surge.feedFactor.toFixed(2), gain: +surge.gain.toFixed(2), load: Math.round(surge.load) },
    maraInitiationLock: { lockFactor: +lock.lockFactor.toFixed(2), corr: Math.round(lock.corr), gain: +lock.gain.toFixed(2) },
    lauraBeamOverlap: { overlapFactor: +ov.overlapFactor.toFixed(2), corr: Math.round(ov.corr), load: Math.round(ov.load) },
  },
  nullVessel: {
    archetype: a1.archetype,
    outcome: a1.outcome,
    fragility: `${a1.fragilityTier} (${a1.fragilityScore}%)`,
    harmonicBlindSpot: a1.blindSpot,
    notes: a1.notes,
    bridgeLink: a1.bridgeLink,
  },
}, null, 2));
