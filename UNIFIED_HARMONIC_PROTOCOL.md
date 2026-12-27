# Whitmore Academy — Unified Harmonic Translation & Blueprint Protocol

**Phase 01 · Schema `whitmore.blueprint.v1` · Translation Version `1.0.0`**

> **Canon boundary:** All numerical values, aspect-to-world mappings, ring equations, and interpretive cues are illustrative experimental gameplay abstractions — **not** established quantitative Reliqua canon. Pleasing musical harmony never implies spell stability or safety.

## 1. Authoritative Shared Engine

Single dependency-free UMD module: [`whitmore-harmonic-engine.js`](whitmore-harmonic-engine.js).

Consumed by all four participating applications:
- `Whitmore_Arcane_Composition_Lab_Rev03.html` — **constructs & measures**
- `Reliqua_The_Composer_Harmonic_Worlds_Rev10.html` — **expresses & improvises**
- `Whitmore_Threshold_Anomaly_Lab_Rev05.html` — **tests, observes & escalates**
- `Whitmore_Witches_Three_Laboratory.html` — **deconstructs & finds weaknesses**

Works directly in browsers (`window.WhitmoreHarmonicEngine`), in Node tests (`require` / `createRequire`), and on static GitHub Pages with zero build step or external APIs.

## 2. Five-Layer Data Separation

| Layer | Field | Purpose |
|---|---|---|
| 1. Original blueprint | `original` | Immutable user inputs (`blueprint`, `indices`, `params`, `mods`, `source`) |
| 2. Calculated properties | `calculated` | Authoritative Rev 03 magical readouts (`correspondence`, `access`, `capacityLoad`, `tolerance`, `magnitude`, `margin`, `persistence`, `backlash`, `outcome`, `archetype`) |
| 3. Derived harmonic config | `harmonic` | World, 3 ring positions (`0–9`), note names, frequencies (`±0.1 Hz` tolerance), interval relationship, performance cue, `isHarmonicBlindSpot` |
| 4. Musical override | `musicalOverride` | Intentional Composer improvisation/overrides (`worldId`, `rings`), stored separately from `original` |
| 5. Lab observations | `labObservations` | App-specific findings (Threshold test conditions/escalations, Witches Three coven weaknesses & fragility, live Composer performance) |

## 3. WA3 Blueprint Wire Format

```
WA3-<P><B><A>-<I>-<C>-<Prc>-<S>-<M>
```

- `P`: Primary aspect (`0–7`: Fire, Water, Air, Earth, Lightning, Light, Shadow, Void)
- `B`: Secondary blend (`0–9`: Pure, 8 aspects, Resonant)
- `A`: Architecture/Delivery (`0–9`)
- `I`: Intensity (`5–100`), `C`: Containment (`0–100`), `Prc`: Precision (`10–100`), `S`: Scale (`10–100`)
- `M`: Modifier bitmask hex (`1=Delay`, `2=Conditional`, `4=Bound`, `8=Recursive`)
- Canonical output uses **uppercase hex** (`A–F`). Parsers remain fully backward-compatible with legacy **lowercase hex** (`a–f`), Bot Channel Cards, `#bp=` URL hashes, and `whitmore.spell-datasheet.v1` JSON sheets.

## 4. Authoritative Harmonic Translation (`v1.0.0`)

### Aspect → Harmonic World & Register Biases

| Aspect | World | Root / Mode | Scale Intervals | Strum Bias | Harp Bias |
|---|---|---|---|---:|---:|
| Fire | Ember (*The Eternal Forge*) | G3 · Phrygian | `0, 1, 4, 7, 10` | `0` | `0` |
| Water | Oceanic (*The Abyssal Tide*) | F3 · Dorian | `0, 3, 5, 7, 9` | `0` | `0` |
| Air | Celestial (*The Astral Expanse*) | C4 · Lydian | `0, 2, 6, 7, 11` | `+2` | `+2` |
| Earth | Enchanted (*The Living Glade*) | B♭3 · Yo Mode | `0, 2, 5, 7, 9` | `-1` | `-1` |
| Lightning | Ember (*The Eternal Forge*) | G3 · Phrygian | `0, 1, 4, 7, 10` | `+3` | `+2` |
| Light | Celestial (*The Astral Expanse*) | C4 · Lydian | `0, 2, 6, 7, 11` | `+1` | `0` |
| Shadow | Dreamscape (*The Reverie*) | A3 · Aeolian | `0, 2, 3, 7, 10` | `0` | `-1` |
| Void | Lunar (*The Silent Observatory*) | D3 · Hirajoshi | `0, 2, 3, 7, 8` | `-1` | `0` |

