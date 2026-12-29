import assert from "node:assert/strict";
import test from "node:test";
import { updateBridges } from "../src/bridges.js";
import { allBlocksPaired, updateBlocks } from "../src/blocks.js";
import { updateCaldera } from "../src/caldera.js";
import { updateCalderaHazards, updateHazards } from "../src/hazards.js";
import { updatePlayer } from "../src/physics.js";
import { loadLevel, loadProgress, markLevelComplete } from "../src/progression.js";
import { createGameState } from "../src/state.js";
import { findTheodoliteAt, updateTheodolites } from "../src/theodolite.js";
import { createWorld } from "../src/world.js";

function createLevelState(levelIndex) {
  const state = createGameState();
  state.levelIndex = levelIndex;
  state.screen = "playing";
  state.world = createWorld(levelIndex);
  return state;
}

function pairAllBlocks(world) {
  const groups = new Map();
  for (const block of world.blocks) {
    const key = block.pairId ?? "tutorial-pair";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(block);
  }
  for (const pair of groups.values()) {
    if (pair.length !== 2) continue;
    pair[0].locked = true;
    pair[1].locked = true;
    pair[0].pairedWith = pair[1].id;
    pair[1].pairedWith = pair[0].id;
  }
}

test("new surveys open at the branded menu before gameplay starts", () => {
  const state = createGameState();
  assert.equal(state.screen, "menu");
  assert.equal(state.progress.unlockedLevelIndex, 0);
  assert.match(state.objective, /Begin a survey/);
});

test("all three levels provide connected routes and their required mechanics", () => {
  const chamber = createWorld(0);
  const crossing = createWorld(1);
  const caldera = createWorld(2);

  assert.equal(chamber.bridges.length, 1);
  assert.equal(crossing.bridges.length, 2);
  assert.equal(crossing.blocks.length, 4);
  assert.equal(crossing.vents.some((vent) => vent.travel > 0), true);
  assert.equal(chamber.theme, undefined);
  assert.equal(crossing.theme, undefined);
  assert.equal(caldera.levelTheme, "caldera");
  assert.equal(caldera.bridges.length, 3);
  assert.equal(caldera.rotatingPlatforms.length, 3);
  assert.equal(caldera.safeZones.length, 4);
  assert.equal(caldera.alignmentObstacles.length, 3);
  assert.equal(caldera.earthquakes.length, 2);
  assert.equal(caldera.fallingRocks.length, 3);
  assert.throws(() => createWorld(3), /Unknown level index/);
});

test("a viaduct requires aligned scopes, paired blocks, and dormant vents", () => {
  const state = createLevelState(0);
  state.angleAligned = true;
  state.alignment = 1;
  pairAllBlocks(state.world);

  updateBridges(state);
  assert.equal(state.world.bridges[0].active, true);

  state.angleAligned = false;
  updateBridges(state);
  assert.equal(state.world.bridges[0].active, false);

  state.angleAligned = true;
  state.world.vents[0].phase = "active";
  updateBridges(state);
  assert.equal(state.world.bridges[0].active, false);
});

test("theodolites turn aligned only when every target is within the aiming tolerance", () => {
  const state = createLevelState(0);
  const [west, east] = state.world.theodolites;
  west.angle = west.targetAngle - 0.04;
  east.angle = east.targetAngle + 0.04;
  updateTheodolites(state, 0);
  assert.equal(state.isAligned, true);
  assert.equal(state.alignment, 1);

  east.angle = east.targetAngle + 0.06;
  updateTheodolites(state, 0);
  assert.equal(state.isAligned, false);
  assert.equal(state.alignment < 1, true);
});

test("theodolites can be selected by their scene coordinates", () => {
  for (let levelIndex = 0; levelIndex < 3; levelIndex += 1) {
    const state = createLevelState(levelIndex);
    for (const scope of state.world.theodolites) {
      assert.equal(findTheodoliteAt(state, scope.x, scope.y)?.id, scope.id);
    }
  }

  assert.equal(findTheodoliteAt(createLevelState(1), 900, 100), null);
});

test("nearby polarity blocks take interaction priority over a theodolite", () => {
  const state = createLevelState(2);
  state.input.interactPressed = true;

  updateTheodolites(state, 0);
  assert.equal(state.activeTheodoliteId, null);
  assert.equal(state.input.interactPressed, true);

  updateBlocks(state);
  assert.equal(state.carriedBlockId, "caldera-cyan-2");
  assert.equal(state.input.interactPressed, false);

  state.player.x += 40;
  updateBlocks(state);
  const carried = state.world.blocks.find(({ id }) => id === state.carriedBlockId);
  assert.equal(carried.x, state.player.x + state.player.width + 3);
});

test("an interaction press without a nearby target is cleared", () => {
  const state = createLevelState(0);
  state.input.interactPressed = true;

  updateTheodolites(state, 0);
  updateBlocks(state);

  assert.equal(state.input.interactPressed, false);
  assert.match(state.lastMessage, /Move closer/);
});

