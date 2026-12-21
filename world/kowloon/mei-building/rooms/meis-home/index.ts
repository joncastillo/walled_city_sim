import type { Fitting } from '../module'

// Mei and her parents in one room, furnished with the things made for their old flat: the patchwork bed, the
// bunk, the wardrobe, the table where her mother reads, the television, the black telephone and the kitchen, with
// the caged balcony outside the window.
export const meisHome: Fitting = {
  name: 'Mei\'s home',
  items: [
    ['mei-bunk', 0.4, 4.1, 'w', 0.76, 1.8],
    ['mei-bed', 0.44, 2.1, 'w', 0.86, 1.78],
    // The television on its drawers stands at the back as in the drawing, with a clock over it (it takes the wardrobe's place; the family's clothes hang on the poles and nails).
    ['tvchest', 0.22, 0.6, 'w', 0.44, 0.6],
    ['wallclock', 0, 0.85, 'w', 0, 0],
    ['highshelf', 0, 0.85, 'w', 0, 0],
    // The north wall keeps its doorway to the corner behind the stair, 0.7 to 1.55 along.
    // The phone cabinet stands in the corner against its east wall, under the posters, clear of the open door.
    ['mei-phone', 2.085, -0.78, 'e', 0.34, 1.05],
    // The north side is open to the corner, so the posters and the hung shelf go on the corner's own walls
    // (negative z is in the corner, whose east wall is 2.27 along).
    ['mei-posters', 2.265, -1.12, 'e', 0, 0],
    // Stored under the ladder, at its high end.
    ['cartons', 0.36, -1.82, 'w', 0, 0],
    ['sacks', 0.36, -1.28, 'w', 0, 0],
    ['mei-shopping', 0.3, -0.98, 'w', 0, 0],
    ['mei-washer', 1.82, 4.3, 'e', 0.56, 0.54],
    ['mei-table', 1.16, 2.2, 'n', 0.52, 0.86],
    ['mei-mum', 1.15, 3.35, 'n', 0.5, 0.5],
    ['mei-tvstand', 3.08, 1.85, 'e', 0.43, 1.1],
    ['mei-kitchen', 3.12, 2.95, 'e', 0.37, 0.8],
    ['mei-shelf', 0, 2.2, 'w', 0, 0],
    ['mei-drawers2', 1.85, 4.86, 's', 0.42, 0.4],
    ['mei-shade', 1.45, 5.07, 's', 0, 0],
    ['mei-cage', 1.6, 5.23, 's', 0, 0],
    ['mei-fan', 3.3, 1.4, 'e', 0, 0],
    ['mei-ceilingfan', 1.7, 2.5, 'n', 0, 0],
    ['mei-calendar', 0, 1.3, 'w', 0, 0],
    ['mei-bags', 3.3, 0.02, 'e', 0, 0],
    ['mei-umbrella', 3.22, 0.18, 'e', 0, 0],
    ['mei-shopping', 3.3, 1.9, 'e', 0, 0, .16],
    ['mei-bedcurtain', 0.9, 4.45, 'w', 0, 0],
    ['studydesk', 1.25, 4.86, 's', 0.66, 0.42],
    ['cage', 1.8, 1.2, 'n', 0, 0],
    ['mei-washing', 1, 1.45, 'n', 0, 0],
    ['mei-washing', 1, 3.55, 'n', 0, 0],
    ['wallclothes', 0, 3.4, 'w', 0, 0],
    ['wallbits', 2, 5.08, 's', 0, 0],
    ['mei-crowd26', 0, 1.5, 'w', 0, 0],
    ['mei-crowd22', 0, 3.95, 'w', 0, 0],
    ['mei-crowd8', 1.8, -2.12, 'n', 0, 0],
    ['mei-crowd8', 0.42, 5.08, 's', 0, 0],
  ],
}
