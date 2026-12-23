import type { Fitting } from '../module'

// The attic over a home, filled as the room below is, after the roof house on section drawing 1: a mattress under the
// low ceiling, the folding table and stools, drawer towers and a slung bed from Mei's old loft, and hung things.
export const attic: Fitting = {
  name: 'Attic',
  items: [
    ['mat', 1.87, 1, 'e', 0.75, 1.7],
    ['mei-drawers', 1, 0.23, 'n', 0, 0],
    ['tvcabinet', 1.7, 0, 'n', 0, 0],
    ['table', 1.2, 1, 'n', 0.55, 0.55],
    ['sitter2', 1.63, 1.15, 'e', 0.3, 0.3],
    ['stool', 1.3, 0.6, 'n', 0, 0],
    ['cookcorner', 1.2, 1.75, 's', 0, 0],
    ['mei-hungbed', 1.9, 1.05, 'n', 0, 0],
    ['cage', 0.5, 0.4, 'n', 0, 0, .377],
    ['stool', 1.55, 1.4, 'n', 0, 0],
    ['clothespole', 1.73, 0.85, 'e', 0, 0],
    ['bags', 0.35, 0, 'n', 0, 0],
    ['crowd18', 0.85, 0, 'n', 0, 0],
    ['crowd14', 2.28, 1.2, 'e', 0, 0],
    ['crowd18', 2.28, 1.15, 'e', 0, 0],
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
    ['mei-hungbed', 1.6, 1.05, 'n', 0, 0],
    ['bags', 1.2, 2, 's', 0, 0, 0, 'mei-attic-bags'],
    ['crowd14', 2.28, 1.2, 'e', 0, 0, 0, 'mei-attic-hung'],
  ],
}
