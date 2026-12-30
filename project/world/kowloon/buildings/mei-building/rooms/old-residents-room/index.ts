import { resident, type Fitting } from '../module'

// The old resident shares with a grown child and a grandchild: bunk, slung bed, settee, shrine and a caged bird.
export const oldResidentsRoom: Fitting = {
  name: 'Old resident\'s room',
  items: [
    // The wash room takes the south-east corner, x > 2.1 and z > 3.83: nothing stands in it.
    ['tubebunk', 0.43, 4.1, 'w', 0.8, 1.82],
    ['hungbed', 0.43, 2.2, 'w', 0.8, 1.82, 0, 'hungbed-flat'],
    ['wallclock', 0, 1.0, 'w', 0, 0],
    ['hungwall', 3.3, 2.65, 'e', 0, 0],
    ['cases', 1.2, 0.23, 'n', 0.72, 0.44],
    ['almirah2', 2.05, 0.23, 'n', 0.9, 0.44],
    ['settee', 1.42, 4.76, 's', 1.28, 0.6],
    ['table', 1.3, 2.35, 'n', 0.55, 0.55],
    ['stool', 1.05, 1.8, 'n', 0.3, 0.3],
    ['cookcorner', 3.05, 1.75, 'e', 0.5, 0.68],
    ['drawers', 3.08, 2.55, 'e', 0.42, 0.75],
    ['radio', 3.08, 2.55, 'e', 0, 0, 0.76],
    ['cage', 1.9, 1.2, 'n', 0, 0, .317],
    ['shrine', 3.3, 3.6, 'e', 0, 0],
    ['bedcurtain', 0.94, 4.4, 'w', 0, 0],
    ['clothespole', 1.55, 3.6, 'n', 0, 0],
    ['crowd18up', 0, 4.02, 'w', 0, 0],
    ['crowd18rail', 2.4, 0, 'n', 0, 0],
    ['tvchest', 0.22, 0.55, 'w', 0.6, 0.44],
    resident('old-resident-sitter', 'homesit', 1.3, 2.9, 's', 0.3, 0.3),
  ],
}
