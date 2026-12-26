# Implementation notes

## Living world

- A seeded 81 × 81 heightfield uses typed arrays. Sculpting changes elevation inside a fixed coast. A spring near the starter lake supplies water outside drought.
- At 10 ticks per second each wet cell divides bounded outflow among downhill neighbours. A separate delta buffer applies transfers together. Coast outlets drain, evaporation removes water, and depth caps at 12. Winter ice is visual. Flow continues beneath it.
- Vegetation and agents update twice per second. Moisture diffuses into nearby grass. Grazing reduces cover, limiting rabbits. Predation and starvation limit foxes. Settlers check water, grass and slope, build shelters and farms, visit plots, cut and replant, and return to camp after dark. Food, flooding and drought affect family size. Agents steer directly and can cross water. Farms use simplified placement and can overlap slopes. Buildings remain after abandonment until resettlement.
- Five independent stamps track arrival, water retention, village size, sustained runoff and sustained forest. The starter island can earn all five autonomously. Painting can accelerate or disrupt this. Reloading resets everything.
- The sky, lighting, clouds, shader wind and water, season colors, star field, audio and instanced geometry are procedural. The share card renders a fresh 1080 × 1000 view above a 350-pixel caption with the requested QR placeholder. It keeps camera angles and resets zoom for framing.

## Controls and performance

Drag to orbit, wheel or pinch to zoom. Choose Raise, Carve, Rain, Sun or Seed with 1–5 or the dock. Set radius with the slider. Hold or drag to paint. Right-drag or Shift-drag orbits. Esc or reselecting a power clears it. Help, goals and sharing pause the world. The speaker toggles sound.

The render loop caps initial pixel ratio at 1.65. Slow 90-frame windows lower resolution, thin canopy and rain detail and eventually disable shadow maps. Hidden tabs pause and mute. The simulation limits catch-up after long stalls. Village size caps at 60 and rabbit capacity at 100 plus predators.

## Verification and limitations

Run `node test.mjs`. Nine checks cover seeded evolution, pooling, moisture and tree loss, brush bounds, population and goals across 6,000 ticks (ten simulated minutes), a separate 600-step stress run, withheld stamps, Three.js mesh data and raycasts, and controls using a stub DOM. The scene test invokes shader source customization with a stub renderer. It does not compile GLSL or exercise a GPU.

The environment denied a local server socket bind and Chromium failed at sandbox startup with “Operation not permitted”. Playwright was unavailable. The OpenGame connection was absent and installing its external Studio was outside the requested directory scope. No browser screenshot or hands-on playtest was possible. Visual composition, actual shader compilation, sound mix, frame rate, mobile gestures and WeChat image saving remain unverified.

The supplied .git was read-only. The commit history is in .history, copied from the original repository. Inspect it with `git --git-dir=.history --work-tree=. log --oneline`.

## Integrator QA (2026-12-26, local, not deployed)
- Synced from InstaBox /data/home/tiny-god; `node test.mjs` 9/9 pass locally.
- Headless Chromium screenshots verified: initial island, rain brush (cloud + rainfall + runoff), village (5 villagers, hut + farm by the river), night (stars, lit hut, thought bubble), mobile 390×844, share card 1080×1350.
- Integrator swaps: real QR matrix for https://collections.byteonchain.com/tiny-god/ embedded in main.js (zxing decode-verified from the generated card), OG/Twitter/canonical/description/favicon, og.jpg from the initial-island screenshot.
- Observations: rain brush floods fast (west shore waterfalls within seconds of holding); rabbits reached 73 by day 2 night; village buildings are small at default zoom. Audio mix and real-device frame rate still unverified.
