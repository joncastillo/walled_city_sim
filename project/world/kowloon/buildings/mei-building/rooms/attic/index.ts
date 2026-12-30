import { resident, type Fitting } from '../module'

// The attic over a home, after the roof house on section drawing 1: a mattress under the low ceiling, a folding table
// and stool, a drawer tower and a slung bed from Mei's old loft, and hung things.
// Laid out clear of the ladder hole (x 0 to .8, z .4 to 1.8): the mat along the east wall, the drawers under the
// window, and a low table with its stool between them. attic-finish.ts stands the cases and clothes on the south wall.
export const attic: Fitting = {
  name: 'Attic',
  items: [
    ['mat', 1.9, 0.95, 'e', 0.75, 1.7],
    ['mei-drawers', 1.25, 0.23, 'n', 0, 0],
    ['table', 1.15, 0.82, 'n', 0.5, 0.5],
    ['stool', 1.14, 1.34, 'n', 0, 0],
    resident('attic-sitter', 'homesit2', 1.14, 1.34, 's', 0.3, 0.3),
    ['mei-hungbed', 1.9, 1.05, 'n', 0, 0],
    ['cage', 0.42, 0.22, 'n', 0, 0, .377],
    ['bags', 0.35, 0, 'n', 0, 0],
  ],
}

// Mei's loft is where she sleeps and things are stored. The kitchen, table, television and birdcage are all in the
// room below, so none is repeated up here.
export const meisAttic: Fitting = {
  name: 'Mei\'s attic',
  items: [
    ['mat', 1.87, 1, 'e', 0.75, 1.7],
    // The north side is the ladder's way up, so the drawers stand against the south wall with the bags over them,
    // and the slung bed is clear of the things hung on the east wall.
    ['mei-drawers', 1.15, 1.78, 's', 0, 0],
    ['mei-hungbed', 1.6, 0.98, 'n', 0, 0],
    ['bags', 1.2, 2, 's', 0, 0, 0, 'mei-attic-bags'],

  ],
}
