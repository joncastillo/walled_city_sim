import type { Fitting } from '../module'

// The doctor's desk and chair, the case shelf, the body chart, a coat, the couch and the television for those waiting.
export const clinic: Fitting = {
  name: 'Clinic',
  items: [
    ['coat', 1.45, 0, 'n', 0, 0],
    ['medcab', 2.05, 0, 'n', 0, 0],
    ['consultdesk', 1.8, 0.3, 'n', 1.05, 0.56],
    ['bodychart', 2.75, 0, 'n', 0, 0],
    ['tvlegs', 3.05, 0.0, 'n', 0.55, 0.8],
    ['stool', 3.0, 0.75, 'n', 0.3, 0.3],
    ['wallclock', 3.2, 0, 'n', 0, 0],
    ['couch', 2.95, 1.9, 'e', 0.75, 1.8],
    ['glasscab', 3.35, 3.1, 'e', 0.8, 0.8],
    ['swivelchair', 1.75, 0.95, 'n', 0.34, 0.34],
    ['wallframes', 0, 1.3, 'w', 0, 0],
    ['wallbasin', 0, 1.75, 'w', 0, 0],
    ['ceilfan', 2.1, 1.1, 'n', 0, 0],
    ['tubelight', 2.4, 2.4, 'n', 0, 0],
  ],
}
