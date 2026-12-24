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

// A wheel on y 0: a tyre with a grooved tread, a steel wheel standing proud (front) or dished in (rear) and its nuts.
function wheel(k: Parts, x: number, z: number, out: number, dished: boolean, bare = false) {
  const r = .52, w = .14, turn: [number, number, number] = [out * Math.PI / 2, 0, 0]
  const tread: [number, number][] = [[r * .6, -w * .9], [r * .88, -w], [r * .97, -w * .82]]
  for (let i = 0; i <= 3; i++) { const h = -w * .6 + i * w * .4; tread.push([r, h - w * .15], [r, h + w * .15]); if (i < 3) tread.push([r * .972, h + w * .17], [r * .972, h + w * .23]) }
  tread.push([r * .97, w * .82], [r * .88, w], [r * .6, w * .9])
  k.lathe(matte(), tread, { turn, at: [x, r, z], color: '#22211e', sides: 24 })
  if (bare) return
  const steel: [number, number][] = dished
    ? [[r * .62, w * .7], [r * .58, w * .95], [r * .52, w * .6], [r * .43, -w * .5], [r * .27, -w * .6], [r * .21, w * .2], [r * .11, w * .3], [.001, w * .32]]
    : [[r * .62, w * .7], [r * .58, w * .95], [r * .52, w * .7], [r * .43, w * .3], [r * .3, w * .45], [r * .23, w * 1.1], [r * .12, w * 1.25], [.001, w * 1.27]]
  k.lathe(matte(), steel, { turn, at: [x, r, z], color: '#4f3229', sides: 24 })
  const deep = dished ? -w * .55 : w * .4
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, px = x + Math.cos(a) * r * .355, py = r + Math.sin(a) * r * .355
    k.rod(metal(), [px, py, z + out * deep], [px, py, z + out * (deep + .035)], .017, { color: '#6f6a60', sides: 6 })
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
