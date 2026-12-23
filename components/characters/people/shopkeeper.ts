// The Wah Sing keeper on their stool behind the counter: writes up the accounts, counts coins, works the abacus,
// takes tea, reads the paper, fans and stretches, and looks up at whoever comes in. The body comes from
// shopkeeper-motion.json (tools-project/motion/gestures.py); the small work of the hands and the things
// they pick up are laid over it here. The ledger, abacus and paper are part of the shop model.
import * as T from 'three'
import { person } from '.'
import { lookAt, player, type Clip } from './clip'
import motion from './shopkeeper-motion.json'
import plan from './shopkeeper-plan.json'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const top = .922

const solid = (color: string, roughness = .6) => new T.MeshStandardMaterial({ color, roughness })
function part(to: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x, y, z)
  to.add(mesh)
  return mesh
}

function teacup() {
  const g = new T.Group(), china = solid('#e8e4d6', .3)
  china.side = T.DoubleSide
  part(g, new T.CylinderGeometry(.033, .024, .055, 18, 1, true), china, 0, .03)
  part(g, new T.CircleGeometry(.024, 18).rotateX(-Math.PI / 2), china, 0, .003)
  part(g, new T.CircleGeometry(.03, 18).rotateX(-Math.PI / 2), solid('#6b3f1d', .2), 0, .046)
  part(g, new T.TorusGeometry(.0335, .0018, 6, 24).rotateX(Math.PI / 2), solid('#31598a', .35), 0, .05)
  return g
}

// A round palm-leaf fan, its handle at the origin and the leaf along +Y.
function palmFan() {
  const g = new T.Group(), leaf = solid('#c8b071', .85), rib = solid('#8c7040', .8)
  leaf.side = T.DoubleSide
  part(g, new T.CircleGeometry(.105, 28), leaf, 0, .17)
  part(g, new T.TorusGeometry(.105, .004, 6, 36), rib, 0, .17)
  for (let i = -4; i <= 4; i++) part(g, new T.BoxGeometry(.003, .2, .004), rib, Math.sin(i * .2) * .095, .068 + Math.cos(i * .2) * .095).rotation.z = -i * .2
  part(g, new T.CylinderGeometry(.008, .01, .12, 8), rib, 0, .02)
  return g
}

// The right-hand page of the newspaper, hinged on the fold at its origin, for turning over.
function newsPage() {
  const canvas = document.createElement('canvas')
  canvas.width = 96
  canvas.height = 144
  const c = canvas.getContext('2d')!
  c.fillStyle = '#d9d5c8'
  c.fillRect(0, 0, 96, 144)
  c.fillStyle = '#4c4a46'
  c.fillRect(8, 8, 80, 12)
  for (let x = 8; x < 88; x += 28) for (let y = 28; y < 136; y += 5) c.fillRect(x, y, 24, 2)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const page = new T.PlaneGeometry(.13, .12, 8, 1).rotateX(-Math.PI / 2).translate(.065, 0, 0)
  const g = new T.Group()
  part(g, page, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide }))
  return g
}

function fountainPen() {
  const g = new T.Group()
  part(g, new T.CylinderGeometry(.0048, .0048, .11, 8), solid('#1b3037', .3), 0, .015)
  part(g, new T.ConeGeometry(.0042, .02, 8).rotateX(Math.PI), solid('#b99a4e', .3), 0, -.05)
  return g
}

