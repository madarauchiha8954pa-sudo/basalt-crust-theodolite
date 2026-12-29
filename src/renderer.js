import { angularError, isTheodoliteAligned } from "./theodolite.js";

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;

function pulse(time, speed = 1, min = 0, max = 1) {
  return min + (Math.sin(time * speed) + 1) * 0.5 * (max - min);
}

function glowLine(context, x1, y1, x2, y2, color, coreWidth, glowWidth, alpha = 1) {
  context.save();
  context.lineCap = "round";
  context.strokeStyle = color;
  context.globalAlpha = alpha * 0.22;
  context.lineWidth = glowWidth;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
  context.globalAlpha = alpha * 0.5;
  context.lineWidth = coreWidth * 2;
  context.stroke();
  context.globalAlpha = alpha;
  context.lineWidth = coreWidth;
  context.stroke();
  context.restore();
}

function drawCalderaBackground(context, elapsed) {
  const sky = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, "#17131f");
  sky.addColorStop(0.45, "#3b2028");
  sky.addColorStop(1, "#8f3827");
  context.fillStyle = sky;
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  context.fillStyle = "rgba(18, 14, 24, 0.82)";
  context.beginPath();
  context.moveTo(0, 210);
  context.bezierCurveTo(130, 178, 178, 225, 300, 188);
  context.bezierCurveTo(430, 148, 510, 218, 650, 178);
  context.bezierCurveTo(790, 138, 875, 190, 960, 160);
  context.lineTo(960, 365);
  context.lineTo(0, 365);
  context.closePath();
  context.fill();

  context.fillStyle = "#2d2025";
  context.beginPath();
  context.moveTo(0, 300);
  context.lineTo(0, 245);
  context.lineTo(108, 205);
  context.lineTo(190, 270);
  context.lineTo(318, 178);
  context.lineTo(430, 278);
  context.lineTo(548, 192);
  context.lineTo(680, 275);
  context.lineTo(822, 168);
  context.lineTo(960, 244);
  context.lineTo(960, 370);
  context.closePath();
  context.fill();

  context.fillStyle = "#17151a";
  context.beginPath();
  context.moveTo(0, 330);
  context.lineTo(92, 248);
  context.lineTo(175, 318);
  context.lineTo(286, 232);
  context.lineTo(390, 330);
  context.lineTo(510, 220);
  context.lineTo(622, 324);
  context.lineTo(748, 236);
  context.lineTo(860, 318);
  context.lineTo(960, 250);
  context.lineTo(960, 390);
  context.lineTo(0, 390);
  context.closePath();
  context.fill();

  for (const river of [
    { startX: 96, endX: 324, y: 282 },
    { startX: 535, endX: 792, y: 304 },
  ]) {
    context.strokeStyle = "rgba(255, 92, 32, 0.8)";
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(river.startX, 360);
    context.bezierCurveTo(river.startX + 18, river.y, river.endX - 60, river.y + 18, river.endX, river.y);
    context.stroke();
  }

  context.fillStyle = "rgba(45, 35, 48, 0.72)";
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 211 + elapsed * 5) % 1080) - 60;
    context.beginPath();
    context.ellipse(x, 138 - (i % 2) * 28, 82, 18, -0.08, 0, Math.PI * 2);
    context.fill();
  }

  for (let i = 0; i < 22; i += 1) {
    const x = (i * 83 + elapsed * (3 + i % 3)) % (CANVAS_WIDTH + 20);
    const y = 75 + ((i * 71 + elapsed * (8 + i % 4)) % 330);
    const ember = i % 5 === 0;
    context.fillStyle = ember
      ? `rgba(255, 155, 62, ${0.45 + Math.sin(elapsed * 3 + i) * 0.2})`
      : "rgba(189, 174, 160, 0.38)";
    context.fillRect(x, y, ember ? 2 : 1, ember ? 2 : 1);
  }

  for (const eruption of [270, 714]) {
    const pulse = 12 + Math.sin(elapsed * 1.1 + eruption) * 5;
    context.fillStyle = "rgba(255, 99, 38, 0.72)";
    context.beginPath();
    context.arc(eruption, 260 - pulse, 5 + pulse * 0.18, 0, Math.PI * 2);
    context.fill();
  }
}

