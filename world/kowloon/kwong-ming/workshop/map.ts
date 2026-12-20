// Read from the 850 x 672 resident plan. Origin at the upper left, Y down.
export type Pixel = [number, number]
const south: Pixel = [746, 454]
const north: Pixel = [725, 361]
const dx = north[0] - south[0],
  dy = north[1] - south[1]
const length = Math.hypot(dx, dy)

// About 95 px of the resident plan at the north block's fitted 0.27 m a pixel. This is not a surveyed scale.
export function local([x, y]: Pixel) {
  const u = x - south[0],
    v = y - south[1]
  const factor = 26 / (length * length)
  return { x: (-dy * u + dx * v) * factor, z: 8 - (dx * u + dy * v) * factor }
}

export const crossings = [
  // Both junctions have a west lane on the plan. How far each is walkable here is inferred.
  // Past `stop` a gate or a junk stack shuts the west lane. It is seen, not walked.
  { at: local(south), west: -6, stop: -1.72, east: local([788, 451]).x },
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

// Lot 3A-4A, cleared for the new bare building.
export const cleared = { west: -30, east: -.75, north: -4.3, south: 3.2 }
