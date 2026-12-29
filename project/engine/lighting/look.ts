import { liveUniform } from '../../../engine/ready-made/live-uniforms.ts'

// Tunable lighting levels. The light scorer in .local/lightrun.mjs sets these between frames.
// Night values apply outdoors only: the weather scales them by how open the sky is.
export const look = {
  nightAmbient: .025, nightFill: .055, nightNorth: .55, nightSouth: .35, nightExposure: 1,
  dayExposure: 1.7, sun: 1.9, lampLight: 18, lampReach: 16,
}
export const poolGain = liveUniform('pool-gain', .15)

// One stop below the previous camera setting, matching the change from +0.15 to -0.85 EV in Unreal.
// Apply it to linear light once, before the lens curve. Leave fixture power and shadow detail intact.
export const exposureGain = .5

export function viewExposure(night: boolean, open: number) {
  const inside = night ? 2.9 * look.nightExposure : 2.1
  const outside = night ? 2.05 * look.nightExposure : .95 * look.dayExposure
  return exposureGain * (inside + (outside - inside) * open)
}