function drawBackground(context, elapsed = 0, world) {
  if (world?.levelTheme === "caldera") {
    drawCalderaBackground(context, elapsed);
    return;
  }
  const sky = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, "#211c29");
  sky.addColorStop(0.52, "#542b2c");
  sky.addColorStop(1, "#bd5128");
  context.fillStyle = sky;
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  context.fillStyle = "#39242a";
  context.beginPath();
  context.moveTo(0, 326);
  context.lineTo(0, 232);
  context.lineTo(86, 272);
  context.lineTo(154, 189);
  context.lineTo(244, 282);
  context.lineTo(354, 205);
  context.lineTo(442, 296);
  context.lineTo(560, 211);
  context.lineTo(657, 284);
  context.lineTo(748, 185);
  context.lineTo(851, 277);
  context.lineTo(960, 222);
  context.lineTo(960, 365);
  context.closePath();
  context.fill();

  for (let i = 0; i < 13; i += 1) {
    const x = (i * 83 + 26) % CANVAS_WIDTH;
    const y = 55 + ((i * 47) % 190);
    const flicker = 0.3 + Math.sin(elapsed * 1.8 + i) * 0.12;
    context.fillStyle = `rgba(255, 195, 115, ${flicker})`;
    context.fillRect(x, y, 2, 2);
  }
}


