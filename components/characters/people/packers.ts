// The people of the packing shop. Two women at the table take clear bags, fill them by the handful from the
// trays, shake them down, fold the printed card over and stand them in a row, turning to talk. A man squats to
// lift sacks on to a crate, ties each neck and puts them back. Two men talk and pass a delivery slip by the
// ladder; then one climbs to see to the hung bundle while the other holds it.
import * as T from 'three'
import { living } from '../room-people/live'
import { HAND_SHAPES, mixShapes, rod as bar, type HandShape } from '.'
import { fingerPlay, idle, mirrored, pinchOf } from './finger-play'
import { holdOf, palmOf } from './pose'
import { rod } from '../room-people/seated'
import { canvasMap } from '../../../materials/canvas-map'
import type { Clip } from './clip'
import type { PersonName } from '.'
import type { Side } from './skeleton'
import { free, gripAt, lay, track, type Grip } from './hand-track'
import packA from './pack-a-motion.json'
import packB from './pack-b-motion.json'
import ladderA from './ladder-a-motion.json'
import ladderB from './ladder-b-motion.json'
import stoop from './stoop-motion.json'
import stoopPlan from './stoop-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
// Creased cellophane: sharp pale and dark folds, which also give the film its relief.
const creases = canvasMap(128, 128, c => {
  c.fillStyle = '#d8d8d8'
  c.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 90; i++) {
    const x = (i * 47) % 128, y = (i * 83 + (i % 5) * 13) % 128
    c.fillStyle = i % 2 ? '#ffffff70' : '#6a686450'
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + (i * 29) % 31 - 15, y + 8 + (i * 17) % 23)
    c.lineTo(x + (i * 11) % 13 - 6, y + 6)
    c.fill()
  }
})
// The fruit packed close: wrinkled pieces, dark between them.
const pieces = canvasMap(128, 128, c => {
  c.fillStyle = '#3a1208'
  c.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 150; i++) {
    const x = (i * 53 + (i % 7) * 5) % 128, y = (i * 31 + (i % 11) * 9) % 128
    c.fillStyle = ['#8a3a20', '#6a2410', '#a04a22', '#52190b'][i % 4]
    c.beginPath()
    c.ellipse(x, y, 7 + i % 4, 5 + i % 3, i, 0, 7)
    c.fill()
    c.fillStyle = '#ffd8a840'
    c.fillRect(x - 3, y - 3, 3, 2)
  }
})
// The header card: cream stock with a ruled edge and handling grime; its band carries the trade's word.
function printed(w: number, h: number, ground: string, ink: string, text: string) {
  return canvasMap(w, h, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, w, h)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.strokeRect(5, 5, w - 10, h - 10)
    c.fillStyle = ink
    c.font = `bold ${Math.round(h * .55)}px "KaiTi","Microsoft JhengHei",serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, w / 2, h / 2)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 2 ? '#4a341828' : '#fff6e030'
      c.fillRect((i * 71) % w, (i * 37 + i % 9) % h, 1 + i % 5, 1 + i % 2)
    }
  })
}
const film = new T.MeshStandardMaterial({ color: '#e4ddd2', map: creases, bumpMap: creases, bumpScale: .8, roughness: .2, transparent: true, opacity: .5, depthWrite: false })
const filled = new T.MeshStandardMaterial({ map: pieces, bumpMap: pieces, bumpScale: 2.5, roughness: .4 })
const card = new T.MeshStandardMaterial({ map: printed(256, 112, '#f2e6c4', '#8f1f16', ''), roughness: .85 })
const print = new T.MeshStandardMaterial({ map: printed(256, 40, '#8f1f16', '#f2e2ac', '\u{6dbc}\u{679c}'), roughness: .8 })
const seatWood = new T.MeshStandardMaterial({ color: '#6a4a2c', roughness: .85 })

type Living = ReturnType<typeof living>

// Breathe, move the mouth while talking, close the hands and pose. breathe comes before the hands are laid, so
// that the chest's rise does not carry them off what they hold.
const breathe = ({ self }: Living, time: number, laugh = 0) => self.bones.torso.rotateX(.016 * Math.sin(time * 1.4) + .07 * laugh * Math.sin(time * 12))
function settle({ self, face }: Living, time: number, dt: number, left: number, right: number, speaking: boolean, laugh = 0) {
  self.close('L', left)
  self.close('R', right)
  self.update(time, dt, laugh)
  face({ aa: .45 * Math.max(laugh, speaking ? Math.max(0, Math.sin(time * 9) * Math.sin(time * 2.3 + 1)) : 0) })
}

// A woolly sleeve over one arm, carried on its bones: the shared woman wears a sleeveless top.
export function sleeves({ self }: Living, color: string, short = false) {
  const wool = new T.MeshStandardMaterial({ color, roughness: .95 }), { bones } = self
  const down = new T.Vector3(0, -1, 0)
  for (const side of ['L', 'R'] as const) {
    const parts = [[bones[`arm${side}`], bones[`elbow${side}`], .058, .047], [bones[`elbow${side}`], bones[`hand${side}`], .047, .033]]
    for (const [bone, next, top, end] of parts.slice(0, short ? 1 : 2) as [T.Bone, T.Bone, number, number][]) {
      const length = next.position.length()
      const tube = new T.Mesh(new T.CylinderGeometry(top, end, length, 12, 1, true), wool)
      tube.position.copy(next.position).multiplyScalar(.5)
      tube.quaternion.setFromUnitVectors(down, next.position.clone().normalize())
      const joint = new T.Mesh(new T.SphereGeometry(top, 12, 8), wool)
      bone.add(tube, joint)
    }
  }
}


// A place as the women's plans name it: to their right, up, and ahead of them.
const P = (r: number, y: number, f: number) => v(-r, y, f)
const BAG = { wide: .074, high: .11, deep: .036 }

// A soft clear pouch: full below, drawn flat towards the mouth.
function pouchShape(wide: number, high: number, deep: number) {
  const shape = new T.BoxGeometry(wide, high, deep, 8, 10, 6), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), u = 2 * x / wide, k = y / high + .5
    const belly = (1 - .25 * u * u) * (k < .8 ? 1 - .18 * (1 - k / .8) ** 3 : 1 - .85 * ((k - .8) / .2))
    at.setXYZ(i, x * (1 - .07 * (1 - Math.sin(Math.PI * Math.min(1, k * 1.2)))), y, z * belly)
  }
  shape.computeVertexNormals()
  return shape
}
const bagShape = pouchShape(BAG.wide, BAG.high, BAG.deep), grainShape = pouchShape(BAG.wide - .012, .08, BAG.deep - .012)
const piece = new T.IcosahedronGeometry(.011, 0)

// One bag, its foot at y = -high/2: the film, the fruit inside and the card folded over its mouth.
function sweetPacket() {
  const g = new T.Group(), skin = new T.Mesh(bagShape, film), grain = new T.Mesh(grainShape, filled)
  const lumps = new T.InstancedMesh(piece, filled, 14), lump = new T.Object3D()
  for (let i = 0; i < 14; i++) {
    lump.position.set(-.024 + .016 * (i % 4) + .004 * Math.sin(i * 5), -.042 + .017 * Math.floor(i / 4), (i % 2 ? 1 : -1) * .008)
    lump.rotation.set(i, i * 2.1, i * .7)
    lump.updateMatrix()
    lumps.setMatrixAt(i, lump.matrix)
  }
  // The printed card, hinged at the mouth: two faces that close on it.
  const header = new T.Group()
  for (const side of [-1, 1]) {
    const flap = new T.Group(), face = new T.Mesh(new T.BoxGeometry(BAG.wide + .006, .032, .0016), card)
    const band = new T.Mesh(new T.BoxGeometry(BAG.wide + .002, .011, .0008), print)
    face.position.y = -.016
    band.position.set(0, -.016, side * .0013)
    flap.add(face, band)
    flap.userData.side = side
    header.add(flap)
  }
  header.position.y = BAG.high / 2 + .012
  g.add(skin, grain, lumps, header)
  // fill 0..1 raises the fruit; shut 0..1 folds the card down over the mouth.
  const set = (fill: number, shut: number) => {
    grain.visible = fill > .01
    grain.scale.y = Math.max(.05, fill)
    grain.position.y = -.049 + .04 * grain.scale.y
    lumps.count = Math.round(fill * 14)
    header.visible = shut > 0
    // Flat above the mouth as it is picked up, then each face swung down.
    for (const flap of header.children) flap.rotation.x = -flap.userData.side * (Math.PI - .16) * (1 - ease(shut)) - flap.userData.side * .16
  }
  return { g, set }
}

type Pack = { clip: Clip, hold: Side, gx: number, tray: [number, number], row: [number, number][], basket: [number, number], rest: [number, number][], stack: [number, number] }

export function packer(clothes: { top: string, bottom: string, face?: string }, plan: Pack, short = false) {
  const { clip, hold } = plan, person = living('mum', clothes, clip), { g, self, motion, run } = person
  sleeves(person, clothes.top, short)
  const seat = new T.Group()
  const top = new T.Mesh(new T.BoxGeometry(.28, .05, .24), seatWood)
  top.position.set(0, .4, 0)
  seat.add(top)
  for (const x of [-.11, .11]) for (const z of [-.09, .09]) {
    const leg = new T.Mesh(new T.CylinderGeometry(.016, .02, .39, 6), seatWood)
    leg.position.set(x, .19, z)
    seat.add(leg)
  }
  const s = hold === 'L' ? -1 : 1, scoop: Side = hold === 'L' ? 'R' : 'L', gather: Side = hold === 'L' ? 'R' : 'L', gq = gather === 'L' ? -1 : 1
  const duration = clip.frames.length / clip.fps
  const work = { r: plan.gx + s * .1, y: .862, f: .3 }, stack = { r: plan.stack[0], f: plan.stack[1] }
  const keys: Record<Side, Grip[]> = { L: [], R: [] }
  const key = (side: Side, t: number, at: Grip['at'], fingers: T.Vector3, palm: T.Vector3, curl: number, arc = 0, flare?: number) => keys[side].push({ t, w: 1, at, fingers, palm, curl, arc, flare })
  // On the side wall of a bag, q = -1 its left and +1 its right, fingers round behind and the thumb up.
  const wall = (side: Side, t: number, r: number, y: number, f: number, curl = .48, arc = 0) => {
    const q = side === 'L' ? -1 : 1
    key(side, t, P(r + q * (BAG.wide / 2 + .002), y, f), P(-q * .3, -.15, 1), P(-q, 0, 0), curl, arc)
  }
  // The end of a bag's mouth, pinched from above.
  const lip = (side: Side, t: number, r: number, y: number, f: number, curl = .72) => {
    const q = side === 'L' ? -1 : 1
    key(side, t, P(r + q * .032, y + BAG.high / 2 + .006, f), P(-q * .55, -.5, .65), P(-q * .6, -.8, 0), curl)
  }
  // Resting on the table's edge.
  const table = (side: Side, t: number, curl = .28) => {
    const q = side === 'L' ? -1 : 1
    key(side, t, P(plan.rest[side === 'L' ? 0 : 1][0], .742, plan.rest[side === 'L' ? 0 : 1][1]), P(-q * .4, .04, 1), P(0, -1, 0), curl)
  }
  const loose = (side: Side, t: number) => keys[side].push(free(t))

  // Where each bag is: [time, right, up, ahead, how far it stands open].
  const bags: { keys: number[][], shut: number, set: number, taken: number, dropped: number, pours: number[] }[] = []
  let bag: (typeof bags)[number] | undefined
  const goes = (t: number, r: number, y: number, f: number, open = 1) => bag!.keys.push([t, r, y, f, open])
  const scoops: { grab: number, over: number, fallen: number }[] = []
  let gathered = Infinity, dropped = Infinity
  for (const beat of clip.beats) {
    const { name, start, travel, hold: held } = beat, at = start + travel, end = at + held
    if (name === 'take') {
      bag = { keys: [], shut: Infinity, set: Infinity, taken: end, dropped: Infinity, pours: [] }
      bags.push(bag)
      const flat = P(stack.r + s * .03, .732, stack.f - .035)
      key(hold, start + travel * .9, flat.clone().add(v(0, .012, 0)), P(0, -.55, 1), P(0, -1, 0), .15, .04)
      key(hold, end, flat, P(0, -.55, 1), P(0, -1, 0), .7)
      key(scoop, at, P(-s * .09, .82, .28), P(s * .3, -.4, 1), P(0, -1, 0), .25)
      goes(end, stack.r, .73, stack.f, 0)
    } else if (name === 'open') {
      wall(hold, at, work.r, work.y, work.f, .5, .05)
      wall(hold, end, work.r, work.y, work.f)
      lip(scoop, at, work.r - s * .012, work.y, work.f - .004, .75)
      lip(scoop, at + held * .7, work.r - s * .012, work.y + .006, work.f - .02, .75)
      goes(at, work.r, work.y, work.f)
      goes(end, work.r, work.y, work.f)
    } else if (name === 'scoop') {
      const n = bag!.pours.length, r = plan.tray[0] + .022 * (n - 1), f = plan.tray[1] + .014 * ((n * 2) % 3 - 1)
      const fingers = P(s * .1, -.8, .55), palm = P(0, -.55, -.8)
      key(scoop, at, P(r, .822, f - .02), fingers, palm, .12, .07)
      key(scoop, at + held * .45, P(r, .803, f), fingers, palm, .2)
      key(scoop, end, P(r, .806, f - .012), fingers, palm, .85)
      wall(hold, at, work.r, work.y, work.f)
      scoops.push({ grab: end, over: 0, fallen: 0 })
    } else if (name === 'pour') {
      const mouth = P(work.r - s * .045, work.y + .125, work.f - .01), fingers = P(s * .6, -.72, .3), palm = P(s * .5, -.3, -.8)
      key(scoop, at, mouth, fingers, palm, .85, .08)
      key(scoop, at + held * .35, mouth.clone().add(v(0, -.008, 0)), fingers, palm, .8)
      key(scoop, end, mouth.clone().add(v(0, -.004, 0)), fingers, palm, .08)
      wall(hold, at, work.r, work.y, work.f)
      wall(hold, end, work.r, work.y - .004, work.f)
      const scoop_ = scoops[scoops.length - 1]
      scoop_.over = at + held * .35
      scoop_.fallen = end + .12
      bag!.pours.push(scoop_.fallen)
    } else if (name === 'shake') {
      // Both hands to the sides, then three short drops to settle the fruit.
      goes(start, work.r, work.y, work.f)
      goes(at, work.r, work.y + .035, work.f)
      for (const side of ['L', 'R'] as const) wall(side, at, work.r, work.y + .035, work.f, .5)
      for (let i = 0; i < 6; i++) {
        const t = at + (i + 1) * held / 6.5, y = work.y + (i % 2 ? .035 : .002)
        goes(t, work.r, y, work.f)
        for (const side of ['L', 'R'] as const) wall(side, t, work.r, y, work.f, i % 2 ? .48 : .55)
      }
    } else if (name === 'fold') {
      goes(at, work.r, work.y, work.f)
      goes(end, work.r, work.y, work.f)
      bag!.shut = at
      // Pinch both ends of the card, press it down, then run the fingers out along it from the middle.
      for (const side of ['L', 'R'] as const) {
        lip(side, at, work.r, work.y + .034, work.f, .25)
        lip(side, at + held * .28, work.r, work.y + .012, work.f, .75)
        lip(side, at + held * .5, work.r, work.y + .006, work.f, .9)
        const q = side === 'L' ? -1 : 1, middle = P(work.r + q * .01, work.y + BAG.high / 2 + .012, work.f)
        key(side, at + held * .68, middle, P(-q * .55, -.5, .65), P(-q * .6, -.8, 0), .8)
        lip(side, end, work.r, work.y + .004, work.f, .85)
      }
    } else if (name === 'show') {
      goes(at, work.r, work.y + .07, work.f)
      goes(end, work.r, work.y + .075, work.f - .008)
      for (const side of ['L', 'R'] as const) wall(side, at, work.r, work.y + .07, work.f), wall(side, end, work.r, work.y + .075, work.f - .008)
    } else if (name === 'place') {
      const [r, f] = plan.row[bags.length - 1]
      // The right hand always takes it over: from the left one where that was holding it.
      wall('R', start + travel * .3, work.r, work.y + .07, work.f, .55)
      if (hold === 'L') {
        wall('L', start + travel * .3, work.r, work.y + .07, work.f)
        table('L', at)
      } else table('L', at - .1)
      goes(start + travel * .38, work.r, work.y + .072, work.f)
      goes(start + travel * .72, (work.r + r) / 2, .86, (work.f + f) / 2)
      goes(at, r, .778, f)
      wall('R', start + travel * .72, (work.r + r) / 2, .87, (work.f + f) / 2, .55)
      wall('R', at, r, .786, f, .55)
      key('R', end, P(r + .075, .795, f - .01), P(-.3, -.2, 1), P(-1, 0, 0), .15)
      bag!.set = at
    } else if (name === 'home') {
      table(hold, at, .25)
      table(scoop, at, .25)
    } else if (name === 'look') {
      table('L', at)
      table('R', at)
    } else if (name.startsWith('talk')) {
      // One hand speaks, as the clip has it; the other stays on the table.
      const talking = name.slice(-1) as Side
      loose(talking, at)
      loose(talking, end)
      table(talking === 'L' ? 'R' : 'L', at)
      table(talking === 'L' ? 'R' : 'L', end)
    } else if (name === 'hear') {
      for (const side of ['L', 'R'] as const) table(side, at), table(side, end, .4)
    } else if (name === 'end') {
      for (const side of ['L', 'R'] as const) loose(side, at)
    } else if (name === 'lift' || name === 'back' || name === 'ease') {
      for (const side of ['L', 'R'] as const) loose(side, at), loose(side, end)
    } else if (name === 'brow') {
      // The back of the wrist drawn across the forehead.
      const across = start < clip.beats.find(x => x.name === 'brow')!.start + .1 ? .07 : -.075
      key('R', at, () => g.worldToLocal(self.bones.head.localToWorld(v(across, .14, -.14))), P(-1, .25, -.1), P(0, -.1, 1), .3, 0, 1.3)
      key('R', end, () => g.worldToLocal(self.bones.head.localToWorld(v(across - .02, .14, -.14))), P(-1, .3, -.1), P(0, -.1, 1), .3, 0, 1.3)
      loose('L', at)
    } else if (name === 'gather') {
      const [r, f] = plan.row[1]
      key(gather, at, P(r, .9, f - .025), P(-gq * .1, -.75, .65), P(0, -.65, -.75), .1, .06)
      key(gather, at + held * .4, P(r, .868, f - .02), P(-gq * .1, -.75, .65), P(0, -.65, -.75), .3)
      key(gather, end, P(r, .87, f - .02), P(-gq * .1, -.75, .65), P(0, -.65, -.75), .85)
      table(gather === 'L' ? 'R' : 'L', at)
      gathered = end
    } else if (name === 'swing') {
      key(gather, end, P(plan.basket[0] * .85, .68, plan.basket[1] + .1), P(gq * .3, -.85, .3), P(-gq * .2, -.4, -.9), .85, .1, 1.3)
      table(gather === 'L' ? 'R' : 'L', end)
    } else if (name === 'drop') {
      const over = P(plan.basket[0], .5, plan.basket[1])
      key(gather, at, over, P(gq * .5, -.85, .1), P(-gq * .6, -.5, -.6), .85, 0, 2)
      key(gather, at + held * .5, over, P(gq * .5, -.85, .1), P(-gq * .6, -.5, -.6), .08, 0, 2)
      table(gather === 'L' ? 'R' : 'L', end)
      dropped = at + held * .3
    }
  }
  const hands = { L: track(keys.L, duration), R: track(keys.R, duration) }

  // A place in the loop along a list of [time, ...values], eased from one to the next.
  const along = (list: number[][], t: number) => {
    let i = 0
    while (i < list.length - 2 && t >= list[i + 1][0]) i++
    const a = list[i], b = list[Math.min(i + 1, list.length - 1)]
    const k = Math.min(1, Math.max(0, (t - a[0]) / Math.max(.01, b[0] - a[0])))
    const e = k * k * k * (k * (k * 6 - 15) + 10)
    return a.map((x, j) => x + (b[j] - x) * e)
  }
  const made = bags.map(() => sweetPacket())
  const empties = Array.from({ length: 5 }, (_, i) => {
    const sheet = new T.Mesh(new T.BoxGeometry(BAG.wide, .0016, BAG.high), film)
    sheet.position.copy(P(stack.r + .002 * Math.sin(i * 7), .7235 + i * .0026, stack.f + .002 * Math.cos(i * 4)))
    sheet.rotation.y = .04 * Math.sin(i * 3)
    return sheet
  })
  const handful = Array.from({ length: 5 }, () => new T.Mesh(piece, filled))
  g.add(seat, ...made.map(x => x.g), ...empties, ...handful)
  const tips = new T.Vector3(), into = new T.Vector3(), gripped = new T.Vector3()

  run((time, dt) => {
    const now = motion.apply(time), clock = time % duration
    breathe(person, time)
    const L = hands.L(clock), R = hands.R(clock)
    lay(self.bones, 'L', L, g)
    lay(self.bones, 'R', R, g)
    const speaking = now.beat.startsWith('talk')
    settle(person, time, dt, L.w > 0 ? L.curl : .15, R.w > 0 ? R.curl : .15, speaking)
    g.updateMatrixWorld(true)
    bags.forEach((bag, i) => {
      const { g: mesh, set } = made[i]
      mesh.visible = clock >= bag.taken && clock < dropped + .5
      if (!mesh.visible) return
      const [, r, y, f, open] = along(bag.keys, clock)
      mesh.position.copy(P(r, y, f))
      // Taken up flat off the pile, it swings upright and opens.
      mesh.rotation.set((1 - open) * -Math.PI / 2, 0, 0)
      mesh.scale.set(1, 1, .15 + .85 * ease(open))
      const fill = bag.pours.reduce((n, t) => n + ease((clock - t + .18) / .3) / 3, 0)
      set(fill, clock < bag.shut ? 0 : Math.min(1, (clock - bag.shut) / .8 + .02))
      if (clock > gathered) {
        // The three go together in one hand, then fall into the basket.
        gripAt(self.bones, gather, g, gripped)
        const carried = ease((clock - gathered) / .35)
        into.copy(gripped).add(v((i - 1) * .012, -.065, (i - 1) * .03))
        mesh.position.lerp(into, carried)
        if (clock > dropped) {
          const fall = Math.min(1, (clock - dropped) / .28)
          mesh.position.lerp(into.copy(P(plan.basket[0] + (i - 1) * .02, .275 + .012 * i, plan.basket[1] + (i - 1) * .025)), fall * fall)
          mesh.rotation.z = (i - 1) * .5 * fall
        }
      }
    })
    // A handful between the fingers from the tray to the mouth, then dropping in.
    const now_ = scoops.find(x => clock >= x.grab - .12 && clock < x.fallen + .1)
    if (now_) self.bones[`hand${scoop}`].localToWorld(tips.set((scoop === 'L' ? 1 : -1) * .024, -.118, .01)), g.worldToLocal(tips)
    handful.forEach((bit, k) => {
      const fall = now_ ? (clock - now_.over - .035 * k) / .26 : 2
      bit.visible = !!now_ && fall < 1
      if (!bit.visible) return
      bit.position.copy(tips).add(into.set(.012 * Math.cos(k * 2.4), .006 * (k % 3) - .006, .012 * Math.sin(k * 2.4)))
      const bag = bags.find(x => x.pours.includes(now_!.fallen))!
      const [, r, y, f] = along(bag.keys, clock)
      if (fall > 0) bit.position.lerp(into.copy(P(r + .006 * Math.cos(k * 2), y - .02, f)), fall * fall)
    })
    empties[4].visible = clock < bags[0].taken || clock > dropped
    empties[3].visible = clock < bags[1].taken || clock > dropped
    empties[2].visible = clock < bags[2].taken || clock > dropped
  })
  return g
}

export const packs: Record<'a' | 'b', Pack> = {
  a: { clip: packA as Clip, hold: 'L', gx: 0, tray: [.04, .39], row: [[.175, .43], [.147, .5], [.12, .565]], basket: [.36, .12], rest: [[-.19, .22], [.165, .335]], stack: [-.22, .27] },
  b: { clip: packB as Clip, hold: 'R', gx: -.04, tray: [-.1, .39], row: [[.087, .4], [.083, .465], [.079, .53]], basket: [-.36, .12], rest: [[-.25, .25], [.13, .245]], stack: [.3, .29] },
}

// The heights of the two hands on the rails while the younger man is at the ladder [left, right].
const CLIMB: Record<string, [number, number]> = {
  mount: [1.2, 1.12], shift: [1.3, 1.12], step1: [1.3, 1.22], push1: [1.42, 1.32], step2: [1.42, 1.32], step3: [1.42, 1.36], push2: [1.45, 1.4],
  reach: [1.45, 1.4], feel: [1.45, 1.4], hail: [1.45, 1.4], leave: [1.42, 1.36], down1: [1.42, 1.3], down2: [1.35, 1.2], down3: [1.2, 1.12], release: [1.2, 1.12],
}

function talker(who: PersonName, top: string, clip: Clip, side: 'L' | 'R', face: string) {
  const person = living(who, { top, bottom: '#23211e', face }, clip), { g, self, motion, run } = person
  // Hands on the ladder: the clip brings the body, these put each grip on a rail or the bundle.
  const keys: Record<Side, Grip[]> = { L: [], R: [] }
  const duration = clip.frames.length / clip.fps
  // In the shop's own metres. A rail leans from x -.98 at the floor to -1.38 at 2.2 up.
  const rail = (y: number) => -.98 - .4 * y / 2.2
  const beats = clip.beats
  for (const side of ['L', 'R'] as const) {
    let last: number[] | undefined
    beats.forEach(beat => {
      const at = beat.start + beat.travel, end = at + beat.hold
      let grip: number[] | undefined
      if (who === 'porter') {
        const heights = CLIMB[beat.name]
        // Facing the ladder, the left hand takes the rail at z -2.55 and the right the one at -2.95.
        if (heights) grip = [rail(heights[side === 'L' ? 0 : 1]), heights[side === 'L' ? 0 : 1], side === 'L' ? -2.55 : -2.95]
        if (side === 'L' && (beat.name === 'reach' || beat.name === 'feel')) grip = [-.958, 1.6, -2.635]
      } else if (beat.name === 'steady') {
        const y = side === 'L' ? .95 : 1.22
        grip = [rail(y), y, -2.95]
      }
      if (!grip) {
        // Coming off the ladder, the hand is given back to the clip.
        if (last) keys[side].push(free(at, .3))
        else keys[side].push(free(beat.start, .3), free(end - .01, .3))
        last = undefined
        return
      }
      const [x, y, z] = grip, bundle = x > -1 && who === 'porter' && y > 1.55 && side === 'L'
      const place = () => v(x, y, z)
      const fingers = bundle ? v(-.85, .2, .5) : who === 'porter' ? v(-1, -.15, side === 'L' ? -.25 : .25) : v(-.15, -.1, 1)
      const palm = bundle ? v(-.4, -.2, -.9) : who === 'porter' ? v(0, 0, side === 'L' ? -1 : 1) : v(side === 'L' ? -1 : 1, 0, 0)
      // A hand moving along a rail lifts off it on the way.
      const moved = last && Math.abs(last[1] - y) > .04 ? .03 : last ? 0 : .06
      const curl = bundle ? beat.name === 'feel' ? .7 : .35 : .85
      keys[side].push({ t: at, w: 1, at: place, fingers, palm, curl, arc: moved })
      if (bundle && beat.name === 'feel') {
        // Fingers work the lashing.
        for (let i = 1; i < 4; i++) keys[side].push({ t: at + beat.hold * i / 4, w: 1, at: () => place().add(v(0, i % 2 ? .012 : -.004, i % 2 ? -.008 : .006)), fingers, palm, curl: i % 2 ? .35 : .75, arc: 0 })
      }
      keys[side].push({ t: end, w: 1, at: place, fingers, palm, curl, arc: 0 })
      last = grip
    })
  }
  const hands = { L: track(keys.L, duration), R: track(keys.R, duration) }
  const world = new T.Object3D()
  const tick = (mate: Living, slip: Slip) => run((time, dt) => {
    const now = motion.apply(time, (now, left, right) => {
      const t = now.t - now.travel, work = ease(t / .3) * ease((now.hold - t) / .3)
      if (now.beat === 'open' || now.beat === 'hail') left.y += .03 * Math.sin(t * 3.6) * work, right.y += .04 * Math.sin(t * 3.6 + 1) * work
      if (now.beat === 'chop') right.y += .06 * Math.sin(t * 7) * work
      if (now.beat === 'point') right.z -= .035 * Math.max(0, Math.sin(t * 5)) * work
      if (now.beat === 'scratch') right.x += .018 * Math.sin(t * 12) * work
      if (now.beat === 'chin') right.x += .012 * Math.sin(t * 2.4) * work
      if (now.beat === 'offer' || now.beat === 'back') {
        // Both hands to the one spot between them, a little short of each other.
        g.updateWorldMatrix(false, false)
        mate.g.updateWorldMatrix(false, false)
        here.setFromMatrixPosition(g.matrixWorld)
        there.setFromMatrixPosition(mate.g.matrixWorld)
        meet.copy(here).add(there).multiplyScalar(.5).add(here.sub(there).setLength(.035))
        meet.y += 1.1
        ;(side === 'L' ? left : right).lerp(self.model.worldToLocal(meet), ease(now.t / now.travel))
      }
    })
    const beat = now.beat, clock = time % duration
    const laugh = beat === 'laugh' ? ease(now.t / .6) * ease((now.travel + now.hold - now.t) / .6) : 0
    // Head down over the slip, then a nod as it is taken in.
    if (beat === 'wait' && side === 'R') self.bones.head.rotateX(-.14 * Math.max(0, Math.sin((now.t - now.travel - 1.7) * 7)) * ease((now.t - now.travel - 1.7) / .2) * ease((3 - now.t + now.travel) / .3))
    const open = beat === 'open' || beat === 'point' ? .1 : .35
    // The one listening follows along: two or three nods, a pause, the head on one side.
    breathe(person, time, laugh)
    const L = hands.L(clock), R = hands.R(clock)
    for (const [side, held] of [['L', L], ['R', R]] as const) lay(self.bones, side, held, g.parent!)
    if (beat === 'arms' || beat === 'nod' || beat === 'chin' || beat === 'hips') {
      const along = now.t + (who === 'porter' ? 0 : 1.3), nods = ease(Math.sin(along * 1.9) * 2 - .2)
      self.bones.head.rotateX(-.17 * Math.max(0, Math.sin(along * 8)) * nods)
      self.bones.head.rotateZ(.1 * Math.sin(along * .9))
    }
    // Who has the slip: it changes hands halfway through each meeting of their hands.
    const passed = now.t > now.travel + .4
    const holds = side === 'L'
      ? beat === 'fetch' && now.t > now.travel * .9 || beat === 'offer' && !passed || beat === 'back' && passed || beat === 'stow' && now.t < now.travel
      : beat === 'offer' && passed || beat === 'wait' || beat === 'back' && !passed
    const grip = (hand: 'L' | 'R') => holds && (hand === side || beat === 'wait' && side === 'R') ? .55 : open
    settle(person, time, dt, L.w > .02 ? L.curl : grip('L'), R.w > .02 ? R.curl : beat === 'point' ? .5 : grip('R'),
      beat === 'open' || beat === 'chop' || beat === 'point' || beat === 'wait' && side === 'L' || beat === 'hail', laugh)
    if (holds) {
      g.updateMatrixWorld(true)
      // In the fingers of one hand, or between the two while it is read, its face to their eyes.
      gripAt(self.bones, side, world, here)
      // The other hand has to arrive before the slip is shared between them.
      if (beat === 'wait') here.lerp(gripAt(self.bones, 'L', world, there), .5 * ease((now.t - now.travel * .7) / .5))
      here.y += .012
      self.bones.head.getWorldPosition(there).sub(here).normalize()
      slip.quaternion.setFromUnitVectors(up, there)
      slip.parent!.updateWorldMatrix(true, false)
      slip.quaternion.premultiply(turn.setFromRotationMatrix(slip.parent!.matrixWorld).invert())
      slip.parent!.worldToLocal(slip.position.copy(here))
      slip.visible = true
    } else if (side === 'L' && (beat !== 'offer' && beat !== 'wait' && beat !== 'back')) slip.visible = false
  })
  return { g, person, tick }
}

type Slip = T.Group
const paper = new T.MeshStandardMaterial({ color: '#e8e2cf', roughness: .9 }), ink = new T.MeshStandardMaterial({ color: '#55504a', roughness: .9 })
const here = new T.Vector3(), there = new T.Vector3(), meet = new T.Vector3(), up = new T.Vector3(0, 1, 0), turn = new T.Quaternion()

// The two by the ladder, who pass a delivery slip between them.
function talkers() {
  const first = talker('porter', '#1c1c22', ladderA as Clip, 'L', 'packing-ladder-young'),
    second = talker('elder', '#a89678', ladderB as Clip, 'R', 'packing-ladder-elder')
  const slip = new T.Group()
  slip.add(new T.Mesh(new T.BoxGeometry(.085, .003, .115), paper))
  for (let i = 0; i < 4; i++) {
    const line = new T.Mesh(new T.BoxGeometry(.06 - .008 * (i % 2), .001, .006), ink)
    line.position.set(-.004 * (i % 2), .0022, -.035 + i * .022)
    slip.add(line)
  }
  slip.visible = false
  first.g.add(slip)
  first.tick(second.person, slip)
  second.tick(first.person, slip)
  return [at(first.g, -.82, -3.3, -1.5), at(second.g, -.42, -3.68, 2.8)]
}




// Plain woven jute: warp and weft with slubs, and a darker foot where it is dragged.
const jute = canvasMap(256, 256, c => {
  c.fillStyle = '#9a7a4e'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 256; i += 4) {
    c.fillStyle = i % 8 ? '#5c432448' : '#c9a97440'
    c.fillRect(i, 0, 2, 256)
    c.fillRect(0, i, 256, 2)
  }
  for (let i = 0; i < 900; i++) {
    c.fillStyle = i % 3 ? '#4a341c55' : '#dcc08a55'
    c.fillRect((i * 97) % 256, (i * 53 + (i % 7) * 11) % 256, i % 2 ? 7 : 2, i % 2 ? 2 : 7)
  }
})
const sacking = new T.MeshStandardMaterial({ map: jute, bumpMap: jute, bumpScale: .7, roughness: 1, side: T.DoubleSide })
const twine = new T.MeshStandardMaterial({ color: '#e8dcc0', roughness: .9 })

// A filled sack: flat underneath, full low down, drawn in to a neck with its mouth standing open above the tie.
const sackShape = (() => {
  const profile = [[0, -.096], [.1, -.096], [.134, -.082], [.146, -.048], [.142, -.008], [.128, .034], [.1, .072], [.062, .098], [.03, .112], [.022, .124], [.028, .14], [.04, .156]]
  const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), a = Math.atan2(z, x)
    // Creases run down from the tie, lumps show lower down and the mouth is ragged.
    const creases = .09 * Math.sin(a * 11 + 2 * Math.sin(a * 3)) * Math.max(0, 1 - Math.abs(y - .1) / .075)
    const lumps = y > -.09 && y < .05 ? .035 * Math.sin(a * 5 + y * 60) * Math.sin(y * 45 + a * 2) : 0
    const k = 1 + creases + lumps
    at.setXYZ(i, x * k, y + (y > .14 ? .008 * Math.sin(a * 7) : 0), z * k * .86)
  }
  shape.computeVertexNormals()
  return shape
})()
function sack() {
  const g = new T.Group(), body = new T.Mesh(sackShape, sacking)
  const ties = [0, 1, 2].map(i => {
    const ring = new T.Mesh(new T.TorusGeometry(.0252 + .001 * i, .0035, 6, 20), twine)
    ring.rotation.set(Math.PI / 2 + .1 * (i - 1), 0, 0)
    ring.position.y = .113 + i * .0062
    return ring
  })
  g.add(body, ...ties)
  return { g, ties }
}

function stooped() {
  const person = living('keeper', { top: '#dcdcd4', bottom: '#8a8676', face: 'packing-sack-man' }, stoop as Clip, 0, stoopPlan), { g, self, motion, run } = person
  const clip = stoop as Clip, duration = clip.frames.length / clip.fps
  // A low crate under the pile brings the top sack up to their hands.
  const crate = new T.Mesh(new T.BoxGeometry(.54, .19, .3), seatWood)
  crate.position.set(-.01, .095, .5)
  g.add(crate)
  // A sack is placed by the way the man is turned (h), how far to their left and ahead, and its height.
  // Turned to the right, they face the stack on the floor: two below and one on them.
  const SIDE = -.82
  const floor = [[SIDE, -.2, .3, .262], [SIDE, -.1, .4, .097], [SIDE, -.31, .216, .097]]
  const onCrate = [[0, .12, .5, .286], [0, -.14, .5, .286], [0, -.01, .5, .455]]
  const sacks = floor.map(() => sack()), paths = floor.map(spot => [[0, ...spot]])
  const keys: Record<Side, Grip[]> = { L: [], R: [] }
  const last = (i: number) => paths[i][paths[i].length - 1]
  const goes = (i: number, t: number, spot: number[]) => paths[i].push([t, ...spot])
  const point = ([h, x, f, y]: number[], out = new T.Vector3()) => out.set(x * Math.cos(h) + f * Math.sin(h), y, -x * Math.sin(h) + f * Math.cos(h))
  const where = (i: number, t: number) => {
    const list = paths[i]
    let k = 0
    while (k < list.length - 2 && t >= list[k + 1][0]) k++
    const a = list[k], b = list[Math.min(k + 1, list.length - 1)]
    const u = Math.min(1, Math.max(0, (t - a[0]) / Math.max(.01, b[0] - a[0]))), e = u * u * (3 - 2 * u)
    return a.slice(1).map((x, j) => x + (b[j + 1] - x) * e)
  }
  // Both hands on a sack: under its sides while it is carried, against them as it is taken or set.
  const clasp = (i: number, t: number, under: number, curl = .42) => {
    for (const side of ['L', 'R'] as const) {
      // The left hand is towards +x of the figure.
      const q = side === 'L' ? 1 : -1
      keys[side].push({
        t, w: 1, curl, arc: 0,
        at: () => {
          const spot = where(i, t), h = spot[0]
          return point(spot).add(v(q * Math.cos(h) * (.118 - .03 * under), -.015 - .055 * under, -q * Math.sin(h) * (.118 - .03 * under)))
        },
        fingers: new T.Vector3(), palm: new T.Vector3(),
      })
      const h = where(i, t)[0], fwd = v(Math.sin(h), 0, Math.cos(h)), left = v(Math.cos(h), 0, -Math.sin(h))
      const key = keys[side][keys[side].length - 1]
      key.fingers.copy(fwd).multiplyScalar(.55 + .3 * under).addScaledVector(left, -q * .3 * under).y = -.85 + .7 * under
      key.palm.copy(left).multiplyScalar(-q).y = .7 * under
    }
  }
  // Hands about the neck of the sack being tied: [to their left, above its middle, ahead].
  const neckAt = (i: number, t: number, side: Side, x: number, y: number, z: number, curl: number) => {
    const q = side === 'L' ? 1 : -1
    keys[side].push({
      t, w: 1, curl, arc: 0,
      at: () => point(where(i, t)).add(v(x, y, z)),
      fingers: v(-q * .6, -.55, .6), palm: v(-q * .7, -.5, -.4),
    })
  }
  const loose = (t: number) => { for (const side of ['L', 'R'] as const) keys[side].push(free(t, .25)) }
  const winds: { sack: number, turns: number[] }[] = []
  // They load the crate with sacks 0, 1 and 2, then put them back last first, each to the place it came from.
  let current = 0, going = -1, taken = 0, returned = 0, tying: (typeof winds)[number] | undefined
  for (const beat of clip.beats) {
    const { name, start, travel, hold } = beat, at = start + travel, end = at + hold
    if (name === 'look' && !returned && going < 0) {
      loose(start)
      loose(end)
    } else if (name === 'face' && going >= 0) {
      goes(going, at, [SIDE, 0, .29, .93])
      clasp(going, at, 1)
    } else if (name === 'squat') {
      current = taken++
      const h = where(current, at)[0], c = point(where(current, at))
      for (const side of ['L', 'R'] as const) {
        const q = side === 'L' ? 1 : -1
        keys[side].push({ t: at, w: 1, curl: .1, arc: 0, at: c.clone().add(v(q * Math.cos(h) * .21, .08, -q * Math.sin(h) * .21)), fingers: v(Math.sin(h), -.7, Math.cos(h)), palm: v(-q * Math.cos(h), 0, q * Math.sin(h)) })
      }
    } else if (name === 'grab') {
      goes(current, at + hold * .55, last(current).slice(1))
      clasp(current, at, .25, .25)
      clasp(current, at + hold * .55, .5, .5)
      going = current
    } else if (name === 'drive' && going >= 0) {
      const from = last(going).slice(1)
      // Into the belly first: up off the floor or the crate and close to the body.
      goes(going, at, [from[0], from[1] * .4, .33, Math.max(.56, from[3] + .2)])
      clasp(going, at, 1)
    } else if (name === 'carry' && going >= 0) {
      const h = returned ? 0 : SIDE
      goes(going, at, [h, 0, .29, .93])
      goes(going, end, [h, 0, .29, .93])
      clasp(going, at, 1)
      clasp(going, end, 1)
    } else if (name === 'turn' && going >= 0) {
      goes(going, at, [0, .0, .31, .94])
      clasp(going, at, 1)
    } else if (name === 'lower' && going >= 0) {
      const spot = returned ? floor[going] : onCrate[going]
      goes(going, at, [spot[0], spot[1] * .7, spot[2] - .08, spot[3] + .28])
      clasp(going, at, .8)
    } else if (name === 'set' && going >= 0) {
      const spot = returned ? floor[going] : onCrate[going]
      goes(going, at, spot)
      goes(going, end, spot)
      clasp(going, at, .25)
      clasp(going, at + hold * .5, .1, .25)
    } else if (name === 'free' && going >= 0) {
      const spot = where(going, at), h = spot[0], c = point(spot)
      for (const side of ['L', 'R'] as const) {
        const q = side === 'L' ? 1 : -1
        keys[side].push({ t: at, w: 1, curl: .15, arc: 0, at: c.clone().add(v(q * Math.cos(h) * .22, .04, -q * Math.sin(h) * .22)), fingers: v(Math.sin(h), -.8, Math.cos(h)), palm: v(-q * Math.cos(h), 0, q * Math.sin(h)) })
      }
      going = -1
    } else if (name === 'gather') {
      // The sack just set on the crate.
      going = -1
      tying = { sack: current, turns: [] }
      winds.push(tying)
      neckAt(current, at, 'L', .018, .126, .008, .45)
      neckAt(current, at, 'R', -.045, .13, -.01, .5)
      neckAt(current, end, 'L', .016, .118, .008, .8)
      neckAt(current, end, 'R', -.035, .128, -.01, .75)
    } else if (name === 'wind' && tying) {
      // The left holds the neck; the right takes the twine round it.
      neckAt(tying.sack, at, 'L', .016, .116, .008, .82)
      neckAt(tying.sack, end, 'L', .016, .116, .008, .82)
      for (let k = 0; k <= 4; k++) {
        const a = k / 4 * Math.PI * 2
        neckAt(tying.sack, start + (travel + hold) * (k + 1) / 5, 'R', -.055 * Math.cos(a), .135 + .025 * Math.sin(a), -.055 * Math.sin(a), .8)
      }
      tying.turns.push(end - .1)
    } else if (name === 'draw' && tying) {
      for (const [side, q] of [['L', 1], ['R', -1]] as const) neckAt(tying.sack, at, side, q * .11, .17, -.02, .85), neckAt(tying.sack, end, side, q * .13, .175, -.02, .9)
    } else if (name === 'pat' && tying) {
      for (const [side, q] of [['L', 1], ['R', -1]] as const) neckAt(tying.sack, at, side, q * .085, .09, -.01, .1), neckAt(tying.sack, end, side, q * .11, .055, -.01, .2)
    } else if (name === 'over') {
      // Back to the pile for them, the last set down first.
      current = 2 - returned++
      going = current
      const c = point(where(current, at))
      for (const [side, q] of [['L', 1], ['R', -1]] as const) keys[side].push({ t: at, w: 1, curl: .1, arc: 0, at: c.clone().add(v(q * .21, .06, -.02)), fingers: v(0, -.6, 1), palm: v(-q, 0, 0) })
    } else if (name === 'clasp' && going >= 0) {
      goes(going, at + hold * .6, last(going).slice(1))
      clasp(going, at, .25, .25)
      clasp(going, at + hold * .6, .5, .5)
    } else if (name === 'push' || name === 'rise' || name === 'ease' || name === 'rest' || name === 'look') {
      loose(at)
      loose(end)
    } else if (name === 'brow') {
      const across = keys.R.some(k => typeof k.at === 'function' && k.curl === .3) ? -.075 : .07
      for (const [t, x] of [[at, across], [end, across - .02]]) keys.R.push({ t, w: 1, curl: .3, arc: 0, flare: 1.3, at: () => g.worldToLocal(self.bones.head.localToWorld(v(x, .125, -.14))), fingers: v(1, .25, -.1), palm: v(0, -.1, 1) })
      keys.L.push(free(at, .25))
    }
  }
  const hands = { L: track(keys.L, duration), R: track(keys.R, duration) }
  g.add(...sacks.map(x => x.g))
  // The twine from the neck to the hand that winds and draws it.
  const lines = [rod(.0025, twine), rod(.0025, twine)]
  g.add(...lines.map(x => x.mesh))
  const knot = new T.Vector3(), a = new T.Vector3()
  // The fingers: cupped to the belly of a sack, round its neck, pinching the twine, and easy between.
  const play = fingerPlay(self)
  const open: HandShape = { ...mixShapes(HAND_SHAPES.flat, HAND_SHAPES.rest, .4), thumb: [.3, .45, .05, .1], spread: .12 }
  const pat: HandShape = { ...HAND_SHAPES.flat, thumb: [.2, .4, .05, .1], spread: .08 }
  const pinches = { L: pinchOf(self, 'L'), R: pinchOf(self, 'R') }
  // The neck in the left hand: a bar across the palm, a little under 5 cm through.
  const neck = (() => {
    const at = holdOf('R').addScaledVector(palmOf('R'), .022), along = self.curl.R.clone().multiplyScalar(.06)
    return self.wrap('R', bar(at.clone().sub(along), at.clone().add(along), .024), { from: { ...HAND_SHAPES.flat, thumb: [.7, .3, 0, 0] } })
  })()
  // The sack's own outline, for closing the fingers on it: how far a point in its space is outside it.
  const outline = sackShape.parameters.points
  const fromSack = (p: T.Vector3) => {
    let i = 2
    while (i < outline.length - 1 && outline[i].y < p.y) i++
    const low = outline[i - 1], high = outline[i], k = T.MathUtils.clamp((p.y - low.y) / (high.y - low.y || 1), 0, 1)
    const beside = Math.hypot(p.x, p.z / .86) - T.MathUtils.lerp(low.x, high.x, k)
    return p.y < -.096 ? Math.max(beside, -.096 - p.y) : p.y > .156 ? Math.max(beside, p.y - .156) : beside
  }
  // Fitted the first time the hand is on a sack with its whole weight, then kept.
  const belly: Partial<Record<Side, HandShape>> = {}
  const local = new T.Vector3()
  const fit = (side: Side, held: T.Object3D) => {
    const hand = self.bones[`hand${side}`]
    hand.updateWorldMatrix(true, false)
    held.updateWorldMatrix(true, false)
    const into = held.matrixWorld.clone().invert().multiply(hand.matrixWorld)
    // The fit is worked on the right hand, so the left's surroundings are mirrored into it.
    return self.wrap('R', p => fromSack(mirrored(local.copy(p), side).applyMatrix4(into)), { from: open, most: HAND_SHAPES.wrapThick })
  }
  run((time, dt) => {
    const now = motion.apply(time), clock = time % duration
    breathe(person, time)
    const L = hands.L(clock), R = hands.R(clock)
    // Bent well over to tie the neck: the arms alone do not reach it from a squat.
    const stage = now.beat, k = ease(now.t / (now.travel + now.hold))
    const bent = stage === 'gather' ? ease(now.t / now.travel) : stage === 'pat' ? 1 - k : stage === 'wind' || stage === 'draw' ? 1 : 0
    self.bones.torso.rotateX(-.3 * bent)
    self.bones.neck.rotateX(.12 * bent)
    lay(self.bones, 'L', L, g, .6)
    lay(self.bones, 'R', R, g, .6)
    settle(person, time, dt, L.w > 0 ? L.curl : .2, R.w > 0 ? R.curl : .2, false)
    g.updateMatrixWorld(true)
    sacks.forEach((x, i) => {
      const spot = where(i, clock)
      point(spot, x.g.position)
      x.g.rotation.y = spot[0]
      // Loosened as they gather the neck again, then a turn of twine at a time.
      const tie = winds.find(w => w.sack === i)
      const again = tie && clip.beats.filter(b => b.name === 'gather')[winds.indexOf(tie)]
      x.ties.forEach((ring, k) => ring.visible = !tie || !again || clock < again.start + again.travel || clock >= tie.turns[k])
    })
    const beat = now.beat, tying = beat === 'wind' || beat === 'draw'
    // Which sack they are on: the nearest to their left hand.
    self.bones.handL.getWorldPosition(a)
    const off = (x: (typeof sacks)[number]) => x.g.getWorldPosition(local).distanceTo(a)
    const near = sacks.reduce((best, x) => off(x) < off(best) ? x : best)
    for (const side of ['L', 'R'] as const) {
      let shape = idle(time, side)
      if (['grab', 'drive', 'carry', 'turn', 'lower', 'set', 'clasp'].includes(beat)) {
        // Open to the sack, closed on it as they take its weight, and easing off as it is set down.
        if (!belly[side] && beat === 'carry') belly[side] = fit(side, near.g)
        const on = beat === 'grab' || beat === 'clasp' ? ease(now.t / (now.travel + now.hold * .5)) : beat === 'set' ? 1 - .5 * ease((now.t - now.travel) / now.hold) : 1
        shape = mixShapes(open, belly[side] ?? mixShapes(HAND_SHAPES.rest, HAND_SHAPES.bowl, .5), on)
      } else if (beat === 'squat' || beat === 'over') shape = mixShapes(shape, open, ease(now.t / now.travel))
      else if (beat === 'free') shape = open
      else if (beat === 'gather') shape = mixShapes(open, side === 'L' ? neck : pinches.R.shape, ease((now.t - now.travel * .6) / .35))
      else if (beat === 'wind') shape = side === 'L' ? neck : pinches.R.shape
      else if (beat === 'draw') shape = pinches[side].shape
      else if (beat === 'pat') shape = pat
      play(side, shape, dt, 11)
    }
    g.updateMatrixWorld(true)
    for (const line of lines) line.mesh.visible = tying
    if (tying) {
      const tie = [...winds].reverse().find(w => clock >= clip.beats.filter(b => b.name === 'gather')[winds.indexOf(w)].start)!
      knot.copy(sacks[tie.sack].g.position).y += .122
      // The twine leaves from between thumb and finger.
      const end = (side: Side) => g.worldToLocal(self.bones[`hand${side}`].localToWorld(a.copy(pinches[side].at)))
      lines[0].between(knot, end('R'))
      lines[1].mesh.visible = beat === 'draw'
      lines[1].between(knot, end('L'))
    }
  })
  return g
}

// Stand one in the shop: yaw as the cast faces, 0 looking along -Z.
function at(piece: T.Object3D, x: number, z: number, yaw: number) {
  piece.position.set(x, 0, z)
  piece.rotation.y = yaw + Math.PI
  return piece
}

export function packingCrew() {
  return [
    at(packer({ top: '#8f989c', bottom: '#23252a', face: 'packing-woman-a' }, packs.a), -.2, -1.72, -2),
    at(packer({ top: '#3d2436', bottom: '#1d1d22', face: 'packing-woman-b' }, packs.b), -.18, -2.22, -1.6),
    at(stooped(), .02, -3.3, .12),
    ...talkers(),
  ]
}
