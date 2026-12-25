// The neighbours at home in Mei's building. Two at a table take turns: one talks with their hands while the
// other listens, drinks and looks round. At mahjong they draw and discard by turns. A cook stirs, tastes,
// seasons and turns to talk. Someone folds the washing from a heap onto a pile. Each loop is about 45 to 50 s.
import * as T from 'three'
import { living, onDraw } from './live'
import { figure } from '.'
import { handsOf, rod } from './seated'
import { inHand, newHold, placeHand, sip as drink, wristAct, type Wrist } from './hands'
import type { Side } from '../people/skeleton'
import { holdOf, palmOf, palmRound } from '../people/pose'
import { rod as bar } from '../people/hand'
import { HAND_SHAPES, alive, change, idle, mixShapes, opened, pinch, pinched, type HandShape } from './fingers'
import { steel, wood, steam } from './things'
import type { Clip } from '../people/clip'
import type { Clothes, PersonName } from '../people'
import { ownHeads } from '../people/own-heads'
import tableA from './table-a-motion.json'
import tableB from './table-b-motion.json'
import stove from './stove-motion.json'
import fold from './fold-motion.json'
import { drinking, mug } from '../people/mug'
import playA from './play-a-motion.json'
import playB from './play-b-motion.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const china = new T.MeshStandardMaterial({ color: '#e9e5da', roughness: .35 })
const ivory = new T.MeshStandardMaterial({ color: '#e6ddc2', roughness: .5 })
const seatWood = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })

function stool() {
  const g = new T.Group()
  const seat = new T.Mesh(new T.CylinderGeometry(.15, .15, .045, 12), seatWood)
  seat.position.set(0, .42, -.02)
  g.add(seat)
  for (const x of [-.09, .09]) for (const z of [-.11, .07]) {
    const leg = new T.Mesh(new T.BoxGeometry(.03, .42, .03), wood)
    leg.position.set(x, .21, z)
    g.add(leg)
  }
  return g
}

// Hands lying easy, talking and shaken by a laugh.
const lying = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .4)
const spoken: HandShape = { ...mixShapes(HAND_SHAPES.rest, HAND_SHAPES.flat, .65), spread: .14 }
const slack = mixShapes(HAND_SHAPES.rest, HAND_SHAPES.wrapThick, .25)
const smoothed = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .12)

// The shared part of a turn: breathe, move the mouth while talking, then pose the hands and face.
function breathe(person: ReturnType<typeof living>, time: number, dt: number, beat: string, laugh = 0) {
  const { self, face } = person
  self.bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .08 * laugh * Math.sin(time * 12))
  self.update(time, dt, laugh)
  const speaking = beat.startsWith('talk') ? Math.max(0, Math.sin(time * 9) * Math.sin(time * 2.3 + 1)) : 0
  face({ aa: .45 * Math.max(speaking, laugh) })
}

// How the wrists lie at the table, the left hand's given and the right mirroring it.
const atRest: Wrist = [[.34, -.12, -.93], [.12, -1, 0], 1]
const talking: Wrist = [[.05, .3, -.95], [.55, .82, -.1], 1]
const tableWrists: Record<string, Wrist> = {
  rest: atRest, talk: talking, talk2: talking, listen: atRest, yes: atRest, reach: atRest,
  take: atRest, drink: atRest, put: atRest, round: atRest,
  laugh: [[.75, .45, -.48], [.1, -.3, .95], 1], back: [[.7, .5, -.5], [.3, -.2, .93], 1],
}
function tableWrist(beat: string, side: Side): Wrist | undefined {
  const w = tableWrists[beat]
  if (!w || side === 'L') return w
  const [f, p, k] = w
  return [[-f[0], f[1], f[2]], [-p[0], p[1], p[2]], k]
}

// The thing by the right hand is a cup, standing on the table until it is taken up.
function atTable(who: PersonName, clothes: Clothes, clip: Clip, own?: T.Object3D) {
  const person = living(who, clothes, clip, 0, undefined, own), { g, self, motion, run } = person
  const cup = new T.Mesh(new T.CylinderGeometry(.03, .022, .045, 16), china)
  // Out past where the resting hand lies.
  const rest = new T.Vector3(-.25, .713, .39)
  g.add(stool(), cup)
  // The drink runs from reaching for the cup until it is down again.
  const beats = clip.beats, take = beats.find(b => b.name === 'take')!, put = beats.find(b => b.name === 'put')!
  const whole = put.start + put.travel + put.hold + .4 - take.start
  // What the fingers do in a beat. Talking hands keep opening and curling.
  const fingersFor = (name: string, side: Side, time: number) => {
    const phase = (side === 'L' ? 2 : 0) + (who === 'keeper' ? 0 : 1.3)
    if (name.startsWith('talk')) return alive(spoken, time * 2.4, phase, 2.4)
    if (name === 'laugh') return alive(slack, time * 5, phase, 1.5)
    if (name === 'back') return alive(HAND_SHAPES.rest, time, phase)
    if (name === 'neck' && side === 'L') return alive(slack, time * 3.5, phase, 1.8)
    return alive(lying, time, phase, .8)
  }
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      // Talking hands keep moving; a laugh shakes them.
      if (now.beat === 'talk') left.y += .035 * Math.sin(held * 3.4) * work, left.x -= .025 * Math.sin(held * 2.1) * work
      if (now.beat === 'talk2') right.x += .05 * Math.sin(held * 2.8) * work, right.y += .02 * Math.sin(held * 5.6) * work
      if (now.beat === 'laugh') left.y += .018 * Math.sin(held * 12) * work, right.y += .015 * Math.sin(held * 12) * work
      if (now.beat === 'back') left.y += .008 * Math.sin(held * 9) * work
      if (now.beat === 'neck') left.x += .018 * Math.sin(held * 3) * work
    })
    const beat = now.beat
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    breathe(person, time, dt, beat, laugh)
    const before = beats[(now.index + beats.length - 1) % beats.length].name, s = ease(now.t / now.travel)
    self.shape('L', change(fingersFor(before, 'L', time), fingersFor(beat, 'L', time), s))
    const right = change(fingersFor(before, 'R', time), fingersFor(beat, 'R', time), s)
    self.shape('R', right)
    for (const side of ['L', 'R'] as const) wristAct(beats, now, self, side, tableWrist)
    const since = time % motion.duration - take.start
    drink(self, g, cup, rest, drinking(since > 0 && since < whole ? since / whole * 4.4 : 0), .028, .022, right)
  })
  return g
}

