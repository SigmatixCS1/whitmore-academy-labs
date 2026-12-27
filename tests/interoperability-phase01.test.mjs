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

// 1. Metadata & constants
assert.equal(WHE.SCHEMA_VERSION, 'whitmore.blueprint.v1');
assert.equal(WHE.TRANSLATION_VERSION, '1.0.0');
assert.equal(WHE.PRIMARY_ASPECTS.length, 8);
assert.equal(WHE.BLEND_ASPECTS.length, 10);
assert.equal(WHE.ARCHITECTURES.length, 10);
assert.equal(Object.keys(WHE.HARMONIC_WORLDS).length, 6);

// 2. Encoding/decoding round trips + extreme valid parameter values + legacy lowercase hex
const samples = [
  { indices: [0, 0, 0], params: { intensity: 5, containment: 0, precision: 10, scale: 10 }, mods: { delay: false, conditional: false, bound: false, recursive: false } },
  { indices: [7, 9, 9], params: { intensity: 100, containment: 100, precision: 100, scale: 100 }, mods: { delay: true, conditional: true, bound: true, recursive: true } },
  { indices: [3, 8, 7], params: { intensity: 55, containment: 65, precision: 70, scale: 45 }, mods: { delay: false, conditional: false, bound: false, recursive: false } }, // Null Vessel
  { indices: [4, 2, 2], params: { intensity: 85, containment: 25, precision: 40, scale: 60 }, mods: { delay: true, conditional: false, bound: false, recursive: true } }, // Volatile blend
];
for (const s of samples) {
  const code = WHE.encodeBlueprint(s.indices, s.params, s.mods);
  assert.match(code, /^WA3-\d{3}-\d+-\d+-\d+-\d+-[0-9A-F]$/, 'Canonical uppercase hex');
  const parsed = WHE.parseBlueprintCode(code);
  assert.ok(parsed, `Round trip parse failed for ${code}`);
  assert.deepEqual(parsed.indices, s.indices);
  assert.deepEqual(parsed.params, s.params);
  assert.deepEqual(parsed.mods, s.mods);
  // Lowercase legacy compatibility
  const lowerParsed = WHE.parseBlueprintCode(code.toLowerCase());
  assert.ok(lowerParsed, 'Legacy lowercase hex parses identically');
  assert.equal(lowerParsed.blueprint, code, 'Normalized to canonical uppercase ID');
}

// 3. Reject invalid/out-of-bounds blueprint codes
for (const bad of ['', 'WA3-900-50-50-50-50-0', 'WA3-000-4-50-50-50-0', 'WA3-000-50-101-50-50-0', 'WA3-000-50-50-9-50-0', 'WA3-000-50-50-50-5-0', 'WA3-000-50-50-50-50-G', 'garbage']) {
  assert.equal(WHE.parseBlueprintCode(bad), null, `Must reject invalid code: ${bad}`);
}

// 4. All 8 aspect -> world mappings preserved exactly
const expectedAspectWorlds = {
  fire: 'ember', water: 'oceanic', air: 'celestial', earth: 'enchanted',
  lightning: 'ember', light: 'celestial', shadow: 'dreamscape', void: 'lunar',
};
WHE.PRIMARY_ASPECTS.forEach((aspect, i) => {
  const rec = WHE.translateBlueprint(WHE.encodeBlueprint([i, 0, 0], { intensity: 55, containment: 65, precision: 70, scale: 45 }, {}));
  assert.equal(rec.harmonic.worldId, expectedAspectWorlds[aspect.id], `Aspect ${aspect.id} maps to ${expectedAspectWorlds[aspect.id]}`);
});

