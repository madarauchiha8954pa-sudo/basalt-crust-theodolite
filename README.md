# Magma Theodolite

A lightweight, single-screen 2D volcanic engineering puzzle built with HTML, CSS, vanilla JavaScript, and HTML5 Canvas. No game engine, bundler, or runtime dependencies are required.

## Run locally

On Windows, double-click `run-game.bat`. It starts a local server and opens the game in your browser. Close the server window when you are finished.

Alternatively, serve this folder over HTTP so the browser can load JavaScript modules:

```powershell
python -m http.server 8000
```

Open `http://localhost:8000` in a browser.

## Controls

- **A / D**: move
- **W / Space**: jump
- **E**: pick up a nearby polarity block, carry it by walking, and press E near its opposite to pair; operate a nearby theodolite
- **Left / Right Arrow**: aim the active theodolite
- **Q**: switch between theodolites while operating one
- Click a theodolite on the scene to select it directly, even from a distance
- **F**: restore health and set a checkpoint while in a marked safe zone
- **Esc / P**: pause or resume
- Click the game scene after starting or resuming if the keyboard controls do not respond

When health reaches zero, restart the level from the game-over screen.

## Progression

Complete each level to unlock the next; unlocked levels and completions persist in `localStorage`.

1. **Level 1 — The Alignment Chamber**: calibrate two paired scopes, pair opposite-polarity blocks, and cross the laser viaduct.
2. **Level 2 — The Volcanic Crossing**: multiple bridges, four block sets, and moving vents.
3. **Level 3 — The Shattered Caldera**: rotating crust platforms, timed laser obstructions, safe-zone checkpoints, earthquakes, falling rocks, and three connected crossings.

## Animation

All animation is drawn in `src/renderer.js` from the existing 2D scene state (`state.elapsed` / `state.renderElapsed`) without mutating gameplay state. Effects include:

- Drifting ash/smoke, flickering embers, and glowing lava rivers in the volcanic backdrops.
- Wavering lava surface crest, heat bands, and rising embers in chasms.
- Glowing calibration beams with marching dashes and travelling light packets; alignment turns the beams green.
- Pulsing active theodolite selection rings and resonance rings around paired polarity blocks.
- Flowing energy segments along stabilized viaduct decks and pulsing selection outlines on carried blocks.
- Vent warning rings, flickering eruption plumes, and rising sparks.

## Architecture

| File | Responsibility |
|---|---|
| `index.html` | Canvas, header, level selector, HUD, menu/pause/game-over overlays, controls footer |
| `style.css` | Dark volcanic theme, responsive layout, overlays, HUD styling |
| `game.js` | Entry point importing `./src/main.js` |
| `src/main.js` | Bootstrap, game loop, DOM HUD updates, screen/progress wiring, audio toggle |
| `src/state.js` | Custom mutable game state and input flags |
| `src/world.js` | Level definitions for all three levels |
| `src/input.js` | Keyboard mapping and pointer-based theodolite selection |
| `src/physics.js` | Player movement, jump/gravity, platform and bridge collisions |
| `src/theodolite.js` | Scope aiming, alignment tolerance, click selection |
| `src/blocks.js` | Carrying, dropping, and opposite-polarity pairing |
| `src/bridges.js` | Viaduct readiness and stability |
| `src/hazards.js` | Vent cycles, lava and eruption damage |
| `src/caldera.js` | Rotating platforms, timed laser shutters, safe-zone checkpoints |
| `src/objectives.js` | Per-level objectives, completion, and progression |
| `src/progression.js` | Level loading and `localStorage` progress |
| `src/tutorial.js` | Level 1 guided objective steps |
| `src/audio.js` | Web Audio feedback tones with mute toggle |
| `src/renderer.js` | 2D Canvas scene, sprites, effects, and in-canvas HUD |

## Testing

Run the focused mechanics checks with:

```powershell
node --test
```

Or with npm (if npm scripts are enabled on your system):

```powershell
npm test
```
