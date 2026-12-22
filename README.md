# Reverse Mirror — Whitmore Academy Laboratories

A static, dependency-free collection of four fictional Whitmore Academy interactive laboratory applications. The repository is designed for direct browser use and future Telegram Mini App integration.

## Laboratories

| Laboratory | Revision | File |
|---|---|---|
| Anomalous Composition | 03 | `Whitmore_Anomalous_Composition_Rev03.html` |
| Arcane Composition Lab | 02 | `Whitmore_Arcane_Composition_Lab_Rev02.html` |
| Threshold Construction Lab | 04 | `Whitmore_Threshold_Lab_Revision_04.html` |
| The Witches Three | Prototype | `Whitmore_Witches_Three_Laboratory.html` |

The central entry point is [`index.html`](index.html). [`manifest.json`](manifest.json) provides a machine-readable application registry.

## Local testing

No build step or package installation is required.

1. Open `index.html` directly in a modern browser.
2. Confirm that all four laboratory cards open their respective HTML files.
3. Optionally serve the folder over HTTP to test the same relative-URL behavior used by GitHub Pages:

   ```powershell
   python -m http.server 8000
   ```

   Then visit `http://localhost:8000/`.

Use a current browser with JavaScript, Canvas, and `localStorage` support. The laboratories export JSON locally and do not require a server API.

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

The laboratory files are static and require no external JavaScript or CSS packages. A future integration can:

- Add a Telegram Web App SDK script after obtaining the official SDK;
- Initialize the SDK only in a Telegram context;
- Preserve existing direct-browser behavior when the SDK is absent;
- Serve all assets from the same HTTPS origin;
- Use the existing `manifest.json` registry for launch configuration.

Do not place Telegram bot tokens or private API credentials in browser-side code.
