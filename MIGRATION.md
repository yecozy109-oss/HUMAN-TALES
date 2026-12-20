# Migration notes: single-file demo → Vite + ES modules

Scope: **Phases 1–2 only** (freeze, then a zero-behaviour-change split). No WebXR, multiplayer, monsters, or three.js upgrade.

## Phase 1: freeze
- `legacy/human-tales-demo.html` is a byte-exact copy of the published demo (SHA-256 `4a2c35091d6ee5dd08adc8fcaa524302fcd1b342daf5ae1acff92885e8f8d7eb`).
- `legacy/human-tales-demo.js` is the inline `<script>` extracted verbatim (SHA-256 `fa1fbb8bf8f7c6d5ca4421c54c56c53bc8cb777f20302a86da6ce84e51da9c0b`).
- The Unreal headset actor (`FakeQuestHeadset.h/.cpp`) is kept in `legacy/unreal/`.
- A separate working backup of the HTML was made before any work. The original Claude Artifact was **not modified or republished**.
- `legacy/SHA256SUMS` lets anyone verify all four files.

## Phase 2: split
The split was done **mechanically**, not by hand-rewriting: a script (TypeScript compiler API, symbol-resolved) cut the legacy script's top-level statements into modules and copied each statement's text unchanged. The only edits it made are listed below.

### The complete list of textual changes
1. **`import` / `export` lines added** so each module sees what it used to see as a global.
2. **Cross-module reassigned `let`s moved onto one object, `G`** (`src/core/state.js`). An ES module cannot assign to a binding it imported, so a top-level variable that is *assigned from a different module* is stored as `G.name` and every reference is rewritten to `G.name`. Affected variables: `AC, state, held, putOn, holdD, mx, my, yaw, pitch, avatar, gHemi, dav, swing, pav, lastPed`. Initial values are the legacy ones. Other `let`s stay module-local (`putT`, `putDone`, `worn`, `waterT`, `FF`, `curFloor`) and are exported only where another module reads them.
3. **Multi-declarator statements split** (`const a=1,b=2;` → one statement per name) so each name can be exported or placed independently.
4. Trailing same-line comments stay with their statement.

Nothing else was touched: no renamed functions, no changed constants, no reformatting. The arm IK (`src/avatar/ik.js`), collision (`src/physics/`), shop and intro code are copied text.