// Over the tiles the palms are down and the fingers reach for them; a drawn tile is turned up to the eyes.
const overTiles: Wrist = [[.3, -.36, -.88], [.14, -1, .12], 1]
const overWash: Wrist = [[.18, -.2, -.96], [.05, -1, .15], 1]
const playWrists: Record<string, Wrist> = {
  sort: overTiles, watch: overTiles, draw: overTiles, discard1: overTiles, discard2: overTiles, wash: overWash,
  see: overTiles, sit: [[.45, -.3, -.84], [.25, -.95, .15], 1], chat: [[.05, .2, -.98], [.5, .85, -.1], .9],
  laugh: [[.3, -.2, -.93], [.2, -.96, .1], 1],
}
function playWrist(beat: string, side: Side): Wrist | undefined {
  // The drawn tile's hand, turned so the thumb and fingers hold it up before them.
  const w: Wrist | undefined = beat === 'see' && side === 'R' ? [[-.45, .35, -.82], [-.55, .2, .8], 1] : playWrists[beat]
  if (!w || side === 'L' || beat === 'see') return w
  const [f, p, k] = w
  return [[-f[0], f[1], f[2]], [-p[0], p[1], p[2]], k]
}

// Each turn a tile is drawn from the wall, looked at and put out in the middle, where it stays for the round.
function atMahjong(who: PersonName, clothes: Clothes, clip: Clip, deals = false) {
  const person = living(who, clothes, clip), { g, self, motion, run } = person
  const back = new T.MeshStandardMaterial({ color: '#2f7a52', roughness: .5 })
  // Ivory faces on a green back, a little over size so a turn can be followed from across the room.
  const tile = () => {
    const mesh = new T.Mesh(new T.BoxGeometry(.034, .016, .046), ivory)
    const under = new T.Mesh(new T.BoxGeometry(.035, .008, .047), back)
    under.position.y = -.011
    return mesh.add(under)
  }
  const spot = new T.Vector3()
  const drawn = tile(), out = clip.beats.filter(beat => beat.pose.startsWith('discard'))
  const discards = out.map((_, i) => {
    const mesh = tile()
    mesh.position.set(i * -.09, .745, .57)
    return mesh
  })
  g.add(stool(), drawn, ...discards)
  // Their own hand, stood in a row before them with the faces their way. In each sorting spell a tile is picked
  // out of the row and put in the gap, which moves the gap to where it came from.
  const sorts = clip.beats.filter(beat => beat.pose === 'sort' && beat.hold > 2)
  const each = 1.25, slot = (i: number) => (i - 6.5) * .027
  const moves: { at: number, from: number, to: number }[] = []
  // Slot 0 is at the right hand's end, where the row starts with its gap.
  let gap = 0
  for (const beat of sorts) for (let i = 0; (i + 1) * each <= beat.hold; i++) {
    const from = [3, 6, 2, 5, 4, 1][moves.length % 6]
    const next = from === gap ? from + 1 : from
    moves.push({ at: beat.start + beat.travel + i * each, from: next, to: gap })
    gap = next
  }
  // Their tea, at the right hand, drunk while the other takes a turn.
  const cup = mug(), saucer = new T.Vector3(-.28, .767, .37)
  g.add(cup)
  const waiting = (pose: string) => pose === 'watch' || pose === 'sit'
  const rack = Array.from({ length: 13 }, () => {
    const mesh = new T.Mesh(new T.BoxGeometry(.025, .044, .012), ivory)
    const under = new T.Mesh(new T.BoxGeometry(.026, .045, .008), back)
    under.position.z = .01
    return mesh.add(under)
  })
  g.add(...rack)
  // Which tile stands in each slot once the moves before a time are made, and the move under way.
  const stands = (clock: number) => {
    const row = Array.from({ length: 14 }, (_, i) => i - 1)
    let moving: typeof moves[number] & { s: number } | null = null
    for (const move of moves) {
      if (clock >= move.at + each) row[move.to] = row[move.from], row[move.from] = -1
      else if (clock >= move.at) { moving = { ...move, s: (clock - move.at) / each }; break }
    }
    return { row, moving }
  }
  // The tiles stirred round in the middle between rounds. One player carries them for both.
  const loose = deals ? Array.from({ length: 28 }, tile) : []
  if (deals) g.add(...loose)
  const wash = clip.beats.find(beat => beat.pose === 'wash')!
  const tilt = new T.Quaternion(), frame = new T.Matrix4(), tip = new T.Vector3(), under = new T.Vector3()
  const across = new T.Vector3(), ahead = new T.Vector3()
  // Where a tile lies between the thumb and fingers (in g): its thickness along the pinch, its length running on
  // from the hand past the finger ends.
  const gripTile = (at: T.Vector3, turn: T.Quaternion) => {
    self.tip('R', 'thumb', under)
    self.tip('R', 'index', tip)
    g.worldToLocal(under)
    g.worldToLocal(tip)
    at.lerpVectors(under, tip, .5)
    across.subVectors(tip, under).normalize()
    g.worldToLocal(self.bones.handR.getWorldPosition(ahead))
    ahead.subVectors(at, ahead).projectOnPlane(across).normalize()
    at.addScaledVector(ahead, .012)
    turn.setFromRotationMatrix(frame.makeBasis(under.crossVectors(across, ahead), across, ahead))
  }
  // What the fingers do when no tile is in them.
  const fingersFor = (name: string, side: Side, time: number) => {
    const phase = (side === 'L' ? 1.7 : 0) + (deals ? 0 : 2.4)
    if (name === 'chat') return alive(spoken, time * 2.4, phase, 2.4)
    if (name === 'laugh') return alive(slack, time * 5, phase, 1.4)
    if (name === 'wash') return alive(smoothed, time * 4, phase, 1.6)
    // Squaring up the row with the finger ends.
    if (name === 'sort') return alive(lying, time * 2, phase, 1.3)
    return alive(lying, time, phase, .8)
  }
  // The stake paid at the laugh: the loser pushes a note to the middle and the winner, who deals, draws it in.
  // Both are timed from the winner's laugh, as their two clips take the beats in a different order.
  const laughed = playA.beats.find(beat => beat.pose === 'laugh')!, taken = playA.beats[playA.beats.indexOf(laughed) + 1].start
  const note = new T.Mesh(new T.BoxGeometry(.15, .0022, .07), new T.MeshStandardMaterial({ color: '#b8483c', roughness: .85 }))
  const paper = new T.Mesh(new T.BoxGeometry(.05, .0026, .04), new T.MeshStandardMaterial({ color: '#d9a98c', roughness: .85 }))
  note.add(paper)
  if (!deals) g.add(note)
  // How far out the note lies, in the loser's own space, at a time in the loop.
  const lies = (clock: number) => .42 + .28 * ease((clock - laughed.start - .7) / 1.2) + .36 * ease((clock - taken - .8) / 1.3)
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      // Tiles are squared up in the rack and the drawn one turned over in the fingers.
      if (now.beat === 'sort') left.x += .035 * Math.sin(held * 2.6) * work, right.x += .03 * Math.sin(held * 3.3 + 2) * work
      if (now.beat === 'see') right.x += .01 * Math.sin(held * 4) * work
      if (now.beat === 'chat') left.y += .035 * Math.sin(held * 3.4) * work
      if (now.beat === 'laugh') right.y += .018 * Math.sin(held * 12) * work
      // Model space: the right hand is towards +x and ahead is -z.
      const clock = time % motion.duration
      if (!deals) {
        const pay = ease((clock - laughed.start) / .7) * ease((laughed.start + 2.8 - clock) / .8)
        right.lerp(spot.set(.08, .81, -Math.min(.62, lies(clock) - .03)), pay)
      } else {
        const take = ease((clock - taken) / .8) * ease((taken + 2.8 - clock) / .6)
        left.lerp(spot.set(-.08, .81, -Math.min(.62, 1.4 - lies(clock) - .03)), take)
      }
      const { moving } = stands(clock)
      // Both hands come down to the row while it is sorted.
      if (now.beat === 'sort' && now.hold > 2) left.y -= .012 * work, right.y -= .02 * work
      if (moving) {
        // Out to the tile, over to the gap with it, and back. Model space has the row mirrored from g's.
        const reach = ease(moving.s / .3) * ease((1 - moving.s) / .2), over = ease((moving.s - .35) / .4)
        // The fingertips are about a hand's length inward of and ahead of the palm.
        right.lerp(spot.set(.035 - T.MathUtils.lerp(slot(moving.from), slot(moving.to), over), .775 + .035 * Math.sin(Math.PI * over), -.28), reach)
      }
      if (now.beat === 'wash') {
        // Wide circles with both hands, against each other.
        const u = held * 4.2
        left.x += .07 * Math.cos(u) * work, left.z += .055 * Math.sin(u) * work
        right.x -= .07 * Math.cos(u + 1.9) * work, right.z += .055 * Math.sin(u + 1.9) * work
      }
    })
    const beat = now.beat, arrived = now.t >= now.travel
    const holding = beat === 'see' || beat === 'draw' && arrived || beat.startsWith('discard') && !arrived
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    const sip = waiting(now.pose) ? sipping(now) : null
    breathe(person, time, dt, beat === 'chat' ? 'talk' : beat, laugh)
    const list = clip.beats, before = list[(now.index + list.length - 1) % list.length].name, s = ease(now.t / now.travel)
    self.shape('L', change(fingersFor(before, 'L', time), fingersFor(beat, 'L', time), s))
    // The tile is pinched between the thumb and two fingers: they stand open on the way to it, close as they
    // arrive and let go once it is down. The same for each tile moved along their own row.
    const clock = time % motion.duration
    const { row, moving } = stands(clock)
    const drawnGrip = pinch(self, 'R', .03, true), rackGrip = pinch(self, 'R', .027)
    const held = now.t - now.travel
    const closed = beat === 'draw' ? ease((now.t / now.travel - .7) / .3) : beat === 'see' ? 1 : beat.startsWith('discard') ? 1 - ease(held / .35) : 0
    const ready = beat === 'draw' ? ease(now.t / now.travel / .6) * (1 - closed) : beat.startsWith('discard') ? Math.sin(Math.PI * Math.min(1, Math.max(0, held / .6))) : 0
    let right = change(fingersFor(before, 'R', time), fingersFor(beat, 'R', time), s)
    if (ready > 0) right = mixShapes(right, opened(drawnGrip), ready)
    if (closed > 0) right = mixShapes(right, drawnGrip, closed)
    if (moving) {
      const near = ease(moving.s / .2) * ease((1 - moving.s) / .15), shut = ease((moving.s - .17) / .17) * ease((.93 - moving.s) / .15)
      right = mixShapes(mixShapes(right, opened(rackGrip), near), rackGrip, shut)
    }
    self.shape('R', right)
    // By beat name: the poses of the two sides of the table are the same.
    for (const side of ['L', 'R'] as const) wristAct(clip.beats, now, self, side, playWrist)
    drink(self, g, cup, saucer, sip ?? drinking(0), .042, .045, right)
    g.updateMatrixWorld(true)
    drawn.visible = holding || beat === 'draw'
    drawn.position.set(-.12, .77, .5)
    drawn.quaternion.identity()
    if (holding) {
      // Between the thumb and the fingers, lifting off the wall as they close on it and settling where it is put.
      gripTile(spot, tilt)
      const up = beat === 'draw' ? ease((now.t - now.travel) / .25) : 1
      drawn.position.lerp(spot, up)
      drawn.quaternion.slerp(tilt, up)
      if (beat.startsWith('discard')) {
        const down = ease((now.t / now.travel - .7) / .3), mine = out.findIndex(x => x.name === beat)
        drawn.position.lerp(discards[mine].position, down)
        drawn.quaternion.slerp(still, down)
      }
    }
    row.forEach((n, i) => {
      if (n < 0) return
      const mesh = rack[n]
      // Laid down for the washing, then built up again one by one.
      mesh.visible = clock < wash.start + wash.travel || clock > wash.start + wash.travel + wash.hold - 1.4 + i * .12
      mesh.position.set(slot(i), .743, .355)
      mesh.quaternion.identity()
      if (moving?.from === i) {
        const over = ease((moving.s - .35) / .4)
        mesh.position.x = T.MathUtils.lerp(slot(moving.from), slot(moving.to), over)
        mesh.position.y += .035 * Math.sin(Math.PI * over)
        // With the fingers on it, it goes where they go, pinched near its top.
        const carried = ease((moving.s - .3) / .14) * ease((.86 - moving.s) / .14)
        pinched(self, g, 'R', spot)
        spot.y -= .012
        mesh.position.lerp(spot, carried)
      }
    })
    note.visible = clock > laughed.start + .2 && clock < wash.start
    note.position.set(-.08, .748, lies(clock))
    const washing = clock - wash.start - wash.travel * .8, over = wash.hold + wash.travel * .2
    const stirring = washing > 0 && washing < over
    out.forEach((beat, i) => discards[i].visible = clock >= beat.start + beat.travel && washing < 0)
    loose.forEach((mesh, i) => {
      mesh.visible = stirring
      // Each drifts round at its own pace and is knocked about, some face up.
      const turned = ease(washing / .8) * washing, angle = i * 2.4 + turned * (1.1 + .5 * (i % 3))
      const out = .03 + .17 * Math.sqrt((i + .5) / 28) + .02 * Math.sin(turned * 3 + i)
      mesh.position.set(out * Math.cos(angle), .746 + .004 * (i % 2), .7 + out * .8 * Math.sin(angle))
      mesh.rotation.set(i % 4 ? Math.PI : 0, angle * 1.7 + i, 0)
    })
  })
  return g
}

