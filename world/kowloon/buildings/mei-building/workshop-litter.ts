// What a day's sewing leaves on the 3/F floor: snipped thread, cloth offcuts, selvedge trimmed off in long strips,
// emptied reels, dropped pins and tailor's chalk. Positions are in the shell's 2/F frame, as workshop-wear.ts uses
// it. No record shows this room: the things and where they lie are inferred from the trade.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { asCloth } from '../../../../materials/grain'

// The top of the shell's floor skin (tools-project/blender/b1/shell2f.py): anything lower is buried in it.
const floor = 5.604

export function workshopLitter(shell: T.Object3D) {
  let seed = 83
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  // One mesh a finish.
  const sorted = new Map<T.Material, T.BufferGeometry[]>()
  const add = (finish: T.Material, shape: T.BufferGeometry) => {
    const plain = shape.index ? shape.toNonIndexed() : shape
    plain.deleteAttribute('uv')
    sorted.set(finish, [...sorted.get(finish) ?? [], plain])
  }
  const colours = ['#8d2f28', '#2f4d78', '#d8d2c2', '#4c6a45', '#a8802f', '#1f1d1a', '#d8d2c2', '#b06d70']
  const threads = colours.map(color => new T.MeshStandardMaterial({ color, roughness: .8 }))
  const cloths = colours.map(color => asCloth(new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide })))
  const pick = <V>(list: V[]) => list[Math.floor(random() * list.length)]

  // Inside the walls, and clear of the two washrooms built out from the south one.
  const inside = (x: number, z: number): [number, number] => {
    const cx = Math.min(-1.66, Math.max(-8.29, x))
    return [cx, Math.max(-1.97, Math.min(cx > -6.28 && cx < -3.72 ? 1.76 : 2.99, z))]
  }
  // Thick at the seat or table, thinning outwards.
  const near = ([x, z]: number[], spread: number) => {
    const a = random() * Math.PI * 2, d = spread * random() ** .8
    return inside(x + Math.cos(a) * d, z + Math.sin(a) * d)
  }
  // The machinists' stools, the two long sides of the cutting table and the landing door.
  const seats = [[-5.15, -1.3], [-3.85, -1.2], [-7.55, .97], [-7.55, 2.07], [-3.15, 1.65], [-3.15, .6], [-6, -1.6]]

  const curl = new T.CatmullRomCurve3([[-.03, 0, 0], [-.012, 0, .009], [.004, 0, -.006], [.018, 0, .004], [.032, 0, -.002]].map(v => new T.Vector3(...v)))
  const thread = new T.TubeGeometry(curl, 10, .0018, 3)
  for (let i = 0; i < 520; i++) {
    const [x, z] = near(seats[i % seats.length], .75), size = .6 + random() * .8
    add(pick(threads), thread.clone().scale(size, size, size).rotateY(random() * 7).translate(x, floor + .0016 * size, z))
  }

  // Offcuts: ragged many-sided pieces, rumpled, with a corner or two standing off the tiles.
  const offcut = (long: number, wide: number) => {
    const sides = 9, position = [0, .002 + random() * .004, 0], index: number[] = []
    for (let i = 0; i < sides; i++) {
      const a = (i + (random() - .5) * .6) / sides * Math.PI * 2
      for (const reach of [.55, .8 + random() * .45])
        position.push(Math.cos(a) * long * reach, reach < .6 ? random() * .006 : random() < .2 ? .008 + random() * .012 : random() * .002, Math.sin(a) * wide * reach)
    }
    for (let i = 0; i < sides; i++) {
      const inner = 1 + i * 2, outer = inner + 1, nextInner = 1 + (i + 1) % sides * 2, nextOuter = nextInner + 1
      index.push(0, nextInner, inner, inner, nextInner, outer, nextInner, nextOuter, outer)
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    shape.setIndex(index)
    const flat = shape.toNonIndexed()
    flat.computeVertexNormals()
    return flat
  }
  for (let i = 0; i < 84; i++) {
    // Most fall from the cutting table.
    const at = i % 3 ? seats[4 + i % 2] : seats[i / 3 % seats.length]
    const [x, z] = near(at, .65), long = .018 + random() ** 2 * .06
    add(pick(cloths), offcut(long, long * (.35 + random() * .5)).rotateY(random() * 7).translate(x, floor + .0005 + random() * .0015, z))
  }

  // Selvedge: a narrow strip that snakes and turns over on itself.
  const strip = (length: number, width: number) => {
    const steps = 28, position: number[] = [], index: number[] = []
    const phase = random() * 7, bend = .025 + random() * .04, turns = 3 + random() * 6
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = (t - .5) * length, z = Math.sin(t * 7 + phase) * bend + Math.sin(t * 17 + phase * 2) * bend * .3
      const roll = Math.max(0, Math.sin(t * turns + phase)) ** 6 * 1.3, half = width / 2
      const y = .001 + Math.sin(roll) * half
      position.push(x, y - Math.sin(roll) * half, z - Math.cos(roll) * half, x, y + Math.sin(roll) * half, z + Math.cos(roll) * half)
      if (i < steps) { const a = i * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
    }
    const shape = new T.BufferGeometry()
    shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    shape.setIndex(index)
    shape.computeVertexNormals()
    return shape
  }
  for (let i = 0; i < 14; i++) {
    const [x, z] = near(seats[i % 3 ? 4 + i % 2 : i % 4], .5)
    add(pick(cloths), strip(.22 + random() * .32, .008 + random() * .008).rotateY(random() * 7).translate(x, floor + random() * .001, z))
  }

  // Emptied reels that have rolled off: two flanges, a waisted core and the last few turns of thread.
  const wood = new T.MeshStandardMaterial({ color: '#8a6a45', roughness: .55 })
  const reel = new T.LatheGeometry([[0, -.024], [.015, -.024], [.016, -.022], [.015, -.019], [.0075, -.017], [.0065, 0],
    [.0075, .017], [.015, .019], [.016, .022], [.015, .024], [0, .024]].map(([r, y]) => new T.Vector2(r, y)), 18)
  const wound = new T.CylinderGeometry(.0092, .0092, .026, 18, 1, true)
  for (const [x, z] of [[-4.76, -1.33], [-3.44, -1.02], [-7.7, 1.4], [-7.82, 2.48], [-2.42, 1.68], [-3.9, .72]]) {
    const turn = random() * 7
    const lay = (shape: T.BufferGeometry) => shape.clone().rotateZ(Math.PI / 2).rotateY(turn).translate(x, floor + .016, z)
    add(wood, lay(reel))
    add(pick(threads), lay(wound))
  }

  // Pins, mostly under the cutting table's edges, and two worn cakes of tailor's chalk.
  const steel = new T.MeshStandardMaterial({ color: '#b9b8b0', metalness: .8, roughness: .35 })
  const pin = new T.CylinderGeometry(.0006, .0006, .03, 5).rotateZ(Math.PI / 2)
  const head = new T.SphereGeometry(.0017, 6, 4).translate(.015, 0, 0)
  for (let i = 0; i < 70; i++) {
    const [x, z] = near(seats[i % 4 ? 4 + i % 2 : 1], .55), turn = random() * 7
    for (const shape of [pin, head]) add(steel, shape.clone().rotateY(turn).translate(x, floor + .0014, z))
  }
  const cake = new T.Shape([[-.028, -.017], [.028, -.017], [.004, .027], [-.004, .027]].map(([x, y]) => new T.Vector2(x, y)))
  const chalk = new T.ExtrudeGeometry(cake, { depth: .005, bevelThickness: .0015, bevelSize: .002, bevelSegments: 2 }).rotateX(-Math.PI / 2)
  for (const [color, x, z, turn] of [['#d9d5c8', -2.56, 1.62, .7], ['#6f87a6', -3.72, .66, 2.4]] as const)
    add(new T.MeshStandardMaterial({ color, roughness: 1 }), chalk.clone().rotateY(turn).translate(x, floor + .0015, z))

  for (const [finish, pieces] of sorted) {
    const mesh = new T.Mesh(mergeGeometries(pieces), finish)
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    shell.add(mesh)
  }
}