### Three-Ring Mapping (`0–9`, clamped integers)

- **Outer ring (Strum / Aspect):** `round(clamp(((intensity - 5) / 95) * 9 + strumBias, 0, 9))`
- **Middle ring (Chime / Architecture):** `archIndex` (`0–9`)
- **Inner ring (Harp / Modulation):** `round(clamp((persistence + containment) / 20 + harpBias, 0, 9))`
- **Pitch:** `semitone = scale[step % 5] + 12 * floor(step / 5) + 12 * octaveShift[ring]`, `freq = root * 2^(semitone / 12)` (`freqToleranceHz = 0.1`).

## 5. Cross-App Hash Protocol & Overrides

- **Composer (`Reliqua_The_Composer_Harmonic_Worlds_Rev10.html`):**
  - `#bp=WA3-...` → derives exact world & 3 rings using `whitmore-harmonic-engine.js`.
  - `#world=<id>&rings=<a>,<b>,<c>&bp=WA3-...` → loads preset and flags `isOverridden: true` if supplied values differ from the blueprint's derived config.
  - `#world=<id>&rings=<a>,<b>,<c>` → loads pure musical preset with no spell blueprint.
  - Invalid/incomplete hashes emit `preset:error` and display non-disruptive status text. Audio **never** auto-plays on load.
- **Labs (`Rev 03`, `Threshold Rev 05`, `Witches Three`):** accept `#bp=WA3-...` on initial load and `hashchange`.

## 6. Discrepancies Found & Resolved

1. **Threshold Lab → Composer bug:** `Threshold Lab` previously sent `#bp=WA3-...` alone, which the Composer ignored. Fixed on both ends: Threshold Lab now sends full `#world=...&rings=...&bp=...` presets **and** Composer derives full configs from `#bp=` alone.
2. **Missing transfer link:** `Arcane Composition Lab Rev 03` now links directly to `Threshold Lab Rev 05` (`#bp=WA3-...`), completing full 4-way navigation.
3. **Hex case mismatch:** `Rev 03` emitted lowercase `a–f` while `Threshold` and `Witches Three` uppercased `A–F`. Standardized output to uppercase; parsers accept both.
4. **Duplicated tables & formulas:** Consolidated overlapping definitions from `Rev 03`, `Threshold Rev 05`, and `Witches Three` into `whitmore-harmonic-engine.js`.
5. **Composer override & restore:** Added compact, hidden-by-default preset bar (only shown when a preset/blueprint is loaded) with `Override` badge, `Restore Derived`, `Copy Musical Preset`, and return links.

## 7. Composer `EventBridge` Events (Future Resonance Chamber Contract)

Existing events preserved verbatim:
- `ring:tune` (`ring`, `step`, `freq`, `note`, `speed`, `fromInertia`, `fromGlide`, `fromJump`, `fromAngle`, `toAngle`)
- `ring:flick`, `articulate:strum`, `articulate:chime`, `articulate:harp`
- `core:charge`, `core:manifest`, `core:cancel`
- `world:change`, `audio:state`, `audio:resumed`, `env:intensity`, `lifecycle:pause`

New interoperability events:
- `preset:loaded` (`kind`, `worldId`, `rings`, `blueprint`, `derivedWorldId`, `derivedRings`, `isOverridden`, `warnings`)
- `preset:override` (`blueprint`, `worldId`, `rings`, `isOverridden`)
- `preset:restored` (`blueprint`, `worldId`, `rings`)
- `preset:error` (`error`, `raw`)

## 8. Standalone Offline HTML Export Procedure

GitHub Pages serves `whitmore-harmonic-engine.js` alongside the four HTML files so all live web apps share a single source of truth with zero build step.

