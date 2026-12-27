// The measure of Mei Tung House's slab, shared by its front (estate-front.ts) and the washing poles hung from its
// windows (road-washing.ts). Bays are counted from x 0; storeys from the podium's deck.
export const slabGrid = { podiumTop: 6.2, storey: 2.75, bay: 3.2, deckBack: 5, endBay: 2.4 }

/** Whether the flats in bay k have balconies: two bays in every four, one above the other. */
export const slabBalcony = (k: number) => [1, 2].includes(((k % 4) + 4) % 4)
