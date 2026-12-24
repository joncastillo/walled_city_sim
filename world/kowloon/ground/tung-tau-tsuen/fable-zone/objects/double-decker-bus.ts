import * as T from 'three'
import { person } from '../../../../../../components/characters/people'
import { contactShadow } from '../../../../../../components/vehicles/contact-shadow'
import { front, rear, roof, sides } from './double-decker-bus-body'
import { CAB, inside } from './double-decker-bus-inside'
import { collector, matte, metal, type Parts } from './double-decker-bus-kit'
import { HALF, LENGTH, axles, glazing, lettering, livery } from './double-decker-bus-paint'

// A Kowloon Motor Bus double-decker of the 1980s, of the rear-engined Fleetline shape: 9.6 m long, 2.5 m wide and
// 4.4 m high. Origin: the middle of the bus on the road, nose toward -x, doors on +z (the near side).
// Sources: the brief in ../plan.ts for the colours and the layout. The Fleetline carried its entrance ahead of the
// front axle, beside the driver, and so does this one; the exit is mid-body as briefed. Dimensions of the panels and
// windows are judged by eye from the type and are provisional. See double-decker-bus-paint.ts for what is invented.

// A wheel on y 0. The tyre is a dusty grooved tread between two darker walls, each with a rib and a bead. The steel
// wheel stands proud at the front and is dished in at the rear; it has a flat ring pierced by hand holes (dark discs
// 2 mm proud, not real openings), a nut ring and a hub. A bare wheel is the hidden inner one of a rear pair.
function wheel(k: Parts, x: number, z: number, out: number, dished: boolean, bare = false) {
  const r = .52, w = .14, turn: [number, number, number] = [out * Math.PI / 2, 0, 0], at: [number, number, number] = [x, r, z]
  if (bare) {
    k.lathe(matte(), [[r * .6, -w * .9], [r * .9, -w], [r, -w * .7], [r, w * .7], [r * .9, w], [r * .6, w * .9]], { turn, at, color: '#1c1b19', sides: 20 })
    return
  }
  const tread: [number, number][] = [[r * .975, -w * .8]]
  for (let i = 0; i <= 3; i++) { const h = -w * .6 + i * w * .4; tread.push([r, h - w * .15], [r, h + w * .15]); if (i < 3) tread.push([r * .972, h + w * .17], [r * .972, h + w * .23]) }
  tread.push([r * .975, w * .8])
  k.lathe(matte(), tread, { turn, at, color: '#34312b', sides: 28 })
  // The outer wall has the rib and bead; the inner wall faces the chassis and is left plain.
  const wall: [number, number][] = [[r * .975, w * .8], [r * .92, w * .98], [r * .85, w * 1.05], [r * .83, w * 1.085], [r * .8, w * 1.085], [r * .78, w * 1.05], [r * .7, w * 1.0], [r * .64, w * .97], [r * .6, w * .88]]
  k.lathe(matte(), wall, { turn, at, color: '#1c1b19', sides: 28 })
  k.lathe(matte(), [[r * .6, -w * .88], [r * .85, -w * 1.04], [r * .975, -w * .8]], { turn, at, color: '#1c1b19', sides: 28 })
  const flat = dished ? w * .15 : w * .5, ring = dished ? -w * .55 : w * .8, hub = dished ? w * .35 : w * 1.3
  const steel: [number, number][] = [[r * .615, w * .78], [r * .6, w * .99], [r * .575, w * .99], [r * .52, flat], [r * .39, flat],
    [r * .36, ring], [r * .25, ring], [r * .225, hub - w * .12], [r * .2, hub], [.001, hub + w * .07]]
  k.lathe(matte(), steel, { turn, at, color: '#55332a', sides: 28 })
  const face: [number, number, number] = [0, out > 0 ? 0 : Math.PI, 0]
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * Math.PI / 4
    k.add(new T.CircleGeometry(.03, 10), matte(), { scale: [1.25, .85, 1], turn: [0, face[1], out * (a - Math.PI / 2)],
      at: [x + Math.cos(a) * r * .45, r + Math.sin(a) * r * .45, z + out * (flat + .002)], color: '#0b0a09' })
  }
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, px = x + Math.cos(a) * r * .305, py = r + Math.sin(a) * r * .305
    k.rod(metal(), [px, py, z + out * ring], [px, py, z + out * (ring + .03)], .016, { color: '#6f6a60', sides: 6 })
  }
  // The hub cap bolts at the front, the half-shaft flange studs at the rear.
  for (let i = 0; i < 6; i++) {
    const a = (i + .5) * Math.PI / 3, px = x + Math.cos(a) * r * .15, py = r + Math.sin(a) * r * .15
    k.rod(metal(), [px, py, z + out * hub], [px, py, z + out * (hub + .014)], .009, { color: '#4a4640', sides: 5 })
  }
}

function wheels(k: Parts) {
  for (const s of [-1, 1]) {
    wheel(k, axles[0], s * (HALF - .17), s, false)
    wheel(k, axles[1], s * (HALF - .17), s, true)
    wheel(k, axles[1], s * (HALF - .48), s, true, true)
  }
}

// The driver, seated in the cab with both hands on the wheel. Left out if the cast has not been loaded.
function driver(bus: T.Group) {
  try {
    const man = person('clerk', { top: '#aebac6', bottom: '#2b2f37' }), holder = new T.Group(), { bones } = man
    holder.position.set(-3.93, CAB - .02, -.74)
    holder.rotation.y = Math.PI / 2
    holder.add(man.model)
    bones.hips.position.y -= .42
    for (const side of ['L', 'R'] as const) { bones[`hip${side}`].rotation.x = 1.42; bones[`knee${side}`].rotation.x = -1.3 }
    bones.torso.rotation.x = -.06
    bus.add(holder)
    bus.userData.settle = () => {
      holder.updateMatrixWorld(true)
      const spot = (x: number, y: number, z: number) => holder.localToWorld(new T.Vector3(x, y, z))
      man.reach('L', spot(-.2, .81, -.5)); man.reach('R', spot(.2, .81, -.5))
      man.close('L', .7); man.close('R', .7)
      man.update(0, .5)
    }
  } catch { /* no cast, no driver */ }
}

export function build(): T.Object3D {
  const k = collector(), skins = { paint: livery(), letters: lettering(), glass: glazing() }
  sides(k, skins); front(k, skins); rear(k, skins); roof(k, skins)
  const fitted = inside(k)
  wheels(k)
  const bus = k.done('double-decker-bus')
  bus.add(...fitted, contactShadow(LENGTH * 1.18, HALF * 2 * 1.5))
  driver(bus)
  return bus
}
