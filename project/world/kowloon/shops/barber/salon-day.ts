// The barber and the customer of the salon in Mei's building: what they do, against the props that are placed there.
// Everything is in metres from the shop's inside north-west corner, a east and b south, so it moves with the shop.
// The day is one fixed loop, so any moment of it can be replayed and scored (tools/motion/score.mjs).
import trunk from './trunk.json'
import * as T from 'three'
import { onlyBody } from '../../../../../engine/entities'
import { HAND_SHAPES, either, mixShapes, person, rod as roundBar, within, type HandShape, type Solid } from '../../../../components/characters/people'
import { FINGERS } from '../../../../components/characters/people/hand'
import { customer } from '../../../../components/characters/worker/customer'
import { sprayBottle, teaGlass } from '../../../../components/props/toiletries'
import { broom } from '../../../../components/household/broom'
import { hairTuft } from '../../../../components/props/hair-clippings'
import { comb as barberComb, combFinish, scissors as barberScissors } from '../../../../components/props/barber-tools'
import { ringSeat } from '../../../../components/props/barber-tools/scissors'
import { hairCurler } from '../../../../components/props/hair-curler'
import spread from './prints/magazine.webp'
import { box, random, rod, paint } from '../../../../../engine/objects'
import { salonPlaces as places } from './salon-places'
import { faceOf } from './salon-manner'
import { rollerMist, squeeze } from './salon-mist'
import { salonTalk } from './salon-talk'
import { stepsAt, type Step } from './salon-steps'
import { footfalls } from './salon-footfalls'
import { hairdresser } from './hairdresser'
import { fitSleeves } from './salon-sleeves'
import { between, ease, hand, handTurn, holdOf, keyed, palmOf, palmRound, plant, swing, type Key, type Pose, type Spot, type Tool, type Turn } from '../../../../components/characters/people/pose'
import walkData from './salon-walks.json'

type Station = keyof typeof places.stations
// The baked walks with their footfalls planned afresh (salon-footfalls.ts), worked out when the salon is first made.
let planned: Record<string, number[][]> | null = null
const plannedWalks = () => planned ??= Object.fromEntries(Object.entries(walkData as unknown as Record<string, number[][]>)
  .map(([name, clip]) => [name, footfalls(clip)]))
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

// The barber's own things, sized to be seen in the hand.
function tools() {
  const steel = new T.MeshStandardMaterial({ color: '#b9bcb6', roughness: .3, metalness: .85 })
  const make = (build: (g: T.Group) => void) => { const g = new T.Group(); build(g); return g }
  // The shop's own combs and scissors, stood up so the teeth and rings hang as the hand holds them.
  const dressing = () => {
    const one = barberComb(combFinish('black'), .175, .032, .004, 5)
    one.rotation.x = Math.PI / 2
    return one
  }
  const comb = () => make(g => g.add(dressing()))
  const scissors = () => make(g => {
    const pair = barberScissors(0)
    pair.rotation.x = Math.PI / 2
    // The two halves open and shut about the pivot.
    pair.children.slice(0, 2).forEach(half => half.name = 'blade')
    g.add(pair)
  })
  // The bottle off the counter, held at its waist with the nozzle to +x.
  const spray = () => make(g => {
    const bottle = sprayBottle()
    bottle.position.y = -.115
    bottle.rotation.y = Math.PI / 2
    g.add(bottle, puff)
  })
  // The two puffs he gives himself on the walk back to the counter.
  const q = random(631), drops = new Float32Array(420 * 3)
  for (let i = 0; i < 420; i++) {
    const along = q() ** 1.4, round = q() * Math.PI * 2, out = Math.sqrt(q()) * (.004 + .06 * along)
    drops.set([along * .17, Math.cos(round) * out - .02 * along * along, Math.sin(round) * out], i * 3)
  }
  const puff = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(drops, 3)),
    new T.PointsMaterial({ color: '#eef4f4', size: .0032, transparent: true, opacity: 0, depthWrite: false }))
  puff.name = 'puff'
  puff.position.set(.074, .107, 0)
  const curler = () => make(g => g.add(hairCurler('#aa251a', .064, .019)))
  // The hand holds it by the middle.
  const tea = () => make(g => {
    const glass = teaGlass()
    glass.position.y = -.046
    g.add(glass)
  })
  return { comb, scissors, spray, curler, tea }
}

