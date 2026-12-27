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
const html = fs.readFileSync(path.join(rootDir, 'Whitmore_Threshold_Anomaly_Lab_Rev05.html'), 'utf8');

// 0. Zero unintended external dependencies (allow official Telegram SDK + local nav & engine only) & zero shadowBlur
const extUrls = (html.match(/https?:\/\/[^\s"'`<>]+/g) || []).filter((u) => u !== 'https://telegram.org/js/telegram-web-app.js');
assert.equal(extUrls.length, 0, `Unexpected external URLs: ${extUrls}`);
const extTags = (html.match(/<(?:script[^>]+src|link[^>]+href|img[^>]+src)="([^"]+)"/gi) || [])
  .filter((t) => !t.includes('telegram-web-app.js') && !t.includes('laboratory-navigation.css') && !t.includes('laboratory-navigation.js') && !t.includes('whitmore-harmonic-engine.js'));
assert.equal(extTags.length, 0, `Unexpected external tags: ${extTags}`);
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
assert.ok(!/\.shadowBlur\b/.test(script), 'Zero shadowBlur property usage');

const elCache = new Map();
function mkCtx() {
  return {
    setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
    beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, clip() {},
    stroke() {}, fill() {}, fillRect() {}, strokeRect() {}, fillText() {}, setLineDash() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }),
  };
}
function mkEl(id = '', tag = 'div') {
  const listeners = new Map();
  return {
    id, tagName: tag.toUpperCase(), value: '', textContent: '', innerHTML: '', href: '',
    hidden: false, disabled: false, dataset: {}, children: [],
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, setPointerCapture() {},
    appendChild(c) { this.children.push(c); return c; }, replaceChildren() { this.children = []; },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 400 }),
    getContext: () => mkCtx(),
    addEventListener(t, fn) { const a = listeners.get(t) || []; a.push(fn); listeners.set(t, a); },
    emit(t, ev) { for (const fn of (listeners.get(t) || [])) fn(ev); },
    onclick: null, oninput: null,
  };
}
const document = {
  hidden: false,
  body: mkEl('body', 'body'),
  getElementById(id) { if (!elCache.has(id)) elCache.set(id, mkEl(id, id === 'vessel' ? 'canvas' : 'div')); return elCache.get(id); },
  createElement: (t) => mkEl('', t),
  querySelectorAll: () => [],
  addEventListener() {},
};
const ctx = {
  window: { location: { hash: '' }, devicePixelRatio: 2, addEventListener() {}, WhitmoreHarmonicEngine: WHE },
  document,
  localStorage: { getItem: () => null, setItem() {} },
  navigator: { clipboard: { last: '', async writeText(t) { this.last = t; } } },
  matchMedia: () => ({ matches: false }),
  performance: { now: () => 1000 },
  requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  console, Math, Map, Set, Array, Number, String, Boolean, Object, JSON, Date, Blob, URL, parseInt, confirm: () => true,
};
vm.createContext(ctx);
vm.runInContext(script, ctx);

const api = ctx.window.__THRESHOLD_ANOMALY_REV05__;
assert.equal(api.version, '05');

// 1. Exhaustive Threshold mode sweep (5 destinations x 4 anchors x 4 architectures)
const outcomes = new Set();
for (let d = 0; d < 5; d++) {
  for (const anch of ['sig', 'tri', 'mem', 'none']) {
    for (let a = 0; a < 4; a++) {
      api.state.mode = 'threshold';
      api.state.destIdx = d;
      api.state.anchor = anch;
      api.state.archIdx = a;
      api.state.intensity = 65;
      api.state.containment = 70;
      api.state.activeBp = null;
      const ev = api.evaluate();
      for (const k of ['demand', 'stability', 'risk', 'confidence']) {
        assert.ok(Number.isFinite(ev[k]) && ev[k] >= 0 && ev[k] <= 100, `${k} out of range: ${ev[k]}`);
      }
      outcomes.add(ev.outcome);
    }
  }
}
assert.ok(outcomes.has('Threshold Stable'), 'Includes stable crossings');
assert.ok(outcomes.has('Unanchored Drift'), 'Includes unanchored drift');
assert.ok(outcomes.has('Abyssal Bleed') || outcomes.has('Void Containment Breach'), 'Unknown coordinates escalate to anomaly');

// 2. Architectural tradeoffs: Spherical vessel safer than Triangular seal, higher demand
api.state.mode = 'threshold'; api.state.destIdx = 3; api.state.anchor = 'sig'; api.state.intensity = 65; api.state.containment = 60;
api.state.archIdx = 1; // Triangular seal
const tri = api.evaluate();
api.state.archIdx = 3; // Spherical vessel
const sph = api.evaluate();
assert.ok(tri.demand < sph.demand, 'Triangular seal uses less energy than Spherical vessel');
assert.ok(sph.stability > tri.stability && sph.risk < tri.risk, 'Spherical vessel provides stronger containment & lower risk');

