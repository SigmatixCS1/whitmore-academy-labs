import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const rev09Html = fs.readFileSync(path.join(rootDir, 'Reliqua_The_Composer_Expanded_Harmonics_Rev09.html'), 'utf8');
const rev08Html = fs.readFileSync(path.join(rootDir, 'Reliqua_The_Composer_Harmonic_Palettes_Rev05.html'), 'utf8');

function extractScript(html) {
  const m = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(m.length, 1, 'Expected exactly one inline script');
  return m[0][1];
}

function createMockEnv({ reducedMotion = false, withTelegram = false } = {}) {
  let now = 1000;
  let nextTimerId = 1;
  const timers = new Map();
  let nextRaf = 1;
  const rafs = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const canvasListeners = new Map();
  const oscLog = [];
  const disconnectLog = [];
  let shadowBlurWrites = 0;
  let noteDomWrites = 0;
  let relationDomWrites = 0;
  let acSuspend = 0;
  let acResume = 0;

  function mkCtx() {
    let sb = 0;
    return {
      setTransform() {}, clearRect() {}, save() {}, restore() {}, translate() {},
      rotate() {}, beginPath() {}, arc() {}, stroke() {}, fill() {}, moveTo() {},
      lineTo() {}, closePath() {}, drawImage() {},
      createRadialGradient() { return { addColorStop() {} }; },
      get shadowBlur() { return sb; },
      set shadowBlur(v) { sb = v; if (v > 0) shadowBlurWrites++; },
      strokeStyle: '', fillStyle: '', shadowColor: '', lineWidth: 1,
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
      clientWidth: 360,
      width: 360,
      height: 360,
      get textContent() { return _text; },
      set textContent(v) {
        _text = String(v);
        if (id === 'notes') noteDomWrites++;
        if (id === 'relation') relationDomWrites++;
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
      emit(type, ev) {
        for (const fn of (el._listeners?.get(type) || [])) fn(ev);
      },
      onclick: null,
      onpointerdown: null,
      onpointermove: null,
      onpointerup: null,
      onpointercancel: null,
      onlostpointercapture: null,
    };
    return el;
  }

  const els = {
    dial: mkEl('canvas', 'dial'),
    sound: mkEl('button', 'sound'),
    modes: mkEl('div', 'modes'),
    notes: mkEl('div', 'notes'),
    relation: mkEl('div', 'relation'),
  };

  class MockNode {
    constructor(kind) { this.kind = kind; }
    connect() { return this; }
    disconnect() { disconnectLog.push(this.kind); }
  }

  class MockAudioContext {
    constructor() {
      this.sampleRate = 48000;
      this.currentTime = 0;
      this.destination = new MockNode('dest');
      this.state = 'running';
    }
    createBuffer(ch, len, sr) {
      const chans = Array.from({ length: ch }, () => new Float32Array(len));
      return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: (i) => chans[i] };
    }
    createConvolver() { return Object.assign(new MockNode('convolver'), { buffer: null }); }
    createDynamicsCompressor() {
      return Object.assign(new MockNode('comp'), {
        threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
        attack: { value: 0 }, release: { value: 0 },
      });
    }
    createGain() {
      return Object.assign(new MockNode('gain'), {
        gain: {
          value: 1,
          setValueAtTime() {}, exponentialRampToValueAtTime() {},
          setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {},
        },
      });
    }
    createBiquadFilter() {
      return Object.assign(new MockNode('filter'), {
        type: 'lowpass',
        Q: { setValueAtTime() {} },
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} },
      });
    }
    createStereoPanner() {
      return Object.assign(new MockNode('panner'), { pan: { setValueAtTime() {} } });
    }
    createOscillator() {
      const osc = Object.assign(new MockNode('osc'), {
        type: 'sine',
        frequency: { value: 440, setValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; } },
        detune: { setValueAtTime() {} },
        onended: null,
        start(t) { osc.startTime = t; },
        stop(t) { osc.stopTime = t; },
      });
      oscLog.push(osc);
      return osc;
    }
    async resume() { acResume++; this.state = 'running'; }
    async suspend() { acSuspend++; this.state = 'suspended'; }
  }

  const document = {
    hidden: false,
    documentElement: { style: { setProperty() {} } },
    getElementById: (id) => els[id] || mkEl('div', id),
    createElement: (tag) => mkEl(tag),
    createTextNode: (txt) => ({ textContent: txt }),
    addEventListener(type, fn) {
      const arr = docListeners.get(type) || [];
      arr.push(fn);
      docListeners.set(type, arr);
    },
    emit(type, ev = {}) {
      for (const fn of (docListeners.get(type) || [])) fn(ev);
    },
  };

  const windowObj = {
    AudioContext: MockAudioContext,
    devicePixelRatio: 2,
    addEventListener(type, fn) {
      const arr = winListeners.get(type) || [];
      arr.push(fn);
      winListeners.set(type, arr);
    },
    emit(type, ev = {}) {
      for (const fn of (winListeners.get(type) || [])) fn(ev);
    },
  };
  if (withTelegram) {
    windowObj.Telegram = {
      WebApp: { HapticFeedback: { impactOccurred() {} } },
    };
  }

  const ctx = {
    window: windowObj,
    document,
    console,
    Math, Map, Set, Array, Number, String, Promise, Error, Float32Array,
    performance: { now: () => now },
    devicePixelRatio: 2,
    AudioContext: MockAudioContext,
    matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame(cb) { const id = nextRaf++; rafs.set(id, cb); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout(cb, ms) { const id = nextTimerId++; timers.set(id, { cb, at: now + ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
  };

  vm.createContext(ctx);

  function advanceTime(ms) {
    const target = now + ms;
    while (true) {
      let bestId = null, bestAt = Infinity;
      for (const [id, t] of timers.entries()) {
        if (t.at <= target && t.at < bestAt) { bestAt = t.at; bestId = id; }
      }
      if (bestId === null) break;
      const t = timers.get(bestId);
      timers.delete(bestId);
      now = t.at;
      t.cb();
    }
    now = target;
  }

  function stepFrames(count = 1, dt = 16) {
    for (let k = 0; k < count; k++) {
      now += dt;
      const cur = [...rafs.values()];
      rafs.clear();
      cur.forEach((cb) => cb(now));
    }
  }

  function finishAllOscs() {
    for (const o of oscLog) {
      if (typeof o.onended === 'function') {
        const fn = o.onended;
        o.onended = null;
        fn();
      }
    }
  }

  const ptr = (id, vx, vy) => ({ pointerId: id, clientX: vx + 170, clientY: vy + 170 });

  return {
    els, document, windowObj, ctx, timers, oscLog, disconnectLog,
    advanceTime, stepFrames, finishAllOscs, ptr,
    getStats: () => ({
      shadowBlurWrites, noteDomWrites, relationDomWrites,
      acSuspend, acResume, timerCount: timers.size,
      oscCount: oscLog.length, disconnectCount: disconnectLog.length,
    }),
    resetCounters: () => { shadowBlurWrites = 0; noteDomWrites = 0; relationDomWrites = 0; },
  };
}

// =====================================================================
// RUN REV 009 REGRESSION SUITE
// =====================================================================
const env = createMockEnv({ withTelegram: true });
vm.runInContext(extractScript(rev09Html), env.ctx);
const api = env.windowObj.__COMPOSER_REV09__;
assert.ok(api, 'Rev 009 exposes __COMPOSER_REV09__ bridge');
assert.equal(api.version, '009');

// 1. Unique scales across all 6 palettes
const scaleKeys = api.core.palettes.map((p) => p.scale.join(','));
assert.equal(new Set(scaleKeys).size, 6, 'All 6 palettes must have distinct interval sets');
assert.equal(env.els.modes.children.length, 6, 'Should render 6 palette buttons');

// 2. EventBridge pub/sub
const eventsSeen = [];
const unsub = api.bus.on('articulate:harp', (e) => eventsSeen.push(e.offset));
await env.els.sound.onclick();
assert.equal(api.audio.on, true);
assert.equal(env.els.sound.getAttribute('aria-pressed'), 'true');
assert.ok(api.audio.compressor, 'Master DynamicsCompressorNode must be wired');
assert.ok(api.audio.convolver, 'Convolution reverb bus must be wired');

// 3. Harp short tap & sustained arpeggio
const dotPos = (i) => {
  const r = [132, 96, 60][i];
  const a = api.core.angles[i];
  return { x: Math.sin(a) * r, y: -Math.cos(a) * r };
};
env.finishAllOscs();
env.oscLog.length = 0;
let d2 = dotPos(2);
env.els.dial.emit('pointerdown', env.ptr(1, d2.x, d2.y));
assert.equal(api.articulations.timers.size, 1);
env.advanceTime(100); // release before hold threshold
env.els.dial.emit('pointerup', env.ptr(1, d2.x, d2.y));
assert.equal(api.articulations.timers.size, 0, 'Short harp tap must clear timer');
assert.deepEqual(eventsSeen, [0], 'Short harp tap plays exactly one note');

// Hold inner harp dot -> ascending/descending arpeggio
eventsSeen.length = 0;
env.els.dial.emit('pointerdown', env.ptr(2, d2.x, d2.y));
env.advanceTime(270 + 170 * 7); // Celestial harpHold=270, harpStep=170
assert.deepEqual(eventsSeen, [0, 1, 2, 3, 4, 3, 2, 1, 0], 'Harp follows ascending/descending cycle');
unsub();

// 4. Simultaneous multitouch: Outer Strum + Middle Chime while Harp runs
let d0 = dotPos(0), d1 = dotPos(1);
env.els.dial.emit('pointerdown', env.ptr(3, d0.x, d0.y));
env.els.dial.emit('pointerdown', env.ptr(4, d1.x, d1.y));
assert.equal(api.articulations.timers.size, 3, 'All 3 rings can hold simultaneously');

// Switching palette mid-hold preserves timer & swaps space IR
api.core.setPalette(2); // Ember
assert.equal(api.core.palette.id, 'ember');
assert.equal(api.articulations.timers.size, 3, 'Active holds continue smoothly across palette switch');
env.els.dial.emit('pointerup', env.ptr(2, d2.x, d2.y));
env.els.dial.emit('pointerup', env.ptr(3, d0.x, d0.y));
env.els.dial.emit('pointerup', env.ptr(4, d1.x, d1.y));
assert.equal(api.articulations.timers.size, 0, 'Releasing all 3 rings clears all timers');

// 5. Hold & slide colored dot glides live to the new pitch (and keeps hold active!)
const glideFreqs = [];
const unsubGlide = api.bus.on('articulate:harp', (e) => glideFreqs.push(e.freq));
const startDotFreq = api.core.freq(2);
env.els.dial.emit('pointerdown', env.ptr(5, d2.x, d2.y));
assert.equal(api.articulations.timers.size, 1);
env.advanceTime(60);
env.els.dial.emit('pointermove', env.ptr(5, d2.x + 25, d2.y + 8));
assert.equal(api.articulations.timers.size, 1, 'Sliding a held dot keeps playback timer active');
env.advanceTime(60);
env.els.dial.emit('pointermove', env.ptr(5, d2.x + 48, d2.y + 22));
assert.ok(Math.abs(api.core.vel[2]) > 0, 'Timestamp-based angular velocity computed');
assert.ok(glideFreqs.length >= 2, 'Glide triggered immediate new harp note on pitch change');
assert.ok(glideFreqs[glideFreqs.length - 1] !== startDotFreq, 'Glide plays the newly selected pitch');
// Confirm arpeggio continues smoothly at the NEW pitch while still held
const countBeforeContinue = glideFreqs.length;
env.advanceTime(api.core.palette.rhythm.harpStep * 2);
assert.ok(glideFreqs.length > countBeforeContinue, 'Arpeggio continues at new key while held');
env.els.dial.emit('pointerup', env.ptr(5, d2.x + 48, d2.y + 22));
assert.equal(api.articulations.timers.size, 0, 'Releasing after glide stops timer cleanly');
unsubGlide();

// Tapping ANY pitch position away from the dot instantly snaps the dot there & plays it (all 3 rings)
for (const [ring, r] of [[0, 132], [1, 96], [2, 60]]) {
  api.core.angles[ring] = 8 * (Math.PI * 2 / 10); // start at step 8
  const targetStep = 2;
  const targetClock = targetStep * (Math.PI * 2 / 10);
  const tx = Math.sin(targetClock) * r;
  const ty = -Math.cos(targetClock) * r;
  const jumpedEvents = [];
  const unsubJump = api.bus.on('ring:tune', (e) => { if (e.fromJump) jumpedEvents.push(e.step); });
  env.els.dial.emit('pointerdown', env.ptr(50 + ring, tx, ty));
  assert.equal(api.core.indexOf(ring), targetStep, `Ring ${ring} instantly snaps from step 8 to step 2`);
  assert.deepEqual(jumpedEvents, [targetStep], `Ring ${ring} emits ring:tune with fromJump`);
  assert.equal(api.articulations.timers.size, 1, `Ring ${ring} starts playback immediately at jumped step`);
  env.els.dial.emit('pointerup', env.ptr(50 + ring, tx, ty));
  assert.equal(api.articulations.timers.size, 0, `Ring ${ring} stops cleanly on release`);
  unsubJump();
}
// Reset rings to step 0 before subsequent tests
api.core.angles = [0, 0, 0];
api.core.vel = [0, 0, 0];

// Verify outer Strum & middle Chime also glide smoothly while held
const chimeEvents = [];
const unsubChime = api.bus.on('articulate:chime', (e) => chimeEvents.push(e.angle));
const md = dotPos(1);
env.els.dial.emit('pointerdown', env.ptr(7, md.x, md.y));
env.advanceTime(100);
env.els.dial.emit('pointermove', env.ptr(7, md.x + 58, md.y + 18));
assert.ok(chimeEvents.length >= 2, 'Middle Chime glides live to new pitch when moved while held');
assert.equal(api.articulations.timers.size, 1, 'Chime hold timer stays active during glide');
env.els.dial.emit('pointerup', env.ptr(7, md.x + 58, md.y + 18));
assert.equal(api.articulations.timers.size, 0);
unsubChime();

const strumEvents = [];
const unsubStrum = api.bus.on('articulate:strum', (e) => strumEvents.push(e.angle));
const sd = dotPos(0);
env.els.dial.emit('pointerdown', env.ptr(8, sd.x, sd.y));
env.advanceTime(180);
env.els.dial.emit('pointermove', env.ptr(8, sd.x + 82, sd.y + 28));
assert.ok(strumEvents.length >= 2, 'Outer Strum glides live to new chord when moved while held');
assert.equal(api.articulations.timers.size, 1, 'Strum hold timer stays active during glide');
env.els.dial.emit('pointerup', env.ptr(8, sd.x + 82, sd.y + 28));
assert.equal(api.articulations.timers.size, 0);
unsubStrum();

// 6. All 6 palettes x 10 steps valid frequencies & note names
for (let p = 0; p < 6; p++) {
  api.core.setPalette(p);
  for (let s = 0; s < 10; s++) {
    api.core.angles[2] = s * (Math.PI * 2 / 10);
    const hz = api.core.freq(2);
    assert.ok(Number.isFinite(hz) && hz > 40 && hz < 3000);
    assert.match(api.core.noteName(2), /^[A-G][♯♭]?\d$/);
  }
}

// 7. Resonance Core drone convergence + release + voice/particle bounds
api.core.setPalette(0);
api.core.angles = [0, 0, 0];
env.els.dial.emit('pointerdown', env.ptr(10, 0, 0));
assert.ok(api.audio.drone, 'Core hold starts continuous convergence drone');
env.stepFrames(10, 20);
assert.ok(api.core.charge > 0.1, 'Core charge rises during hold');
env.els.dial.emit('pointerup', env.ptr(10, 0, 0));
assert.equal(api.audio.drone, null, 'Core release stops drone');
assert.equal(api.core.charge, 0);
assert.ok(api.resonance.particles.length <= 320);

// 8. Node teardown & bounded voices under extended stress
for (let k = 0; k < 40; k++) {
  api.articulations.playStrum(1, k % 2 === 1);
  api.articulations.playChime(1, k % 3 === 0);
  api.articulations.playHarp(k % 5, 1);
}
assert.ok(api.audio.activeVoices <= api.audio.maxVoices, 'Voices capped <= maxVoices');
env.finishAllOscs();
assert.equal(api.audio.activeVoices, 0, 'All active voices released cleanly onended');
assert.ok(env.disconnectLog.length > 0, 'Audio nodes disconnected after voice completion');

// 9. Mute, background, blur, pagehide, pointercancel cleanup
env.els.dial.emit('pointerdown', env.ptr(20, dotPos(2).x, dotPos(2).y));
assert.equal(api.articulations.timers.size, 1);
await env.els.sound.onclick(); // mute
assert.equal(api.audio.on, false);
assert.equal(api.articulations.timers.size, 0, 'Mute clears active timers');
await env.els.sound.onclick(); // unmute

env.els.dial.emit('pointerdown', env.ptr(21, dotPos(2).x, dotPos(2).y));
env.document.hidden = true;
env.document.emit('visibilitychange');
await Promise.resolve();
assert.equal(api.articulations.timers.size, 0, 'Background clears timers');
assert.equal(api.getActivePointerCount(), 0);
env.document.hidden = false;
env.document.emit('visibilitychange');
await Promise.resolve();
assert.equal(api.articulations.timers.size, 0, 'Resume does NOT restart timers');

env.els.dial.emit('pointerdown', env.ptr(22, dotPos(2).x, dotPos(2).y));
env.windowObj.emit('blur');
assert.equal(api.articulations.timers.size, 0, 'Blur clears timers');

env.els.dial.emit('pointerdown', env.ptr(23, dotPos(2).x, dotPos(2).y));
env.els.dial.emit('pointercancel', env.ptr(23, dotPos(2).x, dotPos(2).y));
assert.equal(api.articulations.timers.size, 0, 'pointercancel clears timers');

// 10. Keyboard interaction check
api.core.angles = [0, 0, 0];
api.core.vel = [0, 0, 0];
env.windowObj.emit('keydown', { key: 'e', target: env.els.dial, preventDefault() {} });
assert.equal(api.core.indexOf(0), 1, 'Key E tunes outer ring up 1 step');
env.windowObj.emit('keydown', { key: 'ArrowRight', target: env.els.dial, preventDefault() {} });
assert.equal(api.core.mode, 1, 'ArrowRight switches palette');
env.windowObj.emit('keydown', { key: ' ', target: env.els.dial, preventDefault() {} });
assert.ok(api.core.corePointerId === -1, 'Space starts core convergence');
env.windowObj.emit('keyup', { key: ' ' });
assert.equal(api.core.corePointerId, null, 'Space keyup manifests');

// 11. Idle rendering efficiency comparison vs Rev 008
env.stepFrames(5, 16);
env.resetCounters();
env.stepFrames(60, 16); // 60 idle frames
const rev09Idle = env.getStats();
assert.equal(rev09Idle.shadowBlurWrites, 0, 'Rev 009 eliminates per-frame shadowBlur');
assert.equal(rev09Idle.noteDomWrites, 0, 'Rev 009 caches #notes DOM text on idle frames');

const env08 = createMockEnv();
vm.runInContext(extractScript(rev08Html), env08.ctx);
env08.stepFrames(5, 16);
env08.resetCounters();
env08.stepFrames(60, 16);
const rev08Idle = env08.getStats();

// 12. Reduced-motion mode
const envRm = createMockEnv({ reducedMotion: true });
vm.runInContext(extractScript(rev09Html), envRm.ctx);
assert.equal(envRm.windowObj.__COMPOSER_REV09__.resonance.reducedMotion, true, 'Respects prefers-reduced-motion');
envRm.windowObj.__COMPOSER_REV09__.articulations.releaseCore();
assert.equal(envRm.windowObj.__COMPOSER_REV09__.resonance.particles.length, 48, 'Reduced motion emits fewer particles');

// 13. Platform v0.3.0 integration check (7 apps, selectors, Telegram SDK, nav)
const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'manifest.json'), 'utf8'));
assert.equal(manifest.version, '0.3.0', 'Platform manifest version must be 0.3.0');
assert.equal(manifest.applications.length, 7, 'Platform manifest must list all 7 applications');
const expectedPaths = manifest.applications.map((a) => a.path);
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Rev04.html'), 'Rev 004 preserved');
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Harmonic_Palettes_Rev05.html'), 'Rev 008 preserved');
assert.ok(expectedPaths.includes('Reliqua_The_Composer_Expanded_Harmonics_Rev09.html'), 'Rev 009 added');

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

console.log('ALL 13 REVISION 009 & PLATFORM v0.3.0 REGRESSION TESTS PASSED');
console.log(JSON.stringify({
  idle60Frames: {
    rev08: { shadowBlurWrites: rev08Idle.shadowBlurWrites, noteDomWrites: rev08Idle.noteDomWrites },
    rev09: { shadowBlurWrites: rev09Idle.shadowBlurWrites, noteDomWrites: rev09Idle.noteDomWrites },
  },
}, null, 2));
