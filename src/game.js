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
      sightFeedback: "",
      maintenanceFeedback: "",
      ventFeedback: "",
      level1Completed: false,
      level2Unlocked: false,
      viaductIndex: 0,
      progressionFeedback: "",
      level2Completed: false,
      level3Completed: false,
      finalDestinationUnlocked: false,
      constructionWindowRemaining: 0,
      routeOrderFeedback: "",
      viaductPreview: null,
      viaductFeedback: "",
      viaductConfirmed: new Set(),
      equipmentActivated: new Set(),
      inspectedBlocks: new Set(),
      completedBridges: new Set(),
      selectedPolarityBlockId: null,
      polarityFeedback: "",
      activatedPolarityBridges: new Set(),
      resourceCounters: {
        positive: 3,
        negative: 3,
      },
      resourceCountersByLevel: Object.fromEntries(
        LEVELS.map((level) => [
          level.id,
          {
            positive: level.resourceLimit?.positive ?? 3,
            negative: level.resourceLimit?.negative ?? 3,
          },
        ]),
      ),
      consumedPolarityResources: new Set(),
      ventStates: Object.fromEntries(
        LEVELS.flatMap((level) => level.vents).map((vent) => [
          vent.id,
          {
            phase: "inactive",
            cycleTime: vent.offset,
            phaseRemaining: vent.inactiveDuration,
          },
        ]),
      ),
      bridgeStates: Object.fromEntries(
        LEVELS.flatMap((level) => level.viaducts).map((viaduct) => [
          viaduct.chasmId,
          "unstable",
        ]),
      ),
      polarityBlockStates: Object.fromEntries(
        LEVELS.flatMap((level) => level.polarityBlocks).map((block) => [
          block.id,
          {
            x: block.x,
            y: block.y,
            polarity: block.polarity,
            orientation: block.orientation,
          },
        ]),
      ),
      assemblyStates: Object.fromEntries(
        LEVELS.flatMap((level) => level.assemblies).map((assembly) => [
          assembly.id,
          {
            horizontalRotation: 0,
            verticalRotation: 0,
            alignment: 100,
            sightDirection: { x: 1, y: 0 },
            sightEnd: { x: 0, y: 0 },
            targetHitId: null,
            angleReached: false,
            locked: false,
            crustingIntensity: 0,
            functionality: 100,
            maintenanceCount: 0,
          },
        ]),
      ),
      elapsed: 0,
    };
  }

  routeOrderAllowsConstruction(level, viaduct) {
    if (!level.largeNetwork) {
      return true;
    }
    if (viaduct.chasmId === "bridge-3-b") {
      return this.state.bridgeStates["bridge-3"] === "stable";
    }
    return true;
  }

  updateLevel3Completion(level) {
    if (
      level.largeNetwork &&
      !this.state.level3Completed &&
      level.assemblies.every((assembly) => {
        const assemblyState = this.state.assemblyStates[assembly.id];
        return assemblyState.locked;
      }) &&
      level.viaducts.every(
        (viaduct) =>
          this.state.bridgeStates[viaduct.chasmId] === "stable",
      )
    ) {
      this.state.level3Completed = true;
      this.state.finalDestinationUnlocked = true;
      this.state.progressionFeedback =
        "LEVEL 3 COMPLETE — Final destination unlocked";
    }
  }

  updateDynamicChallengeFeedback(level) {
    const activeVent = level.vents.find(
      (vent) => this.state.ventStates[vent.id].phase === "active",
    );
    const selectedAssembly = level.assemblies.find(
      (assembly) => assembly.id === this.state.selectedAssemblyId,
    );
    if (activeVent && selectedAssembly) {
      const assemblyState =
        this.state.assemblyStates[selectedAssembly.id];
      this.state.ventFeedback =
        assemblyState.locked
          ? "ACTIVE VENT — Alignment locked, maintain sight"
          : "ACTIVE VENT — Alignment hazard conflict";
    }
  }

  updateLevel2Completion(level) {
    if (
      level.highPressure &&
      !this.state.level2Completed &&
      level.assemblies.every((assembly) => {
        const assemblyState = this.state.assemblyStates[assembly.id];
        return assemblyState.locked;
      }) &&
      level.viaducts.every(
        (viaduct) =>
          this.state.bridgeStates[viaduct.chasmId] === "stable",
      )
    ) {
      this.state.level2Completed = true;
      this.state.progressionFeedback =
        "LEVEL 2 COMPLETE — High-pressure objectives cleared";
    }
  }

  updateMovingVent(deltaSeconds, vent) {
    const ventState = this.state.ventStates[vent.id];
    const baseX = vent.x;
    const offset =
      Math.sin(
        ventState.cycleTime * (vent.moveSpeed / 35) +
          (vent.movementOffset ?? 0),
      ) *
      vent.moveRange;
    ventState.x = baseX + offset;
  }

  updateVentCycle(deltaSeconds, vent) {
    const ventState = this.state.ventStates[vent.id];
    ventState.cycleTime =
      (ventState.cycleTime + deltaSeconds) %
      (vent.inactiveDuration + vent.warningDuration + vent.activeDuration);
    const inactiveEnd = vent.inactiveDuration;
    const warningEnd = inactiveEnd + vent.warningDuration;
    if (ventState.cycleTime < inactiveEnd) {
      ventState.phase = "inactive";
      ventState.phaseRemaining = inactiveEnd - ventState.cycleTime;
    } else if (ventState.cycleTime < warningEnd) {
      ventState.phase = "warning";
      ventState.phaseRemaining = warningEnd - ventState.cycleTime;
    } else {
      ventState.phase = "active";
      ventState.phaseRemaining =
        vent.inactiveDuration +
        vent.warningDuration +
        vent.activeDuration -
        ventState.cycleTime;
    }
  }

  safeConstructionInterval(level) {
    const allInactive = level.vents.every(
      (vent) => this.state.ventStates[vent.id].phase === "inactive",
    );
    if (allInactive) {
      const remaining = level.vents.reduce(
        (minimum, vent) =>
          Math.min(
            minimum,
            this.state.ventStates[vent.id].phaseRemaining,
          ),
        Infinity,
      );
      this.state.constructionWindowRemaining = remaining;
    } else {
      this.state.constructionWindowRemaining = 0;
    }
    return allInactive;
  }

  checkVentHazards(level, player) {
    const playerRect = {
      x: player.x - 48,
      y: player.y - 96,
      width: player.width,
      height: player.height,
    };
    const hazard = level.vents.find((vent) => {
      const active = this.state.ventStates[vent.id].phase === "active";
      const hazardRect = {
        ...vent,
        x: this.state.ventStates[vent.id].x ?? vent.x,
      };
      return active && this.rectsOverlap(playerRect, hazardRect);
    });
    if (level.highPressure) {
      this.updateDynamicChallengeFeedback(level);
    }
    if (hazard) {
      player.x = level.startX;
      player.y = GAME_CONFIG.height * 0.66;
      this.state.ventFeedback = "VENT HAZARD — Player reset to level start";
      if (this.state.selectedAssemblyId) {
        const assemblyState =
          this.state.assemblyStates[this.state.selectedAssemblyId];
        assemblyState.crustingIntensity = Math.min(
          100,
          assemblyState.crustingIntensity + 15,
        );
        assemblyState.functionality = Math.max(
          25,
          100 - assemblyState.crustingIntensity * 0.75,
        );
        this.state.maintenanceFeedback =
          "VENT HAZARD — Selected assembly crusting increased";
      }
    }
  }

  update(deltaSeconds) {
    for (let index = 0; index < LEVELS.length; index += 1) {
      if (this.input.consumePressed(String(index + 1))) {
        if (index === 1 && !this.state.level2Unlocked) {
          this.state.progressionFeedback =
            "Complete Level 1 first to unlock Level 2.";
        } else {
          this.switchLevel(index);
        }
      }
    }

    const level = LEVELS[this.state.levelIndex];
    level.assemblies.forEach((assembly) => {
      this.updateCrusting(deltaSeconds, assembly.id);
      this.updateSight(assembly, level);
    });
    level.vents.forEach((vent) => {
      this.updateVentCycle(deltaSeconds, vent);
      if (vent.moving) {
        this.updateMovingVent(deltaSeconds, vent);
      }
    });
    const player = this.state.objects.player;
    const selectedAssemblyId = this.state.selectedAssemblyId;
    if (selectedAssemblyId) {
      this.updateAssemblyControls(deltaSeconds, selectedAssemblyId);
      if (this.input.consumePressed("m")) {
        this.performMaintenance(selectedAssemblyId);
      }
      if (this.input.consumePressed("escape")) {
        this.state.selectedAssemblyId = null;
        this.state.sightFeedback = "";
      }
      const blockedByActiveVent = level.vents.some((vent) => {
        const active = this.state.ventStates[vent.id].phase === "active";
        const hazardRect = {
          ...vent,
          x: this.state.ventStates[vent.id].x ?? vent.x,
        };
        return active && this.rectsOverlap(proposed, hazardRect);
      });
      if (this.input.consumePressed("c")) {
        this.previewViaduct(level);
      }
      if (this.input.consumePressed("b")) {
        this.confirmViaduct(level);
      }
    }
    if (!this.state.selectedAssemblyId) {
      if (this.state.selectedPolarityBlockId) {
        this.updateSelectedBlock(deltaSeconds, level);
      } else {
        this.updatePlayerMovement(deltaSeconds, level, player);
      }
      this.updatePrompt(level);
      this.checkVentHazards(level, player);
    } else {
      this.state.prompt = null;
    }
    if (this.input.consumePressed("e") || this.input.consumePressed("enter")) {
      if (this.state.selectedPolarityBlockId) {
        this.state.selectedPolarityBlockId = null;
        this.state.polarityFeedback = "Polarity block released.";
      } else {
        this.interact(level);
      }
    }
    this.updatePolarityBridgeStabilization(level);
    this.updateLevelCompletion(level);
    this.updateLevel2Completion(level);
    this.updateLevel3Completion(level);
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

  updateSelectedBlock(deltaSeconds, level) {
    const blockDefinition = level.polarityBlocks.find(
      (candidate) => candidate.id === this.state.selectedPolarityBlockId,
    );
    if (!blockDefinition) {
      this.state.selectedPolarityBlockId = null;
      return;
    }
    const block = this.state.polarityBlockStates[blockDefinition.id];
    const movement = 150 * deltaSeconds;
    let nextX = block.x;
    let nextY = block.y;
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
    if (this.input.consumePressed("q")) {
      block.orientation = this.normalizeAngle(block.orientation - 90);
      this.state.polarityFeedback =
        `${blockDefinition.polarity} block orientation ${block.orientation}°`;
    }
    if (this.input.consumePressed("r")) {
      block.orientation = this.normalizeAngle(block.orientation + 90);
      this.state.polarityFeedback =
        `${blockDefinition.polarity} block orientation ${block.orientation}°`;
    }
    nextX = Math.max(
      level.worldBounds.left,
      Math.min(level.worldBounds.right - blockDefinition.width, nextX),
    );
    nextY = Math.max(
      180,
      Math.min(GAME_CONFIG.height - blockDefinition.height, nextY),
    );
    const proposed = {
      x: nextX,
      y: nextY,
      width: blockDefinition.width,
      height: blockDefinition.height,
    };
    const blockedByRegion = level.restrictedRegions.some((region) => {
      if (region.id === blockDefinition.bridgeId) {
        return false;
      }
      return this.rectsOverlap(proposed, region);
    });
    const blockedByBlock = level.polarityBlocks.some((otherBlock) => {
      if (otherBlock.id === blockDefinition.id) {
        return false;
      }
      const otherState = this.state.polarityBlockStates[otherBlock.id];
      return this.rectsOverlap(proposed, {
        x: otherState.x,
        y: otherState.y,
        width: otherBlock.width,
        height: otherBlock.height,
      });
    });
    if (!blockedByRegion && !blockedByBlock && !blockedByActiveVent) {
      block.x = nextX;
      block.y = nextY;
    }
  }

  rectsOverlap(a, b) {
    return (
      a.x < b.x + (b.width ?? 0) &&
      a.x + (a.width ?? 0) > b.x &&
      a.y < b.y + (b.height ?? 0) &&
      a.y + (a.height ?? 0) > b.y
    );
  }

  normalizeAngle(angle) {
    return ((angle % 360) + 360) % 360;
  }

  angleDifference(a, b) {
    return Math.abs(((a - b + 540) % 360) - 180);
  }

  updatePolarityBridgeStabilization(level) {
    level.viaducts.forEach((viaduct) => {
      const positive = level.polarityBlocks.find(
        (block) => block.bridgeId === viaduct.chasmId && block.polarity === "positive",
      );
      const negative = level.polarityBlocks.find(
        (block) => block.bridgeId === viaduct.chasmId && block.polarity === "negative",
      );
      if (!positive || !negative) {
        return;
      }

      const positiveState = this.state.polarityBlockStates[positive.id];
      const negativeState = this.state.polarityBlockStates[negative.id];
      const positiveAtStart =
        Math.hypot(
          positiveState.x - viaduct.requiredStart.x,
          positiveState.y - viaduct.requiredStart.y,
        ) <= viaduct.endpointTolerance;
      const negativeAtEnd =
        Math.hypot(
          negativeState.x - viaduct.requiredEnd.x,
          negativeState.y - viaduct.requiredEnd.y,
        ) <= viaduct.endpointTolerance;
      const positiveOriented =
        this.angleDifference(
          positiveState.orientation,
          positive.correctOrientation,
        ) <= 5;
      const negativeOriented =
        this.angleDifference(
          negativeState.orientation,
          negative.correctOrientation,
        ) <= 5;
      const stable =
        this.state.viaductConfirmed.has(viaduct.id) &&
        positiveAtStart &&
        negativeAtEnd &&
        positiveOriented &&
        negativeOriented &&
        positive.polarity === "positive" &&
        negative.polarity === "negative" &&
        positive.bridgeId === viaduct.chasmId &&
        negative.bridgeId === viaduct.chasmId;
      const alreadyConsumed =
        this.state.consumedPolarityResources.has(viaduct.id);
      const resourcesAvailable =
        this.state.resourceCounters.positive >= 1 &&
        this.state.resourceCounters.negative >= 1;
      const constructionAllowed =
        stable &&
        this.safeConstructionInterval(level) &&
        this.routeOrderAllowsConstruction(level, viaduct) &&
        (alreadyConsumed || resourcesAvailable);

      this.state.bridgeStates[viaduct.chasmId] = constructionAllowed
        ? "stable"
        : "unstable";
      if (constructionAllowed) {
        if (!alreadyConsumed) {
          this.state.resourceCounters.positive -= 1;
          this.state.resourceCounters.negative -= 1;
          this.state.consumedPolarityResources.add(viaduct.id);
        }
        this.state.activatedPolarityBridges.add(viaduct.chasmId);
        this.state.completedBridges.add(viaduct.chasmId);
        this.state.polarityFeedback =
          "OPPOSITE POLARITY PAIR — Bridge stabilized";
        this.state.routeOrderFeedback =
          `${viaduct.id} stabilized — Route order valid`;
      } else {
        this.state.activatedPolarityBridges.delete(viaduct.chasmId);
        this.state.completedBridges.delete(viaduct.chasmId);
        if (
          this.state.viaductConfirmed.has(viaduct.id) &&
          stable &&
          !this.routeOrderAllowsConstruction(level, viaduct)
        ) {
          this.state.routeOrderFeedback =
            "ROUTE ORDER BLOCKED — Stabilize primary bridge first";
        } else if (
          this.state.viaductConfirmed.has(viaduct.id) &&
          stable &&
          !this.safeConstructionInterval(level)
        ) {
          this.state.polarityFeedback =
            "CONSTRUCTION UNSAFE — Wait for inactive vent";
        } else if (
          this.state.viaductConfirmed.has(viaduct.id) &&
          stable &&
          !resourcesAvailable &&
          !alreadyConsumed
        ) {
          this.state.polarityFeedback =
            "INSUFFICIENT POLARITY RESOURCE — Construction blocked";
        } else if (this.state.viaductConfirmed.has(viaduct.id)) {
          this.state.polarityFeedback =
            "BRIDGE UNSTABLE — Endpoint/orientation mismatch";
        }
      }
    });
  }

  updateLevelCompletion(level) {
    if (
      level.tutorial &&
      !this.state.level1Completed &&
      level.assemblies.some((assembly) => {
        const assemblyState = this.state.assemblyStates[assembly.id];
        return assemblyState.locked;
      }) &&
      level.viaducts.every(
        (viaduct) =>
          this.state.bridgeStates[viaduct.chasmId] === "stable",
      )
    ) {
      this.state.level1Completed = true;
      this.state.level2Unlocked = true;
      this.state.progressionFeedback =
        "LEVEL 1 COMPLETE — Level 2 unlocked";
    }
  }

  updateAssemblyControls(deltaSeconds, assemblyId) {
    const assemblyState = this.state.assemblyStates[assemblyId];
    const functionalityMultiplier = assemblyState.functionality / 100;
    const horizontalInput =
      (this.input.isPressed("arrowright") || this.input.isPressed("d") ? 1 : 0) -
      (this.input.isPressed("arrowleft") || this.input.isPressed("a") ? 1 : 0);
    const verticalInput =
      (this.input.isPressed("arrowup") || this.input.isPressed("w") ? 1 : 0) -
      (this.input.isPressed("arrowdown") || this.input.isPressed("s") ? 1 : 0);
    assemblyState.horizontalRotation = Math.max(
      -180,
      Math.min(
        180,
        assemblyState.horizontalRotation +
          horizontalInput * 60 * deltaSeconds * functionalityMultiplier,
      ),
    );
    assemblyState.verticalRotation = Math.max(
      -90,
      Math.min(
        90,
        assemblyState.verticalRotation +
          verticalInput * 45 * deltaSeconds * functionalityMultiplier,
      ),
    );
    assemblyState.alignment = Math.max(
      0,
      100 -
        (Math.abs(assemblyState.horizontalRotation) / 180) * 50 -
        (Math.abs(assemblyState.verticalRotation) / 90) * 50,
    );
  }

  updateCrusting(deltaSeconds, assemblyId) {
    const assemblyState = this.state.assemblyStates[assemblyId];
    assemblyState.crustingIntensity = Math.min(
      100,
      assemblyState.crustingIntensity + deltaSeconds * 0.5,
    );
    assemblyState.functionality = Math.max(
      25,
      100 - assemblyState.crustingIntensity * 0.75,
    );
  }

  performMaintenance(assemblyId) {
    const assemblyState = this.state.assemblyStates[assemblyId];
    assemblyState.crustingIntensity = 0;
    assemblyState.functionality = 100;
    assemblyState.maintenanceCount += 1;
    const assembly = LEVELS[this.state.levelIndex].assemblies.find(
      (candidate) => candidate.id === assemblyId,
    );
    this.state.maintenanceFeedback =
      `${assembly ? assembly.name : "Assembly"} — MAINTENANCE COMPLETE`;
    if (
      assembly &&
      LEVELS[this.state.levelIndex].highPressure &&
      assemblyState.crustingIntensity === 0
    ) {
      this.state.maintenanceFeedback =
        `${assembly.name} — MAINTENANCE COMPLETE — Functionality restored`;
    }
  }

  updateSight(assembly, level) {
    const assemblyState = this.state.assemblyStates[assembly.id];
    const horizontalRadians = (assemblyState.horizontalRotation * Math.PI) / 180;
    const verticalRadians = (assemblyState.verticalRotation * Math.PI) / 180;
    const direction = {
      x: Math.cos(horizontalRadians) * Math.cos(verticalRadians),
      y:
        Math.sin(horizontalRadians) * Math.cos(verticalRadians) -
        Math.sin(verticalRadians),
    };
    const directionLength = Math.hypot(direction.x, direction.y);
    direction.x /= directionLength;
    direction.y /= directionLength;
    const origin = { x: assembly.x, y: assembly.y - 58 };
    const range = 1400;
    let nearestDistance = range;
    let targetHitId = null;

    level.alignmentTargets
      .filter((target) => target.assemblyId === assembly.id)
      .forEach((target) => {
        const offsetX = target.x - origin.x;
        const offsetY = target.y - origin.y;
        const projection =
          offsetX * direction.x + offsetY * direction.y;
        const closestX = origin.x + direction.x * projection;
        const closestY = origin.y + direction.y * projection;
        const distanceToLine = Math.hypot(
          target.x - closestX,
          target.y - closestY,
        );
        if (projection >= 0 && distanceToLine <= target.radius) {
          const halfChord = Math.sqrt(
            Math.max(0, target.radius ** 2 - distanceToLine ** 2),
          );
          const hitDistance = projection - halfChord;
          if (hitDistance >= 0 && hitDistance < nearestDistance) {
            nearestDistance = hitDistance;
            targetHitId = target.id;
          }
        }
      });

    assemblyState.sightDirection = direction;
    assemblyState.sightEnd = {
      x: origin.x + direction.x * nearestDistance,
      y: origin.y + direction.y * nearestDistance,
    };
    assemblyState.targetHitId = targetHitId;

    const target = level.alignmentTargets.find(
      (candidate) => candidate.assemblyId === assembly.id,
    );
    const horizontalError = target
      ? Math.abs(
          ((assemblyState.horizontalRotation - target.requiredH + 540) % 360) - 180,
        )
      : Infinity;
    const verticalError = target
      ? Math.abs(assemblyState.verticalRotation - target.requiredV)
      : Infinity;
    assemblyState.angleReached =
      target &&
      horizontalError <= target.tolerance &&
      verticalError <= target.tolerance;
    assemblyState.locked = Boolean(assemblyState.angleReached && targetHitId);
    if (assemblyState.locked) {
      this.state.sightFeedback = `${assembly.name} — ALIGNMENT LOCKED`;
    } else if (assemblyState.angleReached) {
      this.state.sightFeedback = `${assembly.name} — REQUIRED ANGLE REACHED`;
    } else if (this.state.selectedAssemblyId === assembly.id) {
      this.state.sightFeedback = `${assembly.name} — H error ${horizontalError.toFixed(1)}° | V error ${verticalError.toFixed(1)}°`;
    }
  }

  switchLevel(levelIndex) {
    const level = LEVELS[levelIndex];
    this.state.levelIndex = levelIndex;
    this.state.objects.player.x = level.startX;
    this.state.objects.player.y = GAME_CONFIG.height * 0.66;
    this.state.prompt = null;
    this.state.selectedAssemblyId = null;
    this.state.sightFeedback = "";
    this.state.maintenanceFeedback = "";
    this.state.ventFeedback = "";
    this.state.progressionFeedback = "";
    this.state.routeOrderFeedback = "";
    this.state.viaductPreview = null;
    this.state.viaductFeedback = "";
    this.state.viaductIndex = 0;
    this.state.resourceCounters =
      this.state.resourceCountersByLevel[level.id];
  }

  previewViaduct(level) {
    const viaduct =
      level.viaducts[this.state.viaductIndex % level.viaducts.length];
    this.state.viaductIndex += 1;
    if (!viaduct) {
      this.state.viaductFeedback = "No laser viaduct available.";
      return;
    }
    if (this.state.viaductConfirmed.has(viaduct.id)) {
      this.state.viaductFeedback = "Laser viaduct already constructed.";
      return;
    }

    const dx = viaduct.end.x - viaduct.start.x;
    const dy = viaduct.end.y - viaduct.start.y;
    const length = Math.hypot(dx, dy);
    const midpoint = {
      x: (viaduct.start.x + viaduct.end.x) * 0.5,
      y: (viaduct.start.y + viaduct.end.y) * 0.5,
    };
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    const startValid =
      Math.hypot(
        viaduct.start.x - viaduct.requiredStart.x,
        viaduct.start.y - viaduct.requiredStart.y,
      ) <= viaduct.endpointTolerance;
    const endValid =
      Math.hypot(
        viaduct.end.x - viaduct.requiredEnd.x,
        viaduct.end.y - viaduct.requiredEnd.y,
      ) <= viaduct.endpointTolerance;
    const startOnPlatform = level.safePlatforms.some(
      (platform) =>
        viaduct.start.x >= platform.x &&
        viaduct.start.x <= platform.x + platform.width &&
        Math.abs(viaduct.start.y - platform.y) <= 8,
    );
    const endOnPlatform = level.safePlatforms.some(
      (platform) =>
        viaduct.end.x >= platform.x &&
        viaduct.end.x <= platform.x + platform.width &&
        Math.abs(viaduct.end.y - platform.y) <= 8,
    );
    const chasm = level.restrictedRegions.find(
      (region) => region.id === viaduct.chasmId,
    );
    const crossesChasm = chasm
      ? this.lineIntersectsRect(viaduct.start, viaduct.end, chasm)
      : false;
    const valid =
      startValid &&
      endValid &&
      startOnPlatform &&
      endOnPlatform &&
      crossesChasm &&
      length > 0;

    this.state.viaductPreview = {
      id: viaduct.id,
      start: viaduct.start,
      end: viaduct.end,
      midpoint,
      length,
      angle,
      startValid,
      endValid,
      startOnPlatform,
      endOnPlatform,
      crossesChasm,
      valid,
    };
    this.state.viaductFeedback = valid
      ? "VIADUCT PREVIEW VALID — Press B to confirm"
      : "VIADUCT PREVIEW INVALID — Endpoint/chasm validation failed";
  }

  confirmViaduct(level) {
    const preview = this.state.viaductPreview;
    if (!preview || !preview.valid) {
      this.state.viaductFeedback = "Preview a valid viaduct with C first.";
      return;
    }
    const viaduct = level.viaducts.find((candidate) => candidate.id === preview.id);
    if (!viaduct) {
      this.state.viaductFeedback = "Viaduct definition not found.";
      return;
    }
    if (!this.safeConstructionInterval(level)) {
      this.state.viaductFeedback =
        "CONSTRUCTION UNSAFE — Wait for inactive vent";
      return;
    }
    this.state.viaductConfirmed.add(viaduct.id);
    this.state.bridgeStates[viaduct.chasmId] = "unstable";
    this.state.viaductPreview = null;
    this.state.viaductFeedback = "LASER VIADUCT CONSTRUCTED";
  }

  lineIntersectsRect(start, end, rect) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    let entry = 0;
    let exit = 1;
    const boundaries = [
      [-dx, start.x - rect.x],
      [dx, rect.x + rect.width - start.x],
      [-dy, start.y - rect.y],
      [dy, rect.y + rect.height - start.y],
    ];
    for (const [p, q] of boundaries) {
      if (p === 0 && q < 0) {
        return false;
      }
      if (p !== 0) {
        const ratio = q / p;
        if (p < 0) {
          entry = Math.max(entry, ratio);
        } else {
          exit = Math.min(exit, ratio);
        }
        if (entry > exit) {
          return false;
        }
      }
    }
    return true;
  }

  canMoveTo(nextX, nextY, level) {
    const playerHalfWidth = 48;
    const playerTop = nextY - 96;
    const blockedByRegion = level.restrictedRegions.some((region) => {
      if (region.type === "bridge" && this.state.completedBridges.has(region.id)) {
        return false;
      }
      if (
        region.type === "bridge" &&
        this.state.bridgeStates[region.id] === "stable"
      ) {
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
    const candidates = [
      ...level.interactables,
      ...level.assemblies,
      ...level.polarityBlocks.map((block) => ({
        id: block.id,
        x: this.state.polarityBlockStates[block.id].x,
        y: this.state.polarityBlockStates[block.id].y,
        type: "polarity-block",
        prompt: `E — ${block.polarity === "positive" ? "Positive" : "Negative"} block`,
      })),
    ];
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
      if (level.viaducts.some((viaduct) => viaduct.chasmId === interactable.targetRegion)) {
        this.state.polarityFeedback =
          "Requires opposite polarity block contact.";
        return;
      }
      this.state.completedBridges.add(interactable.targetRegion);
      this.state.lastInteraction = "Incomplete bridge completed.";
    } else if (interactable.type === "assembly") {
      this.state.selectedAssemblyId = interactable.id;
      this.state.prompt = null;
      this.state.lastInteraction = `${interactable.name} selected.`;
    } else if (interactable.type === "polarity-block") {
      if (this.state.selectedPolarityBlockId === interactable.id) {
        this.state.selectedPolarityBlockId = null;
        this.state.polarityFeedback = "Polarity block released.";
      } else {
        this.state.selectedPolarityBlockId = interactable.id;
        this.state.polarityFeedback = "Polarity block selected — move with WASD/Arrows.";
      }
    }
  }
}