const still = new T.Quaternion()

function cook(who: PersonName, clothes: Clothes) {
  const person = living(who, clothes, stove as Clip), { g, self, motion, run } = person
  const handle = rod(.008, wood), scoop = new T.Mesh(new T.SphereGeometry(.032, 10, 6, 0, Math.PI * 2, Math.PI / 2), steel)
  // What is frying, pushed round the pan by the ladle.
  const greens = new T.MeshStandardMaterial({ color: '#6f8a34', roughness: .7 }), meat = new T.MeshStandardMaterial({ color: '#a4542c', roughness: .6 })
  const food = Array.from({ length: 22 }, (_, i) => {
    const bit = new T.Mesh(new T.BoxGeometry(.022 + .012 * (i % 3), .01, .016), i % 3 ? greens : meat)
    bit.rotation.set(.3 * Math.sin(i * 7), i * 2.4, .3 * Math.cos(i * 5))
    return bit
  })
  // The greens start in a bowl at the front corner of the range and end up there again, cooked.
  const enamel = new T.MeshStandardMaterial({ color: '#dfe4e0', roughness: .3, side: T.DoubleSide })
  const bowl = new T.Group()
  const side = new T.Mesh(new T.CylinderGeometry(.068, .04, .05, 18, 1, true), enamel)
  side.position.y = .025
  const base = new T.Mesh(new T.CircleGeometry(.04, 18).rotateX(-Math.PI / 2), enamel)
  base.position.y = .003
  bowl.add(side, base)
  // A narrow stand beside the range for it.
  const corner = new T.Vector3(.34, .885, .34), inBowl = new T.Vector3()
  const beat = (name: string) => stove.beats.find(b => b.name === name)!
  const when = (name: string) => beat(name).start + beat(name).travel
  const scoopTime = beat('serve').hold / 3
  const ledge = new T.Group()
  const board = new T.Mesh(new T.BoxGeometry(.15, .025, .17), seatWood)
  board.position.set(corner.x, corner.y - .0125, corner.z)
  ledge.add(board)
  for (const dx of [-.06, .06]) for (const dz of [-.07, .07]) {
    const leg = new T.Mesh(new T.BoxGeometry(.022, corner.y - .025, .022), wood)
    leg.position.set(corner.x + dx, (corner.y - .025) / 2, corner.z + dz)
    ledge.add(leg)
  }
  const vapour = steam(), pan = new T.Vector3(.09, .98, .44)
  g.add(handle.mesh, scoop, bowl, ledge, ...food, vapour.mesh)
  // While stirring, a flick of the ladle every so often that sends the food up out of the pan.
  const toss = (name: string, held: number, hold: number) => {
    if (name !== 'stir' || held < .8 || held > hold - .5) return 0
    const u = (held % 2.2) / .55
    return u < 1 ? Math.sin(Math.PI * u) : 0
  }
  let turned = 0
  // The fist is worked out again only when the handle has moved in the hand, and once for the wok's handle.
  const wasLaid = new T.Vector3()
  let fist: HandShape | null = null, onWok: HandShape | null = null
  const lay = new T.Vector3(), laid = new T.Vector3(), end = new T.Vector3()
  const inPalm = (p: T.Vector3, out: T.Vector3) => self.bones.handR.worldToLocal(g.localToWorld(out.copy(p)))
  // What the free hand does when it holds nothing.
  const freeFingers = (name: string, time: number) => {
    if (name === 'season') return alive(pinch(self, 'L', .02, true), time * 14, 0, .7)
    if (name === 'talk') return alive(spoken, time * 2.4, 1, 2.4)
    if (name === 'brow') return alive(slack, time, 1)
    if (name === 'pick' || name === 'tip' || name === 'put' || name === 'lift' || name === 'serve' || name === 'down') return alive(HAND_SHAPES.bowl, time, 1, .3)
    return idle(time, 1)
  }
  const palm = handsOf(g, self.bones), at = new T.Vector3(), tip = new T.Vector3(), mouth = new T.Vector3()
  const way = new T.Vector3(), q = new T.Vector3()
  const grip = newHold(), thumb = new T.Vector3(), lips = new T.Vector3()
  // How far the ladle is raised to the mouth.
  const tasting = (beat: string, t: number, travel: number) => beat === 'taste' ? ease(t / travel) : beat === 'think' ? 1 - ease(t / travel) : 0
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .5) * ease((now.hold - held) / .5)
      if (now.beat === 'stir') right.x += .05 * Math.cos(held * 3.4) * work, right.z += .045 * Math.sin(held * 3.4) * work
      const flick = toss(now.beat, held, now.hold)
      right.y += .07 * flick
      right.z += .04 * flick
      if (now.beat === 'bend') right.x += .03 * Math.sin(held * 2.6) * work
      if (now.beat === 'season') left.y += .018 * Math.sin(held * 16) * work * ease(Math.sin(held * 2.4) * 3)
      if (now.beat === 'brow') left.x += .06 * Math.sin(held * 3) * work
      if (now.beat === 'think') right.y += .012 * Math.sin(held * 2) * work
      // To taste, the hand stops below and to the side of the mouth, and the scoop goes to the lips.
      const lifted = tasting(now.beat, now.t, now.travel)
      if (lifted) {
        self.model.updateMatrixWorld(true)
        self.model.worldToLocal(self.bones.head.localToWorld(lips.set(0, .028, -.118)))
        right.lerp(q.copy(lips).add(way.set(.1, -.11, -.1)), lifted)
      }
      if (now.beat === 'serve' && held > 0) {
        // Scoop from the pan, carry it across and turn it into the bowl, three times.
        const u = (held / scoopTime) % 1, w = ease((u - .15) / .35) * (1 - ease((u - .75) / .25)) * work
        left.y -= .006 * Math.sin(Math.PI * ease((u - .5) / .4))
        right.lerp(q.set(-.16, 1.25 - .02 * ease((u - .55) / .15), -.25), w)
      }
    })
    const beat = now.beat
    const clock = time % motion.duration
    // The trunk goes round with the ladle, leans back for a toss.
    const held = now.t - now.travel
    if (beat === 'stir' && held > 0) {
      const work = ease(held / .6) * ease((now.hold - held) / .6)
      self.bones.torso.rotateY(.13 * Math.sin(held * 3.4) * work)
      self.bones.torso.rotateX(-.04 * Math.cos(held * 3.4) * work + .06 * toss(beat, held, now.hold))
      self.bones.head.rotateY(-.08 * Math.sin(held * 3.4) * work)
    }
    const carried = clock >= when('pick') && clock < when('put') || clock >= when('lift') && clock < when('down')
    if (carried) self.bones.handL.rotation.set(0, 1.3, 0)
    breathe(person, time, dt, beat)
    const earlier = stove.beats[(now.index + stove.beats.length - 1) % stove.beats.length].name
    const free = change(freeFingers(earlier, time), freeFingers(beat, time), ease(now.t / now.travel))
    self.shape('L', free)
    g.updateMatrixWorld(true)
    // While stirring and thinking it over, the free hand holds the wok by its handle.
    const holds = (name: string) => name === 'stir' || name === 'think' || name === 'bend'
    const eased = ease(now.t / now.travel), before = earlier
    const steady = (holds(before) ? 1 - eased : 0) + (holds(beat) ? eased : 0)
    if (steady > 0) {
      const { bones, model } = self
      const loose = [bones.armL, bones.elbowL].map(bone => bone.quaternion.clone())
      const aim = model.localToWorld(mouth.set(-.28, .975, -.272))
      way.copy(model.localToWorld(q.set(-.34, .987, -.212))).sub(aim)
      q.copy(aim)
      for (let pass = 0; pass < 3; pass++) {
        self.reach('L', q)
        model.updateMatrixWorld(true)
        q.add(aim).sub(self.grip('L', way, tip))
      }
      bones.armL.quaternion.slerp(loose[0], 1 - steady)
      bones.elbowL.quaternion.slerp(loose[1], 1 - steady)
      bones.handL.quaternion.slerp(still, 1 - steady)
      g.updateMatrixWorld(true)
      // The wooden handle runs through the grip; the fingers stand open coming to it and then close round it.
      if (!onWok) {
        const here = self.grip('L', way, tip)
        const along = way.clone().normalize().multiplyScalar(.07)
        const from = bones.handL.worldToLocal(here.clone().sub(along)), to = bones.handL.worldToLocal(here.clone().add(along))
        const found = self.wrap('L', bar(from, to, .016), { most: 'wrapThin' })
        if (steady > .99) onWok = found
        self.shape('L', change(change(free, opened(found), Math.min(1, steady * 1.5)), found, ease((steady - .65) / .35)))
      } else self.shape('L', change(change(free, opened(onWok), Math.min(1, steady * 1.5)), onWok, ease((steady - .65) / .35)))
      g.updateMatrixWorld(true)
    }
    // The ladle points down into the pan, and tips up to the lips to taste. The handle runs across the palm,
    // thumb up it, and the wrist is turned from where the ladle is to point, so it never snaps over.
    const up = tasting(beat, now.t, now.travel)
    const { model } = self
    // The scoop's place from the hand: down into the pan, or at the lips.
    const scoopAt = (from: T.Vector3, out: T.Vector3) => {
      out.copy(from).add(mouth.set(.015, -.17, .13))
      if (up) out.lerp(g.worldToLocal(self.bones.head.localToWorld(q.set(0, .028, -.122))), up)
      return out
    }
    palm('R', at)
    scoopAt(at, tip)
    // Into model space, which faces the other way from the group.
    grip.at.set(-at.x, at.y, -at.z)
    thumb.set(at.x - tip.x, at.y - tip.y, tip.z - at.z).normalize()
    grip.fingers.set(-.75, -.1, -.65)
    grip.fingers.addScaledVector(thumb, -grip.fingers.dot(thumb)).normalize()
    grip.palm.copy(palmRound('R', grip.fingers, thumb))
    // Raised to the lips the wrist stays as the arm carries it, the handle still through the fist.
    placeHand(self, 'R', grip, 1 - ease(up * 1.6), .5)
    g.updateMatrixWorld(true)
    inHand(self, g, 'R', at)
    scoopAt(at, tip)
    handle.between(end.subVectors(at, tip).setLength(.06).add(at), tip)
    scoop.position.copy(tip)
    // The fingers round the handle where it lies across the hand now.
    inPalm(end, lay).sub(inPalm(at, laid)).normalize()
    if (!fist || lay.dot(wasLaid) < .9995) {
      wasLaid.copy(lay)
      const grip = holdOf('R')
      fist = self.wrap('R', bar(grip.clone().addScaledVector(lay, .06), grip.clone().addScaledVector(lay, -.08), .0085))
    }
    self.shape('R', fist)
    if (beat === 'stir') turned += dt * 1.3
    if (carried) {
      // Sitting on the palm, its foot just clear of the skin.
      inHand(self, g, 'L', bowl.position, .0, .006)
      bowl.position.y += .012
    } else bowl.position.copy(corner)
    // Tipped towards the pan to empty it.
    bowl.rotation.z = beat === 'tip' ? 1.25 * ease((now.t - now.travel) / .5) * ease((now.travel + now.hold - now.t) / .3) : 0
    bowl.updateMatrix()
    // Steam once the greens are in, thickest as they are turned.
    vapour.rise(time, pan, clock > when('tip') + 1 && clock < when('down') ? beat === 'stir' ? 1 : .7 : .3)
    food.forEach((bit, i) => {
      const share = i / food.length
      const angle = i * 2.4 + turned * (.6 + .4 * (i % 4) / 3), out = .02 + .085 * Math.sqrt((i + .5) / food.length)
      // Each piece a touch behind the last, turning over as it flies.
      const hop = toss(beat, now.t - now.travel - share * .18, now.hold)
      bit.position.set(.09 + out * Math.cos(angle), .968 + .006 * (i % 3) + (.08 + .08 * ((i * .618) % 1)) * hop, .44 + out * Math.sin(angle))
      bit.rotation.x = .3 * Math.sin(i * 7) + 5 * hop * (i % 2 ? 1 : -1)
      inBowl.set(.036 * Math.sqrt((i % 11 + .5) / 11) * Math.cos(i * 2.4), .012 + .02 * share, .036 * Math.sqrt((i % 11 + .5) / 11) * Math.sin(i * 2.4)).applyMatrix4(bowl.matrix)
      // Tumbling out of the bowl into the pan.
      const fall = (clock - when('tip') - .25 - share * 1.1) / .25
      if (fall <= 0) bit.position.copy(inBowl)
      else if (fall < 1) bit.position.lerpVectors(inBowl, q.copy(bit.position), fall).y += .03 * Math.sin(Math.PI * fall)
      // Back out a ladleful at a time.
      const ladle = Math.floor(share * 3), u = (clock - when('serve')) / scoopTime - ladle
      if (clock >= when('lift') || clock < when('pick')) {
        if (clock >= when('down') || clock < when('pick')) bit.position.copy(inBowl)
        else if (u > .12) {
          q.copy(tip).add(way.set(.018 * Math.cos(i * 2.4), .006 * (i % 3), .018 * Math.sin(i * 2.4)))
          // Up into the scoop from the pan, carried over, and poured off it a few pieces at a time.
          const pour = (u - .55 - .016 * (i % 8)) / .14
          if (u < .26) bit.position.lerp(q, ease((u - .12) / .14))
          else if (pour <= 0) bit.position.copy(q)
          else if (pour < 1) bit.position.lerpVectors(q, inBowl, pour * pour)
          else bit.position.copy(inBowl)
        }
      }
    })
  })
  return g
}

