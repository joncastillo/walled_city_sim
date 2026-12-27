export type Footprint = [left: number, right: number, front: number, back: number]

export const hall: [number, number] = [-2.1, -0.1]
export const firstY = 2.88
export const firstCeiling = 5.28
export const nextFlight = {
  start: -12.8,
  end: -16.72,
  steps: 16,
  rise: 0.17,
  tread: (16.72 - 12.8) / 16,
}
// The one stair stands just inside the street door. Rooms run west from it.
export const core = { east: -1.75, west: -1.75 - (nextFlight.start - nextFlight.end) }
// The shared toilet opens off the north side of the corridor.
export const toiletX = -6.55
export const secondY = firstY + nextFlight.steps * nextFlight.rise
export const secondCeiling = 8
export const homeY = secondY + (secondY-firstY)
export const loftY = homeY + (secondY-firstY)
export const homeCeiling = homeY + 2.4
export const loftCeiling = loftY + 2.4
export const hallEnd = -19.45

export const flat: Footprint = [-10.72, -7.84, -5.72, hall[0]]
export const extension: Footprint = [-12.53, flat[0] - .14, flat[2], hall[0] - .14]
export const opening = [-3.49, -2.35] as const
export const slabEnd = -4.87
export const flatDoor: [number, number] = [-9.94, -8.76]
export const laundry: Footprint = [hallEnd, nextFlight.end, hall[1], 3.5]
export const laundryDoor: [number, number] = [-18.89, -17.28]

export const bed: Footprint = [-10.62, -9.67, -5.59, -3.57]
export const cabinet: Footprint = [-8.45, -7.93, -4.82, -3.49]
export const table: Footprint = [-9.63, -8.99, -5.13, -4.05]
export const tvSeats: Footprint[] = [
  [-10.36,-9.78,-3.56,-3.02],
  [-9.68,-9.10,-3.85,-3.30],
]
export const hamper: Footprint = [-19.25, -18.68, 2.62, 3.22]
export const washbench: Footprint = [-17.31, -16.82, 1.34, 3.35]
export const secondBed: Footprint = [-12.49,-11.76,-5.68,-3.79]
export const counter: Footprint = [-11.25,-10.88,-4.38,-3.57]
export const wardrobe: Footprint = [-8.35,-7.87,-3.41,-2.29]
const toilet: Footprint[] = [
  [-12.53,-11.74,-4.54,-4.46],
  [-12.5,-11.94,-5.45,-4.9],
  [-11.91,-11.62,-5.7,-5.41],
  [-11.33,-10.89,-5.7,-5.25],
]
const fixtures = [...toilet, ...tvSeats, counter, wardrobe, bed, cabinet, table, hamper, washbench]
export const partition = 0.14
export const jambLip = 0.006

function between(value: number, min: number, max: number, radius: number) {
  return value > min + radius && value < max - radius
}

function through(x: number, z: number, edge: number, door: [number, number], r: number) {
  return Math.abs(z - edge) <= partition + r && between(x, ...door, r + jambLip)
}

export function inUpperHall(x: number, z: number, r: number) {
  return x > hallEnd - r && between(z, ...hall, r)
}

export function inUpperRoom(x: number, z: number, r: number) {
  const inFlat =
    through(x, z, hall[0], flatDoor, r) ||
    (between(x, flat[0], flat[1], r) && between(z, flat[2], flat[3] - partition, r))
  const [left, right, front, rear] = extension
  const added = (between(x, left, right, r) && between(z, front, rear, r)) ||
    (x >= right - r && x <= flat[0] + r && between(z, ...opening, r))
  const inLaundry =
    through(x, z, hall[1], laundryDoor, r) ||
    (between(x, laundry[0], laundry[1], r) && between(z, laundry[2] + partition, laundry[3], r))
  return (inFlat || inLaundry || added) && !fixtures.some(([l, h, a, b]) =>
    between(x, l, h, -r) && between(z, a, b, -r),
  )
}
