// North-central block, traced from the resident plan (public/references/study-3.png, 850 x 672 px).
// See docs/map-block.md. Plan pixels are turned into metres in street-aligned coordinates: x runs along
// Tung Tau Tsuen Road to the east, z runs south into the city, and the origin is the mouth of alley B.

// Metres per plan pixel. The plan has no scale bar. This is fitted to the north edge (about 190 m on the
// 1965 survey) and is accurate to about 10 percent until one lot width is checked.
export const metresPerPixel = 0.27

// Mouth of alley B on the road edge and the road direction, in plan pixels.
const mouth = [462, 112] as const
const roadAngle = Math.atan2(60, 136)

export type Plan = [number, number]

// Convert plan pixels to metres in street-aligned coordinates.
export function fromPlan([px, py]: Plan): Plan {
  const dx = px - mouth[0], dy = py - mouth[1]
  const along = dx * Math.cos(roadAngle) - dy * Math.sin(roadAngle)
  const into = dx * Math.sin(roadAngle) + dy * Math.cos(roadAngle)
  return [along * metresPerPixel, into * metresPerPixel]
}

// Alley centre lines, as read from the orange bands in plan pixels.
export const alleyB: Plan[] = [
  [462, 112], [466, 125], [472, 138], [478, 150], [488, 165], [495, 180], [503, 195],
  [518, 208], [524, 222], [528, 240], [532, 258], [535, 270],
]
// Alley A, the narrower lane further west, from the road to the cross lane.
export const alleyA: Plan[] = [[397, 141], [405, 160], [410, 178], [395, 190], [395, 250]]
// The cross lane that joins B at about y 208, running west to the stair of units 5, 4, 3 and east.
export const crossLane: Plan[] = [[460, 212], [490, 210], [518, 208], [560, 196], [600, 184]]

export const alleyWidth = 2 // metres, drawn wider on the plan than it is on site

export const alleyBMetres = alleyB.map(fromPlan)
