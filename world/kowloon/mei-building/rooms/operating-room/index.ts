import type { Fitting } from '../module'

// A couch under a lamp, instrument cabinets and a sink.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['couch', 0.75, 3, 'w', 0.75, 1.8],
    ['lamp', 0.75, 3, 'n', 0, 0],
    ['cabinet', 0.23, 1.8, 'w', 0.45, 0.85],
    ['cabinet', 0.23, 4.5, 'w', 0.45, 0.85],
    ['sink', 3.1, 2, 'e', 0.36, 0.36],
    ['stool', 1.35, 3.9, 'n', 0.3, 0.3],
  ],
}
