import type { Room } from '../module'

// The hairdresser (Greg Girard, 1989, public/references/study-9.jpg). The mirror and counter run along the stair
// wall with the basin and a waiting chair opposite. Behind are the toilet and laundry area, and storage.
// The storage door stays shut and the street door stands open.
export const salon: Room = {
  name: 'Salon', width: 3.75, depth: 5.08, windows: [],
  walls: [
    // Opposite the mirror, with the toilet passage and storage door.
    [0, .7, 2.5, 2.6], [1.45, 2.4, 2.5, 2.6], [3.2, 3.75, 2.5, 2.6],
    // Between the two back rooms.
    [1.9, 2, 2.6, 5.08],
    // The front to the street, with its door beside the counter.
    [3.75, 3.9, 0, .48], [3.75, 3.9, 1.28, 5.08],
  ],
  doors: [[.7, 1.45, 2.5, 2.6], [2.4, 3.2, 2.5, 2.6], [3.75, 3.9, .48, 1.28]],
  // Counter and cupboard, the basin against the salon wall, then the washer and storage shelves.
  blocks: [[0, 3.75, 0, .33], [0, .3, .45, 1.43], [1.47, 2.11, 2.13, 2.5], [0, .62, 3.25, 3.85], [3.3, 3.75, 2.7, 5],
    // The shut storage door, and the open leaf of the street door.
    [2.4, 3.2, 2.47, 2.6], [2.95, 3.75, .48, .53]],
  // Two barber chairs, the curler stand, the fan, the waiting chair, the towel basket and the bucket.
  posts: [[1.03, .92, .37], [2.65, .92, .37], [2.02, .8, .17], [.32, 1.7, .16], [3.45, 2.25, .26],
    [1.62, 2.95, .2], [.28, 4.75, .2],
    // The barber on his feet. It stays last: salon-day.ts moves it with him.
    [1.6, 1.05, .185]],
}
