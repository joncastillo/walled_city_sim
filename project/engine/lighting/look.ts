import { liveUniform } from '../../../engine/ready-made/live-uniforms.ts'

// Tunable lighting levels. The light scorer in .local/lightrun.mjs sets these between frames.
// Night values apply outdoors only: the weather scales them by how open the sky is.
export const look = {
  nightAmbient: .035, nightFill: .075, nightNorth: .66, nightSouth: .43, nightExposure: 1,
  dayExposure: 1.7, sun: 1.9, lampLight: 21, lampReach: 16,
}
export const poolGain = liveUniform('pool-gain', .15)

// Match the change from +0.15 to -1.65 stops in Unreal.
// Apply it to linear light once, before the lens curve. Leave fixture power and shadow detail intact.
export const exposureGain = 2 ** -1.8

export function viewExposure(night: boolean, open: number) {
  const inside = night ? 3.15 * look.nightExposure : 2.3
  const outside = night ? 2.15 * look.nightExposure : .95 * look.dayExposure
  return exposureGain * (inside + (outside - inside) * open)
}
