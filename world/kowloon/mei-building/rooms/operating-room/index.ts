import type { Fitting } from '../module'

// A couch under a lamp, instrument cabinets and a sink.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['couch', 0.75, 3, 'w', 0.75, 1.8],
    ['lamp', 0.75, 3, 'n', 0, 0],
    ['cabinet', 0.23, 1.8, 'w', 0.45, 0.85],
    ['cabinet', 0.23, 4.5, 'w', 0.45, 0.85],
    ['stool', 1.35, 3.9, 'n', 0.3, 0.3],
    ['shelves', 0, 0.55, 'w', 0, 0],
    ['cupboard', 2.6, 0, 'n', 0, 0],
    ['washstand', 3.3, 2, 'e', 0.8, 0.5],
    ['wallbits', 3.3, 3.4, 'e', 0, 0],
  ],
}
