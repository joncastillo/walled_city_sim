import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Roof drainage fittings, in metres: the open head of a vent stack, the straps and repairs on its pipe and the grated
// outlet in a roof floor. The pipe fittings carry their wear on the -z side, where someone behind the pipe sees it.

function ring(g: T.Group, radius: number, tube: number, y: number, finish: T.Material) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 28), finish)
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = y
  g.add(mesh)
}

function block(g: T.Group, size: [number, number, number], at: [number, number, number], finish: T.Material) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), finish)
  mesh.position.set(...at)
  g.add(mesh)
}

// A painted canvas, made once and shared.
function painted(width: number, height: number, paint: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  let map: T.CanvasTexture | undefined
  return () => {
    if (map) return map
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!, random(seed))
    map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    return map
  }
}

// A wash laid just proud of a surface: rust, lime and droppings.
const film = (map: T.Texture) => new T.MeshStandardMaterial({
  map, transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2,
})

// Rust bleeding down from the joint above, and bird lime over it. The middle of the picture is the pipe's -z side.
const runs = painted(256, 512, (c, r) => {
  const streak = (x: number, y: number, wide: number, long: number, colour: string, strength: number) => {
    const fade = c.createLinearGradient(0, y, 0, y + long)
    fade.addColorStop(0, `rgba(${colour},${strength})`)
    fade.addColorStop(1, `rgba(${colour},0)`)
    c.fillStyle = fade
    for (let down = 0; down < long; down += 6)
      c.fillRect(x + Math.sin(down * .045 + x) * 2, y + down, wide * (1 - down / long * .6), 6)
  }
  for (let i = 0; i < 70; i++) streak(r() * 256, r() * 40, 2 + r() * 8, 60 + r() ** 2 * 440, i % 3 ? '112,58,28' : '60,32,20', .25 + r() * .4)
  for (let i = 0; i < 9; i++) streak(92 + r() * 70, r() * 70, 2 + r() * 5, 40 + r() * 190, '208,204,188', .5 + r() * .35)
  for (let i = 0; i < 500; i++) {
    c.fillStyle = i % 4 ? 'rgba(92,44,22,.55)' : 'rgba(176,112,58,.45)'
    c.fillRect(r() * 256, r() ** 2 * 512, 1 + r() * 3, 1 + r() * 3)
  }
}, 53)

export function pipeRuns(radius: number, height: number) {
  // The same sixteen flats as the pipe under it (components/plumbing/downpipe).
  return new T.Mesh(new T.CylinderGeometry(radius + .0009, radius + .0009, height, 16, 1, true), film(runs()))
}

