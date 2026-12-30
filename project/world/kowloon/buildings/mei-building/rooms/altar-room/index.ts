import { resident, type Fitting } from '../module'

// The curtained shrine under its canopy, the kneeling bench, hanging scrolls and red lanterns.
export const altarRoom: Fitting = {
  name: 'Altar room',
  items: [
    // The wash room takes the south-west corner, x < 1.2 and z > 2.23: nothing hangs in it.
    // The door fills the west end of the north wall and a window the middle of the east wall: nothing hangs on them.
    ['shrinealtar', 2.22, 0, 'n', 1.75, 0.6, 0, 'hallshrine'],
    ['scrolls', 1.22, 0, 'n', 0, 0, 0, 'hallscroll'],
    ['scrolls', 3.23, 0, 'n', 0, 0, 0, 'hallscroll'],
    ['tubelight', 1.8, 1.1, 'n', 0, 0],
    ['longtable', 1.67, 1.95, 'n', 0.92, 0.38, 0, 'hallofferings'],
    ['longtable', 2.82, 1.95, 'n', 0.92, 0.38, 0, 'hallofferings'],
    ['stool', 1.55, 2.75, 'n', 0.3, 0.3],
    ['cartons', 2.45, 3.05, 's', 0.85, 0.65],
    ['banners', 0, 0.55, 'w', 0, 0, 0, 'hallbanners'],
    ['bags', 3.35, 3.05, 'e', 0, 0],
    ['wallclock', 3.35, 0.45, 'e', 0, 0],
    ['ceilfan', 2.04, 1.4, 'n', 0, 0],
    ['lantern', 1.2, 0.72, 'n', 0, 0, 0, 'halllantern'],
    ['lantern', 3.05, 0.72, 'n', 0, 0, 0, 'halllantern'],
    resident('altar-worshipper-incense-a', 'worshipper1', 1.96, 1.42, 's', 0.34, 0.34),
    resident('altar-worshipper-palms-a', 'worshipper2', 1.11, 1.4, 's', 0.34, 0.34),
    resident('altar-worshipper-palms-b', 'worshipper3', 1.53, 1.44, 's', 0.34, 0.34),
    resident('altar-worshipper-palms-c', 'worshipper2', 2.4, 1.4, 's', 0.34, 0.34),
    resident('altar-attendant', 'attendant', 2.8, 1.35, 's', 0.34, 0.34),
    resident('altar-worshipper-incense-b', 'worshipper1', 2.86, 2.48, 'e', 0.34, 0.34),
    // The washroom takes the south-west corner: nothing drawn here may stand inside it.
    ['banners', 0, 1.62, 'w', 0, 0, 0, 'hallbanners'],
    ['banners', 2.88, 3.48, 's', 0, 0, 0, 'hallbanners'],
  ],
}
