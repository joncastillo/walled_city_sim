// Read from the 850 x 672 resident plan. Origin at the upper left, Y down.
export type Pixel = [number, number]
const south: Pixel = [746, 454]
const north: Pixel = [725, 361]
const dx = north[0] - south[0],
  dy = north[1] - south[1]
const length = Math.hypot(dx, dy)

// Fit the interval to the existing 20 m study. This is not a surveyed scale.
export function local([x, y]: Pixel) {
  const u = x - south[0],
    v = y - south[1]
  const factor = 20 / (length * length)
  return { x: (-dy * u + dx * v) * factor, z: 8 - (dx * u + dy * v) * factor }
}

export const crossings = [
  { at: local(south), west: -2.07, east: local([788, 451]).x },
  { at: local(north), west: -1.5, east: 1.5 },
]
// The south passage is walled off here (see south/walk/index.ts), so nothing east of it can be reached on foot.
export const seal = 7.4
export const laneStart = crossings[0].at.z
export const laneEnd = crossings[1].at.z
export const halfWidth = 1.13
export const southEdge = laneStart - halfWidth
export const northEdge = laneEnd + halfWidth
export const northExit = laneEnd - halfWidth
export const wallDepth = 0.2
