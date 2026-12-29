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
  let paused = true;
  let started = false;
  let audioContext = null;

  const menu = document.querySelector("#main-menu");
  const pauseScreen = document.querySelector("#pause-screen");
  const victoryScreen = document.querySelector("#victory-screen");
  const startButton = document.querySelector("#start-game");
  const resumeButton = document.querySelector("#resume-game");
  const restartButton = document.querySelector("#restart-game");
  const objectiveStatus = document.querySelector("#objective-status");
  const resourceStatus = document.querySelector("#resource-status");
  const theodoliteStatus = document.querySelector("#theodolite-status");

  function sound(frequency = 440, duration = 0.08) {
    if (!audioContext) {
      audioContext = new AudioContext();
    }
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.08, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      audioContext.currentTime + duration,
    );
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function updateHud() {
    if (game.state.finalDestinationUnlocked) {
      objectiveStatus.textContent = "Final destination unlocked";
    } else if (game.state.level2Completed) {
      objectiveStatus.textContent = "Level 3 network";
    } else if (game.state.level1Completed) {
      objectiveStatus.textContent = "Level 2 high pressure";
    } else {
      objectiveStatus.textContent = "Tutorial alignment and bridge";
    }
    resourceStatus.textContent =
      `+${game.state.resourceCounters.positive} / -${game.state.resourceCounters.negative}`;
    const assemblyStates = Object.values(game.state.assemblyStates);
    const urgent = assemblyStates.filter(
      (assembly) => assembly.crustingIntensity >= 60,
    ).length;
    theodoliteStatus.textContent =
      urgent > 0 ? `${urgent} maintenance urgent` : "All systems ready";
  }

  function frame(currentTime) {
    const elapsedMilliseconds = currentTime - previousTime;
    const deltaSeconds = Math.min(elapsedMilliseconds / 1000, 0.1);
    previousTime = currentTime;
    if (!paused) {
      game.update(deltaSeconds);
    }
    renderer.drawGame(game.state);
    updateHud();
    if (
      game.state.finalDestinationUnlocked &&
      started &&
      !paused &&
      victoryScreen.classList.contains("hidden")
    ) {
      victoryScreen.classList.remove("hidden");
      paused = true;
      sound(880, 0.35);
    }
    requestAnimationFrame(frame);
  }

  startButton.addEventListener("click", () => {
    started = true;
    paused = false;
    menu.classList.add("hidden");
    sound(520, 0.12);
  });
  resumeButton.addEventListener("click", () => {
    paused = false;
    pauseScreen.classList.add("hidden");
    sound(520, 0.08);
  });
  restartButton.addEventListener("click", () => {
    window.location.reload();
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && started && !victoryScreen.classList.contains("hidden")) {
      return;
    }
    if (event.key === "Escape" && started) {
      paused = !paused;
      pauseScreen.classList.toggle("hidden", !paused);
      sound(paused ? 220 : 520, 0.08);
    }
    if (event.key.toLowerCase() === "e" && started && !paused) {
      sound(340, 0.05);
    }
  });

  status.textContent = "Game canvas ready.";
  requestAnimationFrame(frame);
}
