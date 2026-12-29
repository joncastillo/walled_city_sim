// Prayers before the shrine. The attendant strikes the bowl and the worshippers answer: palms together, three
// bows to the floor, incense raised, a look to a neighbour and a rest. All share one timing; each worshipper is
// a moment behind or ahead, as people are.
import * as T from 'three'
import { contactShadow } from '../../vehicles/contact-shadow'
import { living } from './live'
import { wood } from './things'
import { holder } from './hold'
import { holdOf, palmOf, palmRound } from '../people/pose'
import { either, FINGERS, HAND_SHAPES, mixShapes, rod, type HandShape } from '../people/hand'
import { idle, inGrip, loose } from './fingerwork'
import type { Clip } from '../people/clip'
import type { PersonName } from '../people'
import incense from './altar-incense-motion.json'
import palms from './altar-palms-motion.json'
import attending from './altar-attendant-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const brass = new T.MeshStandardMaterial({ color: '#b08a3e', metalness: .65, roughness: .35, side: T.DoubleSide })
const ember = new T.MeshBasicMaterial({ color: '#ff8a3c' })
const red = new T.MeshStandardMaterial({ color: '#8f2f26', roughness: .8 })

function joss() {
  const g = new T.Group()
  for (const i of [-1, 0, 1]) {
    const stick = new T.Group()
    for (const [material, y, length, r] of [[red, .02, .12, .0032], [wood, .17, .18, .002], [ember, .263, .008, .0034]] as const) {
      const part = new T.Mesh(new T.CylinderGeometry(r, r, length, 5), material)
      part.position.y = y
      stick.add(part)
    }
    stick.rotation.z = i * .07
    g.add(stick)
  }
  return g
}

// Thin threads of smoke off the three glowing tips: faint puffs that rise, spread and thin out.
const smoke = new T.MeshBasicMaterial({ color: '#d8d4cc', transparent: true, opacity: .09, depthWrite: false })
function fumes() {
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), smoke, 120)
  mesh.frustumCulled = false
  // Rewritten every frame, so the batcher must leave it alone.
  mesh.userData.live = true
  const at = new T.Matrix4(), place = new T.Vector3(), size = new T.Vector3(), none = new T.Quaternion()
  function rise(time: number, sticks: T.Object3D) {
    sticks.updateMatrix()
    for (let i = 0; i < mesh.count; i++) {
      const stick = i % 3 - 1, life = (time * .45 + i / mesh.count * 3 + stick * .21 + 1) % 1
      // From the tip of this stick, then straight up and wavering more the higher it gets.
      place.set(-.265 * Math.sin(stick * .07), .268, 0).applyMatrix4(sticks.matrix)
      place.x += .03 * life * Math.sin(time * 1.7 + life * 7 + stick)
      place.z += .025 * life * Math.cos(time * 1.3 + life * 6 + stick * 2)
      place.y += .34 * life
      mesh.setMatrixAt(i, at.compose(place, none, size.set(1, 4.5, 1).multiplyScalar((.0025 + .007 * life) * Math.min(1, life * 8) * (1 - life * life))))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, rise }
}

function palmsOf(g: T.Object3D, bones: ReturnType<typeof living>['self']['bones']) {
  const q = new T.Vector3()
  return (side: 'L' | 'R', out: T.Vector3) => {
    g.worldToLocal(bones[`hand${side}`].getWorldPosition(out))
    g.worldToLocal(bones[`elbow${side}`].getWorldPosition(q))
    return out.addScaledVector(q.subVectors(out, q).normalize(), .07)
  }
}