### Module map
| Module | Lines | Exports | What it holds |
|---|---:|---|---|
| `src/avatar/arms.js` | 16 | `buildArmStatic` | Static arm geometry (`buildArmStatic`) |
| `src/avatar/avatar.js` | 22 | `makeAvatar` | `makeAvatar` (player, mirror body and display model) |
| `src/avatar/body.js` | 6 | `bodyGeo` | Torso profile and body geometry |
| `src/avatar/cosmetics.js` | 59 | `makeHair`, `makeHeadphones`, `makeCap`, `makeBeanie`, `makeTopHat`, `makeCrownCos`, `makeShades`, `makeScarf`, … | Hair, hats, headphones, glasses, scarf |
| `src/avatar/hands.js` | 13 | `makeHand` | 3-finger hand |
| `src/avatar/head.js` | 23 | `hz`, `makeHead` | Head and face |
| `src/avatar/ik.js` | 6 | `seg`, `ik` | Two-bone arm IK (`seg`, `ik`), copied unchanged |
| `src/avatar/materials.js` | 10 | `skin`, `tee`, `fpSleeve`, `hoodM`, `Y` | Skin, T-shirt, sleeve, hoodie materials |
| `src/core/audio.js` | 7 | `tone`, `bootSound` | `tone`, `bootSound` (WebAudio) |
| `src/core/geometry.js` | 16 | `TX`, `blobGeo`, `mergeG` | `TX` matrix helper, `blobGeo` (lumpy icosphere), `mergeG` (geometry merger) |
| `src/core/helpers.js` | 22 | `rand`, `tex`, `speckle`, `ALLM`, `S`, `capGeo`, `mesh`, `RB` | `rand`, `tex` (canvas-texture factory), `speckle`, material factory `S`, rounded-box / capsule / mesh helpers |
| `src/core/loop.js` | 43 | `loop` | Clock and the per-frame `loop()` |
| `src/core/renderer.js` | 14 | `R`, `cam` | WebGLRenderer `R`, camera `cam`, resize handler |
| `src/core/scene.js` | 11 | `scene`, `room`, `arena` | `scene`, `room`, `arena` roots |
| `src/core/state.js` | 20 | `G` | `G`: shared mutable state object (see MIGRATION.md) |
| `src/core/textures.js` | 24 | `floorT`, `wallT`, `woodT`, `fabric`, `poster1`, `poster2`, `screenT`, `keysT`, … | Procedural canvas textures (floor, wall, wood, fabric, posters, screen, keys, sky) |
| `src/main.js` | 19 | (side effects only) | Entry point: imports every module in the legacy boot order, then starts the loop |
| `src/physics/colliders.js` | 3 | `walls`, `ramps` | Wall and ramp collider tables |
| `src/physics/collision.js` | 14 | `floorAt`, `pushOut` | `floorAt`, `pushOut` (height-aware collision, stairs) |
| `src/player/controls.js` | 13 | `vel`, `gameKey` | Arm-swing velocity vector and the in-game key handler |
| `src/player/firstPersonArms.js` | 20 | `fpArms` | First-person arms |
| `src/player/input.js` | 23 | `keys` | Mouse / keyboard / wheel listeners, `keys`, ray |
| `src/player/intro.js` | 38 | `putT`, `putDone`, `animatePutOn`, `armsRoom`, `onPutOn` | Headset grab, 15 cm put-on gate, fade, boot sound, title |
| `src/player/movement.js` | 24 | `curFloor`, `moveWorld` | Arm-swing locomotion `moveWorld` and `curFloor` |
| `src/shop/catalog.js` | 7 | `SLOT`, `COST`, `NAME`, `peds`, `spin` | Cosmetic slots, costs, names, pedestal list |
| `src/shop/shop.js` | 16 | `worn`, `equip`, `usePed` | Coins, worn/owned, `equip`, `usePed`, mirror refresh |
| `src/ui/dom.js` | 6 | `$`, `hud`, `fade`, `scr`, `lens` | DOM handles: `$`, `hud`, `fade`, `scr`, `lens` |
| `src/ui/hud.js` | 5 | `defaultHud` | Initial bedroom HUD text and the default in-game HUD string |
| `src/world/bedroom.js` | 154 | `dark`, `sky`, `bulbs`, `hs`, `hsHome`, `glow`, `dust` | Bedroom, desk, headset, monitor, bean bag |
| `src/world/decorate.js` | 34 | `windU`, `decorate` | Wind uniform `windU` and `decorate()` (scenery placed with the heightfield and keep-out zones) |
| `src/world/exteriorTextures.js` | 11 | `sidingT`, `plasterT`, `shT`, `brT`, `glassT`, `shopT` | Siding / plaster / shingle / brick / glass / shop-sign textures |
| `src/world/heightfield.js` | 6 | `POND`, `basin`, `gh`, `keepOut` | Terrain height `gh`, pond basin, keep-out zones |
| `src/world/house.js` | 108 | `buildWorld` | Shop house: rooms, stairs, loft, basement, pedestals (`buildWorld`) |
| `src/world/mirror.js` | 20 | `makeMirror` | Planar mirror `makeMirror` |
| `src/world/outdoors.js` | 83 | `ENV`, `waterT`, `FF`, `buildGame` | Sky, lights, terrain, trees, pond, fireflies, path, `buildGame` |

