# Winter Glass

A fullscreen Three.js snow globe with a procedural fir, glass shell, walnut pedestal, animated lights and particle greetings. The scene uses no external models or texture files. JavaScript builds the geometry, environment map, wood grain, inlay and background.

## Run locally

Use Node.js 22.12 or newer and npm. From the project folder run

```sh
npm install
npm run dev
```

Open the URL Vite prints. Tap or click the globe, reverse a horizontal drag, or press Space. On a phone, shake twice in opposite directions. If the phone icon appears, tap it to request motion access. Touch still works after denial. Device motion depends on browser and hardware support and generally requires HTTPS. Localhost is suitable for development on the same device.

The first interaction dismisses the English and Spanish hint. The speaker icon in the top right toggles a looping music-box performance of *Silent Night*. Playback starts only on request, pauses in a hidden tab and resumes if still enabled.

## Music and resolution

The included `src/silent-night.mp3` is a local instrumental rendering of Franz Xaver Gruber’s public-domain [Stille Nacht melody (1818)](https://hymnary.org/tune/stille_nacht_gruber), also published in the [1918 Army and Navy Service Book, no. 6](https://hymnary.org/hymn/ANSB1918/6). It uses the tune alone, with no samples or third-party recording. Vite copies the MP3 into the deployment.

Rendering targets up to 3840 × 2160 on desktop and 2.5 megapixels on touch devices. Standard-density desktop displays can supersample up to 1.25× per axis. The offscreen scene still adapts to frame rate while the visible canvas stays stable.

## Build and share

```sh
npm run build
npm run preview
```

Publish the contents of `dist/`. Use an HTTP server for ES modules. The normal build bundles Three.js and the Noto fonts from npm. Vite uses relative asset URLs so the same output works under a repository path.

- **Netlify** — Drop the built `dist` folder into Netlify Drop, or connect the repository with build command `npm run build` and publish directory `dist`.
- **Vercel** — Import the repository as a Vite project, build with `npm run build` and select `dist` as the output directory.
- **GitHub Pages** — Keep the full source on `main`. In Settings → Pages → Build and deployment → Source, choose **GitHub Actions**. The workflow in `.github/workflows/pages.yml` tests and builds each push to `main` and publishes only `dist/`. Use the Actions tab to rerun it manually if you enabled Pages after pushing. Commit `package-lock.json` once generated so the workflow can use `npm ci`. Generated ZIPs, `dist/` and `node_modules/` stay out of Git.

Share the resulting public HTTPS address. The preview URLs printed by Vite are local.

### CDN build

When only Vite is installed, use `npm run dev:cdn` or `npm run build:cdn`. This mode uses an import map, Three.js 0.180.0 from jsDelivr and Noto stylesheets from Google Fonts. It requires internet access in the visitor's browser. The supplied `snow-globe-web.zip` uses this mode. Extract it and deploy its contents with `index.html` at the site root. For a self-hosted build use the normal installation and build above.

## How it works

- `src/main.js` starts the renderer, advances the sequence, cancels stale font work and pauses on hidden tabs.
- `src/scene.js`, `atmosphere.js` and `lighting.js` manage camera framing, floating dust, the studio environment, bloom and tabletop reflection.
- `src/globe.js`, `tree.js` and `decorations.js` build the snow bed, glass, base, individual needle sprays, ornaments, lights, star and gifts.
- `src/input.js`, `physics.js` and `animation.js` implement gesture filtering, spring dynamics and the interruptible nine-second timeline.
- `src/simulation.js` and `particles.js` simulate snow and glitter in local sphere coordinates and draw them in batches.
- `src/languages.js` contains the shuffle bag and the 30 configurable greetings. Each row has a language code, complete phrase and optional font family. Keep at least six distinct entries. Add corresponding font imports in `fonts.js` and update the optional CDN stylesheet list in `vite.config.js` when adding new scripts.
- `src/shaping.js` loads fonts and rasterizes intact phrases. `letters.js` samples the resulting ink and animates the points in a camera-facing plane. Slow font downloads hold the sequence before assembly so the reading interval stays intact.
- `src/fonts.js` loads each font stylesheet on demand. `main.js` prepares the next greeting while the globe rests, so a shake normally starts with its phrases ready.
- The glass in `globe.js` tints the framebuffer with blending instead of Three.js transmission, which would draw the whole scene twice. It must stay the first blended object (`renderOrder` -1).
- `lighting.js` links all shader programs in parallel before the first frame. Add new full-screen materials to its `compile` list.
- `src/responsive.js` adjusts pixel and particle budgets. It lowers resolution when a phone stays below 45 fps and restores it if that did not help, as under a 30 Hz low power cap. Reduced motion disables camera drift, rotation, wobble and particle travel. `src/fallback.js` provides a simpler interactive Canvas version if HDR WebGL2 is unavailable.
- `src/display.js` keeps the controls and timeline running on Canvas2D while WebGL is lost. After restoration it rebuilds the studio environment and switches back after drawing a new frame. Resolution trials only resize offscreen targets.

## Verification

To check automatic quality changes, run the globe on a 30 Hz display for a minute. The canvas should stay visible without repeated sharpness changes. To simulate a GPU interruption during a greeting, run this snippet in the browser developer console on a WebGL2 device. The Canvas version should appear briefly, then the 3D globe should return without navigation.

```js
const gl = document.querySelector('canvas[tabindex]').getContext('webgl2')
const loss = gl?.getExtension('WEBGL_lose_context')
if (loss) {
  loss.loseContext()
  setTimeout(() => loss.restoreContext(), 1500)
}
```

Run `npm test` for language coverage, text drawing calls with a simulated canvas, viewport math, input handling, repeated impulses, containment and timing. Run `npm run test:shaders` with `glslangValidator` on PATH for a standalone GLSL ES compilation check.

For a visual release check, open the production preview in landscape and portrait. Shake again during text assembly and dissolution. Check that the letters stay inside the sphere, that accents and joined scripts remain legible and that the globe returns to idle. Test the HTTPS site on a phone with motion permission granted and denied. Verify reduced motion, tab suspension and frame rates on target hardware.

## Dependencies

Three.js is MIT licensed. The Noto Serif families and Noto Naskh Arabic are distributed through Fontsource under the SIL Open Font License. The local build copies dependency license files to `dist/licenses`. Vite is the development and build tool.