// Stand both hands up flat against each other: fingers up and a little forward, thumbs towards the chest. The
// clip brings the palms to one point, so the arms reach again until the wrists sit just below and beside it.
function prayingHands(self: ReturnType<typeof living>['self'], gap: number) {
  const { bones, model, curl } = self
  const basis = (finger: T.Vector3, palm: T.Vector3) => new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(finger, palm, new T.Vector3().crossVectors(finger, palm)))
  const local = {} as Record<'L' | 'R', T.Quaternion>
  for (const side of ['L', 'R'] as const) {
    // Fingers fold towards the palm, which gives its direction.
    const finger = bones[`grip${side}`].position.clone().normalize()
    const normal = new T.Vector3().crossVectors(curl[side], finger).normalize()
    if (!gap) {
      // The thumb points out of the palm. Use the row of knuckles for the plane of the open hand.
      const across = bones[`grip4${side}`].position.clone().sub(bones[`grip1${side}`].position)
      across.projectOnPlane(finger).normalize()
      normal.lerp(normal.clone().projectOnPlane(across).normalize(), .86).normalize()
    }
    local[side] = basis(finger, normal).invert()
  }
  const want = new T.Vector3(), wrist = new T.Vector3(), aim = new T.Vector3(), turn = new T.Quaternion(), parent = new T.Quaternion()
  // The heels part before the hands turn down. Keep the two end orientations in model space.
  const poses = (out: number) => {
    const up = new T.Vector3(gap ? 0 : -out * .156, .9, -.44).normalize()
    const forward = new T.Vector3(-out * .15, -.14, -1).normalize()
    return {
      joined: basis(up, new T.Vector3(-out, 0, 0).projectOnPlane(up).normalize()),
      down: basis(forward, new T.Vector3(0, -1, 0).projectOnPlane(forward).normalize()),
    }
  }
  const pose = { L: poses(-1), R: poses(1) }, facing = new T.Quaternion()
  return (targets: Record<'L' | 'R', T.Vector3>, weight: number, bow = 0) => {
    for (const side of ['L', 'R'] as const) {
      const out = side === 'L' ? -1 : 1, hand = bones[`hand${side}`], free = bones[`arm${side}`].quaternion.clone()
      const fore = bones[`elbow${side}`].quaternion.clone()
      want.copy(targets[side])
      // Sticks stand between the palms, so those stop a stick short of each other.
      want.x = out * (gap ? .014 + gap / 2 : .040)
      want.y -= .045
      if (!gap) {
        want.x += out * (.11 * ease(bow * 1.6) + .145 * (1 - weight))
        want.y = Math.max(.038, want.y)
        want.lerp(aim.set(out * .15, .038, -.435), ease((bow - .55) / .45))
      }
      aim.copy(want)
      for (let pass = 0; pass < 3; pass++) {
        self.reach(side, model.localToWorld(wrist.copy(aim)))
        model.updateMatrixWorld(true)
        aim.add(want).sub(model.worldToLocal(hand.getWorldPosition(wrist)))
      }
      bones[`arm${side}`].quaternion.slerp(free, 1 - weight)
      bones[`elbow${side}`].quaternion.slerp(fore, 1 - weight)
      model.updateMatrixWorld(true)
      facing.copy(pose[side].joined).slerp(pose[side].down, ease((bow - .12) / .8))
      model.getWorldQuaternion(turn).multiply(facing).multiply(local[side])
      hand.parent!.getWorldQuaternion(parent).invert()
      hand.quaternion.slerp(parent.multiply(turn), weight)
    }
    model.updateMatrixWorld(true)
  }
}

// The fingers of joined hands, straight and together: each finger is turned until its tip comes to the middle
// plane, so the two hands lie flat on one another and no finger passes into the other hand. Call with the hands
// joined. gap: the thickness of what stands between them.
function joinedFingers(self: ReturnType<typeof living>['self'], gap: number) {
  const { model, bones } = self
  const out = {} as Record<'L' | 'R', HandShape>
  model.updateMatrixWorld(true)
  for (const side of ['L', 'R'] as const) {
    const way = side === 'L' ? -1 : 1, hand = bones[`hand${side}`], at = new T.Vector3()
    let shape: HandShape = { ...HAND_SHAPES.flat, thumb: [.2, -.15, 0, .05] }
    for (const which of [...FINGERS, 'thumb'] as const) {
      model.worldToLocal(hand.localToWorld(at.copy(self.jointsIn(side, which, shape)[3])))
      at.x = way * ((which === 'thumb' ? .011 : .0085) + gap / 2)
      shape = self.fingerTo(side, which, hand.worldToLocal(model.localToWorld(at)), shape)
    }
    out[side] = shape
  }
  return out
}

