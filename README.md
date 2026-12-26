# Tiny God · 小小造物主

**▶ Play: https://collections.byteonchain.com/tiny-god/**

A floating-island sandbox where you paint a world into being — raise
mountains, carve rivers, call rain — and then watch it live on its own:
water flows downhill and pools into lakes, forests spread with the moisture,
rabbits multiply and foxes follow, and when water, grass and flat land meet,
tiny villagers arrive to build huts, farm, and light campfires through the
seasons. Built in one shot with GPT-6.3 Astra for OpenAI's "12 Days of Astra".

## Systems (all simulated, all interacting)

- **Terrain sculpting** — seeded 81×81 heightfield, five god-powers
  (Raise / Carve / Rain / Sun / Seed, keys 1–5), adjustable brush
- **Hydrology** — shallow-water flow on typed arrays: rain runs downhill,
  rivers form, lakes pool, coast outlets become waterfalls, evaporation and
  summer drought push back; moisture map feeds vegetation
- **Ecology** — grass spreads by moisture, instanced trees seed/grow/die,
  rabbits graze and breed against carrying capacity, foxes hunt
- **Villagers** — settle where water + grass + flat land allow; build huts
  and farms, chop and replant, campfire at night, thought-bubble needs,
  population follows food surplus, drought and flood
- **Day/night + four seasons** — 30-second days, two-day seasons, drifting
  clouds, natural rain, winter snow line and lake ice
- **Gentle goals** — five optional stamps (first settlers, survive the
  drought, a village of 30, river to the sea, a forest through the year);
  no game over, sandbox always open
- **Procedural audio** — WebAudio wind, rain, birdsong, crickets; quiet by
  design, mutable
- **Share card** — 1080×1350 snapshot of your island with stats and QR code

Static site, no build step: `python3 -m http.server 8000`, open
http://127.0.0.1:8000/ (WebGL 2 + ES modules; Three.js vendored locally).
Run the simulation tests with `node test.mjs` (9 checks: water pooling,
moisture→vegetation, population bounds, goals, 6,000-tick stability).
See [NOTES.md](NOTES.md) for implementation details.

## How to play

Drag to orbit, scroll/pinch to zoom. Pick a power in the dock or with keys
1–5, set the brush size, then press or drag over the land. Leave flat,
grassy land near fresh water to attract villagers; protect the lake through
the summer drought. Click the flag for goals. The world keeps living between
your actions — sometimes the best move is to just watch.

## Original prompt

The full build brief given to Astra is in [BRIEF.md](BRIEF.md). In short:

> Build a complete, polished, single-page 3D browser game. Showpiece for
> OpenAI's "12 Days of Astra": stunning in a screenshot in 3 seconds, and
> unmistakably a multi-system simulation. NO flying, NO rings/gates, NO
> collecting — the player sculpts a living miniature world and watches it
> emerge. Terrain + water simulation + vegetation + animals + villagers +
> day/night/seasons + gentle goals + procedural audio + share card, all
> working and interacting, static, no build step, Three.js local.