// 3. Restricted Anomaly Study: Abyss collapses confidence sharply vs Void high risk
api.state.mode = 'anomaly'; api.state.intensity = 50; api.state.containment = 70; api.state.archIdx = 0;
api.state.phenom = 'abyss';
const abyssEv = api.evaluate();
api.state.phenom = 'void';
const voidEv = api.evaluate();
assert.ok(abyssEv.confidence < voidEv.confidence, 'Abyss drops theoretical confidence below Void');
assert.ok(voidEv.risk > abyssEv.risk, 'Void carries higher direct anomaly risk than Abyss');

// 4. WA3 blueprint bridge (Null Vessel WA3-387 escalates to Void!)
api.state.mode = 'threshold';
const applied = api.applyBlueprint('WA3-387-55-65-70-45-0');
assert.ok(applied && applied.hasVoid, 'Null Vessel detected as Void-laced');
assert.equal(api.state.destIdx, 4, 'Void blueprint escalates destination to Unknown coordinates');
const nullEv = api.evaluate();
assert.equal(nullEv.outcome, 'Void Containment Breach');
assert.equal(document.getElementById('link-lab').href, 'Whitmore_Arcane_Composition_Lab_Rev03.html#bp=WA3-387-55-65-70-45-0');
assert.equal(document.getElementById('link-witches').href, 'Whitmore_Witches_Three_Laboratory.html#bp=WA3-387-55-65-70-45-0');
assert.equal(document.getElementById('link-composer').href, 'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html#world=enchanted&rings=4,7,5&bp=WA3-387-55-65-70-45-0');

// 5. Containment Dossier & Register recording
const dossier = api.buildDossier(nullEv);
assert.equal(dossier.json.schema, 'whitmore.containment-dossier.v1');
assert.ok(dossier.card.includes('CONTAINMENT DOSSIER [REV 05]'));
assert.ok(dossier.prompt.includes('presence is not equivalent to understanding'));
document.getElementById('record-btn').onclick();
assert.equal(api.getRecordCount(), 1);

// 6. Incoming #bp= hash loader
ctx.window.location.hash = '#bp=WA3-387-55-65-70-45-0';
assert.equal(api.applyIncomingHash(), true);

// 7. Three sculptural preview dials (CW/CCW spin + warp + glow) do NOT change evaluate() readings!
const beforeEval = JSON.stringify(api.evaluate());
const vessel = document.getElementById('vessel');
// vw=640, vh=400, s=136, center=(320, 204)
// Outer dial (r ~ 1.31*s = 178) CW drag
vessel.emit('pointerdown', { pointerId: 1, clientX: 320, clientY: 204 - 178 });
vessel.emit('pointermove', { pointerId: 1, clientX: 320 + 178, clientY: 204 });
vessel.emit('pointerup', { pointerId: 1, clientX: 320 + 178, clientY: 204 });
assert.ok(api.sculpt.angles[0] > 1.0, `Outer dial spun CW: ${api.sculpt.angles[0]}`);
assert.equal(api.sculpt.glow[0], 1, 'Outer dial lit up rune ring');

// Middle dial (r ~ 1.0*s = 136) CCW drag
vessel.emit('pointerdown', { pointerId: 2, clientX: 320, clientY: 204 - 136 });
vessel.emit('pointermove', { pointerId: 2, clientX: 320 - 136, clientY: 204 });
vessel.emit('pointerup', { pointerId: 2, clientX: 320 - 136, clientY: 204 });
assert.ok(api.sculpt.angles[1] < -1.0 && api.sculpt.warp[1] < 0, `Middle dial warped CCW: ${api.sculpt.warp[1]}`);

// Inner dial (r ~ 0.6*s = 82) CW drag
vessel.emit('pointerdown', { pointerId: 3, clientX: 320, clientY: 204 - 82 });
vessel.emit('pointermove', { pointerId: 3, clientX: 320 + 82, clientY: 204 });
vessel.emit('pointerup', { pointerId: 3, clientX: 320 + 82, clientY: 204 });
assert.ok(api.sculpt.angles[2] > 1.0 && api.sculpt.warp[2] > 0, `Inner dial wound spiral CW: ${api.sculpt.warp[2]}`);

const afterEval = JSON.stringify(api.evaluate());
assert.equal(afterEval, beforeEval, 'Sculptural dials must NEVER alter measurement readouts!');

// Reset clears dials back to 0
document.getElementById('reset-btn').onclick();
assert.deepEqual([...api.sculpt.angles], [0, 0, 0]);
assert.deepEqual([...api.sculpt.warp], [0, 0, 0]);

console.log('ALL THRESHOLD & ANOMALY LAB REV 05 TESTS PASSED');
console.log(JSON.stringify({
  thresholdOutcomes: [...outcomes],
  abyssVsVoid: { abyss: { risk: abyssEv.risk, conf: abyssEv.confidence }, void: { risk: voidEv.risk, conf: voidEv.confidence } },
  nullVesselEscalation: { outcome: nullEv.outcome, risk: nullEv.risk, stability: nullEv.stability, conf: nullEv.confidence },
}, null, 2));
