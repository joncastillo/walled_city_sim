import { resident, type Fitting } from '../module'

// The dumpling works: the roller and its flywheels, pinching tables, stoves, racks of trays and stacked tubs.
export const dumplingMaker: Fitting = {
  name: 'Dumpling maker',
  items: [
    ['roller', 0.35, 2.3, 'w', 0.6, 1.35],
    // The packing corner drawn below the pink rooms on the cutaway.
    ['packtable', 1.75, 3.35, 'n', 0.72, 1.2],
    resident('dumpling-bun-packer', 'bunpacker', 1.55, 3.94, 's', 0.34, 0.34),
    ['floursacks', 2.1, 2.75, 'e', 0.4, 0.8],
    ['buncrates', 5.85, 2.83, 's', 0.45, 0.9],
    ['stove', 0.27, 3.4, 'w', 0.52, 0.68, 0, 'stovepot'],
    ['stove', 0.27, 4.15, 'w', 0.52, 0.68, 0, 'stovesteam'],
    ['hood', 0, 3.75, 'w', 0, 0],
    ['gasbottle', 0.25, 4.75, 'w', 0.35, 0.35],
    ['cupboard', 6.75, 4.55, 'e', 0, 0],
    resident('dumpling-kneader', 'cook2', 5.0, 0.8, 's', 0.54, 1.2),
    resident('dumpling-pincher-east', 'pincher3', 5.7, 4.05, 'e', 0.34, 0.34),
    ['stool', 5.7, 4.05, 'e', 0.3, 0.3, 0, 'dstool6'],
    // Between the two east windows, not across one.
    ['tubshelf', 6.75, 1.82, 'e', 0, 0, 0, 'dtubshelf'],
    ['tools', 0, 2.3, 'w', 0, 0, 0, 'dtools'],
    // Against the west wall, clear of the door to the corner room behind the stair.
    ['tubstack', 0.28, 1.08, 'w', 0.5, 0.95, 0, 'basinstack'],
    ['bags', 2.2, 0, 'n', 0, 0, 0, 'dbags'],
    ['gasbottle', 5.15, 0.3, 'n', 0, 0],
    ['counter', 2.16, 0.28, 'n', 0.76, 0.56],
    ['basinshelf', 3.55, 0, 'n', 0, 0],
    ['kneading', 6.75, 4.4, 'e', 1.3, 1.4],
    ['trayrack', 0.39, 0, 'n', 0.75, 0.9, 0, 'dtrayrack'],
    ['dumplingtable', 5.35, 3.15, 'n', 0.95, 0.6],
    ['stool', 5.05, 2.65, 'n', 0.3, 0.3, 0, 'dstool4'],
    ['stool', 5.65, 3.65, 'n', 0.3, 0.3, 0, 'dstool3'],
    ['tubstack', 5.4, 4.8, 's', 0.95, 0.5, 0, 'basinstack'],
    ['sacks', 1.4, 4.75, 's', 0.75, 0.45],
    // Back against the east wall, its tap under the sill.
    ['sink', 6.45, 3.2, 'e', 0.46, 0.7, 0, 'washsink'],
    ['tubshelf', 0.43, 5.08, 's', 0, 0, 0, 'dtubshelfsmall'],
    ['wallclock', 4.75, 0, 'n', 0, 0, 0, 'dclock'],
    // The second rail hangs on the side of the east washroom, clear of the basin shelf.
    ['tools', 4.6, 4.45, 'w', 0, 0, 0, 'dtools'],
    ['gasbottle', 2.0, 0.7, 'n', 0.35, 0.35],
    ['bags', 2.1, 4.45, 'e', 0, 0, 0, 'dbagsrail'],
    ['ceilfan', 2.6, 2.3, 'n', 0, 0],
    // Under the room's lamp of lights.ts, so the light has a fitting.
    ['tubelight', 3.38, 2.23, 'n', 0, 0, 0, 'fantube'],
    ['dumplingtable', 2.95, 0.95, 'n', 0.95, 0.6],
    ['dumplingtable', 4.25, 0.95, 'n', 0.95, 0.6],
    ['stool', 2.83, 0.42, 'n', 0.3, 0.3, 0, 'dstool0'],
    ['stool', 3.37, 0.42, 'n', 0.3, 0.3, 0, 'dstool1'],
    ['stool', 3.97, 0.42, 'n', 0.3, 0.3, 0, 'dstool2'],
    ['stool', 4.54, 0.42, 'n', 0.3, 0.3, 0, 'dstool5'],
    resident('dumpling-pincher-bench-1', 'pincher1', 2.83, 0.42, 'n', 0.34, 0.34),
    resident('dumpling-pincher-bench-2', 'pincher3', 3.37, 0.42, 'n', 0.34, 0.34),
    resident('dumpling-pincher-bench-3', 'pincher2', 3.97, 0.42, 'n', 0.34, 0.34),
    resident('dumpling-pincher-bench-4', 'pincher3', 4.54, 0.42, 'n', 0.34, 0.34),
    ['tubelight', 5.3, 3.2, 'n', 0, 0, 0, 'roomtube'],
    resident('dumpling-pincher-table', 'pincher2', 5.05, 2.65, 'n', 0.34, 0.34),
    ['hatchwin', 0.02, 1.14, 'w', 0, 0],
    ['ceilfan', 4.6, 0.9, 'n', 0, 0],
  ],
}