// The mouth of a cast iron soil vent: a socket leaded on to the pipe's end and a wire balloon guard against nesting
// birds. The origin is the pipe's cut end, on its axis. radius is the pipe's.
export function ventHead(radius: number) {
  const g = new T.Group(), iron = aged('#4c4038'), rust = aged('#7a4426')
  const lead = new T.MeshStandardMaterial({ color: '#6d6e6a', roughness: .6, metalness: .45 })
  const lime = new T.MeshStandardMaterial({ color: '#c9c6b6', roughness: .9 })
  const socket = radius * 1.24
  // Up the outside, over the beaded lip and down inside to the throat, so the casting shows its thickness.
  const profile = [[radius, -.09], [socket, -.084], [socket + .005, -.074], [socket, -.064], [socket, .026],
    [socket + .006, .033], [socket + .006, .043], [socket, .049], [socket - .008, .045], [radius * .97, .024], [radius * .93, .001]]
  const casting = new T.LatheGeometry(profile.map(([out, y]) => new T.Vector2(out, y)), 28)
  const uv = casting.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * .5)
  g.add(new T.Mesh(casting, iron))
  ring(g, radius + .004, .0055, -.089, lead)
  const throat = new T.Mesh(new T.CircleGeometry(radius * .94, 24), new T.MeshBasicMaterial({ color: '#0b0908' }))
  throat.rotation.x = -Math.PI / 2
  throat.position.y = .0015
  g.add(throat)
  // Tie wire wound round the neck, its ends twisted together.
  for (const y of [-.012, -.006, .001]) ring(g, socket + .0012, .0017, y, rust)
  wire(g, [[-.012, -.005, -socket - .002], [-.018, -.012, -socket - .016], [-.012, -.03, -socket - .012], [-.02, -.044, -socket - .014]], .0017, rust)
  // Eight bent wires from inside the mouth to a tied crown, held by two hoops; one has sprung loose.
  const loose = 5
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a)
    const at = (out: number, y: number): [number, number, number] => [c * out, y, s * out]
    const end = i === loose ? [at(socket * 1.06, .128), at(socket * .9, .158)] : [at(socket * .78, .134), at(.005, .157)]
    wire(g, [at(socket - .007, .038), at(socket * 1.14, .084), ...end], .0028, rust)
  }
  ring(g, socket * 1.14, .0026, .084, rust)
  ring(g, socket * .78, .0023, .134, rust)
  rod(g, [0, .15, 0], [0, .166, 0], .009, iron, 10)
  // What the guard has caught: two dry straws and a pigeon's feather.
  const straw = new T.MeshStandardMaterial({ color: '#8d7747', roughness: .95 })
  rod(g, [-.1, .07, -.035], [.02, .095, -.095], .0018, straw, 5)
  rod(g, [-.055, .112, -.085], [-.005, .066, -.102], .0014, straw, 5)
  const vane = new T.Shape()
  vane.moveTo(0, 0)
  vane.quadraticCurveTo(.018, .02, .004, .07)
  vane.quadraticCurveTo(-.012, .034, 0, 0)
  const feather = new T.Mesh(new T.ShapeGeometry(vane, 6), new T.MeshStandardMaterial({ color: '#9b9a94', roughness: .9, side: T.DoubleSide }))
  feather.position.set(.03, .06, -socket * 1.14 - .004)
  feather.rotation.set(.2, .15, -1.1)
  g.add(feather)
  // Lime on the lip where birds sit.
  for (const [a, out, size] of [[4.4, socket + .001, .011], [4.75, socket + .003, .007], [5.6, socket, .008], [3.5, socket + .002, .005]]) {
    const spot = new T.Mesh(new T.SphereGeometry(size, 10, 6), lime)
    spot.scale.y = .25
    spot.position.set(Math.cos(a) * out, .049, Math.sin(a) * out)
    g.add(spot)
  }
  return g
}

// The two halves of an iron clamp round a pipe, drawn up by a bolt through their ears at the front (+z).
function clamp(g: T.Group, radius: number, finish: T.Material) {
  const band = new T.Mesh(new T.CylinderGeometry(radius + .004, radius + .004, .03, 24, 1, true), finish)
  g.add(band)
  for (const y of [-.015, .015]) ring(g, radius + .004, .0022, y, finish)
  const bolt = aged('#4a3a30')
  for (const s of [-1, 1]) block(g, [.005, .028, .022], [s * .006, 0, radius + .013], finish)
  rod(g, [-.017, 0, radius + .016], [.017, 0, radius + .016], .0035, bolt, 8)
  for (const s of [-1, 1]) rod(g, [s * .009, 0, radius + .016], [s * .014, 0, radius + .016], .007, bolt, 6)
}

// A clamp with two flat tails back to a wall `back` metres behind (-z), each turned out and screwed to it.
export function pipeBand(radius: number, back: number) {
  const g = new T.Group(), rust = aged('#6b4128'), head = aged('#4a3a30')
  clamp(g, radius, rust)
  for (const s of [-1, 1]) {
    block(g, [.006, .026, back], [s * (radius + .006), 0, -back / 2], rust)
    block(g, [.026, .03, .005], [s * (radius + .019), 0, -back + .0025], rust)
    rod(g, [s * (radius + .021), 0, -back + .004], [s * (radius + .021), 0, -back + .011], .006, head, 8)
  }
  return g
}

