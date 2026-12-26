# Reverse Mirror — Whitmore Academy Laboratories

A static collection of seven fictional Whitmore Academy laboratories and arcane instruments. No build step or framework is required; the official Telegram Web App SDK is used only for its optional native BackButton integration.

## Platform release 0.5.0

All seven applications provide a portal return link and a direct application selector, with the current application identified in the selector. Navigation stays in the current window and works independently of Telegram; loading the optional SDK does not block it. In Telegram, the official Web App SDK BackButton also returns to the portal and is hidden on the portal itself. Application revision numbers are tracked independently.

## Academic Laboratories

| Laboratory | Revision | File |
|---|---|---|
| Anomalous Composition | 03 | `Whitmore_Anomalous_Composition_Rev03.html` |
| Arcane Composition Lab | 03 | `Whitmore_Arcane_Composition_Lab_Rev03.html` |
| Threshold Construction Lab | 04 | `Whitmore_Threshold_Lab_Revision_04.html` |
| The Witches Three | 02 | `Whitmore_Witches_Three_Laboratory.html` |

## Arcane Instruments

| Instrument | Revision | File |
|---|---|---|
| The Composer — Chromatic Resonance | 004 | `Reliqua_The_Composer_Rev04.html` |
| The Composer — Harmonic Palettes | 008 | `Reliqua_The_Composer_Harmonic_Palettes_Rev05.html` |
| The Composer — Harmonic Worlds | 010 | `Reliqua_The_Composer_Harmonic_Worlds_Rev10.html` |

All three Composer instruments retain their supplied scales, palettes, audio synthesis, ring and core interactions, and visual effects. Platform integration adds the shared navigation and Telegram SDK, viewport safe-area spacing, 44px button targets, and canvas overscroll containment. Animation and audio are paused while an instrument is hidden or being left; active touches, sustained hold timers, drones, and core holds are canceled. Animation and previously enabled audio resume when the instrument is visible again without restarting stopped playback.

Harmonic Palettes — Harp Resonance · Revision 008 retains the existing `Rev05.html` URL. Tap the outer and middle ring dots for Strum and Chime; tap the inner ring dot for a plucked harp note or hold it for a continuous ascending/descending harp arpeggio. Drag a ring to tune it and press the core to manifest resonance.

Harmonic Worlds — Revision 010 supersedes Expanded Harmonics (Revision 009) as the main harmonic instrument (`INSTRUMENT 03`). It combines six distinct modal/pentatonic musical worlds with full-bleed reactive environments, procedural ambient floor beds tied to `Vivid`/`Quiet`, instant tap-to-jump-and-play with luminous jump-trail arcs, world-tuned portamento hold-and-glide, sustained Strum/Chime/Harp articulations, converging Resonance Core audio, six bespoke manifestation sculptures, A/B crossfading `ConvolverNode` reverb, priority voice-stealing, fast brickwall ceiling limiting, cached high-DPI rendering, keyboard controls, reduced-motion support, and cross-app `#world=...&rings=...&bp=...` preset loading. `Reliqua_The_Composer_Expanded_Harmonics_Rev09.html` remains in the repository as an unlisted archival baseline for link compatibility.

Platform `0.5.0` connects **Arcane Composition Lab — Revision 03** (`LABORATORY 01`, with spin-dial multi-axis blending, Read vs. Release fields, Spell Data Sheets, AI reading/deconstruction prompts, and live Harmonic Worlds translation), **The Witches Three — Revision 02** (`LABORATORY 04`, keeping `Whitmore_Witches_Three_Laboratory.html`, adding draggable Laura/Mara orbits, radial Heather channeling, feedback coupling, and `WA3-...` blueprint deconstruction), and **Harmonic Worlds — Revision 010** (`#world=...&rings=...&bp=...` loader). `Whitmore_Arcane_Composition_Lab_Rev02.html` remains as an unlisted archival file for link compatibility.

The central entry point is [`index.html`](index.html). [`manifest.json`](manifest.json) provides a machine-readable application registry.

## Local testing

No build step or package installation is required.

1. Open `index.html` directly in a modern browser.
2. Confirm that all seven application cards open their respective HTML files.
3. Optionally serve the folder over HTTP to test the same relative-URL behavior used by GitHub Pages:

   ```powershell
   python -m http.server 8000
   ```

   Then visit `http://localhost:8000/`.

Use a current browser with JavaScript, Canvas, Pointer Events, Web Audio, and `localStorage` support. Enable instrument audio using its sound button; multiple simultaneous ring interactions require a multitouch-capable device. The laboratories export JSON locally and do not require a server API.

## Mobile usability

The portal and laboratories include touch-oriented 44px targets, expanded range-slider interaction areas, and safe-area-aware spacing for mobile browsers and Telegram WebViews. Witches Three station navigation remains visible across narrow screens, with separate controls for Laura, Heather, Mara, and the coven.

## GitHub Pages deployment

After the repository is approved and initialized by the project owner:

1. Commit and push the project to a GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, select **Deploy from a branch**.
4. Select the repository's default branch and the `/ (root)` folder.
5. Save the configuration.

The portal will normally be available at `https://<owner>.github.io/<repository>/` and the registry at `https://<owner>.github.io/<repository>/manifest.json`.

All laboratory links use relative paths, so the project works from a GitHub Pages repository subpath.

## Telegram Mini App preparation

The laboratory files remain static and use no external frameworks or backend services. Their optional native BackButton integration loads Telegram's official Web App SDK:

- Navigation remains available in ordinary browsers if the Telegram SDK is absent.
- Serve the project over HTTPS for Telegram WebView integration.
- Use the existing `manifest.json` registry for launch configuration.

Do not place Telegram bot tokens or private API credentials in browser-side code.
