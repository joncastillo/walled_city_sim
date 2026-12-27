import * as T from 'three'
import { loadCrowd, person, type Person } from '../../../../../../components/characters/people'
import { cellUV, sheet, type V3 } from './canvas-lorry-kit'
import { bikeSkins, cell } from './kerb-bikes-skins'

// The gas man on his bicycle: white singlet, dark trousers rolled to the calf, plastic sandals; up off the back
// of the saddle with his weight going down through the forward pedal, arms bent, head up to watch the road.
// He is the shared 'clerk' figure in work clothes (the handcart porter 5 m away is the 'porter' figure, so the two
// men do not share a face); his face and build are that figure's, not a portrait. With ownSkin the shared code gives
// him arms in his own skin and feet with heels, arches and toes in thin-strapped sandals.
// The rig (components/characters/people/skeleton.ts): the figure faces -z with x to its right; at rest every
// limb hangs straight down and every bone's axes are the figure's own.
type Side = 'L' | 'R'
// Where the machine meets him, in the space of the group he is added to. He faces -x.
export type Mount = { hips: V3, pedal: Record<Side, V3>, grip: Record<Side, V3>, bar: Record<Side, V3> }

const HEM = .31, TROUSERS = '#35383f'

// Roll the trousers: skin from the hem down, the leg drawn in to a bare calf, a darker turn-up painted at the
// hem. The shared work clothes paint skin only below the ankle, so their shader is extended, not replaced.
function rollTrousers(body: Person) {
  const done = new Set<T.Material>()
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !/(Top|Bottom|Limbs)$/.test(mesh.name)) return
    const at = mesh.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i)
      if (y > HEM || y < .1) continue
      const mid = Math.sign(x) * .106, slim = .3 * T.MathUtils.smoothstep(HEM - y, 0, .03) * T.MathUtils.smoothstep(y, .1, .16)
      at.setXYZ(i, mid + (x - mid) * (1 - slim), y, at.getZ(i) * (1 - slim * .8))
    }
    at.needsUpdate = true
    const material = mesh.material as T.MeshPhysicalMaterial
    if (done.has(material)) return
    done.add(material)
    const before = material.onBeforeCompile, key = material.customProgramCacheKey()
    const hem = (HEM / 1.68).toFixed(4), turn = ((HEM + .035) / 1.68).toFixed(4)
    material.customProgramCacheKey = () => key + '-rolled-trousers'
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('diffuseColor.rgb = mix(diffuseColor.rgb,flesh,skin);', `
        if (arm < .5 && y < ${hem}) skin = 1.0;
        if (arm < .5 && y >= ${hem} && y < ${turn}) diffuseColor.rgb *= .62 + .16 * step(.5, fract(y * 520.));
        diffuseColor.rgb = mix(diffuseColor.rgb,flesh,skin);`)
    }
  })
}

// The turn-up itself: a thick uneven roll of cloth round each calf, carried by the shin.
function turnUps(body: Person, kneeHeight: number) {
  const cloth = new T.MeshStandardMaterial({ name: 'gas-rider-turnup', color: new T.Color(TROUSERS).multiplyScalar(.8), roughness: .9 })
  for (const side of ['L', 'R'] as const) {
    const roll = new T.TorusGeometry(.058, .013, 7, 20).rotateX(Math.PI / 2), p = roll.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) * 1.5 + .004 * Math.sin(a * 3 + (side === 'L' ? 1 : 2.6))); p.setZ(i, p.getZ(i) * 1.08) }
    roll.computeVertexNormals()
    const mesh = new T.Mesh(roll, cloth)
    mesh.name = 'gas-rider-turnup'
    mesh.position.set(0, HEM + .014 - kneeHeight, .012)
    body.bones[`knee${side}`].add(mesh)
  }
}

