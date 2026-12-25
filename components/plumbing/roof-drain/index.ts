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

// A round cast iron outlet grate set in a mortar dishing, half choked with leaves and litter.
// The origin is on the floor at its centre. radius is the grate's.
export function roofOutlet(radius = .11) {
  const g = new T.Group(), iron = aged('#584030'), r = random(29)
  const wet = new T.Mesh(new T.PlaneGeometry(radius * 8, radius * 8), new T.MeshStandardMaterial({
    map: stain(), transparent: true, depthWrite: false, roughness: .38, polygonOffset: true, polygonOffsetFactor: -2,
  }))
  wet.rotation.x = -Math.PI / 2
  wet.position.y = .0025
  g.add(wet)
  const lip = new T.Mesh(new T.RingGeometry(radius * 1.02, radius * 1.34, 36), new T.MeshStandardMaterial({ color: '#4d4a43', roughness: .9 }))
  lip.rotation.x = -Math.PI / 2
  lip.position.y = .004
  g.add(lip)
  const hole = new T.Mesh(new T.CircleGeometry(radius, 32), new T.MeshBasicMaterial({ color: '#070605' }))
  hole.rotation.x = -Math.PI / 2
  hole.position.y = .0055
  g.add(hole)
  ring(g, radius, .009, .009, iron)
  // Bars cut to the circle, on a single cross rib.
  for (let i = -3; i <= 3; i++) {
    const x = i * radius * .27, half = Math.sqrt(radius * radius - x * x)
    rod(g, [x, .011, -half], [x, .011, half], .0055, iron, 8)
  }
  rod(g, [-radius, .0085, 0], [radius, .0085, 0], .005, iron, 8)
  const litter = ['#6e5a32', '#87713c', '#4f4a2a', '#7b7566', '#5d4128']
  const leaf = new T.Shape()
  leaf.moveTo(-.026, 0)
  leaf.quadraticCurveTo(-.004, .017, .03, 0)
  leaf.quadraticCurveTo(-.002, -.013, -.026, 0)
  const blade = new T.ShapeGeometry(leaf, 5)
  for (let i = 0; i < 26; i++) {
    const a = 2.2 + (r() - .5) * (i % 4 ? 2.1 : 6), out = radius * (.55 + r() * .75)
    const mesh = new T.Mesh(blade, new T.MeshStandardMaterial({ color: litter[i % 5], roughness: .95, side: T.DoubleSide }))
    mesh.position.set(Math.cos(a) * out, .018 + r() * .007, Math.sin(a) * out)
    mesh.rotation.set(-Math.PI / 2 + (r() - .5) * .35, (r() - .5) * .35, r() * 6.3)
    mesh.scale.setScalar(.6 + r() * .7)
    g.add(mesh)
  }
  return g
}