export function wahSingKeeper() {
  const self = person('clerk', { top: '#6f8b80', bottom: '#4a4650' })
  const group = new T.Group()
  group.add(self.model)
  const cup = teacup(), fan = palmFan(), pen = fountainPen()
  const gold = solid('#b58b45', .35)
  gold.metalness = .6
  const disc = new T.CylinderGeometry(.013, .013, .0036, 16)
  const coins = Array.from({ length: 9 }, () => part(self.model, disc, gold))
  const page = newsPage()
  self.model.add(cup, fan, pen, page)
  // Where the fold of the newspaper lies on the counter.
  const fold = new T.Vector3(.16, top + .006, -.6)
  const clip = player(self, motion as Clip, plan)
  const beats = motion.beats
  const at = (name: string) => beats.findIndex(x => x.name === name)
  // Loose coins lie in a heap; counted ones make a short stack to the left of it.
  const heap = coins.map((_, i) => new T.Vector3(.012 + .022 * Math.cos(i * 2.4) * Math.sqrt(i / 3), top + .002 + (i % 3) * .002, -.415 + .022 * Math.sin(i * 2.4) * Math.sqrt(i / 3)))
  const stack = coins.map((_, i) => new T.Vector3(-.085 + .002 * Math.sin(i * 5), top + .002 + i * .0037, -.385))
  const cupAt = new T.Vector3(.055, top, -.405), fanAt = new T.Vector3(-.01, top + .006, -.5), penAt = new T.Vector3(-.2, top + .014, -.47)
  const p = new T.Vector3(), q = new T.Vector3(), right = new T.Vector3()
  let attention = 0
  // How far over the page is, at so many seconds into the reading.
  const turning = 1.6
  const turned = (held: number) => ease((held - (beats[at('paper')].hold - turning)) / 1.1)

  const lie = new T.Vector3(), facing = new T.Quaternion()
  // Close the right hand round a thing's upright axis and set the thing there, gripped this far up it.
  function wrap(thing: T.Object3D, height: number) {
    lie.set(0, 1, 0).applyQuaternion(thing.quaternion).applyQuaternion(self.model.getWorldQuaternion(facing))
    self.model.worldToLocal(self.grip('R', lie, thing.position))
    thing.position.addScaledVector(lie.set(0, 1, 0).applyQuaternion(thing.quaternion), -height)
  }

  // The tall sweet jar stands by the right hand: carry the hand up and over it where the forearm would cross it.
  const jar = new T.Vector3(.2, 1.12, -.46), elbow = new T.Vector3(), near = new T.Vector3(), arm = new T.Line3()
  function overJar(hand: T.Vector3) {
    // The elbow is where the last frame left it; fingers reach a little past the palm.
    self.model.worldToLocal(self.bones.elbowR.getWorldPosition(elbow))
    arm.start.set(elbow.x, jar.y, elbow.z)
    arm.end.set(hand.x, jar.y, hand.z - .03)
    const off = arm.closestPointToPoint(jar, true, near).distanceTo(jar)
    hand.y += Math.max(0, jar.y + .14 - hand.y) * ease((.16 - off) / .06)
  }

  function update(time: number, dt: number, watcher: T.Vector3) {
    self.model.updateMatrixWorld(true)
    self.model.worldToLocal(p.copy(watcher))
    const near = Math.hypot(p.x, p.z) < 2.8 && p.z < -.3
    attention = T.MathUtils.damp(attention, near ? 1 : 0, 3, dt)
    let grip = .2, leftGrip = .1, carried = -1
    const now = clip.apply(time, (now, left, hand) => {
      const t = now.t, held = t - now.travel, { bones } = self
      // How fully this step's work is under way.
      const work = ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      const on = (palm: T.Vector3, bone: T.Object3D, x: number, y: number, z: number, weight: number) =>
        palm.lerp(self.model.worldToLocal(bone.localToWorld(q.set(x, y, z))), weight)
      const settled = ease((t - now.travel * .4) / .6) * ease((now.travel + now.hold - t + .3) / .5)
      if (now.pose === 'write') {
        // Along the line, small strokes, a lift back to the margin.
        const line = (Math.max(0, held) / 2.3) % 1, back = ease((line - .86) / .14)
        hand.x += (.1 * Math.min(line / .86, 1) * (1 - back) - .03) * work
        hand.y += (.02 * Math.sin(back * Math.PI) + .0025 * Math.sin(t * 17)) * work
        hand.z += (.006 * Math.sin(t * 11) + .012 * Math.floor(Math.max(0, held) / 2.3)) * work
        grip = .75
      }
      if (now.pose === 'count') {
        // One coin at a time from the heap to the stack, then the stack is swept back.
        const each = (now.hold - 1.4) / coins.length, n = Math.floor(Math.max(0, held) / each), u = (Math.max(0, held) / each) % 1
        if (n < coins.length) {
          const go = ease((u - .25) / .5)
          p.copy(heap[coins.length - 1 - n]).lerp(stack[n], held < 0 ? 0 : go)
          p.y += .035 * Math.sin(Math.PI * go)
          const reach = ease(t / now.travel)
          hand.lerp(q.copy(p).add(right.set(.025, .03, .018)), reach)
          if (held >= 0 && u > .2 && u < .82) carried = n
        } else {
          const sweep = ease((held - each * coins.length) / 1.1)
          hand.set(-.075 + .11 * sweep, top + .035, -.38 - .02 * sweep)
        }
        grip = .55
      }
      if (now.pose === 'abacus') {
        // Flick a few beads, move along a rod, stop to read the sum.
        const busy = work * ease(Math.sin(held * 1.9) * 2 + 1.1)
        hand.x += (.045 * Math.sin(held * 1.15) + .012 * Math.sin(t * 9) * busy) * work
        hand.z += .022 * Math.sin(t * 12) * busy
        hand.y += .014 * Math.abs(Math.sin(t * 6)) * busy
        grip = .45
      }
      if (now.pose === 'paper') {
        // A finger under each line of the news, then the page is taken by its edge and turned over.
        const reading = now.hold - turning, line = (Math.min(Math.max(0, held), reading) / 2.1) % 1
        const n = Math.floor(Math.min(Math.max(0, held), reading) / 2.1)
        const rest = 1 - ease((held - reading + .5) / .5)
        hand.x += (.08 * (ease(line / .85) - ease((line - .85) / .15)) - .02) * work * rest
        hand.z += .02 * Math.min(n, 2) * work * rest
        // Out to the page's edge, over in an arc with it, and back to reading.
        const go = ease((held - reading + .5) / .5) * (1 - ease((held - now.hold + .5) / .5))
        const over = turned(held)
        hand.lerp(q.set(fold.x + .12 * Math.cos(over * Math.PI), top + .045 + .1 * Math.sin(over * Math.PI), fold.z + .01), go)
        grip = .5
      }
      if (now.pose === 'think') {
        on(hand, bones.chin, .02, -.075, .01, settled)
        hand.y += .006 * Math.sin(t * 5) * work
        left.y += .012 * Math.max(0, Math.sin(t * 9)) * work
        grip = .5
      }
      if (now.pose === 'sip') {
        on(hand, bones.chin, .075, -.04 + .012 * Math.sin(held * 2.4) * work, -.035, settled)
      }
      if (now.pose === 'fan') {
        const wave = Math.sin(t * 9) * work
        hand.z += .035 * wave
        hand.y += .012 * wave
      }
      if (now.pose === 'stretch') {
        on(left, bones.head, -.2, .42, -.04, settled)
        on(hand, bones.head, .2, .42, -.04, settled)
        leftGrip = grip = .35
      }
      overJar(hand)
    })
    const i = now.index, t = now.t
    // The head runs along each line with the finger, and follows the page across.
    if (now.pose === 'paper') {
      const held = t - now.travel, reading = now.hold - turning, line = (Math.max(0, held) / 2.1) % 1
      const work = ease(held / .4) * ease((now.travel + now.hold - t) / .4)
      const yaw = held < reading ? .09 - .18 * (ease(line / .85) - ease((line - .85) / .15)) : -.14 + .34 * turned(held)
      self.bones.head.rotateY(yaw * work)
      self.bones.head.rotateX(-.04 * ease(Math.sin(held * 3) * 3) * work)
    }
    const flip = now.pose === 'paper' ? turned(t - now.travel) : 0
    page.visible = flip > 0 && flip < 1
    page.position.copy(fold).y += .004 * Math.sin(flip * Math.PI)
    page.rotation.set(0, 0, flip * Math.PI)
    // Where the right palm really is, for whatever it is holding.
    self.bones.handR.getWorldPosition(p)
    self.bones.elbowR.getWorldPosition(q)
    right.copy(p).sub(q).setLength(.07).add(p)
    self.model.worldToLocal(right)

    // The cup leaves the counter once the fingers are round it and goes back the same way.
    const cupOn = i === at('sip') || i === at('cup') && t > now.travel + .15 || i === at('cupDown') && t < now.travel + .15
    cup.position.copy(cupOn ? p.copy(right).add(q.set(-.038, -.036, -.012)) : cupAt)
    cup.rotation.set(i === at('sip') ? .55 * ease((t - now.travel * .9) / .5) * ease((now.travel + now.hold - t) / .4) : 0, 0, 0)
    const fanOn = i === at('fan') || i === at('fanUp') && t > now.travel + .15 || i === at('fanDown') && t < now.travel + .15
    if (fanOn) {
      const up = i === at('fan') ? ease(t / now.travel) : i === at('fanDown') ? 1 - ease(t / now.travel) : 0
      fan.rotation.set(-Math.PI / 2 * (1 - up) + .5 * Math.sin(t * 9 - .8) * up * (i === at('fan') ? 1 : 0), -.5 * up, -.2 * up)
      wrap(fan, 0)
    } else {
      fan.position.copy(fanAt)
      fan.rotation.set(-Math.PI / 2, 0, 0)
    }
    // The pen is in the hand for the accounts and lies on the ledger otherwise.
    const writing = now.pose === 'write' && t > now.travel * .7 || i === at('gaze') || now.pose === 'write' && beats[(i + beats.length - 1) % beats.length].name === 'gaze'
    if (writing) {
      pen.position.copy(right).add(q.set(-.012, -.005, -.02))
      pen.rotation.set(.75, 0, -.35)
    } else {
      pen.position.copy(penAt)
      pen.rotation.set(Math.PI / 2, 0, 1.1)
    }
    if (writing) grip = .75
    if (cupOn) grip = .55
    if (fanOn) grip = .85
    const counting = i === at('count'), each = (beats[at('count')].hold - 1.4) / coins.length
    const held = t - now.travel, done = counting ? Math.floor(Math.max(0, held) / each) : 0
    const swept = counting ? ease((held - each * coins.length) / 1.1) : 0
    coins.forEach((coin, n) => {
      const from = heap[coins.length - 1 - n]
      if (!counting) return coin.position.copy(from)
      if (n < done) coin.position.copy(stack[n]).lerp(from, swept)
      else if (n === carried) coin.position.copy(right).add(q.set(-.022, -.028, -.016))
      else if (n === done && held >= 0 && (held / each) % 1 >= .75) coin.position.copy(stack[n])
      else coin.position.copy(from)
    })
    self.close('L', leftGrip)
    self.close('R', grip)
    lookAt(self, watcher, attention * (now.pose === 'sip' ? .3 : .9))
    self.update(time, dt, Math.max(attention * .55, i === at('rest') ? .3 : 0))
  }
  return { model: group, person: self, update }
}
