import { GAME_CONFIG } from "./config.js";
import { LEVELS } from "./levels.js";

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d", { alpha: false });

    if (!this.context) {
      throw new Error("This browser does not support the 2D Canvas API.");
    }

    this.context.imageSmoothingEnabled = true;
    this.staticLayers = new Map();
  }

  clear() {
    this.context.fillStyle = GAME_CONFIG.background;
    this.context.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawStaticLayer(level) {
    let layer = this.staticLayers.get(level.id);
    if (!layer) {
      layer = document.createElement("canvas");
      layer.width = this.canvas.width;
      layer.height = this.canvas.height;
      const layerContext = layer.getContext("2d", { alpha: false });
      if (!layerContext) {
        throw new Error("This browser cannot create a static canvas layer.");
      }
      const originalContext = this.context;
      this.context = layerContext;
      this.drawBackground(level);
      this.drawForeground(level);
      this.context = originalContext;
      this.staticLayers.set(level.id, layer);
    }
    this.context.drawImage(layer, 0, 0);
  }

  drawBackground(level) {
    const context = this.context;
    const { width, height } = GAME_CONFIG;

    context.fillStyle = level.palette.background;
    context.fillRect(0, 0, width, height);

    context.fillStyle = level.palette.accent;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(width * 0.82, height * 0.18, 82, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  drawForeground(level) {
    const context = this.context;
    const { width, height } = GAME_CONFIG;

    context.fillStyle = level.palette.wall;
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

    context.fillStyle = level.palette.wallDark;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(width * 0.12, 0);
    context.lineTo(width * 0.09, height * 0.22);
    context.lineTo(width * 0.13, height * 0.38);
    context.lineTo(width * 0.06, height * 0.55);
    context.lineTo(0, height * 0.62);
    context.closePath();
    context.fill();

    context.beginPath();
    context.moveTo(width, 0);
    context.lineTo(width * 0.88, 0);
    context.lineTo(width * 0.91, height * 0.24);
    context.lineTo(width * 0.87, height * 0.41);
    context.lineTo(width * 0.94, height * 0.57);
    context.lineTo(width, height * 0.63);
    context.closePath();
    context.fill();

    context.fillStyle = level.palette.basalt;
    context.fillRect(0, height * 0.84, width, height * 0.16);

    this.drawFormations(level);
  }

  drawFormations(level) {
    const context = this.context;
    const { height } = GAME_CONFIG;
    const spacing = 1280 / level.formations.length;

    level.formations.forEach((formation, index) => {
      const x = spacing * index + spacing * 0.5;
      context.fillStyle = level.palette.wallDark;
      if (formation === "stalactite") {
        context.beginPath();
        context.moveTo(x - 34, 0);
        context.lineTo(x + 34, 0);
        context.lineTo(x, height * 0.16 + (index % 2) * 28);
        context.closePath();
        context.fill();
      } else {
        context.fillRect(x - 30, height * 0.45, 60, height * 0.39);
        context.beginPath();
        context.moveTo(x - 30, height * 0.45);
        context.lineTo(x + 30, height * 0.45);
        context.lineTo(x, height * 0.36);
        context.closePath();
        context.fill();
      }
    });
  }

  drawRestrictedRegions(level, state) {
    const context = this.context;
    level.restrictedRegions.forEach((region) => {
      if (region.type === "bridge" && state.completedBridges.has(region.id)) {
        return;
      }
      context.fillStyle = region.type === "lava"
        ? level.palette.lava
        : level.palette.wallDark;
      context.fillRect(region.x, region.y, region.width, region.height);

      if (region.type === "lava") {
        context.fillStyle = level.palette.lavaLight;
        context.globalAlpha = 0.65;
        context.fillRect(region.x + 8, region.y + 8, region.width - 16, 12);
        context.globalAlpha = 1;
      } else {
        context.fillStyle = level.palette.background;
        context.fillRect(region.x + 10, region.y, region.width - 20, region.height);
      }
    });
  }

  drawSafePlatforms(level, state) {
    const context = this.context;
    level.safePlatforms.forEach((platform) => {
      context.fillStyle = level.palette.platform;
      context.fillRect(platform.x, platform.y, platform.width, platform.height);
      context.fillStyle = level.palette.accent;
      context.globalAlpha = 0.45;
      context.fillRect(platform.x, platform.y, platform.width, 4);
      context.globalAlpha = 1;
    });
    level.restrictedRegions.forEach((region) => {
      if (region.type === "bridge" && state.completedBridges.has(region.id)) {
        context.fillStyle = level.palette.platform;
        context.fillRect(region.x, region.y - 24, region.width, 24);
      }
    });
  }

  drawBoundaries(level) {
    const context = this.context;
    const { height } = GAME_CONFIG;
    context.fillStyle = level.palette.accent;
    context.fillRect(level.worldBounds.left, 0, 8, height);
    context.fillRect(level.worldBounds.right - 8, 0, 8, height);
  }

  drawObjects(state) {
    const context = this.context;
    const player = state.objects.player;
    const bobOffset = Math.sin(player.animationPhase) * 3;

    context.save();
    context.translate(player.x, player.y + bobOffset);
    context.fillStyle = GAME_CONFIG.instrument;
    context.fillRect(-48, -12, 96, 24);
    context.fillRect(-8, -60, 16, 48);
    context.beginPath();
    context.arc(0, -64, 34, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  drawInteractables(level, state) {
    const context = this.context;
    level.interactables.forEach((interactable) => {
      context.save();
      context.translate(interactable.x, interactable.y);
      if (interactable.type === "equipment") {
        context.fillStyle = state.equipmentActivated.has(interactable.id)
          ? level.palette.lavaLight
          : level.palette.accent;
        context.fillRect(-18, -54, 36, 54);
        context.beginPath();
        context.arc(0, -62, 12, 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = interactable.type === "bridge-block"
          ? level.palette.platform
          : level.palette.wallDark;
        context.fillRect(-24, -48, 48, 48);
      }

      context.restore();
    });
  }

  drawPolarityBlocks(level, state) {
    const context = this.context;
    level.polarityBlocks.forEach((block) => {
      const selected = state.selectedPolarityBlockId === block.id;
      const blockState = state.polarityBlockStates[block.id];
      context.save();
      context.translate(blockState.x, blockState.y);
      context.translate(block.width * 0.5, block.height * 0.5);
      context.rotate((blockState.orientation * Math.PI) / 180);
      context.translate(-block.width * 0.5, -block.height * 0.5);
      context.fillStyle = block.polarity === "positive"
        ? level.palette.lavaLight
        : level.palette.wallDark;
      context.fillRect(0, 0, block.width, block.height);
      context.strokeStyle = selected
        ? level.palette.lavaLight
        : level.palette.accent;
      context.lineWidth = selected ? 5 : 3;
      context.strokeRect(0, 0, block.width, block.height);
      context.fillStyle = block.polarity === "positive"
        ? level.palette.lava
        : level.palette.lavaLight;
      context.font = "700 28px system-ui";
      context.textAlign = "center";
      context.fillText(block.polarity === "positive" ? "+" : "-", block.width * 0.5, 34);
      context.restore();
    });
  }

  drawAssemblies(level, state) {
    const context = this.context;
    level.assemblies.forEach((assembly) => {
      const assemblyState = state.assemblyStates[assembly.id];
      const selected = state.selectedAssemblyId === assembly.id;
      context.save();
      context.translate(assembly.x, assembly.y);
      context.fillStyle = level.palette.wallDark;
      context.fillRect(-42, -18, 84, 18);
      context.fillStyle = level.palette.platform;
      context.beginPath();
      context.arc(0, -18, 30, Math.PI, Math.PI * 2);
      context.fill();

      context.save();
      context.rotate((assemblyState.horizontalRotation * Math.PI) / 180);
      context.fillStyle = selected ? level.palette.lavaLight : level.palette.accent;
      context.fillRect(-8, -58, 16, 40);
      context.beginPath();
      context.arc(0, -58, 10, 0, Math.PI * 2);
      context.fill();
      context.restore();

      context.save();
      context.rotate((assemblyState.verticalRotation * Math.PI) / 180);
      context.fillStyle = level.palette.instrument;
      context.fillRect(-48, -68, 96, 12);
      context.fillRect(38, -74, 22, 24);
      context.restore();

      context.strokeStyle = selected ? level.palette.lavaLight : level.palette.accent;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(0, -58, 44, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = assemblyState.alignment > 75
        ? level.palette.lavaLight
        : level.palette.accent;
      context.fillRect(-3, -102, 6, 18);
      context.globalAlpha = Math.min(0.85, assemblyState.crustingIntensity / 100);
      context.fillStyle = level.palette.wallDark;
      context.beginPath();
      context.arc(-28, -82, 10 + assemblyState.crustingIntensity * 0.04, 0, Math.PI * 2);
      context.arc(26, -72, 8 + assemblyState.crustingIntensity * 0.03, 0, Math.PI * 2);
      context.fill();
      context.fillRect(-42, -70, 84, 6);
      context.globalAlpha = 1;
      context.restore();
    });
  }

  drawAlignmentTargets(level, state) {
    const context = this.context;
    level.alignmentTargets.forEach((target) => {
      const assemblyState = state.assemblyStates[target.assemblyId];
      const hit = assemblyState.targetHitId === target.id;
      context.save();
      context.translate(target.x, target.y);
      context.strokeStyle = hit ? level.palette.lavaLight : level.palette.accent;
      context.lineWidth = hit ? 5 : 3;
      context.beginPath();
      context.arc(0, 0, target.radius, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(-target.radius - 10, 0);
      context.lineTo(target.radius + 10, 0);
      context.moveTo(0, -target.radius - 10);
      context.lineTo(0, target.radius + 10);
      context.stroke();
      context.restore();
    });
  }

  drawSightLines(level, state) {
    const context = this.context;
    level.assemblies.forEach((assembly) => {
      const assemblyState = state.assemblyStates[assembly.id];
      const selected = state.selectedAssemblyId === assembly.id;
      context.globalAlpha = selected ? 1 : 0.35;
      context.strokeStyle = assemblyState.locked
        ? level.palette.lavaLight
        : level.palette.accent;
      context.lineWidth = assemblyState.locked ? 4 : 2;
      context.beginPath();
      context.moveTo(assembly.x, assembly.y - 58);
      context.lineTo(assemblyState.sightEnd.x, assemblyState.sightEnd.y);
      context.stroke();
      context.globalAlpha = 1;
    });
  }

  drawViaductPreview(state, level) {
    const preview = state.viaductPreview;
    if (!preview) {
      return;
    }
    const context = this.context;
    context.strokeStyle = preview.valid
      ? level.palette.lavaLight
      : level.palette.lava;
    context.lineWidth = preview.valid ? 7 : 4;
    context.beginPath();
    context.moveTo(preview.start.x, preview.start.y);
    context.lineTo(preview.end.x, preview.end.y);
    context.stroke();

    [preview.start, preview.end].forEach((endpoint) => {
      context.fillStyle = preview.valid
        ? level.palette.lavaLight
        : level.palette.lava;
      context.beginPath();
      context.arc(endpoint.x, endpoint.y, 10, 0, Math.PI * 2);
      context.fill();
    });
    context.fillStyle = level.palette.lavaLight;
    context.beginPath();
    context.arc(preview.midpoint.x, preview.midpoint.y, 5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = GAME_CONFIG.text;
    context.font = "600 14px system-ui";
    context.fillText(
      `L ${preview.length.toFixed(0)}px | Angle ${preview.angle.toFixed(1)}°`,
      preview.midpoint.x - 70,
      preview.midpoint.y - 18,
    );
  }

  drawConfirmedViaducts(level, state) {
    const context = this.context;
    level.viaducts.forEach((viaduct) => {
      if (!state.viaductConfirmed.has(viaduct.id)) {
        return;
      }

      context.strokeStyle = level.palette.lavaLight;
      const stable = state.bridgeStates[viaduct.chasmId] === "stable";
      context.strokeStyle = stable
        ? level.palette.lavaLight
        : level.palette.lava;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(viaduct.start.x, viaduct.start.y);
      context.lineTo(viaduct.end.x, viaduct.end.y);
      context.stroke();
      context.fillStyle = stable
        ? level.palette.lavaLight
        : level.palette.lava;
      context.font = "700 14px system-ui";
      context.fillText(
        stable ? "STABLE" : "UNSTABLE",
        (viaduct.start.x + viaduct.end.x) * 0.5 - 35,
        (viaduct.start.y + viaduct.end.y) * 0.5 - 12,
      );
    });
  }

  drawVents(level, state) {
    const context = this.context;
    level.vents.forEach((vent) => {
      const ventState = state.ventStates[vent.id];
      const warning = ventState.phase === "warning";
      const active = ventState.phase === "active";
      context.save();
      context.translate(ventState.x ?? vent.x, vent.y);
      context.fillStyle = active
        ? level.palette.lava
        : warning
          ? level.palette.lavaLight
          : level.palette.wallDark;
      context.globalAlpha = warning
        ? 0.55 + Math.sin(state.elapsed * 8) * 0.25
        : active
          ? 1
          : 0.65;
      context.beginPath();
      context.moveTo(0, vent.height);
      context.lineTo(vent.width * 0.2, 0);
      context.lineTo(vent.width * 0.8, 0);
      context.lineTo(vent.width, vent.height);
      context.closePath();
      context.fill();
      context.globalAlpha = 1;
      context.fillStyle = level.palette.accent;
      context.font = "700 12px system-ui";
      context.fillText(ventState.phase.toUpperCase(), -8, vent.height + 18);
      context.restore();
    });
  }

  drawInterface(level) {
    const context = this.context;

    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 28px system-ui";
    context.fillText("BASALT-CRUST THEODOLITE", 48, 58);
    context.font = "400 18px system-ui";
    context.fillText(level.name, 48, 88);
    context.font = "400 16px system-ui";
    context.fillText("Press 1, 2, or 3 to change level", 48, 112);
    context.fillText("WASD/Arrows — Move | E/Enter — Interact", 48, 136);
    context.fillText("C — Preview viaduct | B — Confirm viaduct", 48, 160);
    context.fillText("Selected block — Q/R — Rotate | E — Release", 48, 184);
    if (level.tutorial) {
      context.fillText(
        "Tutorial — E: select | C: preview | B: confirm | Q/R: rotate",
        48,
        208,
      );
    }
  }

  drawAssemblyOrientation(level, state) {
    const context = this.context;
    const panelX = 910;
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(panelX, 48, 322, 220);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 16px system-ui";
    context.fillText("ASSEMBLY ORIENTATION", panelX + 16, 75);
    context.font = "400 14px system-ui";
    level.assemblies.forEach((assembly, index) => {
      const assemblyState = state.assemblyStates[assembly.id];
      const selected = state.selectedAssemblyId === assembly.id;
      const lineOffset = index * 68;
      context.fillStyle = selected ? level.palette.lavaLight : GAME_CONFIG.text;
      context.fillText(
        `${assembly.name}: H ${assemblyState.horizontalRotation.toFixed(0)}° V ${assemblyState.verticalRotation.toFixed(0)}°`,
        panelX + 16,
        102 + lineOffset,
      );
      context.fillText(
        `Alignment ${assemblyState.alignment.toFixed(0)}%`,
        panelX + 16,
        119 + lineOffset,
      );
      context.fillText(
        `Crusting ${assemblyState.crustingIntensity.toFixed(0)}%`,
        panelX + 16,
        136 + lineOffset,
      );
      context.fillText(
        `Functionality ${assemblyState.functionality.toFixed(0)}%`,
        panelX + 16,
        153 + lineOffset,
      );
    });
  }

  drawResourceCounters(state) {
    const context = this.context;
    const panelX = 910;
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(panelX, 286, 322, 74);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 16px system-ui";
    context.fillText("POLARITY RESOURCES", panelX + 16, 313);
    context.font = "600 18px system-ui";
    context.fillText(
      `Positive: ${state.resourceCounters.positive}`,
      panelX + 16,
      342,
    );
    context.fillText(
      `Negative: ${state.resourceCounters.negative}`,
      panelX + 170,
      342,
    );
  }

  drawSightingFeedback(state) {
    if (!state.sightFeedback) {
      return;
    }

    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 202, 520, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.sightFeedback, 64, 228);
  }

  drawMaintenanceFeedback(state) {
    if (!state.maintenanceFeedback) {
      return;
    }
    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 340, 620, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.maintenanceFeedback, 64, 366);
  }

  drawVentFeedback(state) {
    if (!state.ventFeedback) {
      return;
    }

    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 386, 620, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.ventFeedback, 64, 412);
  }

  drawProgressionFeedback(state) {
    if (!state.progressionFeedback) {
      return;
    }

    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 432, 620, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.progressionFeedback, 64, 458);
  }

  drawLevel2ObjectiveStatus(level, state) {
    if (!level.highPressure) {
      return;
    }
    const context = this.context;
    const lockedCount = level.assemblies.filter(
      (assembly) => state.assemblyStates[assembly.id].locked,
    ).length;
    const stableCount = level.viaducts.filter(
      (viaduct) => state.bridgeStates[viaduct.chasmId] === "stable",
    ).length;
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(910, 374, 322, 74);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 16px system-ui";
    context.fillText("HIGH-PRESSURE OBJECTIVES", 926, 401);
    context.font = "600 14px system-ui";
    context.fillText(
      `Alignment locks ${lockedCount}/${level.assemblies.length}`,
      926,
      424,
    );
    context.fillText(
      `Stable bridges ${stableCount}/${level.viaducts.length}`,
      926,
      441,
    );
  }

  drawLevel3ObjectiveStatus(level, state) {
    if (!level.largeNetwork) {
      return;
    }
    const context = this.context;
    const lockedCount = level.assemblies.filter(
      (assembly) => state.assemblyStates[assembly.id].locked,
    ).length;
    const stableCount = level.viaducts.filter(
      (viaduct) => state.bridgeStates[viaduct.chasmId] === "stable",
    ).length;
    const maintenanceCount = level.assemblies.filter(
      (assembly) =>
        state.assemblyStates[assembly.id].crustingIntensity >= 60,
    ).length;
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(910, 374, 322, 92);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 16px system-ui";
    context.fillText("NETWORK OBJECTIVES", 926, 401);
    context.font = "600 14px system-ui";
    context.fillText(
      `Alignment locks ${lockedCount}/${level.assemblies.length}`,
      926,
      424,
    );
    context.fillText(
      `Stable routes ${stableCount}/${level.viaducts.length}`,
      926,
      441,
    );
    context.fillText(
      `Maintenance urgent ${maintenanceCount}/${level.assemblies.length}`,
      926,
      458,
    );
  }

  drawRoutePlanner(level, state) {
    if (!level.largeNetwork) {
      return;
    }
    const context = this.context;
    const primaryStable =
      state.bridgeStates["bridge-3"] === "stable";
    const secondaryStable =
      state.bridgeStates["bridge-3-b"] === "stable";
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(910, 470, 322, 92);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 16px system-ui";
    context.fillText("ROUTE PLANNER", 926, 497);
    context.font = "600 14px system-ui";
    context.fillText(
      `Primary route ${primaryStable ? "STABLE" : "UNSTABLE"}`,
      926,
      520,
    );
    context.fillText(
      `Secondary route ${secondaryStable ? "STABLE" : "UNSTABLE"}`,
      926,
      537,
    );
    context.fillText(
      `Resources +${state.resourceCounters.positive} -${state.resourceCounters.negative}`,
      926,
      554,
    );
  }

  drawConstructionWindow(level, state) {
    if (!level.largeNetwork) {
      return;
    }
    const context = this.context;
    const active = state.constructionWindowRemaining > 0;
    context.fillStyle = "rgba(0, 0, 0, 0.72)";
    context.fillRect(910, 570, 322, 62);
    context.fillStyle = active
      ? level.palette.lavaLight
      : level.palette.lava;
    context.font = "700 16px system-ui";
    context.fillText(
      active
        ? `CONSTRUCTION WINDOW ${state.constructionWindowRemaining.toFixed(1)}s`
        : "CONSTRUCTION WINDOW CLOSED",
      926,
      597,
    );
    context.font = "600 14px system-ui";
    context.fillText("All vents inactive required", 926, 619);
  }

  drawFinalDestination(level, state) {
    if (!level.finalDestination || !state.finalDestinationUnlocked) {
      return;
    }
    const context = this.context;
    const destination = level.finalDestination;
    context.save();
    context.translate(destination.x, destination.y);
    context.strokeStyle = level.palette.lavaLight;
    context.lineWidth = 6;
    context.beginPath();
    context.arc(0, 0, destination.radius, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = level.palette.lavaLight;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(0, 0, destination.radius - 8, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 14px system-ui";
    context.textAlign = "center";
    context.fillText("FINAL DESTINATION", 0, -destination.radius - 12);
    context.restore();
  }

  drawPolarityFeedback(state) {
    if (!state.polarityFeedback) {
      return;
    }
    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 294, 620, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.polarityFeedback, 64, 320);
  }

  drawViaductFeedback(state) {
    if (!state.viaductFeedback) {
      return;
    }
    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.82)";
    context.fillRect(48, 248, 620, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "700 18px system-ui";
    context.fillText(state.viaductFeedback, 64, 274);
  }

  drawInteractionPrompt(state) {
    if (!state.prompt) {
      return;
    }
    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.75)";
    context.fillRect(48, 156, 420, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "600 18px system-ui";
    context.fillText(state.prompt.prompt, 64, 182);
  }

  drawAssemblyControls(state) {
    if (!state.selectedAssemblyId) {
      return;
    }
    const context = this.context;
    context.fillStyle = "rgba(0, 0, 0, 0.78)";
    context.fillRect(48, 156, 520, 38);
    context.fillStyle = GAME_CONFIG.text;
    context.font = "600 18px system-ui";
    context.fillText("A/D or Left/Right — H | W/S or Up/Down — V | Esc — Exit", 64, 182);
    context.fillText("M — Maintenance", 64, 204);
  }

  drawGame(state) {
    const level = LEVELS[state.levelIndex];
    this.drawStaticLayer(level);
    this.drawRestrictedRegions(level, state);
    this.drawSafePlatforms(level, state);
    this.drawBoundaries(level);
    this.drawObjects(state);
    this.drawInteractables(level, state);
    this.drawPolarityBlocks(level, state);
    this.drawAssemblies(level, state);
    this.drawAlignmentTargets(level, state);
    this.drawSightLines(level, state);
    this.drawViaductPreview(state, level);
    this.drawConfirmedViaducts(level, state);
    this.drawVents(level, state);
    this.drawInterface(level);
    this.drawAssemblyOrientation(level, state);
    this.drawResourceCounters(state);
    this.drawLevel2ObjectiveStatus(level, state);
    this.drawLevel3ObjectiveStatus(level, state);
    this.drawRoutePlanner(level, state);
    this.drawConstructionWindow(level, state);
    this.drawFinalDestination(level, state);
    this.drawInteractionPrompt(state);
    this.drawAssemblyControls(state);
    this.drawSightingFeedback(state);
    this.drawMaintenanceFeedback(state);
    this.drawVentFeedback(state);
    this.drawProgressionFeedback(state);
    this.drawViaductFeedback(state);
    this.drawPolarityFeedback(state);
  }
}
