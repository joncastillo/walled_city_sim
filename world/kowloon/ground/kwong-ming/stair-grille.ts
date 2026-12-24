import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// An iron grille seen into from the lane, with the foot of a stair behind it (the top left of P24).
// It faces +z with the wall face at z = 0 and the floor at y = 0, and is closed on every side behind, so it can
// stand in an opening of grilleOpening size cut by openWall with open: true. It is not placed in the map yet.
export const grilleOpening = { w: .56, h: 2 }
const depth = .72

// Old pale paint on the stairwell wall, lit from somewhere up the flight.
function stairWall(seed: number) {
  const map = canvasMap(256, 640, c => {
    const r = random(seed)
    c.fillStyle = '#a2b6bc'; c.fillRect(0, 0, 256, 640)
    for (let i = 0; i < 170; i++) {
      const x = r() * 256, y = r() * 640, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(62,58,72,.22)' : 'rgba(226,232,230,.35)'); g.addColorStop(1, 'rgba(120,120,130,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 7000; i++) { c.fillStyle = 'rgba(48,40,58,' + r() * .45 + ')'; c.fillRect(r() * 256, r() * 640, 1.5, 1.5) }
    const foot = c.createLinearGradient(0, 300, 0, 640)
    foot.addColorStop(0, 'rgba(34,24,46,0)'); foot.addColorStop(1, 'rgba(34,24,46,.85)')
    c.fillStyle = foot; c.fillRect(0, 300, 256, 340)
  })
  return new T.MeshLambertMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .3 })
}

const steel = new T.MeshStandardMaterial({ color: '#57534c', metalness: .6, roughness: .46 })

export function stairGrille(o: T.Object3D, seed: number) {
  const { w, h } = grilleOpening, r = random(seed), inner = w + .5
  // The closed well behind: back wall, two sides, ceiling and floor.
  const back = new T.Mesh(new T.PlaneGeometry(inner, h + .1), stairWall(seed + 1))
  back.position.set(0, h / 2, -depth)
  o.add(back)
  for (const s of [-1, 1]) box(o, [s * (inner / 2 + .02), h / 2, -depth / 2 - .02], [.04, h + .1, depth], '#3d3844')
  box(o, [0, h + .07, -depth / 2 - .02], [inner, .04, depth], '#2a2630')
  box(o, [0, .005, -depth / 2], [inner, .03, depth], '#34303a')
  // Concrete steps climbing to the left, each with a worn pale nosing.
  const rise = .17, going = .2
  for (let i = 0; i < 5; i++) {
    const x = inner / 2 - (i + .5) * going - .04, top = (i + 1) * rise
    box(o, [x, top / 2, -.45], [going, top, .46], '#77738a')
    box(o, [x, top + .008, -.215], [going + .012, .024, .04], '#b9b4ae')
  }
  // The handrail falls to the right, on two stanchions.
  const foot: [number, number, number] = [w / 2 + .1, .68, -.3], head: [number, number, number] = [-w / 2 - .1, 1.34, -.3]
  rod(o, head, foot, .024, '#231c24')
  for (const t of [.25, .8]) {
    const x = head[0] + (foot[0] - head[0]) * t, y = head[1] + (foot[1] - head[1]) * t
    rod(o, [x, Math.min(y, .5), -.3], [x, y, -.3], .012, '#231c24')
  }
  // The grille: thin uprights and a rail in a heavy iron frame, set just inside the wall face.
  const iron = '#1d1822'
  for (const x of [-w / 2 + .02, -.02, w / 2 - .12]) box(o, [x + (r() - .5) * .008, h / 2, -.03], [.022, h, .022], iron)
  for (const y of [1.62, h - .1]) box(o, [0, y, -.022], [w, .045, .024], iron)
  box(o, [w / 2 - .055, h / 2, -.02], [.11, h, .06], '#2a2130')
  box(o, [-w / 2 + .01, h / 2, -.02], [.02, h, .05], '#2a2130')
  box(o, [0, h - .02, -.02], [w, .04, .06], '#2a2130')
  // Thin round bars between the uprights, threaded through two flat rails and bedded in a sill.
  for (let x = -w / 2 + .075; x < w / 2 - .14; x += .082) {
    if (Math.abs(x + .02) < .04) continue
    rod(o, [x, .03, -.026], [x + (r() - .5) * .008, h - .1, -.026], .0065, '#3a2c2a', 8)
    for (const y of [.55, 1.14]) box(o, [x, y, -.019], [.02, .03, .012], '#54302a')
  }
  for (const y of [.55, 1.14]) box(o, [-.02, y, -.02], [w - .1, .026, .01], '#2e2328')
  box(o, [-.02, .025, -.005], [w - .08, .05, .06], '#57505a')
  // A chain slung loosely round two bars, shut with a brass padlock.
  const hang = new T.CatmullRomCurve3([[-.105, 1.035, -.022], [-.07, .975, -.002], [-.02, .945, .002], [.03, .98, -.002], [.062, 1.045, -.022]].map(v => new T.Vector3(...v)))
  const ring = new T.TorusGeometry(.0105, .0032, 6, 12).scale(1.45, 1, 1), count = Math.round(hang.getLength() / .022)
  for (let i = 0; i <= count; i++) {
    const link = new T.Mesh(ring, steel)
    link.position.copy(hang.getPointAt(i / count))
    link.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), hang.getTangentAt(i / count))
    link.rotateX(i % 2 ? Math.PI / 2 : 0)
    o.add(link)
  }
  box(o, [-.02, .9, .006], [.046, .042, .022], '#8a6a30')
  const shackle = new T.Mesh(new T.TorusGeometry(.017, .0045, 6, 14, Math.PI), steel)
  shackle.position.set(-.02, .921, .006)
  o.add(shackle)
  // Lugs hold the frame to the jambs, a rivet through each rail end.
  for (const s of [-1, 1]) for (const y of [.18, .84, 1.4, h - .16]) {
    box(o, [s * (w / 2 + .018), y, -.008], [.075, .032, .012], '#2a2130')
    rod(o, [s * (w / 2 + .038), y, -.002], [s * (w / 2 + .038), y, .009], .008, steel, 8)
  }
  for (const x of [-w / 2 + .02, -.02, w / 2 - .12]) for (const y of [.55, 1.14, 1.62]) rod(o, [x, y, -.02], [x, y, -.008], .0065, steel, 8)
  // Rust at the joints.
  for (const x of [-w / 2 + .02, -.02, w / 2 - .12]) for (const y of [1.62, h - .1]) box(o, [x, y, -.006], [.03, .05, .006], '#4a2a26')
}

