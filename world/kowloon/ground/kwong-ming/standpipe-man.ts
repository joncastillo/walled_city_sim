import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { person } from '../../../../components/characters/people'
import { handTurn, plant } from '../../../../components/characters/people/pose'
import { waterCan } from '../../../../components/household/water-can'
import { wallFinish } from '../../../../materials/wall-finish'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'
import { runsDay } from '../../studies/shops/actor'

// study-14: an older man at the standpipe, bent over the rail to the tap, one foot up on a block behind it, a red can
// in his far hand. Positions are in the standpipe's frame. The rail is at z -0.26 and Mei cannot walk behind it.
// He stands on the yard's raised floor (standpipe-yard.ts): .11 by the post, .14 at the doorway end.
const block = { from: .6, to: .98, front: .1, back: .36, high: .21 }
const floor = { near: .11, doorway: .14 }

export function standpipeMan(g: T.Group) {
  const step = new T.Mesh(new RoundedBoxGeometry(block.to - block.from, block.high - .09, block.back - block.front, 3, .014),
    wallFinish('cement', 97, '#8f897c', 1.5))
  step.position.set((block.from + block.to) / 2, (block.high + .09) / 2, (block.front + block.back) / 2)
  g.add(tag(step, 'lane-standpipe-wall'))
  // The oldest of the cast, his white hair darkened: the man in the print is lined and grey, not yet white.
  const who = person('elder', { top: '#2b1a16', bottom: '#1d1c1f', jacket: '#331d18', vest: 'trousers', ownSkin: true })
  const { model, bones } = who
  // Facing along the rail toward the post, turned a little to the lane.
  const yaw = Math.PI / 2 - .2
  model.position.set(1.04, floor.near, .02)
  model.rotation.y = yaw
  model.scale.setScalar(.97)
  g.add(tag(model, 'lane-water-man'))
  // Knitted wool, not suiting: a ribbed nap with no sheen, buttoned up to the throat.
  const knit = canvasMap(128, 128, c => {
    const r = random(141)
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, 128, 128)
    for (let x = 0; x < 128; x += 4) { c.fillStyle = 'rgba(30,20,20,.45)'; c.fillRect(x, 0, 1.6, 128) }
    for (let i = 0; i < 1100; i++) { c.fillStyle = i % 2 ? 'rgba(255,240,230,.3)' : 'rgba(20,10,10,.3)'; c.fillRect(r() * 128, r() * 128, 2, 2) }
  })
  knit.wrapS = knit.wrapT = T.RepeatWrapping
  knit.repeat.set(5, 5)
  model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const made = part.material as T.MeshStandardMaterial
    // Zipped to the throat, so the shirt front hardly shows; and his hair is only going grey.
    if (made.color.getHexString() === 'aaa596') part.material = new T.MeshStandardMaterial({ color: '#2a1915', roughness: 1, side: T.DoubleSide })
    if (/hair|strands/i.test(part.name)) made.color.set('#453d38')
    // The jacket and its turned edges take the knit.
    if (made.map?.image && ['jacket', ''].includes(part.name) && ['ffffff', 'd6d6d6'].includes(made.color.getHexString()) && made.side === T.DoubleSide) {
      const wool = made.clone()
      wool.map = knit; wool.color.set('#4a281f'); wool.emissive.set('#22120d'); wool.emissiveMap = knit; wool.emissiveIntensity = .35; wool.bumpMap = knit; wool.bumpScale = 1.4; wool.roughness = 1
      part.material = wool
    }
  })
  model.updateMatrixWorld(true)
  const stood = bones.hips.position.y
  const ankle = model.worldToLocal(bones.ankleL.getWorldPosition(new T.Vector3())).y * model.scale.y
  const can = waterCan('#a9281d')
  g.add(tag(can, 'lane-water-man'))
  // Points of the standpipe's frame, taken to the world as the parts move.
  const world = (x: number, y: number, z: number, out: T.Vector3) => g.localToWorld(out.set(x, y, z))
  const heading = new T.Quaternion(), at = new T.Vector3(), elbow = new T.Vector3(), way = new T.Vector3()
  function update(time: number, dt: number) {
    const breath = Math.sin(time * 1.5)
    bones.hips.position.y = stood - .11
    bones.torso.rotation.set(-.66 + breath * .008, 0, 0)
    // The neck comes up again so that he watches the tap, not the floor.
    bones.neck.rotation.x = .26
    bones.head.rotation.set(.08, Math.sin(time * .23) * .06, 0)
    model.updateMatrixWorld(true)
    model.getWorldQuaternion(heading)
    const turned = g.getWorldQuaternion(new T.Quaternion())
    // The camera side foot is far back, the other one forward and up on the block.
    plant(bones, 'R', world(1.4, floor.doorway + ankle, -.08, at), yaw)
    plant(bones, 'L', world(.79, block.high + ankle, .23, at), yaw + .15)
    model.updateMatrixWorld(true)
    // His near hand turns the tap; the far one holds the can up behind the rail.
    for (const [side, spot, fingers, palm, shut] of [
      ['R', [.37, .875, -.34], [-.75, -.2, -.6], [0, -1, 0], .65],
      ['L', [.4, .83, -.07], [-1, -.1, 0], [0, -.2, -1], .85]] as const) {
      const turn = handTurn(side, way.set(...fingers as [number, number, number]).applyQuaternion(turned).clone(), elbow.set(...palm as [number, number, number]).applyQuaternion(turned).clone())
      const hand = bones[`hand${side}`]
      who.reach(side, world(spot[0], spot[1] + (side === 'R' ? 0 : breath * .002), spot[2], at))
      hand.parent!.updateWorldMatrix(true, false)
      hand.quaternion.copy(hand.parent!.getWorldQuaternion(heading).invert()).multiply(turn)
      who.close(side, shut)
    }
    who.update(time, dt)
    // The can's handle sits in the closed fingers.
    model.updateMatrixWorld(true)
    g.worldToLocal(bones.handL.localToWorld(at.set(.012, -.085, 0)))
    can.position.set(at.x + .02, at.y - .355, at.z)
  }
  update(0, .1)
  runsDay(model, { duration: 1, seek: () => 'water', update })
}
