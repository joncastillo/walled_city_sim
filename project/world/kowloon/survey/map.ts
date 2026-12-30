// Read from the 850 x 672 resident plan. Origin at the upper left, Y down.
export type Pixel = [number, number]
const south: Pixel = [746, 454]
const north: Pixel = [725, 361]
const dx = north[0] - south[0],
  dy = north[1] - south[1]
const length = Math.hypot(dx, dy)

// Undo local() so the walker and every fitted path can be plotted in the ink frame.
export const planAngle = Math.atan2(-dx, -dy)
export function planPixel(x: number, z: number): Pixel {
  return [south[0] + (-dy*x - dx*(z-8))/26, south[1] + (dx*x - dy*(z-8))/26]
}

// About 95 px of the resident plan at the north block's fitted 0.27 m a pixel. This is not a surveyed scale.
export function local([x, y]: Pixel) {
  const u = x - south[0],
    v = y - south[1]
  const factor = 26 / (length * length)
  return { x: (-dy * u + dx * v) * factor, z: 8 - (dx * u + dy * v) * factor }
}

export const crossings = [
  // West and east are the ends of the original fitted slabs. The old stop
  // datum is retained for the reusable fittings now parked along the walls.
  { at: local(south), west: -6, stop: -1.72, east: 1.9 },
  { at: local(north), west: -5.5, stop: -1.55, east: 1.5 },
]
// East limit of walking: past South Street's far wall, so the passage, the street and its shops are all open.
export const seal = 24.5
export const laneStart = crossings[0].at.z
export const laneEnd = crossings[1].at.z
export const halfWidth = 1.13
export const southEdge = laneStart - halfWidth
export const northEdge = laneEnd + halfWidth
export const northExit = laneEnd - halfWidth
export const wallDepth = 0.2
