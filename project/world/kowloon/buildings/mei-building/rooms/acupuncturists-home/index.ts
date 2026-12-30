import { resident, type Fitting } from '../module'

// The acupuncturist's family of three: a bunk, a bed with another slung over it and medicine stock among their things.
export const acupuncturistsHome: Fitting = {
  name: 'Acupuncturist\'s home',
  items: [
    // Both beds draw a rub on the west wall .43 m behind their middle (acupuncture-things): move them together with it.
    ['tubebunk', 0.43, 4.1, 'w', 0.8, 1.82, 0, 'acu-tubebunk'],
    ['hungbed', 0.43, 2.2, 'w', 0.8, 1.82, 0, 'acu-hungbed'],
    ['fridge', 0.3, 0.95, 'w', 0.6, 0.6, 0, 'acu-fridge'],
    ['cabinet', 0.29, 0.22, 'n', 0.55, 0.42, 0, 'acu-herbs'],
    ['table', 1.3, 2.35, 'n', 0.55, 0.55, 0, 'acu-table'],
    ['cookcorner', 3.05, 1.75, 'e', 0.5, 0.68, 0, 'acu-stove'],
    ['tvcabinet', 3.3, 2.5, 'e', 0.9, 0.66, 0, 'acu-tv'],
    ['studydesk', 1.45, 4.86, 's', 0.66, 0.42, 0, 'acu-desk'],
    ['chart', 3.3, 3.45, 'e', 0, 0, 0, 'acu-chart'],
    ['bedcurtain', 0.88, 1.75, 'w', 0, 0, 0, 'acu-curtain'],
    ['lamp', 1.3, 2.35, 'n', 0, 0, 0, 'acu-lamp'],
    ['wallclock', 0.45, 0, 'n', 0, 0, 0, 'acu-clock'],
    ['highshelf2', 0, 0.55, 'w', 0, 0, 0, 'acu-highshelf'],
    ['bags', 0, 1.2, 'w', 0, 0, 0.34, 'acu-bags'],
    ['clothespole', 1.55, 3.6, 'n', 0, 0, 0, 'acu-washing'],
    ['washing', 1, 1.4, 'n', 0, 0, 0, 'acu-line'],
    // The crowded walls in this home are dusty and dulled, not fresh paint. Each panel is built only where the
    // furniture leaves its wall clear (maps/acu-crowd-taken.json in the Blender sources).
    ['crowd26', 0, 1.5, 'w', 0, 0, 0, 'acu-crowd26'],
    ['crowd22', 0, 3.95, 'w', 0, 0, 0, 'acu-crowd22'],
    ['crowd18', 2.4, 0, 'n', 0, 0, 0, 'acu-crowd18'],
    ['crowd8', 0.42, 5.08, 's', 0, 0, 0, 'acu-crowd8'],
    ['tvchest', 2.05, 0.22, 'n', 0.6, 0.44, 0, 'acu-chest'],
    resident('acu-home-table-talker', 'homesit', 1.3, 2.9, 's', 0.3, 0.3),
    resident('acu-home-table-neighbour', 'homesit2', 1.3, 1.8, 'n', 0.3, 0.3),
  ],
}
