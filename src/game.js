import { GAME_CONFIG } from "./config.js";
import { LEVELS } from "./levels.js";

export class Game {
  constructor(input) {
    this.input = input;
    this.state = {
      objects: {
        instrument: {
          x: GAME_CONFIG.width * 0.5,
          y: GAME_CONFIG.height * 0.66,
          animationPhase: 0,
        },
      },
      levelIndex: 0,
      elapsed: 0,
    };
  }

  update(deltaSeconds) {
    for (let index = 0; index < LEVELS.length; index += 1) {
      if (this.input.consumePressed(String(index + 1))) {
        this.switchLevel(index);
      }
    }

    const level = LEVELS[this.state.levelIndex];
    const instrument = this.state.objects.instrument;
    const movement = 220 * deltaSeconds;
    let nextX = instrument.x;
    if (this.input.isPressed("arrowleft") || this.input.isPressed("a")) {
      nextX -= movement;
    }
    if (this.input.isPressed("arrowright") || this.input.isPressed("d")) {
      nextX += movement;
    }

    const leftBound = level.worldBounds.left + 70;
    const rightBound = level.worldBounds.right - 70;
    nextX = Math.max(leftBound, Math.min(rightBound, nextX));
    const blockedByRegion = level.restrictedRegions.some(
      (region) => nextX >= region.x - 70 && nextX <= region.x + region.width + 70,
    );
    if (!blockedByRegion) {
      instrument.x = nextX;
    }
    this.state.elapsed += deltaSeconds;
    instrument.animationPhase += deltaSeconds * 2;
  }

  switchLevel(levelIndex) {
    const level = LEVELS[levelIndex];
    this.state.levelIndex = levelIndex;
    this.state.objects.instrument.x = level.startX;
  }
}
