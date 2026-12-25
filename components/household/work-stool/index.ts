// A round hardwood work stool: a thick dished seat, four splayed turned legs wedged through it and two tiers of
// stretchers, the front ones worn hollow by heels. Common construction; inferred. Metres, floor at y 0, seat .43.
import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let made: Record<'seat' | 'wood' | 'bare' | 'end', T.MeshStandardMaterial> | undefined
function finishes() {
  if (made) return made
  const r = random(419)
  const grain = (base: string, c: CanvasRenderingContext2D) => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 130; i++) {
      const x = r() * 256
      c.strokeStyle = r() < .7 ? `rgba(36,18,6,${.14 + r() * .3})` : `rgba(214,168,112,${.08 + r() * .2})`
      c.lineWidth = .6 + r() * 2.4
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 16 - 8, 80, x + r() * 16 - 8, 170, x + r() * 6 - 3, 256); c.stroke()
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(24,14,6,.4)'; c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3) }
  }
  // Seen from above: boards, the varnish sat through to bare wood in the middle, knocks round the edge, flour.
  const top = canvasMap(256, 256, c => {
    grain('#6a4426', c)
    const worn = c.createRadialGradient(128, 134, 8, 128, 134, 100)
    worn.addColorStop(0, 'rgba(188,148,96,.7)'); worn.addColorStop(.65, 'rgba(160,116,70,.3)'); worn.addColorStop(1, 'rgba(160,116,70,0)')
    c.fillStyle = worn; c.fillRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(30,16,6,.6)'; c.fillRect(84, 0, 1.5, 256); c.fillRect(172, 0, 1.5, 256)
    for (let i = 0; i < 90; i++) { const a = r() * 6.3, d = 104 + r() * 22; c.fillStyle = `rgba(30,16,6,${r() * .7})`; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + r() * 7, 1 + r() * 3) }
    // Floury finger marks by the edge, where it is dragged about.
    for (let i = 0; i < 500; i++) { const a = 2.2 + (r() - .5) * 1.8, d = 80 + r() * r() * 44; c.fillStyle = `rgba(226,218,196,${r() * .45})`; c.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1 + r() * 3, 1 + r() * 2) }
  })
  return made = {
    seat: new T.MeshStandardMaterial({ map: top, roughness: .5 }),
    wood: new T.MeshStandardMaterial({ map: canvasMap(256, 256, c => grain('#4e2e18', c)), roughness: .42 }),
    bare: new T.MeshStandardMaterial({ map: canvasMap(256, 256, c => grain('#8a6238', c)), roughness: .6 }),
    end: new T.MeshStandardMaterial({ color: '#2c1a0c', roughness: .8 }),
  }
}

export function workStool(seed = 1) {
  const m = finishes(), g = new T.Group(), r = random(seed + 2), up = new T.Vector3(0, 1, 0)
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    g.add(mesh)
    return mesh
  }
  const stick = (a: T.Vector3, b: T.Vector3, profile: [number, number][], material: T.Material) => {
    const long = a.distanceTo(b)
    const mesh = add(new T.LatheGeometry(profile.map(([radius, t]) => new T.Vector2(radius, t * long)), 16), material)
    mesh.position.copy(a)
    mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
  }
  // The seat: a rounded edge all round and a slight hollow.
  const R = .158, high = .43
  add(new T.LatheGeometry([[0, high - .036], [R - .012, high - .036], [R - .002, high - .03], [R, high - .018], [R - .002, high - .008], [R - .01, high - .001], [R - .03, high]]
    .map(([x, y]) => new T.Vector2(x, y)), 48), m.wood)
  const top = new T.RingGeometry(0, R - .03, 48, 6), at = top.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, -.004 * (1 - (at.getX(i) ** 2 + at.getY(i) ** 2) / (R - .03) ** 2))
  top.computeVertexNormals()
  add(top.rotateX(-Math.PI / 2), m.seat).position.y = high
  const feet = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => [new T.Vector3(x * .125, 0, z * .125), new T.Vector3(x * .078, high - .03, z * .078)])
  const on = (leg: number, h: number) => feet[leg][0].clone().lerp(feet[leg][1], h / (high - .03))
  for (const [a, b] of feet) {
    stick(a, b, [[0, 0], [.015, 0], [.018, .04], [.0165, .2], [.022, .5], [.02, .72], [.022, .76], [.0175, .82], [.019, 1]], m.wood)
    // The wedged end of the leg showing in the seat.
    const wedge = add(new T.CircleGeometry(.0095, 12).rotateX(-Math.PI / 2), m.end)
    wedge.position.set(b.x, high - .0022, b.z)
  }
  for (const [i, h] of [[0, .11], [1, .19], [2, .11], [3, .19]]) {
    const worn = i === 0
    stick(on(i, h), on((i + 1) % 4, h), [[.008, 0], [.011, .18], [worn ? .0085 : .012, .5], [.011, .82], [.008, 1]], worn ? m.bare : m.wood)
  }
  g.rotation.y = (r() - .5) * .5
  return g
}