// The shared figure's shirt has sleeves rolled above the wrist, which a singlet only paints as skin: draw the
// sleeve in to the arm it covers (unposed mesh, by distance from each arm bone). The handcart porter's file does
// the same for its own figure.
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
        if (down > -.015 && down < foreLong * 1.06) {
          on.copy(elbow).addScaledVector(fore, down)
          // The rolled cuff the shirt keeps at the wrist is drawn in too: a singlet has none.
          const r = p.distanceTo(on), most = Math.min(T.MathUtils.lerp(.048, .034, T.MathUtils.smoothstep(down, -.015, .09)), T.MathUtils.lerp(.034, .0255, T.MathUtils.smoothstep(down, foreLong * .5, foreLong)))
          if (r > most && r < .09) { p.sub(on).multiplyScalar(most / r).add(on); at.setXYZ(i, p.x, p.y, p.z) }
          continue
        }
        const along = p.clone().sub(shoulder).dot(upper)
        if (along > upperLong * .3 && along <= upperLong + .02) {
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

const frame = (x: T.Vector3, y: T.Vector3) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y)))
const worldTurn = (o: T.Object3D) => o.getWorldQuaternion(new T.Quaternion())

// Put the ball of a foot on a pedal (a point in the world) with the toes dropped by pitch and turned out by
// splay, and bend hip and knee to suit, the knee carried forward and a little out.
function footOn(body: Person, side: Side, pedal: T.Vector3, pitch: number, splay: number) {
  const b = body.bones, hip = b[`hip${side}`], knee = b[`knee${side}`], ankle = b[`ankle${side}`], out = side === 'L' ? -1 : 1
  const facing = worldTurn(body.model)
  const foot = facing.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, -out * splay, 0, 'YXZ')))
  // The sandal's sole under the ball of the foot, in the ankle's own space.
  const sandal = ankle.children.find(child => !(child as T.Bone).isBone)!
  const ball = sandal.position.clone().add(new T.Vector3(0, -.002, -.075))
  const scale = body.model.getWorldScale(new T.Vector3()).x
  const target = pedal.clone().sub(ball.multiplyScalar(scale).applyQuaternion(foot))
  hip.updateWorldMatrix(true, false)
  const top = hip.getWorldPosition(new T.Vector3()), thigh = knee.position.length() * scale, shin = ankle.position.length() * scale
  const reach = target.clone().sub(top), far = Math.min(reach.length(), (thigh + shin) * .995), line = reach.clone().normalize()
  const pole = new T.Vector3(out * .16, 0, -1).applyQuaternion(facing).projectOnPlane(line).normalize()
  const open = Math.acos(T.MathUtils.clamp((thigh * thigh + far * far - shin * shin) / (2 * thigh * far), -1, 1))
  const bend = top.clone().addScaledVector(line, thigh * Math.cos(open)).addScaledVector(pole, thigh * Math.sin(open))
  const hinge = new T.Vector3().crossVectors(line, pole).normalize()
  const upper = frame(hinge, top.clone().sub(bend).normalize()), lower = frame(hinge, bend.clone().sub(top.clone().addScaledVector(line, far)).normalize())
  hip.quaternion.copy(worldTurn(hip.parent!).invert()).multiply(upper)
  knee.quaternion.copy(upper.clone().invert()).multiply(lower)
  ankle.quaternion.copy(lower.clone().invert()).multiply(foot)
}

// Close a hand round a bar: reach, see where the fingers would wrap, and reach again until the bar, not the
// wrist, is where the grip closes. at and along are a point on the bar and its direction, in the world.
function hold(body: Person, side: Side, at: T.Vector3, along: T.Vector3) {
  const aim = at.clone(), out = new T.Vector3(), elbow = new T.Vector3(side === 'L' ? -.75 : .75, -1, .2)
  for (let pass = 0; pass < 4; pass++) {
    body.reach(side, aim, elbow)
    body.model.updateMatrixWorld(true)
    aim.add(at.clone().sub(body.grip(side, along, out)).multiplyScalar(.9))
  }
  body.close(side, .9)
}

