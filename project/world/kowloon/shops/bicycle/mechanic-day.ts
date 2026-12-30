// The cycle mechanic's round, one 48 s loop: he spins the rear wheel and listens for the rub, trues a spoke, stretches,
// fetches his spanner from the counter, tightens the crank, turns the pedals by hand and wipes up. The body is an NVIDIA
// MotionBricks take (tools/motion/mechanic-takes.py). Positions are in the shop's own metres.
import * as T from 'three'
import { person } from '../../../../components/characters/people'
import { cradle } from '../../../../components/characters/people/holds'
import type { Side } from '../../../../components/characters/people/skeleton'
import { spanner } from '../../../../components/props/cycle-shop'
import { rag } from '../../../../components/props/cycle-shop/goods'
import { ease, faceOf, handTurn, holdOf, palmRound } from '../../../../components/characters/people/pose'
import { actor, g, over, runsDay, UP, v, type Grasp, type Track } from '../../studies/shops/actor'
import { block, type Solid } from '../../../../components/characters/people'
import { keyPinch, mechanicHands, pinchAt, pinchOf, POSES, RIM, tyreSolid, type Things } from './mechanic-hands'
import takes from './mechanic-takes.json'

export const LOOP = 48
const table = (takes as unknown as { mechanic: number[][] }).mechanic

// Where the upturned bicycle's parts are.
const REAR = v(.56, .63, 2.12), CRANK = v(.12, .68, 2.12), RADIUS = .32, THROW = .148

// A bicycle is built as loose pieces. Gather those of one turning part about its axle, in the bicycle's own space.
function gather(bike: T.Object3D, axle: T.Vector3, is: (p: T.Vector3, o: T.Mesh) => boolean) {
  const part = new T.Group()
  part.position.copy(axle)
  for (const o of [...bike.children] as T.Mesh[]) if (!o.userData.fixed && is(o.position, o)) {
    o.position.sub(axle)
    part.add(o)
  }
  bike.add(part)
  return part
}

// Gives the flat rag a second shape, wadded up as it is in a fist: its length goes once round a lumpy ball.
function bunch(cloth: T.Mesh) {
  const flat = cloth.geometry, at = flat.getAttribute('position'), wad = flat.clone(), to = wad.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const round = at.getX(i) / .105 * Math.PI, up = at.getZ(i) / .085 * 1.45
    const r = .039 * (1 + .12 * Math.sin(3 * round + 4 * up) + .07 * Math.sin(7 * round - 5 * up)) + at.getY(i) * .2
    to.setXYZ(i, r * Math.cos(up) * Math.sin(round) * 1.35, r * Math.sin(up) * .75 + .022, r * Math.cos(up) * Math.cos(round) * 1.1)
  }
  wad.computeVertexNormals()
  flat.morphAttributes.position = [to]
  flat.morphAttributes.normal = [wad.getAttribute('normal')]
  cloth.updateMorphTargets()
}

