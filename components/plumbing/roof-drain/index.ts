import * as T from 'three'
import { random, rod, wire } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Roof drainage fittings, in metres: the open head of a vent stack and the grated outlet in a roof floor.

function ring(g: T.Group, radius: number, tube: number, y: number, finish: T.Material) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 28), finish)
  mesh.rotation.x = Math.PI / 2
  mesh.position.y = y
  g.add(mesh)
}

function sleeve(g: T.Group, radius: number, height: number, y: number, finish: T.Material) {
  const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, height, 24, 1, true), finish)
  mesh.position.y = y
  g.add(mesh)
}

// The mouth of a cast iron soil vent: a socket over the pipe's end and a wire balloon guard against nesting birds.
// The origin is the pipe's cut end, on its axis. radius is the pipe's.
export function ventHead(radius: number) {
  const g = new T.Group(), iron = aged('#4c4038'), rust = aged('#7a4426')
  const socket = radius * 1.24
  const shell = iron.clone()
  shell.side = T.DoubleSide
  sleeve(g, socket, .12, -.025, shell)
  ring(g, socket, .006, .035, rust)
  ring(g, socket, .004, -.082, iron)
  const throat = new T.Mesh(new T.CircleGeometry(radius * .96, 24), new T.MeshBasicMaterial({ color: '#0b0908' }))
  throat.rotation.x = -Math.PI / 2
  throat.position.y = .003
  g.add(throat)
  // Six bent wires from the lip to a tied crown; one has sprung loose.
  const loose = 4, reach = socket * .97
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a)
    const at = (out: number, y: number): [number, number, number] => [c * out, y, s * out]
    const crown = i === loose ? at(socket * .72, .15) : at(.006, .142)
    wire(g, [at(reach, .025), at(reach * 1.12, .072), at(reach * .82, .122), crown], .0032, rust)
  }
  ring(g, reach * 1.09, .0028, .074, rust)
  rod(g, [0, .136, 0], [0, .152, 0], .011, iron, 10)
  return g
}

// An iron band round a pipe with two bolted lugs and flat tails back to a wall `back` metres behind (-z).
export function pipeBand(radius: number, back: number) {
  const g = new T.Group(), rust = aged('#6b4128')
  sleeve(g, radius + .004, .032, 0, rust)
  for (const s of [-1, 1]) {
    const tail = new T.Mesh(new T.BoxGeometry(.008, .026, back), rust)
    tail.position.set(s * (radius + .009), 0, -back / 2)
    g.add(tail)
    rod(g, [s * (radius + .001), 0, .012], [s * (radius + .024), 0, .012], .006, aged('#4a3a30'), 8)
  }
  return g
}

// A split in a pipe stopped with tarred sacking and tied with wire. The origin is on the pipe's axis.
export function tarPatch(radius: number) {
  const g = new T.Group(), r = random(41)
  const geometry = new T.CylinderGeometry(radius, radius, .13, 28, 8, true)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const lump = 1.045 + r() * .09
    const ragged = Math.abs(at.getY(i)) > .06 ? (r() - .5) * .022 : 0
    at.setXYZ(i, at.getX(i) * lump, at.getY(i) + ragged, at.getZ(i) * lump)
  }
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#2b2620', roughness: .5, side: T.DoubleSide })))
  for (const y of [-.042, -.03, .036]) ring(g, radius * 1.14, .0022, y, aged('#77756c'))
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
