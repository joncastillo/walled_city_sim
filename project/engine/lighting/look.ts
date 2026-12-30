import { liveUniform } from '../../../engine/ready-made/live-uniforms.ts'

// Tunable lighting levels. The light scorer in .local/lightrun.mjs sets these between frames.
// Night values apply outdoors only: the weather scales them by how open the sky is.
export const look = {
  nightAmbient: .035, nightFill: .07, nightNorth: .78, nightSouth: .5, nightExposure: 1,
  dayExposure: 1.7, sun: 1.9, lampLight: 190, lampReach: 19,
  lampTint: '#fff0dc', fluorescentTint: '#e4efff',
  fixturePower: 1.4, fixtureGlow: 1.5,
}
export const poolGain = liveUniform('pool-gain', .15)

// Apply camera gain to linear light once, before tone mapping.
export const exposureGain = 2 ** -1.8
const nightExposureGain = 2 ** -.8

export function viewExposure(night: boolean, open: number) {
  const inside = night ? 3.15 * look.nightExposure : 2.3
  const outside = night ? 1.6 * look.nightExposure : .95 * look.dayExposure
  return (night ? nightExposureGain : exposureGain) * (inside + (outside - inside) * open)
}
