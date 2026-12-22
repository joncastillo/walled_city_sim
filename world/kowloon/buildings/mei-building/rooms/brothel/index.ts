import type { Fitting } from '../module'

// Four small rooms with a doorway each off one passage, the dressing table and robes, red lanterns and a wash stand.
// The drawing labels no brothel.
export const brothel: Fitting = {
  name: 'Brothel',
  // [west, east, north, south]. Two rooms against the north wall, one on each side of the toilets.
  walls: [
    [1.3, 1.38, 0, 1.66], [3.4, 3.48, 0, 1.66], [5.46, 5.54, 0, 1.66],
    [1.38, 2, 1.58, 1.66], [2.85, 3.4, 1.58, 1.66], [3.48, 4.1, 1.58, 1.66], [4.95, 5.46, 1.58, 1.66],
    [0, .95, 2.42, 2.5], [1.8, 2.14, 2.42, 2.5], [2.06, 2.14, 2.5, 3.83],
    [4.56, 4.9, 2.42, 2.5], [5.75, 6.75, 2.42, 2.5], [4.56, 4.64, 2.5, 3.83],
  ],
  doors: [[2, 2.85, 1.58, 1.66], [4.1, 4.95, 1.58, 1.66], [.95, 1.8, 2.42, 2.5], [4.9, 5.75, 2.42, 2.5]],
  items: [
    // The two north rooms follow the drawing's pair: a tall glass and stand in one, the round mirror in the other.
    ['boothwest', 2.39, 0.79, 'n', 0, 0],
    ['booth', 4.47, 0.79, 'n', 0, 0],
    ['ironbed', 2.45, 0.42, 'n', 1.85, 0.82],
    ['ironbed2', 4.45, 0.42, 'n', 1.85, 0.82],
    ['ironbed2', 0.43, 3.85, 'w', 0.82, 1.85],
    ['ironbed', 6.3, 3.95, 'e', 0.82, 1.85],
    ['mirrorstand', 3.24, 1.1, 'e', 0.32, 0.46],
    ['mirrordresser', 5.27, 1.17, 'e', 0.36, 0.6],
    ['vanity', 1.99, 3.4, 'e', 0.3, 0.6],
    ['vanity', 4.71, 3.4, 'w', 0.3, 0.6],
    ['nightstool', 3.66, 1.04, 'w', 0.34, 0.34],
    ['stool', 1.5, 3.9, 'n', 0.3, 0.3],
    ['screen', 1.4, 4.6, 's', 1.3, 0.15],
    ['dresses', 0, 2.95, 'w', 0, 0],
    ['dresses', 6.75, 4.7, 'e', 0, 0],
    ['coat', 1.6, 5.08, 's', 0, 0],
    ['table', 5.0, 4.3, 'n', 0.5, 0.5],
    ['fan', 1.85, 3.4, 'n', 0.3, 0.3],
    ['shrine', 6.72, 1.6, 'e', 0, 0],
    ['washstand', 5.2, 5.08, 's', 0.5, 0.8],
    ['wallclock', 0.4, 0, 'n', 0, 0],
    ['bags', 0, 4.6, 'w', 0, 0],
    ['kettlestand', 0, 3.5, 'w', 0, 0],
    ['redlantern', 2.3, 0.55, 'n', 0, 0],
    ['redlantern', 4.3, 0.55, 'n', 0, 0],
    ['redlantern', 1.2, 3.4, 'n', 0, 0],
    ['redlantern', 5.65, 3.4, 'n', 0, 0],
    ['ceilfan', 3.4, 2.05, 'n', 0, 0],
    // A bare lamp over the middle, and the timber framing of the partitions, built in the room's own coordinates.
    ['brothelbulb', 3.35, 3.1, 'n', 0, 0],
    ['brothelwork', 0, 0, 'n', 0, 0],
  ],
}