// Kneeling: the knees stay where they rest on the floor and the hips swing about them, so a deep bow does not
// drive the knees through the boards or lift them on the way up. Call after the clip has posed the legs.
function kneeling(self: ReturnType<typeof living>['self'], motion: ReturnType<typeof living>['motion']) {
  const { bones, model } = self
  motion.apply(0)
  const down = (['L', 'R'] as const).map(side => ({
    hip: bones[`hip${side}`], knee: bones[`knee${side}`], ankle: bones[`ankle${side}`],
    rest: model.worldToLocal(bones[`knee${side}`].getWorldPosition(new T.Vector3())), at: new T.Vector3(), foot: new T.Vector3(), sole: new T.Quaternion(),
  }))
  // Both at the height a kneecap rests on its mat.
  for (const leg of down) leg.rest.y = .108
  const hip = new T.Vector3(), mid = new T.Vector3(), knees = new T.Vector3(), from = new T.Vector3(), to = new T.Vector3()
  const turn = new T.Quaternion(), world = new T.Quaternion(), above = new T.Quaternion()
  const length = down[0].knee.position.length()
  // Turn a bone so that its child lands towards a point in the world.
  const point = (bone: T.Object3D, child: T.Object3D, target: T.Vector3) => {
    bone.getWorldPosition(from)
    turn.setFromUnitVectors(child.getWorldPosition(to).sub(from).normalize(), from.subVectors(target, from).normalize())
    bone.getWorldQuaternion(world).premultiply(turn)
    bone.quaternion.copy(bone.parent!.getWorldQuaternion(above).invert().multiply(world))
    bone.updateMatrixWorld(true)
  }
  return () => {
    model.updateMatrixWorld(true)
    mid.set(0, 0, 0)
    knees.set(0, 0, 0)
    for (const leg of down) {
      model.localToWorld(leg.at.copy(leg.rest))
      knees.addScaledVector(leg.at, .5)
      mid.addScaledVector(leg.hip.getWorldPosition(hip), .5)
      leg.ankle.getWorldPosition(leg.foot)
      leg.ankle.getWorldQuaternion(leg.sole)
    }
    const thigh = length * model.getWorldScale(to).y
    hip.subVectors(mid, knees).setLength(thigh).add(knees).sub(mid)
    bones.hips.getWorldPosition(from).add(hip)
    bones.hips.position.copy(bones.hips.parent!.worldToLocal(from))
    model.updateMatrixWorld(true)
    for (const leg of down) {
      point(leg.hip, leg.knee, leg.at)
      point(leg.knee, leg.ankle, leg.foot)
      leg.ankle.quaternion.copy(leg.ankle.parent!.getWorldQuaternion(above).invert().multiply(leg.sole))
    }
    model.updateMatrixWorld(true)
  }
}

// Across the three sticks together, and their painted ends one at a time.
const BUNDLE = .007, STICKS = .0066