// 5. All 6 worlds × 3 rings × 10 steps pitch & frequency consistency (within 0.1 Hz tolerance)
for (const wid of WHE.WORLD_ORDER) {
  const w = WHE.HARMONIC_WORLDS[wid];
  for (let r = 0; r < 3; r++) {
    for (let step = 0; step < 10; step++) {
      const pi = WHE.pitchInfo(w, r, step);
      assert.match(pi.note, /^[A-G][b#]?\d$/);
      assert.ok(pi.freqExact > 20 && pi.freqExact < 20000);
      assert.ok(Math.abs(pi.freq - pi.freqExact) <= WHE.FREQ_TOLERANCE_HZ);
    }
  }
}

// 6. Harmonic Blind Spot preserved: Null Vessel is harmonically consonant yet structurally fractured!
const nullRec = WHE.translateBlueprint('WA3-387-55-65-70-45-0');
assert.equal(nullRec.calculated.archetype, 'Null Vessel');
assert.equal(nullRec.calculated.outcome, 'Containment Fracture');
assert.equal(nullRec.harmonic.worldId, 'enchanted');
assert.equal(nullRec.harmonic.relationship, 'ANCHORED HARMONY');
assert.equal(nullRec.harmonic.isHarmonicBlindSpot, true, 'Consonant chord does not mask Containment Fracture');

// 7. Legacy formats: Bot Channel Card, URL hash, and whitmore.spell-datasheet.v1 JSON
const legacyCard = `WHITMORE ACADEMY · SPELL DATA SHEET\nArchetype: Null Vessel [wa3-387-55-65-70-45-0]\nMode: READ`;
assert.equal(WHE.parseBlueprintInput(legacyCard).blueprint, 'WA3-387-55-65-70-45-0');
assert.equal(WHE.parseBlueprintInput('#bp=WA3-387-55-65-70-45-0').blueprint, 'WA3-387-55-65-70-45-0');
const legacyJson = JSON.stringify({ schema: 'whitmore.spell-datasheet.v1', blueprint: 'WA3-387-55-65-70-45-0', translationVersion: '1.0.0' });
const parsedLegacyJson = WHE.parseBlueprintInput(legacyJson);
assert.equal(parsedLegacyJson.source, 'json');
assert.equal(parsedLegacyJson.versionCheck.compatible, true);

// 8. Translation version compatibility
assert.equal(WHE.isCompatibleTranslationVersion('1.0.0').compatible, true);
assert.equal(WHE.isCompatibleTranslationVersion('1.2.0').compatible, true);
assert.equal(WHE.isCompatibleTranslationVersion('2.0.0').compatible, false);

// 9. Composer hash parsing: blueprint-only, full preset, override, musical-only, invalid
const bpOnly = WHE.parseComposerHash('#bp=WA3-387-55-65-70-45-0');
assert.equal(bpOnly.ok, true);
assert.equal(bpOnly.kind, 'blueprint');
assert.equal(bpOnly.worldId, 'enchanted');
assert.deepEqual(bpOnly.rings, [4, 7, 5]);
assert.equal(bpOnly.isOverridden, false);

const fullMatch = WHE.parseComposerHash('#world=enchanted&rings=4,7,5&bp=WA3-387-55-65-70-45-0');
assert.equal(fullMatch.ok, true);
assert.equal(fullMatch.kind, 'preset');
assert.equal(fullMatch.isOverridden, false);

const fullOverride = WHE.parseComposerHash('#world=ember&rings=9,1,2&bp=WA3-387-55-65-70-45-0');
assert.equal(fullOverride.ok, true);
assert.equal(fullOverride.kind, 'preset');
assert.equal(fullOverride.isOverridden, true);
assert.equal(fullOverride.derivedWorldId, 'enchanted');
assert.deepEqual(fullOverride.derivedRings, [4, 7, 5]);
assert.equal(fullOverride.worldId, 'ember');
assert.deepEqual(fullOverride.rings, [9, 1, 2]);

const musicalOnly = WHE.parseComposerHash('#world=oceanic&rings=1,3,5');
assert.equal(musicalOnly.ok, true);
assert.equal(musicalOnly.kind, 'musical');
assert.equal(musicalOnly.blueprint, null);

assert.equal(WHE.parseComposerHash('#world=unknown&rings=1,2,3').ok, false);
assert.equal(WHE.parseComposerHash('#world=ember&rings=12,2,3').ok, false);
assert.equal(WHE.parseComposerHash('#bp=BAD').ok, false);
assert.equal(WHE.parseComposerHash('#nothing').kind, 'empty');

// 10. All 4 participating HTML files load the shared engine & cross-app links in every direction
const appFiles = [
  'Whitmore_Arcane_Composition_Lab_Rev03.html',
  'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html',
  'Whitmore_Threshold_Anomaly_Lab_Rev05.html',
  'Whitmore_Witches_Three_Laboratory.html',
];
for (const fname of appFiles) {
  const h = fs.readFileSync(path.join(rootDir, fname), 'utf8');
  assert.ok(h.includes('<script src="whitmore-harmonic-engine.js"></script>'), `${fname} loads shared engine`);
  assert.ok(h.includes('telegram-web-app.js'), `${fname} preserves Telegram SDK`);
  assert.ok(h.includes('laboratory-navigation.js'), `${fname} preserves shared navigation`);
  // Verify inline scripts parse cleanly
  [...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m) => new vm.Script(m[1]));
}

// 11. Threshold Lab links include full standardized #world=&rings=&bp= preset
const links = WHE.buildCrossAppLinks({ blueprint: 'WA3-387-55-65-70-45-0' });
assert.equal(links.composer, 'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html#world=enchanted&rings=4,7,5&bp=WA3-387-55-65-70-45-0');
assert.equal(links.arcaneLab, 'Whitmore_Arcane_Composition_Lab_Rev03.html#bp=WA3-387-55-65-70-45-0');
assert.equal(links.thresholdLab, 'Whitmore_Threshold_Anomaly_Lab_Rev05.html#bp=WA3-387-55-65-70-45-0');
assert.equal(links.witchesThree, 'Whitmore_Witches_Three_Laboratory.html#bp=WA3-387-55-65-70-45-0');

// 12. Exhaustive 800-combination determinism check
const allSeenWorlds = new Set();
const allSeenRels = new Set();
let blindSpotCount = 0;
for (let p = 0; p < 8; p++) {
  for (let b = 0; b < 10; b++) {
    for (let a = 0; a < 10; a++) {
      const code = WHE.encodeBlueprint([p, b, a], { intensity: 55, containment: 65, precision: 70, scale: 45 }, {});
      const r1 = WHE.translateBlueprint(code);
      const r2 = WHE.translateBlueprint(code);
      assert.deepEqual(r1.harmonic.rings, r2.harmonic.rings);
      assert.equal(r1.harmonic.worldId, r2.harmonic.worldId);
      assert.equal(r1.harmonic.relationship, r2.harmonic.relationship);
      allSeenWorlds.add(r1.harmonic.worldId);
      allSeenRels.add(r1.harmonic.relationship);
      if (r1.harmonic.isHarmonicBlindSpot) blindSpotCount++;
    }
  }
}
assert.equal(allSeenWorlds.size, 6);
assert.ok(blindSpotCount > 0, 'Ecosystem produces real Harmonic Blind Spots');

console.log('ALL UNIFIED HARMONIC INTEROPERABILITY PHASE 01 TESTS PASSED');
console.log(JSON.stringify({
  schemaVersion: WHE.SCHEMA_VERSION,
  translationVersion: WHE.TRANSLATION_VERSION,
  combinationsVerified: 800,
  worldsReached: [...allSeenWorlds],
  relationshipsSeen: [...allSeenRels],
  harmonicBlindSpotsInBaseSweep: blindSpotCount,
  nullVesselLinks: links,
}, null, 2));
