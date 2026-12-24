// The shell of the packing shop, after P36: a pale limewashed wall, a dark patched plank wall with a ladder
// against it, a shut door at the far end, stacked cartons and a wet littered floor. The joinery, matting,
// litter and fittings are inferred.
import { T, box, rod, plaster, place, random, canvasMap, wire, bag, basket, glow } from './kit'
import { limewash } from './rice-room'
import { door } from './rice-passage'
import { grimy } from './flour-wear'
import { concreteFloor } from '../../../../materials/concrete'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

export const RIGHT = .7, LEFT = -1.45, FAR = -4.6

// Card with its wear, its fibre, a strip of paper tape and stencilled marks. The marks are inferred.
// The front of a carton is half as wide as its side, so it is painted narrow to keep the lettering true.
function cartonFace(tone: string, seed: number, front: boolean) {
  const worn = grimy(tone, seed, { dirt: 1.1, flour: 0 }).map!.image as CanvasImageSource, w = front ? 128 : 256
  return new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(w, 224, c => {
    const s = random(seed)
    c.drawImage(worn, 0, 0, w, 224)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = i % 2 ? '#3a281420' : '#f2dcb020'
      c.fillRect(s() * w, s() * 224, 1 + s() * 7, 1)
    }
    c.fillStyle = '#c9b48a99'
    c.fillRect(w / 2 - 22, 0, 44, 224)
    c.strokeStyle = '#3a2c1c'
    c.lineWidth = 3
    c.strokeRect(20, 128, 72, 66)
    c.fillStyle = '#3a2c1c'
    c.textAlign = 'center'
    c.font = '900 27px "Microsoft JhengHei", "PingFang TC", serif'
    c.fillText('\u{98df}\u{54c1}', 56, 160)
    c.font = 'bold 15px Arial'
    c.fillText('HONG KONG', 56, 184, 68)
    // Arrows for this way up: beside the stamp on a side, above it on the front.
    const foot = front ? 108 : 190
    for (const x of front ? [46, 82] : [182, 214]) { c.beginPath(); c.moveTo(x, foot); c.lineTo(x, foot - 50); c.moveTo(x - 10, foot - 36); c.lineTo(x, foot - 52); c.lineTo(x + 10, foot - 36); c.stroke() }
    c.fillStyle = '#00000030'
    c.fillRect(0, 0, w, 5)
    c.fillRect(0, 219, w, 5)
  }) })
}

// A crumpled scrap: a small squashed ball of creased paper or wrapper.
function crumple(seed: number) {
  const r = random(seed), shape = new T.IcosahedronGeometry(1, 1), at = shape.attributes.position
  const push = new Map<string, number>()
  for (let i = 0; i < at.count; i++) {
    const key = [at.getX(i), at.getY(i), at.getZ(i)].map(v => v.toFixed(2)).join()
    if (!push.has(key)) push.set(key, .55 + r() * .8)
    const k = push.get(key)!
    at.setXYZ(i, at.getX(i) * k, at.getY(i) * k * .42, at.getZ(i) * k)
  }
  shape.computeVertexNormals()
  return shape
}

// Plaited rush matting: over and under in two straws, frayed and blackened where it has been walked on.
function matting() {
  const map = canvasMap(512, 512, c => {
    const r = random(46)
    c.fillStyle = '#4a4028'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 16) for (let x = 0; x < 512; x += 16) {
      const across = ((x + y) / 16) % 2
      for (let k = 2; k < 16; k += 4) {
        c.fillStyle = ['#8a7a4c', '#776a40', '#968654', '#63573a'][Math.floor(r() * 4)]
        if (across) c.fillRect(x, y + k, 16, 3)
        else c.fillRect(x + k, y, 3, 16)
      }
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 512, y = r() * 512, reach = 10 + r() ** 2 * 80
      const dirt = c.createRadialGradient(x, y, 0, x, y, reach)
      dirt.addColorStop(0, '#0e0a06b0')
      dirt.addColorStop(1, '#0e0a0600')
      c.fillStyle = dirt
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .85 })
}

