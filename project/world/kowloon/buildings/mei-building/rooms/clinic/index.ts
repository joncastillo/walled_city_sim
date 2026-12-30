import { resident, type Fitting } from '../module'

// The doctor's desk and chair, the drug cabinet, the couch and examining table, the stock shelf, the basin with the
// diploma over it, a film viewer, a beam scale, the printed charts and the television for those waiting.
export const clinic: Fitting = {
  name: 'Clinic',
  items: [
    // On the washroom block's east face: on the north wall the coat's hem ran into the desk.
    ['surgcoat', 1.2, 2.66, 'w', 0, 0],
    ['surgcab', 2.05, 0, 'n', 0, 0],
    ['consultdesk', 1.75, 0.3, 'n', 1.05, 0.56, 0, 'clinicDesk'],
    ['surgchart', 2.76, 0, 'n', 0, 0],
    ['tvlegs', 3.05, 0.0, 'n', 0.55, 0.8],
    ['stool', 2.98, 0.78, 'n', 0.3, 0.3, 0, 'clinicStool'],
    ['wallclock', 3.2, 0, 'n', 0, 0, 0, 'clinicClock'],
    ['couch', 2.4, 3.05, 's', 1.8, 0.75, 0, 'clinicCouch'],
    ['examtable', 2.35, 1.2, 'n', 0.68, 0.44],
    ['surgshelf', 3.35, 0.43, 'e', 0, 0],
    // One by the examining table, clear of the waiting stool, and a spare between the table and the couch, clear of the beam scale.
    ['surgdrip', 3.06, 1.45, 'n', 0.3, 0.3],
    ['surgdripspare', 2.5, 2.36, 'n', 0.3, 0.3],
    ['swivelchair', 2.25, 0.75, 'n', 0.34, 0.34, 0, 'clinicChair'],
    ['wallframes', 0, 1.75, 'w', 0, 0, 0, 'surgeryPapers'],
    ['wallbasin', 0, 1.75, 'w', 0, 0, 0, 'orbasin'],
    ['xray', 0, 0.98, 'w', 0, 0, 0, 'surgeryViewer'],
    ['weighscale', 3.35, 2.35, 'e', 0.5, 0.36, 0, 'surgeryScale'],
    ['eyechart', 1.2, 3.24, 'w', 0, 0, 0, 'surgeryEyeChart'],
    ['healthposter', 2.68, 3.48, 's', 0, 0, 0, 'surgeryHealth'],
    ['calendar', 3.35, 3.02, 'e', 0, 0, 0, 'surgeryCalendar'],
    // Between the door's swing and the film viewer: the washroom block takes the west wall from 2.23 on.
    ['surgcoil', 0, 0.53, 'w', 0, 0],
    ['surgfan', 2.1, 1.1, 'n', 0, 0],
    ['tubelight', 2.4, 2.4, 'n', 0, 0],
    resident('clinic-doctor', 'doctor', 1.5, 1.15, 'w', 0.4, 0.4),
    resident('clinic-child-patient', 'childpatient', 2.12, 1.2, 'e', 0, 0),
    resident('clinic-waiting-man', 'waiting', 2.98, 0.78, 's', 0.4, 0.4),
  ],
}
