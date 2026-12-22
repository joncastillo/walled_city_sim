// A flat: [kind, east, south, the wall behind it, block width, block depth, height]. The kinds are drawn by
// kwong-ming/furnishing.ts. The toilet fills the north-west corner and the kitchen counter the north-east one; the
// door is in the west wall near the south end.
export type Flat = { name: string, items: [string, number, number, 'n' | 's' | 'w' | 'e', number, number, number?, string?][] }
