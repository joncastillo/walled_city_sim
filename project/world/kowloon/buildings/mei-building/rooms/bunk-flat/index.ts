import { resident, type Fitting } from '../module'

// A bunk, a bed with another slung over it and a kitchenette, for a family of four.
export const bunkFlat: Fitting = {
  name: 'Flat with bunk and kitchenette',
  items: [
    ['tubebunk', 0.43, 4.1, 'w', 0.8, 1.82],
    ['hungbed', 0.43, 2.2, 'w', 0.8, 1.82, 0, 'hungbed-flat'],
    ['almirah', 0.23, 0.58, 'w', 0.44, 0.9],
    ['studydesk', 1.9, 0.22, 'n', 0.66, 0.42],
    ['washtub', 1.45, 4.55, 'n', 0.5, 0.5],
    ['table', 1.3, 2.35, 'n', 0.55, 0.55],
    ['stool', 1.3, 2.9, 'n', 0.3, 0.3],
    ['stool', 1.05, 1.8, 'n', 0.3, 0.3],
    ['cookcorner', 3.05, 1.75, 'e', 0.5, 0.68],
    ['sink', 3.1, 2.3, 'e', 0.36, 0.36],
    ['tvcabinet', 3.3, 2.95, 'e', 0.9, 0.66],
    ['bedcurtain', 0.94, 2.6, 'w', 0, 0],
    ['shoerack', 3.16, 3.75, 'e', 0, 0],
    ['clothespole', 1.55, 3.6, 'n', 0, 0],
    ['crowd18up', 0, 4.02, 'w', 0, 0],
    ['crowd18rail', 2.4, 0, 'n', 0, 0],
    resident('bunk-flat-cook', 'homecook', 2.63, 1.75, 'w', 0.36, 0.36),
    ['mei-ceilingfan', 1.7, 2.6, 'n', 0, 0, .12],
    ['bottles', 1.95, 0, 'n', 0, 0],
    ['shelving2', 2.72, 0, 'n', 0, 0],
    ['oven', 1.9, 0.22, 'n', 0, 0, 0.78],
    ['wallart', 2.1, 4.32, 'e', 0, 0],
  ],
}
