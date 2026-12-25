import * as T from 'three'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { braided } from './stall-details'

// The soldering kit in front of the open set, in the stall's frame: the iron at rest in its spring stand,
// a damp sponge in a tin, a reel of solder and the scraps the work leaves. All of it is inferred from the
// trade, not recorded. The bench top is at y .845 and the newspaper lies about 3 mm over it.
const bench = .8457, paper = .848
// Where the stand is: the middle of its base plate. The iron lies along +X through the spring.
const standX = 3.13, standZ = -4.73, axisY = .878

const tin = () => new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })

// A strip painted top to bottom, for parts turned about their length. Stops run from the far end to the near.
function banded(stops: string[], speck: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(16, 128, c => {
    const fall = c.createLinearGradient(0, 0, 0, 128)
    stops.forEach((tone, i) => fall.addColorStop(i / (stops.length - 1), tone))
    c.fillStyle = fall
    c.fillRect(0, 0, 16, 128)
    c.fillStyle = speck
    for (let i = 0; i < 70; i++) c.fillRect(r() * 16, r() * 128, 1 + r() * 2, 1 + r() * 5)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return map
}

function shade(g: T.Group, x: number, y: number, z: number, w: number, d: number) {
  const patch = contactShadow(w, d, 0)
  patch.position.set(x, y, z)
  g.add(patch)
}

// The iron lies on a slope: its barrel bears on the bottom turn of the spring's mouth and the fat of the
// handle on the paper, so the bit hangs clear inside the coil. Built along +Y from the tip, then laid over.
function iron(g: T.Group, metal: T.Material) {
  const mouthX = standX + .055, mouthY = axisY - .0195 + .0018 + .0055, slope = -.0324
  const tipX = mouthX - .113, tipY = mouthY - .113 * slope
  const piece = new T.Group()
  piece.position.set(tipX, tipY, standZ)
  piece.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(1, slope, 0).normalize())
  g.add(piece)
  // Copper bit: the working end kept bright with solder, the shank burnt black.
  const point = new T.Mesh(new T.CylinderGeometry(.0024, .0005, .012, 10), metal)
  point.position.y = .006
  piece.add(point)
  const bead = new T.Mesh(new T.SphereGeometry(.0016, 8, 6), metal)
  bead.position.set(.0009, .0045, .0006)
  bead.scale.y = 1.6
  piece.add(bead)
  rod(piece, [0, .012, 0], [0, .052, 0], .0024, new T.MeshStandardMaterial({ color: '#4a3226', roughness: .75, metalness: .4 }), 10)
  // Element barrel, heat-coloured from grey scale at the bit through blue and straw to clean steel.
  const barrel = new T.MeshStandardMaterial({ map: banded(['#a9aca4', '#a9aca4', '#b49a58', '#7a5670', '#3f4c6c', '#5b5650', '#4a4640'], '#2a262240', 71), roughness: .42, metalness: .75 })
  rod(piece, [0, .05, 0], [0, .135, 0], .0055, barrel, 16)
  rod(piece, [0, .048, 0], [0, .053, 0], .0062, '#4a4640', 16)
  // The screw that grips the bit, and the vents at the cool end.
  rod(piece, [0, .0505, .005], [0, .0505, .0085], .0016, metal, 6)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .4
    box(piece, [Math.cos(a) * .0052, .122, Math.sin(a) * .0052], [.002, .0045, .002], '#0e0c0a').rotation.y = -a
  }
  // Guard disc, ferrule and the turned handle, darkened where the heat reaches it.
  rod(piece, [0, .135, 0], [0, .1372, 0], .0125, metal, 20)
  rod(piece, [0, .1372, 0], [0, .151, 0], .0072, '#1c1a16', 14)
  const turned = [[.0072, .148], [.0122, .15], [.0126, .156], [.0106, .161], [.0116, .176], [.0138, .2], [.0145, .215], [.0132, .231], [.0095, .2395], [.0045, .241]]
  const grip = new T.Mesh(new T.LatheGeometry(turned.map(([wide, along]) => new T.Vector2(wide, along)), 20),
    new T.MeshStandardMaterial({ map: banded(['#4a1c12', '#6e2618', '#7a2a1c', '#74281a', '#5e2216', '#2c1712', '#1a1210'], '#d8c8a030', 29), roughness: .48 }))
  piece.add(grip)
  rod(piece, [0, .24, 0], [0, .262, 0], .0046, '#141210', 10)
  // Where the butt of the handle ends in the stall's frame, for the lead.
  return [tipX + .262, tipY + .262 * slope, standZ] as XYZ
}

