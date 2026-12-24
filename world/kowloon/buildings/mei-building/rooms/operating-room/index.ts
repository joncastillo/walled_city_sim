import type { Fitting } from '../module'

// A backstreet doctor's room: the examining table with leg rests under two jointed lamps, the drip, the trolley, basins and a screen.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['optable', 1.35, 2.7, 'n', 0.75, 1.75, 0, 'gynotable'],
    ['oplamp', 1.35, 2.3, 'e', 0, 0, 0, 'orlamp'],
    ['oplamp', 1.35, 3.15, 'w', 0, 0, 0, 'orlamp'],
    ['ivstand', 0.25, 1.75, 'w', 0.3, 0.3, 0, 'ordrip'],
    ['trolley', 1.05, 3.95, 'n', 0.56, 0.4, 0, 'ortrolley'],
    ['trayforceps', 1.05, 3.95, 'n', 0, 0, 0, 'orforceps'],
    ['washstand', 0, 3.95, 'w', 0.8, 0.8],
    ['pedsink', 0, 1.2, 'w', 0.62, 0.46, 0, 'orsink'],
    ['hatchwin', 0, 1.2, 'w', 0, 0, 0, 'orshelfwindow'],
    ['pedsink', 0, 4.7, 'w', 0.62, 0.46, 0, 'orsink'],
    ['hatchwin', 0, 4.7, 'w', 0, 0, 0, 'orwindow'],
    ['screen', 2.5, 0.48, 'n', 1.3, 0.15, 0, 'orscreen'],
    ['wallbasin', 3.3, 2, 'e', 0.8, 0.5, 0, 'orbasin'],
    ['coat', 3.3, 3.18, 'e', 0, 0, 0, 'orcoat'],
    ['wallframes', 0, 2.95, 'w', 0, 0, 0, 'orframes'],
    ['cylinder', 3.3, 3.62, 'e', 0.25, 0.25, 0, 'orcylinder'],
    ['bin', 3.3, 2.72, 'e', 0.3, 0.3, 0, 'orbin'],
    ['cupboard', 2.6, 0, 'n', 0, 0],
    ['wallclock', 0, 3.88, 'w', 0, 0],
    ['tubelight', 1.8, 1.5, 'n', 0, 0],
    ['tubelight', 1.8, 4.2, 'n', 0, 0],
    ['surgeon', 0.68, 3.0, 'w', 0.4, 0.4],
    ['nurse', 0.82, 2.45, 'w', 0.4, 0.4],
    ['patient', 1.35, 3.79, 'n', 0, 0],
  ],
}