export function cycleDay(room: T.Group) {
  const crew = new T.Group()
  crew.name = 'cycle-crew'
  crew.userData.live = true
  room.add(crew)
  const self = person('elder', { top: '#a9b4b9', bottom: '#6f7377', face: 'cycle-mechanic' })
  self.model.userData.live = true
  crew.add(self.model)
  const mechanic = actor(crew, self, table, true)

  const bike = room.getObjectByName('cycle-repair')!
  crew.add(bike)
  // The wheels' tyres, rims, spokes and hubs turn; the mudguards, a little wider, stay with the frame.
  const wheels = [-.52, .52].map(x => gather(bike, v(x, .34, 0), (p, o) =>
    Math.hypot(p.x - x, p.y - .34) < .002 && !((o.geometry as T.TorusGeometry).parameters?.radius > .33)))
  // An amber spoke reflector on each: one mark for the eye to follow round, where even spokes seem to stand still.
  for (const wheel of wheels) {
    const lamp = new T.Mesh(new T.BoxGeometry(.06, .024, .03), new T.MeshStandardMaterial({ color: '#d9801c', emissive: '#4a2602', roughness: .3 }))
    lamp.position.set(0, .22, 0)
    wheel.add(lamp)
  }
  const cranks = gather(bike, v(-.08, .29, 0), p => Math.abs(p.x + .08) < .05 && Math.abs(p.y - .29) < .16)
  // The pedals hang level however the cranks stand.
  const pedals = [-1, 1].map(s => {
    const pieces = gather(cranks, v(0, s * THROW, 0), p => Math.abs(p.y - s * THROW) < .012 && s * p.z > .06)
    return pieces
  })

  const COUNTER_TOP = .856
  // The forging is 8 mm thick including the bevel, before the mechanic's heavier steel is scaled.
  const halfThickness = .004 * 1.6
  const seat = { L: cradle(self, 'L', halfThickness), R: cradle(self, 'R', halfThickness) }
  const tool = spanner(.31), cloth = rag('#c2b394')
  // The one he works with is a heavy one in bright steel, so its jaws read from the street.
  const steel = new T.MeshStandardMaterial({ color: '#d5d8d6', roughness: .38, metalness: .45 })
  tool.traverse(o => { if (o instanceof T.Mesh) { o.material = steel; o.scale.set(1, 1.6, 1.9) } })
  // The spoke key: a small square steel head on the nipple and a short red grip to pinch. Its foot is at the origin.
  const spokeKey = new T.Group()
  const keyHead = new T.Mesh(new T.BoxGeometry(.014, .022, .01), steel)
  keyHead.position.y = .008
  const keyGrip = new T.Mesh(new T.CapsuleGeometry(.0085, .05, 4, 8), new T.MeshStandardMaterial({ color: '#a8342a', roughness: .5 }))
  keyGrip.position.y = .05
  keyGrip.scale.z = .6
  spokeKey.add(keyHead, keyGrip)
  crew.add(tool, cloth, spokeKey)
  bunch(cloth)
  Object.assign(crew.userData, { tool, cloth })
  const TOOL_HOME = v(-1.0, COUNTER_TOP, 2.19), CLOTH_HOME = v(-.89, COUNTER_TOP, 2.34)
  // How the spanner lies on the counter: its jaws this way.
  const LIES = v(.08, 0, 1).normalize()

  const at = (p: T.Vector3, x = 0, y = 0, z = 0) => () => p.clone().add(v(x, y, z))
  const own = mechanic.own
  // A direction in the shop as the mechanic sees it where he stands.
  const local = (d: T.Vector3) => d.clone().applyAxisAngle(UP, -mechanic.root[2])
  // A hand closed round a bar: fingers one way, thumb along the bar.
  const fist = (side: Side, at: () => T.Vector3, f: number[], thumb: number[], grip = 1): Grasp =>
    g(at, f, palmRound(side, v(...f).normalize(), v(...thumb).normalize()).toArray(), grip)
  // The same with directions given in the shop, for a bar that lies there.
  const fistOn = (side: Side, at: () => T.Vector3, f: () => T.Vector3, thumb: () => T.Vector3, grip = 1): Grasp => ({
    at, grip, get f() { return local(f()) }, get p() { return local(palmRound(side, f().normalize(), thumb().normalize())) },
  })
  // Where the hand takes the spanner as it lies, and puts it down again.
  const atHome = (up: number, grip: number) => fistOn('R', () => TOOL_HOME.clone().addScaledVector(LIES, -.03).add(v(0, up, 0)), () => v(-1, -.35, 0), () => LIES.clone(), grip)
  const L: Track = [], R: Track = []
  const key = (t: number, left: Grasp, right: Grasp) => { L.push([t, left]); R.push([t, right]) }
  // The left hand steadies the bike by the near pedal, which rests at the top: the chain stay is past his reach.
  const PEDAL_TOP = CRANK.clone().add(v(0, THROW, .155))
  const stay = () => g(at(PEDAL_TOP, 0, .022, 0), [.1, -.5, -1], [0, -1, .1], .7)
  // A point on the front of a thigh, s of the way from hip to knee, `off` out from the middle of the leg.
  const thighAt = (side: Side, s: number, off: number) => () => {
    const a = crew.worldToLocal(self.bones[`hip${side}`].getWorldPosition(v()))
    const b = crew.worldToLocal(self.bones[`knee${side}`].getWorldPosition(v()))
    const along = b.clone().sub(a).normalize()
    return a.lerp(b, s).add(local(v(0, 0, -1)).applyAxisAngle(UP, 2 * mechanic.root[2]).projectOnPlane(along).setLength(off))
  }
  // The rear wheel's upper tyre, where a hand sends it round or brakes it: dx along it, on its curve.
  const top = (dx: number, grip = .3) => over('R', at(REAR, dx, Math.sqrt((RADIUS + .02) ** 2 - dx * dx) + .016, .02), grip)
  key(0, stay(), top(.02))
  // He winds right up, the hand back by his ear, and sweeps it across the tyre and on past.
  const cocked = g(own(.36, 1.22, -.1), [-.1, .9, -.4], [-.8, 0, -.6], .15)
  key(.85, stay(), cocked)
  key(1.02, stay(), cocked)
  key(1.3, stay(), top(.18))
  key(1.55, stay(), top(-.24))
  key(1.85, stay(), g(own(-.24, 1.08, -.36), [-.9, -.2, -.4], [0, -1, 0], .15))
  // The hand drops to his thigh while he watches it run.
  // Hand on thigh, ear to the wheel.
  const knee = g(thighAt('R', .32, .09), [-.1, -1, -.25], [0, -.25, 1], .4)
  key(2.35, stay(), knee)
  key(2.85, stay(), knee)
  // To hear the rub he cups a hand behind the ear that is nearest the wheel.
  const cupped = g(() => crew.worldToLocal(self.bones.head.localToWorld(v(.13, .06, .02))), [-.15, 1, .2], [0, 0, -1], .25)
  key(3.6, stay(), cupped)
  key(6.4, stay(), cupped)
  key(7.1, stay(), top(.1))
  key(7.5, stay(), top(.0, .4))
  // The spoke key comes out of his trouser pocket, and goes back there when the wheel runs true.
  const pocket = g(own(.2, .86, -.08), [-.15, -1, -.2], [-1, 0, .1], .75)
  key(8.05, stay(), pocket)
  // Truing: the right hand gives the spoke key short turns, the left pinches the rim.
  const yaw = () => mechanic.root[2]
  // The nipple the key is on, and how far up its grip the thumb and first finger hold it.
  const NIPPLE = v(REAR.x - .02, REAR.y + .28, REAR.z + .006), GRIP = .055
  const keyShape = keyPinch(self)
  const keyHold = pinchAt(self, 'R', keyShape, v(0, -1, 0), v(-.75, -.35, -.55), yaw)
  // The key's handle swings across as it turns the nipple.
  const lean = (a: number) => v(Math.sin(a * .45), 0, Math.cos(a * .45))
  const spoke = (a: number): Grasp => ({
    // The wrist stops short of the full turn: aim past by what it misses.
    at: () => keyHold.at(NIPPLE.clone().addScaledVector(lean(a), GRIP).add(v(0, .018, .025))), grip: .85,
    get f() { return keyHold.f }, get p() { return keyHold.p },
  })
  // Thumb on the near face of the rim and two fingers on the far one, reaching in over the tyre.
  const onRim = v(-.22, .2, 0).setLength(.296).add(REAR)
  const rimHold = pinchAt(self, 'L', RIM, v(0, 0, -1), v(.7, -.65, -.25), yaw)
  const pinch: Grasp = { at: () => rimHold.at(onRim), grip: .8, get f() { return rimHold.f }, get p() { return rimHold.p } }
  // Twice he sends the wheel a few spokes on with the flat of his hand, then goes back to the key.
  for (const from of [8.6, 10.9]) {
    for (let i = 0; i < 4; i++) key(from + i * .33, pinch, spoke(i % 2 ? .9 : -.7))
    // The key stays in his fist, so two fingers and the heel of the hand do the pushing.
    key(from + 1.45, stay(), top(.1, .7))
    key(from + 1.85, stay(), top(-.1, .7))
  }
  key(13.1, stay(), top(.12, .7))
  key(13.55, stay(), top(-.16, .7))
  key(13.95, stay(), pocket)
  key(14.55, stay(), knee)
  key(15.2, stay(), knee)
  // Up: a wipe of the brow with the forearm, then both hands to the small of the back.
  const raising = g(own(.27, 1.18, -.26), [-.6, .3, -.7], [-.5, -1, -.2], .25)
  key(15.5, null, raising)
  // With the back of his wrist, from one temple to the other, the fingers hanging loose.
  const across = (x: number, z: number) => g(own(x, 1.56, z), [-1, -.25, .1], [.1, -.3, -1], .55)
  key(15.85, null, across(.2, -.17))
  key(16.45, null, across(-.07, -.21))
  const reach = (s: number, y: number) => g(own(s * .2, y, -.02), [-s * .15, 1, .1], [-s * .4, 0, -1], .15)
  const halfway = (s: number) => g(own(s * .27, 1.36, -.22), [-s * .2, .5, -.8], [-s, 0, -.3], .2)
  key(16.75, halfway(-1), halfway(1))
  key(17.25, reach(-1, 1.86), reach(1, 1.86))
  key(17.65, reach(-1, 1.9), reach(1, 1.9))
  // Out to the sides and down, before he turns for the counter.
  const wide = (s: number) => g(own(s * .5, 1.3, -.05), [s, 0, -.2], [0, -1, 0], .15)
  const lowered = (s: number) => g(own(s * .28, .84, -.04), [s * .1, -1, -.2], [-s, 0, -.2], .25)
  key(18.1, wide(-1), wide(1))
  key(18.65, lowered(-1), lowered(1))
  key(19.4, null, null)
  key(20.8, null, null)
  // The spanner comes off the counter, and goes to the crank.
  key(21.45, null, atHome(.07, .35))
  key(21.85, null, atHome(.006, 1))
  // He holds it up to the light, turns it over, and slaps it twice into his other palm.
  const cup = (y: number) => g(own(-.07, y, -.3), [0, .1, -1], [0, 1, 0], .5)
  const held = (y: number, roll: number) => g(own(.2, y, -.36), [-.5, .6, -.6], [-1, roll, 0], 1)
  key(22.45, null, held(1.17, .2)); key(22.95, null, held(1.2, -.5))
  // Each slap comes down from high by his shoulder; the other hand gives under it and shuts on the steel.
  const caught = (y: number) => g(own(-.07, y, -.318), [0, .1, -1], [0, 1, 0], 1)
  const struck = fist('R', own(.02, 1.07, -.31), [0, -.1, -1], [-.8, -.6, 0]), wound = held(1.34, .3)
  key(23.3, cup(1.09), wound); key(23.5, cup(1.11), wound)
  key(23.68, caught(1.03), struck); key(23.8, caught(1.04), struck)
  key(24.02, cup(1.11), wound); key(24.12, cup(1.11), wound)
  key(24.3, caught(1.03), struck); key(24.45, caught(1.04), struck)
  // And walks back to the bike with it laid over his shoulder.
  const shouldered = fist('R', own(.22, 1.34, -.14), [-.1, .94, -.33], [-.1, .33, .94])
  // He taps it on his shoulder twice as he goes, the other thumb hooked in his belt with the elbow out.
  const tapped = fist('R', own(.28, 1.42, -.2), [-.1, .99, -.05], [-.1, .06, 1])
  const belt = () => crew.worldToLocal(self.bones.hips.getWorldPosition(v())).add(v(-.122, .13, -.075).applyAxisAngle(UP, mechanic.root[2]))
  const hooked = g(belt, [.55, -.8, -.2], [.4, 0, 1], .55)
  key(24.85, hooked, shouldered)
  key(25.08, hooked, tapped); key(25.28, hooked, shouldered)
  key(25.48, hooked, tapped); key(25.68, hooked, shouldered)
  // Left hand on the frame; the right pulls the spanner round in strokes.
  const brace = () => g(at(v(-.26, .9, 2.14)), [.2, -.5, -1], [0, -1, .1], .75) // on the front tyre
  // The hand goes round the nut on its arc, so the jaw stays on it.
  let now = 0
  const swung = (t: number) => {
    const into = t - (t < 32.9 ? 27 : 32.9)
    if (into < 0 || into >= (t < 32.9 ? 3.6 : 2.4)) return 1
    const u = into % 1.2 / 1.2
    return 1 - 1.45 * (u < .62 ? ease(u / .62) : 1 - ease((u - .7) / .3))
  }
  const NUT = CRANK.clone().add(v(0, 0, .12))
  const nutGrip = () => CRANK.clone().add(v(.19 * Math.cos(swung(now)), .19 * Math.sin(swung(now)), .16))
  // Fingers over into the bike, the thumb down the handle towards the jaws.
  const toJaw = () => NUT.clone().sub(nutGrip()).normalize()
  const onNut = fistOn('R', nutGrip, () => v(-.15, -.2, -1).projectOnPlane(toJaw()), toJaw)
  // Three pulls, a cramp, two more.
  // The free hand pushes off his thigh.
  const leaning = g(thighAt('L', .45, .092), [.15, -1, -.25], [0, -.25, 1], .8)
  key(26.6, leaning, onNut)
  // His braced hand has gone to sleep: he shakes it out hard, blows on it and plants it again.
  const limp = (y: number) => g(own(-.34, y, -.34), [-.1, -1, -.3], [1, 0, 0], .12)
  const blown = g(() => crew.worldToLocal(self.bones.head.localToWorld(v(-.03, -.09, -.19))), [.8, .55, -.2], [0, -.3, 1], .25)
  key(30.6, leaning, onNut)
  for (let i = 0; i < 6; i++) key(30.95 + i * .15, limp(i % 2 ? .96 : 1.2), onNut)
  key(32.15, blown, onNut)
  key(32.5, blown, onNut)
  key(32.95, leaning, onNut)
  key(35.3, leaning, onNut)
  // The spanner passes to his left hand, to free the right for the pedal.
  // The right holds it out and the left takes it nearer the jaws.
  const PASS = v(-1, -.3, 0).normalize(), first = CRANK.clone().add(v(.04, .2, .15))
  key(35.8, fistOn('L', () => first.clone().addScaledVector(PASS, .11), () => v(.1, -.4, -1), () => PASS.clone().negate()),
    fistOn('R', () => first.clone(), () => v(-.1, -.3, -1), () => PASS.clone()))
  // He turns the right pedal by hand and watches the back wheel run.
  const PEDAL = { from: 36.4, to: 39.4 }
  // Two turns, easing into the first and out of the last.
  const turned = (t: number) => {
    const u = Math.min(1, Math.max(0, (t - PEDAL.from) / (PEDAL.to - PEDAL.from)))
    return Math.PI * 4 * (u - .5 * Math.sin(2 * Math.PI * u) / (2 * Math.PI))
  }
  // Where the near pedal is: it rests at the top and goes round with the cranks.
  const pedalAt = (t: number) => CRANK.clone().add(v(-Math.sin(turned(t)) * THROW, Math.cos(turned(t)) * THROW, .155))
  // The hand rides the pedal round.
  const onPedal = over('R', () => pedalAt(now).add(v(0, .016, -.008)), .7)
  // His other hand, with the spanner, rests on his thigh while he stoops.
  const thigh = fist('L', thighAt('L', .62, .09), [.1, -1, -.25], [0, -.2, -1])
  key(36.2, brace(), onPedal)
  key(36.6, thigh, onPedal)
  key(39.4, thigh, onPedal)
  // And hands it back across in front of him.
  key(39.8, fist('L', own(-.08, .95, -.3), [.2, -.2, -1], [1, 0, 0]), fist('R', own(.03, .95, -.3), [-.2, -.2, -1], [-1, 0, 0]))
  key(40.2, null, fist('R', own(.18, 1.0, -.3), [-.2, -.2, -1], [-1, 0, 0]))
  // Spanner back, rag up, and he wipes his hands looking out at the lane.
  key(41.2, null, atHome(.006, 1))
  key(41.6, over('L', at(CLOTH_HOME, 0, .08), .4), atHome(.08, .3))
  key(42.0, over('L', at(CLOTH_HOME, 0, .04), .8), over('R', at(CLOTH_HOME, -.02, .1, -.1), .3))
  const wipeL = (d: number) => g(own(-.035 + .6 * d, 1.005 + .25 * d, -.27), [.9, -.1, -.6], [.2, 1, 0], .75)
  const wipeR = (d: number) => g(own(.035 + .6 * d, 1.04 - .25 * d, -.28), [-.9, -.1, -.6], [-.2, -1, 0], .75)
  for (let i = 0; i <= 4; i++) key(42.6 + i * .34, wipeL(i % 2 ? .06 : -.05), wipeR(i % 2 ? -.07 : .06))
  // The rag goes back on the counter before he sets off.
  const low = (s: number) => g(own(s * .22, 1.02, -.27), [-s * .2, -.5, -1], [-s * .4, -1, 0], .4)
  key(44.6, over('L', at(CLOTH_HOME, 0, .1), .8), low(1))
  key(44.95, over('L', at(CLOTH_HOME, 0, .04), .8), low(1))
  // Job done for now: three big claps to knock the dust off his hands, then a hand to his chin over the bike.
  const clap = (s: number, apart: number) => g(own(s * (apart - .01), 1.2 + s * apart * .25, -.34), [-s * .06, .35, -1], [-s, 0, 0], .1)
  key(45.45, clap(-1, .2), clap(1, .2))
  for (let i = 0; i < 3; i++) { key(45.65 + i * .34, clap(-1, 0), clap(1, 0)); key(45.83 + i * .34, clap(-1, .17), clap(1, .17)) }
  // The thumb's tip goes under the point of the chin, wherever the head is bowed to.
  const CHIN_F = v(-.5, .85, -.1).normalize(), CHIN_P = v(0, -.2, 1).normalize()
  const thumbTip = self.jointsIn('R', 'thumb', POSES.chin)[3].sub(holdOf('R'))
  const chin = g(() => {
    const turned = handTurn('R', CHIN_F, CHIN_P).premultiply(new T.Quaternion().setFromAxisAngle(UP, mechanic.root[2]))
    return crew.worldToLocal(self.bones.head.localToWorld(v(0, -.022, -.102))).sub(thumbTip.clone().applyQuaternion(turned))
      // The wrist stops short of the full turn: aim past by what it misses.
      .add(v(.007, -.064, .034))
  }, CHIN_F.toArray(), CHIN_P.toArray(), .45)
  key(47.05, null, chin)
  key(47.45, null, chin)
  key(LOOP, stay(), top(.02))
  const tracks: Record<Side, Track> = { L, R }

  // Geared up from the pedals: it gathers speed with them, then runs on by itself and dies away.
  const driven = (t: number) => t < PEDAL.from ? 0 :
    10 * ease((t - PEDAL.from) / .9) * Math.exp(-Math.max(0, t - PEDAL.to) / 3) * (1 - ease((t - 45) / 1.5))
  // How fast the wheels and cranks go: the rear wheel coasts from each push until a hand stops it.
  const speed = (t: number) => {
    const coast = (from: number, stop: number, v0: number) => t < from || t > stop + .25 ? 0 :
      v0 * ease((t - from) / .35) * Math.exp(-Math.max(0, t - from - .35) / 9) * (1 - ease((t - stop) / .25))
    return coast(1.35, 7.55, 9) + coast(10.1, 10.65, 3) + coast(12.4, 12.95, 3) + coast(13.15, 14.9, 6)
      + driven(t)
  }
  const rolled = [0]
  for (let i = 1; i <= LOOP * 30; i++) rolled.push(rolled[i - 1] + speed(i / 30) / 30)
  // Scaled to end on whole turns, so the reflector does not jump as the loop comes round.
  const whole = Math.round(rolled[LOOP * 30] / (2 * Math.PI)) * 2 * Math.PI / rolled[LOOP * 30]

  const hold = (side: Side) => crew.worldToLocal(mechanic.palm(side))
  const during = (t: number, from: number, to: number, soft = .6) => ease((t - from) / soft) * ease((to - t) / soft)

  const face = faceOf(self.model)
  // The near pedal as a solid, and the rag as the wad it is in his hands.
  const pedalSolid = () => block(pedalAt(now).setZ(CRANK.z + .14), v(.05, .012, .047))
  const ragSolid = (): Solid => {
    const c = cloth.position.clone().add(v(0, .022, 0)), back = cloth.quaternion.clone().invert(), q = v()
    return p => (q.copy(p).sub(c).applyQuaternion(back).divide(v(.045, .026, .037)).length() - 1) * .026
  }
  const things: Things = {
    // At the waist the half width includes the forging's bevel and the mesh scale.
    spanner: () => block(tool.position, v(.155, halfThickness, (.0055 + .0012) * 1.9), tool.quaternion),
    rag: ragSolid, pedal: pedalSolid, rearTyre: tyreSolid(REAR, .321, .02),
    rim: { thumb: onRim.clone().add(v(0, 0, .015)), fingers: onRim.clone().add(v(0, 0, -.015)) },
  }
  const fingers = mechanicHands(self, crew, things)
  // Where the key lies in the hand, from how the hand is turned on the nipple.
  const keyAt = pinchOf(self, 'R', keyShape), keyWay = v(0, 0, 1).applyQuaternion(keyHold.turn.clone().invert())

  // greet: 0 to 1, how far he has turned to someone passing, at their point in the shop's metres;
  // since: how long they have been there.
  function seek(time: number, clock = time, greet = 0, passer?: T.Vector3, since = 0) {
    const t = now = ((time % LOOP) + LOOP) % LOOP
    mechanic.stand(t, clock, .15 * during(t, 36.1, 39.8, .5) + .24 * during(t, 3.3, 6.9, .7))
    // His weight goes into each pull on the spanner.
    const into = t - (t < 32.9 ? 27 : 32.9)
    const stroke = (into % 1.2) / 1.2 / .8
    const pull = into > 0 && into < (t < 32.9 ? 3.6 : 2.4) && stroke < 1 ? Math.sin(Math.PI * stroke) ** 2 : 0
    // Down and across with each one, trembling as the nut bites.
    self.bones.torso.rotation.x -= .34 * pull
    self.bones.torso.rotation.z += .2 * pull + .018 * Math.sin(t * 34) * pull ** 4
    self.bones.torso.rotation.y += .28 * pull
    self.bones.hips.position.y -= .055 * pull
    self.bones.head.rotation.x -= .16 * pull
    // Half way he eases up, rolls his back and puts his head on one side to judge the nut.
    const check = during(t, 30.5, 32.7, .5)
    self.bones.torso.rotation.x += .26 * check
    self.bones.head.rotation.x -= .18 * check
    self.bones.head.rotation.z += .28 * check
    self.bones.torso.rotation.x += .14 * during(t, 16.5, 18.1, .6)
    // Arms up, he bends over to one side and then the other to get the kinks out, hips pushed the opposite way.
    const reach = during(t, 16.8, 18.7, .4), side = reach * Math.sin((t - 16.95) * 4.4)
    self.bones.torso.rotation.z += .34 * side
    self.bones.head.rotation.z += .2 * side
    self.bones.hips.position.x += .07 * side
    self.bones.torso.rotation.y += .16 * side
    // He leans in to put his weight behind the swipe that sends the wheel round.
    // Then down to the rim to listen.
    self.bones.torso.rotation.x -= .2 * during(t, 3.3, 6.9, .7)
    // He folds down over the wheel to watch what he is turning, and straightens a little to sight along the rim.
    const truing = during(t, 8.1, 10.2, .6) + during(t, 10.6, 12.6, .6)
    self.bones.torso.rotation.x -= .24 * truing
    self.bones.head.rotation.x -= .18 * truing
    const swipe = during(t, .7, 2.2, .45)
    self.bones.torso.rotation.x -= .3 * swipe
    self.bones.torso.rotation.y += .42 * during(t, 1.3, 2.3, .3) - .42 * during(t, .45, 1.3, .3)
    // He bows his head into his wrist as it goes across.
    self.bones.head.rotation.x -= .2 * during(t, 15.7, 16.7, .3)
    // and rolls his head under it, the other way from the hand.
    const dragged = ease((t - 15.8) / .7)
    self.bones.head.rotation.y += (-.35 + .7 * dragged) * during(t, 15.5, 16.8, .3)
    self.bones.torso.rotation.x -= .34 * during(t, 36.2, 39.8, .5)
    // He comes up out of his stoop and turns his chest to them.
    if (greet > 0 && passer) {
      const r = mechanic.root, off = Math.atan2(r[0] - passer.x, r[1] - passer.z) - r[2]
      const turn = T.MathUtils.clamp(Math.atan2(Math.sin(off), Math.cos(off)), -.6, .6)
      self.bones.torso.rotation.x = T.MathUtils.lerp(self.bones.torso.rotation.x, .03, greet)
      self.bones.torso.rotation.y += (turn - self.bones.torso.rotation.y) * greet
    }
    if (t > 3.2 && t < 7) {
      // Ear down to the wheel: the head lies over on one side.
      // His eyes go off the wheel and his face turns aside, to put an ear to it.
      self.bones.head.rotation.y += .85 * during(t, 3.6, 6.7, .7)
      self.bones.head.rotation.z = .55 * during(t, 3.4, 6.8, .8) + .12 * during(t, 4.9, 5.6, .3)
    } else self.bones.head.rotation.z = 0
    self.model.updateMatrixWorld(true)
    // The left hand waves, open and empty, unless it has the spanner or the rag.
    const free = 1 - during(t, 35.6, 40, .5) - during(t, 41.4, 45.3, .5)
    const swing = Math.sin(clock * 8)
    const wave = g(own(-.5 - .12 * swing, 1.6 - .04 * Math.abs(swing), -.16), [-.45 * swing, 1, -.15], [0, 0, -1], .1)
    mechanic.arms(t, tracks, 0, { side: 'L', grasp: wave, weight: greet * Math.max(0, free) * ease((2.7 - since) / .4) })
    // The bicycle: the wheels go round with the top running towards the front of the bike.
    const i = Math.min(LOOP * 30 - 1, Math.floor(t * 30)), roll = rolled[i] + (rolled[i + 1] - rolled[i]) * (t * 30 - i)
    wheels[0].rotation.z = -roll * whole
    // Cranks stand still where the hand leaves them: two whole turns bring them home.
    cranks.rotation.z = Math.PI + turned(t) // the near pedal rests at the top
    for (const pedal of pedals) pedal.rotation.z = -cranks.rotation.z

    // Where he looks.
    mechanic.gaze(REAR.clone().setY(.9), during(t, -1, 3.4) + during(t, 6.8, 15.4) + during(t, 46.6, 49) + during(t, 39, 39.8, .3), .02)
    mechanic.gaze(TOOL_HOME, during(t, 20.4, 22.2) + during(t, 40.2, 42.2))
    mechanic.gaze(crew.worldToLocal(mechanic.palm('R')), during(t, 22.1, 24.6, .35), .02)
    mechanic.gaze(CRANK, during(t, 25.6, 36.9))
    mechanic.gaze(REAR, during(t, 36.6, 39.6, .35))
    self.bones.head.rotation.z += .3 * during(t, 37, 39.4, .5)
    mechanic.gaze(crew.worldToLocal(mechanic.palm('R')), during(t, 42.4, 44.4, .4), -.1)
    if (passer) {
      mechanic.gaze(passer, greet * .9)
      // A nod hello as he finds them, and another as he goes back to the wheel.
      self.bones.head.rotation.x -= greet * .3 * (during(since, .45, .85, .2) + during(since, 2.5, 2.9, .2))
      self.bones.head.rotation.z += .14 * greet
    }
    crew.updateMatrixWorld(true)

    // The spanner and the rag: in his hand or on the counter.
    // Where it lies in a hand: across the palm, its jaws on the thumb side or the other, held this far along it.
    const inHand = (side: Side, grip: number, jaws: number) => {
      const bone = self.bones[`hand${side}`], gripSeat = seat[side]
      const point = crew.worldToLocal(bone.localToWorld(gripSeat.at.clone()))
      const turn = bone.getWorldQuaternion(new T.Quaternion()).premultiply(crew.getWorldQuaternion(new T.Quaternion()).invert())
      const thumb = gripSeat.along.clone()
      if (thumb.dot(self.bones[`thumb${side}`].position) < 0) thumb.negate()
      const along = thumb.applyQuaternion(turn).multiplyScalar(jaws)
      const flat = gripSeat.along.clone().cross(v(0, 1, 0)).applyQuaternion(turn)
      // Aim from the seated shank so the centre of the jaw opening stays on the nut.
      const on = side === 'R' ? during(t, 26.25, 35.55, .35) : 0
      if (on) {
        const to = NUT.clone().sub(point), far = to.length()
        along.lerp(to.normalize(), on).normalize()
        grip += (.153 - far - grip) * on
      }
      const up = flat.projectOnPlane(along).normalize()
      return {
        at: point.addScaledVector(along, -grip),
        turn: new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(along, up, along.clone().cross(up))),
      }
    }
    const resting = {
      at: TOOL_HOME.clone().setY(COUNTER_TOP + halfThickness + .0005),
      turn: new T.Quaternion().setFromAxisAngle(UP, Math.atan2(-LIES.z, LIES.x)),
    }
    const mix = (a: typeof resting, b: typeof resting, s: number) => ({ at: a.at.lerp(b.at, s), turn: a.turn.slerp(b.turn, s) })
    // Each change of owner takes a moment, while both have hold of it.
    const gained = (from: number) => ease((t - from) / .3)
    let spot = resting
    if (t >= 21.75 && t < 41.55) {
      if (t < 35.65) spot = inHand('R', -.03, 1)
      else if (t < 36) spot = mix(inHand('R', -.03, 1), inHand('L', .08, -1), gained(35.7))
      else if (t < 39.7) spot = inHand('L', .08, -1)
      else if (t < 40.05) spot = mix(inHand('L', .08, -1), inHand('R', -.03, 1), gained(39.72))
      else spot = inHand('R', -.03, 1)
      if (t < 22.05) spot = mix({ at: resting.at.clone(), turn: resting.turn.clone() }, spot, gained(21.75))
      else if (t > 41.2) spot = mix(spot, resting, ease((t - 41.2) / .3))
    }
    tool.position.copy(spot.at)
    tool.quaternion.copy(spot.turn)
    spokeKey.visible = t >= 8 && t < 13.98
    if (spokeKey.visible) {
      // Between thumb and first finger; on the wheel its foot is on the spoke and it rocks with each turn.
      const bone = self.bones.handR, pinched = crew.worldToLocal(bone.localToWorld(keyAt.clone()))
      const turn = crew.getWorldQuaternion(new T.Quaternion()).invert().multiply(bone.getWorldQuaternion(new T.Quaternion()))
      const carried = keyWay.clone().applyQuaternion(turn)
      const on = during(t, 8.3, 10.05, .3) + during(t, 10.6, 12.35, .3)
      const along = carried.lerp(pinched.clone().sub(NIPPLE).normalize(), on).normalize()
      spokeKey.quaternion.setFromUnitVectors(UP, along)
      spokeKey.position.copy(pinched).addScaledVector(along, -GRIP)
    }
    // The rag: off the counter into his hands, bunched between the palms, and laid down again.
    const taken = ease((t - 42) / .45) * ease((44.95 - t) / .35)
    cloth.position.copy(CLOTH_HOME)
    if (t >= 42 && t < 44.95) cloth.position.lerp(hold('L').add(hold('R')).multiplyScalar(.5).add(v(0, -.022, 0)), taken)
    // It crumples and turns between his hands as they rub.
    const rub = Math.sin((t - 42.6) * Math.PI / .34) * taken
    cloth.morphTargetInfluences![0] = taken
    cloth.scale.set(1 + .1 * rub, 1 - .15 * rub, 1)
    cloth.rotation.set(.3 * rub, .5 * rub, .4 * rub)
    // The fingers last: they close on the things where they now are.
    fingers.pose(t, clock, passer ? greet * Math.max(0, free) * ease((2.7 - since) / .4) : 0)
  }

  fingers.fit(seek)
  seek(0)
  let time = 0, greet = 0, waited = 0
  const eye = new T.Vector3()
  runsDay(crew, {
    duration: LOOP,
    seek: (t: number) => { seek(t); return 'loop ' + (((t % LOOP) + LOOP) % LOOP).toFixed(1) },
    // at is the player, in the world.
    update(clock: number, dt: number, at: T.Vector3) {
      crew.worldToLocal(eye.copy(at))
      const near = Math.hypot(eye.x - mechanic.root[0], eye.z - mechanic.root[1]) < 2.4
      waited = near ? waited + dt : 0
      // A look up and a wave as they arrive, then back to work.
      // While they stay, he glances up from the work at them now and then.
      const hello = near && waited < 3, glance = near && waited > 8 && waited % 9 > 7.6
      greet = T.MathUtils.damp(greet, hello ? 1 : glance ? .55 : 0, 6, dt)
      time += Math.min(.1, dt)
      self.update(clock, dt)
      seek(time, clock, greet, eye.clone().setY(eye.y || 1.4), waited)
      if (greet > .02) face({ smile: greet, brows: greet * during(waited, .2, 1.4, .3), gasp: 0 })
    },
  })
  return crew
}
