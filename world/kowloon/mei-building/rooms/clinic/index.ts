import type { Fitting } from '../module'

// The doctor's desk and chair, the medicine cabinet, a couch and a sink.
export const clinic: Fitting = {
  name: 'Clinic',
  items: [
    ['desk', 2.95, 1.5, 'e', 0.55, 0.8],
    ['chair', 2.45, 1.5, 'w', 0.34, 0.34],
    ['cabinet', 1.85, 0.23, 'n', 0.85, 0.45],
    ['couch', 2.4, 3.05, 's', 1.8, 0.75],
    ['chart', 3.33, 0.45, 'e', 0, 0],
    ['shelves', 2.75, 0, 'n', 0, 0],
    ['wallbits', 0, 1, 'w', 0, 0],
    ['cupboard', 3.35, 3.05, 'e', 0, 0],
    ['washstand', 3.35, 2.45, 'e', 0.8, 0.5],
  ],
}
