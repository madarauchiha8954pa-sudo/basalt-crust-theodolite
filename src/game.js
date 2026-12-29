import { GAME_CONFIG } from "./config.js";
import { LEVELS } from "./levels.js";

export class Game {
  constructor(input) {
    this.input = input;
    this.state = {
      objects: {
        player: {
          x: GAME_CONFIG.width * 0.5,
          y: GAME_CONFIG.height * 0.66,
          width: 96,
          height: 96,
          interactionRange: 90,
          animationPhase: 0,
        },
      },
      levelIndex: 0,
      prompt: null,
      selectedAssemblyId: null,
      lastInteraction: "",
      equipmentActivated: new Set(),
      inspectedBlocks: new Set(),
      completedBridges: new Set(),
      assemblyStates: Object.fromEntries(
        LEVELS.flatMap((level) => level.assemblies).map((assembly) => [
          assembly.id,
          {
            horizontalRotation: 0,
            verticalRotation: 0,
            alignment: 100,
          },
        ]),
      ),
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
    const player = this.state.objects.player;
    const selectedAssemblyId = this.state.selectedAssemblyId;
    if (selectedAssemblyId) {
      this.updateAssemblyControls(deltaSeconds, selectedAssemblyId);
      if (this.input.consumePressed("escape")) {
        this.state.selectedAssemblyId = null;
      }
    }
    if (!this.state.selectedAssemblyId) {
      this.updatePlayerMovement(deltaSeconds, level, player);
      this.updatePrompt(level);
    } else {
      this.state.prompt = null;
    }
    if (this.input.consumePressed("e") || this.input.consumePressed("enter")) {
      this.interact(level);
    }
    this.state.elapsed += deltaSeconds;
    player.animationPhase += deltaSeconds * 2;
  }

  updatePlayerMovement(deltaSeconds, level, player) {
    const movement = 220 * deltaSeconds;
    let nextX = player.x;
    let nextY = player.y;
    if (this.input.isPressed("arrowleft") || this.input.isPressed("a")) {
      nextX -= movement;
    }
    if (this.input.isPressed("arrowright") || this.input.isPressed("d")) {
      nextX += movement;
    }
    if (this.input.isPressed("arrowup") || this.input.isPressed("w")) {
      nextY -= movement;
    }
    if (this.input.isPressed("arrowdown") || this.input.isPressed("s")) {
      nextY += movement;
    }

    const leftBound = level.worldBounds.left + 70;
    const rightBound = level.worldBounds.right - 70;
    nextX = Math.max(leftBound, Math.min(rightBound, nextX));
    nextY = Math.max(180, Math.min(GAME_CONFIG.height - 70, nextY));
    if (this.canMoveTo(nextX, nextY, level)) {
      player.x = nextX;
      player.y = nextY;
    }
  }

  updateAssemblyControls(deltaSeconds, assemblyId) {
    const assemblyState = this.state.assemblyStates[assemblyId];
    const horizontalInput =
      (this.input.isPressed("arrowright") || this.input.isPressed("d") ? 1 : 0) -
      (this.input.isPressed("arrowleft") || this.input.isPressed("a") ? 1 : 0);
    const verticalInput =
      (this.input.isPressed("arrowdown") || this.input.isPressed("s") ? 1 : 0) -
      (this.input.isPressed("arrowup") || this.input.isPressed("w") ? 1 : 0);
    assemblyState.horizontalRotation = Math.max(
      -180,
      Math.min(180, assemblyState.horizontalRotation + horizontalInput * 60 * deltaSeconds),
    );
    assemblyState.verticalRotation = Math.max(
      -90,
      Math.min(90, assemblyState.verticalRotation + verticalInput * 45 * deltaSeconds),
    );
    assemblyState.alignment = Math.max(
      0,
      100 -
        (Math.abs(assemblyState.horizontalRotation) / 180) * 50 -
        (Math.abs(assemblyState.verticalRotation) / 90) * 50,
    );
  }

  switchLevel(levelIndex) {
    const level = LEVELS[levelIndex];
    this.state.levelIndex = levelIndex;
    this.state.objects.player.x = level.startX;
    this.state.objects.player.y = GAME_CONFIG.height * 0.66;
    this.state.prompt = null;
    this.state.selectedAssemblyId = null;
  }

  canMoveTo(nextX, nextY, level) {
    const playerHalfWidth = 48;
    const playerTop = nextY - 96;
    const blockedByRegion = level.restrictedRegions.some((region) => {
      if (region.type === "bridge" && this.state.completedBridges.has(region.id)) {
        return false;
      }
      const horizontalOverlap =
        nextX + playerHalfWidth > region.x &&
        nextX - playerHalfWidth < region.x + region.width;
      const verticalOverlap =
        nextY >= region.y - 8 &&
        playerTop < region.y + region.height;
      return horizontalOverlap && verticalOverlap;
    });
    return !blockedByRegion;
  }

  updatePrompt(level) {
    const player = this.state.objects.player;
    const candidates = [...level.interactables, ...level.assemblies];
    const nearest = candidates
      .map((interactable) => ({
        interactable,
        distance: Math.hypot(player.x - interactable.x, player.y - interactable.y),
      }))
      .filter(({ distance }) => distance <= player.interactionRange)
      .sort((a, b) => a.distance - b.distance)[0];
    this.state.prompt = nearest ? nearest.interactable : null;
  }

  interact(level) {
    const interactable = this.state.prompt;
    if (!interactable) {
      return;
    }
    if (interactable.type === "equipment") {
      this.state.equipmentActivated.add(interactable.id);
      this.state.lastInteraction = "Survey equipment activated.";
    } else if (interactable.type === "block") {
      this.state.inspectedBlocks.add(interactable.id);
      this.state.lastInteraction = "Basalt block inspected.";
    } else if (interactable.type === "bridge-block") {
      this.state.completedBridges.add(interactable.targetRegion);
      this.state.lastInteraction = "Incomplete bridge completed.";
    } else if (interactable.type === "assembly") {
      this.state.selectedAssemblyId = interactable.id;
      this.state.prompt = null;
      this.state.lastInteraction = `${interactable.name} selected.`;
    }
  }
}
