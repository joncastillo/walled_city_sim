// The two cooks of the roast pork workshop. One chops at the block: strikes, sweeps the pieces into a tray, wipes
// the blade and mops their brow. The other trims a cut at the steel table, turns it, ties it, holds it up and lays it
// by. Halfway round the one at the block calls across and the other answers. Bodies come from chopper-motion.json
// and trimmer-motion.json (tools/motion/gestures.py); hands, blades and meat are laid over them here.
import * as T from 'three'
import { person, type Clothes, type PersonName } from '.'
import { lookAt, player, type Clip, type Plan } from './clip'
import { cutHeight, knifeGrip, steadyCut } from './butcher-hands'
import { crew } from '../laborer'
import { cleaver, porkCut } from '../../props/pork/cuts'
import chopping from './chopper-motion.json'
import choppingPlan from './chopper-plan.json'
import trimming from './trimmer-motion.json'
import trimmingPlan from './trimmer-plan.json'

// A cut laid square: porkCut turns each piece by its seed.
const slice = (w: number, d: number, h: number, seed: number) => {
  const m = porkCut(w, d, h, seed)
  m.rotation.y = 0
  return m
}

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const round = chopping.frames.length / chopping.fps
const solid = (color: string, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

// What the two need of each other: where a head is, so eyes can meet.
type Mate = { head?: T.Object3D }

function worker(parent: T.Object3D, name: PersonName, clothes: Clothes, clip: Clip, plan: Plan, at: [number, number], yaw: number) {
  const self = person(name, clothes), group = new T.Group()
  group.add(self.model)
  group.position.set(at[0], 0, at[1])
  group.rotation.y = yaw
  group.userData.live = true
  parent.add(group)
  const motion = player(self, clip, plan)
  const faces: T.Mesh[] = []
  self.model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  const talk = (amount: number, time: number) => {
    const aa = .34 * amount * Math.max(0, Math.sin(time * 10)) * ease(Math.sin(time * 2.3) + .9)
    for (const face of faces) {
      const key = face.morphTargetDictionary!.aa
      if (key !== undefined && amount > 0) face.morphTargetInfluences![key] = aa
    }
  }
  return { self, group, motion, talk }
}

const basis = new T.Matrix4()
// Lay a thing whose local +X runs along way, with its local +Z as near to down as it can be.
function point(thing: T.Object3D, way: T.Vector3) {
  const x = way.clone().normalize(), z = v(0, -1, 0).addScaledVector(x, x.y).normalize()
  thing.quaternion.setFromRotationMatrix(basis.makeBasis(x, new T.Vector3().crossVectors(z, x), z))
}

function chopper(parent: T.Object3D, at: [number, number], yaw: number, mates: [Mate, Mate]) {
  const { self, group, motion, talk } = worker(parent, 'clerk',
    { vest: 'trousers', bare: true, boots: true, face: 'butcher-chopper', top: '#d9d4c4', bottom: '#a89f88' }, chopping as Clip, choppingPlan, at, yaw)
  const { bones, model } = self
  mates[0].head = bones.head
  // The block stands .5 m ahead, its top at .63.
  const blade = cleaver()
  const slab = slice(.24, .11, .05, 2.3)
  const grasp = knifeGrip(self, .016), steady = steadyCut(self)
  slab.geometry.computeBoundingBox()
  const slabTop = slab.geometry.boundingBox!.max.y
  const pieces = Array.from({ length: 14 }, (_, i) => slice(.028, .1, .045, i * 1.7))
  const rag = new T.Mesh(new T.BoxGeometry(.09, .025, .08), solid('#c9c4b4', .95))
  const tray = new T.Group()
  const pan = new T.Mesh(new T.CylinderGeometry(.14, .12, .05, 24, 1, true), solid('#d8dbd6', .35))
  pan.material.side = T.DoubleSide
  const base = new T.Mesh(new T.CircleGeometry(.12, 24).rotateX(-Math.PI / 2), pan.material)
  base.position.y = -.024
  const stand = new T.Mesh(new T.BoxGeometry(.2, .575, .2), solid('#5b4126', .85))
  stand.position.y = -.313
  tray.add(pan, base, stand)
  tray.position.set(.36, .6, -.4)
  model.add(blade, slab, ...pieces, rag, tray)
  const way = new T.Vector3(), grip = new T.Vector3(), palm = new T.Vector3()
  const chops = chopping.beats.filter(b => b.name.startsWith('chop'))
  // Strikes a second, and how much of the loop's chopping has been done by a time.
  const rate = 1.2
  const struck = (time: number) => chops.reduce((sum, b) => sum + Math.max(0, Math.min(time - b.start - b.travel, b.hold)) * rate, 0)
  const total = struck(round)
  const left = -.17, length = .24, least = .07
  const swept = chopping.beats.find(b => b.name === 'sweep')!

  function update(time: number, dt: number) {
    const clock = time % round
    const done = Math.floor(struck(clock)), end = left + length - (length - least) * done / total
    let lift = 0, chopHere = 0, wiping = 0, stroke = 0, push = 0
    const now = motion.apply(clock, (now, l, r) => {
      const t = now.t, held = t - now.travel, work = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat.startsWith('chop')) {
        chopHere = ease(t / now.travel) * ease((now.travel + now.hold - t) / .3 + .4)
        const u = (Math.max(0, held) * rate) % 1
        // Raised by the ear, a moment's aim, then dropped hard.
        lift = work * (u < .6 ? ease(u / .6) : u < .72 ? 1 : 1 - ((u - .72) / .28) ** 2)
        stroke = Math.max(0, 1 - u / .12) * work
        r.lerp(palm.set(end + .03 + .05 * lift, .72 + .42 * lift, -.3 + .1 * lift), chopHere)
        l.lerp(palm.set(Math.max(-.2, end - .13), .7, -.47), chopHere)
      }
      if (now.beat === 'turn') {
        // Lift the slab's end, roll it over and pat it square.
        l.y += .07 * Math.sin(Math.PI * ease(held / 1.2)) * work
        r.y += .012 * Math.abs(Math.sin(held * 7)) * work
      }
      if (now.beat === 'sweep' && held > 0) {
        // The blade goes down behind the pieces and pushes them off the block into the tray.
        push = ease((held - .25) / 1.3)
        r.lerp(palm.set(end + .01 + (.27 - end) * push, .69 + .05 * ease((push - .85) / .15), -.36), work)
      }
      if (now.beat === 'wipe' && held > 0) {
        wiping = work
        stroke = .5 - .5 * Math.cos(held * 3.6)
        r.lerp(palm.set(.17, 1.0, -.28), work)
        l.lerp(palm.set(.08 - .14 * stroke, 1.0, -.36), work)
      }
      if (now.beat === 'brow') l.x += .14 * Math.sin(held * 3.6) * work, l.y -= .08 * ease((held - .9) / .6) * work
      if (now.beat === 'call') l.y += .06 * Math.sin(held * 4.2) * work
    })
    const beat = now.beat, t = now.t
    const meet = beat === 'call' ? ease(t / now.travel) : beat === 'listen' ? 1 : beat === 'wipe' ? 1 - ease(t / now.travel) : 0
    if (beat === 'listen') bones.head.rotateX(-.1 * Math.max(0, Math.sin((t - now.travel) * 5)) * meet)
    bones.torso.rotateX(.015 * Math.sin(time * 1.6) + (.13 * lift - .08 * stroke) * chopHere)
    bones.torso.rotateY(-.14 * lift)
    bones.head.rotateX(-.1 * lift * chopHere)
    // The table is behind their right shoulder: the trunk comes round to talk.
    bones.torso.rotateY(-.5 * meet)
    model.updateMatrixWorld(true)
    if (meet && mates[1].head) lookAt(self, mates[1].head.getWorldPosition(way), meet)
    self.shape('L', beat === 'wipe' ? 'wrapThick' : beat === 'brow' ? 'flatCarry' : 'rest')
    self.update(time, dt, beat === 'listen' ? .8 * ease((t - 1.4) / .6) : 0)
    talk(beat === 'call' ? ease((t - now.travel * .6) / .3) * ease((3.6 - t) / .3) : 0, time)
    // The blade points ahead over the block, hangs while they stand, and lies across to be wiped.
    way.set(.05, -.55, -.83)
    if (chopHere) way.lerp(v(-.1 + .1 * lift, -.12 + 1.15 * lift, -1 + .45 * lift), chopHere)
    if (beat === 'sweep') way.lerp(v(0, -.05, -1), ease(t / .8))
    if (wiping) way.lerp(v(-.85, .1, -.5), wiping)
    way.normalize()
    model.updateMatrixWorld(true)
    grasp(way, grip)
    point(blade, way)
    blade.position.copy(grip).sub(palm.set(-.15, .012, -.02).applyQuaternion(blade.quaternion))
    // The slab shortens from the blade's end and the pieces gather there until swept into the tray.
    slab.scale.x = (end - left) / length
    slab.position.set((left + end) / 2, .631, -.49)
    // Keep clear of the chopping edge as the slab shortens. Settle again after the lift.
    const held = t - now.travel
    const pat = beat === 'turn' ? ease((held - .85) / .35) * ease((now.hold - held) / .3) : 0
    steady(Math.min(left + .06, slab.position.x), slab.position.y + slabTop, slab.position.z, pat || chopHere * ease((now.hold - held) / .3))
    const before = Math.floor(struck(swept.start)), cleared = clock >= swept.start + swept.travel + .2
    pieces.forEach((piece, i) => {
      // One piece for every other strike.
      const born = i * 2 + 1, early = born <= before, shown = born <= done
      piece.visible = shown
      const lie = v(end + .04 + (i % 4) * .028, (i < 8 ? .631 : .665), -.53 + (i % 3) * .05)
      if (early) lie.x = left + length - (length - least) * born / total + .03 + (i % 3) * .02
      piece.position.copy(lie)
      if (now.beat.startsWith('chop')) piece.position.y += .014 * stroke * (i % 3)
      piece.rotation.y = .5 * Math.sin(i * 5)
      if (early && cleared) {
        const home = v(.36 + .07 * Math.cos(i * 2.4) * Math.sqrt(i / 7), .577 + .012 * (i % 4), -.4 + .07 * Math.sin(i * 2.4) * Math.sqrt(i / 7))
        // Each rides in front of the blade to the edge of the block, then drops into the tray.
        const ahead = Math.max(lie.x, end + .03 + (.27 - end) * push + (i % 3) * .018)
        const off = beat === 'sweep' ? ease((ahead - .17) / .13) : 1
        if (beat === 'sweep') piece.position.x = ahead
        piece.position.lerp(home, off)
        piece.position.y += .03 * Math.sin(Math.PI * off)
      }
    })
    rag.visible = beat === 'wipe' && wiping > .3
    if (rag.visible) rag.position.copy(blade.position).addScaledVector(way, -.08 + .14 * stroke)
  }
  return { group, self, update }
}