const footStain = painted(128, 128, (c, r) => {
  for (let i = 0; i < 70; i++) {
    const x = 64 + (r() - .5) * 70, y = 64 + (r() - .5) * 80, size = 5 + r() * 20
    const blot = c.createRadialGradient(x, y, 0, x, y, size)
    blot.addColorStop(0, i % 3 ? 'rgba(108,56,26,.3)' : 'rgba(52,32,20,.3)')
    blot.addColorStop(1, 'rgba(108,56,26,0)')
    c.fillStyle = blot
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
}, 61)

// A clamp holding a pipe down to a ledge behind it (-z) that lies `drop` below the clamp: each tail runs back, steps
// down on to the ledge and is screwed there into a dab of mortar. The ledge should start within radius + .012.
export function pipeStay(radius: number, drop: number) {
  const g = new T.Group(), rust = aged('#6b4128'), head = aged('#4a3a30')
  const mortar = new T.MeshStandardMaterial({ color: '#8b877c', roughness: .95 })
  clamp(g, radius, rust)
  const bend = radius + .012, foot = .064
  for (const s of [-1, 1]) {
    const x = s * (radius + .007)
    block(g, [.022, .005, bend], [x, 0, -bend / 2], rust)
    block(g, [.022, drop, .005], [x, -drop / 2, -bend], rust)
    block(g, [.022, .005, foot], [x, -drop + .0035, -bend - foot / 2], rust)
    const dab = new T.Mesh(new T.SphereGeometry(.019, 12, 8), mortar)
    dab.scale.set(1, .2, 1.35)
    dab.position.set(x, -drop + .002, -bend - foot + .02)
    g.add(dab)
    rod(g, [x, -drop + .004, -bend - foot + .018], [x, -drop + .013, -bend - foot + .018], .0065, head, 6)
  }
  const stain = new T.Mesh(new T.PlaneGeometry(radius * 2.7, .12), film(footStain()))
  stain.rotation.x = -Math.PI / 2
  stain.position.set(0, -drop + .0008, -bend - foot / 2 - .024)
  g.add(stain)
  return g
}

// Sacking soaked in tar: the threads of the weave stand out where the tar has worn thin.
const sacking = painted(256, 128, (c, r) => {
  c.fillStyle = '#201c18'
  c.fillRect(0, 0, 256, 128)
  for (let x = 0; x < 256; x += 5) for (let y = 0; y < 128; y += 5) {
    const tone = 34 + r() * 40 | 0
    c.fillStyle = `rgb(${tone},${tone * .85 | 0},${tone * .68 | 0})`
    if ((x + y) % 10) c.fillRect(x, y + 1, 5, 3)
    else c.fillRect(x + 1, y, 3, 5)
  }
  for (let i = 0; i < 45; i++) {
    c.fillStyle = 'rgba(12,10,9,.75)'
    c.beginPath()
    c.ellipse(r() * 256, r() * 128, 4 + r() * 18, 3 + r() * 12, r() * 3, 0, Math.PI * 2)
    c.fill()
  }
}, 47)

// A split in a pipe stopped with tarred sacking and tied with wire. The origin is on the pipe's axis.
export function tarPatch(radius: number) {
  const g = new T.Group()
  const tar = new T.MeshStandardMaterial({ map: sacking(), bumpMap: sacking(), bumpScale: 1.4, roughness: .42, side: T.DoubleSide })
  const geometry = new T.CylinderGeometry(radius, radius, .13, 28, 10, true)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    // Waves that close on themselves round the pipe, so the wrapping has no crack down its seam.
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(x, z)
    const lump = 1.072 + .033 * Math.sin(3 * a + y * 70) + .018 * Math.sin(7 * a - y * 150)
    const ragged = Math.abs(y) > .064 ? .008 * Math.sin(5 * a + y * 9) + .005 * Math.sin(11 * a + 1) : 0
    at.setXYZ(i, x * lump, y + ragged, z * lump)
  }
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, tar))
  const tie = aged('#77756c')
  for (const y of [-.042, -.031, .036]) ring(g, radius * 1.13, .0022, y, tie)
  const out = radius * 1.14
  wire(g, [[.014, .036, -out], [.022, .03, -out - .012], [.015, .016, -out - .009], [.024, .004, -out - .011]], .0018, tie)
  // Tar that ran in the summer heat and set in beads below the wrapping.
  const drip = new T.MeshStandardMaterial({ color: '#17130f', roughness: .3 })
  for (const [a, long] of [[2.6, .034], [3.35, .019], [3.9, .046], [1.2, .026]]) {
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius
    rod(g, [x, -.058, z], [x, -.062 - long, z], .0028, drip, 6)
    const bead = new T.Mesh(new T.SphereGeometry(.0042, 8, 6), drip)
    bead.position.set(x, -.063 - long, z)
    g.add(bead)
  }
  return g
}

