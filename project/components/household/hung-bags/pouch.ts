import * as T from 'three'
import { wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A washed cloth bag drawn shut with a tape, hung by a loop. The nail is the origin and the wall behind is z = 0,
// as for the bags in bags.ts.
const made = new Map<string, T.MeshStandardMaterial>()
function weave(colour: string) {
  let material = made.get(colour)
  if (material) return material
  const map = canvasMap(256, 256, c => {
    const r = random(parseInt(colour.slice(1), 16) % 9973 + 1)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 3) {
      c.fillStyle = i % 2 ? 'rgba(255,248,232,.11)' : 'rgba(30,20,10,.13)'
      c.fillRect(i, 0, 1, 256)
      c.fillRect(0, i, 256, 1)
    }
    // Old stains, and grime worked into the foot.
    for (let i = 0; i < 22; i++) {
      const x = r() * 256, y = r() * 256, size = 6 + r() * 26, stain = c.createRadialGradient(x, y, 0, x, y, size)
      stain.addColorStop(0, `rgba(52,38,20,${.06 + r() * .16})`)
      stain.addColorStop(1, 'rgba(52,38,20,0)')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .94, side: T.DoubleSide })
  made.set(colour, material)
  return material
}

// `width` is half the bag's width at its fullest, `drop` its height, `neck` where the tape draws it in.
export function clothPouch(colour: string, width: number, drop: number, neck: number, turn: number) {
  const g = new T.Group(), skin = weave(colour), z = .026 + width * .62
  // [girth, height under the neck], the frill above the tape and the sag of what it holds.
  const profile = [[.02, -1], [.56, -.985], [.9, -.9], [1, -.74], [.94, -.55], [.74, -.36], [.46, -.18], [.22, -.04], [.17, 0], [.24, .045], [.36, .13]]
  const shape = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x * width, y * drop)), 40)
  const at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), v = at.getZ(i), a = Math.atan2(v, x), up = Math.max(0, 1 + y / drop)
    // Folds run down from the tape and die away in the full belly.
    const fold = 1 + (.05 + .2 * up ** 2) * Math.sin(a * 9 + turn + Math.sin(y * 31)) + .07 * Math.sin(a * 4 - turn + y * 55)
    at.setXYZ(i, x * fold, y + .006 * Math.sin(a * 5 + turn) * up, v * fold * .62)
  }
  shape.computeVertexNormals()
  const bag = new T.Mesh(shape, skin)
  bag.position.set(0, neck, z)
  g.add(bag)
  const tape = new T.Mesh(new T.TorusGeometry(width * .2, .004, 6, 20).rotateX(Math.PI / 2).scale(1, 1, .7), weave('#4a3528'))
  tape.position.set(0, neck, z)
  g.add(tape)
  for (const side of [-1, 1]) wire(g, [[side * width * .18, neck + .004, z], [side * width * .2, neck * .5, (z + .026) / 2], [0, .003, .034]], .0028, weave('#4a3528'))
  wire(g, [[width * .16, neck, z + width * .12], [width * .3, neck - drop * .16, z + width * .5], [width * .34, neck - drop * .3, z + width * .56]], .0024, weave('#4a3528'))
  return g
}
