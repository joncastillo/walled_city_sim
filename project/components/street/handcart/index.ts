import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// Hand-pushed goods carriers of the period. Metres, standing on y 0, length along X. Designs are inferred.
let timber: T.Material | undefined, maps = false
function materials() {
  if (!maps) {
    maps = true
    timber = new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(512, 128, c => {
      const r = random(313)
      c.fillStyle = '#8a6c49'; c.fillRect(0, 0, 512, 128)
      for (let i = 0; i < 240; i++) {
        c.strokeStyle = i % 3 ? 'rgba(62,42,22,.4)' : 'rgba(188,158,112,.3)'
        c.lineWidth = .6 + r() * 2
        const y = r() * 128
        c.beginPath(); c.moveTo(r() * 300, y); c.bezierCurveTo(200, y + r() * 9 - 4, 340, y + r() * 9 - 4, 512, y + r() * 6 - 3); c.stroke()
      }
      for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(40,30,18,.3)'; c.fillRect(r() * 512, r() * 128, 3 + r() * 22, 2 + r() * 9) }
    }) })
  }
  return {
    wood: timber!,
    iron: new T.MeshStandardMaterial({ color: '#3f3c36', roughness: .55, metalness: .65 }),
    tyre: new T.MeshStandardMaterial({ color: '#171716', roughness: .9 }),
    sack: new T.MeshStandardMaterial({ color: '#8d7a58', roughness: 1 }),
  }
}

function spoked(g: T.Object3D, x: number, z: number, radius: number, m: ReturnType<typeof materials>) {
  const ring = (r: number, tube: number, finish: T.Material) => {
    const o = new T.Mesh(new T.TorusGeometry(r, tube, 8, 32), finish)
    o.position.set(x, radius, z)
    g.add(o)
  }
  ring(radius - .025, .025, m.tyre)
  ring(radius - .058, .012, m.iron)
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8
    rod(g, [x, radius, z + (k % 2 ? .03 : -.03)], [x + Math.cos(a) * (radius - .06), radius + Math.sin(a) * (radius - .06), z], .0045, m.iron, 4)
  }
  rod(g, [x, radius, z - .05], [x, radius, z + .05], .035, m.iron, 12)
}

// A two wheel cart: slatted bed with low sides, drop handles at the +X end and a prop that keeps it level.
export function handcart(seed: number) {
  const g = new T.Group(), m = materials(), r = random(seed), bed = .66
  for (let k = 0; k < 6; k++) box(g, [0, bed, -.25 + k * .1], [1.25, .035, .092], m.wood)
  for (const s of [-1, 1]) {
    box(g, [0, bed - .045, s * .27], [1.3, .07, .045], m.wood)
    for (const x of [-.6, -.2, .2, .6]) box(g, [x, bed + .12, s * .295], [.04, .24, .022], m.wood)
    for (const y of [.11, .21]) box(g, [(r() - .5) * .02, bed + y, s * .312], [1.26, .062, .016], m.wood)
    // The handles run out from the frame and are worn smooth at the grips.
    rod(g, [.55, bed - .05, s * .24], [1.02, bed + .02, s * .24], .022, m.wood, 8)
    rod(g, [1.0, bed + .017, s * .24], [1.16, bed + .04, s * .24], .026, m.tyre, 8).name = s > 0 ? 'handle-L' : 'handle-R'
    spoked(g, -.08, s * .37, .3, m)
    rod(g, [.5, bed - .06, s * .22], [.55, .012, s * .25], .02, m.wood, 6)
    for (const x of [-.6, .6]) box(g, [x, bed, s * .318], [.07, .08, .012], m.iron)
  }
  box(g, [-.63, bed + .12, 0], [.022, .24, .6], m.wood)
  rod(g, [-.08, .3, -.37], [-.08, .3, .37], .018, m.iron, 8)
  for (const s of [-1, 1]) box(g, [-.08, .46, s * .24], [.05, .33, .03], m.iron)
  const shade = contactShadow(1.7, .95)
  g.add(shade)
  return g
}

// A sack truck stood on its toe plate and tipped back against a wall behind it (+Z), one sack still on it.
export function sackTruck(loaded = true) {
  const g = new T.Group(), m = materials(), frame = new T.Group()
  for (const s of [-1, 1]) {
    rod(frame, [s * .19, .06, 0], [s * .19, 1.2, 0], .018, m.iron, 8)
    rod(frame, [s * .19, 1.2, 0], [s * .19, 1.27, -.09], .022, m.tyre, 8).name = s < 0 ? 'handle-L' : 'handle-R'
    const wheel = new T.Mesh(new T.TorusGeometry(.085, .035, 8, 20), m.tyre)
    wheel.position.set(s * .25, .12, .06)
    wheel.rotation.y = Math.PI / 2
    frame.add(wheel)
  }
  for (const y of [.14, .42, .72, 1.02]) rod(frame, [-.19, y, 0], [.19, y, 0], .012, m.iron, 6)
  rod(frame, [-.28, .12, .06], [.28, .12, .06], .013, m.iron, 8)
  box(frame, [0, .045, -.13], [.42, .018, .28], m.iron)
  if (loaded) {
    // A filled sack slumps: broad at the foot, shoulders under a tied neck, two corners standing out.
    const profile = [[0, 0], [.15, .005], [.2, .07], [.19, .2], [.175, .34], [.165, .44], [.11, .52], [.035, .55], [.03, .575], [.065, .62]]
    const bag = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 20), m.sack)
    const p = bag.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), fold = 1 + .06 * Math.sin(y * 31 + Math.atan2(z, x) * 5)
      p.setXYZ(i, x * fold, y, z * fold * .68)
    }
    bag.geometry.computeVertexNormals()
    bag.position.set(0, .055, -.14)
    frame.add(bag)
    for (const s of [-1, 1]) rod(frame, [s * .12, .09, -.16], [s * .21, .055, -.17], .028, m.sack, 6)
    wire(frame, [[-.19, .4, 0], [-.13, .42, -.25], [.13, .42, -.25], [.19, .4, 0]], .008, '#b7a577')
  }
  frame.rotation.x = .14
  g.add(frame, contactShadow(.65, .55))
  return g
}
