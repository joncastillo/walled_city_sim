import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { person } from '../../../../../components/characters/people'
import { box } from '../../../../../engine/objects'
import { homeY, tvSeats } from './plan'
import { mumIdle } from './mum-idle'
import { hinge, mumTrip, reading, trip } from './mum-trip'

export function readingMum(scene: T.Scene) {
  const mum = person('mum', { top: '#9aa59f', bottom: '#3f4047' })
  const { model, bones } = mum
  const [a,b,c,d] = tvSeats[0]
  model.position.set((a+b)/2, homeY, (c+d)/2)
  model.rotation.y = 2.07 - Math.PI
  scene.add(tag(model, 'home-mum'))
  const upright = bones.hips.position.clone(), seated = new T.Vector3(0, .475, .035)
  bones.hips.position.copy(seated)
  // Where she sits, read at each new parent: the scene moves her out of the frame she was built in.
  const home = new T.Vector3()
  let homeTurn = 0, frame: T.Object3D | null = null
  const book = new T.Group()
  model.add(tag(book, 'home-mum-book'))
  for (const sign of [-1,1]) {
    const side = sign < 0 ? 'L' : 'R'
    bones[`hip${side}`].rotation.set(1.46, -sign * .04, 0)
    bones[`knee${side}`].rotation.x = -1.48
    bones[`ankle${side}`].rotation.x = .02
    mum.close(side, .48)
    const page = new T.Group()
    book.add(page)
    page.rotation.z = sign * .18
    box(page, [sign*.071,0,0], [.142,.015,.201], '#79342d')
    box(page, [sign*.071,.01,0], [.137,.008,.194], '#eee0ba')
    for (let i = 0; i < 10; i++) {
      const length = i === 9 ? .086 : .146
      box(page, [sign*(.019+.011*i),.0143,-.074+length/2], [.004,.0005,length], '#796752')
    }
  }
  // The leaf that lifts from the right-hand page and falls on the left.
  const leaf = new T.Group()
  leaf.position.y = .016
  box(leaf, [.067, 0, 0], [.132, .001, .19], '#f2e6c4')
  leaf.visible = false
  book.add(leaf)
  const local = new T.Vector3(), hand = new T.Vector3(), moved = new T.Vector3()
  let attention = 0, door: T.Object3D | undefined
  // How the door hangs when shut, in whichever frame the scene has put it.
  const shut = new T.Quaternion(), swing = new T.Quaternion()
  // Seconds since she last sat down to read. The trip to the fridge starts when this passes the reading time.
  model.userData.clock = 0
  const UP = new T.Vector3(0, 1, 0), spot = new T.Vector3()
  // A place in her room, metres from the chair, as a point in the world.
  function place(x: number, y: number, z: number) {
    // Her chair's frame is turned against the room's by as much as she is turned when seated.
    spot.set(x, 0, z).applyAxisAngle(UP, homeTurn)
    spot.add(home).y = home.y + y
    return model.parent!.localToWorld(spot)
  }
  function update(time: number, dt: number, mei: T.Vector3, atHome: boolean) {
    // Too far off to matter: hold the pose. Never hide her here: a hidden mesh is not drawn, so this would not
    // run again and she would stay gone.
    if (model.getWorldPosition(hand).distanceToSquared(mei) >= 24) return
    if (model.parent !== frame) {
      frame = model.parent
      home.copy(model.position)
      homeTurn = model.rotation.y
    }
    // She waits to be left alone before getting up.
    let clock = model.userData.clock as number
    if (clock < reading && attention > .05) clock = Math.min(clock, reading - 6)
    clock += dt
    if (clock >= reading + trip) clock = 0
    model.userData.clock = clock
    const away = mumTrip(clock - reading)
    // Where she is now, or her chair.
    spot.set(away?.x ?? 0, 0, away?.z ?? 0).applyAxisAngle(UP, homeTurn)
    model.position.copy(home).add(spot)
    model.rotation.y = homeTurn + (away?.heading ?? 0)
    model.updateMatrixWorld(true)
    if (!door) {
      let root: T.Object3D = model
      while (root.parent) root = root.parent
      door = root.getObjectByName('mei-fridge-door')
      if (door) shut.copy(door.quaternion)
    }
    if (door) {
      door.quaternion.copy(shut).multiply(swing.setFromAxisAngle(UP, -(away?.door ?? 0) * 1.75))
      door.updateMatrixWorld(true)
    }
    model.worldToLocal(local.copy(mei))
    // She looks up when someone comes close, and goes back to her book when they step away.
    const near = Math.hypot(local.x, local.z) < (attention > .5 ? 1.7 : 1.4)
    attention = T.MathUtils.damp(attention, !away && atHome && near && Math.abs(local.y) < .5 ? 1 : 0, 4, dt)
    const turn = T.MathUtils.clamp(Math.atan2(-local.x,-local.z), -1.45, 1.45) * attention
    // Her own small moves stop while she attends to Mei.
    const idle = mumIdle(time, away ? 0 : 1 - attention)
    bones.torso.rotation.set(-.12 + .09*attention + .009*Math.sin(time*2) - idle.lean, turn*.32 + idle.turn, 0)
    bones.head.rotation.set(-.51 + .62*attention - idle.nod, turn*.68 + .065*Math.sin(time*1.8)*(1-attention) + idle.look, 0)
    leaf.visible = idle.page !== null && idle.page > 0 && idle.page < 1
    leaf.rotation.z = .2 + (idle.page ?? 0) * (Math.PI - .4)
    book.position.set(0, .735 - .11*attention + .004*Math.sin(time*2), -.345)
    book.rotation.x = .82 - .58*attention
    if (!away) for (const sign of [-1,1]) {
      hand.set(sign*.139,.008,.048)
      // The move is an offset from the book, given along her own axes.
      model.worldToLocal(book.localToWorld(hand))
      hand.add(moved.fromArray(sign < 0 ? idle.left : idle.right))
      mum.reach(sign < 0 ? 'L' : 'R', model.localToWorld(hand))
    }
    pose(away)
    mum.update(time, dt, .48*attention)
  }
  // Legs, hips and book for sitting, standing and walking; her hands too while she is up.
  function pose(away: ReturnType<typeof mumTrip>) {
    const up = away?.up ?? 0, stride = away?.stride ?? 0, step = away?.step ?? 0
    bones.hips.position.lerpVectors(seated, upright, up)
    bones.hips.position.y += Math.abs(Math.sin(step)) * .022 * stride
    for (const sign of [-1, 1]) {
      const side = sign < 0 ? 'L' : 'R', swing = Math.sin(step) * sign * stride
      bones[`hip${side}`].rotation.set(T.MathUtils.lerp(1.46, 0, up) + swing * .42, -sign * .04 * (1 - up), 0)
      bones[`knee${side}`].rotation.x = T.MathUtils.lerp(-1.48, 0, up) - Math.max(0, Math.cos(step) * sign) * .8 * stride
      bones[`ankle${side}`].rotation.x = .02 * (1 - up) - swing * .1
    }
    // The book stays on the chair while she is up.
    if (up > .02) {
      book.position.copy(place(0, .47, -.02))
      model.worldToLocal(book.position)
      book.rotation.set(0, -(away?.heading ?? 0), 0)
      leaf.visible = false
    } else book.rotation.set(book.rotation.x, 0, 0)
    if (!away) return
    // She bends forward to get up, to sit, and to see into the fridge.
    bones.torso.rotation.x = -.04 - .45 * Math.sin(Math.PI * up) - .28 * away.inside
    bones.head.rotation.x = -.08 - .22 * away.inside - .06 * away.handle
    model.updateMatrixWorld(true)
    const angle = away.door * 1.75
    for (const sign of [-1, 1]) {
      const side = sign < 0 ? 'L' : 'R'
      hand.set(sign * .24, .76, -.02 - Math.sin(step) * sign * .16 * stride)
      model.localToWorld(hand)
      // The left hand works the handle; the right reaches among the shelves.
      if (sign < 0 && away.handle) hand.lerp(place(hinge.x - .085 * Math.cos(angle) - .49 * Math.sin(angle), .8, hinge.z + .49 * Math.cos(angle) - .085 * Math.sin(angle)), away.handle)
      if (sign > 0 && away.inside) hand.lerp(place(1.8, .72, -1.68), away.inside)
      mum.reach(side, hand)
    }
  }
  return { model, person:mum, update }
}
