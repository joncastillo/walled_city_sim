import type { Fitting } from '../module'

// The operating table under two jointed lamps, the drip, the trolley, instrument cabinets, a basin and a screen.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['optable', 0.85, 3, 'n', 0.7, 1.75],
    ['oplamp', 0.85, 2.7, 'n', 0, 0],
    ['oplamp', 0.85, 3.5, 's', 0, 0],
    ['ivstand', 0.25, 2.3, 'w', 0.3, 0.3],
    ['trolley', 0.6, 1.95, 'n', 0.56, 0.4],
    ['washstand', 0, 3.95, 'w', 0.8, 0.8],
    ['glasscab', 0, 1.2, 'w', 0.8, 0.8],
    ['glasscab', 0, 4.7, 'w', 0.8, 0.8],
    ['stool', 1.45, 3.45, 'n', 0.3, 0.3],
    ['screen', 2.5, 0.2, 'n', 1.3, 0.15],
    ['wallbasin', 3.3, 2, 'e', 0.8, 0.5],
    ['coat', 3.3, 3.2, 'e', 0, 0],
    ['wallframes', 0, 2.95, 'w', 0, 0],
    ['cupboard', 2.6, 0, 'n', 0, 0],
    ['wallclock', 0, 3.65, 'w', 0, 0],
    ['tubelight', 1.8, 1.5, 'n', 0, 0],
    ['tubelight', 1.8, 4.2, 'n', 0, 0],
  ],
}