(35 files, 916 lines. The line count is higher than the original's roughly 592 because the original had very long lines and we added import/export lines.)

### Why module-load order differs slightly, and why that is safe
ES modules evaluate a module's imports before the module itself, so a few *independent* top-level statements (for example creating one canvas texture vs. one `Group`) now run in a different order than in the single file. `src/main.js` imports in the legacy boot order to keep this small. Verified, with the recording mock:
- all 6,965 `add/remove/attach` calls (scene-graph child order) happen in the **same order**;
- all `renderOrder / visible / layers / castShadow / receiveShadow / frustumCulled` writes are in the **same order**;
- all 46 DOM/HUD writes are in the **same order**;
- the entire scripted play-through that follows module load (about 235k calls) is **identical call-for-call in order**;
- the *set* of calls with their arguments is identical (also under two different random seeds, which would expose any change in how `Math.random()` values are consumed).

### Strict mode
Classic scripts are sloppy-mode, modules are always strict. We grepped for what differs (`this` in plain functions, `arguments`, `eval`, `with`, octal literals, implicit globals, writes to the `THREE` namespace, block-level function declarations): none present. TypeScript's name-resolution pass also reports no undeclared names.

## Tests actually executed (in the offline sandbox where this was produced)
| # | Test | Result |
|---|---|---|
| 1 | `node --check` on all 35 modules | 35/35 parse |
| 2 | Module graph: every import resolves, every named import is exported, no cycles, all reachable from `main.js` | pass |
| 3 | TypeScript `checkJs` name-resolution pass (undefined names, missing exports/modules, use-before-define) | 0 problems; planted undefined name and bad import were both detected |
| 4 | Legacy script vs. new modules on a recording mock: identical call multiset and identical results (intro, shop, movement, physics tables), 4 RNG settings (`seeded:1234`, `seeded:99`, `const:0.5`, `const:0.13`) | pass ×4 |
| 5 | Same comparison, ordered: play-through call order, scene-graph child order, render flags, DOM writes | pass ×4 |
| 6 | Negative controls: a 1-character change to the legacy script, a collision-radius change in the modules, and a swap of two `scene.add` calls are each detected | pass |
| 7 | Intro: grab headset → put-on gate fires once and stays latched → `puton`→`transition`→`game` | pass |
| 8 | Shop: 11 pedestals; each item wears and removes; same-slot replacement (beanie replaces cap, glasses untouched); hair + top hat together; player, mirror body and display model always show the same items | pass |
| 9 | Movement: mouse look, pitch clamp, Q/E arm-swing | pass |
| 10 | Stairs (numeric walks through the real `pushOut`/`floorAt`): loft up/down, basement down/up reach the right floors; handrails block sideways walking; stairwell holes blocked; solid stair blocks block; open bottom step lets you walk off; only stop is the back wall | pass |
| 11 | Terrain: pond is a smooth basin (centre −0.62 rising to 0); feet follow hill height outdoors; walking through the front door | pass |
| 12 | Real Chromium: legacy page and new page both loaded (three.js stubbed), same real mouse/keyboard/resize input, same frame count: no page/console errors, all module + CSS requests succeed, render loop keeps running (200 frames), renderer canvas is first in `<body>`, DOM identical to the legacy page at 4 checkpoints; a changed HUD string and a broken import were each detected | pass |

## Not executed / not verified (be aware)
- **`npm install`, `vite dev`, `vite build`, `vite preview` were never run.** The sandbox had no network, so neither Vite nor three.js were installed. The configs (`package.json`, `vite.config.js`, `index.html`) are written by hand and untested. Expect to run `npm install` and possibly fix small config issues on first try.
- **No real three.js was ever loaded, and nothing was rendered with WebGL.** All "identical behaviour" evidence is about the calls made *to* three.js, not what three.js draws. Visual equality is expected (same calls, same arguments) but **not** visually confirmed.
- Under the mock, three.js vector maths returns zeros. The 15 cm put-on check is unchanged copied code, but its distance input was not computed with real vectors. The intro was driven through exported hooks and, in Chromium, through real mouse input against stubbed objects.
- `three@0.128.0` as an ES module through Vite's resolver (it uses the package's `module` field) is assumed, not tested.
- No `package-lock.json`.
- No performance measurement (the load-time cost of 32 procedural textures is unchanged but unmeasured).
- No headset test. WebXR was added afterwards: see `XR.md`.

## Known limitations carried over unchanged from the legacy demo
Everything is procedural (no model/texture assets); desktop mouse/keyboard only; no lockfile; the demo has no automated rendering tests. These are Phase 3+ concerns.