function worshipper(who: PersonName, top: string, clip: Clip, late: number) {
  return () => {
    const { g, self, motion, run } = living(who, { top }, clip)
    const { bones } = self
    self.model.scale.setScalar(.88)
    const sticks = clip === incense ? joss() : null
    const haze = sticks && fumes()
    if (sticks) g.add(sticks, haze!.mesh)
    const palm = palmsOf(g, bones), L = new T.Vector3(), R = new T.Vector3()
    const kneel = kneeling(self, motion)
    const hold = holder(self), grasp = new T.Vector3(), along = new T.Vector3(), ahead = new T.Vector3(-.55, -.15, -.82)
    const gap = sticks ? STICKS : 0
    const pray = prayingHands(self, gap), targets = { L: new T.Vector3(), R: new T.Vector3() }
    const fingers = new T.Vector3()
    if (sticks) {
      // Fit the fingers once to the incense bundle.
      motion.apply(3, (_, left, right) => {
        kneel()
        targets.L.copy(left)
        targets.R.copy(right)
      })
      pray(targets, 1)
    }
    // The finger pads share a plane. The thumbs turn in opposite directions about the hand's Y axis.
    const pressed = (side: 'L' | 'R', floor = false): HandShape => ({
      index: [.28, -.05, 0], middle: [.19, -.05, 0], ring: [.16, -.04, 0], little: [-.04, 0, 0],
      thumb: [side === 'L' ? .96 : -.82, floor ? .26 : .12, 0, 0], spread: floor ? .055 : 0,
    })
    const joinedShape = sticks ? joinedFingers(self, gap) : { L: pressed('L'), R: pressed('R') }
    // And the right fist round the bundle, as it is turned when that hand holds it alone.
    const upright = new T.Vector3(0, 1, -.28), flatAhead = ahead.clone().projectOnPlane(upright.clone().normalize())
    const fist = inGrip('R', flatAhead, palmRound('R', flatAhead.clone().normalize(), upright.clone().normalize()))
    const along3 = fist.way(upright)
    const held = self.wrap('R', rod(holdOf('R').addScaledVector(along3, -.05), holdOf('R').addScaledVector(along3, .05), BUNDLE), { most: 'wrapThin', free: 'wrapThin' })
    // Palms spread a little on the floor.
    const onFloor = { L: pressed('L', true), R: pressed('R', true) }
    const shadows = sticks ? [] : (['L', 'R'] as const).map(side => {
      const shade = contactShadow(.15, .275, .0006)
      shade.material = shade.material.clone()
      shade.userData.live = true
      shade.rotateZ(side === 'L' ? -.15 : .15)
      g.add(shade)
      const centre = new T.Vector3()
      return () => {
        // Fade out as the hand lifts. Keep the patch on the mat as the wrist turns.
        g.worldToLocal(bones[`hand${side}`].localToWorld(centre.set(0, -.074, 0)))
        shade.visible = centre.y < .095
        if (shade.visible) {
          shade.position.x = centre.x
          shade.position.z = centre.z
          shade.material.opacity = .85 * ease((.095 - centre.y) / .065)
        }
      }
    })
    run((clock, dt) => {
      const time = clock + late
      const now = motion.apply(time, (now, left, right) => {
        kneel()
        const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
        // Three small shakes of the joined hands, a pause, three more.
        if (now.beat === 'offer' || now.beat === 'pray') {
          const shake = Math.max(0, Math.sin(held * 2 * Math.PI * 1.2)) * work * ease(Math.sin(held * 1.5 + late * 3) * 2 + .6) * (now.beat === 'offer' ? 1 : .4)
          for (const hand of [left, right]) hand.y += .05 * shake, hand.z -= .03 * shake
        }
        // Swaying a little on the knees while the words are said.
        if (now.beat === 'up' || now.beat === 'up2' || now.beat === 'pray') for (const hand of [left, right]) hand.y += .022 * Math.sin(held * (2.3 + late)) * work
        targets.L.copy(left)
        targets.R.copy(right)
      })
      const beat = now.beat, t = now.t
      bones.torso.rotateX(.022 * Math.sin(time * 1.5 + late * 7))
      bones.torso.rotateZ(.025 * Math.sin(time * .7 + late * 11))
      // Flat on the floor in the deep bow, and lying down the thighs at rest.
      const s = ease(t / now.travel)
      const bow = sticks ? 0 : beat.startsWith('bow') ? s : beat.startsWith('up') || beat === 'rise' ? 1 - s : 0
      const floor = ease((bow - .5) / .5)
      const lap = beat === 'look' ? s : beat === 'rest' ? 1 : beat === 'pray' ? 1 - s : 0
      for (const side of ['L', 'R'] as const) bones[`hand${side}`].rotation.set(-.55 * lap, 0, 0, 'XYZ')
      const flat = 1 - lap
      // The clip's second bow is shallower. Bring the shoulders within arm's reach before planting the hands.
      if (bow > 0) bones.torso.rotateX(-(beat === 'bow2' || beat === 'up2' ? .48 : .25) * floor)
      if (flat > 0) pray(targets, flat, bow)
      // Between both palms while praying; in the right hand alone when the left goes to the knee.
      const alone = !sticks ? 0 : beat === 'look' ? ease(t / .55) : beat === 'rest' ? 1 : beat === 'pray' ? 1 - ease(t / now.travel * 2.2 - 1.2) : 0
      hold.round('R', targets.R, along.set(0, 1, -.28), ahead, alone, .35)
      for (const [side, phase] of [['L', late * 5], ['R', late * 5 + 2.3]] as const) {
        const fisted = side === 'R' ? alone : 0
        const press = bow ? mixShapes(joinedShape[side], onFloor[side], bow) : joinedShape[side]
        let shape = mixShapes(idle(time, phase), press, flat)
        if (fisted > 0) shape = mixShapes(shape, held, fisted)
        self.shape(side, shape)
        loose(self, side, time, phase, (1 - flat) * (1 - floor) * (1 - fisted))
      }
      self.update(time, dt, beat === 'look' ? .7 * ease(t / 1.4) : 0)
      for (const shade of shadows) shade()
      if (sticks) {
        g.updateMatrixWorld(true)
        palm('L', L)
        palm('R', R)
        // Joined hands stand upright, so the sticks go between the knuckles.
        for (const [side, out] of [['L', L], ['R', R]] as const)
          out.lerp(g.worldToLocal(bones[`grip${side}`].getWorldPosition(fingers)), flat)
        sticks.position.lerpVectors(L, R, .5)
        if (alone > 0) sticks.position.lerp(g.worldToLocal(bones.handR.localToWorld(grasp.copy(holdOf('R')))), alone)
        // Held upright; laid before them while they bow. The fist holds them part way up the painted ends.
        const down = .3 * (beat.startsWith('bow') ? ease(t / now.travel) : beat.startsWith('up') || beat === 'rise' ? 1 - ease(t / now.travel) : 0)
        const tilt = -.15 + 1.6 * down + .43 * alone
        // Between the palms the three fan front to back; in the fist they open out again.
        sticks.rotation.set(tilt, Math.PI / 2 * (1 - alone), 0)
        sticks.position.y -= .03 * Math.cos(tilt)
        sticks.position.z -= .03 * Math.sin(tilt)
        haze!.rise(time, sticks)
      }
    })
    return g
  }
}