// The youngest sits on the boards with legs out in front and a reader held up in both hands.
function reader() {
  const g = figure({ who: 'boy', top: '#a8b8a4', bottom: '#46586e', nod: .42, pose: bones => {
    for (const [hip, knee, side] of [[bones.hipL, bones.kneeL, -1], [bones.hipR, bones.kneeR, 1]] as const) {
      hip.rotation.set(1.52, 0, side * .22)
      knee.rotation.x = side < 0 ? -.55 : -.12
    }
    bones.torso.rotation.x = -.12
  } })
  // Down until the hips rest on the floor.
  const hips = g.bones.hips.getWorldPosition(new T.Vector3())
  g.model.position.y += .1 - hips.y
  g.updateMatrixWorld(true)
  for (const [side, x] of [['L', -.11], ['R', .11]] as const) {
    g.reach(side, g.localToWorld(new T.Vector3(x, .29, .27)))
    g.close(side, .4)
  }
  g.update(0, .5)
  const book = new T.Group()
  const cover = new T.MeshStandardMaterial({ color: '#8c3a2c', roughness: .8 }), leaf = new T.MeshStandardMaterial({ color: '#e6dfca', roughness: .9 })
  for (const s of [-1, 1]) {
    const half = new T.Group()
    half.add(new T.Mesh(new T.BoxGeometry(.11, .15, .004), cover))
    const page = new T.Mesh(new T.BoxGeometry(.102, .14, .006), leaf)
    page.position.z = -.005
    half.add(page)
    for (let i = 0; i < 5; i++) {
      const line = new T.Mesh(new T.BoxGeometry(.006, .1, .001), wood)
      line.position.set(-.036 + i * .018, 0, -.0085)
      half.add(line)
    }
    half.position.x = s * .054
    half.rotation.y = s * .28
    book.add(half)
  }
  book.position.set(0, .33, .3)
  book.rotation.x = .55
  // The leaf being turned, hinged at the spine and lying just clear of the pages.
  const hinge = new T.Group()
  const sheet = new T.Mesh(new T.PlaneGeometry(.1, .138), new T.MeshStandardMaterial({ color: '#e6dfca', roughness: .9, side: T.DoubleSide }))
  sheet.position.x = .05
  hinge.position.z = -.0115
  hinge.add(sheet)
  book.add(hinge)
  g.add(book)

  // They go on living: breath, the eyes down one column after another, a leaf taken over from left to right,
  // a look up at the room now and then, and the feet rolled out and in.
  const hips0 = g.bones.hips.quaternion.clone(), torso0 = g.bones.torso.quaternion.clone(), head0 = g.bones.head.quaternion.clone()
  const feet0 = [g.bones.ankleL, g.bones.ankleR].map(bone => bone.quaternion.clone())
  const q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0)
  const holds = { L: newHold(), R: newHold() }, at = new T.Vector3(), edge = new T.Vector3()
  const corner = new T.Vector3(), miss = new T.Vector3(), fingers = new T.Vector3(), flatOn = new T.Vector3()
  // Fingers flat behind the cover and the thumb come round the edge onto the page.
  const carry: Partial<Record<Side, HandShape>> = {}
  const PAGE = 9
  // A hold given in g's space, turned into the model's.
  const place = (side: Side, point: T.Vector3, fingers: T.Vector3, palm: T.Vector3) => {
    const hold = holds[side]
    g.model.worldToLocal(g.localToWorld(hold.at.copy(point)))
    hold.fingers.set(-fingers.x, fingers.y, -fingers.z).normalize()
    hold.palm.set(-palm.x, palm.y, -palm.z).normalize()
    placeHand(g, side, hold, 1, .5)
  }
  onDraw(g, (time, dt) => {
    const u = time % PAGE, page = Math.floor(time / PAGE)
    g.bones.hips.quaternion.copy(hips0)
    g.bones.torso.quaternion.copy(torso0).multiply(q.setFromAxisAngle(X, .018 * Math.sin(time * 1.9)))
    // Down a column, a flick back up to the next, right to left.
    const column = Math.floor(time / 1.3), down = (time / 1.3) % 1
    const lookUp = page % 3 === 2 ? ease((u - 1) / .7) * ease((3.6 - u) / .8) : 0
    g.bones.head.quaternion.copy(head0)
      .multiply(q.setFromAxisAngle(Y, (.1 - .04 * (column % 6)) * (1 - lookUp) - .45 * lookUp))
      .multiply(q.setFromAxisAngle(X, (-.09 * Math.min(1, down * 1.15) * (1 - ease((down - .88) / .12))) * (1 - lookUp) + .4 * lookUp))
    for (const [i, bone] of [g.bones.ankleL, g.bones.ankleR].entries())
      bone.quaternion.copy(feet0[i]).multiply(q.setFromAxisAngle(Y, .22 * Math.sin(time * 2.1 + i * 2.6) * ease(Math.sin(time * .37 + i) * 3)))
    g.updateMatrixWorld(true)
    const turning = ease((u - 6.6) / 1.2), angle = .28 + (Math.PI - .56) * turning
    hinge.rotation.y = angle
    hinge.visible = u > 6.3 && u < 8.2
    // Each hand under its own side of the book, fingers behind the cover.
    book.updateMatrixWorld(true)
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      // The palm just under the lowest edge of the cover.
      g.worldToLocal(book.localToWorld(at.set(s * .072, -.075, 0)))
      at.y += .005
      at.z -= .004
      // The left hand leaves its side to take the leaf's corner across, and comes back.
      const away = side === 'L' ? ease((u - 6) / .6) * ease((8.6 - u) / .7) : 0
      // In the book's own space: the palm up under its bottom edge, the fingers running in and behind the cover.
      fingers.set(-s * .5, .2, .85).applyQuaternion(book.quaternion)
      flatOn.set(0, 1, -.2 * away).applyQuaternion(book.quaternion)
      if (away) {
        const along = .28 + (Math.PI - .56) * Math.min(turning, .62)
        g.worldToLocal(book.localToWorld(edge.set(Math.cos(along) * .093, -.052, -.0115 - Math.sin(along) * .093)))
        at.lerp(edge, away)
      }
      place(side, at, fingers, flatOn)
      let shape = carry[side]
      if (!shape) {
        g.updateMatrixWorld(true)
        const hand = g.bones[`hand${side}`]
        const closed = mixShapes(HAND_SHAPES.flat, HAND_SHAPES.flat, 0)
        const page = hand.worldToLocal(book.localToWorld(corner.set(s * .085, -.05, -.017)))
        // Each finger curled up behind the cover, the further ones a little more, the thumb on the page.
        closed.index = [.28, .42, .3]
        closed.middle = [.34, .5, .34]
        closed.ring = [.42, .56, .36]
        closed.little = [.52, .6, .38]
        shape = carry[side] = g.fingerTo(side, 'thumb', page, closed)
      }
      if (!away) g.shape(side, alive(shape, time, s, .2))
      else {
        // Thumb and finger close on the corner, and let it go as the leaf goes over.
        const nip = pinch(g, side, .011), shut = ease((u - 6.35) / .3) * ease((8 - u) / .3)
        g.shape(side, change(change(shape, opened(nip), away), nip, shut))
        // Bring the finger ends themselves onto the corner.
        g.updateMatrixWorld(true)
        pinched(g, g, side, corner)
        miss.subVectors(edge, corner).multiplyScalar(away * shut)
        place(side, at.add(miss), fingers, flatOn)
      }
    }
    g.update(time, dt)
  })
  return g
}

