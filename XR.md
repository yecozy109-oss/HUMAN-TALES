# WebXR on Meta Quest 3 (roadmap Phase 2)

This stage adds a **VR mode next to the desktop mode**. The desktop game is untouched: with no WebXR in the browser (or before you press **Enter VR**) the code behaves exactly as in the migrated build. three.js is still pinned to **0.128.0**.

> **Read this first:** everything below was built and tested in an offline sandbox with **no headset, no real WebXR runtime, no WebGL and no real three.js**. The logic is tested heavily (see *Tests*), but nothing has been seen through a Quest yet. The *First run on the headset* checklist at the end lists exactly what to look at. Please send back what you see before we build Phase 3 on top of this.

## Run it on a Quest 3

WebXR needs a **secure context**: `https://…` or `http://localhost`. A plain `http://192.168.x.x:5173` page will load but the Enter VR button will explain that VR is unavailable.

**Option A, development, USB cable, no certificates (the method Meta documents):**
1. On the Quest enable Developer Mode, connect it over USB and accept the debugging prompt.
2. On the PC: `npm run dev` (port 5173), then `adb reverse tcp:5173 tcp:5173`.
3. In the Quest Browser open `http://localhost:5173`. Add `?xr` to the URL if you want the "VR is unavailable because…" hint to show on a browser that has no WebXR.
4. Press **Enter VR** (this click is also what unlocks audio).
5. Remote debugging: Chrome on the PC → `chrome://inspect` shows the Quest Browser tab (console, network).

**Option B, share it over HTTPS:** `npm run build`, upload `dist/` to any static HTTPS host (GitHub Pages, Netlify, Cloudflare Pages, itch.io HTML5…), open the URL in the Quest Browser. `dist/` uses relative paths so a sub-folder is fine.

