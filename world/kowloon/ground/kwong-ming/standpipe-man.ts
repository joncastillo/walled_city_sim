import * as T from 'three'
import { person } from '../../../../components/characters/people'
import { handTurn, plant } from '../../../../components/characters/people/pose'
import { waterCan } from '../../../../components/household/water-can'
import { wallFinish } from '../../../../materials/wall-finish'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'
import { runsDay } from '../../studies/shops/actor'

// study-14: an older man at the standpipe, leaning on the rail with one foot up on the kerb behind it, a red can in
// his far hand. Positions are in the standpipe's frame. The rail is at z -0.26 and Mei cannot walk behind it.
const kerb = { from: .3, to: 1.32, front: .08, back: .362, high: .13 }

export function standpipeMan(g: T.Group) {
  const step = box(g, [(kerb.from + kerb.to) / 2, kerb.high / 2, (kerb.front + kerb.back) / 2],
    [kerb.to - kerb.from, kerb.high, kerb.back - kerb.front], wallFinish('cement', 97, '#8f897c', 1.5))
  tag(step, 'lane-standpipe-wall')
  const who = person('porter', { top: '#3a201c', bottom: '#232226', jacket: '#3d201b', vest: 'trousers', ownSkin: true })
  const { model, bones } = who
  // Facing along the rail toward the post, turned a little to the lane.
  const yaw = Math.PI / 2 - .2
  model.position.set(.8, 0, .02)
  model.rotation.y = yaw
  model.scale.setScalar(.95)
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
    if (/hair|strands/i.test(part.name)) made.color.set('#59524c')
    // The jacket and its turned edges take the knit.
    if (made.map?.image && ['jacket', ''].includes(part.name) && ['ffffff', 'd6d6d6'].includes(made.color.getHexString()) && made.side === T.DoubleSide) {
      const wool = made.clone()
      wool.map = knit; wool.color.set('#5a2c22'); wool.emissive.set('#2a1410'); wool.emissiveMap = knit; wool.emissiveIntensity = .35; wool.bumpMap = knit; wool.bumpScale = 1.4; wool.roughness = 1
      part.material = wool
    }
  })
  model.updateMatrixWorld(true)
  const stood = bones.hips.position.y
  const ankle = model.worldToLocal(bones.ankleL.getWorldPosition(new T.Vector3())).y
  const can = waterCan('#a9281d')
  g.add(tag(can, 'lane-water-man'))
  // Points of the standpipe's frame, taken to the world as the parts move.
  const world = (x: number, y: number, z: number, out: T.Vector3) => g.localToWorld(out.set(x, y, z))
  const heading = new T.Quaternion(), at = new T.Vector3(), elbow = new T.Vector3(), way = new T.Vector3()
  function update(time: number, dt: number) {
    const breath = Math.sin(time * 1.5)
    bones.hips.position.y = stood - .085
    bones.torso.rotation.set(-.42 + breath * .008, 0, 0)
    bones.neck.rotation.x = .12
    bones.head.rotation.set(.04, Math.sin(time * .23) * .06, 0)
    model.updateMatrixWorld(true)
    model.getWorldQuaternion(heading)
    const turned = g.getWorldQuaternion(new T.Quaternion())
    // The camera side foot is back on the floor, the far one forward and up on the kerb.
    plant(bones, 'R', world(1.04, ankle, -.07, at), yaw)
    plant(bones, 'L', world(.6, kerb.high + ankle, .19, at), yaw + .15)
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