When exporting a **self-contained offline HTML edition** (for example, into `C:\Users\Sigma\Reliqua` or for offline archival), embed the exact contents of `whitmore-harmonic-engine.js` inline so standalone files never maintain divergent copies of the engine:

1. **Read the authoritative engine verbatim:** `whitmore-harmonic-engine.js` from the repo root.
2. **Replace the external script tag** `<script src="whitmore-harmonic-engine.js"></script>` with `<script>\n<contents of whitmore-harmonic-engine.js>\n</script>` (escape any literal `</script>` if ever added to the engine; currently none exist).
3. **Strip portal/Telegram chrome** for pure offline editions (remove `<link rel="stylesheet" href="laboratory-navigation.css">`, `<nav class="lab-navigation">...</nav>`, `<script src="https://telegram.org/js/telegram-web-app.js" async></script>`, and `<script src="laboratory-navigation.js" defer></script>`).
4. **Verify syntax & zero external links** with Node (`new vm.Script(...)` on every inline `<script>` block).

Reference Python exporter (run from any directory without modifying the repository):

```python
import pathlib, re

repo = pathlib.Path(r'C:\Users\Sigma\Telebots')
out_dir = pathlib.Path(r'C:\path\to\offline-exports')
engine = (repo / 'whitmore-harmonic-engine.js').read_text(encoding='utf-8')
assert '</script' not in engine.lower(), 'Escape closing script tags before inlining'

apps = [
    'Whitmore_Arcane_Composition_Lab_Rev03.html',
    'Reliqua_The_Composer_Harmonic_Worlds_Rev10.html',
    'Whitmore_Threshold_Anomaly_Lab_Rev05.html',
    'Whitmore_Witches_Three_Laboratory.html',
]

out_dir.mkdir(parents=True, exist_ok=True)
for name in apps:
    html = (repo / name).read_text(encoding='utf-8')
    tag = '<script src="whitmore-harmonic-engine.js"></script>'
    assert tag in html, f'Missing engine tag in {name}'
    html = html.replace(tag, f'<script>\n{engine}\n</script>', 1)
    html = re.sub(r'\s*<link\s+rel="stylesheet"\s+href="laboratory-navigation\.css"\s*/?>', '', html)
    html = re.sub(r'\s*<nav\s+class="lab-navigation"[^>]*>.*?</nav>', '', html, flags=re.S)
    html = re.sub(r'\s*<script\s+src="https://telegram\.org/js/telegram-web-app\.js"[^>]*></script>', '', html)
    html = re.sub(r'\s*<script\s+src="laboratory-navigation\.js"[^>]*></script>', '', html)
    (out_dir / name).write_text(html, encoding='utf-8')
    print(f'EXPORTED {name} ({len(html)} bytes)')
```

Verify exported files before archiving:

```powershell
node -e "const fs=require('fs'),vm=require('vm'),p=require('path');const d='C:\\path\\to\\offline-exports';for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.html'))){const h=fs.readFileSync(p.join(d,f),'utf8');for(const m of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);if(/https?:\/\//.test(h))throw new Error('External URL in '+f);console.log('OK',f);}"
```

Do **not** edit the inlined engine inside an exported file directly; always change `whitmore-harmonic-engine.js` in the repository and re-export.

## 9. Shared vs. Lab-Specific Calculations

- **Shared (`whitmore-harmonic-engine.js`):** Blueprint codec, blend matrix, Rev 03 conditional manifestation & output profile, aspect-to-world mapping, ring calculation, frequencies, interval classification, performance cues, cross-app URLs.
- **Lab-specific (intentionally separate):**
  - *Threshold Lab:* crossing energy demand, anchor stability, anomaly risk, theoretical confidence, `Void`/`Abyss`/`Threshold` escalation, sculptural visual dials.
  - *Witches Three:* Laura/Heather/Mara spatial orbit/proximity physics, feedback surge/initiation lock, coven weakness critiques, fragility tier.
  - *Harmonic Worlds:* synthesis timbres, dual-`ConvolverNode` reverb, ambient beds, particle/environment rendering, live gestures.