// The steel drum P24 shows standing in front of the grille. Kept separate, so a doorway can be left clear.
export function grilleDrum(o: T.Object3D, x: number, z: number) {
  const radius = .17, high = 1.25
  const map = canvasMap(256, 512, c => {
    const r = random(71)
    c.fillStyle = '#7c3650'; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 240; i++) {
      const x = r() * 256, y = r() * 512, R = 5 + r() * r() * 46, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(36,12,42,.55)', 'rgba(168,66,54,.5)', 'rgba(188,150,190,.3)'][i % 3]); g.addColorStop(1, 'rgba(90,40,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 2 ? 'rgba(22,6,20,.55)' : 'rgba(206,150,170,.35)'; c.fillRect(r() * 256, r() * 512, 2, 2 + r() * 4) }
  })
  const skin = new T.MeshStandardMaterial({ map, roughness: .46, metalness: .35, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
  // The side, turned in one piece: rolled chimes at head and foot and two swaged hoops.
  const side: [number, number][] = [[radius - .012, 0], [radius + .008, .006], [radius + .008, .022], [radius - .002, .032]]
  for (const v of [.34, .67]) side.push([radius - .002, high * v - .03], [radius + .011, high * v - .012], [radius + .003, high * v], [radius + .011, high * v + .012], [radius - .002, high * v + .03])
  side.push([radius - .002, high - .032], [radius + .009, high - .02], [radius + .009, high - .004], [radius - .002, high], [radius - .012, high - .004], [radius - .016, high - .022])
  const body = new T.Mesh(new T.LatheGeometry(side.map(([a, b]) => new T.Vector2(a, b)), 36), skin)
  // One knock has pushed the wall in above the lower hoop.
  const p = body.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i)), dent = .02 * Math.max(0, 1 - ((a - .5) / .5) ** 2 - ((p.getY(i) - .58) / .14) ** 2)
    if (dent) p.setXYZ(i, p.getX(i) * (1 - dent / radius), p.getY(i), p.getZ(i) * (1 - dent / radius))
  }
  body.geometry.computeVertexNormals()
  body.position.set(x, 0, z)
  o.add(body)
  const lid = new T.Mesh(new T.CircleGeometry(radius - .014, 36).rotateX(-Math.PI / 2), skin)
  lid.position.set(x, high - .022, z)
  o.add(lid)
  for (const [dx, dz, r] of [[-.08, .04, .028], [.09, -.02, .017]]) {
    const bung = new T.Mesh(new T.CylinderGeometry(r, r, .012, 8), steel)
    bung.position.set(x + dx, high - .018, z + dz)
    o.add(bung)
  }
}
