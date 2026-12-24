import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'

// Small fittings that show how a furnishing is held up, shut or used. All are invented. Call while the piece is
// still at the origin and unturned: each is placed from the piece's own bounds, with the wall or back toward -z.
export function fixings(kind: string, piece: T.Object3D, seed: number) {
  if (!['ceilfan', 'tubelight', 'wallclock', 'cordcoil', 'tools', 'chest', 'cupboard', 'sacks', 'brushwheel', 'stool'].includes(kind)) return
  piece.updateMatrixWorld(true)
  // The soft stains laid under and behind a piece are wider than it is, so they are left out of its bounds.
  const b = new T.Box3()
  piece.traverse(o => { if (o instanceof T.Mesh && !(o.material as T.Material).transparent) b.expandByObject(o) })
  if (b.isEmpty()) b.setFromObject(piece)
  const size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3())
  const g = new T.Group(), rng = random(seed)
  const iron = '#35302a', brass = '#8f7134', flex = '#1b1916', wood = '#5b4330'
  // Offcuts trodden round the foot of a working piece, flat on the floor.
  const scraps = (n: number, colours: string[]) => {
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2, r = .55 + rng() * .5, turn = rng() * Math.PI
      const x = mid.x + Math.cos(a) * size.x * r, z = mid.z + Math.abs(Math.sin(a)) * size.z * r, long = .012 + rng() * .025
      rod(g, [x, b.min.y + .003, z], [x + Math.cos(turn) * long, b.min.y + .003, z + Math.sin(turn) * long], .0018, colours[i % colours.length], 4)
    }
  }
  if (kind === 'ceilfan') {
    rod(g, [mid.x, b.max.y - .028, mid.z], [mid.x, b.max.y, mid.z], .062, iron, 14)
    rod(g, [mid.x + .04, b.min.y - .17, mid.z], [mid.x + .04, b.min.y + .02, mid.z], .0022, brass, 5)
    rod(g, [mid.x + .04, b.min.y - .195, mid.z], [mid.x + .04, b.min.y - .17, mid.z], .008, wood, 8)
  } else if (kind === 'tubelight') {
    const long = size.x > size.z, end = (long ? size.x : size.z) / 2
    for (const s of [-1, 1]) {
      const at = (d: number): [number, number, number] => long ? [mid.x + s * d, b.max.y, mid.z] : [mid.x, b.max.y, mid.z + s * d]
      const p = at(end - .06)
      box(g, [p[0], p[1] - .006, p[2]], [.05, .012, .05], iron)
    }
    const from: [number, number, number] = long ? [b.max.x, b.max.y - .008, mid.z] : [mid.x, b.max.y - .008, b.max.z]
    const to: [number, number, number] = long ? [b.max.x + .34, b.max.y - .008, mid.z + .05] : [mid.x + .05, b.max.y - .008, b.max.z + .34]
    rod(g, from, to, .005, flex, 6)
    box(g, to, [.06, .022, .06], '#2a241d')
  } else if (kind === 'wallclock') {
    const y = b.max.y + .05, z = b.min.z + .006
    rod(g, [mid.x, y, b.min.z], [mid.x, y, z + .012], .006, iron, 8)
    for (const s of [-1, 1]) rod(g, [mid.x, y, z], [mid.x + s * size.x * .2, b.max.y - .012, z], .0018, iron, 4)
  } else if (kind === 'cordcoil') {
    rod(g, [mid.x, b.max.y - .025, b.min.z - .005], [mid.x, b.max.y - .012, b.max.z + .012], .012, wood, 8)
    rod(g, [mid.x + size.x * .18, b.min.y + .03, b.max.z - .01], [mid.x + size.x * .24, b.min.y - .16, b.max.z - .01], .0045, '#b39a6a', 6)
  } else if (kind === 'tools') {
    box(g, [mid.x, b.max.y - .02, b.min.z + .008], [size.x + .08, .045, .016], wood)
    for (let i = 0; i < 5; i++) {
      const x = b.min.x + size.x * (i + .5) / 5
      rod(g, [x, b.max.y - .02, b.min.z + .012], [x, b.max.y - .014, b.min.z + .05], .0045, iron, 6)
    }
  } else if (kind === 'chest') {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = sx < 0 ? b.min.x : b.max.x, z = sz < 0 ? b.min.z : b.max.z
      box(g, [x - sx * .03, b.max.y + .001, z - sz * .03], [.066, .004, .066], brass)
      box(g, [x - sx * .03, b.max.y - .03, z + sz * .001], [.066, .062, .004], brass)
    }
    box(g, [mid.x, b.max.y - .075, b.max.z + .004], [.07, .09, .006], brass)
    rod(g, [mid.x, b.max.y - .1, b.max.z + .006], [mid.x, b.max.y - .1, b.max.z + .022], .014, iron, 10)
  } else if (kind === 'cupboard') {
    for (const y of [.2, .8]) rod(g, [b.min.x + .012, b.min.y + size.y * y - .04, b.max.z + .004], [b.min.x + .012, b.min.y + size.y * y + .04, b.max.z + .004], .008, iron, 8)
    box(g, [mid.x, mid.y, b.max.z + .004], [.09, .028, .006], iron)
    box(g, [mid.x + .025, mid.y - .032, b.max.z + .012], [.034, .036, .014], brass)
  } else if (kind === 'sacks') scraps(46, ['#9c7f4c', '#6e5330', '#b8a070'])
  else if (kind === 'brushwheel') scraps(70, ['#9c7f4c', '#3a2c1c', '#c2ac7c'])
  else if (kind === 'stool' && seed % 3 === 0) {
    // A thin tied cushion on every third stool.
    const r = Math.min(size.x, size.z) * .4
    rod(g, [mid.x, b.max.y - .002, mid.z], [mid.x, b.max.y + .016, mid.z], r, ['#6d3a34', '#46554a', '#57506a'][seed % 9 / 3 | 0], 18)
  }
  piece.add(g)
}