test("caldera earthquakes warn before camera shake", () => {
  const state = createLevelState(2);
  state.elapsed = 18;
  updateCalderaHazards(state, 0);
  assert.equal(state.world.earthquakes[0].phase, "warning");

  state.elapsed = 20.1;
  updateCalderaHazards(state, 0);
  assert.equal(state.world.earthquakes[0].phase, "active");
  assert.equal(state.cameraShake > 0, true);
});

test("caldera falling rocks warn and reset on impact", () => {
  const state = createLevelState(2);
  const rock = state.world.fallingRocks[0];
  state.elapsed = rock.startAt;
  updateCalderaHazards(state, 0);
  assert.equal(rock.phase, "warning");

  state.elapsed = rock.startAt + rock.warningDuration + rock.fallDuration * 0.5;
  state.player.x = rock.x - 4;
  state.player.y = rock.originY + (rock.targetY - rock.originY) * 0.5;
  rock.phase = "falling";
  updateCalderaHazards(state, 0);
  assert.equal(state.player.health, 2);
  assert.equal(state.player.x, state.world.spawn.x);
});

test("vent warnings precede eruptions", () => {
  const state = createLevelState(0);
  state.elapsed = 24;
  updateHazards(state, 0);
  assert.equal(state.world.vents[0].phase, "warning");

  state.elapsed = 27;
  updateHazards(state, 0);
  assert.equal(state.world.vents[0].phase, "active");
});

test("an active vent resets the player and applies damage", () => {
  const state = createLevelState(0);
  state.elapsed = 27;
  state.player.x = 160;
  state.player.y = 388;
  updateHazards(state, 0);

  assert.equal(state.player.health, 2);
  assert.equal(state.player.x, state.world.spawn.x);
});

test("depleted health opens a recoverable game-over state", () => {
  const state = createLevelState(0);
  state.player.health = 1;
  state.player.x = 160;
  state.player.y = 388;
  state.elapsed = 27;

  updateHazards(state, 0);
  assert.equal(state.player.health, 0);
  assert.equal(state.screen, "gameOver");

  loadLevel(state, 0);
  assert.equal(state.player.health, 3);
  assert.equal(state.screen, "playing");
});

test("falling after the last health point opens game over", () => {
  const state = createLevelState(0);
  state.player.health = 1;
  state.player.y = state.world.height + 41;

  updatePlayer(state, 0);
  assert.equal(state.player.health, 0);
  assert.equal(state.screen, "gameOver");
});

test("caldera shutters block lasers until their opening window", () => {
  const state = createLevelState(2);
  state.angleAligned = true;
  state.elapsed = 0;
  updateCaldera(state);
  assert.equal(state.alignmentObstructed, true);
  assert.equal(state.isAligned, false);

  const initialAngle = state.world.rotatingPlatforms[0].angle;
  state.elapsed = 12;
  updateCaldera(state);
  assert.equal(state.alignmentObstructed, false);
  assert.equal(state.isAligned, true);

  state.elapsed = 13;
  updateCaldera(state);
  assert.notEqual(state.world.rotatingPlatforms[0].angle, initialAngle);
});

test("all blocks on the caldera can be paired", () => {
  const state = createLevelState(2);
  const positives = state.world.blocks.filter((block) => block.polarity === "positive");
  const negatives = state.world.blocks.filter((block) => block.polarity === "negative");
  for (let i = 0; i < positives.length; i += 1) {
    positives[i].locked = true;
    negatives[i].locked = true;
    positives[i].pairedWith = negatives[i].id;
    negatives[i].pairedWith = positives[i].id;
  }
  assert.equal(allBlocksPaired(state.world), true);
});

test("level completion unlocks the next level and loading resets gameplay state", () => {
  const state = createLevelState(0);
  assert.throws(() => loadLevel(state, 1), /still locked/);

  markLevelComplete(state, 0);
  loadLevel(state, 1);
  assert.equal(state.levelIndex, 1);
  assert.equal(state.world.bridges.length, 2);
  assert.deepEqual(state.progress.completedLevels, [0]);
  assert.equal(state.screen, "playing");
});

test("unlocked levels persist and invalid saved progress is reported", () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  const state = createLevelState(2);
  state.progress.unlockedLevelIndex = 2;
  markLevelComplete(state, 2, storage);
  assert.deepEqual(loadProgress(storage), {
    completedLevels: [2],
    unlockedLevelIndex: 2,
  });

  values.set("magma-theodolite-progress", "{broken");
  assert.throws(() => loadProgress(storage), /not valid JSON/);
});

test("player lands on the basalt floor without falling through it", () => {
  const state = createLevelState(0);
  for (let frame = 0; frame < 20; frame += 1) updatePlayer(state, 0.05);

  assert.equal(state.player.grounded, true);
  assert.equal(state.player.y + state.player.height, state.world.floorY);
});
