// North-central block, traced from the resident plan (public/references/study-3.png, 850 x 672 px).
// See docs-project/research/map-block.md. Plan pixels are turned into metres in street-aligned coordinates: x runs along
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
export const alleyB: Plan[] = [[463.3, 117.8], [466.3, 124.9], [469.3, 132.2], [472.4, 137.6], [475.2, 143.9], [477.5, 148.8], [481.2, 152.6], [485.4, 158.7], [486.2, 161.5], [491.3, 169.6], [493.5, 173.4], [496.7, 176.7], [500.8, 182.5], [502.9, 186.3], [505.5, 190.5], [510.0, 198.5], [511.3, 200.9], [514.0, 206.4], [517.9, 210.5], [521.1, 215.3], [523.0, 220.6], [525.0, 226.7], [527.0, 232.4], [528.5, 235.1], [529.8, 241.9], [532.3, 250.9], [532.8, 255.8], [533.2, 258.5], [534.1, 270.8], [533.6, 274.4]]
// Alley A, the narrower lane further west, from the road to the cross lane.
export const alleyA: Plan[] = [[397, 141], [405, 160], [410, 178], [395, 190], [395, 250]]
// The cross lane that joins B at about y 208, running west to the stair of units 5, 4, 3 and east.
export const crossLane: Plan[] = [[460.0, 212.0], [466.6, 215.0], [468.8, 214.7], [476.1, 213.9], [481.7, 213.6], [485.6, 213.5], [490.1, 213.0], [493.7, 212.5], [500.9, 211.5], [508.6, 209.8], [513.7, 209.6], [517.9, 210.5], [522.1, 210.3], [528.8, 208.4], [534.8, 205.9], [538.3, 204.4], [544.5, 201.7], [550.2, 200.0], [555.4, 197.8], [559.2, 196.3], [562.5, 194.3], [568.5, 190.7], [573.6, 187.4], [576.9, 186.7], [586.4, 186.3], [589.6, 187.9], [590.8, 188.4], [600, 184]]

export const alleyWidth = 1.5 // metres, drawn wider on the plan than it is on site (study-0, study-4, moma96 and blue5 show 1 to 1.5 m, kept wider so the wall stair leaves a walkable 1.1 m)

export const alleyBMetres = alleyB.map(fromPlan)
