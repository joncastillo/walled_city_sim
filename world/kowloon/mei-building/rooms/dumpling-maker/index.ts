import type { Fitting } from '../module'

// Work benches, stacked steamers, stoves and flour sacks.
export const dumplingMaker: Fitting = {
  name: 'Dumpling maker',
  items: [
    ['bench', 2.6, 0.34, 'n', 1.3, 0.6],
    ['bench', 4.2, 0.34, 'n', 1.3, 0.6],
    ['steamers', 5.25, 0.35, 'n', 0.5, 0.5],
    ['steamers', 0.3, 2.6, 'w', 0.5, 0.5],
    ['stove', 0.27, 3.4, 'w', 0.52, 0.68],
    ['stove', 0.27, 4.15, 'w', 0.52, 0.68],
    ['sacks', 1.4, 4.75, 's', 0.75, 0.45],
    ['table', 6.2, 4.3, 'e', 0.6, 0.6],
    ['steamers', 6.2, 3.4, 'e', 0.5, 0.5],
    ['stool', 3.4, 0.9, 'n', 0.3, 0.3],
    ['sink', 5.3, 4.85, 's', 0.36, 0.36],
  ],
}
