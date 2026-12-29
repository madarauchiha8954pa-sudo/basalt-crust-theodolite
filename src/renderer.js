import { GAME_CONFIG } from "./config.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });

    if (!this.context) {
      throw new Error("This browser does not support the 2D Canvas API.");
    }

    this.context.imageSmoothingEnabled = true;
  }

  clear() {
    this.context.fillStyle = GAME_CONFIG.background;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawBackground() {
    const context = this.context;
    const { width, height } = GAME_CONFIG;

    context.fillStyle = GAME_CONFIG.background;
    context.fillRect(0, 0, width, height);

    context.fillStyle = "#5a4635";
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(width * 0.82, height * 0.18, 82, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  drawForeground() {
    const context = this.context;
    const { width, height } = GAME_CONFIG;

    context.fillStyle = GAME_CONFIG.crust;
    context.beginPath();
    context.moveTo(0, height * 0.72);
    context.lineTo(width * 0.18, height * 0.64);
    context.lineTo(width * 0.35, height * 0.71);
    context.lineTo(width * 0.55, height * 0.58);
    context.lineTo(width * 0.75, height * 0.69);
    context.lineTo(width, height * 0.61);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();

    context.fillStyle = GAME_CONFIG.basalt;
    context.fillRect(0, height * 0.84, width, height * 0.16);
  }

  drawObjects(state) {
    const context = this.context;
    const instrument = state.objects.instrument;
    const bobOffset = Math.sin(instrument.animationPhase) * 3;

    context.save();
    context.translate(instrument.x, instrument.y + bobOffset);
    context.fillStyle = GAME_CONFIG.instrument;
    context.fillRect(-48, -12, 96, 24);
    context.fillRect(-8, -60, 16, 48);
    context.beginPath();
    context.arc(0, -64, 34, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  drawInterface() {
    const context = this.context;

    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 28px system-ui";
    context.fillText("BASALT-CRUST THEODOLITE", 48, 58);
    context.font = "400 18px system-ui";
    context.fillText("Phase 2 — Canvas rendering and game loop", 48, 88);
  }

  drawGame(state) {
    this.clear();
    this.drawBackground();
    this.drawForeground();
    this.drawObjects(state);
    this.drawInterface();
  }
}
