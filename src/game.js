import { GAME_CONFIG } from "./config.js";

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
      elapsed: 0,
    };
  }

  update(deltaSeconds) {
    const movement = 220 * deltaSeconds;
    if (this.input.isPressed("arrowleft") || this.input.isPressed("a")) {
      this.state.objects.instrument.x -= movement;
    }
    if (this.input.isPressed("arrowright") || this.input.isPressed("d")) {
      this.state.objects.instrument.x += movement;
    }

    const instrument = this.state.objects.instrument;
    instrument.x = Math.max(
      70,
      Math.min(GAME_CONFIG.width - 70, instrument.x),
    );
    this.state.elapsed += deltaSeconds;
    instrument.animationPhase += deltaSeconds * 2;
  }
}