// A sweat towel round his neck: bunched behind it, flat over the collar bones, the ends hanging straight down
// from the leaning chest, one longer than the other. Built in the space of into from where the bones are now.
// (The handcart porter wears one made the same way; his is private to that file.)
function towel(body: Person, into: T.Object3D) {
  const b = body.bones, w = (o: T.Object3D) => o.getWorldPosition(new T.Vector3())
  const turn = worldTurn(b.torso), fwd = new T.Vector3(0, 0, -1).applyQuaternion(turn), up = new T.Vector3(0, 1, 0).applyQuaternion(turn), down = new T.Vector3(0, -1, 0)
  const neck = w(b.neck), shoulder = { L: w(b.armL), R: w(b.armR) }
  const at = (base: T.Vector3, f: number, u: number, d = 0) => base.clone().addScaledVector(fwd, f).addScaledVector(up, u).addScaledVector(down, d)
  const side = (s: Side, hang: number) => {
    const base = neck.clone().lerp(shoulder[s], .4)
    return [at(base, .125, -.075, hang), at(base, .125, -.075, hang * .45), at(base, .112, -.04), at(base, .058, .036), at(base, -.035, .044)]
  }
  const path = new T.CatmullRomCurve3([...side('L', .2), at(neck, -.092, 0), ...side('R', .29).reverse()], false, 'centripetal')
  const core = at(neck, 0, -.06), rows = 56, cols = 11
  const strip = sheet(rows, cols, (i, j) => {
    const u = i / (rows - 1), p = path.getPoint(u), t = path.getTangent(u), a = j / (cols - 1) * Math.PI * 2, off = Math.abs(u - .5)
    const free = T.MathUtils.smoothstep(off, .3, .46)
    const n = p.clone().sub(core).lerp(fwd, free).projectOnPlane(t).normalize(), across = new T.Vector3().crossVectors(t, n)
    const wide = T.MathUtils.lerp(.03, .052, T.MathUtils.smoothstep(off, .05, .3)), thick = T.MathUtils.lerp(.012, .0035, T.MathUtils.smoothstep(off, .05, .35))
    const fold = Math.sin(Math.cos(a) * 4.2 + u * 11) * .007 * free
    const q = p.clone().addScaledVector(across, Math.cos(a) * wide).addScaledVector(n, Math.sin(a) * thick + fold)
    return [into.worldToLocal(q).toArray() as V3, [.06 + .88 * (Math.cos(a) * .5 + .5), u], null]
  })
  const mesh = new T.Mesh(cellUV(strip, cell('towel')), bikeSkins().pictures)
  mesh.name = 'gas-rider-towel'
  into.add(mesh)
}

// Add the rider to g. He takes his pose when g.userData.settle is called with g in the scene, or at once if the
// figure arrives after that.
export function rider(g: T.Group, mount: Mount) {
  const holder = new T.Group()
  holder.name = 'gas-rider'
  holder.rotation.y = Math.PI / 2
  g.add(holder)
  let body: Person | null = null, settled = false, posed = false
  const pose = () => {
    if (!body || !settled || posed) return
    posed = true
    holder.updateWorldMatrix(true, true)
    const b = body.bones, at = (p: V3) => g.localToWorld(new T.Vector3(...p))
    turnUps(body, holder.worldToLocal(b.kneeL.getWorldPosition(new T.Vector3())).y)
    // Lean from the hips with the back fairly straight and the head lifted.
    const lean = .44
    b.hips.rotation.set(-lean, 0, .03)
    b.torso.rotation.set(-.22, -.05, -.03)
    b.neck.rotation.x = .2
    b.head.rotation.set(.34, .1, 0)
    // Slide the whole figure so that his hips are over the saddle's nose.
    body.model.updateMatrixWorld(true)
    const now = holder.worldToLocal(b.hips.getWorldPosition(new T.Vector3())), want = holder.worldToLocal(at(mount.hips))
    body.model.position.add(want.sub(now))
    body.model.updateMatrixWorld(true)
    // Right foot driving the forward pedal down, toes a little dropped; left foot coming up behind, heel raised.
    footOn(body, 'R', at(mount.pedal.R), -.2, .1)
    footOn(body, 'L', at(mount.pedal.L), -.42, .06)
    body.model.updateMatrixWorld(true)
    for (const side of ['L', 'R'] as const) hold(body, side, at(mount.grip[side]), at(mount.bar[side]).sub(at(mount.grip[side])))
    body.model.updateMatrixWorld(true)
    towel(body, holder)
    body.update(0, .5)
  }
  const add = () => {
    body = person('clerk', { top: '#e2ded0', bottom: TROUSERS, vest: 'trousers', ownSkin: true })
    bareArms(body)
    rollTrousers(body)
    holder.add(body.model)
    pose()
  }
  // The street cast is not part of every host's loading: fetch it if the figure is not there yet.
  try { add() } catch { loadCrowd().then(add).catch(error => console.warn('fable cyclist: rider figure missing', error)) }
  const earlier = g.userData.settle as (() => void) | undefined
  g.userData.settle = () => { earlier?.(); settled = true; pose() }
}
