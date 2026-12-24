import * as T from 'three'
import { loadCrowd, person, type Person } from '../../../../../../components/characters/people'
import { cellUV, sheet } from './canvas-lorry-kit'
import { groundShade } from './canvas-lorry-skins'
import { bikeSkins, cell } from './kerb-bikes-skins'
import { plant } from './people-pose'
import { workedSinglet } from './people-tailor'

// The porter: a sweated singlet, shorts and rubber sandals, a towel round his neck, driving the cart forward with his whole
// weight. He is the shared 'porter' figure; his face, build and clothes are that figure's, not a portrait.
// The rig (components/characters/people/skeleton.ts): the figure faces -z; a positive x turn swings a hip forward;
// knees bend with negative x; a negative x turn leans hips or torso forward; a positive x turn lifts the toes.

// The shared figure wears a shirt with sleeves rolled above the wrist, which the singlet only paints as skin: a
// thick roll is left standing on each forearm and the upper sleeves are baggy. Draw the sleeve in to the arm it
// covers, in this figure's own copy of the mesh (unposed, by distance from the line of each arm bone).
function bareArms(body: Person) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith('Top')) return
    const rest = new Map<string, T.Vector3>()
    mesh.skeleton.bones.forEach((bone, i) => rest.set(bone.name, new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[i].clone().invert())))
    const at = mesh.geometry.attributes.position, p = new T.Vector3(), on = new T.Vector3()
    for (const side of ['L', 'R']) {
      const shoulder = rest.get('arm' + side)!, elbow = rest.get('elbow' + side)!, hand = rest.get('hand' + side)!
      const upper = elbow.clone().sub(shoulder), fore = hand.clone().sub(elbow), upperLong = upper.length(), foreLong = fore.length()
      upper.normalize(); fore.normalize()
      for (let i = 0; i < at.count; i++) {
        p.fromBufferAttribute(at, i)
        const down = p.clone().sub(elbow).dot(fore)
        if (down > -.015 && down < foreLong * .6) {
          // Forearm: nothing may stand prouder than the arm inside it.
          on.copy(elbow).addScaledVector(fore, down)
          const r = p.distanceTo(on), most = T.MathUtils.lerp(.052, .037, T.MathUtils.smoothstep(down, -.015, .06))
          if (r > most && r < .09) { p.sub(on).multiplyScalar(most / r).add(on); at.setXYZ(i, p.x, p.y, p.z) }
          continue
        }
        const along = p.clone().sub(shoulder).dot(upper)
        if (along > upperLong * .3 && along <= upperLong + .02) {
          // Upper arm: take the slack out of the sleeve, more toward the elbow.
          on.copy(shoulder).addScaledVector(upper, along)
          const r = p.distanceTo(on)
          if (r < .1) { p.sub(on).multiplyScalar(T.MathUtils.lerp(1, .8, T.MathUtils.smoothstep(along, upperLong * .3, upperLong * .7))).add(on); at.setXYZ(i, p.x, p.y, p.z) }
        }
      }
    }
    at.needsUpdate = true
    mesh.geometry.computeVertexNormals()
  })
}

// Lean into the push: the body inclined from the ankles, the near leg bent under him and the off leg driving
// behind with its sandal nearly flat on the road, head up to see over the load.
function drive(body: Person, heel: number) {
  const b = body.bones, lean = .34
  b.hips.rotation.x = -lean
  b.torso.rotation.set(-.2, .05, 0)
  b.neck.rotation.x = .16
  b.head.rotation.set(.22, -.08, 0)
  // Angles from upright for thigh, shin and foot of each leg, turned into joint angles under the lean.
  const leg = (side: 'L' | 'R', thigh: number, shin: number, foot: number) => {
    b[`hip${side}`].rotation.x = thigh + lean; b[`knee${side}`].rotation.x = shin - thigh; b[`ankle${side}`].rotation.x = foot - shin
  }
  leg('L', .62, -.3, 0)
  leg('R', -.4, -.62, -.08)
  b.hipL.rotation.z = -.04; b.hipR.rotation.z = .04
  plant(body, heel)
}

// Put both hands on the push bar: reach, see where the fingers would wrap, and reach again so that the bar, not
// the wrist, is where the grip closes. left and right are points on the bar in the world.
function hold(body: Person, left: T.Vector3, right: T.Vector3) {
  const along = right.clone().sub(left).normalize(), out = new T.Vector3()
  for (const [side, at] of [['L', left], ['R', right]] as const) {
    const aim = at.clone()
    for (let pass = 0; pass < 3; pass++) {
      body.reach(side, aim)
      body.model.updateMatrixWorld(true)
      const wrapped = body.grip(side, along, out)
      aim.add(at.clone().sub(wrapped).multiplyScalar(.9))
    }
    body.close(side, .92)
  }
  body.model.updateMatrixWorld(true)
}