const washed = ['#b9c4c9', '#c9a9a0', '#aab58f'].map(color =>
  new T.MeshStandardMaterial({ color, roughness: .95, emissive: '#22282c', side: T.DoubleSide }))

// A small side table to fold from or onto.
function stand(x: number) {
  const g = new T.Group()
  const top = new T.Mesh(new T.BoxGeometry(.3, .03, .3), seatWood)
  top.position.set(x, .705, .26)
  g.add(top)
  for (const dx of [-.12, .12]) for (const dz of [-.12, .12]) {
    const leg = new T.Mesh(new T.BoxGeometry(.028, .69, .028), wood)
    leg.position.set(x + dx, .345, .26 + dz)
    g.add(leg)
  }
  return g
}

// The drink, fitted into the length of the beat.
const sipping = (now: { t: number, travel: number, hold: number }) => drinking(now.t / (now.travel + now.hold) * 4.4)

// How they hold the washing: the fingers and palm of each wrist through the beats, in model space. The left hand's is
// given; the right mirrors it.
const folding: Record<string, Wrist> = {
  pick: [[.2, -.62, -.76], [.1, -1, -.1], 1],
  // The top corners pinched, thumbs up and palms to each other.
  up: [[.42, .2, -.88], [.9, -.2, .36], 1], snap: [[.45, -.05, -.89], [.82, -.45, .34], 1], hold: [[.42, .15, -.9], [.9, -.2, .36], 1],
  meet: [[.6, .25, -.76], [.75, -.1, .65], 1],
  // Smoothed flat with the palms down, then carried with them turned in under the fold.
  press: [[.3, -.3, -.9], [.1, -1, .2], 1], place: [[.3, -.3, -.9], [.7, -.7, .1], 1],
  talk: [[.05, .18, -.98], [.5, .84, -.2], .8],
}
function folderWrist(beat: string, side: Side): Wrist | undefined {
  const w = folding[beat]
  if (!w || side === 'L') return w
  const [f, p, k] = w
  return [[-f[0], f[1], f[2]], [-p[0], p[1], p[2]], k]
}

