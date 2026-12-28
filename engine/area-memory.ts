// A listed piece pays for all its own pictures. Once it has been unpacked, the
// loader knows which of those textures are shared verbatim with other pieces.
export type SharedCost = { included: number, textures: ReadonlyMap<string, number> }
type Piece = { mb: number, shared?: SharedCost }

export function areaMemory(standing: readonly Piece[] = []) {
  const owners = new Map<string, number>()
  function price({ mb, shared }: Piece, change: 0 | 1 | -1) {
    if (!shared) return mb
    let cost = Math.max(0, mb - shared.included)
    for (const [name, size] of shared.textures) {
      const count = owners.get(name) ?? 0
      if (change < 0 ? count === 1 : count === 0) cost += size
      if (!change) continue
      if (count + change) owners.set(name, count + change)
      else owners.delete(name)
    }
    return cost
  }
  for (const area of standing) price(area, 1)
  return {
    cost: (area: Piece) => price(area, 0),
    add: (area: Piece) => price(area, 1),
    remove: (area: Piece) => price(area, -1),
  }
}