// The silt and damp a blocked outlet leaves on the floor round it, painted once.
function stain() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!, r = random(17)
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2, out = 34 + r() ** 1.6 * 70, size = 6 + r() * 22
    const x = 128 + Math.cos(a) * out, y = 128 + Math.sin(a) * out * .85
    const blot = c.createRadialGradient(x, y, 0, x, y, size)
    blot.addColorStop(0, i % 4 ? 'rgba(14,13,11,.22)' : 'rgba(96,82,58,.2)')
    blot.addColorStop(1, 'rgba(14,13,11,0)')
    c.fillStyle = blot
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// A turned profile of [radius, height] points, listed from the outside inwards so that it faces up. rough jitters
// its radius and height round the circle by that fraction.
function turned(profile: [number, number][], finish: T.Material, rough = 0) {
  const geometry = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 48)
  if (rough) {
    const at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const a = Math.atan2(at.getX(i), at.getZ(i))
      const k = 1 + rough * (Math.sin(a * 3 + 1) * .5 + Math.sin(a * 7 + 4) * .3 + Math.sin(a * 17) * .2)
      at.setXYZ(i, at.getX(i) * k, at.getY(i) * k, at.getZ(i) * k)
    }
    geometry.computeVertexNormals()
  }
  return new T.Mesh(geometry, finish)
}

