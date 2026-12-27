// The fittings round the 6/F dumpling works' squat pan and high cistern that the shared Blender parts (wc.py) lack:
// the rubber sleeve where the flush pipe enters the pan, the cistern's warning pipe and the tracks both have left on
// the tiles. All inferred. Their wear is in toilet-wear.ts.
import * as T from 'three'
import { random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Where wc.py puts things, from the toilet's south wall and the floor's slab: the pan's step top, and the end of the
// flush pipe with the point its last straight run comes from.
const stepTop = .09, pipeEnd = [.11, .155] as const, pipeFrom = [.18, .073] as const

let made: { rubber: T.Material, wire: T.Material, putty: T.Material, pipe: T.Material, track: T.Material } | undefined
const finishes = () => made ??= {
  rubber: new T.MeshStandardMaterial({ color: '#1c1a17', roughness: .72 }),
  wire: new T.MeshStandardMaterial({ color: '#6a5a46', roughness: .5, metalness: .7 }),
  putty: new T.MeshStandardMaterial({ color: '#6f6959', roughness: .82 }),
  pipe: new T.MeshStandardMaterial({ color: '#55534a', roughness: .55, metalness: .45 }),
  // Lime and rust carried down the tiles by drips: thin at the top, spreading and darker toward the foot.
  track: new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .35, polygonOffset: true, polygonOffsetFactor: -3,
    map: canvasMap(64, 512, c => {
      const r = random(617)
      for (let i = 0; i < 70; i++) {
        let x = 32 + (r() - .5) * 14
        const from = r() * r() * 300, long = 60 + r() * 420, wide = 1 + r() * 4, chalk = r() < .3
        for (let y = from; y < Math.min(508, from + long); y += 4) {
          x += (r() - .5) * 1.6 + (x - 32) * .006
          const fade = Math.min(1, (y - from) / 30) * (1 - (y - from) / long)
          c.fillStyle = chalk ? `rgba(198,190,160,${.3 * fade})` : `rgba(${92 + r() * 30 | 0},${66 + r() * 16 | 0},30,${.22 * fade})`
          c.fillRect(x, y, wide, 4.5)
        }
      }
    }) }),
}

export function dumplingSquatPan(parent: T.Object3D, t: { west: number, east: number, south: number }, floor: number) {
  const g = new T.Group(), f = finishes(), x = (t.west + t.east) / 2, south = t.south
  const add = (geo: T.BufferGeometry, material: T.Material, at: T.Vector3 | [number, number, number]) => {
    const m = new T.Mesh(geo, material)
    m.position.set(...(Array.isArray(at) ? at : at.toArray()))
    m.receiveShadow = true
    g.add(m)
    return m
  }
  // The sleeve lies along the pipe's last run, its wide mouth stretched over the pan's inlet and wired at both ends.
  const end = new T.Vector3(x, floor + pipeEnd[0], south - pipeEnd[1])
  const axis = new T.Vector3(0, pipeFrom[0] - pipeEnd[0], pipeEnd[1] - pipeFrom[1]).normalize()
  const along = (d: number) => end.clone().addScaledVector(axis, d)
  const up = new T.Vector3(0, 1, 0), turn = new T.Quaternion().setFromUnitVectors(up, axis)
  for (const [from, to, low, high] of [[-.008, .012, .036, .033], [.012, .046, .029, .027]]) {
    add(new T.CylinderGeometry(high, low, to - from, 24), f.rubber, along((from + to) / 2)).quaternion.copy(turn)
  }
  for (const [d, radius] of [[.004, .0352], [.009, .0345], [.04, .0278]])
    add(new T.TorusGeometry(radius, .0015, 6, 28).rotateX(Math.PI / 2), f.wire, along(d)).quaternion.copy(turn)
  // The twisted tail of the binding wire.
  const tail = along(.04).add(new T.Vector3(.028, 0, 0))
  rod(g, tail.toArray(), [tail.x + .016, tail.y + .012, tail.z - .006], .0014, f.wire, 5)
  // A thumbed bed of putty sealing the inlet to the step.
  add(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(.052, .019, .034), f.putty, [x, floor + stepTop, south - pipeEnd[1] - .004])

  // The warning pipe: out of the tank's side below the lid, an elbow, then back through the wall.
  const high = floor + 1.52, inTank = x + .232, out = x + .29, tank = south - .1
  rod(g, [inTank, high, tank], [out, high, tank], .011, f.pipe, 12)
  rod(g, [out, high, tank], [out, high, south], .011, f.pipe, 12)
  add(new T.SphereGeometry(.0125, 12, 10), f.pipe, [out, high, tank])
  rod(g, [x + .247, high, tank], [x + .258, high, tank], .017, f.pipe, 12)
  rod(g, [out, high, south - .012], [out, high, south], .024, f.putty, 16)

  // On the tiles: below the warning pipe, and behind the flush pipe where its joints weep.
  for (const [at, wide, top, foot] of [[out, .07, 1.51, .62], [x + .008, .11, 1.22, stepTop]]) {
    const track = add(new T.PlaneGeometry(wide, top - foot), f.track, [at, floor + (top + foot) / 2, south - .0046])
    track.rotation.y = Math.PI
  }
  // Lit live, as the rest of the tiled room is.
  g.traverse(o => { o.userData.excludeFromBake = true })
  g.userData.doc = 'shop-squat-pan'
  parent.add(g)
}