// The bowl rests on the flat of the left palm; the right fist holds the striker, whose padded head meets the rim.
const RIM = .065, HANDLE = .15

// Keep only triangles near the open hand. Check their interiors too: a curved bowl can
// cut through a fingertip even when all three corners of the triangle clear the brass.
function bowlSupport(model: T.Object3D, hand: T.Object3D, middle: T.Vector3) {
  const patches: { mesh: T.SkinnedMesh, vertices: Map<number, T.Vector3>, faces: T.Triangle[] }[] = []
  const inverse = hand.matrixWorld.clone().invert()
  model.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return
    const positions = mesh.geometry.getAttribute('position'), index = mesh.geometry.index
    const vertices = new Map<number, T.Vector3>(), faces: T.Triangle[] = []
    const local = inverse.clone().multiply(mesh.matrixWorld)
    const point = new T.Vector3()
    for (let i = 0; i < positions.count; i++) {
      mesh.applyBoneTransform(i, point.fromBufferAttribute(positions, i)).applyMatrix4(local)
      if (point.distanceToSquared(middle) < .16 ** 2) vertices.set(i, point.clone())
    }
    if (!vertices.size) return
    const at = (i: number) => vertices.get(index ? index.getX(i) : i)
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2)
      if (a && b && c) faces.push(new T.Triangle(a, b, c))
    }
    patches.push({ mesh, vertices, faces })
  })
  const nearest = new T.Vector3(), local = new T.Matrix4()
  return (seat: T.Vector3, curled = false) => {
    if (curled) hand.updateWorldMatrix(true, true)
    for (const { mesh, vertices, faces } of patches) {
      if (curled) {
        const positions = mesh.geometry.getAttribute('position')
        local.multiplyMatrices(inverse, mesh.matrixWorld)
        for (const [i, v] of vertices) mesh.applyBoneTransform(i, v.fromBufferAttribute(positions, i)).applyMatrix4(local)
      }
      for (const face of faces) {
        face.closestPointToPoint(seat, nearest)
        if (nearest.distanceToSquared(seat) < (RIM + .0005) ** 2) return false
      }
    }
    return true
  }
}