function boningKnife() {
  const g = new T.Group()
  const steel = new T.Mesh(new T.BoxGeometry(.15, .002, .022), solid('#b9bcbd', .28, .85))
  steel.position.x = .12
  const grip = new T.Mesh(new T.CylinderGeometry(.012, .013, .095, 10).rotateZ(Math.PI / 2), solid('#3b2414', .55))
  g.add(steel, grip)
  return g
}

function trimmer(parent: T.Object3D, at: [number, number], yaw: number, mates: [Mate, Mate]) {
  const { self, group, motion, talk } = worker(parent, 'porter',
    { vest: 'shorts', stringVest: true, boots: true, face: 'butcher-trimmer', top: '#d6d2c6', bottom: '#7d7a6c' }, trimming as Clip, trimmingPlan, at, yaw)
  const { bones, model } = self
  mates[1].head = bones.head
  // The table top is at .75.
  const knife = boningKnife()
  const grasp = knifeGrip(self, .013), steady = steadyCut(self)
  const twine = solid('#d8d0b4', .9)
  const loop = new T.TorusGeometry(1, .07, 5, 24).rotateY(Math.PI / 2)
  const cut = () => {
    const g = new T.Group(), meat = slice(.21, .085, .055, 4.1)
    const ties = [-.066, -.022, .022, .066].map(x => {
      const tie = new T.Mesh(loop, twine)
      tie.position.x = x
      tie.scale.set(.046, .032, .046)
      g.add(tie)
      return tie
    })
    // A cut's origin is its underside; the group turns about its middle.
    meat.position.y = -.027
    g.add(meat)
    return { g, meat, ties }
  }
  const work = cut(), tied = cut()
  const height = cutHeight(work.meat)
  const trimmings = Array.from({ length: 8 }, (_, i) => slice(.035, .014, .008, i * 2.9))
  model.add(knife, work.g, tied.g, ...trimmings)
  const way = new T.Vector3(), grip = new T.Vector3(), palm = new T.Vector3()
  const L = new T.Vector3(), R = new T.Vector3()
  const spot = v(0, .778, -.46), aside = v(-.36, .778, -.44), spare = v(.06, .778, -.73), rest = v(.24, .757, -.38)
  const step = (name: string) => trimming.beats.find(b => b.name === name)!
  const laid = step('lay'), tie = step('tie'), fresh = step('trim3')

  function update(time: number, dt: number) {
    const clock = time % round
    let knot = 0, draw = 0, lifted = 0, place = 0, stroke = 0
    const now = motion.apply(clock, (now, l, r) => {
      const t = now.t, held = t - now.travel, busy = ease(held / .4) * ease((now.hold - held) / .4)
      if (now.beat.startsWith('trim')) {
        // Long drawing strokes along the top of the cut, the other hand steadying it.
        draw = busy
        const u = (Math.max(0, held) / .9) % 1, back = u < .65 ? ease(u / .65) : 1 - ease((u - .65) / .35)
        r.lerp(palm.set(.13 - .07 * back + .02 * Math.sin(held * .7), .92 - .1 * Math.sin(Math.PI * Math.min(1, u / .65)), -.26 - .24 * back), busy)
        l.lerp(palm.set(-.11, .83, -.45), busy)
        stroke = back * busy
      }
      if (now.beat === 'flip') {
        const up = Math.sin(Math.PI * ease(held / 1.6)) * busy
        l.y += .08 * up
        r.y += .08 * up
      }
      if (now.beat === 'tie' && held > 0) {
        // The twine hand goes round and round the cut while the other holds its end, working along it.
        knot = held / now.hold
        const along = -.066 + .132 * ease(knot * 1.05), turn = held * 6.5
        r.lerp(palm.set(along + .035, .83 + .065 * Math.sin(turn), -.45 + .085 * Math.cos(turn)), busy)
        l.lerp(palm.set(along - .1, .815, -.45), busy)
      }
      if (now.beat === 'show') {
        lifted = ease(t / now.travel)
        for (const hand of [l, r]) hand.y += .02 * Math.sin(held * 2.2) * busy
      }
      if (now.beat === 'lay') place = ease(t / now.travel)
      if (now.beat === 'reply') r.y += .05 * Math.sin(held * 4.6) * busy, l.y += .03 * Math.sin(held * 3.1) * busy
      if (now.beat === 'brow') r.x -= .14 * Math.sin(held * 3.6) * busy, r.y -= .08 * ease((held - .9) / .6) * busy
      if (now.beat === 'trim3') {
        // Draw the next one up to them.
        const reach = ease(held / .5) * ease((1.9 - held) / .7)
        l.lerp(palm.set(-.02, .81, -.62 + .17 * ease((held - .7) / .8)), reach)
      }
    })
    const beat = now.beat, t = now.t
    const meet = beat === 'hear' || beat === 'reply' ? ease(t / now.travel) : 0
    if (beat === 'hear') bones.head.rotateX(-.1 * Math.max(0, Math.sin((t - now.travel) * 4.3)) * meet)
    bones.torso.rotateX(.015 * Math.sin(time * 1.4 + 2) - .07 * stroke)
    bones.torso.rotateY(.1 * stroke)
    model.updateMatrixWorld(true)
    if (meet && mates[0].head) lookAt(self, mates[0].head.getWorldPosition(way), meet)
    const armed = clock < tie.start + .4 || clock >= fresh.start + 2.4
    if (!armed) self.shape('R', beat === 'tie' ? 'pinch' : beat === 'show' || beat === 'lay' ? 'bowl' : 'rest')
    self.shape('L', beat === 'tie' ? 'pinch' : beat === 'show' || beat === 'lay' ? 'bowl' : 'rest')
    self.update(time, dt, beat === 'hear' ? .5 : 0)
    talk(beat === 'reply' ? ease((t - now.travel * .5) / .3) * ease((3.2 - t) / .3) : 0, time)
    model.updateMatrixWorld(true)
    if (armed) {
      way.set(-.45, -.35, -.82)
      if (draw) way.lerp(v(-.75, -.45, -.45), draw)
      way.normalize()
      grasp(way, grip)
      point(knife, way)
      knife.position.copy(grip)
    } else {
      knife.position.copy(rest)
      knife.rotation.set(0, 2, 0)
    }
    // The palms in the model's space, a little past the wrists.
    for (const [side, out] of [['L', L], ['R', R]] as const) {
      model.worldToLocal(bones[`grip${side}`].getWorldPosition(out))
    }
    // The cut in hand: at the work spot, rolled over, lifted between the palms, then laid by.
    const gone = clock >= laid.start + laid.travel + .1
    const roll = step('flip'), turned = ease((clock - roll.start - roll.travel - .3) / 1) * Math.PI
    const at = work.g.position.copy(spot)
    at.y += .07 * Math.sin(turned)
    const carry = v(0, 0, 0).addVectors(L, R).multiplyScalar(.5)
    carry.y -= .02
    at.lerp(carry, lifted)
    if (place) at.copy(carry).lerp(aside, place)
    work.g.rotation.set(turned, 0, 0)
    if (gone) {
      // The next one comes up from further back on the table.
      const pulled = ease((clock - fresh.start - fresh.travel - .7) / .8)
      at.copy(spare).lerp(spot, pulled)
      work.g.rotation.set(0, 0, 0)
    }
    // Follow the cut through the turn, including the new underside after it lands.
    const held = t - now.travel
    const flip = beat === 'flip' ? ease(t / now.travel) * ease((now.hold - held) / .35) : 0
    const press = beat === 'trim3' ? draw * ease((held - 1.5) / .4) : draw || flip
    if (press) steady(at.x - .055, at.y + height(work.g.rotation.x), at.z, press)
    const wound = gone ? 0 : clock < tie.start ? 0 : clock >= tie.start + tie.travel + tie.hold ? 4 : Math.floor(knot * 4.4)
    work.ties.forEach((ring, i) => ring.visible = i < wound)
    // The one tied last time round lies by until this one takes its place.
    tied.g.visible = gone || clock < laid.start + .4
    tied.g.position.copy(aside)
    if (!gone) tied.g.position.x -= .02, tied.g.position.z -= .1 * ease((clock - step('show').start) / 1.4)
    const strips = step('trim'), per = (strips.hold + step('trim2').hold) / trimmings.length
    trimmings.forEach((bit, i) => {
      bit.visible = clock > strips.start + strips.travel + i * per
      bit.position.set(.17 + .05 * Math.sin(i * 2.4), .754 + .004 * (i % 3), -.54 + .04 * Math.cos(i * 1.7))
      bit.rotation.y = i * 2.1
    })
  }
  return { group, self, update }
}

