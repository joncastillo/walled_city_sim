// Tung Tau Tsuen Road in front of the block, in street-aligned metres (x east along the road, z south into the city,
// origin at the mouth of alley B). Measured on the resident plan (public/references/study-3.png) with the scale in
// plan.ts, so every figure carries that scale's 10 percent. See docs-project/research/tung-tau-tsuen-road.md.
export const road = {
  // City side kerb: the plan's kerb line sits 2.6 m out from the building line at the alley mouth.
  kerb: -2.6,
  // Far kerb: 12 m of carriageway on the plan, four lanes as in the photograph from above (photo guide U24).
  farKerb: -14.6,
  // South face of Mei Tung House, 5.9 m behind the far kerb on the plan.
  estateFront: -22,
  // Centre lines of the four lanes, city side first. The two kerb lanes hold parked and waiting vehicles.
  lanes: [-4.1, -7.1, -10.1, -13.1],
} as const

// Where along the road the gated bays dressed as shops stand (road-shops.ts), in the order bakery, fruit, cafe,
// grocer, hardware. These are the bays the stalls, carts and awnings leave free. Which trade stood where is invented.
export const shopBays = [43.6, -47.1, 49.5, -52.5, 56.1]

// Mei Tung House across the road: a two storey podium of shops with flats over them, and the slab set back on its deck.
// [west x, east x, storeys counting the two of the podium, how far that length sits back beyond the deck].
// The joints between lengths are the two stair halls the resident plan draws in the estate's south face, at x -43 and
// x 2 (plan laid over a top-down capture, 2026-12-24). The period aerial shows three lengths stepping up to the east;
// the length west of x -90 is the neighbouring block. The plan's sheet ends near x 21, so the east end is judged from
// the 2021 photograph of the gable at Pui Man Street and is good to about 10 m.
export const estate: [number, number, number, number][] = [[-134, -90, 8, 1.2], [-88, -44, 8, 1.2], [-42, 1, 9, 0], [3, 48, 10, 1]]

// Podium shops whose fronts are copied from photographs, by the middle of their bay: [x, which]. The names are read
// from Street View history and Commons photographs of 2007 to 2022; who traded there in 1989 is not recorded.
export const estateShops: [number, 'food' | 'bicycles' | 'parts' | 'office' | 'striped'][] = [[-16, 'food'], [-12, 'bicycles'], [-8, 'parts'], [8, 'office'], [12, 'striped']]
