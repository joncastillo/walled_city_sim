import type { Fitting } from '../module'

// The operating table under two jointed lamps, the drip, the trolley, instrument cabinets, a basin and a screen.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['optable', 0.85, 3, 'n', 0.7, 1.75],
    ['oplamp', 0.85, 2.55, 'e', 0, 0],
    ['oplamp', 0.85, 3.45, 'w', 0, 0],
    ['ivstand', 0.25, 2.15, 'w', 0.3, 0.3],
    ['trolley', 1.47, 2.32, 'n', 0.56, 0.4],
    ['washstand', 0, 3.95, 'w', 0.8, 0.8],
    ['pedsink', 0, 1.2, 'w', 0.62, 0.46],
    ['hatchwin', 0, 1.2, 'w', 0, 0],
    ['pedsink', 0, 4.7, 'w', 0.62, 0.46],
    ['hatchwin', 0, 4.7, 'w', 0, 0],    ['screen', 2.5, 0.48, 'n', 1.3, 0.15],
    ['wallbasin', 3.3, 2, 'e', 0.8, 0.5],
    ['coat', 3.3, 3.2, 'e', 0, 0],
    ['wallframes', 0, 2.95, 'w', 0, 0],
    ['cupboard', 2.6, 0, 'n', 0, 0],
    ['wallclock', 0, 3.88, 'w', 0, 0],
    ['tubelight', 1.8, 1.5, 'n', 0, 0],
    ['tubelight', 1.8, 4.2, 'n', 0, 0],
    ['surgeon', 0.85, 4.12, 's', 0.4, 0.4],
    ['nurse', 0.85, 1.88, 'n', 0.4, 0.4],
    ['patient', 0.85, 3.9, 'n', 0, 0],
  ],
}
