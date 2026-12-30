import { resident, type Fitting } from '../module'

const waitingChair = [2.08, 2.85] as const

// The woman waits on a chair beside an empty examination bed, facing the door.
export const operatingRoom: Fitting = {
  name: 'Operating room',
  items: [
    ['optable', 1.30, 2.7, 'w', .75, 1.8, 0, 'waitingBed'],
    ['chair', ...waitingChair, 's', .43, .43],
    ['oplamp', 1.35, 2.3, 'e', 0, 0, 0, 'orlamp'],
    ['oplamp', 1.35, 3.15, 'w', 0, 0, 0, 'orlamp'],
    ['ivstand', 0.25, 1.75, 'w', 0.3, 0.3, 0, 'ordrip'],
    ['trolley', 1.05, 3.95, 'n', 0.56, 0.4, 0, 'ortrolley'],
    ['washstand', 0, 3.95, 'w', 0.8, 0.8],
    ['pedsink', 0, 1.2, 'w', 0.62, 0.46, 0, 'orsink'],
    ['hatchwin', 0, 1.2, 'w', 0, 0, 0, 'orshelfwindow'],
    ['pedsink', 0, 4.6, 'w', 0.62, 0.46, 0, 'orsink'],
    ['hatchwin', 0, 4.6, 'w', 0, 0, 0, 'orwindow'],
    // The screen stands clear of the doorway and its open leaf.
    ['screen', 2.0, 0.18, 'n', 1.3, 0.15, 0, 'orscreen'],
    ['wallbasin', 3.3, 2, 'e', 0.8, 0.5, 0, 'orbasin'],
    ['coat', 3.3, 3.18, 'e', 0, 0, 0, 'orcoat'],
    ['gloves', 0, 1.95, 'w', 0, 0, 0, 'orgloves'],
    ['wallframes', 0, 2.95, 'w', 0, 0, 0, 'orframes'],
    // On the west wall between the foot of the ladder and the dressing shelf, in full view from the door.
    ['cupboard', 0, 0.22, 'w', 0, 0, 0, 'orcupboard'],
    ['cylinder', 3.3, 3.62, 'e', 0.25, 0.25, 0, 'orcylinder'],
    ['bin', 3.3, 2.72, 'e', 0.3, 0.3, 0, 'orbin'],
    // In the corner behind the stair, which runs on north of the room: its far wall is at z -2.12.
    ['linenshelf', 2.28, -1.25, 'e', 0, 0, 0, 'orlinen'],
    ['steriliser', 1.38, -2.12, 'n', 0.72, 0.45, 0, 'orsteriliser'],
    ['mop', 2.05, -2.12, 'n', 0.3, 0.34, 0, 'ormop'],
    ['wallclock', 0, 3.88, 'w', 0, 0],
    ['tubelight', 1.8, 1.5, 'n', 0, 0],
    // West of the middle, so its batten stops short of the washroom wall.
    ['tubelight', 1.4, 4.2, 'n', 0, 0],
    resident('operating-doctor', 'surgeon', 0.64, 3.0, 'w', 0.4, 0.4),
    resident('operating-nurse', 'nurse', 0.59, 2.24, 'w', 0.4, 0.4),
    // Allow for her knees and shoes in the aisle without blocking the door.
    resident('operating-patient', 'patient', ...waitingChair, 's', .48, .96),
  ],
}