// One length of sprung wire: up from the plate, a dozen widening turns and down to the plate again.
function stand(g: T.Group, metal: T.Material) {
  const points: T.Vector3[] = [new T.Vector3(standX - .058, .855, standZ), new T.Vector3(standX - .057, .859, standZ)]
  const turns = 12, steps = 14
  for (let k = 0; k <= turns * steps; k++) {
    const t = k / (turns * steps), a = Math.PI + t * turns * Math.PI * 2, wide = .017 + t * .0025
    points.push(new T.Vector3(standX - .055 + t * .11, axisY + Math.cos(a) * wide, standZ + Math.sin(a) * wide))
  }
  points.push(new T.Vector3(standX + .057, .859, standZ), new T.Vector3(standX + .058, .855, standZ))
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, .0018, 6), metal))
  // Pressed plate with turned-down edges, its paint cooked off; a screw and washer hold each end of the spring.
  const plate = aged('#3f3c36')
  box(g, [standX, paper + .0065, standZ], [.13, .003, .058], plate)
  for (const s of [-1, 1]) {
    box(g, [standX, paper + .004, standZ + s * .0282], [.13, .008, .0016], plate)
    box(g, [standX + s * .0642, paper + .004, standZ], [.0016, .008, .058], plate)
    rod(g, [standX + s * .058, paper + .008, standZ], [standX + s * .058, paper + .0088, standZ], .0052, metal, 10)
    rod(g, [standX + s * .058, paper + .0088, standZ + .0035], [standX + s * .058, paper + .0102, standZ + .0035], .003, metal, 8)
  }
  shade(g, standX, paper + .0006, standZ, .2, .1)
}

