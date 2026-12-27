/* ============================================================================
 * Whitmore Academy — Unified Harmonic Translation & Blueprint Engine
 * Module: whitmore-harmonic-engine.js
 * Schema: whitmore.blueprint.v1 (compatible with legacy whitmore.spell-datasheet.v1)
 * Translation Version: 1.0.0
 *
 * Single authoritative, dependency-free implementation shared across:
 *   - Whitmore_Arcane_Composition_Lab_Rev03.html
 *   - Reliqua_The_Composer_Harmonic_Worlds_Rev10.html
 *   - Whitmore_Threshold_Anomaly_Lab_Rev05.html
 *   - Whitmore_Witches_Three_Laboratory.html
 *
 * All numerical measurements, aspect mappings, and harmonic notes are
 * illustrative experimental gameplay abstractions — NOT quantitative
 * Reliqua canon. Pleasing musical harmony never implies spell stability.
 * ========================================================================== */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.WhitmoreHarmonicEngine = api;
  }
}(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {
  'use strict';

  const SCHEMA_VERSION = 'whitmore.blueprint.v1';
  const LEGACY_DATASHEET_SCHEMA = 'whitmore.spell-datasheet.v1';
  const TRANSLATION_VERSION = '1.0.0';
  const FREQ_TOLERANCE_HZ = 0.1;
  const RING_COUNTS = Object.freeze([8, 10, 10]); // [primary, blend, architecture]
  const COMPOSER_STEPS = 10; // 0..9 per ring in Harmonic Worlds
  const RING_ROLES = Object.freeze(['Strum', 'Chime', 'Harp']);
  const NOTE_NAMES = Object.freeze(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']);

  const APP_PATHS = Object.freeze({
    arcaneLab: 'Whitmore_Arcane_Composition_Lab_Rev03.html',
    composer: 'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html',
    thresholdLab: 'Whitmore_Threshold_Anomaly_Lab_Rev05.html',
    witchesThree: 'Whitmore_Witches_Three_Laboratory.html',
  });

  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
  const round1 = (v) => Math.round(v * 10) / 10;

  // -------------------------------------------------------------------------
  // 1. Canonical Data Tables (preserved verbatim from Rev 03 / Rev 010)
  // -------------------------------------------------------------------------
  const PRIMARY_ASPECTS = Object.freeze([
    Object.freeze({ id: 'fire',      name: 'Fire',      adj: 'Thermal', noun: 'Ignition', hue: 22,  color: '#ffad5e', bg: '#130805', bgWash: 'rgba(235, 108, 42, 0.2)',  burden: 8,  volatility: 18, density: 4,  baseMag: 14, env: 'ember' }),
    Object.freeze({ id: 'water',     name: 'Water',     adj: 'Tidal',   noun: 'Current',  hue: 198, color: '#78d8ff', bg: '#050e14', bgWash: 'rgba(46, 178, 224, 0.18)', burden: 6,  volatility: 8,  density: 6,  baseMag: 6,  env: 'tide' }),
    Object.freeze({ id: 'air',       name: 'Air',       adj: 'Kinetic', noun: 'Gale',     hue: 162, color: '#aef4e0', bg: '#06110e', bgWash: 'rgba(110, 214, 186, 0.14)', burden: 5,  volatility: 14, density: 2,  baseMag: 8,  env: 'wind' }),
    Object.freeze({ id: 'earth',     name: 'Earth',     adj: 'Lithic',  noun: 'Bastion',  hue: 40,  color: '#c4b078', bg: '#100e09', bgWash: 'rgba(168, 138, 82, 0.16)', burden: 7,  volatility: 4,  density: 14, baseMag: 10, env: 'strata' }),
    Object.freeze({ id: 'lightning', name: 'Lightning', adj: 'Voltaic', noun: 'Arc',      hue: 256, color: '#c4b2ff', bg: '#0b0816', bgWash: 'rgba(146, 118, 255, 0.19)', burden: 15, volatility: 26, density: 3,  baseMag: 20, env: 'arc' }),
    Object.freeze({ id: 'light',     name: 'Light',     adj: 'Radiant', noun: 'Lumen',    hue: 48,  color: '#ffefb0', bg: '#12100a', bgWash: 'rgba(242, 218, 132, 0.15)', burden: 6,  volatility: 6,  density: 4,  baseMag: 9,  env: 'radiant' }),
    Object.freeze({ id: 'shadow',    name: 'Shadow',    adj: 'Umbral',  noun: 'Veil',     hue: 274, color: '#b49ee0', bg: '#090711', bgWash: 'rgba(130, 96, 184, 0.18)', burden: 9,  volatility: 11, density: 5,  baseMag: 7,  env: 'dusk' }),
    Object.freeze({ id: 'void',      name: 'Void',      adj: 'Null',    noun: 'Breach',   hue: 224, color: '#c4cad9', bg: '#050609', bgWash: 'rgba(130, 146, 180, 0.12)', burden: 28, volatility: 24, density: 16, baseMag: 18, env: 'void' }),
  ]);

  const BLEND_ASPECTS = Object.freeze([
    Object.freeze({ id: 'pure', name: 'Pure', hue: 42, color: '#dfcaa0' }),
    ...PRIMARY_ASPECTS,
    Object.freeze({ id: 'resonant', name: 'Resonant', hue: 300, color: '#e2a8ea' }),
  ]);

  const ARCHITECTURES = Object.freeze([
    Object.freeze({ id: 'six-cast',   name: 'Six-Ring · Cast',     shape: 'six', delivery: 'Cast',        corr: 4,  demand: 10, mag: 6,   contain: 6,  persist: 2,   tol: 4,   nature: 'force', vesselIdx: 0, label: 'Versatile balanced projection' }),
    Object.freeze({ id: 'six-staged', name: 'Six-Ring · Staged',   shape: 'six', delivery: 'Staged',      corr: 8,  demand: 18, mag: 10,  contain: 4,  persist: -16, tol: -8,  nature: 'bind',  vesselIdx: 0, label: 'Multi-stage trigger; shorter life' }),
    Object.freeze({ id: 'tri-pulse',  name: 'Triangular · Pulse',  shape: 'tri', delivery: 'Pulse',       corr: 2,  demand: 4,  mag: 16,  contain: -8, persist: -12, tol: 8,   nature: 'force', vesselIdx: 1, label: 'Fast focused lance; light containment' }),
    Object.freeze({ id: 'tri-touch',  name: 'Triangular · Touch',  shape: 'tri', delivery: 'Contact',     corr: 12, demand: -6, mag: 12,  contain: 10, persist: 8,   tol: 12,  nature: 'bind',  vesselIdx: 1, label: 'Direct contact; high efficiency' }),
    Object.freeze({ id: 'lat-field',  name: 'Lattice · Field',     shape: 'lat', delivery: 'Field',       corr: 6,  demand: 12, mag: -4,  contain: 8,  persist: 16,  tol: 2,   nature: 'illum', vesselIdx: 2, label: 'Distributed area; steady hold' }),
    Object.freeze({ id: 'lat-anchor', name: 'Lattice · Anchor',    shape: 'lat', delivery: 'Artifact',    corr: 10, demand: 14, mag: -6,  contain: 14, persist: 24,  tol: 6,   nature: 'bind',  vesselIdx: 2, label: 'Artifact-bound; long persistence' }),
    Object.freeze({ id: 'sph-ward',   name: 'Spherical · Ward',    shape: 'sph', delivery: 'Barrier',     corr: 8,  demand: 6,  mag: -10, contain: 24, persist: 14,  tol: 10,  nature: 'ward',  vesselIdx: 3, label: 'Maximum containment; low projection' }),
    Object.freeze({ id: 'sph-hold',   name: 'Spherical · Hold',    shape: 'sph', delivery: 'Dormant',     corr: 6,  demand: 10, mag: 2,   contain: 18, persist: 18,  tol: 4,   nature: 'ward',  vesselIdx: 3, label: 'Sealed dormant working awaiting trigger' }),
    Object.freeze({ id: 'spr-chan',   name: 'Spiral · Channel',    shape: 'spr', delivery: 'Stream',      corr: 0,  demand: 16, mag: 14,  contain: -10, persist: -6, tol: -10, nature: 'force', vesselIdx: 0, label: 'Continuous flow; narrow margin' }),
    Object.freeze({ id: 'nst-seal',   name: 'Nested · Seal',       shape: 'nst', delivery: 'Containment', corr: 10, demand: 22, mag: -4,  contain: 22, persist: 20,  tol: -6,  nature: 'bind',  vesselIdx: 3, label: 'Recursive shell; heavy vessel load' }),
  ]);

  const MODIFIERS = Object.freeze({
    delay:       Object.freeze({ label: 'Delay',       bit: 1, corr: 2,  access: 6,  load: 5,  tol: -4,  persist: -10, mag: 0,  backlash: 2 }),
    conditional: Object.freeze({ label: 'Conditional', bit: 2, corr: 6,  access: 10, load: 8,  tol: -6,  persist: -14, mag: 4,  backlash: 4 }),
    bound:       Object.freeze({ label: 'Bound',       bit: 4, corr: 5,  access: 4,  load: 6,  tol: 4,   persist: 14,  mag: -4, backlash: -6 }),
    recursive:   Object.freeze({ label: 'Recursive',   bit: 8, corr: -4, access: 14, load: 16, tol: -12, persist: 6,   mag: 14, backlash: 16 }),
  });

  // Exact six Harmonic Worlds — roots, intervals, octaveShift preserved verbatim
  const HARMONIC_WORLDS = Object.freeze({
    celestial:  Object.freeze({ id: 'celestial',  name: 'Celestial',  worldTitle: 'The Astral Expanse',     modeLabel: 'Lydian',    scale: Object.freeze([0, 2, 6, 7, 11]), root: 261.63, octaveShift: Object.freeze([-1, 0, 0]) }),
    dreamscape: Object.freeze({ id: 'dreamscape', name: 'Dreamscape', worldTitle: 'The Reverie',            modeLabel: 'Aeolian',   scale: Object.freeze([0, 2, 3, 7, 10]), root: 220.00, octaveShift: Object.freeze([-1, 0, 0]) }),
    ember:      Object.freeze({ id: 'ember',      name: 'Ember',      worldTitle: 'The Eternal Forge',      modeLabel: 'Phrygian',  scale: Object.freeze([0, 1, 4, 7, 10]), root: 196.00, octaveShift: Object.freeze([-1, 0, 0]) }),
    oceanic:    Object.freeze({ id: 'oceanic',    name: 'Oceanic',    worldTitle: 'The Abyssal Tide',       modeLabel: 'Dorian',    scale: Object.freeze([0, 3, 5, 7, 9]),  root: 174.61, octaveShift: Object.freeze([-1, 0, 0]) }),
    enchanted:  Object.freeze({ id: 'enchanted',  name: 'Enchanted',  worldTitle: 'The Living Glade',       modeLabel: 'Yo Mode',   scale: Object.freeze([0, 2, 5, 7, 9]),  root: 233.08, octaveShift: Object.freeze([-1, 0, 0]) }),
    lunar:      Object.freeze({ id: 'lunar',      name: 'Lunar',      worldTitle: 'The Silent Observatory', modeLabel: 'Hirajoshi', scale: Object.freeze([0, 2, 3, 7, 8]),  root: 146.83, octaveShift: Object.freeze([-1, 0, 1]) }),
  });
  const WORLD_ORDER = Object.freeze(['celestial', 'dreamscape', 'ember', 'oceanic', 'enchanted', 'lunar']);

  // Exact eight aspect -> Harmonic World mappings + register biases
  const ASPECT_TO_WORLD = Object.freeze({
    fire:      Object.freeze({ worldId: 'ember',      strumBias: 0,  harpBias: 0,  nuance: 'Warm Forge register; crisp plucked emphasis.' }),
    water:     Object.freeze({ worldId: 'oceanic',    strumBias: 0,  harpBias: 0,  nuance: 'Fluid Tide voicing; long resonant swells.' }),
    air:       Object.freeze({ worldId: 'celestial',  strumBias: 2,  harpBias: 2,  nuance: 'Airy upper Astral register; open gliding voicings.' }),
    earth:     Object.freeze({ worldId: 'enchanted',  strumBias: -1, harpBias: -1, nuance: 'Grounded Glade register; wood-chime stability.' }),
    lightning: Object.freeze({ worldId: 'ember',      strumBias: 3,  harpBias: 2,  nuance: 'High-tension Forge register; brisk accented strums.' }),
    light:     Object.freeze({ worldId: 'celestial',  strumBias: 1,  harpBias: 0,  nuance: 'Luminous Astral harmonics; shimmering upper partials.' }),
    shadow:    Object.freeze({ worldId: 'dreamscape', strumBias: 0,  harpBias: -1, nuance: 'Nocturnal Reverie register; soft diffuse echoes.' }),
    void:      Object.freeze({ worldId: 'lunar',      strumBias: -1, harpBias: 0,  nuance: 'Sparse Observatory register; cool metallic decay.' }),
  });

  const BLEND_TABLE = Object.freeze({
    'air+fire':        Object.freeze({ kind: 'CATALYSIS',     corr: 10,  mag: 18, contain: -10, persist: -12, backlash: 10,  tol: -4,  note: 'Air feeds Fire — projection accelerates sharply while persistence falls.' }),
    'lightning+water': Object.freeze({ kind: 'CONDUCTION',    corr: 8,   mag: 22, contain: -16, persist: -6,  backlash: 20,  tol: -12, note: 'Water conducts Lightning — magnitude surges while containment margin thins.' }),
    'earth+water':     Object.freeze({ kind: 'SYNERGY',       corr: 12,  mag: 2,  contain: 14,  persist: 14,  backlash: -6,  tol: 8,   note: 'Earth shapes Water into steady suspension with generous containment headroom.' }),
    'light+shadow':    Object.freeze({ kind: 'CONTRAST',      corr: 10,  mag: 8,  contain: 6,   persist: 8,   backlash: 6,   tol: -2,  note: 'Light and Shadow frame one another — coherent obscuration with subtle bleed.' }),
    'air+earth':       Object.freeze({ kind: 'INTERFERENCE',  corr: -8,  mag: -2, contain: -6,  persist: -4,  backlash: 10,  tol: -8,  note: 'Dense Earth resists circulating Air — weaving requires extra precision.' }),
    'fire+water':      Object.freeze({ kind: 'INTERFERENCE',  corr: -6,  mag: -4, contain: -8,  persist: -10, backlash: 14,  tol: -10, note: 'Opposing thermal states vent vapor and strain containment.' }),
    'earth+lightning': Object.freeze({ kind: 'GROUNDING',     corr: 10,  mag: -4, contain: 18,  persist: 6,   backlash: -12, tol: 10,  note: 'Earth absorbs stray discharge, turning volatile arcs controllable.' }),
    'air+lightning':   Object.freeze({ kind: 'CATALYSIS',     corr: 6,   mag: 16, contain: -12, persist: -8,  backlash: 16,  tol: -10, note: 'Air carries rapid branching arcs across wide radii.' }),
    'light+fire':      Object.freeze({ kind: 'SYNERGY',       corr: 12,  mag: 12, contain: 2,   persist: 4,   backlash: 4,   tol: 4,   note: 'Radiance harmonizes with ignition into crisp luminous output.' }),
    'earth+fire':      Object.freeze({ kind: 'SYNERGY',       corr: 8,   mag: 10, contain: 10,  persist: 12,  backlash: 2,   tol: 6,   note: 'Earth banks thermal energy — slower bloom, far longer retention.' }),
    'shadow+void':     Object.freeze({ kind: 'NULLIFICATION', corr: -2,  mag: 10, contain: -14, persist: 4,   backlash: 18,  tol: -14, note: 'Umbral forms blur into Void — difficult to verify where the working ends.' }),
    'light+void':      Object.freeze({ kind: 'NULLIFICATION', corr: -12, mag: 6,  contain: -18, persist: -8,  backlash: 22,  tol: -18, note: 'Radiance collapses inward against Void nullification.' }),
    'air+light':       Object.freeze({ kind: 'SYNERGY',       corr: 10,  mag: 6,  contain: 4,   persist: 2,   backlash: -4,  tol: 6,   note: 'Clean dispersed illumination with low vessel strain.' }),
    'shadow+water':    Object.freeze({ kind: 'SYNERGY',       corr: 8,   mag: 4,  contain: 8,   persist: 10,  backlash: 0,   tol: 4,   note: 'Fluid obscurity pools quietly inside sealed vessels.' }),
    'earth+light':     Object.freeze({ kind: 'SYNERGY',       corr: 6,   mag: 4,  contain: 12,  persist: 12,  backlash: -6,  tol: 6,   note: 'Crystal-bound radiance holds steady within lattice geometry.' }),
    'earth+shadow':    Object.freeze({ kind: 'SYNERGY',       corr: 6,   mag: 2,  contain: 10,  persist: 14,  backlash: -2,  tol: 4,   note: 'Dense muted shell resists detection and external scatter.' }),
    'air+shadow':      Object.freeze({ kind: 'SYNERGY',       corr: 8,   mag: 4,  contain: 2,   persist: 6,   backlash: 2,   tol: 2,   note: 'Drifting obscuration moves effortlessly through open space.' }),
    'lightning+light': Object.freeze({ kind: 'CATALYSIS',     corr: 6,   mag: 18, contain: -12, persist: -10, backlash: 14,  tol: -8,  note: 'Blinding rapid discharge — intense flash with minimal duration.' }),
    'lightning+shadow':Object.freeze({ kind: 'CONTRAST',      corr: 2,   mag: 12, contain: -8,  persist: -4,  backlash: 12,  tol: -8,  note: 'Jagged dark-discharge silhouettes strain structural alignment.' }),
    'air+water':       Object.freeze({ kind: 'SYNERGY',       corr: 10,  mag: 6,  contain: 2,   persist: 4,   backlash: 0,   tol: 4,   note: 'Mist and kinetic drift blend cleanly across moderate radii.' }),
  });

  // -------------------------------------------------------------------------
  // 2. Translation Version Compatibility
  // -------------------------------------------------------------------------
  function isCompatibleTranslationVersion(version) {
    const cur = TRANSLATION_VERSION;
    if (!version) return { compatible: true, current: cur, provided: null, warning: null };
    const provided = String(version).trim();
    const pm = provided.match(/^(\d+)\.(\d+)\.(\d+)$/);
    const cm = cur.match(/^(\d+)\.(\d+)\.(\d+)$/);
    if (!pm) return { compatible: false, current: cur, provided, warning: `Unrecognized translation version "${provided}".` };
    if (pm[1] !== cm[1]) {
      return { compatible: false, current: cur, provided, warning: `Major translation version mismatch (got ${provided}, engine is ${cur}).` };
    }
    return { compatible: true, current: cur, provided, warning: pm[2] !== cm[2] ? `Minor translation version difference (${provided} vs ${cur}).` : null };
  }

  // -------------------------------------------------------------------------
  // 3. Blueprint Codec & Validation (preserves legacy lowercase WA3 codes)
  // -------------------------------------------------------------------------
  const BP_FULL_RE = /^WA3-(\d)(\d)(\d)-(\d+)-(\d+)-(\d+)-(\d+)-([0-9a-f])$/i;
  const BP_FIND_RE = /WA3-(\d)(\d)(\d)-(\d+)-(\d+)-(\d+)-(\d+)-([0-9a-f])/i;

  function normalizeMods(mods) {
    const src = mods && typeof mods === 'object' ? mods : {};
    return {
      delay: Boolean(src.delay),
      conditional: Boolean(src.conditional),
      bound: Boolean(src.bound),
      recursive: Boolean(src.recursive),
    };
  }

  function normalizeParams(params) {
    const src = params && typeof params === 'object' ? params : {};
    const numOr = (v, fb) => Number.isFinite(Number(v)) ? Number(v) : fb;
    return {
      intensity: Math.round(clamp(numOr(src.intensity, 55), 5, 100)),
      containment: Math.round(clamp(numOr(src.containment, 65), 0, 100)),
      precision: Math.round(clamp(numOr(src.precision, 70), 10, 100)),
      scale: Math.round(clamp(numOr(src.scale, 45), 10, 100)),
    };
  }

  function encodeBlueprint(indices, params, mods) {
    if (!Array.isArray(indices) || indices.length !== 3) {
      throw new TypeError('indices must be a 3-element array [primary, blend, arch]');
    }
    const idx = indices.map((v, r) => Math.round(clamp(Number(v) || 0, 0, RING_COUNTS[r] - 1)));
    const p = normalizeParams(params);
    const m = normalizeMods(mods);
    const bits = (m.delay ? 1 : 0) | (m.conditional ? 2 : 0) | (m.bound ? 4 : 0) | (m.recursive ? 8 : 0);
    // Canonical uppercase hex nibble for cross-app identity consistency
    return `WA3-${idx.join('')}-${p.intensity}-${p.containment}-${p.precision}-${p.scale}-${bits.toString(16).toUpperCase()}`;
  }

  function parseBlueprintCode(code) {
    const m = String(code || '').trim().match(BP_FULL_RE);
    if (!m) return null;
    const idx = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (idx.some((v, r) => !Number.isInteger(v) || v < 0 || v >= RING_COUNTS[r])) return null;
    const intensity = Number(m[4]);
    const containment = Number(m[5]);
    const precision = Number(m[6]);
    const scale = Number(m[7]);
    if (intensity < 5 || intensity > 100) return null;
    if (containment < 0 || containment > 100) return null;
    if (precision < 10 || precision > 100) return null;
    if (scale < 10 || scale > 100) return null;
    const bits = parseInt(m[8], 16);
    const mods = {
      delay: Boolean(bits & 1),
      conditional: Boolean(bits & 2),
      bound: Boolean(bits & 4),
      recursive: Boolean(bits & 8),
    };
    const rawMatched = m[0];
    return {
      blueprint: rawMatched.toUpperCase(),
      rawBlueprint: rawMatched,
      indices: idx,
      params: { intensity, containment, precision, scale },
      mods,
      schemaVersion: SCHEMA_VERSION,
      translationVersion: TRANSLATION_VERSION,
      source: 'blueprint',
    };
  }

  function parseBlueprintInput(raw) {
    if (raw === null || raw === undefined) return null;
    // Object input (e.g., already-parsed datasheet JSON)
    if (typeof raw === 'object') {
      const code = typeof raw.blueprint === 'string'
        ? raw.blueprint
        : (typeof raw.original?.blueprint === 'string' ? raw.original.blueprint : null);
      if (!code) return null;
      const parsed = parseBlueprintCode(code);
      if (!parsed) return null;
      const versionInfo = isCompatibleTranslationVersion(raw.translationVersion || raw.harmonicTranslation?.translationVersion);
      return {
        ...parsed,
        source: 'json',
        versionCheck: versionInfo,
        importedSchema: typeof raw.schema === 'string' ? raw.schema : null,
        importedOverride: raw.musicalOverride && typeof raw.musicalOverride === 'object' ? raw.musicalOverride : null,
      };
    }

    const text = String(raw).trim();
    if (!text) return null;

    // Try JSON datasheet first
    if (text.startsWith('{')) {
      try {
        const obj = JSON.parse(text);
        if (obj && typeof obj === 'object') {
          const fromObj = parseBlueprintInput(obj);
          if (fromObj) return fromObj;
        }
      } catch (_) {
        // Fall through to WA3 code extraction for resilience
      }
    }

    // Raw code, URL hash, or Bot Channel Card containing WA3-...
    const exact = parseBlueprintCode(text);
    if (exact) return exact;
    const found = text.match(BP_FIND_RE);
    if (!found) return null;
    const parsed = parseBlueprintCode(found[0]);
    if (!parsed) return null;
    return {
      ...parsed,
      source: text.includes('WHITMORE ACADEMY') ? 'card' : (text.includes('bp=') ? 'hash' : 'text'),
    };
  }

  // -------------------------------------------------------------------------
  // 4. Shared Blend & Magical Property Calculation (Rev 03 authoritative)
  // -------------------------------------------------------------------------
  function evaluateBlend(primary, secondary) {
    if (secondary.id === 'pure') {
      return { kind: 'SINGULAR', corr: 4, mag: 0, contain: 6, persist: 6, backlash: -4, tol: 6, note: `Pure ${primary.name} channel — minimal interference and clean structural focus.` };
    }
    if (secondary.id === primary.id) {
      return { kind: 'FOCUSED PURITY', corr: 10, mag: 12, contain: 2, persist: 2, backlash: 6, tol: 4, note: `Doubled ${primary.name} sharpens effective magnitude while concentrating strain.` };
    }
    if (secondary.id === 'resonant') {
      return { kind: 'AMPLIFICATION', corr: 6, mag: 16, contain: -8, persist: -4, backlash: 14, tol: -8, note: 'Resonant coupling amplifies whatever structure exists — stable or unstable.' };
    }
    const pair = [primary.id, secondary.id].sort().join('+');
    if (BLEND_TABLE[pair]) return BLEND_TABLE[pair];
    if (primary.id === 'void' || secondary.id === 'void') {
      return { kind: 'NULLIFICATION', corr: -10, mag: 8, contain: -20, persist: -6, backlash: 20, tol: -16, note: 'Void erodes surrounding inscriptions and pulls containment inward.' };
    }
    return { kind: 'BLENDED', corr: 4, mag: 6, contain: 2, persist: 2, backlash: 4, tol: 0, note: `${primary.name} and ${secondary.name} form a workable layered configuration.` };
  }

  function evaluateSpell(indices, params, mods) {
    const p = PRIMARY_ASPECTS[indices[0]];
    const b = BLEND_ASPECTS[indices[1]];
    const a = ARCHITECTURES[indices[2]];
    if (!p || !b || !a) throw new RangeError('Invalid blueprint indices');
    const np = normalizeParams(params);
    const nm = normalizeMods(mods);
    const { intensity, containment, precision, scale } = np;
    const blendInfo = evaluateBlend(p, b);

    const activeModKeys = Object.keys(MODIFIERS).filter((k) => nm[k]);
    let mCorr = 0, mAcc = 0, mLoad = 0, mTol = 0, mPersist = 0, mMag = 0, mBack = 0;
    for (const k of activeModKeys) {
      const m = MODIFIERS[k];
      mCorr += m.corr; mAcc += m.access; mLoad += m.load;
      mTol += m.tol; mPersist += m.persist; mMag += m.mag; mBack += m.backlash;
    }

    const fitBonus =
      (p.id === 'earth' && (a.shape === 'lat' || a.shape === 'sph')) ? 10 :
      (p.id === 'lightning' && a.shape === 'tri') ? 8 :
      (p.id === 'fire' && (a.shape === 'tri' || a.shape === 'six')) ? 6 :
      (p.id === 'water' && (a.shape === 'spr' || a.shape === 'sph')) ? 8 :
      (p.id === 'void' && a.shape === 'nst') ? 10 :
      (p.id === 'void' && a.shape === 'tri') ? -10 : 0;

    const correspondence = Math.round(clamp(58 + blendInfo.corr + a.corr + fitBonus + mCorr + (precision - 50) * 0.34 - (scale > 75 ? 6 : 0)));
    const access = Math.round(clamp(20 + p.burden * 1.3 + (b.id === 'pure' ? 0 : 12) + a.demand * 0.9 + mAcc + scale * 0.22 - (precision - 50) * 0.16));
    const capacityLoad = Math.round(clamp(16 + intensity * 0.44 + p.burden * 0.8 + p.density * 0.7 + scale * 0.24 + a.demand * 0.5 + mLoad + (b.id === 'resonant' ? 12 : 0)));
    const tolerance = Math.round(clamp(74 - p.volatility * 0.85 + blendInfo.tol + a.tol + mTol + (precision - 50) * 0.45 + (containment - 50) * 0.2 - intensity * 0.18));

    const magnitude = Math.round(clamp(12 + intensity * 0.62 + p.baseMag + blendInfo.mag + a.mag + mMag - scale * 0.16 + (correspondence - 60) * 0.2));
    const margin = Math.round(clamp(containment * 0.78 + a.contain + blendInfo.contain - intensity * 0.36 - p.volatility * 0.55 - scale * 0.18 + (precision - 50) * 0.22));
    const complexityDrag = activeModKeys.length * 9 + (b.id === 'pure' ? 0 : 6) + Math.max(0, intensity - 60) * 0.35;
    const persistence = Math.round(clamp(52 + a.persist + blendInfo.persist + mPersist + (containment - 50) * 0.24 - complexityDrag + (scale < 35 ? 6 : 0)));
    const backlash = Math.round(clamp(8 + (100 - margin) * 0.42 + p.volatility * 0.55 + blendInfo.backlash + mBack + Math.max(0, capacityLoad - 70) * 0.6 - (precision - 50) * 0.28));

    let outcome = 'Clean Release', outcomeTone = 'good';
    if (correspondence < 32) { outcome = 'Phase Inversion'; outcomeTone = 'bad'; }
    else if (margin < 22 && backlash > 62) { outcome = 'Runaway Cascade'; outcomeTone = 'bad'; }
    else if (margin < 28) { outcome = 'Containment Fracture'; outcomeTone = 'bad'; }
    else if (capacityLoad > 88 && tolerance < 36) { outcome = 'Stalled Reflex'; outcomeTone = 'warn'; }
    else if (magnitude < 24 || persistence < 18) { outcome = 'Dissipation'; outcomeTone = 'warn'; }
    else if (backlash > 58 || tolerance < 34) { outcome = 'Unstable Manifestation'; outcomeTone = 'warn'; }

    const deliveryNoun = {
      Cast: p.noun, Staged: 'Snare', Pulse: 'Lance', Contact: 'Imprint',
      Field: 'Field', Artifact: 'Artifact', Barrier: 'Ward',
      Dormant: 'Vessel', Stream: 'Conduit', Containment: 'Seal',
    }[a.delivery] || p.noun;
    const prefix = b.id === 'pure' ? p.adj : ({
      CATALYSIS: 'Catalyzed', CONDUCTION: 'Conductive', SYNERGY: 'Harmonized',
      CONTRAST: 'Refracted', INTERFERENCE: 'Sheared', NULLIFICATION: 'Null',
      GROUNDING: 'Grounded', 'FOCUSED PURITY': 'Concentrated', AMPLIFICATION: 'Amplified',
    }[blendInfo.kind] || b.name);
    const archetype = `${prefix} ${deliveryNoun}`;

    return {
      group1: [
        { label: 'Structural Correspondence', value: correspondence, ideal: 'high' },
        { label: 'Access Complexity', value: access, ideal: 'low' },
        { label: 'Capacity Load', value: capacityLoad, ideal: 'low' },
        { label: 'Execution Tolerance', value: tolerance, ideal: 'high' },
      ],
      group2: [
        { label: 'Effective Magnitude', value: magnitude, ideal: 'high' },
        { label: 'Containment Margin', value: margin, ideal: 'high' },
        { label: 'Persistence / Duration', value: persistence, ideal: 'high' },
        { label: 'Backlash / Bleed Risk', value: backlash, ideal: 'low' },
      ],
      correspondence, access, capacityLoad, tolerance,
      magnitude, margin, persistence, backlash,
      blendKind: blendInfo.kind,
      note: blendInfo.note,
      outcome, outcomeTone, archetype,
      delivery: a.delivery,
      activeModKeys,
      activeModLabels: activeModKeys.map((k) => MODIFIERS[k].label),
    };
  }

  // -------------------------------------------------------------------------
  // 5. Authoritative Harmonic Translation (6 Worlds × 3 Rings × 10 Steps)
  // -------------------------------------------------------------------------
  function semitoneOffset(worldOrId, ring, step) {
    const world = typeof worldOrId === 'string' ? HARMONIC_WORLDS[worldOrId] : worldOrId;
    if (!world) throw new RangeError(`Unknown world: ${worldOrId}`);
    const wrappedOct = Math.floor(step / 5);
    const deg = ((step % 5) + 5) % 5;
    return world.scale[deg] + 12 * wrappedOct + 12 * (world.octaveShift[ring] ?? (ring - 1));
  }

  function pitchInfo(worldOrId, ring, step) {
    const world = typeof worldOrId === 'string' ? HARMONIC_WORLDS[worldOrId] : worldOrId;
    if (!world) throw new RangeError(`Unknown world: ${worldOrId}`);
    const cleanStep = Math.round(clamp(Number(step) || 0, 0, COMPOSER_STEPS - 1));
    const semi = semitoneOffset(world, ring, cleanStep);
    const freqExact = world.root * Math.pow(2, semi / 12);
    const midi = Math.round(69 + 12 * Math.log2(freqExact / 440));
    const note = `${NOTE_NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
    return {
      role: RING_ROLES[ring],
      ring,
      step: cleanStep,
      note,
      freq: round1(freqExact),
      freqExact,
      semi,
    };
  }

  function analyzeIntervals(worldOrId, steps) {
    const world = typeof worldOrId === 'string' ? HARMONIC_WORLDS[worldOrId] : worldOrId;
    const pcs = steps.map((s, r) => ((semitoneOffset(world, r, s) % 12) + 12) % 12);
    const intervals = [];
    for (let a = 0; a < 3; a++) {
      for (let b = a + 1; b < 3; b++) {
        const diff = Math.abs(pcs[a] - pcs[b]);
        intervals.push(Math.min(diff, 12 - diff));
      }
    }
    const unique = new Set(pcs).size;
    const hasFifth = intervals.includes(5);
    const hasTritone = intervals.includes(6);
    const hasSecond = intervals.includes(1) || intervals.includes(2);
    const hasThird = intervals.includes(3) || intervals.includes(4);

    let symmetry = 6, label = 'OPEN TRIAD', tension = 0.35;
    if (unique === 1) { symmetry = 12; label = 'UNISON CONVERGENCE'; tension = 0.08; }
    else if (unique === 2 && hasFifth) { symmetry = 4; label = 'OPEN FIFTH DYAD'; tension = 0.18; }
    else if (hasTritone && hasSecond) { symmetry = 7; label = 'INTERFERING TENSION'; tension = 0.85; }
    else if (hasTritone) { symmetry = 5; label = 'SYMMETRIC TENSION'; tension = 0.68; }
    else if (hasFifth && hasThird) { symmetry = 3; label = 'ANCHORED HARMONY'; tension = 0.25; }
    else if (hasSecond) { symmetry = 8; label = 'CLOSE CLUSTER'; tension = 0.62; }
    else if (hasFifth) { symmetry = 6; label = 'RESONANT FOURTH / FIFTH'; tension = 0.22; }
    else { symmetry = 6; label = 'SUSPENDED FIELD'; tension = 0.42; }

    return { pcs, intervals, unique, symmetry, label, tension };
  }

  function isConsonantRelationship(label) {
    return label === 'ANCHORED HARMONY' || label === 'UNISON CONVERGENCE' || label === 'OPEN FIFTH DYAD' || label === 'RESONANT FOURTH / FIFTH';
  }

  function computeHarmonicTranslation(indices, params, mods, calculated) {
    const p = PRIMARY_ASPECTS[indices[0]];
    const np = normalizeParams(params);
    const nm = normalizeMods(mods);
    const ev = calculated || evaluateSpell(indices, np, nm);
    const map = ASPECT_TO_WORLD[p.id] || ASPECT_TO_WORLD.fire;
    const world = HARMONIC_WORLDS[map.worldId];

    // Authoritative three-ring formulas (preserved verbatim from Rev 03 / Witches Three Rev 02)
    const outerStep = Math.round(clamp(((np.intensity - 5) / 95) * 9 + map.strumBias, 0, 9));
    const midStep = Math.round(clamp(indices[2], 0, 9));
    const innerStep = Math.round(clamp(((ev.persistence + np.containment) / 20) + map.harpBias, 0, 9));
    const rings = [outerStep, midStep, innerStep];
    const notes = rings.map((step, r) => pitchInfo(world, r, step));
    const intervalInfo = analyzeIntervals(world, rings);
    const relationship = intervalInfo.label;

    const blendCue = {
      CATALYSIS: 'Quick ascending Strum into light Harp cascade.',
      CONDUCTION: 'Bright Strum paired immediately with sharp Chime strikes.',
      SYNERGY: 'Balanced sustain; let Strum and Chime bloom together.',
      CONTRAST: 'Alternate outer Strum and inner Harp to highlight contrast.',
      INTERFERENCE: 'Short damped touches; let tension sit between rings.',
      GROUNDING: 'Anchor on inner Harp before introducing outer Strum.',
      NULLIFICATION: 'Minimal sparse notes with wide decay silence.',
      'FOCUSED PURITY': 'Repeat the middle Chime to center the tone.',
      AMPLIFICATION: 'Layer sustained hold-and-glide across all three rings.',
      SINGULAR: 'Hold single tones cleanly so the world resonance speaks.',
    }[ev.blendKind] || 'Explore gentle Strum and Chime pairing.';

    const modCues = [];
    if (nm.delay) modCues.push('stagger entrances');
    if (nm.conditional) modCues.push('wait for fade before Chime');
    if (nm.bound) modCues.push('hold Harp arpeggio');
    if (nm.recursive) modCues.push('repeat Core convergence');

    const outcomeCue =
      ev.outcomeTone === 'bad'
        ? `Caution cue (${ev.outcome}): try tense alternating pulses — pleasant harmony does not imply spell stability.`
        : ev.outcomeTone === 'warn'
          ? `Unsteady cue (${ev.outcome}): slight drift or uneven spacing mirrors the working's margin.`
          : `Steady cue (${ev.outcome}): let the Resonance Core decay naturally.`;

    const performanceNote = [map.nuance, blendCue, modCues.length ? `Modifiers: ${modCues.join(', ')}.` : '', outcomeCue].filter(Boolean).join(' ');
    const blueprint = encodeBlueprint(indices, np, nm);
    const bridgeHash = `#world=${world.id}&rings=${rings.join(',')}&bp=${blueprint}`;
    const bridgeLink = `${APP_PATHS.composer}${bridgeHash}`;
    const compactNotes = `${world.name} (${world.modeLabel}) · ${notes.map((n) => `${n.role} ${n.note} [#${n.step}]`).join(' · ')} · ${relationship}`;

    return {
      translationVersion: TRANSLATION_VERSION,
      freqToleranceHz: FREQ_TOLERANCE_HZ,
      worldId: world.id,
      worldName: world.name,
      worldTitle: world.worldTitle,
      modeLabel: world.modeLabel,
      rings,
      notes,
      relationship,
      intervalInfo,
      isHarmonicBlindSpot: ev.outcomeTone !== 'good' && isConsonantRelationship(relationship),
      compactNotes,
      performanceNote,
      bridgeHash,
      bridgeLink,
      note: 'Experimental cross-app translation only (not established quantitative Reliqua canon).',
    };
  }

  function translateBlueprint(input) {
    const parsed = typeof input === 'string' || (input && !input.indices) ? parseBlueprintInput(input) : input;
    if (!parsed || !Array.isArray(parsed.indices)) return null;
    const blueprint = encodeBlueprint(parsed.indices, parsed.params, parsed.mods);
    const calculated = evaluateSpell(parsed.indices, parsed.params, parsed.mods);
    const harmonic = computeHarmonicTranslation(parsed.indices, parsed.params, parsed.mods, calculated);
    const primary = PRIMARY_ASPECTS[parsed.indices[0]];
    const blend = BLEND_ASPECTS[parsed.indices[1]];
    const arch = ARCHITECTURES[parsed.indices[2]];
    const links = buildCrossAppLinks({ blueprint, worldId: harmonic.worldId, rings: harmonic.rings });
    return {
      schemaVersion: SCHEMA_VERSION,
      translationVersion: TRANSLATION_VERSION,
      original: {
        blueprint,
        indices: [...parsed.indices],
        params: { ...parsed.params },
        mods: { ...parsed.mods },
        primaryName: primary.name,
        blendName: blend.name,
        architectureName: arch.name,
        source: parsed.source || 'blueprint',
      },
      calculated,
      harmonic,
      musicalOverride: null,
      links,
      labObservations: {},
      versionCheck: parsed.versionCheck || isCompatibleTranslationVersion(TRANSLATION_VERSION),
    };
  }

  // -------------------------------------------------------------------------
  // 6. Cross-App URLs & Composer Preset / Override Parsing
  // -------------------------------------------------------------------------
  function buildCrossAppLinks({ blueprint, worldId, rings, overrideWorldId, overrideRings } = {}) {
    const bp = blueprint ? String(blueprint).toUpperCase() : null;
    let effWorld = worldId || null;
    let effRings = Array.isArray(rings) && rings.length === 3 ? rings : null;

    if (bp && (!effWorld || !effRings)) {
      const parsed = parseBlueprintCode(bp);
      if (parsed) {
        const calc = evaluateSpell(parsed.indices, parsed.params, parsed.mods);
        const harm = computeHarmonicTranslation(parsed.indices, parsed.params, parsed.mods, calc);
        effWorld = effWorld || harm.worldId;
        effRings = effRings || harm.rings;
      }
    }

    const compWorld = overrideWorldId || effWorld;
    const compRings = Array.isArray(overrideRings) && overrideRings.length === 3 ? overrideRings : effRings;
    const compParts = [];
    if (compWorld) compParts.push(`world=${compWorld}`);
    if (compRings) compParts.push(`rings=${compRings.join(',')}`);
    if (bp) compParts.push(`bp=${bp}`);
    const composerHash = compParts.length ? `#${compParts.join('&')}` : '';

    return {
      arcaneLab: bp ? `${APP_PATHS.arcaneLab}#bp=${bp}` : APP_PATHS.arcaneLab,
      composer: `${APP_PATHS.composer}${composerHash}`,
      composerHash,
      thresholdLab: bp ? `${APP_PATHS.thresholdLab}#bp=${bp}` : APP_PATHS.thresholdLab,
      witchesThree: bp ? `${APP_PATHS.witchesThree}#bp=${bp}` : APP_PATHS.witchesThree,
    };
  }

  function parseQueryPairs(raw) {
    const map = {};
    const clean = String(raw || '').replace(/^#/, '').trim();
    if (!clean) return map;
    for (const seg of clean.split('&')) {
      if (!seg) continue;
      const eq = seg.indexOf('=');
      if (eq === -1) continue;
      const k = decodeURIComponent(seg.slice(0, eq).trim()).toLowerCase();
      const v = decodeURIComponent(seg.slice(eq + 1).trim());
      if (k && !['__proto__', 'constructor', 'prototype'].includes(k)) {
        map[k] = v;
      }
    }
    return map;
  }

  function parseRingsParam(raw) {
    if (!raw) return null;
    const parts = String(raw).split(',').map((s) => Number(s.trim()));
    if (parts.length !== 3 || parts.some((v) => !Number.isInteger(v) || v < 0 || v >= COMPOSER_STEPS)) {
      return null;
    }
    return parts;
  }

  function parseComposerHash(hashStr) {
    const raw = String(hashStr || '').replace(/^#/, '').trim();
    if (!raw || !raw.includes('=')) {
      return { ok: false, kind: 'empty', error: null };
    }
    const kv = parseQueryPairs(raw);
    const hasWorld = Object.prototype.hasOwnProperty.call(kv, 'world');
    const hasRings = Object.prototype.hasOwnProperty.call(kv, 'rings');
    const hasBp = Object.prototype.hasOwnProperty.call(kv, 'bp');
    const tvCheck = isCompatibleTranslationVersion(kv.tv || null);

    if (!hasWorld && !hasRings && !hasBp) {
      return { ok: false, kind: 'empty', error: null };
    }

    const warnings = [];
    if (tvCheck.warning) warnings.push(tvCheck.warning);

    // Validate blueprint if supplied
    let record = null;
    if (hasBp) {
      const parsedBp = parseBlueprintCode(kv.bp);
      if (!parsedBp) {
        return { ok: false, kind: 'invalid', error: `Invalid blueprint code "${kv.bp}". Expected WA3-###-I-C-P-S-X.` };
      }
      record = translateBlueprint(parsedBp);
    }

    // Validate world if supplied
    let explicitWorld = null;
    if (hasWorld) {
      const wid = kv.world.toLowerCase();
      if (!HARMONIC_WORLDS[wid]) {
        return { ok: false, kind: 'invalid', error: `Unknown harmonic world "${kv.world}".` };
      }
      explicitWorld = wid;
    }

    // Validate rings if supplied
    let explicitRings = null;
    if (hasRings) {
      explicitRings = parseRingsParam(kv.rings);
      if (!explicitRings) {
        return { ok: false, kind: 'invalid', error: `Invalid ring configuration "${kv.rings}". Expected three integers 0-9.` };
      }
    }

    // Case 1: Blueprint alone -> derive full harmonic configuration!
    if (record && !explicitWorld && !explicitRings) {
      return {
        ok: true,
        kind: 'blueprint',
        blueprint: record.original.blueprint,
        record,
        worldId: record.harmonic.worldId,
        rings: [...record.harmonic.rings],
        derivedWorldId: record.harmonic.worldId,
        derivedRings: [...record.harmonic.rings],
        isOverridden: false,
        overrideDetails: null,
        warnings,
        versionCheck: tvCheck,
      };
    }

    // Case 2: Complete preset (blueprint + world and/or rings) -> track overrides without altering original spell!
    if (record && (explicitWorld || explicitRings)) {
      const effWorld = explicitWorld || record.harmonic.worldId;
      const effRings = explicitRings || [...record.harmonic.rings];
      const worldChanged = effWorld !== record.harmonic.worldId;
      const ringsChanged = effRings.some((v, i) => v !== record.harmonic.rings[i]);
      const isOverridden = worldChanged || ringsChanged;
      const effNotes = effRings.map((step, r) => pitchInfo(effWorld, r, step));
      const effRel = analyzeIntervals(effWorld, effRings).label;
      if (isOverridden) {
        warnings.push('Preset overrides the blueprint’s derived harmonic configuration (original spell unchanged).');
      }
      return {
        ok: true,
        kind: 'preset',
        blueprint: record.original.blueprint,
        record,
        worldId: effWorld,
        rings: effRings,
        derivedWorldId: record.harmonic.worldId,
        derivedRings: [...record.harmonic.rings],
        isOverridden,
        overrideDetails: isOverridden ? { worldChanged, ringsChanged, worldId: effWorld, rings: effRings, notes: effNotes, relationship: effRel } : null,
        warnings,
        versionCheck: tvCheck,
      };
    }

    // Case 3: Pure musical preset (world and/or rings, no blueprint)
    if (!explicitWorld && !explicitRings) {
      return { ok: false, kind: 'invalid', error: 'Preset requires a blueprint or world/rings configuration.' };
    }
    const effWorld = explicitWorld || 'celestial';
    const effRings = explicitRings || [0, 0, 0];
    if (!explicitWorld || !explicitRings) {
      warnings.push('Incomplete musical preset; defaulted missing world or ring positions.');
    }
    return {
      ok: true,
      kind: 'musical',
      blueprint: null,
      record: null,
      worldId: effWorld,
      rings: effRings,
      derivedWorldId: null,
      derivedRings: null,
      isOverridden: false,
      overrideDetails: null,
      warnings,
      versionCheck: tvCheck,
    };
  }

  return Object.freeze({
    SCHEMA_VERSION,
    LEGACY_DATASHEET_SCHEMA,
    TRANSLATION_VERSION,
    FREQ_TOLERANCE_HZ,
    RING_COUNTS,
    COMPOSER_STEPS,
    RING_ROLES,
    NOTE_NAMES,
    APP_PATHS,
    WORLD_ORDER,
    PRIMARY_ASPECTS,
    BLEND_ASPECTS,
    ARCHITECTURES,
    MODIFIERS,
    HARMONIC_WORLDS,
    ASPECT_TO_WORLD,
    clamp,
    isCompatibleTranslationVersion,
    encodeBlueprint,
    parseBlueprintCode,
    parseBlueprintInput,
    evaluateBlend,
    evaluateSpell,
    semitoneOffset,
    pitchInfo,
    analyzeIntervals,
    isConsonantRelationship,
    computeHarmonicTranslation,
    translateBlueprint,
    buildCrossAppLinks,
    parseComposerHash,
  });
}));
