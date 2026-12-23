import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

// Painted pedestrian guard rail along a kerb: capped posts on bolted feet, two rails and upright bars.
// Runs along +X from `west` to `east` at depth `z`; y = 0 is the pavement.
export function guardRail(west: number, east: number, z: number, seed: number) {
  const g = new T.Group(), r = random(1187 + seed)
  const paint = aged('#51685c'), worn = aged('#6c6f62'), rust = aged('#754126')
  const grout = aged('#77746a'), iron = aged('#3f3a32')
  const length = east - west, bays = Math.ceil(length / 1.75)
  for (let i = 0; i <= bays; i++) {
    const x = west + length * i / bays
    rod(g, [x, .012, z], [x, .98, z], .034, paint, 12)
    rod(g, [x, .98, z], [x, .996, z], .041, worn, 12)
    rod(g, [x, .996, z], [x, 1.016, z], .022, worn, 12)
    // The plate stands proud of the kerb on its grout bed, with a weld fillet round the post.
    rod(g, [x, 0, z], [x, .033, z], .088, grout, 9)
    rod(g, [x, .033, z], [x, .045, z], .07, rust, 12)
    rod(g, [x, .045, z], [x, .068, z], .046, rust, 12)
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + .78, bx = x + Math.cos(a) * .054, bz = z + Math.sin(a) * .054
      rod(g, [bx, .045, bz], [bx, .056, bz], .012, iron, 6)
      rod(g, [bx, .056, bz], [bx, .065, bz], .006, worn, 6)
    }
    stain(g, x, z, .2 + r() * .1, r)
    for (const y of [.2, .86]) rod(g, [x, y - .035, z], [x, y + .035, z], .042, r() < .4 ? rust : paint, 12)
  }
  for (const y of [.2, .86]) rod(g, [west, y, z], [east, y, z], .022, paint, 10)
  for (let i = 0; i < bays; i++) {
    const from = west + length * i / bays, bay = length / bays
    const count = Math.floor(bay / .14), knocked = r() < .45 ? 1 + Math.floor(r() * (count - 2)) : -1
    for (let k = 1; k < count; k++) {
      const x = from + bay * k / count
      // Here and there a bar has been kicked out of true.
      const bend = k === knocked ? (r() - .5) * .11 : 0
      if (bend) {
        rod(g, [x, .2, z], [x + bend, .52, z + bend * .5], .009, rust, 6)
        rod(g, [x + bend, .52, z + bend * .5], [x, .86, z], .009, rust, 6)
      } else rod(g, [x, .2, z], [x, .86, z], .009, paint, 6)
      // Weld beads where each upright meets the rails.
      for (const [low, high] of [[.218, .234], [.826, .842]]) rod(g, [x, low, z], [x, high, z], .0135, r() < .3 ? rust : paint, 6)
    }
  }
  // Hands have polished the top rail back to bare metal in places; scraps have blown against the feet.
  const bare = new T.MeshStandardMaterial({ color: '#8d8a80', roughness: .32, metalness: .8 })
  for (let i = 0; i < length * 1.2; i++) {
    const x = west + r() * (length - .3)
    rod(g, [x, .8612, z], [x + .07 + r() * .2, .8612, z], .0222, bare, 10)
  }
  const scraps = ['#8d8062', '#6e5a34', '#b9b29c', '#4c5230', '#7a3b2c'].map(c => new T.MeshStandardMaterial({ color: c, roughness: .9 }))
  for (let i = 0; i <= bays; i++) for (let k = 0; k < 9; k++) {
    const x = west + length * i / bays + (r() - .5) * .42
    const bit = new T.Mesh(new T.BoxGeometry(.012 + r() * .035, .003 + r() * .006, .008 + r() * .022), scraps[Math.floor(r() * scraps.length)])
    bit.position.set(x, .031 + r() * .004, z + (r() - .5) * .16)
    bit.rotation.set((r() - .5) * .25, r() * 3, (r() - .5) * .25)
    g.add(bit)
  }
  // A rag someone tied to the rail and left.
  const at = west + length * (.2 + r() * .6), rag = new T.MeshStandardMaterial({ color: '#7d3027', roughness: .95, side: T.DoubleSide })
  const cloth = new T.PlaneGeometry(.085, .26, 4, 9), p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) {
    const down = .5 - p.getY(i) / .26
    p.setXYZ(i, p.getX(i) * (.3 + down * .9) + Math.sin(down * 5) * .012, p.getY(i), Math.sin(p.getX(i) * 90 + down * 3) * .014 * down)
  }
  cloth.computeVertexNormals()
  const tail = new T.Mesh(cloth, rag)
  tail.position.set(at, .72, z + .024)
  g.add(tail)
  rod(g, [at - .02, .86, z], [at + .02, .86, z], .031, rag, 8)
  return g
}

// Rust washed off a foot and dirt banked round it, soaked into the paving.
let blot: T.Material | undefined
function stain(g: T.Group, x: number, z: number, size: number, r: () => number) {
  blot ??= new T.MeshBasicMaterial({
    map: canvasMap(128, 128, c => {
      const q = random(311)
      for (let i = 0; i < 90; i++) {
        const a = q() * Math.PI * 2, far = q() * q() * 50, px = 64 + Math.cos(a) * far, py = 64 + Math.sin(a) * far, wide = 4 + q() * 14
        const soft = c.createRadialGradient(px, py, 0, px, py, wide)
        soft.addColorStop(0, q() < .5 ? 'rgba(92,44,18,.3)' : 'rgba(14,12,8,.3)')
        soft.addColorStop(1, 'rgba(20,14,8,0)')
        c.fillStyle = soft
        c.fillRect(px - wide, py - wide, wide * 2, wide * 2)
      }
    }),
    transparent: true, depthWrite: false,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(size * 2, size * 1.4), blot)
  mesh.rotation.set(-Math.PI / 2, 0, r() * 6)
  mesh.position.set(x, .0315, z)
  g.add(mesh)
}