function attendant() {
  const { g, self, motion, run } = living('porter', { top: '#a86a48' }, attending as Clip)
  const { bones, model } = self
  const bowl = new T.Group()
  bowl.add(new T.Mesh(new T.SphereGeometry(RIM, 28, 10, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), brass))
  const lip = new T.Mesh(new T.TorusGeometry(RIM * Math.sin(Math.PI * .55), .0028, 6, 40).rotateX(Math.PI / 2), brass)
  lip.position.y = RIM * Math.cos(Math.PI * .55)
  bowl.add(lip)
  // The striker lies along +y from where the fist holds it.
  const striker = new T.Group()
  const handle = new T.Mesh(new T.CylinderGeometry(.008, .0105, HANDLE + .05, 10), wood)
  handle.position.y = (HANDLE - .05) / 2
  const pad = new T.Mesh(new T.SphereGeometry(.015, 14, 10), red)
  pad.position.y = HANDLE
  striker.add(handle, pad)
  g.add(bowl, striker)
  const hold = holder(self), up = new T.Vector3(0, 1, 0)
  const under = new T.Vector3(), centre = new T.Vector3(), rim = new T.Vector3(), way = new T.Vector3(), grasp = new T.Vector3()
  const along = new T.Vector3(), ahead = new T.Vector3(-.3, -.3, -.9), carry = new T.Vector3()
  const turned = new T.Quaternion(), standing = new T.Quaternion()
  const fingers = new T.Vector3(), palmUp = new T.Vector3()
  const strikes = (beat: string) => beat === 'pray' || beat === 'up' || beat === 'up2' || beat === 'offer'
  // The left arm brings its palm to the clip's point, level, fingers in across the body.
  function holdBowl() {
    bones.handL.getWorldPosition(under)
    model.worldToLocal(under)
    model.worldToLocal(bones.elbowL.getWorldPosition(way))
    under.addScaledVector(way.subVectors(under, way).normalize(), .06)
    // Clear of their shirt front.
    under.z -= .025
    hold.place('L', under, fingers.set(.65, -.05, -.89), palmUp.set(0, 1, 0), 1, .2)
  }
  // Fit the left hand to the bowl once, with the arm as it is in the prayer.
  motion.apply(3)
  holdBowl()
  const open: HandShape = { ...HAND_SHAPES.flat, spread: .2, thumb: [.1, .3, 0, 0] }
  self.shape('L', open)
  g.updateMatrixWorld(true)
  const normal = palmOf('L'), seat = new T.Vector3(0, -.062, 0)
  const clear = bowlSupport(model, bones.handL, seat)
  // Settle onto the palm first. Keep that contact and ease the curl back if the
  // real pads are thicker than the joint radii used by wrap().
  let low = .008, high = .05
  for (let i = 0; i < 10; i++) {
    const height = (low + high) / 2
    seat.copy(normal).multiplyScalar(RIM + height).setY(-.062)
    if (clear(seat)) high = height
    else low = height
  }
  seat.copy(normal).multiplyScalar(RIM + high).setY(-.062)
  const closed = self.wrap('L', p => p.distanceTo(seat) - RIM - .002, {
    from: open, most: { ...HAND_SHAPES.wrapThin, thumb: [1.1, .3, .7, .7] }, free: 'bowl',
  })
  let cupped = closed
  self.shape('L', closed)
  if (!clear(seat, true)) {
    let loose = 0, tight = 1
    for (let i = 0; i < 8; i++) {
      const amount = (loose + tight) / 2
      self.shape('L', mixShapes(open, closed, amount))
      if (clear(seat, true)) loose = amount
      else tight = amount
    }
    cupped = mixShapes(open, closed, loose)
    self.shape('L', cupped)
  }
  const beats = (attending as Clip).beats
  // The fist round the striker's handle, fitted with the arm where it strikes from, the wrist turned as far as it
  // will go. The thumb laps over the fingers.
  along.set(-1, -.08, -.35).normalize()
  model.worldToLocal(bones.handL.localToWorld(grasp.copy(seat)))
  grasp.add(way.set(1, 0, .45).normalize().multiplyScalar(RIM + .013))
  grasp.y += lip.position.y + .004
  grasp.addScaledVector(along, -HANDLE)
  hold.round('R', grasp, along, ahead, 1, .35)
  self.shape('R', 'flat')
  g.updateMatrixWorld(true)
  const axis = along.clone().applyQuaternion(model.getWorldQuaternion(new T.Quaternion()))
    .applyQuaternion(bones.handR.getWorldQuaternion(new T.Quaternion()).invert())
  const bar = rod(holdOf('R').addScaledVector(axis, -.05), holdOf('R').addScaledVector(axis, .02), .0098)
  const fist: HandShape = { ...self.wrap('R', bar, { most: 'wrapThin', free: 'wrapThin' }), thumb: HAND_SHAPES.wrapThin.thumb }
  // The wrist stops short of the angle asked, so the arm is moved by what the striker's head would then miss.
  const miss = new T.Vector3(), aimed = new T.Vector3(), lies = new T.Vector3(), lay = new T.Quaternion()
  for (let pass = 0; pass < 3; pass++) {
    hold.round('R', aimed.copy(grasp).add(miss), along, ahead, 1, .35)
    g.updateMatrixWorld(true)
    lies.copy(axis).applyQuaternion(bones.handR.getWorldQuaternion(lay)).applyQuaternion(model.getWorldQuaternion(lay).invert())
    model.worldToLocal(bones.handR.localToWorld(aimed.copy(holdOf('R')))).addScaledVector(lies, HANDLE)
    miss.add(grasp).addScaledVector(along, HANDLE).sub(aimed)
  }
  run((time, dt) => {
    let lift = 0, ring = 0
    const now = motion.apply(time, (now, _, right) => {
      // Breathing.
      bones.torso.rotateX(.018 * Math.sin(time * 1.45))
      model.updateMatrixWorld(true)
      const held = now.t - now.travel, work = strikes(now.beat) ? ease(held / .5) * ease((now.hold - held) / .4) : 0
      // Draw back, strike, and let it spring off the rim.
      const u = (Math.max(0, held) % 2.4) / 2.4
      const s = u < .5 ? .25 + .75 * ease((u - .12) / .38) : u < .62 ? 1 - ((u - .5) / .12) ** 2 : .25 * ease((u - .62) / .16)
      lift = .25 + work * (s - .25)
      ring = held > 0 && u >= .62 ? work * Math.exp(-(u - .62) * 9) : 0
      carry.copy(right)
    })
    const beat = now.beat, t = now.t
    // Left palm up and level under the bowl; the bowl stays in the hollow it was fitted to.
    holdBowl()
    self.shape('L', cupped)
    model.updateMatrixWorld(true)
    g.worldToLocal(bones.handL.localToWorld(bowl.position.copy(seat)))
    bowl.rotation.set(0, 0, .02 * ring * Math.sin(time * 55))
    // Where the head lands, on the side of the rim nearest the right hand, in the body's own space.
    model.worldToLocal(g.localToWorld(centre.copy(bowl.position)))
    way.set(1, 0, .45).normalize()
    rim.copy(centre).addScaledVector(way, RIM + .013)
    rim.y += lip.position.y + .004
    along.set(-1, -.08, -.35).normalize()
    grasp.copy(rim).addScaledVector(along, -HANDLE)
    grasp.add(miss)
    grasp.x += .07 * lift
    grasp.y += .05 * lift
    grasp.z += .02 * lift
    along.y += .5 * lift
    // Between strikes the arm is free: the striker is lowered and points ahead.
    const w = ease(t / now.travel), striking = strikes(beat) ? 1 : 0, before = strikes(beats[(now.index + beats.length - 1) % beats.length].pose) ? 1 : 0
    const free = 1 - (before + (striking - before) * w)
    grasp.lerp(carry, free)
    along.normalize().lerp(way.set(-.35, -.3, -1).normalize(), free).normalize()
    hold.round('R', grasp, along, ahead, 1, .35)
    // The fingers give a little as the striker springs off the rim.
    self.shape('R', mixShapes(fist, HAND_SHAPES.rest, .05 * ring))
    self.update(time, dt, beat === 'look' ? .6 * ease(t / 1.3) * ease((now.travel + now.hold - t) / .8) : 0)
    model.updateMatrixWorld(true)
    // The breath has moved the hand since the bowl was last placed under the striker.
    g.worldToLocal(bones.handL.localToWorld(bowl.position.copy(seat)))
    bones.handR.localToWorld(striker.position.copy(holdOf('R')))
    g.worldToLocal(striker.position)
    // Along the fist as the hand really lies, so the handle never leaves the fingers.
    way.copy(axis).applyQuaternion(bones.handR.getWorldQuaternion(turned)).applyQuaternion(g.getWorldQuaternion(standing).invert())
    striker.quaternion.setFromUnitVectors(up, way.normalize())
  })
  return g
}

export const altar: Record<string, () => T.Object3D> = {
  worshipper1: worshipper('elder', '#b8774c', incense as Clip, .25),
  worshipper2: worshipper('clerk', '#8a6a52', palms as Clip, -1.15),
  worshipper3: worshipper('porter', '#c49a6a', palms as Clip, -.55),
  attendant,
}
