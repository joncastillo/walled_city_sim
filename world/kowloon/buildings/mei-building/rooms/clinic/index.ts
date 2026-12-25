import type { Fitting } from '../module'

// The doctor's desk and chair, the drug cabinet, the couch and examining table, the stock shelf, the basin with the
// diploma over it, a film viewer, a beam scale, the printed charts and the television for those waiting.
export const clinic: Fitting = {
  name: 'Clinic',
  items: [
    ['coat', 1.42, 0, 'n', 0, 0, 0, 'clinicCoat'],
    ['medcab', 2.05, 0, 'n', 0, 0, 0, 'clinicMedcab'],
    ['consultdesk', 1.75, 0.3, 'n', 1.05, 0.56, 0, 'clinicDesk'],
    ['bodychart', 2.75, 0, 'n', 0, 0, 0, 'surgeryAnatomy'],
    ['tvlegs', 3.05, 0.0, 'n', 0.55, 0.8],
    ['stool', 2.98, 0.78, 'n', 0.3, 0.3, 0, 'clinicStool'],
    ['wallclock', 3.2, 0, 'n', 0, 0, 0, 'clinicClock'],
    ['couch', 2.4, 3.05, 's', 1.8, 0.75, 0, 'clinicCouch'],
    ['examtable', 2.35, 1.2, 'n', 0.68, 0.44],
    ['blankshelf', 3.35, 0.43, 'e', 0, 0, 0, 'surgeryShelf'],
    ['ivstand', 3.15, 0.95, 'n', 0.3, 0.3, 0, 'ordrip'],
    ['swivelchair', 2.25, 0.75, 'n', 0.34, 0.34, 0, 'clinicChair'],
    ['wallframes', 0, 1.75, 'w', 0, 0, 0, 'surgeryPapers'],
    ['wallbasin', 0, 1.75, 'w', 0, 0, 0, 'orbasin'],
    ['xray', 0, 0.98, 'w', 0, 0, 0, 'surgeryViewer'],
    ['weighscale', 3.35, 2.35, 'e', 0.5, 0.36, 0, 'surgeryScale'],
    ['eyechart', 1.2, 2.85, 'w', 0, 0, 0, 'surgeryEyeChart'],
    ['healthposter', 2.68, 3.48, 's', 0, 0, 0, 'surgeryHealth'],
    ['calendar', 3.35, 3.02, 'e', 0, 0, 0, 'surgeryCalendar'],
    ['coil', 0, 0.35, 'w', 0, 0],
    ['ceilfan', 2.1, 1.1, 'n', 0, 0, 0, 'clinicFan'],
    ['tubelight', 2.4, 2.4, 'n', 0, 0],
    ['doctor', 1.5, 1.15, 'w', 0.4, 0.4],
    ['childpatient', 2.12, 1.2, 'e', 0, 0],
    ['waiting', 2.98, 0.78, 's', 0.4, 0.4],
  ],
}