// A face towel hung round the neck: bunched thick behind the neck, flat over the collar bones, the two ends
// hanging straight down in front of the leaning chest. Built in the space of into, from where the bones are now.
function towel(body: Person, into: T.Object3D) {
  const b = body.bones, w = (o: T.Object3D) => o.getWorldPosition(new T.Vector3())
  const turn = b.torso.getWorldQuaternion(new T.Quaternion())
  const fwd = new T.Vector3(0, 0, -1).applyQuaternion(turn), up = new T.Vector3(0, 1, 0).applyQuaternion(turn), down = new T.Vector3(0, -1, 0)
  const neck = w(b.neck), shoulder = { L: w(b.armL), R: w(b.armR) }
  const at = (base: T.Vector3, f: number, u: number, d = 0) => base.clone().addScaledVector(fwd, f).addScaledVector(up, u).addScaledVector(down, d)
  const side = (s: 'L' | 'R', hang: number) => {
    const base = neck.clone().lerp(shoulder[s], .42)
    return [at(base, .12, -.07, hang), at(base, .12, -.07, hang * .45), at(base, .108, -.04), at(base, .055, .034), at(base, -.035, .042)]
  }
  const path = new T.CatmullRomCurve3([...side('L', .3), at(neck, -.09, .0), ...side('R', .22).reverse()], false, 'centripetal')
  const core = at(neck, 0, -.06), rows = 56, cols = 11
  const strip = sheet(rows, cols, (i, j) => {
    const u = i / (rows - 1), p = path.getPoint(u), t = path.getTangent(u), a = j / (cols - 1) * Math.PI * 2
    // Outward from the body, square to the towel's run; flat ends face forward.
    const free = T.MathUtils.smoothstep(Math.abs(u - .5), .3, .46)
    const n = p.clone().sub(core).lerp(fwd, free).projectOnPlane(t).normalize(), across = new T.Vector3().crossVectors(t, n)
    const wide = T.MathUtils.lerp(.03, .05, T.MathUtils.smoothstep(Math.abs(u - .5), .05, .3)), thick = T.MathUtils.lerp(.011, .0035, T.MathUtils.smoothstep(Math.abs(u - .5), .05, .35))
    const fold = Math.sin(Math.cos(a) * 4.2 + u * 9) * .007 * free
    const q = p.clone().addScaledVector(across, Math.cos(a) * wide).addScaledVector(n, Math.sin(a) * thick + fold)
    return [into.worldToLocal(q).toArray() as [number, number, number], [.06 + .88 * (Math.cos(a) * .5 + .5), u], null]
  })
  const mesh = new T.Mesh(cellUV(strip, cell('towel')), bikeSkins().pictures)
  mesh.name = 'porter-towel'
  into.add(mesh)
}

// Add the porter to g, standing at z = stand, facing +z, his hands on the bar at height barY, z = barZ, half a
// hand spacing of grip apart. He takes his pose when g.userData.settle is called with g in the scene.
export function porter(g: T.Group, stand: number, bar: { barY: number, barZ: number, grip: number }) {
  const holder = new T.Group()
  holder.name = 'porter'
  holder.position.set(.01, 0, stand)
  holder.rotation.y = Math.PI
  g.add(holder)
  const shade = new T.Mesh(new T.PlaneGeometry(.7, .95).rotateX(-Math.PI / 2), groundShade())
  shade.position.set(0, .012, -.02)
  holder.add(shade)
  let body: Person | null = null, settled = false, posed = false
  const pose = () => {
    if (!body || !settled || posed) return
    posed = true
    holder.updateWorldMatrix(true, true)
    const heel = (body.bones.ankleL.getWorldPosition(new T.Vector3()).y - holder.getWorldPosition(new T.Vector3()).y) / holder.getWorldScale(new T.Vector3()).y
    drive(body, heel)
    // The figure faces +z in g, so its left hand is toward +x.
    hold(body, g.localToWorld(new T.Vector3(bar.grip, bar.barY, bar.barZ)), g.localToWorld(new T.Vector3(-bar.grip, bar.barY, bar.barZ)))
    towel(body, holder)
    body.update(0, .5)
  }
  const add = () => {
    body = person('porter', { top: '#d9d5c6', bottom: '#33363c', vest: 'shorts' })
    bareArms(body)
    workedSinglet(body, 1.31, .93)
    holder.add(body.model)
    pose()
  }
  // The street cast is not part of every host's loading: fetch it if the figure is not there yet.
  try { add() } catch { loadCrowd().then(add).catch(error => console.warn('fable handcart: porter figure missing', error)) }
  g.userData.settle = () => { settled = true; pose() }
}
