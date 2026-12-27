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
const html = fs.readFileSync(path.join(rootDir, 'Whitmore_Arcane_Composition_Lab_Rev03.html'), 'utf8');

// 0. Zero unintended external dependencies (allow official Telegram SDK + local shared navigation & engine only)
const extUrls = (html.match(/https?:\/\/[^\s"'`<>]+/g) || []).filter((u) => u !== 'https://telegram.org/js/telegram-web-app.js');
assert.equal(extUrls.length, 0, `Unexpected external URLs: ${extUrls}`);
const extTags = (html.match(/<(?:script[^>]+src|link[^>]+href|img[^>]+src)="([^"]+)"/gi) || [])
  .filter((t) => !t.includes('telegram-web-app.js') && !t.includes('laboratory-navigation.css') && !t.includes('laboratory-navigation.js') && !t.includes('whitmore-harmonic-engine.js'));
assert.equal(extTags.length, 0, `Unexpected external tags: ${extTags}`);

const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];

function mkCtx() {
  return {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, drawImage() {},
    fillRect() {}, ellipse() {}, arc() {}, stroke() {}, fill() {}, fillText() {},
    createRadialGradient() { return { addColorStop() {} }; },
    strokeStyle: '', fillStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '', textBaseline: '',
  };
}

const elCache = new Map();
function mkEl(id = '', tag = 'div') {
  const listeners = new Map();
  const el = {
    id, tagName: tag.toUpperCase(), value: '', textContent: '', innerHTML: '', hidden: false,
    checked: false, disabled: false, clientWidth: 380, clientHeight: 380, width: 380, height: 380,
    dataset: {}, children: [],
    style: {},
    classList: { toggle() {} },
    setAttribute() {}, getAttribute() { return ''; },
    appendChild(c) { el.children.push(c); return c; },
    replaceChildren() { el.children = []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 340, height: 340 }; },
    setPointerCapture() {},
    getContext() { return mkCtx(); },
    addEventListener(t, fn) { const a = listeners.get(t) || []; a.push(fn); listeners.set(t, a); },
    emit(t, ev) { for (const fn of (listeners.get(t) || [])) fn(ev); },
    onclick: null,
  };
  return el;
}

const document = {
  hidden: false,
  body: mkEl('body', 'body'),
  getElementById(id) {
    if (!elCache.has(id)) elCache.set(id, mkEl(id, id === 'dial' || id === 'world-bg' ? 'canvas' : 'div'));
    return elCache.get(id);
  },
  createElement: (tag) => mkEl('', tag),
  querySelectorAll: () => [],
  addEventListener() {},
};

const rafs = [];
const ctx = {
  window: { innerWidth: 1280, innerHeight: 800, devicePixelRatio: 2, addEventListener() {}, WhitmoreHarmonicEngine: WHE },
  document,
  localStorage: { getItem: () => null, setItem() {} },
  navigator: { clipboard: { lastText: '', async writeText(t) { this.lastText = t; } } },
  console, Math, Map, Set, Array, Number, String, Boolean, Object, JSON, Date, Blob, URL, parseInt,
  performance: { now: () => 1000 },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame(cb) { rafs.push(cb); return rafs.length; },
  cancelAnimationFrame() {},
  setTimeout: () => 1, clearTimeout() {},
  confirm: () => true,
};
ctx.window.document = document;
vm.createContext(ctx);
vm.runInContext(script, ctx);

const api = ctx.window.__ARCANE_LAB_REV03__;
assert.equal(api.version, '03');

// 1. Exhaustive 8 x 10 x 10 = 800 combination sweep
const seenOutcomes = new Set();
const seenKinds = new Set();
for (let p = 0; p < 8; p++) {
  for (let b = 0; b < 10; b++) {
    for (let a = 0; a < 10; a++) {
      api.engine.indices = [p, b, a];
      const ev = api.engine.evaluate();
      for (const m of [...ev.group1, ...ev.group2]) {
        assert.ok(Number.isFinite(m.value) && m.value >= 0 && m.value <= 100, `Metric out of range: ${m.label}=${m.value}`);
      }
      assert.ok(ev.archetype.length > 3);
      seenOutcomes.add(ev.outcome);
      seenKinds.add(ev.blendKind);
    }
  }
}
assert.ok(seenKinds.size >= 8, `Expected rich interaction variety, got ${[...seenKinds]}`);
assert.ok(seenOutcomes.size >= 4, `Expected multiple outcome modes, got ${[...seenOutcomes]}`);

// 2. Key aspect interaction rules
api.engine.indices = [0, 3, 2]; // Fire + Air + Triangular Pulse
assert.equal(api.engine.evaluate().blendKind, 'CATALYSIS');
api.engine.indices = [1, 5, 0]; // Water + Lightning
assert.equal(api.engine.evaluate().blendKind, 'CONDUCTION');
api.engine.indices = [3, 2, 4]; // Earth + Water
assert.equal(api.engine.evaluate().blendKind, 'SYNERGY');
api.engine.indices = [5, 7, 0]; // Light + Shadow
assert.equal(api.engine.evaluate().blendKind, 'CONTRAST');
api.engine.indices = [7, 6, 9]; // Void + Light
assert.equal(api.engine.evaluate().blendKind, 'NULLIFICATION');
api.engine.indices = [0, 1, 0]; // Fire + Fire
assert.equal(api.engine.evaluate().blendKind, 'FOCUSED PURITY');

// 3. Architectural specialization tradeoffs (Spherical Ward beats Triangular Pulse on margin; Triangular Pulse beats on magnitude)
api.engine.indices = [0, 0, 2]; // Tri Pulse
const tri = api.engine.evaluate();
api.engine.indices = [0, 0, 6]; // Sph Ward
const sph = api.engine.evaluate();
assert.ok(tri.magnitude > sph.magnitude, 'Triangular Pulse projects more magnitude than Spherical Ward');
assert.ok(sph.margin > tri.margin, 'Spherical Ward provides greater containment margin than Triangular Pulse');

// 4. Complexity vs. Persistence inverse tradeoff
api.engine.indices = [1, 0, 5]; // Water + Pure + Lattice Anchor
api.engine.mods = { delay: false, conditional: false, bound: false, recursive: false };
const simplePersist = api.engine.evaluate().persistence;
api.engine.mods = { delay: true, conditional: true, bound: false, recursive: false };
const stagedPersist = api.engine.evaluate().persistence;
assert.ok(stagedPersist < simplePersist, 'Added conditional/delay stages reduce persistence duration');

// 5. Blueprint encode/decode round-trip
api.engine.indices = [4, 2, 7];
api.engine.params = { intensity: 85, containment: 40, precision: 90, scale: 60 };
api.engine.mods = { delay: true, conditional: false, bound: true, recursive: true };
const bp = api.engine.encodeBlueprint();
api.engine.indices = [0, 0, 0];
api.engine.params = { intensity: 10, containment: 10, precision: 10, scale: 10 };
api.engine.mods = { delay: false, conditional: false, bound: false, recursive: false };
assert.equal(api.engine.decodeBlueprint(bp), true);
assert.deepEqual([...api.engine.indices], [4, 2, 7]);
assert.deepEqual({ ...api.engine.params }, { intensity: 85, containment: 40, precision: 90, scale: 60 });
assert.deepEqual({ ...api.engine.mods }, { delay: true, conditional: false, bound: true, recursive: true });
assert.equal(api.engine.decodeBlueprint('BAD-CODE'), false);

// 6. Tap-to-jump + jump trail + Read/Release mode toggle
api.engine.angles = [0, 0, 0];
api.engine.indices = [0, 0, 0];
const dial = document.getElementById('dial');
dial.emit('pointerdown', { pointerId: 1, clientX: 170, clientY: 170 + 132 }); // bottom of outer ring (Lightning=4)
assert.equal(api.engine.indices[0], 4, 'Outer ring jumps instantly to bottom aspect (Lightning)');
assert.equal(api.view.jumpTrails.length, 1, 'Jump emits luminous jumpTrail arc');
dial.emit('pointerup', { pointerId: 1, clientX: 170, clientY: 170 + 132 });

api.engine.setPhase('release');
assert.equal(api.engine.phase, 'release');
api.engine.setPhase('read');
assert.equal(api.engine.phase, 'read');

// 7. Record, verify no shadowBlur in render loop
document.getElementById('record-btn').onclick();
assert.equal(api.getRecordCount(), 1);
assert.ok(!script.includes('shadowBlur'), 'Zero shadowBlur usage in Rev 03');

// 8. Harmonic Worlds Rev 010 translation across all 800 combinations
const validWorlds = new Set(['celestial', 'dreamscape', 'ember', 'oceanic', 'enchanted', 'lunar']);
const seenWorlds = new Set();
const seenRelations = new Set();
for (let p = 0; p < 8; p++) {
  for (let b = 0; b < 10; b++) {
    for (let a = 0; a < 10; a++) {
      api.engine.indices = [p, b, a];
      const h = api.translator.translate(api.engine);
      assert.ok(validWorlds.has(h.worldId), `Invalid worldId: ${h.worldId}`);
      assert.equal(h.rings.length, 3);
      for (const s of h.rings) assert.ok(Number.isInteger(s) && s >= 0 && s <= 9, `Ring out of bounds: ${s}`);
      assert.equal(h.notes.length, 3);
      for (const n of h.notes) {
        assert.match(n.note, /^[A-G][b#]?\d$/, `Bad note name: ${n.note}`);
        assert.ok(Number.isFinite(n.freq) && n.freq > 20 && n.freq < 20000, `Bad freq: ${n.freq}`);
      }
      assert.ok(h.bridgeLink.startsWith('Reliqua_The_Composer_Harmonic_Worlds_Rev10.html#world='));
      seenWorlds.add(h.worldId);
      seenRelations.add(h.relationship);
    }
  }
}
assert.equal(seenWorlds.size, 6, 'All 6 Harmonic Worlds are reachable from spell aspects');
assert.ok(seenRelations.size >= 4, `Expected varied interval relations, got ${[...seenRelations]}`);

// 9. Exact aspect -> world spot checks
const expectWorld = { 0: 'ember', 1: 'oceanic', 2: 'celestial', 3: 'enchanted', 4: 'ember', 5: 'celestial', 6: 'dreamscape', 7: 'lunar' };
for (const [idx, wId] of Object.entries(expectWorld)) {
  api.engine.indices = [Number(idx), 0, 2];
  assert.equal(api.translator.translate(api.engine).worldId, wId);
}

// 10. Spell Data Sheet formatting & UI tabs
api.engine.indices = [2, 4, 2]; // Air + Lightning/Earth... check exact sheet consistency
api.engine.params = { intensity: 70, containment: 55, precision: 80, scale: 40 };
api.engine.mods = { delay: true, conditional: false, bound: false, recursive: false };
const sheet = api.buildDataSheet();
assert.equal(sheet.json.schema, 'whitmore.spell-datasheet.v1');
assert.equal(sheet.json.blueprint, api.engine.encodeBlueprint());
assert.ok(sheet.cardText.includes('WHITMORE ACADEMY · SPELL DATA SHEET'));
assert.ok(sheet.cardText.includes('HARMONIC WORLDS — EXPERIMENTAL NOTES'));
assert.ok(sheet.cardText.includes(sheet.json.harmonicTranslation.bridgeLink));

document.getElementById('sheet-toggle-btn').onclick();
assert.equal(document.getElementById('datasheet-box').hidden, false, 'Data Sheet panel opens');
assert.ok(document.getElementById('datasheet-pre').textContent.includes('WHITMORE ACADEMY'));
document.getElementById('sheet-tab-json').onclick();
const parsedPreview = JSON.parse(document.getElementById('datasheet-pre').textContent);
assert.equal(parsedPreview.schema, 'whitmore.spell-datasheet.v1');

// 11. Telegram inline-button mode falls back honestly without calling sendData
let sendCalls = 0;
ctx.window.Telegram = {
  WebApp: {
    initDataUnsafe: { query_id: 'inline-123' },
    sendData() { sendCalls++; },
  },
};
document.getElementById('sheet-tab-card').onclick();
document.getElementById('send-bot-btn').onclick();
assert.equal(sendCalls, 0, 'Inline-button launch must NOT call sendData()');
assert.ok(ctx.navigator.clipboard.lastText.includes('WHITMORE ACADEMY · SPELL DATA SHEET'), 'Inline fallback copies channel card');
assert.ok(document.getElementById('bot-hint').textContent.toLowerCase().includes('inline'));

// 12. Telegram reply-keyboard mode sends compact <= 4 KB JSON payload
let sentPayload = '';
ctx.window.Telegram = {
  WebApp: {
    initDataUnsafe: {},
    sendData(p) { sendCalls++; sentPayload = p; },
  },
};
document.getElementById('send-bot-btn').onclick();
assert.equal(sendCalls, 1, 'Reply-keyboard launch calls sendData()');
assert.ok(sentPayload.length <= 4096, 'Payload stays within Telegram 4 KB limit');
assert.equal(JSON.parse(sentPayload).bp, api.engine.encodeBlueprint());

// 13. AI Reading Prompt tab (Effect Reading + Witches Three Deconstruction) + deep links
document.getElementById('sheet-tab-prompt').onclick();
assert.ok(document.getElementById('datasheet-pre').textContent.includes('TASK — EFFECT READING'));
assert.ok(document.getElementById('datasheet-pre').textContent.includes('Do NOT invent permanent'));
assert.equal(document.getElementById('prompt-subtabs').hidden, false);
document.getElementById('prompt-mode-deconstruct').onclick();
assert.ok(document.getElementById('datasheet-pre').textContent.includes('TASK — WITCHES THREE DECONSTRUCTION'));
assert.ok(document.getElementById('datasheet-pre').textContent.includes('LAURA (Initiation)'));
assert.ok(document.getElementById('datasheet-pre').textContent.includes('HEATHER (Channeling)'));
assert.ok(document.getElementById('datasheet-pre').textContent.includes('MARA (Amplification)'));
assert.ok(document.getElementById('open-composer-link').href.startsWith('Reliqua_The_Composer_Harmonic_Worlds_Rev10.html#world='));
assert.ok(document.getElementById('open-witches-link').href.startsWith('Whitmore_Witches_Three_Laboratory.html#bp=WA3-'));

// 14. Incoming #bp= hash loader restores exact working
ctx.window.location = { hash: '#bp=WA3-387-55-65-70-45-0' };
assert.equal(api.applyIncomingHash(), true);
assert.deepEqual([...api.engine.indices], [3, 8, 7]);

console.log('ALL ARCANE COMPOSITION LAB REV 03 TESTS PASSED');
console.log(JSON.stringify({
  combinationsTested: 800,
  blendKinds: [...seenKinds],
  outcomes: [...seenOutcomes],
  harmonicWorlds: [...seenWorlds],
  harmonicRelations: [...seenRelations],
  sampleBlueprint: bp,
  sampleBridgeLink: sheet.json.harmonicTranslation.bridgeLink,
  replyPayloadBytes: sentPayload.length,
}, null, 2));
