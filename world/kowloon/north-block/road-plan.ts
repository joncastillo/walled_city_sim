// Tung Tau Tsuen Road in front of the block, in street-aligned metres (x east along the road, z south into the city,
// origin at the mouth of alley B). Measured on the resident plan (public/references/study-3.png) with the scale in
// plan.ts, so every figure carries that scale's 10 percent. See docs-project/tung-tau-tsuen-road.md.
export const road = {
  // City side kerb: the plan's kerb line sits 2.6 m out from the building line at the alley mouth.
  kerb: -2.6,
  // Far kerb: 12 m of carriageway on the plan, four lanes as in the photograph from above (photo guide U24).
  farKerb: -14.6,
  // South face of Mei Tung House, 5.9 m behind the far kerb on the plan.
  estateFront: -20.5,
  // Centre lines of the four lanes, city side first. The two kerb lanes hold parked and waiting vehicles.
  lanes: [-4.1, -7.1, -10.1, -13.1],
} as const

// The slab across the road as three lengths with a stair core at each joint, after Ian Lambot's 1989 aerial:
// [west x, east x, storeys above the open ground floor, set back from estateFront]. The storeys are counted on the
// aerial: 8 in the west length and about 10 in the other two. The Housing Authority gives Mei Po House (1983) as 8
// storeys and Mei Tung House (1974) as 12, which the aerial does not show on this face. Which joint divides the two
// houses and where the east end stood are estimates: the plan is cut off there.
// Where along the road the gated bays dressed as shops stand (road-shops.ts), in the order bakery, fruit, cafe,
// grocer, hardware. These are the bays the stalls, carts and awnings leave free. Which trade stood where is invented.
export const shopBays = [41.6, -42.9, 51, -53.7, 60.9]

export const estate: [number, number, number, number][] = [[-100, -44, 8, 1.2], [-40, -4, 10, 0], [0, 28, 10, 1]]
