import { alive } from '../../../../../engine/ready-made/alive'
import * as T from 'three'
import { loadCrowd, person } from '../../../../components/characters/people'
import { handTurn, plant } from '../../../../components/characters/people/pose'
import { loadWaterCan, waterCan } from '../../../../components/household/water-can'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../../engine/tag'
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

// study-14: an older man at the standpipe, bent over the rail to the tap, one foot up on a block behind it, a red can
// in his far hand. Positions are in the standpipe's frame. The rail is at z -0.26 and Mei cannot walk behind it.
// He stands on the yard's raised floor (standpipe-yard.ts): .11 by the post, .14 at the doorway end.
const floor = { near: .11, doorway: .14 }

// The elder's scalp is painted white. Darken only the colourless pixels, on this figure's own copy of the face:
// skin keeps its warmth, so it is left alone.
function darkHair(skin: T.MeshStandardMaterial) {
  const map = skin.map, image = map?.image as (HTMLImageElement | HTMLCanvasElement | ImageBitmap) | undefined
  if (!map || !image) return
  const canvas = document.createElement('canvas')
  canvas.width = image.width; canvas.height = image.height
  const c = canvas.getContext('2d')!
  c.drawImage(image, 0, 0)
  const data = c.getImageData(0, 0, canvas.width, canvas.height), px = data.data
  for (let i = 0; i < px.length; i += 4) {
    const high = Math.max(px[i], px[i + 1], px[i + 2]), low = Math.min(px[i], px[i + 1], px[i + 2])
    const grey = 1 - T.MathUtils.smoothstep((high - low) / (high || 1), .17, .3)
    const keep = 1 - grey * T.MathUtils.smoothstep(high, 70, 130) * .7
    px[i] *= keep; px[i + 1] *= keep; px[i + 2] *= keep
  }
  c.putImageData(data, 0, 0)
  const copy = map.clone()
  copy.source = new T.Source(canvas)
  copy.needsUpdate = true
  if (skin.emissiveMap === map) skin.emissiveMap = copy
  skin.map = copy
}

// Short hair laid 4 mm over the scalp of this figure's own head, thinning to a ragged hairline that has drawn back
// from the forehead. The head faces -Z and is measured in its rest pose.
function shortHair(head: T.SkinnedMesh) {
  const shape = head.geometry.clone()
  shape.morphAttributes = {}
  const at = shape.attributes.position, out = shape.attributes.normal, index = shape.index!
  let top = -Infinity, front = Infinity
  for (let i = 0; i < at.count; i++) top = Math.max(top, at.getY(i))
  for (let i = 0; i < at.count; i++) if (at.getY(i) > top - .08) front = Math.min(front, at.getZ(i))
  const cover = new Float32Array(at.count * 4)
  for (let i = 0; i < at.count; i++) {
    // High at the forehead, down the temples to just over the ears, then down behind them to the nape.
    const back = at.getZ(i) - front
    const edge = top - .03 - T.MathUtils.smoothstep(back, .02, .075) * .062 - T.MathUtils.smoothstep(back, .105, .16) * .055
    cover.set([1, 1, 1, T.MathUtils.smoothstep(at.getY(i), edge - .014, edge + .016)], i * 4)
  }
  const kept: number[] = []
  for (let i = 0; i < index.count; i += 3) {
    const face = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (face.some(v => cover[v * 4 + 3] > 0)) kept.push(...face)
  }
  for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i) + out.getX(i) * .004, at.getY(i) + out.getY(i) * .004, at.getZ(i) + out.getZ(i) * .004)
  shape.setIndex(kept)
  shape.setAttribute('color', new T.BufferAttribute(cover, 4))
  // Black strands with some grey; the gaps between them let the hairline break up.
  const strands = canvasMap(256, 256, c => {
    const r = random(146)
    c.fillStyle = '#1d1a18'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 9 ? 'rgba(6,5,4,.7)' : 'rgba(132,126,118,.32)'; c.fillRect(r() * 256, r() * 256, 1, 2 + r() * 5) }
  })
  const gaps = canvasMap(256, 256, c => {
    const r = random(147)
    c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 3600; i++) { c.fillStyle = 'rgba(0,0,0,.42)'; c.fillRect(r() * 256, r() * 256, 1.5, 1.5 + r() * 3) }
  })
  gaps.colorSpace = T.NoColorSpace
  const hair = new T.SkinnedMesh(shape, new T.MeshStandardMaterial({ map: strands, alphaMap: gaps, vertexColors: true, alphaTest: .42, roughness: .72 }))
  hair.bind(head.skeleton, head.bindMatrix)
  hair.boundingSphere = head.boundingSphere
  head.parent!.add(hair)
}

