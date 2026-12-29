import { GAME_CONFIG } from "./config.js";

export class Game {
  constructor(input) {
    this.input = input;
    this.state = {
      instrumentX: GAME_CONFIG.width * 0.5,
      elapsed: 0,
    };
  }

  update(deltaSeconds) {
    const movement = 220 * deltaSeconds;
    if (this.input.isPressed("arrowleft") || this.input.isPressed("a")) {
      this.state.instrumentX -= movement;
    }
    if (this.input.isPressed("arrowright") || this.input.isPressed("d")) {
      this.state.instrumentX += movement;
    }

    this.state.instrumentX = Math.max(
      70,
      Math.min(GAME_CONFIG.width - 70, this.state.instrumentX),
    );
    this.state.elapsed += deltaSeconds;
  }
}
