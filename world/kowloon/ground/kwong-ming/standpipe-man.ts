import * as T from 'three'
import { person } from '../../../../components/characters/people'
import { handTurn, plant } from '../../../../components/characters/people/pose'
import { waterCan } from '../../../../components/household/water-can'
import { wallFinish } from '../../../../materials/wall-finish'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'
import { runsDay } from '../../studies/shops/actor'

// The figure's white hair is painted into its head picture. This man's copy of it is iron grey: everything round the
// face above the ears is darkened, and the face and ears are left as they are.
function ironGrey(map: T.Texture) {
  const picture = map.image as HTMLImageElement
  const grey = canvasMap(picture.width, picture.height, c => {
    c.drawImage(picture, 0, 0)
    const w = picture.width, h = Math.round(picture.height * .46), pixels = c.getImageData(0, 0, w, h), d = pixels.data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / picture.height, i = (y * w + x) * 4
      const ear = Math.hypot((Math.abs(u - .5) - .265) / .05, (v - .37) / .08)
      const brow = Math.max(0, 1 - Math.hypot((Math.abs(u - .5) - .066) / .05, (v - .242) / .016))
      const hair = T.MathUtils.smoothstep(Math.hypot((u - .5) / .19, (v - .3) / .2), .95, 1.25)
        * (1 - T.MathUtils.smoothstep(v, .37, .45)) * T.MathUtils.smoothstep(ear, .8, 1.2)
      const dark = Math.max(hair, brow)
      for (let k = 0; k < 3; k++) d[i + k] *= 1 - dark * [.66, .67, .68][k]
    }
    c.putImageData(pixels, 0, 0)
  }, true)
  grey.flipY = map.flipY
  grey.channel = map.channel
  grey.userData.tierSized = true
  return grey
}

// study-14: an older man at the standpipe, leaning on the rail with one foot up on the kerb behind it, a red can in
// his far hand. Positions are in the standpipe's frame. The rail is at z -0.26 and Mei cannot walk behind it.
const kerb = { from: .3, to: 1.32, front: .08, back: .362, high: .13 }

export function standpipeMan(g: T.Group) {
  const step = box(g, [(kerb.from + kerb.to) / 2, kerb.high / 2, (kerb.front + kerb.back) / 2],
    [kerb.to - kerb.from, kerb.high, kerb.back - kerb.front], wallFinish('cement', 97, '#8f897c', 1.5))
  tag(step, 'lane-standpipe-wall')
  const who = person('elder', { top: '#3a201c', bottom: '#232226', jacket: '#3d201b', vest: 'trousers', ownSkin: true })
  const { model, bones } = who
  // Facing along the rail toward the post, turned a little to the lane.
  const yaw = Math.PI / 2 - .2
  model.position.set(.91, 0, -.01)
  model.rotation.y = yaw
  model.scale.setScalar(1.03)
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
    if (/Head/.test(part.name) && made.map) {
      const grey = ironGrey(made.map)
      if (made.emissiveMap) made.emissiveMap = grey
      made.map = grey
    }
    // His rubber sandals are black.
    if (made.color.getHexString() === '412f24') made.color.set('#141416')
    // Zipped to the throat, so the shirt front hardly shows; and his hair is only going grey.
    if (made.color.getHexString() === 'aaa596') part.material = new T.MeshStandardMaterial({ color: '#4a2a22', emissive: '#4a2a22', emissiveIntensity: .25, roughness: 1, side: T.DoubleSide })
    // Black gone to iron grey, over the white of the figure's own.
    if (/hair|strands/i.test(part.name)) { made.color.set('#4a4441'); made.emissive.set('#000000') }
    // The trousers carry a little of the light the face does, so he stands off the dark gate.
    if (/Bottom/.test(part.name)) { made.emissive.copy(made.color).multiplyScalar(.2); made.emissiveMap = made.map }
    // The jacket and its turned edges take the knit.
    if (made.map?.image && ['jacket', ''].includes(part.name) && ['ffffff', 'd6d6d6'].includes(made.color.getHexString()) && made.side === T.DoubleSide) {
      const wool = made.clone()
      wool.map = knit; wool.color.set('#723428'); wool.emissive.set('#56271e'); wool.emissiveMap = knit; wool.emissiveIntensity = .3; wool.bumpMap = knit; wool.bumpScale = 2.4; wool.roughness = 1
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
    bones.hips.position.y = stood - .045
    bones.torso.rotation.set(-.4 + breath * .008, 0, 0)
    bones.neck.rotation.x = .12
    bones.head.rotation.set(.04, Math.sin(time * .23) * .06, 0)
    model.updateMatrixWorld(true)
    model.getWorldQuaternion(heading)
    const turned = g.getWorldQuaternion(new T.Quaternion())
    // The camera side foot is back on the floor, the far one forward and up on the kerb.
    plant(bones, 'R', world(1.19, ankle, -.1, at), yaw)
    plant(bones, 'L', world(.74, kerb.high + ankle, .19, at), yaw + .15)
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
