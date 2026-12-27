import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The case a dentist's window display stands in, and the oddments lying among the casts (after photo moma98).

const mesh = (geo: T.BufferGeometry, finish: T.Material) => {
  const m = new T.Mesh(geo, finish)
  m.castShadow = m.receiveShadow = true
  return m
}
const box = (w: number, h: number, d: number, finish: T.Material, x: number, y: number, z: number) => {
  const m = mesh(new T.BoxGeometry(w, h, d), finish)
  m.position.set(x, y, z)
  return m
}

// Scratches, dust and chips on grey metal.
function wornMetal(base: string, seed: number, streak: string) {
  return canvasMap(1024, 128, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? '#e8e4d420' : '#140c0426'; c.fillRect(r() * 1024, r() * 128, 3 + r() ** 3 * 120, .6 + r()) }
    for (let i = 0; i < 900; i++) { c.fillStyle = [streak, '#0c090640', '#d8ceb050'][i % 3]; c.beginPath(); c.arc(r() * 1024, r() ** 2 * 128, .4 + r() ** 4 * 4, 0, 7); c.fill() }
  })
}

// The front frame of the case and the track the cards stand in, `length` along x. Origin: the middle of the front
// edge's top, z = 0 at its front; the track lies behind it at negative z.
export function caseRail(length: number) {
  const g = new T.Group()
  const alloy = new T.MeshStandardMaterial({ map: wornMetal('#c6d2da', 981, '#5a4a3038'), roughness: .34, metalness: .35, emissive: '#222a30' })
  const steel = new T.MeshStandardMaterial({ map: wornMetal('#9a9a92', 982, '#6a4a2060'), roughness: .36, metalness: .5, emissive: '#121212' })
  const brass = new T.MeshStandardMaterial({ map: wornMetal('#6e5c34', 983, '#2a1c0880'), roughness: .5, metalness: .65 })
  // An extruded section: a rounded nose and a face sloping back under it.
  const section = new T.Shape([[0, -.006], [-.001, -.002], [-.005, 0], [-.034, 0], [-.034, -.042], [-.014, -.042], [-.012, -.038]].map(([z, y]) => new T.Vector2(z, y)))
  const bar = new T.ExtrudeGeometry(section, { depth: length, bevelEnabled: false })
  bar.rotateY(-Math.PI / 2).translate(length / 2, 0, 0)
  const uv = bar.attributes.uv, at = bar.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / length + .5, (at.getY(i) - at.getZ(i)) * 18)
  g.add(mesh(bar, alloy))
  const rubbed = new T.MeshStandardMaterial({ color: '#dde4e6', roughness: .25, metalness: .6, emissive: '#2c3236' })
  const nose = mesh(new T.CylinderGeometry(.0016, .0016, length - .003, 8).rotateZ(Math.PI / 2), rubbed)
  nose.position.set(0, -.0024, -.0022)
  g.add(nose)
  // The raised lip, the dirty groove behind it and its back edge.
  g.add(box(length - .004, .012, .0026, steel, 0, .0062, -.0352))
  g.add(box(length - .006, .004, .02, brass, 0, -.0025, -.047))
  g.add(box(length - .004, .009, .003, steel, 0, .0005, -.059))
  // Tarnished slips worn loose in the track, none quite straight.
  const r = random(984), slip = new T.MeshStandardMaterial({ color: '#8a7a5a', roughness: .6, metalness: .4 })
  for (let i = 0; i < 9; i++) {
    const s = box(.03 + r() * .06, .0016, .005 + r() * .003, slip, (i - 4) * (length - .12) / 9 + (r() - .5) * .02, .0006, -.0405)
    s.rotation.y = (r() - .5) * .06
    g.add(s)
  }
  const grit: T.BufferGeometry[] = []
  for (let i = 0; i < 150; i++) grit.push(new T.TetrahedronGeometry(.0004 + r() ** 3 * .001).translate((r() - .5) * (length - .02), i % 4 ? .0012 : .0004, -.004 - r() * .052))
  g.add(mesh(mergeGeometries(grit)!, new T.MeshStandardMaterial({ color: '#9d9688', roughness: .9 })))
  for (const p of grit) p.dispose()
  return g
}

// Grey marbled cloth hung under the case in soft folds. Origin: the middle of its top edge; it swells towards +z.
export function foldedCloth(width: number, drop: number) {
  const map = canvasMap(1024, 128, c => {
    const r = random(985)
    c.fillStyle = '#8b98a4'
    c.fillRect(0, 0, 1024, 128)
    c.lineCap = 'round'
    for (let i = 0; i < 90; i++) {
      let x = r() * 1024, y = r() * 128
      c.strokeStyle = i % 3 ? 'rgba(198,206,210,.24)' : 'rgba(30,36,44,.28)'
      c.lineWidth = 1 + r() ** 3 * 14
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 6; k++) { x += 8 + r() * 26; y += (r() - .4) * 30; c.lineTo(x, y) }
      c.stroke()
    }
  })
  const geo = new T.PlaneGeometry(width, drop, 160, 8).translate(0, -drop / 2, 0), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), down = -at.getY(i) / drop
    at.setZ(i, (Math.sin(x * 74 + Math.sin(x * 19) * 2) * .0045 + Math.sin(x * 171 + down * 3) * .0018 + .0064) * (.3 + down * .7))
  }
  geo.computeVertexNormals()
  return mesh(geo, new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1, roughness: .72, side: T.DoubleSide }))
}

