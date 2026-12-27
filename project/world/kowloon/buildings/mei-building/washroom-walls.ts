// Damage to the glazed dado of an upstairs wash room, over washroom-finish's tiles: on each wall one tile is lost to
// the grey bed or cracked across. All of it is inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'

// Where a tile has come away: the bed it left, with a shard or two still holding in the corners.
function broken(r: () => number) {
  const corners = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
  const points = corners.map(([x, y]) => new T.Vector2(x * (.073 - r() * r() * .034), y * (.073 - r() * r() * .034)))
  return new T.ShapeGeometry(new T.Shape(points))
}

type Room = { west: number, east: number, north: number, south: number }

export function tileDamage(g: T.Object3D, t: Room, floor: number, seed: number) {
  const west = t.west + .05, east = t.east - .05, north = t.north + .05, south = t.south
  const wide = east - west, deep = south - north, r = random(seed + 3)
  const bed = new T.MeshStandardMaterial({ color: '#6b6556', roughness: 1 }), split = new T.MeshStandardMaterial({ color: '#221c14', roughness: 1 })
  // Each wall as [length, turn, the point 'u' along it from its left end as seen].
  const walls = [
    [wide, Math.PI, (u: number, off: number) => [east - u, south - off]],
    [deep, Math.PI / 2, (u: number, off: number) => [west + off, south - u]],
    [deep, -Math.PI / 2, (u: number, off: number) => [east - off, north + u]],
  ] as const
  for (const [i, [long, turn, at]] of walls.entries()) {
    const u = .12 + r() * (long - .24), [x, z] = at(u, .0075), up = .076 + Math.floor(1 + r() * 6) * .152
    const lost = i === seed % 3
    const shape = lost ? broken(r) : new T.PlaneGeometry(.0022, .19).rotateZ(.5 + r())
    const mesh = new T.Mesh(shape, lost ? bed : split)
    mesh.position.set(x, floor + up, z)
    mesh.rotation.y = turn
    g.add(mesh)
  }
}
