// Prayers before the shrine. The attendant strikes the bowl and the worshippers answer: palms together, three
// bows to the floor, incense raised, a look to a neighbour and a rest. All share one timing; each worshipper is
// a moment behind or ahead, as people are.
import * as T from 'three'
import { living } from './live'
import { steel, wood } from './things'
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
function prayingHands(self: ReturnType<typeof living>['self']) {
  const { bones, model, curl } = self
  const basis = (finger: T.Vector3, palm: T.Vector3) => new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(finger, palm, new T.Vector3().crossVectors(finger, palm)))
  const local = {} as Record<'L' | 'R', T.Quaternion>
  for (const side of ['L', 'R'] as const) {
    // Fingers fold towards the palm, which gives its direction.
    const finger = bones[`grip${side}`].position.clone().normalize()
    local[side] = basis(finger, new T.Vector3().crossVectors(curl[side], finger).normalize()).invert()
  }
  const want = new T.Vector3(), wrist = new T.Vector3(), aim = new T.Vector3(), turn = new T.Quaternion(), parent = new T.Quaternion()
  const fingers = new T.Vector3(0, .9, -.44).normalize()
  return (targets: Record<'L' | 'R', T.Vector3>, weight: number) => {
    for (const side of ['L', 'R'] as const) {
      const out = side === 'L' ? -1 : 1, hand = bones[`hand${side}`], free = bones[`arm${side}`].quaternion.clone()
      const fore = bones[`elbow${side}`].quaternion.clone()
      want.copy(targets[side])
      want.x = out * .014
      want.y -= .045
      aim.copy(want)
      for (let pass = 0; pass < 3; pass++) {
        self.reach(side, model.localToWorld(wrist.copy(aim)))
        model.updateMatrixWorld(true)
        aim.add(want).sub(model.worldToLocal(hand.getWorldPosition(wrist)))
      }
      bones[`arm${side}`].quaternion.slerp(free, 1 - weight)
      bones[`elbow${side}`].quaternion.slerp(fore, 1 - weight)
      model.updateMatrixWorld(true)
      model.getWorldQuaternion(turn).multiply(basis(fingers, aim.set(-out, 0, 0).projectOnPlane(fingers).normalize())).multiply(local[side])
      hand.parent!.getWorldQuaternion(parent).invert()
      hand.quaternion.slerp(parent.multiply(turn), weight)
    }
    model.updateMatrixWorld(true)
  }
}

// Whether the palms are together in a beat of the prayer.
const together = (beat: string) => beat !== 'look' && beat !== 'rest' && !beat.startsWith('bow')

