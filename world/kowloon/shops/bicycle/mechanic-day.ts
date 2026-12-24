// The cycle mechanic's round, one 48 s loop: he spins the rear wheel and listens for the rub, trues a spoke, stretches,
// fetches his spanner from the counter, tightens the crank, turns the pedals by hand and wipes up. The body is an NVIDIA
// MotionBricks take (tools-project/motion/mechanic-takes.py). Positions are in the shop's own metres.
import * as T from 'three'
import { person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'
import { spanner } from '../../../../components/props/cycle-shop'
import { rag } from '../../../../components/props/cycle-shop/goods'
import { ease, faceOf } from '../../../../components/characters/people/pose'
import { actor, g, over, runsDay, v, type Grasp, type Track } from '../../studies/shops/actor'
import takes from './mechanic-takes.json'

export const LOOP = 48
const table = (takes as unknown as { mechanic: number[][] }).mechanic

// Where the upturned bicycle's parts are.
const REAR = v(.56, .63, 2.12), CRANK = v(.12, .68, 2.12), RADIUS = .32, THROW = .148

// A bicycle is built as loose pieces. Gather those of one turning part about its axle, in the bicycle's own space.
function gather(bike: T.Object3D, axle: T.Vector3, is: (p: T.Vector3, o: T.Mesh) => boolean) {
  const part = new T.Group()
  part.position.copy(axle)
  for (const o of [...bike.children] as T.Mesh[]) if (is(o.position, o)) {
    o.position.sub(axle)
    part.add(o)
  }
  bike.add(part)
  return part
}

export function cycleDay(room: T.Group) {
  const crew = new T.Group()
  crew.name = 'cycle-crew'
  crew.userData.live = true
  room.add(crew)
  const self = person('elder', { top: '#a9b4b9', bottom: '#6f7377' })
  self.model.userData.live = true
  crew.add(self.model)
  const mechanic = actor(crew, self, table)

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
  const tool = spanner(.31), cloth = rag('#c2b394')
  // The one he works with is a heavy one in bright steel, so its jaws read from the street.
  const steel = new T.MeshStandardMaterial({ color: '#d5d8d6', roughness: .38, metalness: .45 })
  tool.traverse(o => { if (o instanceof T.Mesh) { o.material = steel; o.scale.set(1, 1.6, 1.9) } })
  // The spoke key: a red grip that stands out of his fist while he trues.
  const spokeKey = new T.Mesh(new T.CylinderGeometry(.016, .013, .13, 8), new T.MeshStandardMaterial({ color: '#c93a2c', emissive: '#4a100a', roughness: .5 }))
  crew.add(tool, cloth, spokeKey)
  const TOOL_HOME = v(-.99, COUNTER_TOP, 2.46), CLOTH_HOME = v(-1.02, COUNTER_TOP, 2.66)

  const at = (p: T.Vector3, x = 0, y = 0, z = 0) => () => p.clone().add(v(x, y, z))
  const own = mechanic.own
  const L: Track = [], R: Track = []
  const key = (t: number, left: Grasp, right: Grasp) => { L.push([t, left]); R.push([t, right]) }
  // The left hand holds the chain stay, out of the wheel's way.
  const stay = () => g(at(REAR, -.2, .06, .07), [.3, -.5, -1], [0, -1, .2], .8)
  // The rear wheel's upper tyre, where a hand sends it round or brakes it: dx along it, on its curve.
  const top = (dx: number, grip = .3) => over('R', at(REAR, dx, Math.sqrt((RADIUS + .02) ** 2 - dx * dx) + .008, .02), grip)
  key(0, stay(), top(.02))
  // He winds right up, the hand back by his ear, and sweeps it across the tyre and on past.
  const cocked = g(own(.36, 1.22, -.1), [-.1, .9, -.4], [-.8, 0, -.6], .15)
  key(.85, stay(), cocked)
  key(1.02, stay(), cocked)
  key(1.3, stay(), top(.18))
  key(1.55, stay(), top(-.24))
  key(1.85, stay(), g(own(-.24, 1.08, -.36), [-.9, -.2, -.4], [0, -1, 0], .15))
  // The hand drops to his thigh while he watches it run.
  key(2.35, stay(), g(own(.18, .72, -.18), [-.2, -1, -.4], [-.3, 0, -1], .7))
  // Hand on knee, ear to the wheel.
  const knee = g(own(.17, .62, -.2), [0, -.8, -.6], [-.3, -.5, -.8], .4)
  // To hear the rub he cups a hand behind the ear that is nearest the wheel.
  const cupped = g(() => crew.worldToLocal(self.bones.head.localToWorld(v(.13, .06, .02))), [-.15, 1, .2], [0, 0, -1], .25)
  key(3.6, stay(), cupped)
  key(6.4, stay(), cupped)
  key(7.1, stay(), top(.1))
  key(7.8, stay(), top(.0, .7))
  // Truing: the right hand gives the spoke key short turns, the left pinches the rim.
  const pinch = g(at(REAR, -.22, .2, .025), [.5, -.2, -1], [1, -.3, 0], .8)
  const spoke = (a: number) => g(at(REAR, -.03 + a * .025, .2 - a * .02, .08), [-.3, -.3 + a * .5, -1], [-1, a, 0], .85)
  // Twice he sends the wheel a few spokes on with the flat of his hand, then goes back to the key.
  for (const from of [8.6, 10.9]) {
    for (let i = 0; i < 4; i++) key(from + i * .33, pinch, spoke(i % 2 ? .9 : -.7))
    key(from + 1.45, stay(), top(.1))
    key(from + 1.85, stay(), top(-.1))
  }
  key(13.1, stay(), top(.12))
  key(13.55, stay(), top(-.16))
  key(14.2, stay(), knee)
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
  key(21.5, null, over('R', at(TOOL_HOME, 0, .07), .4))
  key(21.9, null, over('R', at(TOOL_HOME, 0, .035), .8))
  // He holds it up to the light, turns it over, and slaps it twice into his other palm.
  const cup = (y: number) => g(own(-.07, y, -.3), [.7, .1, -.7], [0, 1, 0], .5)
  const held = (y: number, roll: number) => g(own(.2, y, -.36), [-.5, .6, -.6], [-1, roll, 0], .85)
  key(22.45, null, held(1.17, .2)); key(22.95, null, held(1.2, -.9))
  // Each slap comes down from high by his shoulder; the other hand gives under it and shuts on the steel.
  const caught = (y: number) => g(own(-.07, y, -.3), [.7, .1, -.7], [0, 1, 0], 1)
  const struck = g(own(.0, 1.06, -.31), [-1, -.25, -.4], [0, -1, 0], .85), wound = held(1.34, .3)
  key(23.3, cup(1.05), wound); key(23.5, cup(1.07), wound)
  key(23.66, caught(.98), struck); key(23.8, caught(.99), struck)
  key(24.02, cup(1.07), wound); key(24.12, cup(1.07), wound)
  key(24.28, caught(.98), struck); key(24.45, caught(.99), struck)
  // And walks back to the bike with it laid over his shoulder.
  const shouldered = g(own(.22, 1.34, -.14), [-.2, .9, .35], [-1, -.2, .2], .9)
  // He taps it on his shoulder twice as he goes, the other thumb hooked in his belt with the elbow out.
  const tapped = g(own(.3, 1.47, -.22), [-.2, .98, .05], [-1, -.1, .2], .9)
  const hooked = g(own(-.2, .97, -.08), [.55, -.8, -.2], [.4, 0, 1], .55)
  key(24.85, hooked, shouldered)
  key(25.08, hooked, tapped); key(25.28, hooked, shouldered)
  key(25.48, hooked, tapped); key(25.68, hooked, shouldered)
  // Left hand on the frame; the right pulls the spanner round in strokes.
  const brace = () => g(at(v(-.26, .9, 2.14)), [.2, -.5, -1], [0, -1, .1], .75) // on the front tyre
  // The hand goes round the nut on its arc, so the jaw stays on it.
  let now = 0
  const swung = (t: number) => {
    const into = t - (t < 32.9 ? 27 : 32.9)
    if (into < 0 || into >= (t < 32.9 ? 3.6 : 2.4)) return 1.45
    const u = into % 1.2 / 1.2
    return 1.45 - 1.97 * (u < .62 ? ease(u / .62) : 1 - ease((u - .75) / .25))
  }
  const onNut = g(() => CRANK.clone().add(v(.17 * Math.cos(swung(now)), .17 * Math.sin(swung(now)), .14)), [-.4, -.5, -1], [-.3, -1, .2], .85)
  // Three pulls, a cramp, two more.
  // The free hand pushes off his thigh.
  const leaning = g(own(-.19, .68, -.19), [.2, -1, -.4], [.3, 0, -1], .8)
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
  // His left hand comes to the right one on the handle to take it.
  key(35.8, g(at(CRANK, -.1, .15, .14), [.3, -.5, -1], [.3, -1, .2], .7), g(at(CRANK, -.1, .12, .13), [-.3, -.5, -1], [-.3, -1, .2], .6))
  // He turns the right pedal by hand and watches the back wheel run.
  const PEDAL = { from: 36.4, to: 39.4 }
  // Two turns, easing into the first and out of the last.
  const turned = (t: number) => {
    const u = Math.min(1, Math.max(0, (t - PEDAL.from) / (PEDAL.to - PEDAL.from)))
    return Math.PI * 4 * (u - .5 * Math.sin(2 * Math.PI * u) / (2 * Math.PI))
  }
  // Where the near pedal is: it rests at the top and goes round with the cranks.
  const pedalAt = (t: number) => CRANK.clone().add(v(-Math.sin(turned(t)) * THROW, Math.cos(turned(t)) * THROW, .12))
  // The hand rides the pedal round.
  const onPedal = over('R', () => pedalAt(now).add(v(0, .025, 0)), .7)
  // His other hand, with the spanner, rests on his thigh while he stoops.
  const thigh = g(own(-.19, .66, -.17), [.2, -1, -.4], [.3, 0, -1], .8)
  key(36.2, brace(), onPedal)
  key(36.6, thigh, onPedal)
  key(39.4, thigh, onPedal)
  // And hands it back across in front of him.
  key(39.8, g(own(-.02, .9, -.3), [.8, -.2, -.6], [0, 0, -1], .8), g(own(.04, .9, -.3), [-.8, -.2, -.6], [0, 0, -1], .8))
  key(40.15, null, g(own(.18, 1.0, -.3), [-.2, -.2, -1], [-1, 0, 0], .8))
  // Spanner back, rag up, and he wipes his hands looking out at the lane.
  key(41.2, null, over('R', at(TOOL_HOME, 0, .035), .8))
  key(41.6, over('L', at(CLOTH_HOME, 0, .08), .4), over('R', at(TOOL_HOME, 0, .08), .3))
  key(42.0, over('L', at(CLOTH_HOME, 0, .04), .8), over('R', at(CLOTH_HOME, -.02, .1, -.1), .3))
  const wipeL = (d: number) => g(own(-.045 + 1.5 * d, .99 + d, -.27), [.9, -.1, -.6], [.2, 1, 0], .7)
  const wipeR = (d: number) => g(own(.045 + 1.5 * d, 1.02 - d, -.28), [-.9, -.1, -.6], [-.2, -1, 0], .6)
  for (let i = 0; i <= 4; i++) key(42.6 + i * .34, wipeL(i % 2 ? .06 : -.05), wipeR(i % 2 ? -.07 : .06))
  // The rag goes back on the counter before he sets off.
  const low = (s: number) => g(own(s * .22, 1.02, -.27), [-s * .2, -.5, -1], [-s * .4, -1, 0], .4)
  key(44.6, over('L', at(CLOTH_HOME, 0, .1), .8), low(1))
  key(44.95, over('L', at(CLOTH_HOME, 0, .04), .8), low(1))
  // Job done for now: three big claps to knock the dust off his hands, then a hand to his chin over the bike.
  const clap = (s: number, apart: number) => g(own(s * (.035 + apart), 1.2 + s * apart * .25, -.34), [-s * .35, .35, -1], [-s, 0, 0], .1)
  key(45.45, clap(-1, .2), clap(1, .2))
  for (let i = 0; i < 3; i++) { key(45.65 + i * .34, clap(-1, 0), clap(1, 0)); key(45.83 + i * .34, clap(-1, .17), clap(1, .17)) }
  const chin = g(own(.04, 1.33, -.28), [-.5, .85, -.1], [0, -.2, 1], .45)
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

  // greet: 0 to 1, how far he has turned to someone passing, at their point in the shop's metres;
  // since: how long they have been there.
  function seek(time: number, clock = time, greet = 0, passer?: T.Vector3, since = 0) {
    const t = now = ((time % LOOP) + LOOP) % LOOP
    mechanic.stand(t, clock, .15 * during(t, 36.1, 39.8, .5) + .24 * during(t, 3.3, 6.9, .7))
    // His weight goes into each pull on the spanner.
    const into = t - (t < 32.9 ? 27 : 32.9)
    const pull = into > 0 && into < (t < 32.9 ? 3.6 : 2.4) ? Math.max(0, Math.sin((into % 1.2) / 1.2 * Math.PI * 1.6)) : 0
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
    const tooled = t >= 21.9 && t < 41.2, swapped = t >= 35.8 && t < 39.8
    if (tooled) {
      tool.position.copy(hold(swapped ? 'L' : 'R'))
      // Its jaw points along his fingers, on the nut towards the axle.
      const nut = t > 26.4 && t < 35.4 ? CRANK.clone().add(v(0, 0, .09)) : null
      const along = swapped ? v(.15, -1, .1) : nut ? nut.sub(tool.position) : self.bones.handR.localToWorld(v(0, -.16, 0)).sub(self.bones.handR.getWorldPosition(v())).applyQuaternion(crew.getWorldQuaternion(new T.Quaternion()).invert())
      along.normalize()
      // Over his shoulder, it lies back from his fist, and comes down again round the outside, clear of his face.
      const laid = ease((t - 24.45) / .4) * ease((26.6 - t) / .4), round = Math.PI * ease((t - 25.6) / .7)
      along.lerp(v(Math.sin(round), .28 - .6 * ease((t - 25.6) / .7), Math.cos(round)).applyAxisAngle(v(0, 1, 0), mechanic.root[2]).normalize(), laid).normalize()
      tool.quaternion.setFromUnitVectors(v(1, 0, 0), along)
      tool.position.addScaledVector(along, .06)
    } else {
      tool.position.copy(TOOL_HOME)
      tool.rotation.set(0, -.4, 0)
    }
    spokeKey.visible = (t >= 8.4 && t < 10) || (t >= 10.8 && t < 12.3)
    if (spokeKey.visible) {
      // Its foot is on the spoke and its grip comes up through his fingers, rocking with each quarter turn.
      const nipple = v(REAR.x - .02, REAR.y + .19, REAR.z + .02), grip = hold('R').sub(nipple)
      spokeKey.quaternion.setFromUnitVectors(v(0, 1, 0), grip.clone().normalize())
      spokeKey.position.copy(nipple).addScaledVector(grip, .9)
    }
    const ragged = t >= 42 && t < 44.95
    // It slides out of his hands onto the counter.
    if (ragged) cloth.position.copy(hold('L')).add(hold('R')).multiplyScalar(.5).setComponent(1, (hold('L').y + hold('R').y) / 2 - .025).lerp(CLOTH_HOME, ease((t - 44.6) / .35))
    else cloth.position.copy(CLOTH_HOME)
    // It crumples and turns between his hands as they rub.
    const rub = ragged ? Math.sin((t - 42.6) * Math.PI / .34) : 0
    cloth.scale.set(1 + .25 * rub, 1 - .3 * rub, 1).multiplyScalar(ragged ? 1.2 : 1)
    // Its top stays tipped towards the lane: the sheet's underside is dark and reads as a tool.
    cloth.rotation.set(ragged ? -.55 + .25 * rub : 0, 0, .3 * rub)
  }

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