function folder() {
  const person = living('mum', { top: '#c9b6a0', bottom: '#4a4650' }, fold as Clip), { g, self, motion, run } = person
  const geometry = new T.PlaneGeometry(1, 1, 12, 10)
  // Rewritten every frame, so the batcher must leave it alone.
  geometry.userData.live = true
  const cloth = new T.Mesh(geometry, washed[0])
  cloth.frustumCulled = false
  // Washing still to do in a heap on their left, folded pieces on their right.
  const heap = washed.map((material, i) => {
    const lump = new T.Mesh(new T.SphereGeometry(.09, 9, 6), material)
    lump.scale.set(1, .5, .9)
    lump.position.set(.4 + (i - 1) * .06, .75 + (i % 2) * .03, .25)
    return lump
  })
  const pile = washed.map((material, i) => {
    const piece = new T.Mesh(new T.BoxGeometry(.24, .028, .17), material)
    piece.position.set(-.5, .735 + i * .029, .25)
    return piece
  })
  // Their tea, at the front of the table the folded pieces go on.
  const cup = mug(), saucer = new T.Vector3(-.52, .767, .392)
  g.add(cloth, cup, stand(.43), stand(-.52), ...heap, ...pile)
  // Where the middle of the held edge was, so the hem can trail behind the hands.
  const mid = new T.Vector3(), last = new T.Vector3(), trail = new T.Vector3(), moved = new T.Vector3()
  function hang(a: T.Vector3, b: T.Vector3, long: number, swing: number, dt: number,
    rest?: (u: number, v: number) => [number, number, number], settle = 0) {
    mid.addVectors(a, b).multiplyScalar(.5)
    moved.subVectors(last, mid).multiplyScalar(dt > 0 ? .12 / dt : 0).clampLength(0, .14)
    if (last.distanceTo(mid) > .3) moved.set(0, 0, 0)
    last.copy(mid)
    trail.lerp(moved, Math.min(1, dt * 8))
    // The room copies every geometry as it stands the piece, so ask the mesh for its own.
    const at = cloth.geometry.getAttribute('position') as T.BufferAttribute
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 10; j++) {
      const u = i / 12, v = j / 10
      // Soft gathers that deepen down the piece, a slack top edge, sides drawn in and corners that droop.
      const fold = .032 * Math.sin(u * 13 + v * 2.5) * Math.sqrt(v)
      const drawn = (u - .5) * .22 * Math.sin(Math.PI * Math.min(1, v * 1.2) * .8)
      at.setXYZ(j * 13 + i,
        a.x + (b.x - a.x) * (u - drawn) + trail.x * v * v,
        a.y + (b.y - a.y) * u - .06 * Math.sin(Math.PI * u) * (1 - .5 * v) - long * v * (1 + .05 * Math.sin(u * 6 + 1) * v) + trail.y * v * v,
        a.z + (b.z - a.z) * u + .02 * Math.min(1, v * 4) + fold + swing * v + trail.z * v * v)
      if (!rest || !settle) continue
      // Towards how it lies when nobody holds it up.
      const [x, y, z] = rest(u, v), k = j * 13 + i
      at.setXYZ(k, at.getX(k) + (x - at.getX(k)) * settle, at.getY(k) + (y - at.getY(k)) * settle, at.getZ(k) + (z - at.getZ(k)) * settle)
    }
    at.needsUpdate = true
    cloth.geometry.computeVertexNormals()
  }
  const L = new T.Vector3(), R = new T.Vector3(), spot = new T.Vector3()
  const places = fold.beats.filter(beat => beat.pose === 'place')
  run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const held = now.t - now.travel, work = ease(held / .3) * ease((now.hold - held) / .3)
      // Both hands go right down onto the piece in the heap, and bring it up from there.
      const taking = now.beat === 'pick' ? ease((now.t - .3) / (now.travel - .3)) : now.beat === 'up' && fold.beats[now.index - 1]?.pose === 'pick' ? 1 - ease(now.t / 1) : 0
      if (taking) {
        // Bend further over to get there.
        self.bones.torso.rotateX(-.2 * taking)
        self.model.updateMatrixWorld(true)
        const lump = heap[fold.beats.slice(0, now.beat === 'pick' ? now.index + 1 : now.index).filter(beat => beat.pose === 'pick').length - 1].position
        left.lerp(spot.set(-lump.x - .06, .815, -lump.z), taking)
        right.lerp(spot.set(-lump.x + .06, .815, -lump.z), taking)
      }
      if (now.beat === 'press') right.y -= .02 * Math.abs(Math.sin(held * 4)) * work
      if (now.beat === 'talk') left.y += .035 * Math.sin(held * 3.4) * work
      if (now.beat === 'place') {
        // Right down to the pile, and up again once it is left there.
        const low = .07 * ease((now.t - .5) / (now.travel - .5)) * (1 - ease(held / now.hold))
        left.y -= low
        right.y -= low
      }
    })
    const clock = time % motion.duration, done = places.filter(beat => clock >= beat.start + beat.travel).length
    // In hand from the moment it is picked out until it is laid on the pile.
    const next = places.findIndex(beat => clock < beat.start + beat.travel)
    const picked = fold.beats.filter(beat => beat.pose === 'pick' && clock >= beat.start + beat.travel).length
    const holding = next >= 0 && picked > done
    const sip = now.beat === 'look' ? sipping(now) : null
    breathe(person, time, dt, now.beat)
    // The fingers change over the time the body takes to travel, never in one frame. They open over the heap and
    // close as they arrive, pinch the corners, lie flat to smooth, and slide under the fold to carry it.
    const before = fold.beats[(now.index + fold.beats.length - 1) % fold.beats.length].name, s = ease(now.t / now.travel)
    const corners = (name: string) => name === 'up' || name === 'snap' || name === 'hold' || name === 'meet'
    const fingersFor = (name: string, side: Side) => {
      const phase = side === 'L' ? 2 : 0
      if (corners(name)) return alive(pinch(self, side, .012, true), time, phase, .1)
      if (name === 'pick') return HAND_SHAPES.wrapThick
      if (name === 'press') return alive(smoothed, time * 2, phase, .5)
      if (name === 'place') return HAND_SHAPES.flatCarry
      if (name === 'talk') return alive(spoken, time * 2.4, phase, 2.4)
      return idle(time, phase)
    }
    const hands = { L: HAND_SHAPES.rest, R: HAND_SHAPES.rest }
    for (const side of ['L', 'R'] as const) {
      hands[side] = now.beat === 'pick'
        ? change(change(fingersFor(before, side), opened(HAND_SHAPES.wrapThick, .7), ease(now.t / now.travel / .6)), HAND_SHAPES.wrapThick, ease((now.t / now.travel - .7) / .3))
        : change(fingersFor(before, side), fingersFor(now.beat, side), s)
      self.shape(side, hands[side])
    }
    for (const side of ['L', 'R'] as const) wristAct(fold.beats, now, self, side, folderWrist)
    // A sip after the second piece.
    drink(self, g, cup, saucer, sip ?? drinking(0), .042, .045, hands.R)
    g.updateMatrixWorld(true)
    heap.forEach((lump, i) => lump.visible = i >= picked)
    pile.forEach((piece, i) => piece.visible = i < done)
    cloth.visible = holding
    if (!holding) return
    cloth.material = washed[done]
    // Pinched by the corners while it is held up, and lying over the fingers when flat.
    const gripped = corners(now.beat) ? now.beat === 'up' && before === 'pick' ? s : 1 : corners(before) ? 1 - s : 0
    for (const [side, out] of [['L', L], ['R', R]] as const) {
      // Under a flat hand the edge lies against the palm, not through the fingers.
      inHand(self, g, side, out, .02, .014 * (1 - gripped))
      out.lerp(pinched(self, g, side, spot), gripped)
    }
    // It opens as it is lifted out, and is doubled up once its corners have met.
    const opening = now.beat === 'up' && fold.beats[now.index - 1]?.pose === 'pick' ? ease(now.t / now.travel) : now.beat === 'pick' ? 0 : 1
    const halved = now.beat === 'press' ? ease(now.t / now.travel) : now.beat === 'place' ? 1 : 0
    // The hem swings out as it is snapped and settles again.
    const swing = now.beat === 'snap' ? .12 * Math.sin(now.t * 11) * Math.exp(-now.t * 3) : .008 * Math.sin(time * 1.7)
    // It comes out of the heap crumpled and ends flat on the pile, so it never jumps from one shape to another.
    const lifted = fold.beats.filter(beat => beat.pose === 'pick' && clock >= beat.start + beat.travel).at(-1)!
    const crumpled = 1 - ease((clock - lifted.start - lifted.travel) / .9)
    const laid = now.beat === 'place' ? ease((now.t - .85) / (now.travel - .85)) : 0
    const from = heap[done].position, to = pile[done].position
    const rest = laid
      ? (u: number, v: number): [number, number, number] => [to.x + (.5 - u) * .24, to.y + .015, to.z + (.5 - v) * .17]
      : (u: number, v: number): [number, number, number] => [from.x + (.5 - u) * .15,
        from.y + .05 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) + .012 * Math.sin(u * 17 + v * 11), from.z + (.5 - v) * .13]
    hang(L, R, (.12 + .3 * opening) * (1 - .55 * halved), swing * (1 - laid), dt, rest, laid || crumpled)
  })
  return g
}

const keeper = { top: '#d8d0bd', bottom: '#4a4650' }, neighbour = { top: '#b06a44', bottom: '#33332f' }
const chef = { top: '#d9a05a', bottom: '#3f4047' }

export const residents: Record<string, () => T.Object3D> = {
  homesit: () => atTable('keeper', keeper, tableA as Clip),
  homesit2: () => atTable('barber', neighbour, tableB as Clip),
  // The old resident of the 8/F room: the same sitting as homesit, with a face of his own.
  'homesit-old': () => atTable('keeper', keeper, tableA as Clip, ownHeads.oldResident),
  // And the talker at the acupuncturist's table.
  'homesit-acu': () => atTable('keeper', keeper, tableA as Clip, ownHeads.tableTalker),
  homeplay: () => atMahjong('keeper', keeper, playA as Clip, true),
  homeplay2: () => atMahjong('barber', neighbour, playB as Clip),
  homecook: () => cook('barber', chef),
  homecookmum: () => cook('mum', { top: '#c9b6a0', bottom: '#4a4650' }),
  homefold: folder,
  homeread: reader,
}