function litter(g: T.Object3D) {
  const r = random(2500), shapes = [crumple(1), crumple(2), crumple(3)], at = new T.Object3D(), tone = new T.Color()
  const paper = new T.MeshStandardMaterial({ roughness: .8, flatShading: true })
  const each = 70
  shapes.forEach((shape, k) => {
    const heap = new T.InstancedMesh(shape, paper, each)
    for (let i = 0; i < each; i++) {
      // Most of it has been kicked against the two walls.
      const edge = r() < .65, side = r() < .6
      const x = edge ? (side ? LEFT + .04 + r() ** 2 * .3 : RIGHT - .08 - r() ** 2 * .18) : LEFT + .1 + r() * 1.9
      const size = .008 + r() ** 3 * .028
      at.position.set(x, size * .28, -.15 - r() * 3.6)
      at.rotation.set((r() - .5) * .4, r() * 6.3, (r() - .5) * .4)
      at.scale.setScalar(size)
      at.updateMatrix()
      heap.setMatrixAt(i, at.matrix)
      heap.setColorAt(i, tone.set(['#8a8672', '#55503f', '#3a3426', '#a8a290', '#7a4a2c', '#4a5a34', '#6a6250'][(i + k * 2) % 7]))
    }
    heap.raycast = () => {}
    g.add(heap)
  })
}

// The dark wall: a partition of old upright boards on two battens, patched with tin and a torn bill.
function partition(g: T.Object3D) {
  const r = random(91), woods = [reclaimed(1), reclaimed(5), reclaimed(3)]
  for (let z = -.2; z > -3.9;) {
    const wide = .13 + r() * .11, tall = 1.55 + r() * .55
    const plank = box(g, [LEFT + .016 + r() * .008, tall / 2, z - wide / 2], [.022, tall, wide - .006], woods[Math.floor(r() * 3)])
    plank.rotation.x = (r() - .5) * .012
    for (const y of [.42, 1.36]) rod(g, [LEFT + .044, y + (r() - .5) * .02, z - wide / 2], [LEFT + .05, y, z - wide / 2], .006, aged('#5a3a22'), 6)
    z -= wide
  }
  for (const y of [.42, 1.36]) box(g, [LEFT + .037, y, -2.05], [.014, .065, 3.7], woods[1])
  // Rusty corrugated tin nailed over the worst holes.
  const tin = aged('#6a5440')
  for (const [z, y, w, h, lean] of [[-1.15, .34, .52, .5, .03], [-3.45, 1.15, .44, .62, -.04]]) {
    const sheet = place(g, new T.Group(), LEFT + .052, y, z)
    sheet.rotation.x = lean
    for (let i = 0; i < w / .04; i++) rod(sheet, [0, -h / 2, -w / 2 + i * .04], [0, h / 2 + (i % 3) * .004, -w / 2 + i * .04], .012, tin, 8)
    box(sheet, [-.006, 0, -.02], [.006, h, w], tin)
  }
  // Cords, a coil of twine and two work cloths on nails.
  for (let i = 0; i < 7; i++) {
    const s = random(i + 2900), z = -.8 - s() * 3
    wire(g, [[LEFT + .06, 2.45, z], [LEFT + .1 + s() * .08, 1.6 + s() * .5, z + (s() - .5) * .5], [LEFT + .07, 1.0 + s() * .6, z + (s() - .5) * .8]], .004, '#141008')
  }
  const twine = glossy({ color: '#7a6844' }, .05)
  for (let i = 0; i < 5; i++) place(g, new T.Mesh(new T.TorusGeometry(.09 + i * .004, .006, 6, 28), twine), LEFT + .06 + i * .006, 1.62 - i * .006, -1.7, Math.PI / 2 + (i - 2) * .06)
  for (const [z, tone, seed] of [[-.62, '#565242', 4], [-3.05, '#4a352a', 9]] as const) {
    const cloth = new T.PlaneGeometry(.26, .52, 24, 20), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / .26, down = .5 - at.getY(i) / .52
      // Gathered on the nail, falling into folds that open towards the hem.
      at.setXYZ(i, u * .26 * (.18 + .82 * Math.sqrt(down)), at.getY(i) - .012 * Math.sin(u * 17 + seed) * down, (.008 + .03 * down) * Math.sin(u * 19 + seed + down * 2))
    }
    cloth.computeVertexNormals()
    place(g, new T.Mesh(cloth, new T.MeshStandardMaterial({ color: tone, roughness: .96, side: T.DoubleSide })), LEFT + .1, 1.3, z, Math.PI / 2)
    rod(g, [LEFT + .03, 1.56, z], [LEFT + .11, 1.57, z], .006, aged('#4a3a2c'), 6)
  }
}