export const standpipeMan = alive('standpipe-man', (g: T.Group) => {
  // The oldest of the cast, his white hair darkened: the man in the print is lined and grey, not yet white.
  const who = person('elder', { top: '#2b1a16', bottom: '#1d1c1f', jacket: '#331d18', vest: 'trousers', ownSkin: true, face: 'lane-water-man' })
  const { model, bones } = who
  // Facing along the rail toward the post, turned a little to the lane.
  const yaw = Math.PI / 2 - .2
  model.position.set(.91, floor.near, .02)
  model.rotation.y = yaw
  model.scale.setScalar(1)
  g.add(tag(model, 'lane-water-man'))
  // Knitted wool, not suiting: a ribbed nap with no sheen, buttoned up to the throat.
  const knit = canvasMap(128, 128, c => {
    const r = random(141)
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, 128, 128)
    // Short stitches in staggered columns: long unbroken ribs fan out like a ruff at the shoulders.
    for (let x = 0; x < 128; x += 4) for (let y = x % 8 ? 0 : -3; y < 128; y += 7) { c.fillStyle = 'rgba(30,20,20,.42)'; c.fillRect(x, y, 1.6, 4.5) }
    for (let i = 0; i < 1100; i++) { c.fillStyle = i % 2 ? 'rgba(255,240,230,.3)' : 'rgba(20,10,10,.3)'; c.fillRect(r() * 128, r() * 128, 2, 2) }
  })
  knit.wrapS = knit.wrapT = T.RepeatWrapping
  knit.repeat.set(5, 5)
  let head: T.SkinnedMesh | undefined
  model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (part instanceof T.SkinnedMesh && /head/i.test(part.name)) { head = part; darkHair(part.material as T.MeshStandardMaterial) }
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
  if (head) shortHair(head)
  // The jacket's ribbed cuffs, on the forearms just above the wrists.
  const rib = new T.MeshStandardMaterial({ color: '#2e1812', map: knit, bumpMap: knit, bumpScale: 3, roughness: 1, side: T.DoubleSide })
  for (const side of ['L', 'R'] as const) {
    const wrist = bones[`hand${side}`].position
    const cuff = new T.Mesh(new T.CylinderGeometry(.041, .037, .055, 24, 1, true), rib)
    cuff.position.copy(wrist).multiplyScalar(.87)
    cuff.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), wrist.clone().normalize())
    bones[`elbow${side}`].add(cuff)
  }
  model.updateMatrixWorld(true)
  const stood = bones.hips.position.y
  const ankle = model.worldToLocal(bones.ankleL.getWorldPosition(new T.Vector3())).y * model.scale.y
  const can = waterCan('#a9281d', '', .15, false)
  g.add(tag(can, 'lane-water-man'))
  // Points of the standpipe's frame, taken to the world as the parts move.
  const world = (x: number, y: number, z: number, out: T.Vector3) => g.localToWorld(out.set(x, y, z))
  const heading = new T.Quaternion(), at = new T.Vector3(), elbow = new T.Vector3(), way = new T.Vector3()
  function update(time: number, dt: number) {
    const breath = Math.sin(time * 1.5)
    bones.hips.position.y = stood - .055
    bones.torso.rotation.set(-.56 + breath * .008, 0, 0)
    // The neck comes up again so that he watches the tap, not the floor.
    bones.neck.rotation.x = .2
    bones.head.rotation.set(.08, Math.sin(time * .23) * .06, 0)
    model.updateMatrixWorld(true)
    model.getWorldQuaternion(heading)
    const turned = g.getWorldQuaternion(new T.Quaternion())
    // A long stride: the camera side foot far back toward the doorway, the other forward under the tap.
    plant(bones, 'R', world(1.43, floor.doorway + ankle, -.09, at), yaw)
    plant(bones, 'L', world(.74, floor.near + ankle, .07, at), yaw + .15)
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
}, { load: () => Promise.all([loadCrowd(), loadWaterCan()]) })