function drawLava(context, chasm, elapsed) {
  const top = 476 + Math.sin(elapsed * 2.2 + chasm.x) * 4;
  const lava = context.createLinearGradient(0, top, 0, CANVAS_HEIGHT);
  lava.addColorStop(0, "#ffd36e");
  lava.addColorStop(0.18, "#f36a24");
  lava.addColorStop(1, "#8d241d");
  context.fillStyle = lava;
  context.fillRect(chasm.x, top, chasm.width, CANVAS_HEIGHT - top);

  // Wavering molten surface crest and rising heat bands.
  context.save();
  context.beginPath();
  context.rect(chasm.x, top, chasm.width, CANVAS_HEIGHT - top);
  context.clip();
  context.fillStyle = "rgba(255, 226, 128, 0.32)";
  context.beginPath();
  context.moveTo(chasm.x, top);
  const segments = Math.max(6, Math.round(chasm.width / 16));
  for (let i = 0; i <= segments; i += 1) {
    const x = chasm.x + (chasm.width * i) / segments;
    context.lineTo(x, top + Math.sin(elapsed * 2.8 + i * 0.8 + chasm.x * 0.03) * 3);
  }
  context.lineTo(chasm.x + chasm.width, top + 10);
  context.lineTo(chasm.x, top + 10);
  context.closePath();
  context.fill();
  for (let band = 0; band < 3; band += 1) {
    const bandY = top + 22 + band * 18 + Math.sin(elapsed * 1.3 + band + chasm.x) * 5;
    context.fillStyle = "rgba(255, 180, 74, 0.08)";
    context.fillRect(chasm.x, bandY, chasm.width, 5);
  }
  context.restore();

  // Deterministic rising embers (no mutable particle state).
  const emberCount = Math.max(4, Math.round(chasm.width / 28));
  for (let i = 0; i < emberCount; i += 1) {
    const seed = i * 31.7 + chasm.x * 0.11;
    const cycle = (elapsed * (0.32 + (i % 3) * 0.08) + seed * 0.13) % 1;
    const ex = chasm.x + 6 + ((Math.sin(seed + cycle * 4.5) + 1) * 0.5) * (chasm.width - 12);
    const ey = CANVAS_HEIGHT - cycle * (CANVAS_HEIGHT - top);
    context.fillStyle = `rgba(255, 214, 120, ${(1 - cycle) * 0.75})`;
    context.beginPath();
    context.arc(ex, ey, 1 + (i % 2) * 0.7, 0, Math.PI * 2);
    context.fill();
  }

  context.fillStyle = "rgba(255, 206, 100, 0.4)";

  for (let i = 0; i < 5; i += 1) {
    const x = chasm.x + ((i * 47 + elapsed * 18) % chasm.width);
    const y = top + 18 + Math.sin(elapsed * 2 + i) * 6;
    context.beginPath();
    context.ellipse(x, y, 9 + (i % 3) * 3, 2, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.strokeStyle = "rgba(255, 238, 153, 0.48)";
  context.lineWidth = 1;
  for (let i = 0; i < 3; i += 1) {
    context.beginPath();
    context.moveTo(chasm.x + i * 31, top + 10);
    context.bezierCurveTo(
      chasm.x + i * 31 + 20,
      top + 4 + Math.sin(elapsed * 4 + i) * 4,
      chasm.x + i * 31 + 38,
      top + 16,
      chasm.x + i * 31 + 58,
      top + 8,
    );
    context.stroke();
  }
}

function drawPlatform(context, platform) {
  const { x, y, width, height } = platform;
  context.fillStyle = platform.kind === "ledge" ? "#514443" : "#302b31";
  context.fillRect(x, y, width, height);
  context.fillStyle = platform.kind === "ledge" ? "#938075" : "#776254";
  context.fillRect(x, y, width, 7);
  context.fillStyle = "#493c3c";

  for (let mark = x + 24; mark < x + width; mark += 68) {
    context.beginPath();
    context.moveTo(mark, y + 7);
    context.lineTo(mark + 12, y + 7);
    context.lineTo(mark + 4, y + 16);
    context.closePath();
    context.fill();
  }
  context.strokeStyle = "rgba(198, 162, 126, 0.28)";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(x + 12, y + 15);
  context.lineTo(x + width - 12, y + 15);
  context.stroke();
}

function drawVents(context, world, elapsed) {
  for (const vent of world.vents) {
    const color = vent.phase === "active"
      ? "#ff6634"
      : vent.phase === "warning"
        ? "#ffd46e"
        : vent.phase === "crusting"
          ? "#b35b38"
          : "#66565a";

    context.fillStyle = "#252127";
    context.fillRect(vent.x - 4, vent.y - 5, vent.width + 8, 12);
    context.fillStyle = color;
    context.fillRect(vent.x, vent.y - 4, vent.width, 6);

    if (vent.phase === "crusting") {
      context.fillStyle = "#47343a";
      context.fillRect(vent.x - 3, vent.y - 7, vent.width + 6, 8);
      context.strokeStyle = "#ec9a52";
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(vent.x + 7, vent.y - 6);
      context.lineTo(vent.x + 14, vent.y - 1);
      context.lineTo(vent.x + 21, vent.y - 6);
      context.stroke();
    }

    if (vent.phase === "warning") {
      const wave = (elapsed * 1.6) % 1;
      context.save();
      context.globalAlpha = (1 - wave) * 0.7;
      context.strokeStyle = "#ffd46e";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(
        vent.x + vent.width / 2,
        vent.y - 3,
        vent.width * (0.5 + wave * 0.7),
        5 + wave * 8,
        0,
        0,
        Math.PI * 2,
      );
      context.stroke();
      context.restore();
    }

    if (vent.phase === "warning" || vent.phase === "active") {
      const height = vent.phase === "active"
        ? 62 + Math.sin(elapsed * 17) * 9
        : 18;

      if (vent.phase === "active") {
        context.save();
        context.globalAlpha = pulse(elapsed * 3 + vent.x, 2.2, 0.2, 0.45);
        context.fillStyle = "#ffd36e";
        context.beginPath();
        context.ellipse(vent.x + vent.width / 2, vent.y - 2, vent.width * 0.9, 8, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      }

      context.fillStyle = vent.phase === "active"
        ? "rgba(255, 104, 35, 0.78)"
        : "rgba(255, 212, 110, 0.5)";

      context.beginPath();
      context.moveTo(vent.x + 5, vent.y - 5);
      context.lineTo(vent.x + vent.width / 2, vent.y - height);
      context.lineTo(vent.x + vent.width - 5, vent.y - 5);
      context.closePath();
      context.fill();

      if (vent.phase === "active") {
        for (let i = 0; i < 4; i += 1) {
          const cycle = (elapsed * (0.9 + i * 0.14) + i * 0.25 + vent.x * 0.01) % 1;
          const sx = vent.x + vent.width * (0.2 + i * 0.2) + Math.sin(elapsed * 7 + i) * 5;
          const sy = vent.y - 12 - cycle * 72;
          context.fillStyle = `rgba(255, 216, 120, ${(1 - cycle) * 0.85})`;
          context.beginPath();
          context.arc(sx, sy, 1.5 + (i % 2), 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }
}

function drawCalderaFeatures(context, world, elapsed) {

  for (const quake of world.earthquakes ?? []) {
    if (quake.phase !== "warning") continue;
    context.save();
    context.globalAlpha = 0.45 + Math.sin(elapsed * 10) * 0.25;
    context.strokeStyle = "#ffd46e";
    context.lineWidth = 3;
    context.setLineDash([8, 6]);
    context.strokeRect(18, 118, CANVAS_WIDTH - 36, 292);
    context.setLineDash([]);
    context.restore();
  }

  for (const rock of world.fallingRocks ?? []) {
    if (rock.phase === "warning") {
      context.save();
      context.globalAlpha = 0.55 + Math.sin(elapsed * 14) * 0.25;
      context.fillStyle = "#ffd36e";
      context.beginPath();
      context.ellipse(rock.x + rock.width / 2, rock.targetY - 4, rock.width + 8, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    } else if (rock.phase === "falling") {
      context.fillStyle = "#30272b";
      context.beginPath();
      context.moveTo(rock.x + rock.width / 2, rock.y);
      context.lineTo(rock.x + rock.width, rock.y + rock.height * 0.7);
      context.lineTo(rock.x + rock.width * 0.72, rock.y + rock.height);
      context.lineTo(rock.x + rock.width * 0.18, rock.y + rock.height * 0.82);
      context.closePath();
      context.fill();
      context.fillStyle = "#a57858";
      context.fillRect(rock.x + 4, rock.y + 5, 5, 4);
    }
  }

  for (const zone of world.safeZones) {
    context.fillStyle = "rgba(110, 231, 183, 0.16)";
    context.fillRect(zone.x, zone.y, zone.width, zone.height);
    context.fillStyle = "rgba(164, 245, 207, 0.7)";
    context.font = "bold 9px Segoe UI, sans-serif";
    context.fillText(zone.label, zone.x, zone.y - 7);
  }

  for (const platform of world.rotatingPlatforms) {
    context.save();
    context.translate(
      platform.x + platform.width / 2,
      platform.y + platform.height / 2
    );
    context.rotate(platform.angle);
    context.fillStyle = "#877667";
    context.fillRect(
      -platform.width / 2,
      -platform.height / 2,
      platform.width,
      platform.height
    );
    context.fillStyle = "#c1a68b";
    context.fillRect(
      -platform.width / 2,
      -platform.height / 2,
      platform.width,
      3
    );
    context.restore();
  }

  for (const obstacle of world.alignmentObstacles) {
    context.fillStyle = obstacle.blocking ? "#352e34" : "#477f70";
    context.fillRect(
      obstacle.x,
      obstacle.y,
      obstacle.width,
      obstacle.height
    );
    context.fillStyle = obstacle.blocking ? "#a36a4e" : "#8ce1b7";
    context.fillRect(
      obstacle.x + 4,
      obstacle.y + 4,
      obstacle.width - 8,
      obstacle.height - 8
    );
  }

  for (const crust of world.temporaryCrust ?? []) {
    if (crust.phase === "dormant") continue;
    if (crust.phase === "warning") {
      context.save();
      context.globalAlpha = 0.35 + (Math.sin(elapsed * 12) + 1) * 0.25;
      context.strokeStyle = "#ffd26e";
      context.lineWidth = 3;
      context.setLineDash([6, 5]);
      context.strokeRect(crust.x, crust.y, crust.width, crust.height);
      context.setLineDash([]);
      context.restore();
      continue;
    }

    context.fillStyle = crust.phase === "crumbling" ? "#8d5948" : "#554751";
    context.fillRect(crust.x, crust.y, crust.width, crust.height);
    context.fillStyle = crust.phase === "crumbling" ? "#ffb36e" : "#b69a87";
    context.fillRect(crust.x, crust.y, crust.width, 4);
    context.strokeStyle = crust.phase === "crumbling" ? "#ffcf74" : "#342c37";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(crust.x + 6, crust.y + 7);
    context.lineTo(crust.x + crust.width / 2, crust.y + crust.height - 4);
    context.lineTo(crust.x + crust.width - 7, crust.y + 8);
    context.stroke();
  }
}

function drawPlayer(context, player) {
  if (
    player.invulnerability > 0 &&
    Math.floor(player.invulnerability * 12) % 2 === 0
  ) return;

  context.fillStyle = "rgba(12, 9, 12, 0.34)";
  context.beginPath();
  context.ellipse(
    player.x + player.width / 2,
    player.y + player.height + 2,
    16,
    5,
    0,
    0,
    Math.PI * 2
  );
  context.fill();

  context.fillStyle = "#e9c7a2";
  context.fillRect(player.x + 7, player.y + 2, 15, 15);
  context.fillStyle = "#372b32";
  context.fillRect(player.x + 4, player.y + 17, 21, 21);
  context.fillStyle = "#e9793b";
  context.fillRect(player.x + 3, player.y + 19, 5, 17);
  context.fillRect(player.x + 22, player.y + 19, 5, 17);
  context.fillStyle = "#d6c6b5";
  context.fillRect(player.x + 5, player.y + 36, 7, 6);
  context.fillRect(player.x + 18, player.y + 36, 7, 6);
  context.fillStyle = "#30252b";
  context.fillRect(player.x + 17, player.y + 7, 3, 3);
}

function drawTheodolites(context, state) {
  const elapsed = state.renderElapsed ?? state.elapsed;
  for (const scope of state.world.theodolites) {
    const partner = state.world.theodolites.find(
      ({ id }) => id === scope.partnerId
    );
    const activeScope = true;
    const aligned = activeScope
      && isTheodoliteAligned(scope)
      && (!partner || isTheodoliteAligned(partner))
      && !state.alignmentObstructed;

    const beamLength = partner
      ? Math.hypot(partner.x - scope.x, partner.y - scope.y)
      : 420;
    const endX = scope.x + Math.cos(scope.angle) * beamLength;
    const endY = scope.y + Math.sin(scope.angle) * beamLength;
    const beamColor = !activeScope
      ? "rgba(255, 183, 91, 0.2)"
      : aligned
        ? "rgba(120, 255, 190, 0.82)"
        : "rgba(255, 183, 91, 0.62)";

    context.save();
    if (activeScope) {
      glowLine(
        context,
        scope.x,
        scope.y - 1,
        endX,
        endY,
        aligned ? "#78ffbe" : "#ffb75b",
        aligned ? 2.5 : 1.5,
        aligned ? 11 : 6,
        aligned ? 0.55 : 0.25,
      );
    }
    context.strokeStyle = beamColor;
    context.lineWidth = aligned ? 3 : 2;
    context.setLineDash([12, 8]);
    context.lineDashOffset = -(aligned ? elapsed * 42 : elapsed * 20);
    context.beginPath();
    context.moveTo(scope.x, scope.y);
    context.lineTo(endX, endY);
    context.stroke();
    context.setLineDash([]);

    // Travelling light packets along the calibration beam.
    if (activeScope && !state.alignmentObstructed) {
      const packets = aligned ? 3 : 2;
      context.fillStyle = aligned ? "#b6ffdc" : "#ffd08b";
      for (let i = 0; i < packets; i += 1) {
        const progress = (elapsed * (aligned ? 0.7 : 0.38) + i / packets) % 1;
        context.globalAlpha = aligned ? 0.9 : 0.45;
        context.beginPath();
        context.arc(
          scope.x + (endX - scope.x) * progress,
          scope.y + (endY - scope.y) * progress,
          aligned ? 2.5 : 1.8,
          0,
          Math.PI * 2,
        );
        context.fill();
      }
      context.globalAlpha = 1;
    }

    context.fillStyle = "#1c2026";
    context.fillRect(scope.x - 12, scope.y - 12, 24, 21);
    context.fillStyle = scope.polarity === "positive" ? "#ffb95e" : "#7dd9f3";
    context.beginPath();
    context.arc(scope.x, scope.y - 1, 7, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#d1b995";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(scope.x, scope.y - 1);
    context.lineTo(
      scope.x + Math.cos(scope.angle) * 17,
      scope.y + Math.sin(scope.angle) * 17 - 1
    );
    context.stroke();

    if (state.activeTheodoliteId === scope.id) {
      context.strokeStyle = isTheodoliteAligned(scope) ? "#88f3bd" : "#ffd08b";
      context.lineWidth = 2;
      context.globalAlpha = pulse(elapsed, 4.5, 0.6, 1);
      context.beginPath();
      context.arc(scope.x, scope.y - 1, 19 + Math.sin(elapsed * 4.5) * 1.5, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }

    context.restore();
  }
}

function drawBlocks(context, state) {
  const elapsed = state.renderElapsed ?? state.elapsed;
  for (const block of state.world.blocks) {
    const positive = block.polarity === "positive";
    const color = positive ? "#f5a647" : "#62d4ed";

    if (block.locked) {
      const wave = (elapsed * 0.8 + block.x * 0.01) % 1;
      context.save();
      context.globalAlpha = (1 - wave) * 0.55;
      context.strokeStyle = "#a5e5c1";
      context.lineWidth = 2;
      context.beginPath();
      context.arc(
        block.x + block.width / 2,
        block.y + block.height / 2,
        14 + wave * 14,
        0,
        Math.PI * 2,
      );
      context.stroke();
      context.restore();
    }
    if (state.carriedBlockId === block.id) {
      context.save();
      context.strokeStyle = "#ffd08b";
      context.lineWidth = 2;
      context.globalAlpha = pulse(elapsed, 6, 0.45, 0.95);
      context.strokeRect(block.x - 4, block.y - 4, block.width + 8, block.height + 8);
      context.restore();
    }

    context.fillStyle = block.locked ? "#a5e5c1" : color;
    context.fillRect(block.x, block.y, block.width, block.height);
    context.strokeStyle = "#1c1a20";
    context.lineWidth = 2;
    context.strokeRect(
      block.x + 3,
      block.y + 3,
      block.width - 6,
      block.height - 6
    );

    context.fillStyle = "#1c1a20";
    context.font = "bold 15px Segoe UI, sans-serif";
    context.textAlign = "center";
    context.fillText(
      positive ? "+" : "−",
      block.x + block.width / 2,
      block.y + 16
    );
    if (block.pairId) {
      context.font = "bold 8px Segoe UI, sans-serif";
      context.fillText(block.pairId.slice(-1), block.x + block.width - 4, block.y + 7);
    }
  }

  context.textAlign = "left";
}

function drawBridges(context, state) {
  for (const bridge of state.world.bridges) {
    if (!bridge.active) {
      context.save();
      context.globalAlpha = 0.28;
      context.strokeStyle = "#87a4a7";
      context.lineWidth = 2;
      context.setLineDash([7, 7]);
      context.strokeRect(bridge.x, bridge.y, bridge.width, bridge.height);
      context.setLineDash([]);
      context.restore();
      continue;
    }

    const elapsed = state.renderElapsed ?? state.elapsed;
    context.save();
    context.shadowColor = "#79e9ed";
    context.shadowBlur = 14 + Math.sin(elapsed * 3 + bridge.x) * 4;
    context.fillStyle = "#70dce3";
    context.fillRect(bridge.x, bridge.y, bridge.width, bridge.height);
    context.shadowBlur = 0;
    context.fillStyle = "#c5ffff";
    context.fillRect(bridge.x, bridge.y, bridge.width, 4);
    // Flowing energy segments along the stabilized viaduct deck.
    context.strokeStyle = "rgba(225, 255, 255, 0.7)";
    context.lineWidth = 2;
    context.setLineDash([10, 18]);
    context.lineDashOffset = -elapsed * 48;
    context.beginPath();
    context.moveTo(bridge.x, bridge.y + 5);
    context.lineTo(bridge.x + bridge.width, bridge.y + 5);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = "#408f9b";

    for (
      let x = bridge.x + 12;
      x < bridge.x + bridge.width;
      x += 24
    ) {
      context.fillRect(x, bridge.y + 8, 3, bridge.height - 8);
    }

    context.restore();
  }
}


export function drawScene(context, state) {
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const elapsed = state.elapsed;
  const world = state.world;
  context.save();
  if (state.levelIndex === 2 && (state.cameraShake ?? 0) > 0) {
    context.translate(
      Math.sin((state.renderElapsed ?? elapsed) * 47) * state.cameraShake,
      Math.cos((state.renderElapsed ?? elapsed) * 41) * state.cameraShake * 0.35,
    );
  }
  drawBackground(context, elapsed, world);

  for (const chasm of world.chasms) {
    drawLava(context, chasm, elapsed);
  }

  for (const decoration of world.decorations) {
    context.fillStyle = "#30282d";
    context.beginPath();
    context.moveTo(decoration.x - decoration.size, 430);
    context.lineTo(decoration.x, 430 - decoration.size);
    context.lineTo(decoration.x + decoration.size, 430);
    context.closePath();
    context.fill();

    context.fillStyle = "#513a38";
    context.fillRect(decoration.x - 4, 418, 8, 12);
  }

  for (const platform of world.platforms) {
    drawPlatform(context, platform);
  }

  drawVents(context, world, elapsed);
  drawCalderaFeatures(context, world, elapsed);
  drawBridges(context, state);
  drawTheodolites(context, state);
  drawBlocks(context, state);
  drawPlayer(context, state.player);
  context.restore();

  context.fillStyle = "#f3a342";
  context.font = "bold 18px Segoe UI, sans-serif";
  context.fillText("MAGMA THEODOLITE", 28, 42);

  context.fillStyle = "#ecd7be";
  context.font = "14px Segoe UI, sans-serif";

  const levelNames = [
    "The Alignment Chamber",
    "The Volcanic Crossing",
    "The Shattered Caldera",
  ];

  context.fillText(
    `${levelNames[state.levelIndex]} · Level ${state.levelIndex + 1}`,
    28,
    66
  );

  context.fillStyle = state.isAligned ? "#8ff1bc" : "#f2c38f";
  context.fillText(`ALIGNMENT ${Math.round(state.alignment * 100)}%`, 28, 90);

  context.fillStyle = "#f5d6b8";
  context.fillText(
    `HEALTH ${"●".repeat(state.player.health)}${"○".repeat(3 - state.player.health)}`,
    28,
    112
  );

  const bridge = world.bridges.find((item) => item.active);

  if (bridge) {
    context.fillStyle = "#a9f5d1";
    context.fillText(`VIADUCT STABILITY ${bridge.stability}%`, 28, 134);
  }

  if (state.alignmentObstructed) {
    context.fillStyle = "#ffb66d";
    context.fillText("LASER PATH OBSTRUCTED", 28, 178);
  }
  const activeScope = world.theodolites.find(({ id }) => id === state.activeTheodoliteId);
  if (activeScope) {
    const errorDegrees = angularError(activeScope.angle, activeScope.targetAngle) * 180 / Math.PI;
    context.fillStyle = isTheodoliteAligned(activeScope) ? "#8ff1bc" : "#f2c38f";
    context.font = "bold 12px Segoe UI, sans-serif";
    context.fillText(
      `${activeScope.id.toUpperCase()} SCOPE · ${isTheodoliteAligned(activeScope) ? "AIM ALIGNED" : `AIM ERROR ${errorDegrees.toFixed(1)}°`}`,
      28,
      156,
    );
  }

  if (state.screen === "complete") {
    context.fillStyle = "rgba(15, 11, 16, 0.76)";
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    context.textAlign = "center";
    context.fillStyle = "#ffca88";
    context.font = "bold 34px Segoe UI, sans-serif";
    context.fillText("SURVEY COMPLETE", CANVAS_WIDTH / 2, 238);

    context.fillStyle = "#f7e9d8";
    context.font = "18px Segoe UI, sans-serif";
    context.fillText(
      `${levelNames[state.levelIndex]} connected by stable viaducts.`,
      CANVAS_WIDTH / 2,
      274
    );

    context.textAlign = "left";
  }

  if (state.screen === "levelSelect") {
    context.fillStyle = "rgba(15, 11, 16, 0.72)";
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    context.textAlign = "center";
    context.fillStyle = "#ffca88";
    context.font = "bold 30px Segoe UI, sans-serif";
    context.fillText("SELECT AN UNLOCKED LEVEL ABOVE", CANVAS_WIDTH / 2, 266);
    context.textAlign = "left";
  }
}