// A bamboo ladder leaning on the partition, its rungs lashed with cord.
function ladder(g: T.Object3D) {
  const bamboo = glossy({ color: '#8a6a38' }, .25), node = glossy({ color: '#4a3418' }, .2), cord = glossy({ color: '#2c2418' }, .05)
  for (const z of [-2.55, -2.95]) {
    rod(g, [-.98, 0, z], [-1.38, 2.2, z], .026, bamboo, 12)
    for (let y = .16; y < 2.1; y += .37) rod(g, [-.98 - .4 * y / 2.2, y, z], [-.98 - .4 * (y + .014) / 2.2, y + .014, z], .03, node, 12)
  }
  for (let i = 1; i < 7; i++) {
    const y = i * .31, x = -.98 - .4 * y / 2.2
    rod(g, [x, y, -2.5], [x, y, -3.0], .017, bamboo, 10)
    for (const z of [-2.55, -2.95]) for (const e of [-.01, .012]) place(g, new T.Mesh(new T.TorusGeometry(.029, .004, 5, 14), cord), x, y + e, z).rotation.x = Math.PI / 2
  }
}

export function packingRoom(g: T.Group) {
  const floor = concreteFloor()
  floor.color.set('#5c554a')
  floor.roughness = .3
  const long = -FAR + .8, mid = FAR / 2 + .3
  box(g, [(LEFT + RIGHT) / 2, -.05, mid], [RIGHT - LEFT + .2, .1, long], floor)
  box(g, [RIGHT + .06, 1.3, mid], [.12, 2.6, long], limewash(long, '#aaa595', 36))
  box(g, [LEFT - .06, 1.3, mid], [.12, 2.6, long], limewash(long, '#2e271d', 37))
  box(g, [(LEFT + RIGHT) / 2, 1.3, FAR - .06], [RIGHT - LEFT + .24, 2.6, .12], limewash(RIGHT - LEFT + .24, '#77756a', 38))
  box(g, [(LEFT + RIGHT) / 2, 2.62, mid], [RIGHT - LEFT + .2, .06, long], plaster('#1c1a14', 39, 2))
  place(g, door(.66, 1.82, '#4a5248', 361), -.42, 0, FAR + .016)
  partition(g)
  ladder(g)

  // The mat down the middle, a timber box, the basket and the litter.
  const mat = box(g, [-.5, .004, -1.75], [.72, .006, 1.7], matting())
  mat.rotation.y = .03
  box(g, [-1.2, .16, -1.9], [.3, .32, .34], reclaimed(5))
  for (const y of [.03, .29]) box(g, [-1.045, y, -1.9], [.012, .035, .35], reclaimed(1))
  place(g, basket(.2, .3), -1.15, 0, -3.5)
  // A basket on a low box beside each packer's stool, for the finished bags.
  for (const [x, z] of [[-.243, -1.338], [-.043, -2.58]]) {
    box(g, [x, .092, z], [.19, .18, .19], reclaimed(1))
    place(g, basket(.11, .17), x, .184, z)
  }
  litter(g)

  // A pale pipe down the right wall on saddles, and the old cable along it.
  const pipe = glossy({ color: '#b4b0a0' }, .25)
  rod(g, [.65, 0, -3.35], [.65, 2.6, -3.35], .032, pipe, 14)
  for (const y of [.4, 1.3, 2.2]) {
    rod(g, [.65, y - .012, -3.35], [.65, y + .012, -3.35], .037, aged('#5a4a38'), 14)
    box(g, [.688, y, -3.35], [.02, .024, .11], aged('#5a4a38'))
  }
  rod(g, [RIGHT - .006, 1.04, -1.22], [RIGHT - .006, .95, -3.3], .005, '#4a3a2a', 6)

  // Cartons stacked at the far end, taped and scuffed, with a red bag on top.
  const r = random(377), cards = ['#9a7a4a', '#b09068', '#7a6040'].map((tone, i) => {
    const side = cartonFace(tone, 371 + i, false)
    return [side, side, side, side, cartonFace(tone, 371 + i, true), side]
  })
  for (let i = 0; i < 9; i++) {
    const carton = box(g, [.22 + (i % 3) * .16 + (r() - .5) * .02, .13 + Math.floor(i / 3) * .262, -3.9 - r() * .12 - (i % 3) * .05], [.15 + r() * .012, .258, .3], '#9a7a4a')
    ;(carton as T.Mesh).material = cards[(i + Math.floor(i / 3)) % 3]
    carton.rotation.y = (r() - .5) * .2
  }
  bag(g, .3, .79, -3.9, .12, .24, '#8d2f2a', 77)

  // The bare bulb at the far end in its bakelite holder.
  wire(g, [[.05, 2.6, -3.55], [.065, 2.2, -3.55], [.05, 1.86, -3.55]], .004, '#17130e')
  rod(g, [.05, 1.815, -3.55], [.05, 1.875, -3.55], .022, glossy({ color: '#231810' }, .3), 14)
  place(g, new T.Mesh(new T.SphereGeometry(.036, 18, 14), glow('#ffd58a', 3.5)), .05, 1.78, -3.55).scale.y = 1.2
}
