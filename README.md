# Human Tales

A Gorilla-Tag-style VR game prototype with a human character. The repository started as the desktop browser demo, migrated from a single inline script into a Vite + ES-module project with **no intentional gameplay changes**, and now has a **WebXR mode for Meta Quest 3** (roadmap Phase 2: Enter VR, controller-driven arms, headset grab and put-on, interim thumbstick locomotion, comfort settings). See **[XR.md](XR.md)** for how to run it on a Quest and, importantly, what has *not* yet been verified on a real headset.

Not in this version, on purpose: arm-swing locomotion, new avatars, monsters, game modes, multiplayer, a three.js upgrade. three.js is pinned to **0.128.0**.

## Requirements
- Node.js 18 or newer (developed against Node 22), npm 9+

## Install
```bash
npm install
```
This installs `three@0.128.0` (exact pin) and `vite`. Commit the `package-lock.json` that npm creates. This archive does not contain one, because it was produced offline.

## Run (development)
```bash
npm run dev
```
Open the printed URL (default http://localhost:5173). Controls, as in the original demo: look with the mouse; in the bedroom click-and-hold the headset on the desk and bring it to your face; in the game click to lock the mouse, tap **Q**/**E** alternately to swing your arms and move, **F** at a pedestal to try/wear a cosmetic.

## VR (Meta Quest 3)
WebXR needs HTTPS or `localhost`. Quickest route: `npm run dev`, `adb reverse tcp:5173 tcp:5173`, open `http://localhost:5173` in the Quest Browser, press **Enter VR**. Full steps, controls and settings are in [XR.md](XR.md).

## Production build
```bash
npm run build      # outputs dist/ (relative paths, base './', sourcemaps on)
npm run preview    # serves dist/ locally to check the build
```
`dist/` is plain static files and can be hosted anywhere.

## Tests
```bash
npm test               # legacy-vs-modular equivalence, negative controls, behaviour assertions (Node only, ~25 s)
npm run test:static    # syntax + TypeScript name-resolution check of src/ (needs `typescript`, installed as a devDependency)
npm run test:browser   # real Chromium load test of the old and new pages (needs `npm i -D playwright && npx playwright install chromium`)
npm run test:xr        # WebXR layer: unit tests, session tests on a fake headset, 18 planted-bug negative controls (Node only)
npm run test:all       # everything
```
`test:browser` also runs the page with a **fake `navigator.xr`** (Enter VR, session, frames, grab → put-on → game, exit, re-enter). These tests use a **recording stand-in for three.js** (no WebGL) or a small stand-in with real transform maths. They prove the new modules make the same three.js/DOM calls as the legacy script and that the collision/shop/intro logic behaves identically. They do **not** prove how it looks. See `MIGRATION.md` for exactly what is and isn't covered.

## Project layout
```
human-tales/
├── index.html                 Vite entry (same DOM as the legacy page)
├── package.json               three pinned to exactly 0.128.0; vite ^5; scripts
├── vite.config.js
├── .gitignore
├── README.md                  install / run / build / test
├── MIGRATION.md               how the split was done, what changed, what was tested
├── XR.md                      WebXR / Quest 3: run it, controls, design, tests, what is unverified
├── public/                    static assets (empty placeholder)
├── legacy/                    byte-exact originals + checksums (never edited)
│   ├── human-tales-demo.html
│   ├── human-tales-demo.js    the inline script, extracted verbatim
│   ├── unreal/FakeQuestHeadset.{h,cpp}
│   ├── SHA256SUMS
│   └── README.md
├── src/
│   ├── main.js
│   ├── core/    renderer helpers audio scene textures geometry state loop
│   ├── ui/      dom hud styles.css
│   ├── avatar/  materials ik hands arms body head cosmetics avatar
│   ├── player/  input intro controls firstPersonArms movement
│   ├── xr/      index session panels richtext math settings gamepad support state ui   (WebXR layer)
│   ├── shop/    catalog shop
│   ├── physics/ colliders collision
│   └── world/   bedroom heightfield outdoors exteriorTextures decorate mirror house
└── tests/
    ├── run.mjs                npm test: equivalence + negative controls + behaviour assertions
    ├── static-check.mjs       npm run test:static
    ├── graph-check.mjs        module-graph check (used by run.mjs)
    ├── equivalence.mjs        runs ONE build (legacy or modular) against the recording mock
    ├── lib/mock.mjs, lib/scenario.mjs
    ├── xr/      unit.mjs session.mjs mutations.mjs lib/{mini-three,fake-xr}.mjs   npm run test:xr
    └── browser/run.mjs, browser/shim-core.js, browser/fake-xr-page.js   npm run test:browser (real Chromium, stubbed three)
```

## Roll-back / reference
`legacy/` holds the original single-file page and script, byte-for-byte, with checksums (`cd legacy && sha256sum -c SHA256SUMS`). Open `legacy/human-tales-demo.html` in a browser (needs internet for three.js from cdnjs) to compare against the migrated build.
