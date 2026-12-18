// Bit order is north, east, south, west. Only matching contacts conduct.
const contacts = [1, 2, 4, 8]
const step = [-3, 1, 3, -1]
export function trace(tiles: readonly number[]) {
  const live = new Set<number>()
  let cell = 3, inlet = 8
  while (tiles[cell] & inlet && !live.has(cell)) {
    live.add(cell)
    const dir = contacts.indexOf(tiles[cell] ^ inlet)
    if (cell === 5 && dir === 1) return { live, lit: true }
    if (dir < 0 || (dir === 1 && cell%3 === 2) || (dir === 3 && cell%3 === 0)) break
    inlet = contacts[(dir+2)%4]
    cell += step[dir]
  }
  return { live, lit: false }
}

export function rotate(mask: number) {
  return ((mask << 1) & 15) | (mask >> 3)
}
