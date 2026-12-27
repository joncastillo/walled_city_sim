import * as T from 'three'
import { aged } from '../../../materials/oxidation'
import { box, random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Joints, clips and valves for services, in metres. Each takes the pipe's centre, its axis and its radius.
type Axis = 'x' | 'y' | 'z'

function frame(o: T.Object3D, at: XYZ, axis: Axis) {
  const g = new T.Group()
  g.position.set(...at)
  if (axis === 'x') g.rotation.z = -Math.PI / 2
  if (axis === 'z') g.rotation.x = Math.PI / 2
  o.add(g)
  return g
}
const iron = () => aged('#6f685a'), rust = () => aged('#75462a'), zinc = () => aged('#8f9289')

// A screwed coupling: a sleeve with a band at each mouth.
export function coupling(o: T.Object3D, at: XYZ, axis: Axis, radius: number, material: T.Material = iron()) {
  const g = frame(o, at, axis)
  rod(g, [0, -radius * 1.1, 0], [0, radius * 1.1, 0], radius * 1.2, material, 16)
  for (const s of [-1, 1]) rod(g, [0, s * radius * .8, 0], [0, s * radius * 1.3, 0], radius * 1.32, rust(), 8)
  return g
}

// Two bolted flanges with a gasket between.
export function flange(o: T.Object3D, at: XYZ, axis: Axis, radius: number) {
  const g = frame(o, at, axis), wide = radius * 1.75, thick = radius * .34
  for (const s of [-1, 1]) rod(g, [0, s * .003, 0], [0, s * (.003 + thick), 0], wide, iron(), 20)
  rod(g, [0, -.003, 0], [0, .003, 0], wide * .86, rust(), 20)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .3, x = Math.cos(a) * wide * .76, z = Math.sin(a) * wide * .76
    rod(g, [x, -thick - .012, z], [x, thick + .012, z], radius * .09, zinc(), 6)
    for (const s of [-1, 1]) rod(g, [x, s * (thick + .003), z], [x, s * (thick + .011), z], radius * .18, rust(), 6)
  }
  return g
}

// A strap round the pipe with two bolted ears, the ears toward the given angle about the axis.
export function saddle(o: T.Object3D, at: XYZ, axis: Axis, radius: number, angle = 0) {
  const g = frame(o, at, axis)
  g.rotateY(angle)
  const band = new T.Mesh(new T.CylinderGeometry(radius * 1.1, radius * 1.1, Math.max(.018, radius * .5), 20, 1, true), zinc())
  g.add(band)
  for (const s of [-1, 1]) {
    rod(g, [radius * 1.05, 0, s * .006], [radius * 1.65, 0, s * .006], Math.max(.006, radius * .12), zinc(), 6)
    rod(g, [radius * 1.45, 0, s * .012], [radius * 1.45, 0, s * .02], Math.max(.007, radius * .18), rust(), 6)
  }
  return g
}

// A brass bodied stopcock with a red hand wheel facing the given angle about the axis.
export function stopcock(o: T.Object3D, at: XYZ, axis: Axis, radius: number, angle = 0) {
  const g = frame(o, at, axis)
  g.rotateY(angle)
  const brassy = aged('#9b8048'), red = aged('#8c2a1e')
  rod(g, [0, -radius * 1.7, 0], [0, radius * 1.7, 0], radius * 1.3, brassy, 8)
  rod(g, [0, 0, 0], [radius * 2.4, 0, 0], radius * .75, brassy, 12)
  rod(g, [radius * 2.4, 0, 0], [radius * 3.4, 0, 0], radius * .22, zinc(), 8)
  const wheel = new T.Mesh(new T.TorusGeometry(radius * 1.55, radius * .2, 8, 24), red)
  wheel.rotation.y = Math.PI / 2
  wheel.position.x = radius * 3.3
  g.add(wheel)
  for (const a of [0, 2.094, 4.188]) rod(g, [radius * 3.3, 0, 0], [radius * 3.3, Math.cos(a) * radius * 1.5, Math.sin(a) * radius * 1.5], radius * .14, red, 6)
  return g
}

// Cut thread as fine light and dark rings, and the rust that weeps out round a soffit fixing.
let cut: T.Material | undefined, weep: T.Material | undefined
function thread() {
  return cut ??= (() => {
    const map = canvasMap(8, 64, c => {
      c.fillStyle = '#7e7c70'; c.fillRect(0, 0, 8, 64)
      for (let y = 0; y < 64; y += 8) { c.fillStyle = '#55483a'; c.fillRect(0, y, 8, 3); c.fillStyle = '#96968a'; c.fillRect(0, y + 4, 8, 2) }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.y = 11
    return new T.MeshStandardMaterial({ map, bumpMap: map, roughness: .42, metalness: .55 })
  })()
}
function stain() {
  return weep ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 12, 64, 64, 62)
    g.addColorStop(0, 'rgba(126,62,22,.95)'); g.addColorStop(.55, 'rgba(120,66,28,.6)'); g.addColorStop(1, 'rgba(110,70,30,0)')
    c.fillStyle = g; c.fillRect(0, 0, 128, 128)
  }) })
}

