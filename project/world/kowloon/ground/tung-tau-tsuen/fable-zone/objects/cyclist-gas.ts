import * as T from 'three'
import { parts, type V3 } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { gasLoad } from './cyclist-gas-load'
import { rider } from './cyclist-gas-rider'
import { bake, turnAbout } from './kerb-bikes-parts'
import { roadster, standFoot } from './kerb-bikes-roadster'
import { bikeSkins } from './kerb-bikes-skins'

// A gas delivery man riding west (toward -x) on a heavy black roadster bicycle: two LPG cylinders in a welded
// frame on the rear carrier, a third hung at the side away from the chain. Brief: ../plan.ts. Machine, load and
// man fill about 1.75 m by 0.8 m. No photograph shows this man on this road: he, his frame, the dealer's name
// and the cylinders' colours are invented from the trade as it was. The bicycle is the zone's shared roadster.
// Preview: ?preview=fable&object=cyclist-gas&view=front.

// The roadster's own measures (./kerb-bikes-roadster.ts): bottom bracket, crank length, pedal centre from the
// frame's middle, the steering axis and the middle and outer end of a grip before the bars are turned.
const BB = [-.08, .285], CRANK = .165, PEDAL = .122, HEAD: V3 = [.295, .775, 0], UP: V3 = [-.3746, .9272, 0]
const GRIP: V3 = [.118, 1.012, .236], GRIP_END: V3 = [.054, 1.009, .24]
// How the machine is caught: the chain-side crank just past level on its way down, the bars turned a touch.
const CRANK_AT = -.3, STEER = -.05

// The shared roadster always has its prop stand down. Take the stand's leg out of a finished machine (every
// chrome triangle lying along it) so that it can be shown folded up for riding.
function liftStand(bike: T.Object3D) {
  const chrome = bikeSkins().chrome, top = new T.Vector3(-.17, .28, -.04), foot = new T.Vector3(...standFoot), line = new T.Line3(top, foot.clone().add(foot.clone().sub(top).setLength(.03)))
  bike.traverse(o => {
    const mesh = o as T.Mesh
    if (!mesh.isMesh || mesh.material !== chrome) return
    const at = mesh.geometry.attributes.position, keep: number[] = [], p = new T.Vector3(), near = new T.Vector3()
    for (let i = 0; i < at.count; i += 3) {
      let along = true
      for (let n = i; n < i + 3; n++) { p.fromBufferAttribute(at, n); line.closestPointToPoint(p, true, near); if (near.distanceTo(p) > .016) along = false }
      if (!along) keep.push(i, i + 1, i + 2)
    }
    const g = new T.BufferGeometry()
    for (const name of ['position', 'normal', 'uv']) { const from = mesh.geometry.attributes[name], size = from.itemSize, to = new Float32Array(keep.length * size); keep.forEach((v, n) => { for (let c = 0; c < size; c++) to[n * size + c] = from.getComponent(v, c) }); g.setAttribute(name, new T.BufferAttribute(to, size)) }
    mesh.geometry = g
  })
}

export function build(): T.Object3D {
  const k = parts(), machine = parts(), toRoad = new T.Matrix4().makeRotationY(Math.PI)
  roadster(machine, new T.Matrix4(), { carrier: false, steer: STEER, crank: CRANK_AT, cape: false })
  const bike = machine.finish('gas-roadster')
  liftStand(bike)
  bake(k, bike, toRoad)
  // The stand folded back along the near chain stay, and the load.
  const extra = parts()
  extra.rod(bikeSkins().chrome, [-.17, .28, -.04], [-.455, .322, -.082], .0085, 8, .25)
  extra.rod(bikeSkins().chrome, [-.455, .322, -.082], [-.468, .34, -.074], .011, 8, .25)
  gasLoad(extra)
  bake(k, extra.finish('gas-load'), toRoad)
  const g = k.finish('cyclist-gas')
  const shade = new T.Mesh(new T.PlaneGeometry(2, .85).rotateX(-Math.PI / 2), groundShade())
  shade.position.set(.05, .012, .03)
  shade.name = 'cyclist-gas-shade'
  g.add(shade)

  // Where the rider meets the machine, from its own space into this group's.
  const steer = turnAbout(HEAD, UP, STEER)
  const road = (p: V3, steered = false): V3 => { const v = new T.Vector3(...p); if (steered) v.applyMatrix4(steer); return v.applyMatrix4(toRoad).toArray() as V3 }
  const pedal = (side: 1 | -1): V3 => { const a = CRANK_AT + (side > 0 ? 0 : Math.PI); return road([BB[0] + Math.cos(a) * CRANK, BB[1] + Math.sin(a) * CRANK + .012, side * PEDAL]) }
  const mirror = (p: V3): V3 => [p[0], p[1], -p[2]]
  // His right is the chain side (+z on the machine).
  rider(g, {
    hips: road([-.25, 1.055, 0]),
    pedal: { R: pedal(1), L: pedal(-1) },
    grip: { R: road(GRIP, true), L: road(mirror(GRIP), true) },
    bar: { R: road(GRIP_END, true), L: road(mirror(GRIP_END), true) },
  })
  return g
}