// A cut of cellulose sponge, swollen with water in a shallow tin and blackened where the bit is wiped.
function sponge(g: T.Group, x: number, z: number) {
  const pan = aged('#55564e'), r = random(2203)
  box(g, [x, bench + .0008, z], [.074, .0016, .056], pan)
  for (const s of [-1, 1]) {
    box(g, [x, bench + .005, z + s * .0274], [.074, .01, .0012], pan)
    box(g, [x + s * .0364, bench + .005, z], [.0012, .01, .056], pan)
  }
  const map = canvasMap(128, 96, c => {
    c.fillStyle = '#b3963c'
    c.fillRect(0, 0, 128, 96)
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 4 ? `rgba(70,52,16,${.25 + r() * .45})` : 'rgba(226,202,120,.4)'
      c.beginPath(); c.ellipse(r() * 128, r() * 96, .6 + r() * r() * 3.2, .6 + r() * r() * 2.4, r() * 3, 0, 7); c.fill()
    }
    // Wiping strokes, burnt brown with grey beads of solder left in them.
    for (let i = 0; i < 9; i++) {
      const y = 30 + r() * 36, x0 = 22 + r() * 30
      c.strokeStyle = `rgba(30,20,10,${.35 + r() * .4})`
      c.lineWidth = 2 + r() * 5
      c.beginPath(); c.moveTo(x0, y); c.quadraticCurveTo(x0 + 30, y + (r() - .5) * 16, x0 + 44 + r() * 34, y + (r() - .5) * 10); c.stroke()
    }
    c.fillStyle = '#b9bcb4'
    for (let i = 0; i < 16; i++) c.fillRect(30 + r() * 70, 28 + r() * 40, 1.5, 1.5)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const body = new T.BoxGeometry(.066, .014, .048, 8, 1, 6), at = body.attributes.position
  for (let i = 0; i < at.count; i++) {
    if (at.getY(i) < 0) continue
    const u = at.getX(i) / .033, v = at.getZ(i) / .024
    // Domed by the water in it, dipped where the bit is drawn across, and pulled in at the cut edges.
    at.setY(i, .007 + .0028 * (1 - u * u) * (1 - v * v) - .0022 * Math.exp(-((u + .05) ** 2 * 3 + v * v * 14)) + .0005 * Math.sin(u * 9 + v * 13))
    at.setX(i, at.getX(i) * (1 - .04 * v * v))
  }
  body.computeVertexNormals()
  const block = new T.Mesh(body, new T.MeshStandardMaterial({ map, roughness: .62 }))
  block.position.set(x, bench + .0086, z)
  block.rotation.y = .05
  g.add(block)
  shade(g, x, bench + .0003, z, .11, .085)
}

// Solder on a card reel with a few turns left, the free end drawn off toward the stand.
function reel(g: T.Group, metal: T.Material, x: number, z: number) {
  const card = new T.MeshStandardMaterial({ color: '#2c4a5a', roughness: .8 })
  for (const y of [bench, bench + .029]) rod(g, [x, y, z], [x, y + .003, z], .026, card, 28)
  rod(g, [x, bench + .032, z], [x, bench + .0324, z], .0075, '#0f0d0b', 14)
  const winding = canvasMap(8, 64, c => {
    for (let y = 0; y < 64; y++) { c.fillStyle = y % 4 < 2 ? '#c9ccc4' : y % 4 === 2 ? '#8e918a' : '#5c5e58'; c.fillRect(0, y, 8, 1) }
  })
  winding.wrapS = winding.wrapT = T.ClampToEdgeWrapping
  rod(g, [x, bench + .003, z], [x, bench + .029, z], .0185, new T.MeshStandardMaterial({ map: winding, roughness: .34, metalness: .8 }), 28)
  wire(g, [[x + .0185, bench + .018, z + .002], [x + .034, bench + .009, z + .012], [x + .052, bench + .0014, z + .022], [x + .085, bench + .0012, z + .026], [x + .118, bench + .0012, z + .014]], .0008, metal)
  shade(g, x, bench + .0003, z, .085, .085)
}

// What the work leaves round the set: beads and splashes of solder, snipped component leads, rosin spots
// and the scorches where the hot bit has touched the paper.
function scraps(g: T.Group, metal: T.Material) {
  const r = random(5519)
  const dull = new T.MeshStandardMaterial({ color: '#8b8d86', roughness: .55, metalness: .7 })
  const copper = new T.MeshStandardMaterial({ color: '#b98a4e', roughness: .4, metalness: .8 })
  const rosin = new T.MeshStandardMaterial({ color: '#a86a1e', roughness: .25, transparent: true, opacity: .8 })
  const burn = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    map: canvasMap(64, 64, c => {
      const ring = c.createRadialGradient(32, 32, 2, 32, 32, 30)
      ring.addColorStop(0, 'rgba(14,8,4,.9)'); ring.addColorStop(.45, 'rgba(60,32,10,.7)'); ring.addColorStop(.8, 'rgba(120,78,30,.3)'); ring.addColorStop(1, 'rgba(120,78,30,0)')
      c.fillStyle = ring
      c.fillRect(0, 0, 64, 64)
    }) })
  const bead = new T.SphereGeometry(1, 9, 6), disc = new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2)
  // The clear working patch of paper between the stand and the open back of the set, which stands askew.
  const spot = (): [number, number] | undefined => {
    const x = 3.08 + r() * .48, edge = -4.965 + (x - 3.037) * .307 + .018, z = edge + r() * (-4.772 - edge)
    // Not on the raised fold of the paper.
    return Math.abs(x - 3.36 + (z + 4.9) * .06) < .04 ? undefined : [x, z]
  }
  const drop = (x: number, y: number, z: number, wide: number, finish: T.Material) => {
    const blob = new T.Mesh(bead, finish)
    blob.position.set(x, y + wide * .22, z)
    blob.scale.set(wide * (.8 + r() * .5), wide * (.32 + r() * .3), wide * (.8 + r() * .5))
    blob.rotation.y = r() * 3
    g.add(blob)
  }
  for (let i = 0; i < 44; i++) {
    const at = spot(), wide = .0007 + r() * r() * .0024
    if (!at) continue
    if (i % 3 === 2) {
      // A clipped lead, a few with the bend that went through the board.
      const a = r() * 6.3, long = .004 + r() * .008, [x, z] = at, y = paper + .0005
      const end: XYZ = [x + Math.cos(a) * long, y, z + Math.sin(a) * long]
      rod(g, [x, y, z], end, .0004, i % 2 ? metal : copper, 5)
      if (i % 4 === 0) rod(g, end, [end[0] + Math.cos(a + 1.3) * .0025, y + .0012, end[2] + Math.sin(a + 1.3) * .0025], .0004, metal, 5)
    } else drop(at[0], paper, at[1], wide, i % 5 ? metal : dull)
  }
  // Splashes thrown off the bit lie thickest by the stand, some on its plate and some past the paper.
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.3, far = .012 + r() * .05, x = standX - .055 + Math.cos(a) * far * 1.6, z = standZ + Math.sin(a) * far
    const onPlate = Math.abs(x - standX) < .062 && Math.abs(z - standZ) < .026
    if (!onPlate && x < 3.07) continue
    drop(x, onPlate ? paper + .008 : paper, z, .0006 + r() * .0016, i % 4 ? metal : dull)
  }
  for (const [x, z] of [[2.975, -4.705], [2.958, -4.687], [3.022, -4.712], [2.9, -4.676], [3.03, -4.69], [2.945, -4.757]]) drop(x, bench, z, .0008 + r() * .0016, dull)
  for (const [x, z, wide] of [[3.19, -4.8, .003], [3.262, -4.792, .0022], [3.445, -4.795, .0026], [3.142, -4.845, .0018]]) {
    const spotted = new T.Mesh(bead, rosin)
    spotted.position.set(x, paper, z)
    spotted.scale.set(wide, wide * .2, wide * .8)
    g.add(spotted)
  }
  for (const [x, z, wide, long] of [[3.232, -4.782, .006, .011], [3.118, -4.79, .004, .005], [3.425, -4.815, .0045, .009], [3.215, -4.838, .003, .004], [3.3, -4.86, .005, .006]]) {
    const mark = new T.Mesh(disc, burn)
    mark.position.set(x, paper + .0005, z)
    mark.scale.set(long, 1, wide)
    mark.rotation.y = r() * 3
    g.add(mark)
  }
  // An offcut of solder, bent as it came off the reel.
  wire(g, [[3.47, paper + .0008, -4.782], [3.482, paper + .0008, -4.789], [3.49, paper + .003, -4.78], [3.503, paper + .0008, -4.774], [3.515, paper + .0008, -4.781]], .0008, metal)
}