// A round cast iron outlet grate in a mortar collar, one bar broken, half choked with silt, leaves and litter.
// The origin is on the floor at its centre. radius is the grate's; wall is how far off (+z) the parapet stands,
// where the wet stain stops.
export function roofOutlet(radius = .11, wall = radius * 4) {
  const g = new T.Group(), iron = aged('#584030'), rust = aged('#7a4426'), r = random(29)
  const size = radius * 8, floor = new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2)
  const corner = floor.attributes.position
  for (let i = 0; i < corner.count; i++) if (corner.getZ(i) > wall) {
    corner.setZ(i, wall)
    floor.attributes.uv.setY(i, .5 - wall / size)
  }
  const wet = new T.Mesh(floor, new T.MeshStandardMaterial({
    map: stain(), transparent: true, depthWrite: false, roughness: .38, polygonOffset: true, polygonOffsetFactor: -2,
  }))
  wet.position.y = .0025
  g.add(wet)
  // The patch of mortar the frame was bedded in, feathered out onto the screed.
  g.add(turned([[radius * 1.48, .0008], [radius * 1.34, .0075], [radius * 1.18, .0095], [radius * 1.06, .005]],
    new T.MeshStandardMaterial({ color: '#5d594f', roughness: .92 }), .05))
  const hole = new T.Mesh(new T.CircleGeometry(radius, 32), new T.MeshBasicMaterial({ color: '#070605' }))
  hole.rotation.x = -Math.PI / 2
  hole.position.y = .0055
  g.add(hole)
  // A flat-topped frame with two screws rusted into it.
  const frame = iron.clone()
  frame.side = T.DoubleSide
  g.add(turned([[radius * 1.13, .006], [radius * 1.1, .0145], [radius * .98, .0145], [radius * .94, .006]], frame))
  for (const a of [.6, .6 + Math.PI]) {
    const x = Math.cos(a) * radius * 1.04, z = Math.sin(a) * radius * 1.04
    rod(g, [x, .0145, z], [x, .0172, z], .0065, rust, 10)
    rod(g, [x - .004, .0174, z - .002], [x + .004, .0174, z + .002], .0009, new T.MeshBasicMaterial({ color: '#1a120c' }), 4)
  }
  // Bars cut to the circle, on a single cross rib. One has rusted through and sags into the pipe.
  for (let i = -3; i <= 3; i++) {
    const x = i * radius * .27, half = Math.sqrt(radius * radius - x * x) * .97
    if (i !== 2) rod(g, [x, .011, -half], [x, .011, half], .0055, iron, 8)
    else {
      rod(g, [x, .011, -half], [x - .004, .007, -half * .2], .005, rust, 8)
      rod(g, [x, .011, half], [x, .0105, half * .35], .0055, iron, 8)
    }
  }
  rod(g, [-radius * .97, .0085, 0], [radius * .97, .0085, 0], .005, iron, 8)
  // Silt banked over one side of the grate, lumpy and still damp.
  const heap = new T.SphereGeometry(1, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), grain = heap.attributes.position
  for (let i = 0; i < grain.count; i++) {
    const x = grain.getX(i), z = grain.getZ(i), k = 1 + .22 * Math.sin(x * 9 + z * 4) + .16 * Math.sin(z * 13 - x * 7)
    grain.setXYZ(i, x * k, grain.getY(i) * k, z * k)
  }
  heap.computeVertexNormals()
  const silt = new T.Mesh(heap, new T.MeshStandardMaterial({ color: '#3a3124', roughness: .6 }))
  silt.scale.set(radius * .68, .014, radius * .42)
  silt.position.set(-radius * .42, .008, radius * .66)
  silt.rotation.y = .65
  g.add(silt)
  // Cigarette ends and twigs washed up against the bars.
  const paper = new T.MeshStandardMaterial({ color: '#bdb5a0', roughness: .9 }), filter = new T.MeshStandardMaterial({ color: '#9a6a36', roughness: .9 })
  for (const [x, z, a] of [[.45, -.3, .4], [-.9, .1, 2], [-.2, 1.05, 5.1]]) {
    const c = Math.cos(a) * .012, s = Math.sin(a) * .012, px = x * radius, pz = z * radius
    rod(g, [px - c, .02, pz - s], [px + c * .45, .02, pz + s * .45], .0038, paper, 8)
    rod(g, [px + c * .45, .02, pz + s * .45], [px + c * 1.3, .02, pz + s * 1.3], .004, filter, 8)
  }
  const twig = new T.MeshStandardMaterial({ color: '#453524', roughness: .95 })
  wire(g, [[-radius * 1.1, .012, radius * .1], [-radius * .5, .019, radius * .38], [radius * .05, .019, radius * .34], [radius * .5, .017, radius * .62]], .0022, twig)
  wire(g, [[-radius * .5, .019, radius * .38], [-radius * .3, .02, radius * .12]], .0014, twig)
  const litter = ['#6e5a32', '#87713c', '#4f4a2a', '#7b7566', '#5d4128'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, side: T.DoubleSide }))
  const leaf = new T.Shape()
  leaf.moveTo(-.026, 0)
  leaf.quadraticCurveTo(-.004, .017, .03, 0)
  leaf.quadraticCurveTo(-.002, -.013, -.026, 0)
  const blade = new T.ShapeGeometry(leaf, 5), curl = blade.attributes.position
  // Dry leaves cup as they shrink.
  for (let i = 0; i < curl.count; i++) curl.setZ(i, curl.getX(i) ** 2 * 7 + curl.getY(i) ** 2 * 14)
  blade.computeVertexNormals()
  for (let i = 0; i < 26; i++) {
    const a = 2.2 + (r() - .5) * (i % 4 ? 2.1 : 6), out = radius * (.55 + r() * .75)
    const mesh = new T.Mesh(blade, litter[i % 5])
    mesh.position.set(Math.cos(a) * out, .018 + r() * .007, Math.sin(a) * out)
    mesh.rotation.set(-Math.PI / 2 + (r() - .5) * .35, (r() - .5) * .35, r() * 6.3)
    mesh.scale.setScalar(.6 + r() * .7)
    g.add(mesh)
  }
  return g
}
