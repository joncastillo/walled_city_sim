// Tunable lighting levels. The light scorer in .local/lightrun.mjs sets these between frames.
// Night values apply outdoors only: the weather scales them by how open the sky is.
export const look = {
  nightAmbient: .1, nightFill: .3, nightNorth: 2, nightSouth: 1.4, nightExposure: 1,
  dayExposure: 1.7, sun: 1.9, lampLight: 18, lampReach: 16,
}
export const poolGain = { value: .15 }