// Put both to work: the one at the block turned towards the door, the one at the table facing -x.
export function butchers(g: T.Group, block: [number, number], table: [number, number], said: (id: string) => void) {
  const mates: [Mate, Mate] = [{}, {}]
  for (const [make, at, yaw, id, name] of [
    [chopper, [block[0] - .35, block[1] + .36], -Math.PI / 4, 'shop-butcher-chopper', 'clerk'],
    [trimmer, [table[0] + .63, table[1]], Math.PI / 2, 'shop-butcher-trimmer', 'porter'],
  ] as const) {
    const man = make(g, [at[0], at[1]], yaw, mates)
    let listening = false, attention = 0
    const eye = new T.Vector3()
    // The game's loop drives these with the other tradesmen; they look up when someone comes near.
    const update = (time: number, dt: number, watcher: T.Vector3) => {
      man.update(time, dt)
      man.self.model.worldToLocal(eye.copy(watcher))
      const near = listening || eye.x ** 2 + eye.z ** 2 < 2.2 ** 2 && eye.z < .3
      attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
      if (attention > .01) {
        man.self.model.updateMatrixWorld(true)
        lookAt(man.self, watcher, attention)
      }
    }
    update(0, .5, new T.Vector3(0, 0, -100))
    crew.push({ name, model: man.group, person: man.self, update, attend: (on: boolean) => { listening = on } })
    said(id)
  }
}
