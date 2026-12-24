import * as T from 'three'
import { box, rod } from '../../../engine/objects'

// An electrician's screwdriver, standing on its tip at the origin and running up +Y. Metres.
// `long` is the shank, `grip` the handle's radius. Safe to batch: finishes are shared.
export type Screwdriver = { long?: number, grip?: number, color?: string, cross?: boolean }
const made = new Map<string, T.Material>()
function finish(key: string, make: () => T.Material) {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
const steel = () => finish('steel', () => new T.MeshStandardMaterial({ color: '#d8dad2', roughness: .24, metalness: .62 }))
const acetate = (color: string) => finish('grip' + color, () => new T.MeshStandardMaterial({ color, roughness: .16, metalness: .05, envMapIntensity: 1.2 }))

// The turned handle: a collar, a waist for the finger, a swelling palm and a domed butt, cut with six flutes.
function handle(radius: number, length: number) {
  const profile = [[0, 0], [.62, 0], [.7, .04], [.68, .13], [.92, .17], [.86, .24], [.74, .34], [.8, .46], [1, .66], [1.02, .82], [.94, .9], [.62, .92], [.7, .96], [.45, 1], [0, 1]]
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * radius, y * length)), 36)
  const at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), up = at.getY(i) / length
    const cut = up > .2 && up < .86 ? 1 - .2 * Math.max(0, Math.cos(Math.atan2(z, x) * 6)) ** 3 : 1
    at.setX(i, x * cut)
    at.setZ(i, z * cut)
  }
  geo.computeVertexNormals()
  return geo
}

export function screwdriver({ long = .09, grip = .0125, color = '#b3271e', cross = false }: Screwdriver = {}) {
  const g = new T.Group(), metal = steel(), shank = grip * .28, tall = grip * 6.6
  if (cross) {
    const point = new T.Mesh(new T.ConeGeometry(shank, shank * 3, 12).rotateX(Math.PI), metal)
    point.position.y = shank * 1.5
    g.add(point)
    for (const turn of [0, Math.PI / 2]) box(g, [0, shank * 2.6, 0], [shank * 2.3, shank * 2.4, shank * .45], metal).rotation.y = turn
  } else {
    // The blade is ground to a chisel: flat at the tip, fairing back into the round.
    const blade = new T.CylinderGeometry(shank, shank, shank * 6, 14), at = blade.attributes.position
    for (let i = 0; i < at.count; i++) if (at.getY(i) < 0) at.setXYZ(i, at.getX(i) * 1.35, at.getY(i), at.getZ(i) * .22)
    blade.computeVertexNormals()
    const tip = new T.Mesh(blade, metal)
    tip.position.y = shank * 3
    g.add(tip)
  }
  rod(g, [0, shank * (cross ? 3 : 6), 0], [0, long, 0], shank, metal, 12)
  rod(g, [0, long - .002, 0], [0, long + .011, 0], grip * .72, metal, 16)
  const hand = new T.Mesh(handle(grip, tall), acetate(color))
  hand.position.y = long + .009
  g.add(hand)
  // A dark band where the maker's stamp was.
  rod(g, [0, long + .009 + tall * .9, 0], [0, long + .009 + tall * .925, 0], grip * .66, '#17140f', 20)
  return g
}
