# BRIEF — Tiny God · 小小造物主 (showpiece simulation game)

Build a complete, polished, single-page 3D browser game in the current directory.
Showpiece for OpenAI's "12 Days of Astra": stunning in a screenshot in 3 seconds,
and unmistakably a multi-system simulation. NO flying, NO rings/gates, NO
collecting — the player sculpts a living miniature world and watches it emerge.

## Concept
"Tiny God · 小小造物主" — a floating island diorama above clouds at golden
hour. The player paints the world into being: raise mountains, carve rivers,
call rain. Water flows downhill and pools into lakes; grass spreads near
moisture; trees grow; rabbits appear and multiply; foxes follow; when water +
food + flat land exist, tiny villagers arrive, build huts, light campfires,
farm plots. Seasons cycle. The world lives on its own between player actions.

## Required systems (all working, interacting)
1. **Terrain**: heightfield grid (e.g. 128x128) rendered as smooth low-poly
   island with vertex colours by height/moisture/biome (sand, grass, forest,
   rock, snow). Brush tools: Raise (drag), Lower/Carve, Rain (hold: cloud
   gathers, rain particles, adds water), Sun/Drought (evaporates), Seed
   (scatter trees/flowers). Brush size adjustable (scroll / slider / pinch).
   Island edge falls off into cloud sea; waterfalls where rivers reach edge.
2. **Water simulation**: shallow-water / pipe model on the grid — rain adds,
   flows downhill, pools in basins, evaporates slowly, moisture map feeds
   vegetation. Animated water surface shader (translucent, sparkle, shore foam
   by depth). Rivers must visibly form from mountain rain to lake/sea.
3. **Vegetation**: grass colour spread by moisture+height (texture/vertex
   update), instanced trees (thousands, wind sway in shader) that seed,
   grow, die in drought; flowers in spring.
4. **Animals**: rabbits (instanced low-poly, hop animation) graze near grass,
   breed when fed, flee foxes; foxes hunt; simple population dynamics with
   carrying capacity from vegetation. Birds circle thermals above peaks.
5. **Villagers**: arrive by boat/balloon when conditions met (fresh water +
   grass + flat area), tiny agents with daily routines: build huts (grow-in
   animation), farm plots near water, chop/replant trees, campfire smoke at
   night, population grows with food surplus, shrinks in drought/flood.
   Thought bubbles with tiny icons (💧🌾🏠) showing needs — cozy, readable.
6. **Day/night + seasons**: sun cycle with warm dawn/dusk, stars at night,
   window/campfire glow, season tint shifts (spring flowers, summer lush,
   autumn orange, winter snow line lowers + lake ice). Weather: drifting
   clouds with soft shadows, occasional natural rain.
7. **Goals (gentle stakes, no game over)**: level cards e.g. "Bring the
   villagers" (first settlement), "Survive the drought" (scripted dry season,
   keep lake alive), "A village of 30", "River to the sea", "Four seasons
   with a living forest". Completing a goal: confetti of petals + card stamp.
   Free-play sandbox always available; goals are optional ribbons.
8. **Camera**: orbit drag + zoom (wheel/pinch), gentle auto-rotate on title,
   tilt-shift feel via fog + vignette overlay. Click tools in a minimal
   bottom dock (icons + EN/CN labels), keyboard 1-5.
9. **Procedural audio** (WebAudio, on first interaction): soft wind, rain
   patter when raining, river babble scaled by flow, birdsong in day,
   crickets at night, gentle pluck notes on goal complete. Mute button.
   Keep it QUIET and warm — no beeps, no repetitive tones (previous game
   feedback: background audio must not annoy).
10. **Share card**: 1080x1350 canvas snapshot of the island + stats
    (population, trees, season, goals) + URL text
    "collections.byteonchain.com/tiny-god/" with QR placeholder box
    (integrator swaps real QR). WeChat: fullscreen long-press hint.

## Tech constraints
- Static, no build step, relative paths. Three.js local copy is in the
  directory (three.module.min.js) — use it, no CDN.
- index.html + main.js (+ modules) + README.md (full prompt, how to play) +
  og meta. English first, Chinese secondary.
- Performance: 60fps desktop target, auto quality scaling (pixel ratio,
  instance counts), mobile degrade gracefully; sim on typed arrays; pause
  when tab hidden. Simulation must be stable for 10+ minutes (no NaN,
  water mass bounded).
- Deterministic seed for initial island so first view is always beautiful:
  pre-sculpted starter island (one peak, a lake basin, some forest) so the
  title screen already looks alive; player reshapes from there.

## Acceptance tests
- node test file: water flow downhill + pooling, moisture->vegetation,
  population dynamics bounds, goal condition checks, 600-step sim stability
  (no NaN), seeded RNG reproducibility.
- NOTES.md: systems, controls, perf behaviour, known limits, what you could
  not verify visually.

## Rules
- Work only inside current directory. Do not read .env/credentials.
- Git commit after each meaningful stage (if .git is read-only, use a
  separate .history git dir like previous project).
- Blocked step: record in NOTES.md, skip, keep going.