// Black cloth behind the heap, slack between its pins.
export function blackCloth(width: number, height: number) {
  const geo = new T.PlaneGeometry(width, height, 90, 12).translate(0, height / 2, 0), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 52 + at.getY(i) * 9) * .004 + Math.sin(at.getX(i) * 17 - at.getY(i) * 31) * .0025)
  geo.computeVertexNormals()
  return mesh(geo, new T.MeshStandardMaterial({ color: '#0d0c0b', roughness: .97, side: T.DoubleSide }))
}

// A small brass wire brush: a wooden back and tufts of yellow strands splayed with use. Strands point +x.
export function brassBrush() {
  const g = new T.Group(), r = random(986), strands: T.BufferGeometry[] = []
  g.add(box(.07, .009, .018, new T.MeshStandardMaterial({ color: '#5a3c22', roughness: .6 }), -.052, 0, 0))
  const up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < 170; i++) {
    const from = new T.Vector3(-.02, (r() - .5) * .008, (r() - .5) * .016)
    const way = new T.Vector3(1, (r() - .45) * .55, (r() - .5) * .5).normalize(), long = .034 + r() * .022
    const s = new T.CylinderGeometry(.00028, .00034, long, 3)
    s.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, way))
    s.translate(from.x + way.x * long / 2, from.y + way.y * long / 2, from.z + way.z * long / 2)
    strands.push(s)
  }
  g.add(mesh(mergeGeometries(strands)!, new T.MeshStandardMaterial({ color: '#d2a93c', roughness: .3, metalness: .75 })))
  for (const s of strands) s.dispose()
  return g
}

// A stick of casting wax or a plaster rod: rounded ends, slightly crooked, scuffed. It lies along y.
export function waxStick(length: number, radius: number, color: string, seed: number) {
  const geo = new T.CapsuleGeometry(radius, length - radius * 2, 4, 14, 14), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = 1 + Math.sin(y * 260 + seed) * Math.sin(x * 500 + z * 300) * .08
    at.setXYZ(i, x * k + Math.sin(y / length * 3 + seed) * radius * .35, y, z * k)
  }
  geo.computeVertexNormals()
  return mesh(geo, new T.MeshStandardMaterial({ color, roughness: .45, emissive: color, emissiveIntensity: .1 }))
}

// Creased sheet matter: a ball crushed by folds, for foil and thin polythene.
function crumpled(radius: number, fold: number, seed: number, detail: number) {
  const geo = new T.IcosahedronGeometry(radius, detail), at = geo.attributes.position, p = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const a = p.x / radius, b = p.y / radius, c = p.z / radius
    const crease = Math.abs(Math.sin(a * 4.1 + c * 2.3 + seed)) + Math.abs(Math.sin(b * 5.3 - a * 3.1 + seed * 2)) + Math.abs(Math.sin(c * 6.7 + b * 2.9)) - 1.9
    p.multiplyScalar(1 + crease * fold)
    at.setXYZ(i, p.x, p.y, p.z)
  }
  geo.computeVertexNormals()
  return geo
}

export function foil(size: number) {
  const m = mesh(crumpled(size / 2, .2, 3, 3), new T.MeshStandardMaterial({ color: '#b4c2d4', roughness: .28, metalness: .8, emissive: '#22262a', flatShading: true }))
  m.scale.set(1.15, .85, .28)
  return m
}

// A thin white polythene bag, knotted at the neck with its two ears standing out. About `size` across.
export function knottedBag(size: number, detail = 1) {
  const g = new T.Group()
  const film = new T.MeshStandardMaterial({ color: '#eef3f4', roughness: .28, transparent: true, opacity: .9, emissive: '#35393c', flatShading: true, side: T.DoubleSide })
  const belly = mesh(crumpled(size * .42, .13, 7, detail ? 8 : 4), film)
  belly.scale.set(1.12, .82, .8)
  g.add(belly)
  const small = mesh(crumpled(size * .24, .18, 11, detail ? 5 : 3), film)
  small.position.set(size * .18, -size * .24, size * .2)
  g.add(small)
  const knot = mesh(new T.TorusKnotGeometry(size * .06, size * .03, 48, 7), film)
  knot.position.set(-size * .08, size * .4, 0)
  g.add(knot)
  for (const [dx, lean] of [[-.2, .75], [.05, -.6]]) {
    const ear = new T.ConeGeometry(size * .09, size * .26, 9, 5, true), at = ear.attributes.position
    for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) + Math.sin(at.getY(i) * 190 + at.getZ(i) * 300) * size * .02, at.getY(i), at.getZ(i) * .35)
    ear.computeVertexNormals()
    const m = mesh(ear, film)
    m.rotation.z = lean + Math.PI
    m.position.set(size * dx, size * .46, 0)
    g.add(m)
  }
  return g
}

// Grit and plaster dust on a tan board.
export function sandBoard(width: number, depth: number) {
  const map = canvasMap(128, 128, c => {
    const r = random(987)
    c.fillStyle = '#b49d78'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1800; i++) { c.fillStyle = ['#e0cda8', '#7a6446', '#f0e8d4', '#544430'][i % 4]; c.fillRect(r() * 128, r() * 128, .5 + r() * 2.2, .5 + r() * 2) }
  })
  return mesh(new T.BoxGeometry(width, .007, depth), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .95 }))
}
