import { allBlocksPaired } from "./blocks.js";

function bridgeReadiness(state, bridge, allPaired) {
  const hazardsClear = state.world.vents.every(
    (vent) => vent.phase === "dormant",
  );
  const blockersClear = (bridge.obstacleIds ?? []).every((id) => (
    !state.world.alignmentObstacles.some((obstacle) => obstacle.id === id && obstacle.blocking)
  ));
  const crustsClear = (bridge.crustIds ?? []).every((id) => (
    !(state.world.temporaryCrust ?? []).some(
      (crust) => crust.id === id && (crust.phase === "formed" || crust.phase === "crumbling"),
    )
  ));
  const valid = state.angleAligned && allPaired && hazardsClear && blockersClear && crustsClear;
  const stability = valid ? Math.round(state.alignment * 100) : 0;
  return { valid: valid && stability >= 87, stability };
}

export function updateBridges(state) {
  const allPaired = allBlocksPaired(state.world);
  state.input.constructPressed = false;
  for (const bridge of state.world.bridges) {
    const wasActive = bridge.active;
    const readiness = bridgeReadiness(state, bridge, allPaired);
    bridge.stability = readiness.stability;
    bridge.active = readiness.valid;
    if (bridge.active !== wasActive) {
      state.lastMessage = bridge.active
        ? `Stable viaduct locked at ${bridge.stability}% integrity.`
        : "Viaduct destabilized. Restore alignment, paired blocks, and safe conditions.";
    }
  }
}