export function solderingKit(g: T.Group) {
  const metal = tin()
  stand(g, metal)
  const butt = iron(g, metal)
  shade(g, butt[0] - .05, paper + .0006, standZ, .1, .05)
  // Cotton-braided lead: across the paper, over the front of the bench between the drawers and back up
  // behind them. Where it plugs in is out of sight and not modelled.
  const cloth = braided().clone()
  cloth.repeat.set(46, 1)
  cloth.needsUpdate = true
  const [x, y, z] = butt
  wire(g, [[x, y, z], [x + .034, paper + .0068, z + .007], [x + .05, paper + .0068, z + .03], [x + .036, paper + .0068, z + .058], [x + .018, paper + .0036, z + .084],
    [x + .013, .8492, z + .097], [x + .011, .8458, z + .1068], [x + .01, .838, z + .1102], [x + .011, .79, z + .111], [x + .015, .7, z + .108],
    [x + .018, .632, z + .092], [x + .012, .612, z + .04], [x + .008, .655, z - .05], [x + .04, .752, z - .15]],
  .0036, new T.MeshStandardMaterial({ color: '#8f8676', map: cloth, roughness: .88 }))
  sponge(g, 2.93, -4.72)
  reel(g, metal, 2.99, -4.67)
  scraps(g, metal)
}
