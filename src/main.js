import { GAME_CONFIG } from "./config.js";
import { Game } from "./game.js";
import { InputSystem } from "./input.js";
import { Renderer } from "./renderer.js";

export function boot() {
  const canvas = document.querySelector("#game-canvas");
  const status = document.querySelector("#canvas-status");

  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Game canvas was not found.");
  }

  canvas.width = GAME_CONFIG.width;
  canvas.height = GAME_CONFIG.height;

  const renderer = new Renderer(canvas);
  const input = new InputSystem(canvas);
  const game = new Game(input);
  let previousTime = performance.now();

  function frame(currentTime) {
    const elapsedMilliseconds = currentTime - previousTime;
    const deltaSeconds = Math.min(elapsedMilliseconds / 1000, 0.1);
    previousTime = currentTime;
    game.update(deltaSeconds);
    renderer.drawGame(game.state);
    requestAnimationFrame(frame);
  }

  status.textContent = "Game canvas ready.";
  requestAnimationFrame(frame);
}
