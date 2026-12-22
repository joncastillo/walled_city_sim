import { entrance } from '../../buildings/kwong-wing/footprint'

// Distance north of the first riser and elevation, in metres.
export const firstRiser = -7.03
export const profile = [
  [0, 0], [.025, .096], [.055, .108], [.36, .11],
  [.38, .205], [.41, .215], [.76, .217], [.79, .31], [.82, .323],
  [1.48, .328], [2.22, .292], [3.02, .211], [3.83, 0],
]

export function laneHeight(x: number, z: number) {
  const d = firstRiser - z
  if (Math.abs(x) > 1.5 || d <= 0 || d >= 3.83) return 0
  for (let i = 1; i < profile.length; i++) {
    const [end, high] = profile[i]
    if (d > end) continue
    const [start, low] = profile[i-1]
    const wear = .014 * Math.exp(-4*x*x) + .006 * Math.cos(x*9+d*5)
    // The lane rises in front of the west stair. Ease the paving back
    // to its level sill. Use the same profile for walking and the mesh.
    const along = Math.min(1, Math.max(0, (Math.abs(z - entrance) - .475) / .48))
    const across = Math.min(1, Math.max(0, (x + 1.5) / 1.13))
    return Math.max(along, across) * Math.max(0, low + (high-low)*(d-start)/(end-start) - wear*Math.min(1,d*12,(3.83-d)*3))
  }
  return 0
}
