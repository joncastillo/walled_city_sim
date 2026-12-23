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
  // The small back room behind the stair, 2.28 by 2 m: a spare cot under the high window, the washstand and a
  // thermos by the east wall, dresses and bags hung up out of the way. The doorway and the floor inside it stay clear.
  corner: [
    ['ironbed2', .95, .43, 'n', 1.85, .82],
    ['stool', 2.07, .3, 'n', .3, .3, 0, 'brstool'],
    ['dresses', 0, 1.45, 'w', 0, 0, 0, 'brdresses'],
    ['washstand', 2.28, 1.12, 'e', .4, .5, 0, 'brwashstand'],
    ['bags', 2.28, 1.12, 'e', 0, 0, 0, 'brbags'],
    ['kettlestand', 1.93, 2, 's', .55, .4, 0, 'brkettle'],
    ['wallclock', .42, 0, 'n', 0, 0, 0, 'brclock'],
  ],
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
    ['vanity', 2.06, 3.4, 'e', 0.3, 0.6, 0, 'brvanity'],
    ['vanity', 4.64, 3.4, 'w', 0.3, 0.6, 0, 'brvanity'],
    ['nightstool', 3.76, 1.04, 'w', 0.34, 0.34],
    ['stool', 1.45, 3.62, 'n', 0.3, 0.3, 0, 'brstool'],
    ['screen', 1.4, 4.6, 's', 1.3, 0.15, 0, 'brscreen'],
    ['dresses', 0, 3.3, 'w', 0, 0, 0, 'brdresses'],
    ['dresses', 6.75, 4.55, 'e', 0, 0, 0, 'brdresses'],
    // On the side wall of the doorway, clear of the windows.
    ['coat', 0.45, 2.5, 'n', 0, 0, 0, 'brcoat'],
    ['table', 5.0, 4.3, 'n', 0.5, 0.5, 0, 'brtable'],
    ['fan', 1.75, 4.15, 'n', 0.3, 0.3, 0, 'brfan'],
    ['shrine', 6.749, 1.6, 'e', 0, 0, 0, 'brshrine'],
    ['washstand', 5.2, 5.08, 's', 0.5, 0.8, 0, 'brwashstand'],
    ['wallclock', 0.34, 0, 'n', 0, 0, 0, 'brclock'],
    ['bags', 0, 4.4, 'w', 0, 0, 0, 'brbags'],
    ['kettlestand', 6.3, 2.5, 'n', 0, 0, 0, 'brkettle'],
    ['redlantern', 2.3, 0.55, 'n', 0, 0],
    ['redlantern', 4.3, 0.55, 'n', 0, 0],
    ['redlantern', 1.2, 3.4, 'n', 0, 0],
    ['redlantern', 5.65, 3.4, 'n', 0, 0],
    ['ceilfan', 3.35, 3.12, 'n', 0, 0],
    // The timber framing of the partitions, built in the room's own coordinates.
    ['brothelwork', 0, 0, 'n', 0, 0],
  ],
}