function worshipper(who: PersonName, top: string, clip: Clip, late: number) {
  return () => {
    const { g, self, motion, run } = living(who, { top }, clip)
    const { bones } = self
    self.model.scale.setScalar(.88)
    const sticks = clip === incense ? joss() : null
    const haze = sticks && fumes()
    if (sticks) g.add(sticks, haze!.mesh)
    const palm = palmsOf(g, bones), L = new T.Vector3(), R = new T.Vector3()
    const pray = prayingHands(self), targets = { L: new T.Vector3(), R: new T.Vector3() }
    const beats = clip.beats, fingers = new T.Vector3()
    run((clock, dt) => {
      const time = clock + late
      const now = motion.apply(time, (now, left, right) => {
        const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
        // Three small shakes of the joined hands, a pause, three more.
        if (now.beat === 'offer' || now.beat === 'pray') {
          const shake = Math.max(0, Math.sin(held * 2 * Math.PI * 1.2)) * work * ease(Math.sin(held * 1.5 + late * 3) * 2 + .6) * (now.beat === 'offer' ? 1 : .4)
          for (const hand of [left, right]) hand.y += .05 * shake, hand.z -= .03 * shake
        }
        // Palms right down on the floor in the deep bow.
        if (!sticks && now.beat.startsWith('bow')) for (const hand of [left, right]) hand.y -= .07 * ease((t - now.travel * .6) / .5)
        // Swaying a little on the knees while the words are said.
        if (now.beat === 'up' || now.beat === 'up2' || now.beat === 'pray') for (const hand of [left, right]) hand.y += .022 * Math.sin(held * (2.3 + late)) * work
        targets.L.copy(left)
        targets.R.copy(right)
      })
      const beat = now.beat, t = now.t
      bones.torso.rotateX(.022 * Math.sin(time * 1.5 + late * 7))
      bones.torso.rotateZ(.025 * Math.sin(time * .7 + late * 11))
      // Flat on the floor in the deep bow, and lying down the thighs at rest.
      const floor = !sticks && beat.startsWith('bow') ? ease((t - now.travel * .6) / .5) : 0
      const lap = beat === 'rest' || beat === 'look' ? ease(t / now.travel) : 0
      for (const side of ['L', 'R'] as const) bones[`hand${side}`].rotation.set(.95 * floor - .55 * lap, (side === 'L' ? -1.45 : 1.45) * floor, 0, 'XYZ')
      const joined = together(beat), before = together(beats[(now.index + beats.length - 1) % beats.length].pose)
      const s = ease(t / now.travel)
      const flat = (before ? 1 - s : 0) + (joined ? s : 0)
      if (flat > 0) pray(targets, flat)
      self.close('L', joined ? .06 : .12)
      self.close('R', joined ? .06 : .12)
      self.update(time, dt, beat === 'look' ? .7 * ease(t / 1.4) : 0)
      if (sticks) {
        g.updateMatrixWorld(true)
        palm('L', L)
        palm('R', R)
        // Joined hands stand upright, so the sticks go between the knuckles.
        for (const [side, out] of [['L', L], ['R', R]] as const)
          out.lerp(g.worldToLocal(bones[`grip${side}`].getWorldPosition(fingers)), flat)
        // Between both palms while praying; in the right hand alone when the left goes to the knee.
        const alone = beat === 'look' ? ease(t / .6) : beat === 'rest' ? 1 : beat === 'pray' ? 1 - ease(t / .8) : 0
        sticks.position.lerpVectors(L, R, .5 + .5 * alone)
        // Held upright; laid before them while they bow.
        const down = .3 * (beat.startsWith('bow') ? ease(t / now.travel) : beat.startsWith('up') || beat === 'rise' ? 1 - ease(t / now.travel) : 0)
        sticks.position.y -= .03
        sticks.rotation.set(-.15 + 1.6 * down, 0, 0)
        haze!.rise(time, sticks)
        self.close('R', .06 + .7 * alone)
      }
    })
    return g
  }
}

function attendant() {
  const { g, self, motion, run } = living('porter', { top: '#a86a48' }, attending as Clip)
  const { bones } = self
  const bowl = new T.Mesh(new T.SphereGeometry(.065, 20, 8, 0, Math.PI * 2, Math.PI * .55, Math.PI * .45), brass)
  const rod = new T.Mesh(new T.CylinderGeometry(.008, .008, .2, 8), wood)
  g.add(bowl, rod)
  const palm = palmsOf(g, bones), L = new T.Vector3(), R = new T.Vector3(), tip = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  const axis = new T.Vector3(), q = new T.Vector3()
  run((time, dt) => {
    let swing = 0
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t, held = t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .4)
      if (now.beat === 'pray' || now.beat === 'up' || now.beat === 'up2' || now.beat === 'offer') {
        // Draw back and strike.
        const u = (Math.max(0, held) % 2.4) / 2.4
        swing = work * (u < .5 ? ease(u / .5) : 1 - ease((u - .5) / .12))
        right.y += .09 * swing
        right.x += .04 * swing
      }
    })
    const beat = now.beat, t = now.t
    // Palm up under the bowl.
    bones.handL.rotation.set(0, 1.45, 0)
    self.close('L', .35)
    self.close('R', .9)
    self.update(time, dt, beat === 'look' ? .6 * ease(t / 1.3) : 0)
    g.updateMatrixWorld(true)
    palm('L', L)
    palm('R', R)
    bowl.position.copy(L)
    bowl.position.y += .088
    // The striker's head meets the rim when the stroke lands.
    tip.copy(L).add(new T.Vector3(.0, .04, .0)).sub(R).normalize()
    // The fist closes round the striker.
    axis.subVectors(g.localToWorld(axis.copy(R).add(tip)), g.localToWorld(q.copy(R)))
    g.worldToLocal(self.grip('R', axis, R))
    tip.copy(L).add(q.set(0, .04, 0)).sub(R).normalize()
    rod.position.copy(R).addScaledVector(tip, .06)
    rod.quaternion.setFromUnitVectors(up, tip)
  })
  return g
}

export const altar: Record<string, () => T.Object3D> = {
  worshipper1: worshipper('elder', '#b8774c', incense as Clip, .25),
  worshipper2: worshipper('clerk', '#8a6a52', palms as Clip, -1.15),
  worshipper3: worshipper('porter', '#c49a6a', palms as Clip, -.55),
  attendant,
}