**Testing without a headset:** the Immersive Web Emulation Runtime (IWER, shipped with Meta's Immersive Web SDK) or the *WebXR API Emulator* browser extension can fake a headset in desktop Chrome. Not used here (no network in the sandbox), but the code only uses standard WebXR so they should work.

## Controls in VR

| Do this | Result |
|---|---|
| Walk around the room (physically) | Moves you; clamped 25 cm inside the bedroom walls |
| Grip button **or** trigger with the controller within 22 cm of the headset | Picks up the headset |
| Trigger while pointing the blue ray at the headset (≤ 2.6 m) | Picks it up from a distance |
| Bring the held headset to your face (< 15 cm) | Same put-on sequence as the desktop |
| Let go of the grip while holding | The headset returns to the desk (as releasing the mouse does) |
| **Left thumbstick** (game only) | Walk, steered by head (or by the controller, see settings) |
| **Right thumbstick** left/right | Snap turn (default 30°) or smooth turn |
| **A / X** or trigger at a shop pedestal | Wear / remove the item you are looking at (the desktop's **F**) |

Your human arms follow the controllers (two-bone IK, the same arm model as the desktop). The Gorilla-style arm-swing locomotion is **not** in this stage: the thumbstick walking is an interim so the whole map can be explored; arm-swing is roadmap Phase 3.

## Comfort & performance settings
Shown in the **VR comfort settings** panel next to the Enter VR button, saved in `localStorage`, applied when you enter VR. (There is no in-headset settings menu yet: the DOM is invisible inside VR.)
Turning (snap / smooth / off), snap angle (15/30/45/60), smooth-turn speed, comfort vignette (off/low/medium/high; fades in while turning or walking), thumbstick walking on/off, walk speed, which stick walks, steer by head or hand, show controller models, **seated mode** (raises the view to 1.6 m), render resolution (fast 0.8 / balanced 1.0 / sharp 1.2 framebuffer scale).

## What was built (files)
New, all in `src/xr/` (no three.js calls at import time; `initXR` does nothing at all when `navigator.xr` is missing):
`index.js` (entry, detection, Enter VR flow) · `session.js` (session lifecycle, per-frame input/locomotion/interaction, rig and arm placement) · `panels.js` (in-headset HUD, fade, lens, title card and vignette quads) · `richtext.js` (DOM HUD → canvas text) · `math.js` (pure-number helpers) · `settings.js` · `gamepad.js` · `support.js` · `state.js` · `ui.js`.

Modified (every hook is guarded by `XR.active`, so the desktop path makes the same calls as before):
`src/main.js` (+2 lines: import, `initXR(loop)`) · `src/core/loop.js` (XR begin/hold/end hooks, `loop(time, frame)`, XR render camera, no own `requestAnimationFrame` while presenting) · `src/player/intro.js` (put-on aims at the real head; arm helper skipped in VR) · `src/world/mirror.js` (VR mirror guard: WebXR off for the nested render, one eye per frame, skipped beyond 12 m) · `src/player/firstPersonArms.js` (also exposes `S0`) · `src/ui/styles.css` (rules appended for `#vr-ui`; legacy rules untouched) · `package.json` (version, `test:xr`, `test:all`) · `tests/graph-check.mjs`, `tests/browser/*` (extended).

## How it works (short)
* **Rig.** `cam` is still "the player" (collision, floors, stairs and the shop all keep using `cam.position`). A child group `xrRoot` carries the VR camera; its offset cancels the raw head position, so the headset is always at `cam.x/z`, and physical movement per frame is added to `cam.position` so walls still stop you. Height = current floor + raw head height.
* **Poses are read from the `XRFrame` as plain numbers** (viewer pose, controller grip + ray, gamepad buttons) and tested without three.js. three.js is only used to render and carry the rig, arms and panels.
* **Frame loop.** On entering, the desktop `requestAnimationFrame` loop is cancelled and `renderer.setAnimationLoop(loop)` takes over; on exit the desktop loop is restarted.
* **Layers.** r128's stereo cameras use layers 1 and 2, which the game already used (mirror body, first-person arms). In VR the arms move to layer 0 under a body anchor and the mirror body is hidden except while a mirror renders.
* **In-headset UI.** HUD text, fade, the headset-lens vignette and the title card are drawn on canvas textures from the same DOM state the desktop shows (desktop wording such as "click and hold", "press F", "tap Q/E" is translated to the VR equivalents; the DOM text itself is not edited).
* **Meta's Immersive Web SDK (IWSDK)** was investigated and **not adopted**: it brings its own ECS runtime and project scaffolding on top of three.js, and its docs do not state a three.js version or say how to add it to an existing project. Adopting it means a re-architecture and (likely) a three.js upgrade, which the roadmap defers. Revisit when upgrading three.js; plain WebXR keeps the door open.

## Tests actually executed (offline sandbox)
| Suite | What | Result |
|---|---|---|
| `npm run test:static` | syntax + name resolution of all 45 modules | 45/45, 0 problems |
| `npm test` | legacy-vs-modular equivalence on the recording mock **with all XR hooks in place** (4 seeds, ordered), negative controls, behaviour assertions | all passed; call counts and fingerprints identical to the pre-XR build, i.e. the desktop path is unchanged |
| `node tests/xr/run.mjs` (unit) | 28 tests of the pure maths (rotations, rig mapping, snap/smooth turn, dead zones, vignette, lazy yaw, ray-sphere, wrist target), settings validation, gamepad edges, HUD text layout, support detection, mirror helpers | 28/28 |
| `node tests/xr/run.mjs` (session) | 47 tests: the real `session.js`/`panels.js`/`state.js` driven by fake WebXR frames over a small scene graph **with real transform maths** (written independently of `math.js`): session start/exit/re-enter/failure, head and controller world positions for several yaws/floors/seated/no-floor, physical walking and the bedroom clamp, snap/smooth turn, stick walking by head or hand, grabbing by hand and by ray, holding, the 15 cm gate, release, pedestals once per frame, arm IK targets, mirror body, HUD/fade/title panels | 47/47 |
| `node tests/xr/mutations.mjs` | 18 deliberately planted bugs (flipped turn direction, swapped axes, wrong yaw sign, arms left on the wrong layer, no desktop loop restart, no room clamp, …) | 18/18 detected |
| `npm run test:browser` | real Chromium, three.js stubbed: legacy-vs-modular DOM comparison (unchanged, still identical) **plus** a fake `navigator.xr` run: Enter VR button and 11-control settings panel, settings persisted, session start, 90 frames with a moving head, controller grab → put-on → boot → title → in-game HUD through the real `loop.js`, session end restarts the desktop loop, re-entry | 10 + 19 checks passed, no page or console errors |

## Not verified: needs the real headset (please check)
* **Nothing was rendered.** No real three.js, WebGL or WebXR runtime existed in the sandbox; I could not measure frame rate. The game was built for desktop (procedural textures, soft shadows, several mirror render targets). If it is slow, set *Render resolution* to **fast**; mirrors are the first thing I would trim.
* **r128 eye-camera layers.** I rely on r128 giving the left/right eye cameras layer bits 1 and 2 (hence the arm/mirror workaround). If one eye shows something the other does not (arms, mirror body), that assumption is wrong.
* That `renderer.xr.setSession`, `getReferenceSpace` and `setFramebufferScaleFactor` behave in r128 as I assumed (they exist there; the behaviour was not run).
* Reaching the headset: its home is 1.3 m from the room centre. You walk (or point and pull the trigger). Check it feels natural; the 22 cm / 2.6 m / 15 cm numbers are guesses.
* `buildGame()` (the outdoor world build) runs in one frame when the put-on sequence ends and may cause a visible hitch in VR.
* Hand orientation does not follow controller roll (it follows the forearm IK, as on the desktop). The lens effect is a VR adaptation (one centred soft hole instead of two CSS circles).
* Mirrors in VR: one eye per frame, so they update at half rate; not checked for flicker.
* In the headset a window `resize` event would only produce a three.js console warning (not guarded).
* No in-headset settings menu; interim thumbstick locomotion; no `package-lock.json`; `npm install`, `vite dev` and `vite build` were never run here.

## First run on the headset (checklist)
1. Does **Enter VR** appear, and does the session start (no error text under the button)?
2. Is the bedroom at the right scale: floor under your feet, desk at hand height, eyes about 1.6 m?
3. Same image in both eyes? Arms visible in both eyes? No ghost body?
4. Walk to the desk (or point and pull the trigger): headset grabs? Bring it to your face: put-on, boot, title, outdoors?
5. Thumbstick walk, turn, shop pedestals (A/X). Is the mirror body correct, is it comfortable?
6. Frame rate and any hitch when the outdoor world loads.

## Next stage
Roadmap Phase 3 (Gorilla-style arm-swing locomotion), built on this rig once the checklist above is confirmed.
