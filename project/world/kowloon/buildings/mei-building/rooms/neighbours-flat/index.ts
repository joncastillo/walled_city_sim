import { resident, type Fitting } from '../module'

// The neighbours and their child: bunk, a bed with another slung over it, stove, television and school books.
export const neighboursFlat: Fitting = {
  name: 'Neighbour\'s flat',
  items: [
    ['tubebunk2', 2.4, 3.05, 's', 1.82, 0.8],
    ['table', 1.9, 1.75, 'n', 0.55, 0.55],
    ['cookcorner', 3.1, 1.25, 'e', 0.5, 0.68],
    ['chair', 1.9, 2.25, 's', 0.34, 0.34],
    ['drawers', 3.12, 2.15, 'e', 0.42, 0.75],
    ['tv', 3.12, 2.15, 'e', 0, 0, 0.75],
    ['studydesk', 0.2, 1.05, 'w', 0.4, 0.55],
    ['almirah', 1.9, 0.23, 'n', 0.9, 0.44],
    ['almirah2', 2.86, 0.23, 'n', 0.9, 0.44],
    resident('neighbour-flat-cook', 'homecook', 2.68, 1.25, 'w', 0.36, 0.36),
    ['shoerack', 0.14, 0.36, 'w', 0, 0],
    ['clothespole', 1.6, 0.9, 'n', 0, 0],
    ['washing', 2.35, 1.05, 'n', 0, 0],
    ['crowd22up', 0, 1.12, 'w', 0, 0],
    // Over the east window, clear of the cupboards' stacked cases so the room can see it.
    ['highrack', 3.35, 1.55, 'e', 0, 0],
    ['crowd8up', 3.35, 3.04, 'e', 0, 0],
    resident('neighbour-flat-sitter', 'homesit', 2.4, 1.75, 'e', 0.3, 0.3),
    ['bottles', 1.0, 0, 'n', 0, 0],
    // South of the ceiling tube, so its stem and blades clear the batten and pull chain.
    ['mei-ceilingfan', 1.7, 2.3, 'n', 0, 0, .12],
  ],
}
