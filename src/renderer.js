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

  drawGame(state) {
    const context = this.context;
    const { width, height } = GAME_CONFIG;

    this.clear();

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

    context.save();
    context.translate(state.instrumentX, height * 0.66);
    context.fillStyle = GAME_CONFIG.instrument;
    context.fillRect(-48, -12, 96, 24);
    context.fillRect(-8, -60, 16, 48);
    context.beginPath();
    context.arc(0, -64, 34, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 28px system-ui";
    context.fillText("BASALT-CRUST THEODOLITE", 48, 58);
    context.font = "400 18px system-ui";
    context.fillText("Phase 1 — Canvas environment initialized", 48, 88);
  }
}
