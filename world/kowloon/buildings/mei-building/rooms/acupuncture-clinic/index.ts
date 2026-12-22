import type { Fitting } from '../module'

// The couch, the needle stand, the herb drawers and jar cupboard, the body chart and the doctor's desk.
export const acupunctureClinic: Fitting = {
  name: 'Acupuncture clinic',
  items: [
    ['couch', 2.95, 1.3, 'e', 0.75, 1.8, 0, 'clinicCouch'],
    ['cabinet', 1.85, 0.23, 'n', 0.85, 0.45, 0, 'herbCabinet'],
    ['medcab', 2.85, 0, 'n', 0, 0, 0, 'clinicMedcab'],
    ['needletray', 2.26, 1.05, 'n', 0.46, 0.36, 0, 'needleCart'],
    ['stool', 2.3, 1.45, 'n', 0.3, 0.3],
    ['consultdesk', 2.75, 3.15, 's', 1.05, 0.56, 0, 'clinicDesk'],
    ['swivelchair', 2.75, 2.6, 'n', 0.34, 0.34],
    ['bodychart', 0, 1.66, 'w', 0, 0, 0, 'meridianChart'],
    ['washstand', 0, 1.12, 'w', 0, 0],
    ['coat', 3.35, 3.09, 'e', 0, 0, 0, 'clinicCoat'],
    ['wallclock', 0, 1.2, 'w', 0, 0],
    ['wallbits', 1.85, 0, 'n', 0, 0, 0.04, 'clinicBits'],
    // The fan hangs clear of the tube, which fittings.ts draws where the light bake has it.
    ['ceilfan', 1.7, 2.45, 'n', 0, 0],
  ],
}
