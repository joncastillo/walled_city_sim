import type { Fitting } from '../module'

// Rows of sewing machines, cloth and cartons.
export const sewingWorkshop: Fitting = {
  name: 'Sewing workshop',
  items: [
    ['machine', 2.4, 0.35, 'n', 0.85, 0.45],
    ['stool', 2.4, 0.85, 'n', 0.3, 0.3],
    ['machine', 3.5, 0.35, 'n', 0.85, 0.45],
    ['stool', 3.5, 0.85, 'n', 0.3, 0.3],
    ['machine', 4.6, 0.35, 'n', 0.85, 0.45],
    ['stool', 4.6, 0.85, 'n', 0.3, 0.3],
    ['machine', 0.3, 3, 'w', 0.45, 0.85],
    ['stool', 0.8, 3, 'n', 0.3, 0.3],
    ['machine', 0.3, 4.1, 'w', 0.45, 0.85],
    ['stool', 0.8, 4.1, 'n', 0.3, 0.3],
    ['cartons', 6.3, 4.6, 'e', 0.65, 0.85],
    ['cartons', 5.3, 4.7, 's', 0.85, 0.65],
    ['sacks', 1.45, 4.75, 's', 0.75, 0.45],
    ['fan', 5, 3, 'n', 0.3, 0.3],
  ],
}
