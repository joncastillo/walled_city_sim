import type { Fitting } from '../module'

// The doctor's desk and chair, the case shelf, the body chart, a coat, the couch and the television for those waiting.
export const clinic: Fitting = {
  name: 'Clinic',
  items: [
    ['coat', 1.55, 0, 'n', 0, 0],
    ['medcab', 2.05, 0, 'n', 0, 0],
    ['consultdesk', 1.75, 0.3, 'n', 1.05, 0.56],
    ['bodychart', 2.75, 0, 'n', 0, 0],
    ['tvlegs', 3.05, 0.0, 'n', 0.55, 0.8],
    ['stool', 2.98, 0.78, 'n', 0.3, 0.3],
    ['wallclock', 3.2, 0, 'n', 0, 0],
    ['couch', 2.4, 3.05, 's', 1.8, 0.75],
    ['examtable', 2.35, 1.2, 'n', 0.68, 0.44],
    ['wallframes', 3.35, 1.85, 'e', 0, 0],
    ['blankshelf', 3.35, 0.35, 'e', 0, 0],
    ['ivstand', 3.15, 0.95, 'n', 0.3, 0.3],
    ['swivelchair', 2.25, 0.75, 'n', 0.34, 0.34],
    ['wallframes', 0, 1.3, 'w', 0, 0],
    ['wallbasin', 0, 1.25, 'w', 0, 0],
    ['hatchwin', 0.75, 0, 'n', 0, 0],
    ['coil', 0, 0.35, 'w', 0, 0],
    ['xray', 0, 0.95, 'w', 0, 0],    ['ceilfan', 2.1, 1.1, 'n', 0, 0],
    ['tubelight', 2.4, 2.4, 'n', 0, 0],
    ['doctor', 1.5, 1.15, 'w', 0.4, 0.4],
    ['childpatient', 2.02, 1.2, 'e', 0, 0],
    ['waiting', 2.98, 0.78, 's', 0.4, 0.4],
  ],
}
