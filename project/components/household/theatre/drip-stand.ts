// The drip stand: five arched legs on swivel casters, a two-part chromed pole with its clamp and two curled hooks,
// 1.86 m tall. Metres; stands on the floor over its origin. The bottle and its line are in drip-bottle.ts.
import * as T from 'three'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { dull, enamel, rubber, rust, steel } from './finishes'

// Chrome gone cloudy, pitted with rust that gathers towards the foot of each tube.
const chrome = () => material('drip-chrome', () => new T.MeshStandardMaterial({ color: '#d4d6ce', roughness: .28, metalness: .55,
  map: texture(128, 512, 83, (c, r, w, h) => {
    c.fillStyle = '#f5f4ee'; c.fillRect(0, 0, w, h)
    age(c, r, w, h, .45)
    for (let i = 0; i < 260; i++) {
      const low = r() * r() * r(), x = r() * w, y = h - low * h
      c.fillStyle = r() < .7 ? 'rgba(128,70,28,.6)' : 'rgba(66,34,14,.75)'
      c.beginPath(); c.ellipse(x, y, .6 + r() * r() * 4 * (1 - low), .6 + r() * 2.4, 0, 0, 7); c.fill()
    }
  }) }))

// Each caster: the angle of its leg and the way its wheel was last dragged.
const casters = [.2, -.7, 1.1, -.3, .5].map((swing, i) => {
  const a = i * Math.PI * .4 + .3, reach = .23, s = a + swing, trail = .012
  const x = Math.cos(a) * reach, z = Math.sin(a) * reach
  return { a, s, x, z, wheel: [x - Math.cos(s) * trail, .029, z - Math.sin(s) * trail] as XYZ }
})

function caster(p: Parts, { s, x, z, wheel }: typeof casters[number]) {
  const nx = -Math.sin(s), nz = Math.cos(s), [wx, wy, wz] = wheel
  const across = (at: XYZ, k: number): XYZ => [at[0] + nx * k, at[1], at[2] + nz * k]
  p.add(dull(), new T.CylinderGeometry(.0135, .0135, .03, 14), [x, .083, z])
  p.add(rust(), new T.TorusGeometry(.0128, .0022, 6, 18).rotateX(Math.PI / 2), [x, .069, z])
  p.add(dull(), new T.BoxGeometry(.022, .007, .029).rotateY(-s), [x, .0645, z])
  for (const side of [-1, 1]) p.bar(dull(), across([x, .065, z], side * .0122), across(wheel, side * .0122), .0036, .003)
  p.add(rubber(), new T.TorusGeometry(.02, .009, 10, 24).rotateY(-s), wheel)
  p.bar(steel(), across(wheel, -.008), across(wheel, .008), .012, .012, 18)
  p.bar(rust(), across([wx, wy, wz], -.0165), across([wx, wy, wz], .0165), .0038)
}

export function dripStand(p: Parts) {
  const iron = enamel('#b4b8ac')
  for (const c of casters) {
    const knee: XYZ = [Math.cos(c.a) * .11, .118, Math.sin(c.a) * .11]
    p.bar(iron, [0, .128, 0], knee, .017, .0145, 14)
    p.bar(iron, knee, [c.x, .092, c.z], .0145, .012, 14)
    p.ball(iron, [.029, .029, .029], knee, 12)
    p.ball(iron, [.028, .024, .028], [c.x, .093, c.z], 12)
    caster(p, c)
  }
  p.turned(iron, [[0, .098], [.028, .1], [.039, .11], [.039, .137], [.033, .145], [.02, .158], [.017, .2], [.014, .202]], [0, 0, 0], 32)
  p.bar(chrome(), [0, .19, 0], [0, 1.2, 0], .014, .014, 18)
  p.bar(chrome(), [0, 1.2, 0], [0, 1.85, 0], .009, .009, 14)
  // The sliding clamp and its winged screw.
  p.turned(dull(), [[.014, -.03], [.02, -.027], [.022, -.022], [.022, .019], [.019, .025], [.009, .029]], [0, 1.2, 0])
  p.bar(steel(), [.02, 1.2, 0], [.04, 1.2, 0], .0045)
  p.box(rubber(), [.009, .032, .011], [.044, 1.2, 0], .004)
  // The head that carries the hooks, domed on top, and the rounded ends of the hooks.
  p.turned(steel(), [[.009, 0], [.014, .006], [.014, .03], [.008, .04], [0, .043]], [0, 1.816, 0])
  for (const s of [-1, 1]) {
    p.cord(chrome(), [[0, 1.83, 0], [s * .09, 1.855, 0], [s * .13, 1.83, 0], [s * .135, 1.805, 0], [s * .12, 1.795, 0]], .006)
    p.ball(steel(), [.015, .015, .015], [s * .12, 1.795, 0], 10)
  }
}

const marks = () => material('drip-floor', () => new T.MeshStandardMaterial({ color: '#140e08', roughness: 1, transparent: true,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: texture(512, 512, 89, (c, r, w) => {
    const px = (metres: number) => (metres / .6 + .5) * w
    for (const { s, x, z, wheel } of casters) {
      // Dark where each tyre bears on the floor.
      const cx = px(wheel[0]), cy = px(wheel[2]), g = c.createRadialGradient(cx, cy, 0, cx, cy, 30)
      g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.35, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(cx - 30, cy - 30, 60, 60)
      // Thin scuffs left where it was last dragged from.
      for (let i = 0; i < 3; i++) {
        const long = .03 + r() * .05, off = (r() - .5) * .02
        const fx = x - Math.cos(s) * long - Math.sin(s) * off, fz = z - Math.sin(s) * long + Math.cos(s) * off
        c.strokeStyle = `rgba(255,255,255,${.12 + r() * .2})`; c.lineWidth = 1 + r() * 2.5
        c.beginPath(); c.moveTo(cx, cy); c.quadraticCurveTo(px(fx) + r() * 14 - 7, px(fz) + r() * 14 - 7, px(fx), px(fz)); c.stroke()
      }
    }
  }) }))

// The wheels' shadow and drag marks, to lay on the floor under a stand.
export function dripFloor() {
  const mesh = new T.Mesh(new T.PlaneGeometry(.6, .6).rotateX(-Math.PI / 2), marks())
  mesh.position.y = .004
  mesh.renderOrder = 1
  return mesh
}

// A short strip of sticking plaster, `tall` long, hanging from `at` and lifting away from what holds it.
export function plaster(p: Parts, [x, y, z]: XYZ, tall: number, lift = .12, wide = .012) {
  p.add(flat('#d6c9a2', .85), new T.BoxGeometry(wide, tall, .0008).translate(0, -tall / 2, 0).rotateX(-lift), [x, y, z])
}