// A drop-rod hanger for a pipe along z: a split clamp on a rubber liner, bolted through both ears, a threaded rod
// with a turnbuckle and lock nuts, and a four-bolt plate on the soffit. `at` is the pipe's centre; `top` is the
// soffit's height in the same frame.
export function hanger(o: T.Object3D, [x, y, z]: XYZ, radius: number, top: number) {
  const g = new T.Group()
  o.add(g)
  const steel = zinc(), brown = rust(), rubber = new T.MeshStandardMaterial({ color: '#171614', roughness: .9 })
  const ring = (wide: number, r: number, material: T.Material) => {
    const band = new T.Mesh(new T.CylinderGeometry(r, r, wide, 28, 1, true), material)
    band.rotation.x = Math.PI / 2; band.position.set(x, y, z); g.add(band)
  }
  const out = radius + .006
  ring(.046, radius + .002, rubber)
  ring(.032, out, steel)
  for (const e of [-.016, .016]) {
    const lip = new T.Mesh(new T.TorusGeometry(out, .0032, 6, 28), steel)
    lip.position.set(x, y, z + e); g.add(lip)
  }
  // The two halves meet in ears at each side, drawn up with a bolt.
  for (const s of [-1, 1]) {
    for (const up of [-1, 1]) box(g, [x + s * (out + .012), y + up * .006, z], [.026, .006, .032], steel)
    rod(g, [x + s * (out + .016), y - .02, z], [x + s * (out + .016), y + .022, z], .0045, brown, 8)
    for (const up of [-.014, .013]) rod(g, [x + s * (out + .016), y + up - .004, z], [x + s * (out + .016), y + up + .004, z], .009, brown, 6)
  }
  const crown = y + out, mid = (crown + top) / 2
  rod(g, [x, crown, z], [x, crown + .024, z], .015, steel, 6)
  rod(g, [x, crown + .02, z], [x, top, z], .0095, thread(), 10)
  // A turnbuckle sets the fall of the run: two end bosses joined by flat cheeks.
  if (top - crown > .14) {
    for (const e of [-1, 1]) {
      rod(g, [x, mid + e * .038, z], [x, mid + e * .056, z], .017, steel, 6)
      rod(g, [x + e * .016, mid - .046, z], [x + e * .016, mid + .046, z], .0055, steel, 8)
      rod(g, [x, mid + e * .062, z], [x, mid + e * .072, z], .0165, brown, 6)
    }
  }
  rod(g, [x, top - .034, z], [x, top - .022, z], .019, brown, 6)
  box(g, [x, top - .006, z], [.1, .01, .1], brown)
  for (const sx of [-.034, .034]) for (const sz of [-.034, .034]) {
    rod(g, [x + sx, top - .02, z + sz], [x + sx, top - .01, z + sz], .0095, steel, 6)
    rod(g, [x + sx, top - .032, z + sz], [x + sx, top - .02, z + sz], .0048, thread(), 8)
  }
  const mark = new T.Mesh(new T.PlaneGeometry(.24, .2), stain())
  mark.rotation.x = Math.PI / 2; mark.position.set(x, top - .0015, z); g.add(mark)
  return g
}

const paints = new Map<string, T.Material>()
// Gloss paint chipped to rust, with a little self-light so the colour survives in a shaded passage.
export function servicePaint(base: string, lift = .07) {
  const key = base + lift
  if (!paints.has(key)) {
    const r = random(Math.round(new T.Color(base).getHex() % 9973))
    const map = canvasMap(256, 256, c => {
      c.fillStyle = base; c.fillRect(0, 0, 256, 256)
      // Uneven fading: broad soft patches with no edge to them.
      for (let i = 0; i < 110; i++) {
        const x = r() * 256, y = r() * 256, big = 10 + r() * 34, soft = c.createRadialGradient(x, y, 0, x, y, big)
        soft.addColorStop(0, i % 2 ? 'rgba(20,18,12,.16)' : 'rgba(235,232,215,.08)'); soft.addColorStop(1, 'rgba(90,80,60,0)')
        c.fillStyle = soft; c.fillRect(x - big, y - big, big * 2, big * 2)
      }
      for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(25,20,10,.3)' : 'rgba(220,214,196,.18)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 5) }
      for (let k = 0; k < 26; k++) {
        const x = r() * 256, y = r() * 256, big = 1.5 + r() ** 2 * 9
        for (let i = 0; i < 26; i++) { c.fillStyle = ['#7a431f', '#4d2a14', '#9a6030'][i % 3]; c.fillRect(x + (r() - .5) * r() * big * 4, y + (r() - .5) * r() * big * 4, 1 + r() * big * .5, 1 + r() * big * .4) }
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    const made = new T.MeshStandardMaterial({ map, bumpMap: map, roughness: .42, metalness: .25, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
    made.userData.grain = .4
    paints.set(key, made)
  }
  return paints.get(key)!
}

// A painted identification band round a pipe along z, with a flow arrow facing +x and below.
export function pipeBand(o: T.Object3D, [x, y, z]: XYZ, radius: number, color: string, way = 1) {
  const map = canvasMap(256, 64, c => {
    c.fillStyle = color; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#191712'
    // Two arrows round the band, so one shows from most places below.
    for (const u of [32, 96, 160, 224]) {
      c.save(); c.translate(u, 32); c.rotate(way * Math.PI / 2)
      c.fillRect(-20, -4, 26, 8); c.beginPath(); c.moveTo(4, -13); c.lineTo(22, 0); c.lineTo(4, 13); c.fill()
      c.restore()
    }
    c.fillStyle = 'rgba(70,44,20,.4)'
    for (let i = 0; i < 180; i++) c.fillRect((i * 97) % 256, (i * 53) % 64, 2 + i % 4, 1 + i % 3)
  })
  const band = new T.Mesh(new T.CylinderGeometry(radius * 1.05, radius * 1.05, radius * 3.6, 20, 1, true),
    new T.MeshStandardMaterial({ map, roughness: .5, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05 }))
  band.rotation.x = Math.PI / 2; band.position.set(x, y, z); o.add(band)
}