// post is his place in the room's plan [a, b, radius], moved with him so the player cannot walk through him.
export function salonDay(origin: { x: number, z: number }, shop: T.Object3D, low: boolean, post: number[]) {
  const walks = plannedWalks()
  const at = (a: number, y: number, b: number) => v(origin.x + a, y, origin.z + b)
  const self = person('barber', { top: '#e6dfcf', bottom: '#37353a', face: 'salon-barber' }, hairdresser.head)
  const { model, bones } = self
  model.name = 'salon-barber'
  fitSleeves(self)
  model.updateMatrixWorld(true)
  const hipHeight = bones.hips.position.y - .012
  bones.hips.position.y = hipHeight
  model.updateMatrixWorld(true)
  const sole = bones.ankleL.getWorldPosition(v()).y + .012
  const hipWidth = Math.abs(bones.hipL.position.x), thighDrop = bones.hipL.position.y
  const reachLeg = (bones.kneeL.position.length() + bones.ankleL.position.length()) * .99

  const client = customer()
  const seat = at(places.client[0], .008, places.client[1])
  client.model.position.copy(seat)
  // The customer's turning joint is the head bone, with the face's base below it.
  const neck = client.person.bones.head, chin = client.person.bones.chin
  // Points on the customer's head follow it as it bows and turns.
  const head = (x: number, y: number, z: number): Spot => () => neck.localToWorld(v(chin.position.x + x, chin.position.y + y, chin.position.z + z))

  // The props he takes up. The ones lying in the shop are hidden while he holds them.
  const rack = shop.getObjectByName('salon-spray'), laidComb = shop.getObjectByName('salon-comb'), stowed = shop.getObjectByName('salon-broom')
  if (!rack || !laidComb || !stowed) throw Error('The salon is missing its spray bottle, comb or broom')
  const make = tools()
  const misting = rollerMist()
  const held = { comb: make.comb(), scissors: make.scissors(), spray: make.spray(), curler: make.curler(), tea: make.tea() }
  held.spray.add(misting.puff)
  const inHand = held
  const face = faceOf(model)
  // His own glass of tea, within reach of where he stands at the counter.
  const teaAt = at(places.tea[0], places.tea[1], places.tea[2])
  const laidTea = make.tea()
  laidTea.position.copy(teaAt)
  const tray = at(places.tray[0], places.tray[1], places.tray[2])
  const laidScissors = make.scissors()
  laidScissors.children[0].rotation.x = 0
  laidScissors.rotation.set(0, .6, 0)
  laidScissors.position.copy(tray)
  const sweeping = broom(79, 'grass', '#1c130d')
  sweeping.visible = false
  const lock = hairLock('salon-lock', 5, .007, .006, .09)
  // The short ends the comb holds off the nape for the blades: finer, more of them and hardly any sag.
  const napeLock = hairLock('salon-nape-lock', 17, .0011, .00038, .045)

  shop.updateMatrixWorld(true)
  const stowedBase = stowed.getWorldPosition(v())
  const stowedGrip = stowed.localToWorld(v(.076, 1.15, 0))
  const stowedTurn = stowed.getWorldQuaternion(new T.Quaternion())
  const stowedAxis = stowedGrip.clone().sub(stowedBase).normalize()
  const sprayAt = rack.getWorldPosition(v()).add(v(0, .1, 0))
  const combAt = laidComb.getWorldPosition(v()).add(v(0, .01, 0))

  // A point beside, above and ahead of the barber where he stands now.
  const own = (x: number, y: number, z: number): Spot => () => model.localToWorld(v(x, y, z))
  const fixed = (p: T.Vector3): Spot => () => p
  const nudge = (spot: Spot, x: number, y: number, z: number): Spot => () => spot().clone().add(v(x, y, z))
  // How a hand is turned: fingers one way, palm another, seen from him, from the room or from the customer.
  const turned = (frame: T.Object3D | null, side: 'L' | 'R', fingers: T.Vector3, palm: T.Vector3): Turn => {
    const q = handTurn(side, fingers, palm)
    return () => frame ? frame.getWorldQuaternion(new T.Quaternion()).multiply(q) : q.clone()
  }
  const mine = (side: 'L' | 'R', f: number[], p: number[]) => turned(model, side, v(...f), v(...p))
  const room = (side: 'L' | 'R', f: number[], p: number[]) => turned(null, side, v(...f), v(...p))
  // The customer's head with its rollers as an egg. az runs from the back of the head (0) round to the side he
  // stands on (1.57) and the face; el from ear level (0) to the crown (1.57); off is how far out from the hair.
  const RADII = v(.108, .118, .11), MIDDLE = v(0, .15, .005)
  const rollerCentre = head(MIDDLE.x, MIDDLE.y, MIDDLE.z)
  const out = (az: number, el: number) => v(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az))
  const scalp = (az: number, el: number, off = 0): Spot => {
    const n = out(az, el)
    return head(MIDDLE.x + n.x * (RADII.x + off), MIDDLE.y + n.y * (RADII.y + off), MIDDLE.z + n.z * (RADII.z + off))
  }
  // A hand against the hair: palm in, fingers running up over the head and leaning forward or back.
  const onHair = (side: 'L' | 'R', az: number, el: number, lean = 0): Turn => {
    const n = out(az, el), rise = v(0, 1, 0).projectOnPlane(n).normalize().applyAxisAngle(n, lean)
    return turned(neck, side, rise, n.clone().negate())
  }

  // His free hand flies to his chest: the spot is on the chest itself, so it leans and turns with him.
  const onChest = bones.torso.worldToLocal(model.localToWorld(v(-.045, 1.19, -.125)))
  const heart = {
    L: (() => bones.torso.localToWorld(onChest.clone())) as Spot,
    turnL: (() => bones.torso.getWorldQuaternion(new T.Quaternion()).multiply(model.getWorldQuaternion(new T.Quaternion()).invert()).multiply(mine('L', [.85, .5, .1], [0, -.1, 1])())) as Turn,
    gripL: .12,
  }

  const ready: Pose = {
    R: own(.17, 1.02, -.23), L: own(-.16, .99, -.2), turnR: mine('R', [-.35, .15, -.9], [-1, .1, .2]), turnL: mine('L', [.35, .05, -.9], [1, .2, .2]),
    lean: -.04, turn: 0, nod: -.08, look: 0, crouch: 0, gripR: .55, gripL: .35, hip: .025, tilt: .05, smile: .2, brows: .05, gasp: 0,
  }

  // The broom runs from its head on the floor to the upper hand.
  type Broom = { foot: T.Vector3, top: T.Vector3 }
  const lerp = (a: Broom, b: Broom, t: number): Broom => ({ foot: a.foot.clone().lerp(b.foot, t), top: a.top.clone().lerp(b.top, t) })
  const atRest = (): Broom => ({ foot: stowedBase.clone(), top: stowedGrip.clone() })
  // How far the top of the carried broom is swung aside, set each frame.
  let broomSway = 0, broomIn = 0
  const carried = (): Broom => ({ foot: model.localToWorld(v(.11, .06, -.4 + .08 * broomIn)), top: model.localToWorld(v(.07 + .16 * broomSway, 1.1 + .03 * Math.abs(broomSway), -.29 + .03 * broomIn)) })
  // Both fists closed round the handle, thumbs up it, fingers coming round from each side.
  const round = (side: 'L' | 'R', now: () => Broom): Turn => () => {
    const { foot, top } = now(), thumb = top.clone().sub(foot).normalize()
    const fingers = v(side === 'R' ? -1 : 1, 0, -.6).applyQuaternion(model.quaternion).projectOnPlane(thumb).normalize()
    return handTurn(side, fingers, palmRound(side, fingers, thumb))
  }
  const grips = (now: () => Broom) => ({
    R: (() => now().top) as Spot,
    L: (() => { const { foot, top } = now(), length = top.distanceTo(foot); return top.clone().lerp(foot, Math.min(.5, .19 / length)) }) as Spot,
    turnR: round('R', now), turnL: round('L', now), gripR: .95, gripL: .95,
  })
  let broomNow: Broom | null = null

  type Beat = {
    name: string, seconds: number, station: Station, to?: Station,
    pose?: (t: number) => Pose, holdR: [number, Tool][], holdL: [number, Tool][],
    broom?: (t: number) => Broom, client: 'watch' | 'bow' | 'read' | 'chat',
  }
  const beats: Beat[] = []
  let holdR: Tool = 'comb', holdL: Tool = null

  function act(name: string, station: Station, seconds: number, keys: Key[], more: {
    wave?: (t: number, pose: Pose, weight: number) => void, broom?: (t: number) => Broom, client?: Beat['client'],
  } = {}) {
    const curve = keyed([[0, {}], ...keys, [seconds, ready]], ready)
    const changes = (side: 'holdR' | 'holdL', start: Tool): [number, Tool][] => {
      const list: [number, Tool][] = [[0, start]]
      for (const [t, key] of keys) if (side in key) list.push([t, key[side]!])
      return list
    }
    const R = changes('holdR', holdR), L = changes('holdL', holdL)
    holdR = R[R.length - 1][1]
    holdL = L[L.length - 1][1]
    beats.push({
      name, station, seconds, holdR: R, holdL: L, broom: more.broom, client: more.client ?? 'watch',
      pose(t) {
        const pose = curve(t)
        more.wave?.(t, pose, ease(Math.min(t, seconds - t) / .8))
        return pose
      },
    })
  }
  function walk(to: Station, client: Beat['client'] = 'watch') {
    const from = beats[beats.length - 1].to ?? beats[beats.length - 1].station
    const clip = walks[from + '-' + to]
    beats.push({ name: 'walk ' + from + ' to ' + to, station: from, to, seconds: clip ? (clip.length - 1) / 30 : .5,
      holdR: [[0, holdR]], holdL: [[0, holdL]], client })
  }
  const shake = (hand: 'R' | 'L', pose: Pose, x: number, y: number, z: number) => {
    const from = pose[hand]
    pose[hand] = () => from().clone().add(v(x, y, z))
  }
  // Roll the wrist about the fingers, as in winding a roller or snipping.
  const rock = (hand: 'R' | 'L', pose: Pose, angle: number) => {
    const from = pose[`turn${hand}`]
    pose[`turn${hand}`] = () => { const q = from(); return new T.Quaternion().setFromAxisAngle(v(0, -1, 0).applyQuaternion(q), angle).multiply(q) }
  }

  // The hand that changes over the comb: the two meet in front of his chest.
  const give = { R: own(.02, 1.06, -.27), L: own(-.04, 1.05, -.27), turnR: mine('R', [-.85, .1, -.5], [-.2, .2, 1]), turnL: mine('L', [.85, .1, -.5], [.2, .2, 1]), nod: -.3 }
  // Taking from the tray at his side, fingers down over the thing.
  const fetch = { R: nudge(fixed(tray), 0, .045, 0), turnR: room('R', [.75, -.6, -.2], [0, -1, 0]), lean: -.2, nod: -.4, gripR: .7 }
  // The glass at his mouth: its rim on the lower lip and tipped back into it, held from his right.
  const sipTurn = handTurn('R', v(-.6, .67, -.44), v(-.8, -.5, .33))
  const sip = {
    R: (() => bones.head.localToWorld(v(.024, .012, -.196))) as Spot,
    turnR: (() => bones.head.getWorldQuaternion(new T.Quaternion()).multiply(sipTurn)) as Turn,
  }
  // The comb behind his right ear, and where his fingers go to leave it there and take it.
  const EAR = v(.072, .082, .024)
  const behindEar = {
    R: (() => bones.head.localToWorld(EAR.clone().add(v(.035, -.02, -.045)))) as Spot,
    turnR: mine('R', [-.2, .45, .87], [-1, -.1, 0]), tilt: .16, gripR: .75,
  }
  const eared = make.comb()
  eared.position.copy(EAR)
  eared.rotation.set(.22, Math.PI / 2, 0)
  eared.scale.setScalar(.72)
  eared.visible = false
  bones.head.add(eared)
  // Put away, the comb stands out of his hip pocket until he draws it again.
  const pocketed = new T.Group(), stowedComb = make.comb()
  stowedComb.rotation.set(0, .95, -Math.PI / 2 + .16, 'YXZ')
  pocketed.add(stowedComb)
  pocketed.visible = false
  // 1. Fetch a roller from the tray and wind it on at the crown, the comb waiting in the other hand.
  act('tuck the comb behind his ear', 'home', 2.2, [[1.05, { ...behindEar, L: heart.L, turnL: heart.turnL, gripL: .12 }], [1.15, { holdR: null }]])
  walk('tray')
  act('pick a roller', 'tray', 2.4, [
    [.7, { ...heart, brows: .5, smile: .4, tilt: .16, hip: .045 }],
    [1.1, { ...fetch }],
    [1.3, { holdR: 'curler' }],
    [1.9, { tilt: -.08 }],
  ])
  walk('home')
  const wind = { R: scalp(1.25, .95, .012), L: scalp(.45, .95, .02), turnR: onHair('R', 1.25, .95, .7), turnL: onHair('L', .45, .95, -.5),
    lean: -.38, nod: -.3, hip: .012, tilt: .1, gripR: .6, gripL: .45 }
  act('wind the roller', 'home', 9.5, [
    [1.4, { ...wind, R: scalp(1.25, .95, .07), L: scalp(.45, .95, .04) }],
    [2.2, wind],
    [3.2, {}],
    // Half way he straightens up to tell her something: the roller held high, a hand on his chest.
    [4.3, { ...heart, R: own(.34, 1.33, -.28), turnR: mine('R', [.1, 1, -.35], [-1, .1, -.2]), lean: .03, turn: .16, nod: -.1, tilt: -.22, hip: .065, brows: .85, smile: .9, gripR: .55 }],
    // The hand flies off his chest to show how big the news is, and comes back to it.
    [5.1, { L: own(-.4, 1.36, -.3), turnL: mine('L', [-.55, .65, -.5], [.1, .55, -.85]), tilt: .2, hip: -.05, brows: 1, gripL: .05 }],
    [5.9, { ...heart, tilt: -.16, hip: .065, brows: .6, smile: 1 }],
    [6.7, { ...wind, turn: 0, smile: .3, brows: .1, tilt: .14 }],
    [7.4, { ...wind, R: scalp(1.3, .8, .006), L: scalp(.5, .85, .012) }],
    [7.6, { holdR: null }],
    [8.2, { R: scalp(1.35, .8, .03), gripR: .8 }],
  ], {
    client: 'watch',
    wave(t, pose) {
      // Turn, shift the fingers, turn again, and not while he talks.
      const chat = ease((t - 3.7) / .4) * ease((6.1 - t) / .4)
      const w = ease((t - 2.2) / .5) * ease((7.4 - t) / .5) * (1 - ease((t - 3) / .3) * ease((6.7 - t) / .3)), turn = Math.sin((t - 2.2) * 5.2)
      rock('R', pose, .85 * turn * w)
      rock('L', pose, -.18 * turn * w)
      shake('R', pose, 0, .016 * turn * w, .006 * Math.cos((t - 2.2) * 5.2) * w)
      shake('R', pose, .025 * chat * Math.sin(t * 5), .02 * chat * Math.sin(t * 3.4), 0)
      pose.gasp += .55 * chat * Math.max(0, Math.sin(t * 12.5)) * (.6 + .4 * Math.sin(t * 4.1))
    },
  })
  act('take the comb from his ear', 'home', 2.2, [[1.05, { ...behindEar, tilt: -.14, smile: .6 }], [1.15, { holdR: 'comb' }]])
  // 2. Comb the side hair down and back, the other hand steadying the head.
  const teeth = (az: number, el: number): Turn => turned(neck, 'R', out(az, el).negate(), v(0, -1, 0))
  const combAt_ = (az: number, el: number, off = 0) => ({ R: scalp(az, el, .02 + off), turnR: teeth(az, el) })
  // He draws a lock out from under the rollers, holds its end and combs along it from the root.
  const LOCK = { az: 1.05, el: -.12, far: .13 }
  const lockRoot = scalp(LOCK.az, LOCK.el, .004), lockEnd = scalp(LOCK.az, LOCK.el - .1, LOCK.far)
  const combing = { R: scalp(LOCK.az, LOCK.el + .2, .06), turnR: teeth(LOCK.az, LOCK.el), L: lockEnd, turnL: onHair('L', LOCK.az, LOCK.el, -1.2), lean: -.34, nod: -.34, gripL: .8, gripR: .8, turn: 0, look: 0 }
  act('comb', 'home', 12, [
    // The free hand goes up and over the chair back, not through it.
    [.7, { L: own(-.27, 1.3, -.22), gripL: .5, lean: -.14 }],
    [1.3, combing],
    [3.0, { tilt: -.14, brows: .4, smile: .4, hip: -.02 }],
    [4.4, { tilt: .1, hip: .05 }],
    [4.8, { L: own(-.3, 1.34, -.22), turnL: mine('L', [0, .3, -1], [1, -.3, 0]) }],
    // Half way he lets the lock drop and straightens to catch her eye in the mirror, comb aloft, a hand on his chest.
    [5.3, { ...heart, R: own(.38, 1.32, -.16), turnR: mine('R', [.35, .75, -.55], [-.6, .1, -.7]), gripR: .5, lean: .02, nod: .02, turn: -.22, look: -.45, tilt: -.24, hip: .065, brows: .85, smile: .9 }],
    // Leans in, confiding, the back of his hand to his mouth.
    [6.3, { L: (() => bones.head.localToWorld(v(-.045, -.035, -.16))) as Spot, turnL: mine('L', [.45, .88, .05], [0, -.05, 1]), R: own(.3, 1.1, -.3), turnR: mine('R', [-.1, .1, -1], [-1, .3, .1]), lean: -.2, turn: .05, look: -.05, tilt: .24, hip: -.055, nod: -.12, brows: .4, smile: .6 }],
    [6.75, { L: own(-.27, 1.27, -.33), turnL: mine('L', [-.2, .4, -.85], [.4, -.4, .7]) }],
    // And throws it open: comb up, free hand flung out with the wrist soft, hip the other way.
    [7.45, { L: own(-.36, 1.24, -.3), turnL: mine('L', [-.5, -.45, -.75], [.1, -.8, .55]), R: own(.36, 1.4, -.16), turnR: mine('R', [.4, .75, -.5], [-.6, .1, -.8]), lean: .07, turn: -.26, look: -.45, tilt: -.26, hip: .085, nod: .08, brows: 1, smile: 1, gripL: .1 }],
    // The free hand comes back round under her ear, not through her head.
    [8.65, { L: nudge(lockEnd, -.02, -.07, 0), turnL: combing.turnL, R: scalp(LOCK.az, LOCK.el + .3, .1), turnR: combing.turnR, gripL: .4, lean: -.18, turn: 0, look: 0 }],
    [9.6, { ...combing, tilt: .14, brows: .05, smile: .35, hip: .02 }],
    [10.8, {}],
  ], {
    wave(t, pose) {
      // While he talks: mouth, head and hips keep time, and the comb wrist circles.
      const tell = ease((t - 5) / .4) * ease((8.3 - t) / .4)
      if (tell > 0) {
        pose.gasp += .6 * tell * Math.max(0, Math.sin(t * 12.5)) * (.6 + .4 * Math.sin(t * 4.1))
        pose.tilt += .08 * Math.sin(t * 4.4) * tell
        pose.hip += .016 * Math.sin(t * 4.4 + 1) * tell
        pose.nod += .1 * Math.max(0, Math.sin(t * 3.7)) ** 4 * tell
        shake('R', pose, .03 * Math.sin(t * 5.6) * tell, .028 * Math.cos(t * 5.6) * tell, 0)
        // Shoulders that giggle behind the hand.
        pose.lean += .03 * Math.sin(t * 17) * ease((t - 6.2) / .15) * ease((6.8 - t) / .15)
        rock('R', pose, .5 * Math.sin(t * 5.6) * tell)
        // Two pats on the chest.
        const pat = Math.max(0, Math.sin((t - 5.4) * 11)) * ease((t - 5.4) / .1) * ease((5.95 - t) / .1)
        const fwd = v(0, 0, -.035 * pat).applyQuaternion(model.quaternion)
        shake('L', pose, fwd.x, 0, fwd.z)
      }
      // In at the root, along to the end, then lifted over and back. No strokes while he talks.
      const w = ease((t - 1.3) / .4) * ease((10.9 - t) / .5) * (1 - ease((t - 4.4) / .4) * ease((9.4 - t) / .4))
      const u = ((t < 6.5 ? t - 1.3 : t - 9.3 + 1.6) / 1.6) % 1
      if (w <= 0 || t < 1.3) return
      const through = u < .65, p = through ? ease(u / .65) : 1 - ease((u - .65) / .35)
      // The comb lifts high with a flourish at the end of each stroke.
      const up = through ? 0 : Math.sin(Math.PI * (u - .65) / .35)
      const lifted = .014 + .12 * up
      const from = pose.R, here = pose.turnR
      const on: Spot = () => lockRoot().lerp(lockEnd(), .02 + .84 * p).add(v(0, lifted, 0))
      // His whole body goes with it: weight back and hip out as he draws through, head over on one side then the other.
      pose.hip += .035 * w * (p - .5)
      pose.lean += w * (.09 * p - .04 * up)
      pose.turn += .1 * w * (p - .4)
      pose.tilt += .1 * w * Math.sin((t - 1.3) * Math.PI / 1.6)
      pose.nod += .1 * w * up
      pose.R = () => from().clone().lerp(on(), w)
      pose.turnR = () => here().slerp(teeth(LOCK.az, LOCK.el)(), w)
      // The hand holding the end gives a little with each pull.
      shake('L', pose, 0, -.012 * w * (through ? p : 0), 0)
      rock('R', pose, .45 * w * (through ? p : -up))
    },
  })
  // His own mouth: the back of the hand to it, fingers up.
  const mouth: Spot = () => bones.head.localToWorld(v(-.045, -.035, -.16))
    act('gossip with his customer', 'home', 9.5, [
    [1.1, { ...heart, R: own(.25, 1.25, -.19), turnR: mine('R', [.1, 1, -.35], [-1, .1, -.2]), lean: .06, hip: .065, tilt: .24, brows: .9, gasp: .7, nod: .04, turn: .14 }],
    [2.4, { R: own(.42, 1.3, -.3), turnR: mine('R', [.55, .75, -.35], [-.5, .2, -.85]), brows: .7, gasp: .35, tilt: -.2, hip: -.04, turn: -.1 }],
    [3.3, { R: own(.15, 1.13, -.43), turnR: mine('R', [-.15, .25, -.95], [-.3, .95, .2]), L: own(-.3, 1.2, -.3), turnL: mine('L', [-.3, .5, -.8], [.7, .2, -.6]), gasp: 0, smile: .65, lean: -.06, tilt: -.1, hip: .02, brows: .4, gripL: .2 }],
    [4.6, { R: own(.36, 1.36, -.24), turnR: mine('R', [.3, .9, -.3], [-.9, .25, -.3]) }],
      [5.8, { R: own(.22, 1.04, -.22), turnR: mine('R', [.2, -.3, -.93], [-.9, .3, -.3]), L: mouth, turnL: mine('L', [.45, .88, .05], [0, -.05, 1]), smile: .95, brows: .5, lean: .06, tilt: .14, hip: .04, gripL: .15 }],
    [6.4, { L: own(-.3, 1.14, -.35), turnL: mine('L', [-.2, .2, -.95], [.2, .95, .2]), R: own(.4, 1.42, -.28), turnR: mine('R', [.5, .8, -.3], [-.6, .2, -.8]) }],
    [6.95, { L: own(-.24, 1.27, -.34), turnL: mine('L', [.25, -.7, -.65], [0, -.65, .75]), smile: .8, tilt: -.22, hip: -.05, brows: .7, gripL: .1 }],
    [7.6, { ...heart, smile: .7, tilt: -.18, hip: -.03 }],
    [8.5, { L: own(-.2, 1.05, -.25), turnL: ready.turnL, R: ready.R, turnR: ready.turnR, turn: 0, smile: .45, lean: -.03, tilt: .04, hip: .025 }],
  ], {
    client: 'chat',
    wave(t, pose) {
      // A hand that talks with him, then shoulders that shake as he laughs.
      const say = ease((t - 3.3) / .4) * ease((4.9 - t) / .4)
      // The comb hand marks the points of the story too, out of step with the other.
      const beat = ease((t - .6) / .5) * ease((8.2 - t) / .6) * Math.max(0, Math.sin(t * 2.9)) ** 2
      shake('R', pose, .02 * beat, .05 * beat, -.025 * beat)
      rock('R', pose, .5 * beat)
      // His shoulders shake behind the hand as he giggles.
      const giggle = ease((t - 5.3) / .25) * ease((6.15 - t) / .2)
      pose.lean += .022 * Math.sin(t * 21) * giggle
      pose.nod += .05 * Math.sin(t * 21 - 1) * giggle
      // His hips and head keep time with the story.
      const sway = ease((t - .8) / .6) * ease((8.3 - t) / .6)
      pose.hip += .018 * Math.sin(t * 2.6) * sway
      pose.tilt += .07 * Math.sin(t * 2.6 + .9) * sway
      pose.nod += .07 * Math.max(0, Math.sin(t * 3.7 + 1)) ** 4 * ease((t - 1) / .4) * ease((8 - t) / .4)
      shake('L', pose, 0, .022 * Math.sin((t - 3.3) * 7.5) * say, .012 * Math.sin((t - 3.3) * 5) * say)
      rock('L', pose, .35 * Math.sin((t - 3.3) * 7.5) * say)
      const talk = ease((t - 1.2) / .3) * ease((8.6 - t) / .3) * (t > 5.6 && t < 6.6 ? 0 : 1)
      pose.gasp += .55 * talk * Math.max(0, Math.sin(t * 12.5)) * (.6 + .4 * Math.sin(t * 4.1))
      pose.brows += .6 * talk * Math.max(0, Math.sin(t * 2.4)) ** 2
      const flap = ease((t - 6.7) / .2) * ease((7.4 - t) / .2)
      rock('L', pose, .5 * Math.sin((t - 6.7) * 13) * flap)
      if (t > 5.8 && t < 7.4) pose.lean += .024 * Math.sin(t * 15) * Math.sin(Math.PI * (t - 5.8) / 1.6)
      // The best part is for one ear only: down he stoops to it, a hand beside his mouth, then rears back delighted.
      const hush = ease((t - 3.1) / .8) * ease((5.5 - t) / .6)
      if (hush > 0) {
        const ear = model.worldToLocal(scalp(1.57, 0)()), round = T.MathUtils.clamp(Math.atan2(-ear.x, -ear.z), -1, 1)
        const from = pose.L, turned = pose.turnL, cupped = mine('L', [.15, 1, -.15], [1, 0, .25])
        pose.L = () => from().clone().lerp(bones.head.localToWorld(v(-.085, -.05, -.15)), hush)
        pose.turnL = () => turned().slerp(cupped(), hush)
        pose.lean -= .32 * hush
        pose.crouch += .02 * hush
        pose.turn += (.6 * round - pose.turn) * hush
        pose.look += (round - pose.look) * hush
        pose.nod -= .2 * hush
        pose.tilt += .12 * hush
        pose.hip -= .01 * hush
        pose.gripL += (.1 - pose.gripL) * hush
        pose.smile += .25 * hush
        pose.gasp *= 1 - .5 * hush
      }
      const crow = ease((t - 5.4) / .35) * ease((7.2 - t) / .7)
      pose.lean += .14 * crow
      pose.nod += .14 * crow
    },
  })
  // His hand to his own cheek, the fingers up.
  const cheek: Spot = () => bones.head.localToWorld(v(-.092, -.06, -.11))
  act('admire his work in the mirror', 'home', 5.5, [
    // Lifts the set from underneath to see how it falls.
    [1.1, { turn: -.4, look: -.55, nod: .02, lean: .02, tilt: .15, hip: .05, smile: .7, brows: .45,
      R: own(.24, 1.12, -.24), turnR: mine('R', [-.4, .4, -.8], [-1, .3, .3]), L: scalp(.7, .25, .08), turnL: onHair('L', .7, .25, -.5), gripL: .2 }],
    [1.6, {}],
    // Delighted: a hand to his cheek, the comb held up and out, all his weight on one hip.
    [2.25, { L: cheek, turnL: mine('L', [.25, .95, .1], [1, -.25, .1]), R: own(.34, 1.16, -.2), turnR: mine('R', [.6, .55, -.55], [-.5, .8, -.2]), look: -.6, turn: -.2, tilt: -.36, hip: -.09, lean: .04, brows: .9, smile: 1, gasp: .5 }],
    [2.65, { gasp: 0 }],
    // Presents it to her, both arms thrown open.
    [3.65, { L: own(-.38, 1.24, -.32), turnL: mine('L', [-.55, .1, -.8], [.1, .95, .2]), R: own(.44, 1.38, -.22), turnR: mine('R', [.5, .75, -.4], [-.5, .1, -.85]), turn: -.45, look: -.3, tilt: .3, hip: .09, lean: .08, nod: .1, brows: .7 }],
    [3.95, {}],
    [4.7, { ...heart, look: -.7, tilt: -.2, hip: -.055, smile: .85, turn: -.25, lean: 0, nod: -.05, R: own(.24, 1.08, -.24), turnR: ready.turnR }],
  ], {
    wave(t, pose, w) {
      // Pats to lift the hair, and a pleased little nod at the end.
      pose.nod += .09 * Math.sin(t * 7) * w * ease(1 - Math.abs(t - 4.8) / .6)
      shake('L', pose, 0, .02 * Math.max(0, Math.sin((t - .8) * 9)) * w * ease(1 - Math.abs(t - 1.35) / .5), 0)
    },
  })
  // 3. Round behind the chair to trim the hair at the nape.
  act('pass the comb across again', 'home', 1.6, [[.7, give], [.8, { holdL: 'comb', holdR: null }]])
  walk('tray')
  act('take the scissors', 'tray', 2.4, [
    [.7, { ...heart, brows: .5, smile: .4, tilt: -.14, hip: -.02 }],
    [1.1, { ...fetch }],
    [1.3, { holdR: 'scissors' }],
    [1.9, { tilt: .12, hip: .045 }],
  ])
  walk('home')
  walk('behind', 'bow')
  // The comb lifts a little hair at the nape and the scissors cut along it, from behind.
  // The stretches of the beat in which he is cutting: not while he talks or sits back to look.
  const CUTS = [[1.9, 3.15], [4, 4.45], [8.65, 9.5]]
  const cutting = (t: number) => CUTS.some(([from, to]) => t >= from && t <= to)
  // Seconds when the edges meet. Use the same closures for the thumb and the falling hair, even on replay.
  const snips = [2.22, 2.64, 3.04, 4.35, 8.99, 9.39]
  const opening = (t: number) => {
    const close = snips.find(end => t >= end - .32 && t < end)
    if (close === undefined) return 0
    const left = close - t
    return .16 * ease((.32 - left) / .19) * ease(left / .13)
  }
  const trimAz = (t: number) => t < 5 ? .3 - .6 * ease((t - 1.8) / 2.6) : .5 - .6 * ease((t - 8.6) / 2.6)
  const nape = (side: 'L' | 'R', az: number, el: number) => {
    // Far enough out that the blade tips meet the hair and do not sink into it.
    const at = scalp(az, el, side === 'L' ? .075 : .132)
    const turn = turned(neck, side, v(side === 'L' ? .75 : -.75, .45, -.5), v(side === 'L' ? .2 : -.2, -.5, -.85))
    // The right hand has the scissors, which lie at an angle in it.
    return side === 'R' ? withScissors(side, at, turn) : { at, turn }
  }
  const cut = (az: number, el = -.72) => {
    const R = nape('R', az + .35, el - .06), L = nape('L', az - .35, el + .06)
    return { R: R.at, turnR: R.turn, L: L.at, turnL: L.turn }
  }
  act('trim the nape', 'behind', 13, [
    [.9, { R: own(.19, 1.2, -.24), L: own(-.17, 1.2, -.24), lean: -.14, brows: .3, tilt: -.1 }],
    [1.8, { ...cut(.3), lean: -.38, nod: -.4, gripL: .65, gripR: .4, hip: .012, tilt: .14 }],
    [4.4, { ...cut(-.3) }],
    // Half way he straightens to tell her something: hand on his chest, the scissors held up and away, head on one side.
    [5.3, { lean: -.02, nod: -.04, tilt: -.22, brows: .7, smile: .85, hip: .065, ...heart, R: own(.3, 1.27, -.2), turnR: mine('R', [.35, .7, -.6], [-.5, .1, -.8]), gripR: .45 }],
    // Confides behind the back of his hand, hip the other way.
    [6.3, { L: (() => bones.head.localToWorld(v(-.045, -.035, -.16))) as Spot, turnL: mine('L', [.45, .88, .05], [0, -.05, 1]), R: own(.3, 1.1, -.3), turnR: mine('R', [-.1, .1, -1], [-1, .3, .1]), lean: -.18, tilt: .24, hip: -.055, nod: -.12, brows: .4, smile: .6 }],
    // Then throws it open, scissors high.
    [6.75, { L: own(-.27, 1.27, -.33), turnL: mine('L', [-.2, .4, -.85], [.4, -.4, .7]) }],
    [7.45, { L: own(-.36, 1.24, -.3), turnL: mine('L', [-.5, -.45, -.75], [.1, -.8, .55]), R: own(.36, 1.4, -.16), turnR: mine('R', [.4, .75, -.5], [-.6, .1, -.8]), lean: .05, tilt: -.26, hip: .085, nod: .08, brows: 1, smile: 1, gripL: .1 }],
    [8.6, { ...cut(.5), lean: -.38, nod: -.4, tilt: .1, brows: .1, smile: .2, hip: .012 }],
    [11.2, { ...cut(-.1, -.78) }],
    [12.1, { R: own(.2, 1.2, -.24), L: own(-.18, 1.2, -.24), lean: -.12, nod: -.2, tilt: .15, smile: .6, hip: .045 }],
  ], {
    client: 'bow',
    wave(t, pose, w) {
      // Snips in bunches, stepping the two hands along the hair.
      const busy = ease((t - 1.8) / .3) * ease((11.4 - t) / .3) * (1 - ease((t - 4.3) / .4) * ease((8.7 - t) / .4))
      // He does not crouch over it like a clerk: the hips swing as he steps the cut along, the head goes over to
      // judge it, and after a run of snips he sits back with a flick of the scissors to look, and at her in the glass.
      pose.hip += .032 * Math.sin(t * 2.1) * busy
      pose.tilt += .12 * Math.sin(t * 2.1 + 1.2) * busy
      for (const [from, long, ramp] of [[3, 1.05, .3], [9.3, 1.9, .55]]) {
        const look = ease((t - from) / ramp) * ease((from + long - t) / ramp)
        if (look <= 0) continue
        pose.lean += .2 * look
        pose.nod += .28 * look
        pose.look -= .4 * look
        pose.brows += .5 * look
        pose.smile += .5 * look
        pose.hip += .035 * look
        const flick = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - from - .15) / .6)))
        shake('R', pose, .05 * look, .11 * look + .04 * flick, .03 * look)
        rock('R', pose, .9 * flick)
        // The second time is not the first over again: comb to his chest, head over the other way, a little laugh.
        if (from < 5) { shake('L', pose, -.03 * look, -.02 * look, .02 * look); continue }
        const held = { at: pose.L, turn: pose.turnL }
        pose.L = () => held.at().clone().lerp(heart.L(), look)
        pose.turnL = () => held.turn().slerp(heart.turnL(), look)
        pose.tilt -= .38 * look
        pose.gasp += .5 * look * Math.max(0, Math.sin(t * 13))
        pose.lean += .025 * look * Math.sin(t * 17)
      }
      const telling = ease((t - 5) / .3) * ease((7.9 - t) / .3)
      pose.gasp += .55 * telling * Math.max(0, Math.sin(t * 12.5))
      pose.tilt += .07 * Math.sin(t * 4) * telling
      shake('R', pose, .025 * Math.sin(t * 5.6) * telling, .03 * Math.cos(t * 5.6) * telling, 0)
      rock('R', pose, .4 * Math.sin(t * 5.6) * telling)
      // Shoulders that giggle behind the hand.
      pose.lean += .03 * Math.sin(t * 17) * ease((t - 6.2) / .15) * ease((6.8 - t) / .15)
      shake('R', pose, .012 * Math.sin(t * 11) * busy * w, 0, 0)
      shake('L', pose, 0, .022 * Math.max(0, Math.sin(t * 2.3 + 2)) ** 2 * busy, 0)
    },
  })
  walk('home', 'watch')
  walk('tray')
  act('put the scissors back', 'tray', 2.4, [
    [.7, { ...heart, brows: .35, tilt: .14, hip: .04 }],
    [1.1, { ...fetch }],
    [1.3, { holdR: null }],
  ])
  walk('home')
  act('take the comb back again', 'home', 1.6, [[.7, give], [.8, { holdR: 'comb', holdL: null }]])
  // 4. Fetch the setting lotion from the counter, mist the rollers and take it back.
  const bottle = room('R', [0, -.1, -1], [-1, 0, 0])
  const swap = (name: string, down: 'comb' | 'spray', up: 'comb' | 'spray') => {
    const spot = { comb: fixed(combAt), spray: fixed(sprayAt) }
    const how = { comb: room('R', [0, -.55, -.8], [0, -1, .3]), spray: bottle }
    act(name, 'counter', 4.4, [
      [1.2, { ...heart, R: spot[down], turnR: how[down], lean: down === 'comb' ? -.42 : -.13, nod: -.3, crouch: .07, turn: down === 'comb' ? .55 : .05, tilt: .14, hip: .045 }],
      [1.35, { holdR: null }],
      // Between the two, the free hand flies off his chest from a soft wrist, and comes back for the next reach.
      [2.02, { R: nudge(spot[down], 0, .07, .08), lean: -.06, gripR: .3, L: own(-.36, 1.24, -.28), turnL: mine('L', [-.5, -.45, -.75], [.1, -.8, .55]), gripL: .05, tilt: -.22, hip: -.05, brows: .8, smile: .9 }],
      [2.8, { L: heart.L, turnL: heart.turnL, gripL: .12, R: spot[up], turnR: how[up], lean: up === 'comb' ? -.42 : -.13, crouch: .07, turn: up === 'comb' ? .55 : .05, gripR: .72 }],
      [2.95, { holdR: up }],
      [3.7, { R: nudge(spot[up], 0, .1, .1), lean: -.03, L: ready.L, turnL: ready.turnL, tilt: -.1 }],
    ], { client: 'read' })
  }
  walk('counter', 'read')
  swap('comb down, lotion up', 'comb', 'spray')
  walk('home')
  // The bottle a hand's breadth above and beside the rollers, nozzle at them; the other hand shields her brow.
  const mist = (az: number) => ({ R: scalp(az, .15, .17), turnR: (() => {
    const at = scalp(az, .15, .17)(), to = head(MIDDLE.x, MIDDLE.y + .05, MIDDLE.z)().sub(at).setY(0).normalize()
    return handTurn('R', to.setY(.55), v(-1, 0, 0).applyQuaternion(model.quaternion))
  }) as Turn })
  // Half way round he stops to chat: the bottle up by his shoulder, a hand on his chest, then back to work.
  const aside = { ...heart, R: own(.36, 1.3, -.3), turnR: bottle, lean: .03, turn: .18, nod: -.08, tilt: .22, hip: .065, smile: .9, brows: .8, gripL: .12 }
  act('mist the rollers', 'home', 10, [
    [1.3, { ...mist(1.7), L: own(-.16, 1.04, -.24), turnL: mine('L', [.5, .1, -.85], [1, .1, .3]), lean: -.14, nod: -.24, gripL: .1, gripR: .6, hip: .03, tilt: -.1 }],
    [2.8, { ...mist(1.0) }],
    [3.8, { ...aside }],
    // His free hand flies wide from his chest and comes back.
    [4.6, { ...aside, L: own(-.4, 1.36, -.3), turnL: mine('L', [-.55, .65, -.5], [.1, .55, -.85]), gripL: .05, tilt: -.18, hip: -.05, brows: 1, smile: 1 }],
    [5.4, { ...aside, tilt: .14, hip: .065 }],
    [6.8, { ...mist(.8), L: own(-.16, 1.04, -.24), turnL: mine('L', [.5, .1, -.85], [1, .1, .3]), lean: -.14, nod: -.24, turn: 0, tilt: .12, hip: .02, smile: .45, brows: .1 }],
    [8.5, { ...mist(1.3) }],
  ], {
    wave(t, pose, w) {
      // Squeeze in short bursts and pull the wrist back after each one, but not while he talks.
      const chat = ease((t - 3.4) / .4) * ease((5.6 - t) / .4)
      const press = squeeze(t) * w
      pose.gripR += .35 * press
      shake('R', pose, .007 * press, .004 * press, 0)
      pose.gasp += .55 * chat * Math.max(0, Math.sin(t * 12.5)) * (.6 + .4 * Math.sin(t * 4.1))
      pose.hip += .016 * chat * Math.sin(t * 4)
    },
  })
  walk('counter', 'read')
  // The glass stands a little above and beside the pinch.
  const cup = fixed(teaAt.clone().add(v(.03, -.028, 0)))
  const holdCup = room('R', [0, -.1, -1], [-1, 0, 0])
  act('lotion back, a sip of tea, comb up', 'counter', 11.6, [
    [1.2, { ...heart, R: fixed(sprayAt), turnR: bottle, lean: -.26, nod: -.42, turn: .05 }],
    [1.35, { holdR: null }],
    [2.3, { ...heart, R: cup, turnR: holdCup, gripR: .7, turn: -.2, lean: -.27, tilt: .14, brows: .4 }],
    [2.45, { holdR: 'tea' }],
    [3.7, { ...sip, L: own(-.19, 1.0, -.02), lean: .02, nod: .06, turn: 0, hip: .045, tilt: .1 }],
    [4.6, { nod: .2, smile: 0 }],
    // Ah, that is good: the glass lowered, a hand to his chest with his eyes up, then flung wide as he says so.
    [5.6, { ...heart, R: own(.27, 1.1, -.29), turnR: holdCup, nod: .2, smile: 1, brows: .9, tilt: -.22, hip: .06 }],
    [6.7, { L: own(-.42, 1.32, -.24), turnL: mine('L', [-.6, .6, -.5], [.1, .6, -.8]), gripL: .05, nod: .06, tilt: .2, hip: -.05, turn: -.15 }],
    [7.5, { ...heart, nod: .02, tilt: .1, hip: .03, smile: .6, brows: .3 }],
    [8.6, { R: cup, turnR: holdCup, L: ready.L, turnL: ready.turnL, lean: -.27, nod: -.4, turn: -.2, hip: .025, smile: .3 }],
    [8.75, { holdR: null }],
    [9.8, { R: fixed(combAt), turnR: room('R', [0, -.55, -.8], [0, -1, .3]), gripR: .72, turn: .55, lean: -.42 }],
    [9.95, { holdR: 'comb' }],
    [10.6, { ...heart, R: nudge(fixed(combAt), 0, .1, .1), lean: -.1, tilt: -.14 }],
  ], { client: 'read' })
  walk('home')
  // She pays while the set dries: the note comes out from under the cape into his left hand.
  const handover = fixed(at(1.41, .985, .67))
  act('take payment', 'home', 9.6, [
    [1.4, {}],
    [3, { L: handover, lean: -.2, nod: -.25, turn: 0, gripL: .3, smile: .5 }],
    [3.7, { gripL: .75 }],
    [4.6, { L: own(-.17, 1.12, -.26), lean: -.03, brows: .3 }],
    [5.8, { L: own(-.17, .9, -.09), nod: -.3 }],
    [6.5, {}],
  ])
  // Work back from the comb to the palm. The narrow end stays between the same
  // fingers as the comb slides along its length, even as the hip swings.
  const pinch = new T.Object3D()
  const pocketTurn = () => stowedComb.getWorldQuaternion(new T.Quaternion()).multiply(pinch.quaternion.clone().invert())
  const pocketGrip = (lift: number, out = 0): Spot => () => {
    const offset = holdOf('R').sub(pinch.position).applyQuaternion(pinch.quaternion.clone().invert())
    return stowedComb.localToWorld(offset.add(v(-lift, 0, out)))
  }
  // The comb hand stays on his hip while the other makes the most of the pause.
  const perched = { R: () => pocketed.localToWorld(v(.045, .025, .035)), turnR: mine('R', [-.3, -.9, -.3], [-1, 0, .2]), gripR: .35 }
  const throat: Spot = () => bones.head.localToWorld(v(-.085, -.13, -.075))
  act('fan himself and rest', 'home', 7.4, [
    // Fans himself, chin up to the breeze.
    [.9, { ...perched, L: own(-.155, 1.43, -.235), turnL: mine('L', [.55, .8, -.1], [.4, -.1, 1]), lean: .07, nod: .14, hip: -.07, tilt: -.16, look: .15, brows: .6, smile: .55, gripL: .12 }],
    [2.6, { tilt: .12, hip: -.05, nod: .18 }],
    // Dabs the side of his neck, head laid over, hip the other way.
    [3.35, { L: throat, turnL: mine('L', [.3, .9, .3], [1, -.3, .2]), tilt: .36, hip: .08, look: -.3, nod: .02, lean: 0, brows: .3, smile: .3 }],
    [4.15, {}],
    // Blows on his nails, then holds them out at arm's length to admire, very pleased with them.
    [4.65, { L: (() => bones.head.localToWorld(v(-.06, -.07, -.17))) as Spot, turnL: mine('L', [.8, .55, 0], [0, -.2, 1]), tilt: .1, look: 0, nod: -.08, hip: .05, brows: .5, smile: .1, gasp: .45 }],
    [5.05, {}],
    [5.7, { L: own(-.17, 1.27, -.37), turnL: mine('L', [-.1, .95, -.3], [0, -.3, -.95]), tilt: -.3, look: .18, nod: .06, hip: -.07, brows: .9, smile: .9, gasp: 0, gripL: .05 }],
    [6.0, { L: own(-.16, 1.28, -.37), tilt: -.2, smile: 1 }],
    [6.85, { L: own(-.2, 1.02, -.2), turnL: ready.turnL, look: 0, nod: -.05 }],
  ], {
    wave(t, pose) {
      // A loose wrist for a fan, in three quick bursts.
      const fan = ease((t - .9) / .25) * ease((2.7 - t) / .25) * (.45 + .55 * Math.abs(Math.cos((t - .9) * 3.5)))
      rock('L', pose, .95 * Math.sin(t * 15) * fan)
      shake('L', pose, .042 * Math.sin(t * 15) * fan, 0, .012 * Math.cos(t * 15) * fan)
      // Two dabs, then a turn of the hand to see the other side of the nails.
      const dab = ease((t - 3.35) / .15) * ease((4.15 - t) / .15)
      shake('L', pose, -.018 * Math.max(0, Math.sin((t - 3.35) * 11)) * dab, 0, 0)
      rock('L', pose, .7 * ease((t - 5.7) / .15) * ease((6.35 - t) / .2) * Math.sin((t - 5.7) * 11))
    },
  })
  // 5. Put the comb in his pocket, fetch the broom and sweep the cuttings behind the chair.
  const pocket = { R: pocketGrip(0), turnR: pocketTurn, nod: -.25 }
  const abovePocket = { R: pocketGrip(.11, .012), turnR: pocketTurn }
  // Not just put away: a flick of it up beside his face, the other hand on his chest and his hip out, then tucked
  // into the pocket and given two little pats.
  const aloft = { ...heart, R: own(.29, 1.45, -.24), turnR: mine('R', [.25, .95, -.2], [-.8, .2, -.55]), hip: -.09, tilt: -.32, turn: -.14, lean: .04, nod: .06, smile: .85, brows: .7 }
  const patted = { ...pocket, hip: .08, tilt: .16, smile: .5 }
  const pat = { ...patted, R: pocketGrip(0, .026), gripR: .15 }
  act('pocket the comb', 'home', 3.4, [
    [.65, aloft],
    [.95, { ...aloft, R: own(.34, 1.38, -.34), turnR: mine('R', [.55, .25, -.8], [-.4, -.85, -.55]) }],
    [1.15, aloft],
    [1.72, { ...patted, ...abovePocket }],
    [2.08, patted],
    [2.2, { holdR: null }],
    [2.4, { ...pat, R: pocketGrip(.015, .073) }],
    [2.58, pat],
    [2.76, { ...pat, R: pocketGrip(.015, .073) }],
    [2.9, pat],
  ])
  walk('broom', 'read')
  // He turns his left shoulder in, or that hand stops short of the handle.
  const reaching = { ...grips(atRest), gripR: .15, gripL: .15, lean: -.36, nod: -.3, turn: -.14 }
  act('take the broom', 'broom', 2.6, [
    [.9, reaching],
    [1.05, { holdR: 'broom' }],
    [2.4, { ...grips(carried) }],
  ], { client: 'read', broom: t => lerp(atRest(), carried(), ease((t - 1.05) / 1.35)) })
  beats[beats.length - 1].pose = keyed([[0, {}], [.9, reaching],
    [1.1, { gripR: .95, gripL: .95 }], [2.6, { ...grips(carried), lean: -.04, nod: -.1 }]], ready)
  const carry: Pose = { ...ready, ...grips(carried) }
  walk('sweep', 'read')
  // Head strokes from in front of him towards his left, then lift and set back. No two take the same time,
  // and after the third he stops a moment to look at the pile.
  const STROKES = [1.7, 1.5, 2.6, 1.6, 1.8, 2.2]
  const strokeAt = (t: number) => {
    let n = 0
    while (t >= STROKES[n % STROKES.length]) t -= STROKES[n++ % STROKES.length]
    return { n, u: Math.max(0, Math.min(1, n % STROKES.length === 2 ? (t - .8) / 1.8 : t / STROKES[n % STROKES.length])) }
  }
  const stroke = (t: number): Broom => {
    const { n, u } = strokeAt(t)
    const push = u < .62 ? ease(u / .62) : 1 - ease((u - .62) / .38)
    const lift = u < .62 ? 0 : .06 * Math.sin(Math.PI * (u - .62) / .38)
    // Each stroke reaches its own distance; the lifted head moves across to the next one on the way back.
    const reaches = [-.68, -.58, -.74, -.62, -.7]
    const reach = T.MathUtils.lerp(reaches[n % 5], reaches[(n + 1) % 5], u < .62 ? 0 : ease((u - .62) / .38))
    const foot = model.localToWorld(v(.5 - 1.0 * push, .004 + lift, reach + .1 * Math.sin(Math.PI * push)))
    const top = model.localToWorld(v(.17 - .2 * push, 1.08 + .02 * push, -.27 - .03 * push))
    return { foot, top }
  }
  // Half way he stops, the broom upright in one hand, to tell her something with the other on his chest.
  // Further on he cannot help himself: the broom is his partner for a few bars of a waltz.
  const DANCE = [10, 13.8], SWEEP = 16
  const swept = (t: number) => Math.max(0, Math.min(t, 5.6) - 1.2) + Math.max(0, Math.min(t, DANCE[0]) - 8.6) + Math.max(0, t - DANCE[1])
  const dancing = (t: number) => ease((t - DANCE[0]) / .6) * ease((DANCE[1] - t) / .6)
  const bar = (t: number) => Math.sin((t - DANCE[0] - .3) * Math.PI / .85)
  // It leans as he leans, its head on the floor.
  const partner = (t: number): Broom => ({
    foot: model.localToWorld(v(-.02 - .08 * bar(t), .004, -.5)), top: model.localToWorld(v(.02 + .2 * bar(t), 1.12, -.29)),
  })
  const resting = (t: number) => ease((t - 5.6) / .7) * ease((8.9 - t) / .6)
  const sweeps = (t: number) => {
    const stroking = lerp(carried(), stroke(swept(t)), ease(t / 1.2) * ease((SWEEP - t) / 1.2))
    return lerp(lerp(stroking, carried(), resting(t)), partner(t), dancing(t))
  }
  beats.push({
    name: 'sweep', station: 'sweep', seconds: SWEEP, client: 'read', holdR: [[0, 'broom']], holdL: [[0, null]], broom: sweeps,
    pose(t) {
      const r = resting(t), d = dancing(t), w = ease(t / 1.2) * ease((SWEEP - t) / 1.2) * (1 - r) * (1 - d), { n, u } = strokeAt(swept(t))
      const look = n % STROKES.length === 2 ? ease(1 - Math.abs(t - 4.8) / .8) : 0
      const side = u < .62 ? ease(u / .62) * 2 - 1 : 1 - ease((u - .62) / .38) * 2
      const held = grips(() => sweeps(t))
      const pose = { ...carry, ...held, hip: ready.hip - .07 * w * side + .06 * r, lean: -.04 - .16 * w + .14 * look, nod: -.1 - .3 * w - .12 * look,
        turn: w * .48 * side, look: 0, crouch: .045 * w, tilt: .22 * r, smile: .2 + .7 * r, brows: .05 + .6 * r }
      if (r > 0) {
        pose.L = () => held.L().clone().lerp(heart.L(), r)
        pose.turnL = () => held.turnL().slerp(heart.turnL(), r)
        pose.gripL = held.gripL + (heart.gripL - held.gripL) * r
        pose.gasp = .5 * r * Math.max(0, Math.sin(t * 12)) * (t > 6.4 && t < 8 ? 1 : 0)
        // The hand does not stay put: off his chest it goes, flung wide with a soft wrist and fluttering, the hip
        // popped under it, then back to hide a laugh.
        const fling = ease((t - 6.3) / .6) * ease((7.9 - t) / .6), shy = ease((t - 7.4) / .6) * ease((8.9 - t) / .6)
        const wide = own(-.4, 1.3, -.28), lips: Spot = () => bones.head.localToWorld(v(-.045, -.035, -.16))
        const flung = mine('L', [-.5, -.45, -.75], [.1, -.8, .55]), hidden = mine('L', [.45, .88, .05], [0, -.05, 1])
        const chest = pose.L, chestTurn = pose.turnL
        pose.L = () => chest().clone().lerp(wide(), fling).lerp(lips(), shy)
        pose.turnL = () => chestTurn().slerp(flung(), fling).slerp(hidden(), shy)
        pose.L = ((from: Spot) => () => from().clone().add(v(0, .025 * Math.sin(t * 13) * fling, 0)))(pose.L)
        pose.hip += .06 * fling - .1 * shy
        pose.tilt += -.45 * fling + .1 * shy
        pose.lean += .1 * fling - .08 * shy + .03 * shy * Math.sin(t * 17)
        pose.nod += .12 * fling - .1 * shy
      }
      if (d > 0) {
        // Hips one way, head and shoulders the other, chin up.
        const sway = bar(t)
        // One hand is enough for this partner: the other goes to his heart.
        const holding = held.L, holdingTurn = held.turnL
        pose.L = () => holding().clone().lerp(heart.L(), d)
        pose.turnL = () => holdingTurn().slerp(heart.turnL(), d)
        pose.gripL = held.gripL + (heart.gripL - held.gripL) * d
        pose.hip += .12 * d * sway
        pose.tilt += .5 * d * sway
        pose.turn = (pose.turn ?? 0) - .3 * d * sway
        pose.lean += .05 * d
        pose.nod += .1 * d
        pose.crouch = (pose.crouch ?? 0) + .05 * d * (1 - Math.abs(sway))
        pose.smile = .2 + .8 * d
        pose.brows = .05 + .7 * d
      }
      return pose
    },
  })
  walk('broom', 'read')
  act('stand the broom up', 'broom', 3.6, [], { client: 'read' })
  Object.assign(beats[beats.length - 1], {
    holdR: [[0, 'broom'], [2, null]], broom: (t: number) => lerp(carried(), atRest(), ease(t / 1.8)),
    pose: keyed([[0, grips(carried)], [1.8, { ...grips(atRest), lean: -.36, nod: -.3, turn: -.14 }], [2.15, { gripR: .15, gripL: .15 }], [3.6, ready]], ready),
  })
  holdR = null
  walk('home', 'watch')
  // Out it comes with a flourish: swept wide and high, a hand on his hip and his head tossed the other way.
  const akimbo = { L: own(-.21, .98, -.02), turnL: mine('L', [.25, -.65, -.7], [1, .2, 0]), gripL: .25 }
  const drawn = { ...akimbo, R: own(.33, 1.36, -.24), turnR: mine('R', [.8, .55, -.2], [-.2, .3, -.93]), hip: .1, tilt: .34, turn: .16, look: .25, nod: .1, lean: .05, smile: .9, brows: .8 }
  act('take the comb out', 'home', 3.4, [
    [.9, { ...pocket, ...akimbo, hip: -.07, tilt: -.15 }],
    [1.1, { holdR: 'comb' }],
    [1.4, abovePocket],
    [1.62, { ...akimbo, R: own(.27, 1.19, -.3), turnR: mine('R', [.2, .5, -.85], [-1, .1, -.2]), hip: .02 }],
    [1.95, drawn],
    [2.25, { ...drawn, R: own(.3, 1.46, -.26), turnR: mine('R', [.2, .97, -.15], [-.5, 0, -.86]), tilt: .24 }],
    [2.65, drawn],
  ])
  // While the broom is carried its grips replace the hanging arms.
  const carrying = (beat: Beat) => beat.holdR[0][1] === 'broom' && !beat.pose

  const starts: number[] = []
  let loop = 0
  for (const beat of beats) { starts.push(loop); loop += beat.seconds }

  // Every moment of the loop at which a hand takes a thing or lets it go.
  const changes = { R: [] as [number, Tool, string][], L: [] as [number, Tool, string][] }
  for (const side of ['R', 'L'] as const) {
    beats.forEach((beat, i) => {
      for (const [at, tool] of side === 'R' ? beat.holdR : beat.holdL)
        if (changes[side].at(-1)?.[1] !== tool) changes[side].push([starts[i] + at, tool, beat.name])
    })
    const list = changes[side]
    if (list.length > 1 && list[0][1] === list[list.length - 1][1]) list.shift()
  }

  const talk: Pose = { ...ready, R: own(.22, 1.06, -.26), L: own(-.2, .99, -.16), turnR: mine('R', [-.2, .15, -1], [-.6, .8, 0]), nod: 0, lean: -.03 }
  const stance = (station: Station) => {
    const { at: [a, b], face: [x, z] } = places.stations[station]
    return { a, b, yaw: Math.atan2(-x, -z) }
  }
  const ankleL = v(), ankleR = v()

  // How far the hips must come down for both ankles to be within reach, knees a little bent.
  function need(a: number, b: number, yaw: number, left: T.Vector3, right: T.Vector3, bob: number, reach = reachLeg) {
    let drop = 0
    for (const [ankle, x] of [[left, -hipWidth], [right, hipWidth]] as const) {
      const flat = (origin.x + a + x * Math.cos(yaw) - ankle.x) ** 2 + (origin.z + b - x * Math.sin(yaw) - ankle.z) ** 2
      drop = Math.max(drop, hipHeight + bob + thighDrop - ankle.y - Math.sqrt(Math.max(.25, reach * reach - flat)))
    }
    return drop
  }
  // Eased over a whole step for each walk, so the hips rise and fall as one motion.
  const sinks = new Map<string, number[]>()
  function sinkOf(name: string, clip: number[][], t: number) {
    let table = sinks.get(name)
    if (!table) {
      // With the broom the hips stay up, or its handle meets his thigh.
      const soft = name.includes('sweep') ? reachLeg : reachLeg * .985
      // Where the rolling shoes really put the ankles.
      const under = (r: number[], i: number, reach?: number) => {
        const { L, R } = stepsAt(clip, i / 30, sole)
        return need(r[0], r[1], r[2], at(r[4] + L.a, sole + r[6] + L.rise, r[5] + L.b), at(r[7] + R.a, sole + r[9] + R.rise, r[8] + R.b), r[3], reach)
      }
      const raw = clip.map((r, i) => under(r, i, soft))
      const wide = (list: number[], n: number, join: (near: number[]) => number) =>
        list.map((_, i) => join(Array.from({ length: n * 2 + 1 }, (_, k) => list[Math.min(list.length - 1, Math.max(0, i + k - n))])))
      const mean = (near: number[]) => near.reduce((sum, x) => sum + x, 0) / near.length
      sinks.set(name, table = wide(wide(wide(raw, 4, near => Math.max(...near)), 5, mean), 3, mean))
      // The stances at either end are not walking: they keep the standing reach. In stride the legs stop just
      // short of straight, where a knee would snap back and forth with the least movement of the hip.
      const ends = [0, clip.length - 1].map(i => under(clip[i], i))
      table.forEach((x, i) => {
        const near = ease(1 - Math.min(i, table!.length - 1 - i) / 12)
        table![i] = x + (ends[i < table!.length / 2 ? 0 : 1] - x) * near
      })
    }
    const f = Math.min(table.length - 2, Math.floor(t * 30)), s = Math.min(1, t * 30 - f)
    return table[f] + (table[f + 1] - table[f]) * s
  }

  const SPRAY_GIVE = .25
  // Which way the bottle's nozzle points, as a turn about the upright from east.
  function aimOf(beat: Beat, t: number, from: T.Vector3) {
    const ahead = model.rotation.y + Math.PI / 2
    // The nozzle swings round to its mark and back over half a second: it also turns his wrist.
    let to: T.Vector3, weight: number
    if (beat.name === 'mist the rollers') {
      to = neck.localToWorld(v(chin.position.x, chin.position.y + .2, chin.position.z))
      // While he chats the bottle rests by his shoulder, pointing the way he faces.
      weight = ease(t / 1) * ease((beat.seconds - t) / 1) * (1 - ease((t - 3.2) / .6) * ease((6.6 - t) / .8))
    } else if (beat.name === 'walk home to counter') {
      // While he scents himself it comes round to his own face.
      to = bones.head.getWorldPosition(v())
      weight = ease((t - .1) / .5) * ease((1.83 - t) / .6)
    } else return ahead
    const level = Math.atan2(-(to.z - from.z), to.x - from.x)
    return ahead + Math.atan2(Math.sin(level - ahead), Math.cos(level - ahead)) * weight
  }

  // Set the whole salon to one moment of the loop. talking and watching are 0 to 1.
  const read = { weight: 0, page: 0 }
  let clockNow = 0
  function seek(time: number, talking = 0, watch: T.Vector3 | null = null, clock = time, hail = -1) {
    clockNow = clock
    const now = ((time % loop) + loop) % loop
    let i = beats.length - 1
    while (starts[i] > now) i--
    const beat = beats[i], t = now - starts[i]
    // Compare the same absolute times as settle(). Subtracting the beat
    // start can put the gripping hand one frame behind the tool transfer.
    const pick = (list: [number, Tool][]) =>
      list.reduce((held, [from, tool]) => now >= starts[i] + from ? tool : held, list[0][1])

    // Feet and body first: the hands' targets are measured from them.
    let a: number, b: number, yaw: number, bob = 0, stride = 0, row: number[] | null = null
    let left = 0, right = 0
    let steps: { L: Step, R: Step } | null = null
    const clip = beat.to ? walks[beat.station + '-' + beat.to] : null
    if (clip) {
      const f = Math.min(clip.length - 2, Math.floor(t * 30)), s = Math.min(1, t * 30 - f)
      row = clip[f].map((x, c) => x + (clip[f + 1][c] - x) * s)
      ;[a, b, yaw, bob] = row
      ankleL.copy(at(row[4], sole + row[6], row[5]))
      ankleR.copy(at(row[7], sole + row[9], row[8]))
      left = -(ankleL.x - origin.x - a) * Math.sin(yaw) - (ankleL.z - origin.z - b) * Math.cos(yaw)
      right = -(ankleR.x - origin.x - a) * Math.sin(yaw) - (ankleR.z - origin.z - b) * Math.cos(yaw)
      stride = ease(Math.min(t, beat.seconds - t) / .6)
      steps = stepsAt(clip, t, sole)
    } else {
      ({ a, b, yaw } = stance(beat.station))
      const cos = Math.cos(yaw), sin = Math.sin(yaw)
      ankleL.copy(at(a - .11 * cos, sole, b + .11 * sin))
      ankleR.copy(at(a + .11 * cos, sole, b - .11 * sin))
    }
    if (beat.name === 'sweep') {
      // Twice he steps the left foot out after the cuttings and brings it back.
      for (const from of [3.6, 7.4]) {
        const out = ease((t - from) / .55) - ease((t - from - 2.2) / .55)
        const lift = (s: number) => s > 0 && s < .55 ? Math.sin(Math.PI * s / .55) : 0
        const up = lift(t - from) + lift(t - from - 2.2)
        ankleL.x += -Math.sin(yaw) * .2 * out
        ankleL.z += -Math.cos(yaw) * .2 * out
        ankleL.y += .045 * up
        a -= Math.sin(yaw) * .07 * out
        b -= Math.cos(yaw) * .07 * out
      }
      // Light steps in time, the free foot coming up on its toes.
      const d = dancing(t)
      ankleL.y += .05 * d * Math.max(0, bar(t))
      ankleR.y += .05 * d * Math.max(0, -bar(t))
    }
    model.position.copy(at(a, 0, b))
    model.rotation.y = yaw
    model.updateMatrixWorld(true)

    let pose: Pose
    if (beat.pose) pose = beat.pose(t)
    else if (carrying(beat)) pose = { ...carry }
    else {
      // The arms come from the walk clip below; the hands only wait here to blend out of and into it.
      // Carried, a small thing is held a little higher and closer, clear of the tray.
      pose = { ...ready, R: own(.17 - .03 * stride, 1.02 + .1 * stride, -.23 + .05 * stride), nod: .03, lean: -.02, gripR: beat.holdR[0][1] ? .7 : .3, gripL: beat.holdL[0][1] ? .7 : .3,
        hip: ready.hip * (1 - stride), tilt: ready.tilt * (1 - stride), smile: .3 }
    }
    if (talking > 0 && !clip) {
      const mixed = between(pose, { ...talk, hip: pose.hip, tilt: pose.tilt, crouch: pose.crouch }, talking)
      if (beat.holdR[0][1] === 'broom') Object.assign(mixed, { R: pose.R, L: pose.L, turnR: pose.turnR, turnL: pose.turnL, gripR: pose.gripR, gripL: pose.gripL })
      pose = mixed
    }
    let hailed = 0
    // Someone he knows: his free hand flies to his chest, then waves high with a loose wrist.
    if (hail >= 0 && !clip && pick(beat.holdL) === null && pick(beat.holdR) !== 'broom') {
      const weight = ease(hail / .4) * ease((3.5 - hail) / .8) * (1 - talking), wide = ease((hail - .75) / .45) * ease((2.9 - hail) / .5)
      hailed = weight
      // He swings round to them as far as his waist allows, and his hands come round with him.
      const to = watch ? model.worldToLocal(watch.clone()) : v(0, 0, -1)
      const turn = T.MathUtils.clamp(Math.atan2(-to.x, -to.z), -2.2, 2.2)
      const round = (x: number, y: number, z: number) => own(...v(x, y, z).applyAxisAngle(v(0, 1, 0), turn).toArray())
      const faced = (side: 'L' | 'R', f: number[], p: number[]) => mine(side, v(...f).applyAxisAngle(v(0, 1, 0), turn).toArray(), v(...p).applyAxisAngle(v(0, 1, 0), turn).toArray())
      const oh: Pose = { ...pose, L: heart.L, turnL: heart.turnL, gripL: heart.gripL, R: round(.27, 1.3, -.2), turnR: faced('R', [-.3, .7, -.6], [-1, -.2, 0]),
        turn, lean: 0, nod: 0, smile: 1, brows: 1, tilt: .2, hip: .06 }
      const wave: Pose = { ...oh, L: round(-.46, 1.45, -.24), turnL: faced('L', [-.3, .9, -.3], [0, -.1, -1]), gripL: .05, tilt: -.18, hip: -.04 }
      pose = between(pose, between(oh, wave, wide), weight)
      rock('L', pose, .55 * Math.sin(hail * 11) * wide * weight)
      // The whole hand swings from side to side, across the way he faces, and his head goes with it.
      const swing = Math.sin(hail * 9) * wide * weight, across = v(.085 * swing, .025 * Math.abs(swing), 0).applyAxisAngle(v(0, 1, 0), turn).applyQuaternion(model.quaternion)
      shake('L', pose, across.x, across.y, across.z)
      pose.tilt += .1 * swing
      pose.hip += .02 * swing
    }

    const sink = clip ? sinkOf(beat.station + '-' + beat.to, clip, t) : need(a, b, yaw, ankleL, ankleR, 0)
    const quiet = low ? 0 : 1
    const breath = Math.sin(clock * 1.5) * quiet
    const step = stride * (.009 - .026 * Math.min(1, Math.abs(left - right) / .42))
    // Weight goes over the standing foot in a walk, and drifts from one leg to the other while he stands.
    const lifted = stride * (ankleL.y - ankleR.y), turning = .3 * stride * (right - left)
    const drift = .012 * Math.sin(clock * .83) * Math.sin(clock * .29 + 1) * quiet
    const sway = clip ? 1.5 * lifted + drift * (1 - stride) : drift
    bones.hips.position.set(pose.hip + sway, hipHeight + bob + step - pose.crouch, -.16 * Math.min(0, pose.lean))
    bones.hips.position.y -= sink
    // A twist is shared between hips and chest so the waist is not wrung.
    const hipShare = .35 + .2 * T.MathUtils.clamp(Math.abs(pose.turn) - 1, 0, 1)
    bones.hips.rotation.y = hipShare * pose.turn
    bones.torso.rotation.set(pose.lean + breath * .006, (1 - hipShare) * pose.turn, -1.3 * (pose.hip + sway) + .012 * Math.sin(clock * .37) * quiet)
    if (row && clip) {
      // The trunk's own motion from the walk, measured from the stance it starts in.
      const [lean, roll, chest, hips, tip] = row.slice(22).map((x, c) => (x - clip[0][22 + c]) * stride)
      bones.hips.rotation.y += hips
      bones.hips.rotation.z = tip
      bones.torso.rotation.x += lean
      bones.torso.rotation.y += chest - hips
      bones.torso.rotation.z += roll - tip
      // Over that, the hip on the stepping side dips and comes forward while the shoulders stay quiet.
      bones.hips.rotation.y += turning
      bones.torso.rotation.y -= turning
      bones.hips.rotation.z += 3.4 * lifted
      bones.torso.rotation.z -= 3.4 * lifted
    } else bones.hips.rotation.z = 0
    // Standing, his weight goes into one hip: it rises and the shoulders lean the other way. It eases off into a walk.
    const cocked = 2.1 * (pose.hip + drift) * (1 - stride)
    bones.hips.rotation.z += cocked
    bones.torso.rotation.z -= 1.35 * cocked
    // A standing take under his work (tools/motion/barber-trunk.py): the chest leans, turns and settles.
    // His hands are solved afterwards, so they stay on what they hold.
    // Four turns of the take fill the day exactly. It holds off while he reaches to his ear, which needs him square.
    const f = (((clock / loop * 4) % 1) + 1) % 1 * trunk.length
    const under = (1 - stride) * (beat.name.includes('ear') ? 1 - ease(Math.min(t, beat.seconds - t) / .5) : 1)
    const [dip, lean, twist, roll, side] = trunk[Math.floor(f)].map((x, c) => (x + (trunk[(Math.floor(f) + 1) % trunk.length][c] - x) * (f % 1)) * under)
    bones.hips.position.x += .25 * side
    bones.hips.position.y += Math.min(0, dip)
    bones.torso.rotation.x += .6 * lean
    bones.torso.rotation.y += .45 * twist
    bones.torso.rotation.z += 1.4 * roll - .25 * side
    model.updateMatrixWorld(true)
    for (const [side, ankle] of [['L', ankleL], ['R', ankleR]] as const) {
      const step = steps?.[side]
      if (step) ankle.set(ankle.x + step.a, ankle.y + step.rise, ankle.z + step.b)
      plant(bones, side, ankle, step?.yaw ?? yaw)
      if (step) bones[`ankle${side}`].quaternion.multiply(flick.setFromAxisAngle(v(1, 0, 0), -step.pitch))
    }
    // Looking at someone takes over from the work.
    // The lead grows from nothing at the start of an action, or the head would snap.
    const soon = beat.pose ? beat.pose(Math.min(beat.seconds, t + .28 * ease(t / .45))) : pose
    let look = soon.look + .55 * (soon.turn - pose.turn), nod = soon.nod
    if (row && clip) {
      const later = clip[Math.min(clip.length - 1, Math.floor(t * 30) + 14)][2] - row[2]
      look += T.MathUtils.clamp(Math.atan2(Math.sin(later), Math.cos(later)), -.7, .7) * stride
    }
    if (watch) {
      const to = model.worldToLocal(watch.clone())
      const toward = T.MathUtils.clamp(Math.atan2(-to.x, -to.z) - pose.turn, -.95, .95)
      // His face comes round to whoever he is greeting, too.
      const w = Math.max(talking, hailed, .001)
      look += (toward - look) * w
      nod += (-.05 - nod) * w
    }
    bones.neck.rotation.set(nod * .4, look * .4, 0)
    bones.head.rotation.set(nod * .6 - pose.lean * .5, look * .6, soon.tilt + 1.3 * pose.hip - 2.2 * lifted)
    model.updateMatrixWorld(true)

    // The customer: settled, watching him in the glass, bowing for the scissors or reading.
    moment = { beat: beat.name, t, seconds: beat.seconds, clock }
    customerAt(beat, i, t, clock, watch)

    const toolR = pick(beat.holdR), toolL = pick(beat.holdL)
    // Out with the broom he carries it like a dance partner: its top swings from shoulder to shoulder, his head
    // and chest leaning the other way.
    const partner = beat.name === 'walk broom to sweep' ? ease((t - 1.3) / .6) * ease((3.7 - t) / .6) : 0
    broomSway = Math.sin((t - 1.3) * 4.4) * partner
    // As he turns out of the corner the broom comes in closer, clear of the wall.
    broomIn = beat.name === 'walk broom to sweep' ? ease((t - .3) / .6) * ease((2.1 - t) / .6) : 0
    bones.head.rotation.z += .26 * broomSway
    bones.torso.rotation.z += .09 * broomSway
    broomNow = beat.broom ? beat.broom(t) : toolR === 'broom' ? carried() : null
    model.updateMatrixWorld(true)
    // His head turns to her before the hands are placed, or a hand at his mouth is left hanging where the mouth was.
    // Somebody at the door has his eye first.
    if (!watch) talkOf.him(moment, !!clip)
    // Elbows come out to clear the chest as the hands come up to her head, and stay in when they are low.
    const spraying = holding('R', 'spray', now)
    for (const side of ['R', 'L'] as const) {
      const at = clear(pose[side]())
      const turn = pose[`turn${side}`]()
      // With the bottle his hand goes round its neck: fingers the way the nozzle points and the thumb up.
      if (side === 'R' && spraying > 0) {
        const level = aimOf(beat, t, at), fingers = v(Math.cos(level), 0, -Math.sin(level))
        turn.slerp(handTurn('R', fingers, palmRound('R', fingers, v(0, 1, 0))), spraying)
      }
      // The elbow of the hand with the glass stays down and in.
      // Eased in and out: switched in one frame the elbow jumps.
      const tucked = broomNow ? 1 : side === 'R' ? holding('R', 'tea', now) : 0
      hand(bones, side, at, turn, .3 + (1 - tucked) * .55 * ease((at.y - 1.08) / .24))
    }
    // Walking with a free hand or a small tool, the arms are MotionBricks'. A broom or bottle stays held.
    if (row && !carrying(beat)) {
      // A small thing is carried daintily at the waist; an empty hand swings, forearm lifted and wrist laid back.
      if (toolR !== 'spray') swing(model, bones, 'R', row, 16, stride * (toolR ? .25 : 1))
      swing(model, bones, 'L', row, 10, stride)
      // Between a chair back and the wall the forearms stay lower.
      const lift = stride * (['walk behind to home', 'walk home to broom'].includes(beat.name) ? .3 : 1)
      for (const [side, out] of [['L', -1], ['R', 1]] as const) {
        if (side === 'R' && toolR) continue
        bones[`elbow${side}`].quaternion.multiply(flick.setFromAxisAngle(v(1, 0, 0), 1.15 * lift))
        bones[`hand${side}`].quaternion.multiply(flick.setFromAxisAngle(v(1, 0, 0), -.9 * lift))
          .multiply(flick.setFromAxisAngle(v(0, 0, 1), .35 * out * lift))
      }
    }
    // Strolling back from the broom he sees to his own hair: up goes a hand to pat it, his head leaning into it.
    const primp = beat.name === 'walk broom to home' ? ease((t - 1.95) / .75) * ease((4.2 - t) / .65) : 0
    if (primp > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL], swung = arm.map(b => b.quaternion.clone())
      bones.head.rotation.z += .2 * primp
      model.updateMatrixWorld(true)
      const pat = Math.max(0, Math.sin((t - 2.7) * 10)) * (t > 2.7 && t < 3.5 ? 1 : 0)
      const side = v(-.13 - .025 * pat, .09, -.03).applyQuaternion(model.quaternion).add(bones.head.getWorldPosition(v()))
      hand(bones, 'L', side, mine('L', [.15, .9, .4], [1, -.1, 0])(), .9)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - primp))
    }
    // On the way to the broom: oh, the state of this floor. A hand to his chest, the other flapped at the mess.
    const dismay = beat.name === 'walk home to broom' ? ease((t - .9) / .7) * ease((3.5 - t) / .7) : 0
    if (dismay > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL, bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      bones.head.rotation.z -= .22 * dismay
      bones.head.rotation.x -= .1 * dismay
      model.updateMatrixWorld(true)
      hand(bones, 'L', clear(heart.L()), heart.turnL(), .5)
      const flap = Math.sin((t - 1.4) * 9)
      hand(bones, 'R', model.localToWorld(v(.27 + .04 * flap, 1.24, -.34)), mine('R', [.2 + .35 * flap, .35, -.9], [-.2, -1, -.3])(), .5)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - dismay))
    }
    // Coming round the chair he cannot walk with idle scissors: up by his shoulder they go, snipping at the air.
    const brandish = beat.name === 'walk home to behind' ? ease((t - .2) / .5) * ease((1.75 - t) / .55) : 0
    if (brandish > 0) {
      const arm = [bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      bones.head.rotation.z += .2 * brandish
      model.updateMatrixWorld(true)
      hand(bones, 'R', model.localToWorld(v(.21, 1.32 + .02 * Math.sin(t * 7), -.29)), mine('R', [.2, .95, -.2], [-.7, 0, -.7])(), .6)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - brandish))
    }
    // Back from the counter, refreshed: a hand on his hip, the comb waved by his shoulder as if to a tune.
    const jaunty = beat.name === 'walk counter to home' ? ease((t - .2) / .5) * ease((2.6 - t) / .5) : 0
    if (jaunty > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL, bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      const tune = Math.sin(t * 6.5)
      bones.head.rotation.z += .24 * tune * jaunty
      model.updateMatrixWorld(true)
      hand(bones, 'L', model.localToWorld(v(-.21, .98, -.02)), mine('L', [.25, -.65, -.7], [1, .2, 0])(), .9)
      hand(bones, 'R', model.localToWorld(v(.27 + .07 * tune, 1.28, -.25)), mine('R', [.2 + .5 * tune, .9, -.3], [-.6, 0, -.8])(), .6)
      // With the bottle still in it, the right hand stays round the neck.
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], i > 2 && toolR === 'spray' ? 1 : 1 - jaunty))
    }
    // Off to the counter with the comb, he sashays: a hand to his chest, the comb held out from a soft wrist, chin up.
    const sashay = beat.name === 'walk home to counter' && toolR !== 'spray' ? ease((t - .05) / .5) * ease((1.8 - t) / .55) : 0
    if (sashay > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL, bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      const hips = Math.sin(t * 7)
      bones.torso.rotation.z -= .09 * hips * sashay
      bones.head.rotation.z += .18 * sashay
      bones.head.rotation.x += .12 * sashay
      model.updateMatrixWorld(true)
      hand(bones, 'L', clear(heart.L()), heart.turnL(), .4)
      hand(bones, 'R', model.localToWorld(v(.27, 1.27 + .03 * hips, -.24)), mine('R', [.75, -.25, -.6], [.1, -1, -.2])(), .5)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - sashay))
      model.updateMatrixWorld(true)
    }
    // Done with the nape, he shows off his work on the way round: tools flung wide, chin up, head on one side.
    const voila = beat.name === 'walk behind to home' ? ease((t - .35) / .55) * ease((2.7 - t) / .6) : 0
    if (voila > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL, bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      const lift = .025 * Math.sin((t - .35) * 5)
      bones.head.rotation.z -= .22 * voila
      bones.head.rotation.x += .1 * voila
      model.updateMatrixWorld(true)
      hand(bones, 'L', model.localToWorld(v(-.42, 1.22 + lift, -.2)), mine('L', [-.55, .65, -.5], [.1, .55, -.85])(), .8)
      hand(bones, 'R', model.localToWorld(v(.36, 1.34 - lift, -.24)), mine('R', [.4, .75, -.5], [-.6, .1, -.8])(), .6)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - voila))
    }
    // Off to the counter with the bottle, he treats himself first: chin up, hand on chest, two puffs of lotion.
    const scented = beat.name === 'walk home to counter' && toolR === 'spray' ? ease((t - .05) / .65) * ease((1.8 - t) / .6) : 0
    if (scented > 0) {
      const arm = [bones.armL, bones.elbowL, bones.handL, bones.armR, bones.elbowR, bones.handR], swung = arm.map(b => b.quaternion.clone())
      bones.head.rotation.x += .26 * scented
      bones.head.rotation.z -= .14 * scented
      model.updateMatrixWorld(true)
      hand(bones, 'L', clear(heart.L()), heart.turnL(), .5)
      hand(bones, 'R', model.localToWorld(v(.2, 1.58, -.34)), mine('R', [-.25, .15, -1], [-1, 0, 0])(), .9)
      arm.forEach((b, i) => b.quaternion.slerp(swung[i], 1 - scented))
    }
    model.updateMatrixWorld(true)
    // His arm is a few centimetres short of the corner the broom leans in, and the wrist does not always follow the
    // handle: the broom, hinged on its head, tips into his right palm as he takes it and back as he stands it up.
    if (broomNow) {
      const held = beat.name === 'take the broom' ? ease((t - .7) / .35) : beat.name === 'stand the broom up' ? 1 - ease((t - 1.55) / .4) : toolR === 'broom' ? 1 : 0
      if (held > 0) {
        const seat = bones.handR.localToWorld(holdOf('R').addScaledVector(palmOf('R'), .004))
        const axis = broomNow.top.clone().sub(broomNow.foot), up = seat.clone().sub(broomNow.foot).dot(axis) / axis.lengthSq()
        const miss = seat.addScaledVector(broomNow.foot.clone().addScaledVector(axis, up), -1)
        broomNow = { foot: broomNow.foot, top: broomNow.top.clone().addScaledVector(miss, held / up) }
        // A left hand that was on the handle goes with it.
        const at = bones.handL.localToWorld(holdOf('L')), now_ = broomNow.top.clone().sub(broomNow.foot)
        const on = broomNow.foot.clone().addScaledVector(now_, at.clone().sub(broomNow.foot).dot(now_) / now_.lengthSq())
        const off = on.distanceTo(at)
        // In the sweep and the dance it comes and goes by the keys, and is left to them.
        const near = beat.name === 'sweep' ? 0 : held * (1 - ease((off - .045) / .03))
        if (near > 0) {
          hand(bones, 'L', at.lerp(on, near), bones.handL.getWorldQuaternion(new T.Quaternion()), .3)
          model.updateMatrixWorld(true)
        }
      }
    }
    // The blades open a little way: the finger ring stays on its finger and the thumb works the other.
    const gape = beat.name === 'trim the nape' ? opening(t) : brandish * .16 * Math.max(0, Math.sin(t * 13))
    gapeNow = gape
    fingers('R', pose.gripR, now)
    fingers('L', pose.gripL, now)
    if (beat.name === 'take payment') pinchNote(t)
    model.updateMatrixWorld(true)
    hold(toolR, toolL)
    carryNote(t)
    self.aim.set(0, 0)
    // While he combs, the free hand draws a lock out after the comb; it falls back as the comb lifts away.
    // Only while his fingers have it: hanging loose it reads as a black wedge beside her head.
    lock.mesh.visible = beat.name === 'comb' && (t >= 1.3 && t < 4.6 || t >= 9.3 && t < 10.7) && (hail < 0 || hail > 3.4)
    if (lock.mesh.visible) lock.set(lockRoot(), bones.handL.localToWorld(holdOf('L')))
    if (toolR === 'spray') {
      // However the wrist is turned, the bottle stays nearly upright with its nozzle on the work.
      const palm = held.spray.parent!
      const level = aimOf(beat, t, held.spray.getWorldPosition(v()))
      const upright = palm.getWorldQuaternion(new T.Quaternion()).invert()
        .multiply(new T.Quaternion().setFromAxisAngle(v(0, 1, 0), level))
      // It never turns further than this in his grip: past what his wrist can give, the bottle tips with the hand.
      const stand = new T.Object3D()
      gripAt('spray', stand, 'R')
      const off = stand.quaternion.angleTo(upright)
      held.spray.quaternion.copy(off > SPRAY_GIVE ? stand.quaternion.slerp(upright, SPRAY_GIVE / off) : upright)
    }
    settle(now)
    for (const [k, blade] of held.scissors.getObjectsByProperty('name', 'blade').entries()) blade.rotation.y = (k ? -1 : 1) * gape
    pocketed.visible = i === pocketBeat && t >= 2.2 || i > pocketBeat && i < drawBeat || i === drawBeat && t < 1.1
    eared.visible = i === tuckBeat && t >= 1.15 || i > tuckBeat && i < untuckBeat || i === untuckBeat && t < 1.15
    laidComb!.visible = !held.comb.visible && !pocketed.visible && !eared.visible
    wound.visible = i > windBeat || i === windBeat && t >= 7.6
    const puff = held.spray.getObjectByName('puff') as T.Points<T.BufferGeometry, T.PointsMaterial>
    const scent = beat.name === 'walk home to counter' && toolR === 'spray' && t > .55 && t < 1.45 ? .75 * Math.max(0, Math.sin((t - .55) * 13)) : 0
    misting.seek(beat.name === 'mist the rollers' && toolR === 'spray' ? t : -1, rollerCentre, RADII.y)
    puff.material.opacity = scent
    puff.scale.setScalar(scent ? 1.9 : 1)
    puff.visible = puff.material.opacity > .01
    sweeping.visible = !!broomNow && (toolR === 'broom' || beat.name === 'take the broom' && t >= 1.05)
    stowed!.visible = !sweeping.visible
    if (broomNow && sweeping.visible) {
      sweeping.position.copy(broomNow.foot)
      const axis = broomNow.top.clone().sub(broomNow.foot).normalize()
      sweeping.quaternion.setFromUnitVectors(stowedAxis, axis).multiply(stowedTurn)
    }
    strew(now)
    drop(now)
    napeLock.mesh.visible = beat.name === 'trim the nape' && cutting(t) && (hail < 0 || hail > 3.4)
    if (napeLock.mesh.visible) {
      // From the hairline to the middle of the comb's teeth, never drawn out longer than nape hair is.
      const root = scalp(trimAz(t), -.72, -.002)()
      const teeth = held.comb.localToWorld(v(.02, -.012, 0)).sub(root).clampLength(0, .055)
      napeLock.set(root, teeth.add(root))
    }
    return { beat: beat.name, index: i, t, walking: !!clip, toolR, toolL, pose }
  }

  // Snipped hair: it gathers on the floor behind the chair as he trims, the broom drives it along stroke by stroke,
  // and the little heap is gone by the time he is back at her head.
  const HAIRS = 130
  const cuttings = new T.InstancedMesh(hairTuft(),
    new T.MeshStandardMaterial({ color: '#1c130d', roughness: .45 }), HAIRS)
  cuttings.name = 'salon-cuttings'
  cuttings.frustumCulled = false
  const trimming = beats.findIndex(beat => beat.name === 'trim the nape'), sweepBeat = beats.findIndex(beat => beat.name === 'sweep')
  const floor = new T.Object3D()
  const spot = stance('sweep')
  floor.position.copy(at(spot.a, 0, spot.b))
  floor.rotation.y = spot.yaw
  floor.scale.copy(model.scale)
  floor.updateMatrix()
  const tuft = new T.Object3D(), noise = (i: number) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1
  // Snips on their way down from the blades: each drops from the nape, turning, and is gone at the floor.
  const falling = new T.InstancedMesh(cuttings.geometry, cuttings.material, 14)
  falling.name = 'salon-snips'
  falling.frustumCulled = false
  function drop(now: number) {
    const t = now - starts[trimming]
    let count = 0
    for (const close of snips) {
      if (t < close || t > close + .65) continue
      const root = scalp(trimAz(close), -.72, .043)()
      for (let j = 0; j < 7; j++) {
        const i = j + Math.round(close * 100)
        const age = t - close - .04 * noise(i)
        if (age < 0) continue
        tuft.position.copy(root)
        tuft.position.x += (noise(3 * i) - .5) * (.016 + age * .16) + .013 * Math.sin(age * 9) * Math.sin(i)
        tuft.position.z += (noise(5 * i) - .2) * age * .14
        tuft.position.y -= (3.5 + noise(i)) * age * age
        if (tuft.position.y < .014) continue
        tuft.rotation.set(age * 7 + i, i * 2.4, age * 5)
        tuft.scale.setScalar(.25 + .25 * noise(7 * i))
        tuft.updateMatrix()
        falling.setMatrixAt(count++, tuft.matrix)
      }
    }
    falling.count = count
    falling.visible = count > 0
    falling.instanceMatrix.needsUpdate = count > 0
  }
  function strew(now: number) {
    const since = now - starts[sweepBeat]
    const s = since > 0 ? swept(Math.min(since, SWEEP)) : 0, { n, u } = strokeAt(s)
    for (let i = 0; i < HAIRS; i++) {
      // Which stroke takes this one, and where it lay.
      const mine = i % 3, from = v(-.36 + .76 * noise(i + 3), .006, -.56 - .22 * noise(7 * i + 1))
      const push = n > mine ? 1 : n < mine ? 0 : ease(Math.min(u, .62) / .62)
      const taken = ease((push - (.5 - from.x) + .04) / .08)
      const ahead = .5 - push - .035 - .07 * noise(5 * i + 2)
      from.z = T.MathUtils.lerp(from.z, [-.68, -.58, -.74, -.62][mine] - .03 + .06 * noise(3 * i), taken * push)
      from.x = Math.min(from.x, T.MathUtils.lerp(from.x, ahead, taken))
      from.y += .02 * noise(11 * i) * taken
      const landed = snips[i % snips.length] + .46 + .08 * noise(9 * i)
      const fallen = ease((now - starts[trimming] - landed) / .12)
      const gone = ease((since - SWEEP - 3 - 5 * noise(13 * i)) / .3)
      tuft.position.copy(from.applyMatrix4(floor.matrix))
      tuft.rotation.set(0, i * 2.4 + 2 * taken * push, 0)
      tuft.scale.setScalar((.6 + .8 * noise(17 * i)) * fallen * (1 - gone))
      tuft.updateMatrix()
      cuttings.setMatrixAt(i, tuft.matrix)
    }
    cuttings.instanceMatrix.needsUpdate = true
  }

  // Hands stay outside the customer's head: a path between two places would otherwise cut through it.
  function clear(at: T.Vector3) {
    const q = neck.worldToLocal(at.clone()).sub(v(chin.position.x, chin.position.y, chin.position.z)).sub(v(0, .15, .005))
    const far = q.length()
    if (far >= .112 || far < 1e-4) return at
    return neck.localToWorld(q.multiplyScalar(.112 / far).add(v(0, .15, .005)).add(chin.position))
  }

  // Each thing as a simple solid in its own space, for closing the fingers on it.
  const SOLIDS: Record<'curler' | 'spray' | 'tea', Solid> = {
    curler: roundBar(v(-.03, 0, 0), v(.03, 0, 0), .0205),
    // The bottle's neck and screw collar, its shoulder and its belly.
    spray: either(roundBar(v(0, .012, 0), v(0, .078, 0), .024), roundBar(v(0, -.014, 0), v(0, .012, 0), .029),
      roundBar(v(0, -.04, 0), v(0, -.014, 0), .037), roundBar(v(0, -.09, 0), v(0, -.063, 0), .058)),
    tea: roundBar(v(0, -.038, 0), v(0, .04, 0), .0335),
  }
  // The fingers before they close on each thing and the furthest they go. A finger that meets nothing takes `free`.
  const curled: HandShape = { ...HAND_SHAPES.rest, index: [.7, .8, .45], middle: [.85, .95, .5], ring: [1, 1.05, .55], little: [1.05, 1.1, .55] }
  const REACH: Record<'curler' | 'spray' | 'tea' | 'broom', { from: HandShape, most: HandShape, free: HandShape }> = {
    curler: { from: { ...HAND_SHAPES.flat, thumb: [.7, .3, 0, 0], spread: .05 }, most: HAND_SHAPES.wrapThin, free: curled },
    spray: { from: { ...HAND_SHAPES.flat, thumb: [.9, .5, 0, 0] }, most: HAND_SHAPES.wrapThin, free: curled },
    tea: { from: { ...HAND_SHAPES.flat, thumb: [.9, .55, 0, 0], spread: .06 }, most: HAND_SHAPES.wrapThin, free: curled },
    // His wrists do not always come square to the handle, so the fingers start well closed and only tighten.
    broom: { from: mixShapes(HAND_SHAPES.flat, HAND_SHAPES.wrapThin, .72), most: HAND_SHAPES.wrapThin, free: HAND_SHAPES.wrapThin },
  }
  // The scissors hang on the hand: the lower ring on the middle finger, the upper for the thumb, first finger
  // steadying the shank. Fingers as they are before the rings are fitted to them.
  const SNIP: HandShape = { index: [.5, .8, .45], middle: [.5, 1, .5], ring: [.8, 1.05, .6], little: [.95, 1.1, .6], thumb: [.8, .3, .2, .3], spread: 0 }
  const RING = { finger: ringSeat(true), thumb: ringSeat(false) }
  // Where the scissors sit in a hand: the finger ring round the middle part of the middle finger, blades on past
  // the fingertips as nearly as that allows.
  const scissorSeat = { R: new T.Matrix4(), L: new T.Matrix4() }, seatShift = { R: new T.Matrix4(), L: new T.Matrix4() }, seatBest = new T.Matrix4()
  // A keyed hand place and turn, moved so that the scissors it holds stay where the key meant them.
  function withScissors(side: 'L' | 'R', at: Spot, turn: Turn): { at: Spot, turn: Turn } {
    const shift = () => { fit(side, 'scissors'); const move = v(), spin = new T.Quaternion(); seatShift[side].decompose(move, spin, v()); return { move, spin } }
    return {
      turn: () => turn().multiply(shift().spin),
      at: () => {
        const q = turn(), { move, spin } = shift(), wrist = at().sub(holdOf(side).applyQuaternion(q))
        return wrist.add(move.applyQuaternion(q)).add(holdOf(side).applyQuaternion(q.multiply(spin)))
      },
    }
  }
  const fitted: Record<'L' | 'R', Partial<Record<NonNullable<Tool> | 'open' | 'note', HandShape>>> = { L: {}, R: {} }
  let gapeNow = 0
  // The thumb lies over the handle from its own side: every bend it has is tried against the handle where it sits in
  // the hand, and the one kept has its last two joints on the wood, none in it, and its tip round on the far face.
  const handleThumbs: Partial<Record<'L' | 'R', HandShape['thumb']>> = {}
  function thumbOnHandle(side: 'L' | 'R'): HandShape['thumb'] {
    const known = handleThumbs[side]
    if (known) return known
    const out = palmOf(side), axis = v(0, 0, -1).projectOnPlane(out).normalize(), seat = holdOf(side).addScaledVector(out, .004)
    const from = v(), off = (p: T.Vector3) => from.copy(p).sub(seat).projectOnPlane(axis).length()
    let best = Infinity, kept: HandShape['thumb'] = HAND_SHAPES.wrapThin.thumb
    for (let oppose = .4; oppose <= 1.4; oppose += .1) for (let lift = -.3; lift <= .7; lift += .1)
      for (let middle = 0; middle <= 1; middle += .2) for (let last = 0; last <= 1; last += .2) {
        const [, a, b, c] = self.jointsIn(side, 'thumb', { ...HAND_SHAPES.wrapThin, thumb: [oppose, lift, middle, last] })
        const near = [a.clone().lerp(b, .5), b, b.clone().lerp(c, .5), c].map(off)
        const inside = near.reduce((sum, d) => sum + Math.max(0, .0215 - d), 0)
        const cost = 6 * inside + Math.abs(near[3] - .022) + Math.abs(near[2] - .022)
          // Round past the handle from the palm, and not out beyond the first finger.
          + .5 * Math.max(0, .01 - c.clone().sub(seat).dot(out)) + .3 * Math.abs(c.z - seat.z + .02)
        if (cost < best) { best = cost; kept = [oppose, lift, middle, last] }
      }
    return handleThumbs[side] = kept
  }
  function fit(side: 'L' | 'R', tool: NonNullable<Tool>): HandShape {
    const known = fitted[side][tool]
    if (known) return known
    let made: HandShape
    if (tool === 'scissors') {
      const [, a, b] = self.jointsIn(side, 'middle', SNIP)
      const through = b.clone().sub(a).normalize(), thumbWay = v(0, 0, -1)
      const ahead = v(0, -1, 0).projectOnPlane(through).normalize()
      let z = through
      if (z.clone().cross(ahead).dot(thumbWay) < 0) z = through.clone().negate()
      const ringAt = (gape: number) => RING.thumb.clone().applyAxisAngle(v(0, 0, 1), -2 * gape).applyMatrix4(scissorSeat[side])
      // Blades straight on past the fingertips leave the thumb's ring out of the thumb's reach. Swing the pair
      // about the finger's ring, thumb ring towards the wrist, to the angle at which the thumb sits in it best.
      let best = Infinity
      made = SNIP
      for (const way of [1, -1]) for (let swing = 0; swing <= 1.1; swing += .05) {
        const x = ahead.clone().applyAxisAngle(z, swing * way)
        const turn = new T.Matrix4().makeBasis(x, z.clone().cross(x), z)
        scissorSeat[side].copy(turn).setPosition(a.clone().lerp(b, .5).sub(RING.finger.clone().applyMatrix4(turn)))
        const shut = self.fingerTo(side, 'thumb', ringAt(0), SNIP, 'middle')
        const wide = self.fingerTo(side, 'thumb', ringAt(.16), SNIP, 'middle')
        const miss = (shape: HandShape, gape: number) => { const [, p, q] = self.jointsIn(side, 'thumb', shape); return p.lerp(q, .5).distanceTo(ringAt(gape)) }
        const cost = miss(shut, 0) + miss(wide, .16) + .004 * swing
        if (cost < best) { best = cost; made = shut; fitted[side].open = wide; seatBest.copy(scissorSeat[side]) }
      }
      scissorSeat[side].copy(seatBest)
      // What moving the pair in the hand does to the hand: applied to his keyed hand it leaves the blades where they were keyed.
      const f = v(0, -1, 0), p = palmOf(side), thumb = v(0, 0, -1).projectOnPlane(p).normalize()
      const old = new T.Matrix4().makeBasis(f, thumb, f.clone().cross(thumb)).setPosition(holdOf(side).addScaledVector(f, .035).addScaledVector(thumb, .012).addScaledVector(p, .004))
      seatShift[side].copy(old).multiply(scissorSeat[side].clone().invert())
    } else if (tool === 'broom') {
      // The handle runs through the grip towards the thumb.
      const way = v(0, 0, -1).projectOnPlane(palmOf(side)).normalize(), middle = holdOf(side).addScaledVector(palmOf(side), .006)
      made = self.wrap(side, roundBar(middle.clone().addScaledVector(way, -.12), middle.clone().addScaledVector(way, .12), .0125), REACH.broom)
    } else if (tool === 'comb') {
      // Pinched by its end: the thumb flat on one face, the first two fingers on the other, the rest curled away.
      const stand = new T.Object3D()
      gripAt(tool, stand, side)
      stand.updateMatrix()
      const on = (x: number, y: number, z: number) => v(x, y, z).applyMatrix4(stand.matrix)
      made = self.fingerTo(side, 'thumb', on(-.072, .0095, .002), curled)
      made = self.fingerTo(side, 'index', on(-.074, -.012, -.003), made)
      made = self.fingerTo(side, 'middle', on(-.06, -.012, .006), made)
    } else {
      const stand = new T.Object3D()
      gripAt(tool, stand, side)
      made = self.wrap(side, within(stand, SOLIDS[tool]), REACH[tool])
      stand.updateMatrix()
      // The first finger does not go round the neck: its pad lies on the front of the trigger.
      if (tool === 'spray') {
        const pull = (x: number) => self.fingerTo(side, 'index', v(x, .055, side === 'R' ? -.006 : .006).applyMatrix4(stand.matrix), made)
        fitted[side].open = pull(.047)
        made = pull(.041)
      } else {
        // The wrap stops a few millimetres short where a joint met first: the thumb's pad is brought on to the thing.
        // Both lie round an axis of their own (the roller along x, the glass upright).
        const tip = self.jointsIn(side, 'thumb', made)[3].applyMatrix4(stand.matrix.clone().invert())
        const along = tool === 'curler' ? v(1, 0, 0) : v(0, 1, 0)
        const spine = along.clone().multiplyScalar(tip.dot(along))
        const pad = tip.sub(spine).setLength(tool === 'curler' ? .0275 : .04).add(spine).applyMatrix4(stand.matrix)
        made = self.fingerTo(side, 'thumb', pad, made)
      }
    }
    return fitted[side][tool] = made
  }
  // The shape of a hand on a thing at this moment: the thumb follows the scissors' ring, a squeeze pulls the trigger.
  function shapeOn(side: 'L' | 'R', tool: NonNullable<Tool>, grip: number): HandShape {
    if (tool === 'broom' && broomNow) {
      // The handle is wherever the sweep has it, so the fingers close on it afresh each time.
      const palm = bones[`hand${side}`], along = broomNow.top.clone().sub(broomNow.foot).multiplyScalar(.3)
      const foot = palm.worldToLocal(broomNow.foot.clone()), top = palm.worldToLocal(broomNow.top.clone().add(along))
      const made = self.wrap(side, roundBar(foot, top, .0128), REACH.broom)
      return { ...made, thumb: thumbOnHandle(side) }
    }
    const base = fit(side, tool)
    if (tool === 'scissors') return mixShapes(base, fitted[side].open!, T.MathUtils.clamp(gapeNow / .16, 0, 1))
    // A squeeze draws the trigger finger back from where it rests on the trigger.
    if (tool === 'spray') return mixShapes(fitted[side].open!, base, T.MathUtils.clamp((grip - .6) / .3, 0, 1))
    return base
  }
  // An empty hand: every finger a little more curled than the one before it, the thumb coming in as the hand closes.
  const empty = (grip: number): HandShape => ({
    index: [1.05 * grip, 1.4 * grip, .6 * grip], middle: [1.12 * grip, 1.48 * grip, .65 * grip],
    ring: [1.2 * grip, 1.52 * grip, .68 * grip], little: [1.25 * grip, 1.55 * grip, .7 * grip],
    thumb: [.25 + .7 * Math.max(0, grip - .15), .15 - .3 * grip, .45 * Math.max(0, grip - .2), .6 * Math.max(0, grip - .2)], spread: .05 * (1 - grip),
  })
  // Curl each finger round what is held and bring the thumb round to meet it. Between a taking and a letting go
  // the hand opens to the thing, closes on it, and opens again, so no finger snaps from one shape to another.
  function fingers(side: 'L' | 'R', grip: number, now: number) {
    const list = changes[side], n = list.length
    let i = n - 1
    while (i >= 0 && list[i][0] > now) i--
    const last = list[(i + n) % n], next = list[(i + 1) % n]
    const since = (now - last[0] + loop) % loop, until = (next[0] - now + loop) % loop
    const open = Math.min(grip, .25)
    let pose: HandShape, tool = last[1], wrapped: number
    if (tool) {
      wrapped = ease(since / .24)
      pose = mixShapes(empty(open), shapeOn(side, tool, grip), wrapped)
    } else {
      // Just let go, or about to take the next thing: the fingers stand open round it.
      const free = ease(since / .3), reaching = next[1] ? 1 - ease(until / .4) : 0
      tool = since < .3 ? list[(i - 1 + n) % n][1] : null
      wrapped = tool ? 1 - free : 0
      pose = tool ? mixShapes(shapeOn(side, tool, grip), empty(grip), free) : empty(grip)
      pose = mixShapes(pose, empty(open), reaching)
    }
    // An empty hand is never quite still: each finger stirs a little on its own.
    const idle = tool ? 1 - wrapped : 1
    for (const [n, which] of FINGERS.entries()) {
      const by = .05 * idle * Math.sin(clockNow * 1.7 + n * 1.9 + (side === 'L' ? 2.4 : 0))
      const [a, b, c] = pose[which]
      pose = { ...pose, [which]: [a + by, b + by, c] }
    }
    // The little finger stands out from whatever he holds so delicately, and from an empty hand that talks.
    // Highest on an empty hand that talks, gentler round a tool, and never quite still.
    const cocked = (name: Tool) => name === 'broom' ? .1 : name === 'spray' ? .25 : name === 'tea' ? .45 : name ? .7 : .9
    let lift = T.MathUtils.clamp(cocked(null) + (cocked(tool) - cocked(null)) * wrapped + .12 * Math.sin(clockNow * 2.6 + (side === 'L' ? 2 : 0)), 0, 1)
    // The broom is in his right hand by name; his left goes on the handle wherever the keys put it there, and is
    // posed by how near the handle is and how far that hand has closed, so it opens to it and comes away open.
    const onBroom = side === 'L' && broomNow && !tool ? nearHandle(side) : 0
    if (onBroom > 0) {
      pose = mixShapes(pose, shapeOn(side, 'broom', grip), onBroom * ease((grip - .15) / .7))
      lift += (cocked('broom') - lift) * onBroom
    }
    const [a, b, c] = pose.little
    pose = { ...pose, little: [a * (1 - lift) - .22 * lift, b * (1 - .75 * lift) + .12 * lift, c * (1 - .75 * lift) + .08 * lift],
      aside: { ...pose.aside, little: (pose.aside?.little ?? 0) + .16 * lift } }
    self.shape(side, pose)
    handNow[side] = pose
  }
  // 1 with the broom handle in the hand's grip, 0 a few centimetres off it.
  function nearHandle(side: 'L' | 'R') {
    const palm = bones[`hand${side}`], grip = holdOf(side), foot = palm.worldToLocal(broomNow!.foot.clone())
    const along = palm.worldToLocal(broomNow!.top.clone()).sub(foot)
    // His hand may be anywhere up the handle, so it is measured to the line.
    const off = foot.addScaledVector(along, grip.clone().sub(foot).dot(along) / along.lengthSq()).distanceTo(grip)
    return 1 - ease((off - .025) / .05)
  }
  const handNow: Partial<Record<'L' | 'R', HandShape>> = {}
  // The note: his fingers close on it as hers let go, and pinch it between thumb and first finger until it is in his pocket.
  function pinchNote(t: number) {
    const w = ease((t - 3.3) / .35) * ease((6.1 - t) / .3)
    if (w <= 0) return
    if (!fitted.L.note) {
      const at = inHandAt('L', ...NOTE_PINCH)
      const apart = self.jointsIn('L', 'thumb', 'pinch')[3].sub(self.jointsIn('L', 'index', 'pinch')[3]).normalize().multiplyScalar(.0075)
      fitted.L.note = self.fingerTo('L', 'index', at.clone().sub(apart), self.fingerTo('L', 'thumb', at.clone().add(apart), 'pinch'))
    }
    self.shape('L', mixShapes(handNow.L!, fitted.L.note, w))
  }
  const NOTE_PINCH: [number, number, number] = [-.03, -.086, -.03]
  // A point in a hand's own space, given for the right hand: palm side -x, fingers -y, thumb side -z.
  const inHandAt = (side: 'L' | 'R', x: number, y: number, z: number) => v(side === 'R' ? x : -x, y, z)
  // Where each thing lies when it is not in a hand, as the place its held shape would take there. null: in a hand.
  function restOf(name: NonNullable<Tool>, beat: string): T.Matrix4 | null {
    const stood = (object: T.Object3D, inside: T.Object3D) => {
      object.updateWorldMatrix(true, false)
      inside.updateMatrix()
      return object.matrixWorld.clone().multiply(inside.matrix.clone().invert())
    }
    const dressing = held.comb.children[0]
    if (name === 'comb') {
      if (beat.includes('ear')) return stood(eared, new T.Group())
      if (beat === 'pocket the comb' || beat === 'take the comb out') return stood(stowedComb, new T.Group())
      return beat.includes('lotion') || beat.includes('comb down') ? stood(laidComb!, dressing) : null
    }
    if (name === 'spray') return stood(rack!, held.spray.children[0])
    if (name === 'scissors') return stood(laidScissors.children[0], held.scissors.children[0])
    if (name === 'tea') return stood(laidTea, new T.Group())
    if (name === 'curler') return beat === 'wind the roller' ? stood(wound, new T.Group()) : new T.Matrix4().makeTranslation(tray.x, tray.y + .02, tray.z)
    return null
  }
  // A thing does not jump into a hand or out of it: it turns from where it lay (or from the other hand) into the
  // grip over the fifth of a second in which the fingers close, and back again as they open.
  const SETTLE = .22
  const there = v(), turnThere = new T.Quaternion(), size = v(), here = v(), turnHere = new T.Quaternion()
  function settle(now: number) {
    for (const side of ['R', 'L'] as const) {
      const list = changes[side], n = list.length
      let i = n - 1
      while (i >= 0 && list[i][0] > now) i--
      const last = list[(i + n) % n], next = list[(i + 1) % n]
      const since = (now - last[0] + loop) % loop, until = (next[0] - now + loop) % loop
      const name = last[1]
      if (!name || name === 'broom') continue
      const object = held[name], other = side === 'R' ? 'L' : 'R'
      // Passed across: the other hand had it up to this moment, or has it from the next.
      const passed = (time: number, before: boolean) => changes[other].some(([at, tool], k) => {
        const list = changes[other]
        return Math.abs(at - time) < .01 && (before ? list[(k + list.length - 1) % list.length][1] === name : tool === name)
      })
      let from: T.Matrix4 | null = null, w = 1
      if (since < SETTLE) {
        w = ease(since / SETTLE)
        from = passed(last[0], true) ? seats[other][name]!() : restOf(name, last[2])
      } else if (until < SETTLE && !next[1] && !passed(next[0], false)) {
        w = ease(until / SETTLE)
        from = restOf(name, next[2])
      }
      if (!from) continue
      object.updateWorldMatrix(true, false)
      object.matrixWorld.decompose(here, turnHere, size)
      from.decompose(there, turnThere, size)
      there.lerp(here, w)
      turnThere.slerp(turnHere, w)
      const palm = object.parent!
      object.position.copy(palm.worldToLocal(there))
      object.quaternion.copy(palm.getWorldQuaternion(new T.Quaternion()).invert()).multiply(turnThere)
    }
  }
  // Where each thing would be in either hand, for the pass from one to the other.
  const seats = { R: {} as Partial<Record<NonNullable<Tool>, () => T.Matrix4>>, L: {} as Partial<Record<NonNullable<Tool>, () => T.Matrix4>> }

  // 1 while a hand holds the named thing, eased over half a second either side of taking and letting go.
  function holding(side: 'L' | 'R', tool: Tool, now: number) {
    const list = changes[side], n = list.length
    let sum = 0
    for (const offset of [-.3, -.15, 0, .15, .3]) {
      const t = ((now + offset) % loop + loop) % loop
      let i = n - 1
      while (i >= 0 && list[i][0] > t) i--
      sum += list[(i + n) % n][1] === tool ? .2 : 0
    }
    return ease(sum)
  }

  // Each tool sits in the grip, lined up with the fingers, palm and thumb of the hand that holds it.
  function gripAt(name: NonNullable<Tool>, object: T.Object3D, side: 'L' | 'R') {
      const f = v(0, -1, 0), p = palmOf(side), thumb = v(0, 0, -1).projectOnPlane(p).normalize()
      const set = (x: T.Vector3, y: T.Vector3, at: T.Vector3) => {
        x = x.clone().projectOnPlane(y).normalize()
        object.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)))
        object.position.copy(at)
      }
      // The comb is pinched by one end between thumb and forefinger, teeth out past the knuckles.
      if (name === 'comb') set(thumb, f.clone().negate(), inHandAt(side, -.031, -.094, -.095))
      // Blades run on past the fingertips, rings by the thumb.
      else if (name === 'scissors') {
        // Hung on the fingers (see fit). The whole pair turns as it opens, so the finger's ring stays on the finger.
        fit(side, 'scissors')
        scissorSeat[side].decompose(object.position, object.quaternion, v())
        object.quaternion.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), -gapeNow))
      }
      // The roller lies across the palm in the crook of the fingers.
      else if (name === 'curler') set(thumb, p.clone().negate(), inHandAt(side, -.036, -.108, 0))
      // Upright in the hand, nozzle forward along the fingers, the fingers round its waist and not through it.
      else if (name === 'spray') set(f, thumb, inHandAt(side, -.042, -.074, .004))
      // The glass stands clear of the palm by its own radius, against the roots of the fingers.
      else set(f.clone().cross(thumb), thumb, inHandAt(side, -.055, -.095, -.014))
  }
  for (const side of ['R', 'L'] as const) for (const name of ['comb', 'scissors', 'curler', 'spray', 'tea'] as const) {
    const stand = new T.Object3D()
    seats[side][name] = () => {
      gripAt(name, stand, side)
      stand.updateMatrix()
      bones[`hand${side}`].updateWorldMatrix(true, false)
      return bones[`hand${side}`].matrixWorld.clone().multiply(stand.matrix)
    }
  }
  function hold(right: Tool, left: Tool) {
    for (const [name, object] of Object.entries(inHand)) {
      const side = right === name ? 'R' : left === name ? 'L' : null
      object.visible = !!side
      if (!side) continue
      const palm = bones[`hand${side}`]
      if (object.parent !== palm) palm.add(object)
      gripAt(name as NonNullable<Tool>, object, side)
    }
    rack!.visible = right !== 'spray'
    laidScissors.visible = right !== 'scissors'
    laidTea.visible = right !== 'tea'
  }

  // What the two say and where they look. The mirror is the plane of the north wall's glass.
  const talkOf = salonTalk(self, client, beats)
  talkOf.setMirror(origin.z + .02)
  const note = banknote()
  note.visible = false

  // Beat, from, to, and where her right hand talks, in her own space.
  const gestures: [string, number, number, number, number, number][] = [
    ['gossip with his customer', .2, 3.2, .17, .95, -.37],
    ['gossip with his customer', 5.7, 7.6, .08, .97, -.38],
    ['admire his work in the mirror', 2.9, 5.2, .2, .97, -.36],
    ['fan himself and rest', 5.5, 7, .16, .94, -.37],
  ]

  // Head, shoulders and hands of the customer.
  const reading = magazine()
  coinPurse()
  let herState: ReturnType<typeof talkOf.her> | null = null, moment = { beat: '', t: 0, seconds: 1, clock: 0 }
  function customerAt(beat: Beat, i: number, t: number, clock: number, watch: T.Vector3 | null) {
    const before = beats[(i + beats.length - 1) % beats.length].client
    const s = ease(t / 1.6)
    const amount = (kind: Beat['client']) => (before === kind ? 1 - s : 0) + (beat.client === kind ? s : 0)
    const readw = amount('read'), still = 1 - amount('bow') - readw - amount('chat')
    // A shift in the chair now and then.
    const shift = Math.sin(clock * .47) ** 15 * (low ? 0 : 1)
    client.model.rotation.set(0, .025 * shift * still, 0)
    client.model.position.copy(seat)
    client.model.position.y += .004 * shift

    // Her head gives a little to whatever he is doing to it.
    const during = (from: number, to: number) => ease((t - from) / .4) * ease((to - t) / .4)
    const work = { pitch: 0, roll: 0, yaw: 0, shut: 0, held: 0, lift: 0 }
    if (beat.name === 'set curlers') {
      const wind = during(3.4, 5) + during(7.8, 9.4)
      // Each roller tugs, and her head gives and comes back.
      const tug = Math.max(0, Math.sin(t * 5.2)) ** 3
      work.roll = -(.22 + .12 * tug) * wind
      work.pitch = (.08 * Math.sin(t * 7.5) + .13 * tug) * wind
      work.shut = .7 * during(8.3, 8.9)
      work.held = wind
    }
    if (beat.name === 'comb') {
      const draw = during(1, 6)
      work.pitch = .21 * Math.sin(t * .55 * Math.PI * 2 - .6) * draw
      work.roll = -.11 * draw
      work.held = draw
    }
    if (beat.name === 'mist the rollers') {
      // She flinches at the first spray and opens her eyes between passes.
      const cold = during(.96, 1.96), wet = during(.7, 3.75) + during(6.5, 8.6)
      work.pitch = -.16 * cold - .05 * wet - .03 * wet * squeeze(t)
      work.roll = .1 * wet * Math.sin(t * 1.7)
      work.shut = wet
      work.lift = .03 * cold + .012 * wet
      work.held = wet
    }
    if (beat.name === 'trim the nape') {
      // She holds still for the blades, giving a little as the comb lifts her hair.
      work.held = during(1, 5.4) + during(7.4, 10.4)
      work.roll = .12 * Math.sin(t * 1.9 + 2) * work.held
      work.pitch = .06 * Math.max(0, Math.sin(t * 1.9 + 2)) ** 2 * work.held
    }
    herState = talkOf.her(moment, work, watch)

    const paying = beat.name === 'take payment'
    // Out from under the cape: to pay, or to talk with a hand.
    const out = { w: 0, at: v() }
    if (paying) {
      out.w = ease((t - .3) / .7) * ease((5.2 - t) / .8)
      client.model.localToWorld(out.at.set(.07, .895 + .02 * Math.sin(t * 9) * during(1, 1.6), -.41))
      const offer = ease((t - 1.6) / 1.3) * ease((4.7 - t) / .9)
      // A note's length short of his hand, so each pinches one end of it.
      out.at.lerp(handover().clone().add(v(.01, -.01, -.065)), offer)
    }
    for (const [name, from, to, x, y, z] of gestures) if (beat.name === name && t > from && t < to) {
      out.w = ease((t - from) / .7) * ease((to - t) / .7)
      client.model.localToWorld(out.at.set(x + .035 * Math.sin(t * 5.3), y + .045 * Math.sin(t * 7.1), z + .02 * Math.cos(t * 4)))
    }
    // Her right hand goes over to turn each page.
    const leaf = (clock % 6.5) / 1.5
    reading.update(readw, out, !out.w && readw > .9 && leaf < 1 ? leaf : null)
    read.weight = readw
    // The note goes from her fingers to his and into his pocket.
    note.visible = paying && t > 1.4 && t < 5.9
  }
  // Placed once both pairs of arms are, or it trails his hand by a frame.
  function carryNote(t: number) {
    if (!note.visible) return
    reading.fingers.updateWorldMatrix(true, true)
    bones.handL.updateWorldMatrix(true, true)
    const pinched = (hands: typeof self, side: 'L' | 'R') => hands.tip(side, 'thumb', v()).lerp(hands.tip(side, 'index', v()), .5)
    // In her fingers, then pinched by its near edge between his thumb and forefinger: it travels across as the two
    // hands hold it together.
    note.position.copy(pinched(reading.hands, 'R'))
    note.position.z += .045
    note.position.y += .022
    const his = pinched(self, 'L')
    his.z -= .045 * ease((4.5 - t) / .5)
    his.y -= .022 * ease((4.5 - t) / .5)
    note.position.lerp(his, ease((t - 3.4) / .4))
    // It comes out of the purse folded small and opens in her fingers.
    note.scale.set(.2 + .8 * ease((t - 1.45) / .45), 1, 1)
    note.rotation.set(-.5, Math.PI / 2, 0)
  }
  const tmp = v(), flick = new T.Quaternion()

  const paying = (now: { beat: string }) => now.beat === 'take payment'
  function coinPurse() {
    const group = new T.Group(), skin = new T.MeshLambertMaterial({ color: '#4a1f24' })
    const bag = new T.Mesh(new T.SphereGeometry(.045, 12, 8), skin)
    bag.scale.set(1.25, .6, .8)
    const clasp = new T.Mesh(new T.BoxGeometry(.085, .008, .014), new T.MeshLambertMaterial({ color: '#b59a52' }))
    clasp.position.y = .028
    group.add(bag, clasp)
    // It rests on her knees beyond the magazine until she pays, clear of the hand that holds the page.
    group.position.set(.045, .828, -.44)
    group.rotation.y = -.3
    client.model.add(group)
    return group
  }

  function magazine() {
    const hands = person('barber', { top: '#b68c8a', bottom: '#3e3536' })
    hands.model.traverse(o => { if ((o as T.SkinnedMesh).isMesh) o.visible = o.name.startsWith('barberLimbs') })
    onlyBody(hands.model)
    // Sat in the chair inside the cape, so only the forearms come out, in its cloth down to the wrist.
    hands.model.position.set(0, -.18, -.02)
    hands.model.scale.setScalar(.84)
    client.model.add(hands.model)
    // Narrower in the shoulder than his, so the elbows stay inside the cape.
    for (const side of ['L', 'R'] as const) hands.bones[`arm${side}`].position.x *= .65
    // The cape drapes over the arms; a short cuff closes it round each wrist.
    const cloth = new T.MeshLambertMaterial({ color: '#b68c8a', side: T.DoubleSide })
    for (const side of ['L', 'R'] as const) {
      const long = hands.bones[`hand${side}`].position.length()
      const cuff = new T.Mesh(new T.CylinderGeometry(.046, .034, long * .3, 16, 1, true), cloth)
      cuff.position.y = -long * .73
      hands.bones[`elbow${side}`].add(cuff)
    }
    const arms = (['L', 'R'] as const).map(side => ({
      bones: [hands.bones[`arm${side}`], hands.bones[`elbow${side}`], hands.bones[`hand${side}`]],
      at: [v(), v(), v()] as [T.Vector3, T.Vector3, T.Vector3],
    }))
    const book = new T.Group()
    // One painted spread, each page showing its half.
    const print = new T.TextureLoader().load(spread)
    print.colorSpace = T.SRGBColorSpace
    print.anisotropy = 8
    const paper = new T.MeshLambertMaterial({ map: print, side: T.DoubleSide })
    const half = (s: number) => {
      const geometry = new T.PlaneGeometry(.13, .19)
      const uv = geometry.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + (s < 0 ? 0 : 1)) / 2)
      return geometry
    }
    for (const s of [-1, 1]) {
      const page = new T.Group()
      const sheet = new T.Mesh(half(s), paper)
      sheet.position.x = s * .065
      page.add(sheet)
      page.rotation.y = -s * .14
      book.add(page)
    }
    client.model.add(book)
    // The leaf in the air while a page is turned.
    const leafPaper = new T.MeshLambertMaterial({ map: print, emissive: '#2a261e', side: T.DoubleSide })
    const turning = new T.Mesh(half(1).scale(.985, .99, 1).translate(.065, 0, 0), leafPaper)
    book.add(turning)
    const lap = v(0, .845, -.31)
    // Each hand holds a side edge with the forearm as it falls: palm to the edge, thumb over onto the print and the
    // fingers bent in behind it.
    const holdTurn = (side: 'L' | 'R', s: number) => handTurn(side, v(-s * .28, .92, -.28), v(-s, -.1, -.12))
    const HOLD = { L: holdTurn('L', -1), R: holdTurn('R', 1) }
    const thumbs: Partial<Record<'L' | 'R', HandShape>> = {}
    // Behind the page each finger is a little more bent than the one before it.
    const behind: HandShape = { ...HAND_SHAPES.flatCarry, index: [.75, .45, .25], middle: [.88, .52, .3], ring: [1, .6, .32], little: [1.08, .66, .36], thumb: [.9, .4, .2, .2], spread: 0 }
    const gesturing: HandShape = { ...HAND_SHAPES.rest, index: [.15, .25, .15], middle: [.3, .4, .2], ring: [.45, .5, .28], little: [.55, .55, .3] }
    const free = new T.Quaternion(), turn = new T.Quaternion(), flicked = new T.Quaternion(), grip = v()
    return {
      fingers: hands.bones.handR,
      hands,
      update(w: number, out: { w: number, at: T.Vector3 }, leaf: number | null) {
        const { lift, sway, lean, twist } = client.shoulders
        hands.model.position.set(sway, -.18 + lift, -.02 + lean)
        hands.model.rotation.y = twist
        book.position.copy(lap).lerp(v(0, .93, -.33), w)
        book.rotation.set(-Math.PI / 2 + .75 * w, 0, 0)
        client.model.updateMatrixWorld(true)
        turning.visible = leaf !== null
        if (leaf !== null) {
          const over = Math.PI * ease((leaf - .2) / .6)
          turning.rotation.y = -.14 - over * .9
          turning.position.z = .004
          out.w = ease(leaf / .2) * ease((1 - leaf) / .2)
          book.localToWorld(out.at.set(.12 * Math.cos(over), -.045, .12 * Math.sin(over) + .012))
        }
        // Talking with a hand: it opens, and beats on the stressed words.
        const beat = Math.max(0, Math.sin(moment.clock * 4.4)) ** 3
        const talking = paying(moment) || leaf !== null ? 0 : out.w
        out.at.y += .045 * beat * talking
        // Her right hand: talking with it, turning a page, or with the note between finger and thumb.
        const pay = paying(moment) ? ease((moment.t - .7) / .6) * ease((4.3 - moment.t) / .6) : 0
        const turning_ = leaf === null ? 0 : out.w
        for (const [side, s] of [['L', -1], ['R', 1]] as const) {
          const away = side === 'R' ? out.w : 0
          book.localToWorld(grip.set(s * .122, -.05, -.013))
          grip.lerp(out.at, away)
          book.getWorldQuaternion(turn).multiply(HOLD[side])
          // Off the book the wrist turns her fingers forward and a little in, the palm towards the middle.
          client.model.getWorldQuaternion(free).multiply(handTurn(side, v(-s * .25, .2 + .25 * talking * beat, -1), v(-s, -.25 * talking, 0)))
          turn.slerp(free, away)
          hand(hands.bones, side, grip, turn, .25)
          // The thumb is laid on the print, a finger's width in from the edge.
          // Worked out from the hold itself, in the hand's own space, so it is the same whenever it is asked.
          thumbs[side] ??= hands.fingerTo(side, 'thumb', v(s * .108 - s * .122, .015, .034).applyQuaternion(HOLD[side].clone().invert())
            .divideScalar(hands.model.scale.x).add(holdOf(side)), behind)
          let shape = thumbs[side]!
          if (away > 0) {
            // Each finger stirs on its own as she talks.
            const stir = (n: number): [number, number, number] => {
              const [x, y, z] = gesturing[FINGERS[n]], by = .12 * talking * Math.sin(moment.clock * 4.4 - n * .7)
              return [x + by, y + by, z]
            }
            const talks = { ...gesturing, index: stir(0), middle: stir(1), ring: stir(2), little: stir(3) }
            shape = mixShapes(shape, mixShapes(mixShapes(talks, HAND_SHAPES.pinch, turning_), HAND_SHAPES.pinch, pay), ease(away / .7))
          }
          hands.shape(side, shape)
          if (side === 'R') hands.bones.handR.quaternion.multiply(flicked.setFromAxisAngle(v(1, 0, 0), -.3 * talking * beat))
        }
        client.model.updateMatrixWorld(true)
        for (const arm of arms) for (const [k, bone] of arm.bones.entries()) client.model.worldToLocal(bone.getWorldPosition(arm.at[k]))
        client.drape(arms.map(arm => arm.at))
      },
    }
  }

  function banknote() {
    const paper = document.createElement('canvas')
    paper.width = 128
    paper.height = 64
    const c = paper.getContext('2d')!
    c.fillStyle = '#7f9a78'
    c.fillRect(0, 0, 128, 64)
    c.strokeStyle = '#e4dcc0'
    c.lineWidth = 5
    c.strokeRect(5, 5, 118, 54)
    c.fillStyle = '#2f4a36'
    c.font = 'bold 30px serif'
    c.fillText('10', 16, 43)
    c.beginPath()
    c.arc(92, 32, 16, 0, Math.PI * 2)
    c.stroke()
    const map = new T.CanvasTexture(paper)
    map.colorSpace = T.SRGBColorSpace
    return new T.Mesh(new T.PlaneGeometry(.17, .085), new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  }

  // A lock of her hair drawn out in thin strands, from the root on her head to wherever it is held. spread is the
  // gap between strands at the root, half their half-width, and it sags while shorter than taut.
  function hairLock(name: string, STRANDS: number, spread: number, half: number, taut: number) {
    const POINTS = 9
    const geometry = new T.BufferGeometry()
    const position = new T.BufferAttribute(new Float32Array(STRANDS * POINTS * 2 * 3), 3)
    const index: number[] = []
    for (let s = 0; s < STRANDS; s++) for (let i = 0; i < POINTS - 1; i++) {
      const k = (s * POINTS + i) * 2
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
    geometry.setAttribute('position', position)
    geometry.setIndex(index)
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ color: '#2a1d14', side: T.DoubleSide }))
    mesh.name = name
    mesh.frustumCulled = false
    const along = new T.Vector3(), across = new T.Vector3(), point = new T.Vector3(), bend = new T.Vector3()
    return {
      mesh,
      // From root to tip, sagging while it is slack.
      set(root: T.Vector3, tip: T.Vector3) {
        along.subVectors(tip, root)
        const slack = Math.max(.004, taut - along.length()) * (taut / .09)
        across.crossVectors(along, v(0, 1, 0)).normalize()
        for (let s = 0; s < STRANDS; s++) for (let i = 0; i < POINTS; i++) {
          const u = i / (POINTS - 1), side = (s - (STRANDS - 1) / 2) * spread
          bend.copy(across).multiplyScalar(side * (1 - .65 * u))
          point.copy(root).addScaledVector(along, u).add(bend)
          point.y -= slack * Math.sin(Math.PI * u) * (1 + .48 * s / (STRANDS - 1))
          const wide = half * (1 - .5 * u)
          for (const [j, e] of [[0, -1], [1, 1]] as const)
            position.setXYZ((s * POINTS + i) * 2 + j, point.x + across.x * wide * e, point.y + wide * e * .5, point.z + across.z * wide * e)
        }
        position.needsUpdate = true
        geometry.computeVertexNormals()
      },
    }
  }

  for (const object of Object.values(held)) object.visible = false
  const pocketBeat = beats.findIndex(beat => beat.name === 'pocket the comb')
  const drawBeat = beats.findIndex(beat => beat.name === 'take the comb out')
  model.updateMatrixWorld(true)
  pocketed.position.copy(bones.hips.worldToLocal(model.localToWorld(v(.155, .915, -.075))))
  bones.hips.add(pocketed)
  gripAt('comb', pinch, 'R')
  const tuckBeat = beats.findIndex(beat => beat.name === 'tuck the comb behind his ear')
  const untuckBeat = beats.findIndex(beat => beat.name === 'take the comb from his ear')
  // The roller he winds stays in her hair until the loop starts again.
  const windBeat = beats.findIndex(beat => beat.name === 'wind the roller')
  // It sits on her hair beside the rows already set, and is the same make as those.
  const wound = client.lastRoller

  let time = 0, talking = 0, attending = false, since = 0, greeting = 0, close = false
  const eye = v(), next = v()
  function update(clock: number, dt: number, eyeAt: T.Vector3) {
    since += dt
    // The cheap path: a dozen poses a second and no breathing, sway or shifting.
    if (low && since < 1 / 12) return
    const step = Math.min(.1, since)
    since = 0
    eye.copy(eyeAt)
    const near = eye.distanceToSquared(model.position) < 1.9 ** 2
    if (near && !close) greeting = 3.5
    close = near
    greeting -= step
    talking = T.MathUtils.damp(talking, attending ? 1 : 0, 4, step)
    if (talking < .002) talking = 0
    const hail = greeting > 0 ? 3.5 - greeting : -1
    const state = seek(time, talking, attending || greeting > 0 ? eye : null, clock, hail)
    post[0] = model.position.x - origin.x
    post[1] = model.position.z - origin.z
    // He stops to talk once any walk is done, and waits while somebody stands where he is going.
    let blocked = false
    if (state.walking) {
      seek(time + .5, talking, null, clock)
      next.copy(model.position)
      seek(time, talking, attending || greeting > 0 ? eye : null, clock, hail)
      blocked = Math.hypot(next.x - eye.x, next.z - eye.z) < .42 && Math.abs(eye.y - 1.4) < .8
    }
    if (!blocked && !(attending && !state.walking)) time += step
    self.update(clock, step)
    client.person.update(clock, step)
    perform(state.pose)
  }

  // His own manner and then the talk, laid over blinks and recorded lines.
  function perform(pose: Pose) {
    face(pose)
    talkOf.faces(moment, herState)
  }

  return {
    model, client, extras: [laidScissors, laidTea, sweeping, note, lock.mesh, napeLock.mesh, cuttings, falling], person: self, update, seek, face: perform, beats, starts, duration: loop,
    held, targets: { tray, tea: teaAt, spray: sprayAt, comb: combAt, stowedGrip },
    // Her forearms and the note, for close looks at her fingers.
    herHands: reading.hands, note,
    attend(on: boolean) { attending = on },
    get broom() { return broomNow },
    read,
  }
}
export type SalonDay = ReturnType<typeof salonDay>
