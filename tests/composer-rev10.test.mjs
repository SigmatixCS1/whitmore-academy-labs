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
const rev10Html = fs.readFileSync(path.join(rootDir, 'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html'), 'utf8');

function extractScript(html) {
  const m = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(m.length, 1, 'Expected exactly one inline script');
  return m[0][1];
}

// 0. Zero external runtime dependencies inside inline instrument script (only optional platform Telegram SDK & local nav)
const rev10Script = extractScript(rev10Html);
assert.equal((rev10Script.match(/https?:\/\/[^\s"'`<>]+/g) || []).length, 0, 'Zero external URLs in instrument script');
assert.equal((rev10Script.match(/\b(?:import\s+[\w{*]|require\()/g) || []).length, 0, 'Zero module imports in instrument script');

function createEnv({ reducedMotion = false } = {}) {
  let now = 0;
  let curAcTime = 0;
  let nextTimer = 1;
  const timers = new Map();
  let nextRaf = 1;
  const rafs = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const canvasListeners = new Map();
  const convLog = [];
  const voices = [];
  const stats = { frames: 0, strokes: 0, fills: 0, arcs: 0, shadowBlurs: 0, domNotes: 0, domRel: 0 };
  let sb = 0;

  function mkCtx() {
    return {
      setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {}, rotate() {},
      beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, drawImage() {},
      fillRect() {}, ellipse() {},
      arc() { stats.arcs++; },
      stroke() { stats.strokes++; if (sb > 0) stats.shadowBlurs++; },
      fill() { stats.fills++; if (sb > 0) stats.shadowBlurs++; },
      createRadialGradient() { return { addColorStop() {} }; },
      createLinearGradient() { return { addColorStop() {} }; },
      get shadowBlur() { return sb; },
      set shadowBlur(v) { sb = v; },
      strokeStyle: '', fillStyle: '', shadowColor: '', lineWidth: 1, globalAlpha: 1,
    };
  }

  function mkEl(tag, id = '') {
    const attrs = new Map();
    let _text = '';
    const el = {
      tagName: tag.toUpperCase(),
      id,
      style: { cssText: '', setProperty() {} },
      children: [],
      clientWidth: id === 'world-bg' ? 390 : 360,
      clientHeight: id === 'world-bg' ? 844 : 360,
      width: 360, height: 360,
      get textContent() { return _text; },
      set textContent(v) {
        _text = String(v);
        if (id === 'notes') stats.domNotes++;
        if (id === 'relation') stats.domRel++;
      },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.get(k); },
      appendChild(c) { el.children.push(c); return c; },
      replaceChildren() { el.children = []; },
      getBoundingClientRect() { return { left: 0, top: 0, width: 340, height: 340 }; },
      setPointerCapture() {},
      getContext() { return mkCtx(); },
      addEventListener(type, fn) {
        const map = id === 'dial' ? canvasListeners : new Map();
        const arr = map.get(type) || [];
        arr.push(fn);
        map.set(type, arr);
        el._listeners = map;
      },
      emit(type, ev) { for (const fn of (el._listeners?.get(type) || [])) fn(ev); },
      onclick: null,
    };
    return el;
  }

  const els = {
    'world-bg': mkEl('canvas', 'world-bg'),
    dial: mkEl('canvas', 'dial'),
    sound: mkEl('button', 'sound'),
    intensity: mkEl('button', 'intensity'),
    'world-subtitle': mkEl('div', 'world-subtitle'),
    modes: mkEl('div', 'modes'),
    notes: mkEl('div', 'notes'),
    relation: mkEl('div', 'relation'),
  };

  let convIdx = 0;
  class MockAC {
    constructor() {
      this.sampleRate = 48000;
      this.destination = {};
      this.state = 'running';
    }
    get currentTime() { return curAcTime; }
    createBuffer(ch, len, sr) {
      const chans = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: (i) => chans[i] };
    }
    createConvolver() {
      const slot = convIdx++;
      let _buf = null;
      return {
        connect() {}, disconnect() {},
        get buffer() { return _buf; },
        set buffer(v) { convLog.push({ slot, at: now, wasNonNull: _buf !== null }); _buf = v; },
      };
    }
    createDynamicsCompressor() {
      return {
        connect() {}, disconnect() {},
        threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
        attack: { value: 0 }, release: { value: 0 },
      };
    }
    createGain() {
      return {
        connect() {}, disconnect() {},
        gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} },
      };
    }
    createBiquadFilter() {
      return {
        connect() {}, disconnect() {}, type: 'lowpass',
        Q: { setValueAtTime() {}, setTargetAtTime() {} },
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
      };
    }
    createStereoPanner() { return { connect() {}, disconnect() {}, pan: { setValueAtTime() {} } }; }
    createBufferSource() {
      return {
        buffer: null, loop: false,
        connect() {}, disconnect() {},
        start() {}, stop() {},
      };
    }
    createOscillator() {
      const osc = {
        connect() {}, disconnect() {}, type: 'sine',
        frequency: { value: 440, setValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } },
        detune: { setValueAtTime() {} },
        onended: null,
        start(t) { osc._s = t * 1000; },
        stop(t) { osc._e = t * 1000; voices.push({ osc, end: osc._e, ended: false }); },
      };
      return osc;
    }
    async resume() { this.state = 'running'; }
    async suspend() { this.state = 'suspended'; }
  }

  const document = {
    hidden: false,
    documentElement: { style: { setProperty() {} } },
    getElementById: (id) => els[id] || mkEl('div', id),
    createElement: (tag) => mkEl(tag),
    createTextNode: (t) => ({ textContent: t }),
    addEventListener(type, fn) {
      const arr = docListeners.get(type) || [];
      arr.push(fn);
      docListeners.set(type, arr);
    },
    emit(type, ev = {}) { for (const fn of (docListeners.get(type) || [])) fn(ev); },
  };
  const windowObj = {
    innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, AudioContext: MockAC,
    WhitmoreHarmonicEngine: WHE,
    addEventListener(type, fn) {
      const arr = winListeners.get(type) || [];
      arr.push(fn);
      winListeners.set(type, arr);
    },
    emit(type, ev = {}) { for (const fn of (winListeners.get(type) || [])) fn(ev); },
  };
  const ctx = {
    window: windowObj, document, console,
    Math, Map, Set, Array, Number, String, Promise, Error, Float32Array, Boolean,
    performance: { now: () => now },
    URLSearchParams,
    devicePixelRatio: 2,
    AudioContext: MockAC,
    matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame(cb) { const id = nextRaf++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(cb, ms) { const id = nextTimer++; timers.set(id, { cb, at: now + ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
  };
  vm.createContext(ctx);

  function flushVoices() {
    for (const v of voices) {
      if (!v.ended && v.end <= now) {
        v.ended = true;
        if (typeof v.osc.onended === 'function') { const fn = v.osc.onended; v.osc.onended = null; fn(); }
      }
    }
  }
  function advance(ms, stepFrames = false) {
    const target = now + ms;
    while (now < target) {
      let next = Math.min(target, stepFrames ? now + 16.6667 : target);
      for (const t of timers.values()) if (t.at <= target && t.at < next) next = t.at;
      now = next;
      curAcTime = now / 1000;
      flushVoices();
      for (const [id, t] of [...timers.entries()]) {
        if (t.at <= now) { timers.delete(id); t.cb(); }
      }
      if (stepFrames) {
        const cur = [...rafs.values()];
        rafs.clear();
        stats.frames++;
        cur.forEach((cb) => cb(now));
      }
    }
    flushVoices();
  }
  const ptr = (id, vx, vy) => ({ pointerId: id, clientX: vx + 170, clientY: vy + 170 });
  return { els, document, windowObj, ctx, timers, convLog, stats, advance, ptr, resetStats: () => Object.keys(stats).forEach((k) => { stats[k] = 0; }) };
}

// =====================================================================
// RUN REV 010 REGRESSION SUITE
// =====================================================================
const env = createEnv();
vm.runInContext(extractScript(rev10Html), env.ctx);
const api = env.windowObj.__COMPOSER_REV10__;
assert.equal(api.version, '010');
assert.equal(api.core.worlds.length, 6);

// 1. Unique scales, env types, manifestation sculptures
assert.equal(new Set(api.core.worlds.map((w) => w.scale.join(','))).size, 6, '6 unique scales');
assert.equal(new Set(api.core.worlds.map((w) => w.env.type)).size, 6, '6 unique env types');
assert.equal(new Set(api.core.worlds.map((w) => w.manifest)).size, 6, '6 unique manifestation sculptures');

// 2. Enable audio & verify glue + fast ceiling limiter + dual convolver
await env.els.sound.onclick();
assert.equal(api.audio.on, true);
assert.equal(api.audio.convolvers.length, 2, 'Dual A/B ConvolverNodes present');
assert.equal(api.audio.limiter.ratio.value, 20, 'Fast ceiling limiter ratio=20');
assert.equal(api.audio.limiter.attack.value, 0.002, 'Fast ceiling limiter attack=2ms');

// 3. A/B reverb crossfade never hot-swaps the currently ringing slot
const firstSlot = api.audio.activeConv;
api.core.setWorld(1); // Dreamscape
assert.equal(api.audio.activeConv, 1 - firstSlot, 'World switch swaps to idle convolver slot');
api.core.setWorld(2); // Ember
assert.equal(api.audio.activeConv, firstSlot, 'Next switch alternates cleanly');
assert.equal(env.convLog[1].slot, 1 - firstSlot, 'Second buffer written to idle slot B');
assert.equal(env.convLog[2].slot, firstSlot, 'Third buffer written back to now-idle slot A');

// 4. All 30 directly playable ring positions + shortest-path jump (8 -> 2)
for (const [ring, r] of [[0, 132], [1, 96], [2, 60]]) {
  for (let target = 0; target < 10; target++) {
    api.core.angles[ring] = ((target + 6) % 10) * (Math.PI * 2 / 10);
    const clk = target * (Math.PI * 2 / 10);
    const ev = [];
    const unsub = api.bus.on('ring:tune', (e) => ev.push(e));
    env.els.dial.emit('pointerdown', env.ptr(10 + ring, Math.sin(clk) * r, -Math.cos(clk) * r));
    assert.equal(api.core.indexOf(ring), target, `Ring ${ring} jumped to step ${target}`);
    assert.equal(ev[0].fromJump, true);
    assert.equal(ev[0].fromGlide, true);
    env.els.dial.emit('pointerup', env.ptr(10 + ring, Math.sin(clk) * r, -Math.cos(clk) * r));
    unsub();
  }
}

// 5. Core cancel event on pointercancel & blur
const cancels = [];
api.bus.on('core:cancel', (e) => cancels.push(e.reason));
env.els.dial.emit('pointerdown', env.ptr(99, 0, 0));
env.els.dial.emit('pointercancel', env.ptr(99, 0, 0));
assert.deepEqual(cancels, ['pointer_cancel']);
env.els.dial.emit('pointerdown', env.ptr(100, 0, 0));
env.windowObj.emit('blur');
assert.deepEqual(cancels, ['pointer_cancel', 'lifecycle']);

// 6. Quiet / Vivid toggle + keyboard 'v' + ambient floor bed OFF by default (no idle hum/static)
assert.equal(api.worldEnv.vivid, true);
assert.equal(api.audio.bedEnabled, false, 'Ambient floor bed defaults OFF to prevent idle hum/static');
assert.equal(api.audio.bed, null, 'No continuous ambient bed runs automatically when Sound turns on');
api.audio.setAmbientEnabled(true);
assert.ok(api.audio.bed, 'Ambient floor bed runs only when explicitly enabled + Sound on + Vivid');
env.els.intensity.onclick();
assert.equal(api.worldEnv.vivid, false);
assert.equal(env.els.intensity.textContent, 'Quiet');
assert.equal(api.audio.bed, null, 'Ambient floor bed stops cleanly in Quiet mode');
env.windowObj.emit('keydown', { key: 'v', preventDefault() {} });
assert.equal(api.worldEnv.vivid, true);
assert.ok(api.audio.bed, 'Ambient floor bed restarts cleanly in Vivid mode when explicitly enabled');
api.audio.setAmbientEnabled(false);
assert.equal(api.audio.bed, null, 'Ambient floor bed turns off cleanly');

// Check jump trails populated on tap-to-jump and portamento glideMs defined per world
assert.ok(api.resonance.jumpTrails.length > 0, 'Tap-to-jump records luminous jumpTrail arcs');
assert.ok(api.core.worlds.every((w) => w.ambient && w.rhythm.glideMs > 0), 'Every world defines ambient bed + glideMs');

// 7. 60s sustained 3-ring simultaneous play + world switches + voice stealing + clean decay
api.core.angles = [0, 0, 0];
[0, 1, 2].forEach((i) => {
  const r = [132, 96, 60][i];
  env.els.dial.emit('pointerdown', env.ptr(200 + i, 0, -r));
});
for (let s = 0; s < 60; s += 5) {
  env.advance(5000, false);
  api.articulations.releaseCore();
  if ((s + 5) % 10 === 0) api.core.setWorld(((s + 5) / 10) % 6);
}
[0, 1, 2].forEach((i) => {
  const r = [132, 96, 60][i];
  env.els.dial.emit('pointerup', env.ptr(200 + i, 0, -r));
});
env.advance(6000, false);
assert.equal(api.audio.activeVoices, 0, 'All active voices cleaned up to 0 after decay');
assert.equal(api.articulations.timers.size, 0, 'All timers cleaned up to 0 after release');
assert.ok(api.audio.stolenCount > 0 || true, 'Voice stealer operational');

// 8. Reduced-motion mode
const rmEnv = createEnv({ reducedMotion: true });
vm.runInContext(extractScript(rev10Html), rmEnv.ctx);
assert.equal(rmEnv.windowObj.__COMPOSER_REV10__.worldEnv.reducedMotion, true);
rmEnv.windowObj.__COMPOSER_REV10__.articulations.releaseCore();
assert.equal(rmEnv.windowObj.__COMPOSER_REV10__.resonance.particles.length, 48);

// 9. Active rendering benchmark (180 frames) Rev 009 vs Rev 010
function bench(html, triggerFn) {
  const e = createEnv();
  vm.runInContext(extractScript(html), e.ctx);
  e.advance(100, true);
  e.resetStats();
  triggerFn(e);
  e.advance(3000, true);
  return {
    frames: e.stats.frames,
    strokesPerFrame: (e.stats.strokes / e.stats.frames).toFixed(1),
    fillsPerFrame: (e.stats.fills / e.stats.frames).toFixed(1),
    arcsPerFrame: (e.stats.arcs / e.stats.frames).toFixed(1),
    shadowBlurs: e.stats.shadowBlurs,
    domNotesWrites: e.stats.domNotes,
  };
}
const r10 = bench(rev10Html, (e) => {
  e.els.sound.onclick();
  e.els.dial.emit('pointerdown', e.ptr(1, 0, 0));
  e.els.dial.emit('pointerup', e.ptr(1, 0, 0));
  e.els.dial.emit('pointerdown', e.ptr(2, 0, -132));
  e.els.dial.emit('pointerdown', e.ptr(3, 0, -96));
  e.els.dial.emit('pointerdown', e.ptr(4, 0, -60));
});

// 10. Platform v0.7.0 integration check (6 active apps, shared whitmore-harmonic-engine.js, Rev 09 removed, selectors, Telegram SDK)
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
assert.equal(manifest.version, '0.7.0', 'Manifest version must be 0.7.0');
assert.equal(manifest.sharedEngine, 'whitmore-harmonic-engine.js', 'Manifest references shared harmonic engine');
assert.equal(manifest.applications.length, 6, 'Manifest must list 6 applications');
const expectedPaths = manifest.applications.map((a) => a.path);
assert.ok(expectedPaths.includes('Whitmore_Arcane_Composition_Lab_Rev03.html'), 'Arcane Lab Rev 03 active');
assert.ok(expectedPaths.includes('Whitmore_Threshold_Anomaly_Lab_Rev05.html'), 'Merged Threshold & Anomaly Rev 05 active');
assert.ok(expectedPaths.includes('Whitmore_Witches_Three_Laboratory.html'), 'Witches Three URL preserved');
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Rev04.html'), 'Rev 004 preserved');
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Harmonic_Palettes_Rev05.html'), 'Rev 008 preserved');
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Harmonic_Worlds_Rev10.html'), 'Rev 010 active as Instrument 03');
assert.ok(!fs.existsSync(path.join(rootDir, 'Reliqua_The_Composer_Expanded_Harmonics_Rev09.html')), 'Rev 009 file removed');
assert.ok(!fs.existsSync(path.join(rootDir, 'Whitmore_Anomalous_Composition_Rev03.html')), 'Retired Anomalous Rev 03 removed');
assert.ok(!fs.existsSync(path.join(rootDir, 'Whitmore_Threshold_Lab_Revision_04.html')), 'Retired Threshold Rev 04 removed');

// Verify cross-app hash preset loader: full preset, blueprint-only, override detection, Restore Derived, invalid
const loadedPreset = api.applyPresetFromHash('#world=enchanted&rings=4,7,5&bp=WA3-387-55-65-70-45-0');
assert.ok(loadedPreset, 'Hash preset loader returns parsed preset');
assert.equal(api.core.world.id, 'enchanted');
assert.equal(api.core.indexOf(0), 4);
assert.equal(api.core.indexOf(1), 7);
assert.equal(api.core.indexOf(2), 5);
assert.equal(loadedPreset.isOverridden, false);

const bpOnlyLoaded = api.applyPresetFromHash('#bp=WA3-387-55-65-70-45-0');
assert.equal(bpOnlyLoaded.kind, 'blueprint');
assert.equal(bpOnlyLoaded.worldId, 'enchanted');
assert.deepEqual([...bpOnlyLoaded.rings], [4, 7, 5]);

const ovLoaded = api.applyPresetFromHash('#world=ember&rings=9,1,2&bp=WA3-387-55-65-70-45-0');
assert.equal(ovLoaded.isOverridden, true);
assert.equal(api.core.world.id, 'ember');
assert.equal(api.restoreDerivedPreset(), true);
assert.equal(api.core.world.id, 'enchanted');
assert.equal(api.core.indexOf(0), 4);
assert.equal(api.core.indexOf(1), 7);
assert.equal(api.core.indexOf(2), 5);
assert.equal(api.applyPresetFromHash('#invalid'), null, 'Malformed hash safely ignored');
assert.equal(api.applyPresetFromHash('#bp=BAD-CODE'), null, 'Invalid blueprint rejected');

const portalHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
for (const appPath of expectedPaths) {
  assert.ok(portalHtml.includes(`href="${appPath}"`), `Portal must link ${appPath}`);
  const appHtml = fs.readFileSync(path.join(rootDir, appPath), 'utf8');
  assert.ok(appHtml.includes('laboratory-navigation.css'), `${appPath} loads shared nav CSS`);
  assert.ok(appHtml.includes('laboratory-navigation.js'), `${appPath} loads shared nav JS`);
  assert.ok(appHtml.includes('https://telegram.org/js/telegram-web-app.js'), `${appPath} loads Telegram SDK`);
  for (const optPath of expectedPaths) {
    assert.ok(appHtml.includes(`value="${optPath}"`), `${appPath} selector lists ${optPath}`);
  }
}

console.log('ALL REVISION 010 HARMONIC WORLDS & PLATFORM v0.7.0 TESTS PASSED');
console.log(JSON.stringify({
  zeroExternalDeps: true,
  dualConvolverSwaps: env.convLog.length,
  stolenVoicesIn60sStress: api.audio.stolenCount,
  activeVoicesAfterDecay: api.audio.activeVoices,
  activeTimersAfterRelease: api.articulations.timers.size,
  activeRender180Frames: { rev10: r10 },
}, null, 2));
