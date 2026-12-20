import type { Room } from '../module'

// The hairdresser (Greg Girard, 1989, public/references/study-9.jpg): the mirror and counter along the stair wall, a solid wall opposite with a curtain through to the back and its toilet, and the door from the street at the end.
export const salon: Room = {
  name: 'Salon', width: 3.35, depth: 5.08, windows: [],
  walls: [
    // Opposite the mirror, with the curtained way through.
    [0, .5, 2.155, 2.255], [1.15, 3.35, 2.155, 2.255],
    // The front to the street, with its door beside the counter.
    [3.35, 3.5, 0, .48], [3.35, 3.5, 1.28, 5.08],
  ],
  doors: [[.5, 1.15, 2.155, 2.255], [3.35, 3.5, .48, 1.28]],
  // The counter and the side cupboard; two barber chairs, the curler stand and the fan.
  blocks: [[0, 3.35, 0, .33], [0, .3, .45, 1.43]],
  posts: [[.92, .92, .37], [2.37, .92, .37], [1.34, 1.2, .17], [.28, 1.7, .16]],
}
