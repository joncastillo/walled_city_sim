import { T, box, rod, plaster, tube, place, label, basket, random, light, glow, drum, wire, type Shop } from './kit'
import { art } from './art'
import { dishStacks } from './tiffin-dishes'
import { bag } from './crumple'
import { carrierBag, wrappedDishes } from './tiffin-bundles'
import { wallWear, grimy } from './flour-wear'
import { loadRubbish } from '../../../../components/props/rubbish'
import { wares, cartons, bottle, board, print } from './wares'
import { concreteFloor } from '../../../../materials/concrete'
import { canvasMap } from '../../../../materials/canvas-map'
import { person, loadPeople, loadCrowd, mixShapes, HAND_SHAPES } from '../../../../components/characters/people'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { barIn, cradle, drumSolid, lay } from '../../../../components/characters/people/holds'

// A wet floor: clear water lying in irregular pools.
function water(w: number, d: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(91)
    c.clearRect(0, 0, 512, 512)
    for (let i = 0; i < 70; i++) {
      const x = 40 + r() * 432, y = 40 + r() * 432, reach = 8 + r() ** 2 * 60
      const pool = c.createRadialGradient(x, y, reach * .5, x, y, reach)
      pool.addColorStop(0, '#0b0a09b0')
      pool.addColorStop(1, '#0b0a0900')
      c.fillStyle = pool
      c.save()
      c.translate(x, y)
      c.scale(1, .4 + r())
      c.translate(-x, -y)
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      c.restore()
    }
  })
  const sheen = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: .07, specularIntensity: 1, envMapIntensity: 4 }))
  sheen.rotation.x = -Math.PI / 2
  return sheen
}

// Lamp light smeared along the wet floor, drawn over the dark water.
function glints(w: number, d: number) {
  const map = canvasMap(256, 512, c => {
    const r = random(17)
    c.clearRect(0, 0, 256, 512)
    for (let i = 0; i < 55; i++) {
      const x = 128 + (r() - .5) * 220, y = r() * 512, reach = 6 + r() ** 2 * 24
      const smear = c.createRadialGradient(x, y, 0, x, y, reach)
      smear.addColorStop(0, i % 6 ? '#8c968e2c' : '#d8e0d250')
      smear.addColorStop(1, '#8c968e00')
      c.save()
      c.translate(x, y)
      c.scale(.7, 4.5)
      c.translate(-x, -y)
      c.fillStyle = smear
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      c.restore()
    }
  })
  const sheen = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .12 }))
  sheen.rotation.x = -Math.PI / 2
  return sheen
}

// Old paint flaking off the timber between the bench and the door.
function flaking(w: number, h: number) {
  const map = canvasMap(128, 1024, c => {
    const r = random(46)
    c.clearRect(0, 0, 128, 1024)
    for (let i = 0; i < 260; i++) {
      let x = r() * 128, y = r() * 1024
      c.fillStyle = ['#b9b2a0cc', '#8c8676bb', '#6a3a22bb', '#241a12aa'][i % 4]
      for (let j = 0; j < 14; j++) {
        c.fillRect(x, y, 1 + r() * 7, 3 + r() * 22)
        x += (r() - .5) * 7
        y += r() * 14
      }
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .8 }))
}

// The wet lane carrying on behind the bench: stacked stock, strung washing and a far lamp over a shut door.
function lane(g: T.Group, wall: T.Material, floor: T.Material) {
  const r = random(611), far = -5.2
  box(g, [-1.6, -.04, -3.7], [3.12, .08, 3.0], floor)
  box(g, [-2.55, -.04, -1.85], [1.3, .08, .7], floor)
  place(g, water(3, 3), -1.6, .004, -3.7)
  place(g, glints(1.6, 4), -1.9, .0008, -3.0)
  box(g, [-3.22, 1.3, -3.35], [.12, 2.6, 3.7], wall)
  box(g, [-2.55, 1.3, -1.45], [1.3, 2.6, .12], wall)
  box(g, [.0, 1.3, -3.7], [.12, 2.6, 3.0], wall)
  box(g, [-1.6, 1.3, far - .06], [3.36, 2.6, .12], wall)
  box(g, [-1.6, 2.66, -3.76], [3.36, .12, 3.0], plaster('#24221c', 20, 2))
  box(g, [-2.62, 2.66, -1.85], [1.32, .12, .84], plaster('#24221c', 20, 2))
  box(g, [-2.25, 1.0, far + .02], [.7, 2.0, .04], grimy('#2c2a22', 71, { dirt: 1.3, rust: true }))
  for (let i = 0; i < 5; i++) rod(g, [-2.55 + i * .15, .1, far + .06], [-2.55 + i * .15, 1.9, far + .06], .008, '#141310', 5)
  const card = [grimy('#7a5c38', 72, { carton: true }), grimy('#a39c8a', 73, { dirt: 1 }), grimy('#45504e', 74, { dirt: 1.2, rust: true })]
  for (const side of [-3.0, -.24]) for (let z = -2.5; z > -4.8; z -= .34 + r() * .2) {
    let y = 0
    for (let n = 1 + Math.floor(r() * 3); n > 0; n--) {
      const h = .16 + r() * .24, w = .22 + r() * .14
      box(g, [side, y + h / 2, z], [w, h, .26 + r() * .1], card[Math.floor(r() * 3)]).rotation.y = (r() - .5) * .3
      y += h
    }
    if (r() < .6) carrierBag(g, side + (side < -1 ? .16 : -.16), y * r(), z + .16, .08 + r() * .05, .16 + r() * .1, Math.round(-z * 17))
    // Hanging things crowd the upper half.
    bag(g, side + (side < -1 ? -.02 : .02), 1.5 + r() * .6, z, .08 + r() * .08, .18 + r() * .24, ['#b9b4a2', '#7d2a26', '#3a4a5a', '#8a7a5a'][Math.floor(r() * 4)], Math.round(-z * 29))
  }
  for (let z = -2.6; z > -4.9; z -= .42) {
    rod(g, [-3.14, 2.3, z], [-.06, 2.26, z + (r() - .5) * .3], .007, '#1d1a14', 4)
    for (let i = 0; i < 4; i++) box(g, [-2.9 + i * .8 + r() * .1, 2.12 - r() * .06, z], [.14 + r() * .1, .24 + r() * .2, .012], ['#3b4356', '#5a4a42', '#8a8678', '#1c1c22'][Math.floor(r() * 4)]).rotation.z = (r() - .5) * .3
  }
  box(g, [-1.9, 2.34, -4.3], [.66, .04, .06], glow('#eef4e6', 2.4))
  light(g, [-1.9, 2.15, -4.2], '#e4eee0', 3.4, 5)
}

// The woman at the bench and the man carrying wrapped dishes down the step.
export async function figures() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
}

function slimElbows(mesh: T.SkinnedMesh, bones: ReturnType<typeof person>['bones']) {
  const geometry = mesh.geometry.clone(), at = geometry.attributes.position, back = mesh.bindMatrix.clone().invert()
  const { skeleton } = mesh, p = new T.Vector3(), foot = new T.Vector3()
  const rest = (bone: T.Object3D) => new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[skeleton.bones.indexOf(bone as T.Bone)].clone().invert())
  for (const side of ['L', 'R'] as const) {
    if (skeleton.bones.indexOf(bones[`elbow${side}`] as T.Bone) < 0) continue
    const elbow = rest(bones[`elbow${side}`]), ends = [rest(bones[`arm${side}`]), rest(bones[`grip${side}`])]
    const length = elbow.distanceTo(ends[0])
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i).applyMatrix4(mesh.bindMatrix)
      if (p.distanceTo(elbow) > length * .45) continue
      for (const end of ends) {
        const axis = end.clone().sub(elbow), t = T.MathUtils.clamp(p.clone().sub(elbow).dot(axis) / axis.lengthSq(), 0, 1)
        foot.copy(elbow).addScaledVector(axis, t)
        const out = p.distanceTo(foot), most = length * .145
        if (t > 0 && out > most) p.lerp(foot, 1 - most / out)
      }
      p.applyMatrix4(back)
      at.setXYZ(i, p.x, p.y, p.z)
    }
  }
  geometry.computeVertexNormals()
  mesh.geometry = geometry
}

function cast(g: T.Group, wrapped: (p: T.Object3D, from: T.Vector3, to: T.Vector3) => void) {
  const hand = new T.Vector3()
  const carrier = person('elder', { bare: true, vest: 'shorts', top: '#111113', bottom: '#111113' })
  carrier.model.position.set(.68, .2, -.36)
  carrier.model.rotation.y = Math.PI - .15
  carrier.model.scale.set(.92, .98, .92)
  g.add(carrier.model)
  const { bones } = carrier
  // Mid-step down: one foot crosses ahead of the other.
  bones.hipL.rotation.x = .55; bones.kneeL.rotation.x = -.6; bones.ankleL.rotation.x = .1; bones.hipL.rotation.z = -.1
  bones.hipR.rotation.x = -.18; bones.kneeR.rotation.x = -.14; bones.hipR.rotation.z = .08
  bones.torso.rotation.x = -.34
  bones.torso.rotation.z = .08
  bones.head.rotation.set(-.34, .24, -.08)
  carrier.model.updateMatrixWorld(true)
  for (const [side, x] of [['R', .4], ['L', .98]] as const) {
    carrier.reach(side, carrier.model.localToWorld(carrier.model.worldToLocal(g.localToWorld(hand.set(x, .84, -.28)))))
  }
  carrier.update(0, .5)
  carrier.model.updateMatrixWorld(true)
  // Each load's handle is a thin bar lying in the hooked fingers; hang it from where the hand really ended up.
  for (const side of ['L', 'R'] as const) {
    carrier.shape(side, carrier.wrap(side, barIn(carrier, side, .007)))
    const { at, along } = cradle(carrier, side, .007), palm = bones[`hand${side}`]
    palm.updateWorldMatrix(true, false)
    const [from, to] = [-.048, .048].map(k => g.worldToLocal(palm.localToWorld(at.clone().addScaledVector(along, k))))
    wrapped(g, from, to)
  }
  // The shared figure keeps the bulge of a rolled sleeve at the elbow; press it back to the arm on this bare man.
  carrier.model.traverse(part => {
    if (part instanceof T.SkinnedMesh) slimElbows(part, bones)
  })
  // Sweat on bare skin, the shadow under the chest, white shoes and a cigarette.
  const shoe = new T.MeshStandardMaterial({ color: '#c9c8c0', roughness: .6 })
  carrier.model.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (part.material instanceof T.MeshStandardMaterial && part.material.color.getHexString() === '283e49') part.material = shoe
    if (part instanceof T.SkinnedMesh && part.material instanceof T.MeshPhysicalMaterial) {
      part.material.roughness = Math.min(part.material.roughness, .42)
      part.material.color.multiplyScalar(.8)
    }
  })
  // The man in the photograph is tanned, with dark cropped hair going thin.
  carrier.model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh)) return
    const m = part.material as T.MeshStandardMaterial
    if (m.transparent) m.color.set('#3a2c22')
    else if (!['111113', 'c9c8c0'].includes(m.color.getHexString())) m.color.multiply(new T.Color('#bcb0a4'))
  })
  const sternum = g.worldToLocal(bones.neck.getWorldPosition(new T.Vector3()))
  const shade = new T.MeshStandardMaterial({ color: '#6e4230', roughness: .7, transparent: true, opacity: .55 })
  for (const s of [-1, 1]) {
    wire(g, [[sternum.x + s * .012, sternum.y - .2, sternum.z + .128], [sternum.x + s * .07, sternum.y - .225, sternum.z + .128], [sternum.x + s * .12, sternum.y - .19, sternum.z + .105]], .0016, '#b4785a')
    place(g, new T.Mesh(new T.CircleGeometry(.008, 10), shade), sternum.x + s * .078, sternum.y - .19, sternum.z + .134)
  }
  place(g, new T.Mesh(new T.CircleGeometry(.006, 10), shade), sternum.x, sternum.y - .42, sternum.z + .112)
  const mouth = g.worldToLocal(bones.chin.getWorldPosition(new T.Vector3()))
  rod(g, [mouth.x - .012, mouth.y + .012, mouth.z + .07], [mouth.x - .05, mouth.y - .012, mouth.z + .11], .0036, '#e8e4d8', 6)
  // A thin chain and medal, and the drawstring of the shorts.
  const chest = g.worldToLocal(bones.neck.getWorldPosition(new T.Vector3()))
  wire(g, [[chest.x - .055, chest.y - .02, chest.z + .085], [chest.x, chest.y - .17, chest.z + .135], [chest.x + .055, chest.y - .02, chest.z + .085]], .0022, '#8d8a80')
  place(g, new T.Mesh(new T.CircleGeometry(.012, 12), new T.MeshStandardMaterial({ color: '#b4b0a0', metalness: .8, roughness: .3 })), chest.x, chest.y - .18, chest.z + .138)
  const waist = g.worldToLocal(bones.hips.getWorldPosition(new T.Vector3()))
  for (const s of [-1, 1]) wire(g, [[waist.x + s * .012, waist.y, waist.z + .13], [waist.x + s * .02, waist.y - .12, waist.z + .135]], .003, '#cfccc0')
  // A striped towel over one shoulder, hanging front and back.
  const shoulder = g.worldToLocal(bones.armR.getWorldPosition(new T.Vector3()))
  const stripes = canvasMap(64, 128, c => {
    c.fillStyle = '#dcb4b0'
    c.fillRect(0, 0, 64, 128)
    c.fillStyle = '#a8605c'
    for (let y = 6; y < 128; y += 14) c.fillRect(0, y, 64, 3)
  })
  const cloth = new T.MeshStandardMaterial({ map: stripes, roughness: 1, side: T.DoubleSide })
  const drape = new T.PlaneGeometry(.12, .46, 10, 30), at = drape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), s = at.getY(i) / .46 * 2, fold = .013 * Math.sin(x * 150 + s * 7) + .006 * Math.sin(x * 60 - s * 19)
    at.setXYZ(i, x * (1 - .45 * (1 - Math.abs(s)) ** 3) + s * .03 + .008 * Math.sin(s * 11), .035 - .23 * Math.abs(s) ** 1.6 + x * .25, Math.sin(Math.max(-1, Math.min(1, s * 2.6)) * Math.PI / 2) * .115 + fold)
  }
  drape.computeVertexNormals()
  place(g, new T.Mesh(drape, cloth), shoulder.x + .065, shoulder.y + .045, shoulder.z, -.15)

  // The cook's bench and the shelf over it are heaped: bowls, lids, jars, rags and bottles.
  for (let i = 0; i < 110; i++) {
    const q = random(i + 4500), x = -2.35 + q() * .55, z = -2.1 + q() * .9, high = i % 4 === 0
    const y = high ? 1.42 + Math.floor(q() * 2) * .26 : .84 + q() * .03
    if (i % 3 === 0) rod(g, [x, y, z], [x, y + .02 + (i % 7) * .006, z], .035 + q() * .04, ['#d8d6c8', '#9aa6a4', '#8a8a7e'][i % 3 === 0 ? (i / 3) % 3 | 0 : 0], 12)
    else if (i % 3 === 1) rod(g, [x, y, z], [x, y + .08 + q() * .12, z], .018 + q() * .02, ['#3a2210', '#2e4a30', '#b8b4a0', '#7a2a20'][i % 4], 8)
    else box(g, [x, y + .02, z], [.05 + q() * .09, .025 + q() * .05, .05 + q() * .08], ['#8a7a5a', '#c8c2b0', '#4a5a66', '#7a3a2a'][i % 4]).rotation.y = q() * 3
  }
  for (const y of [1.41, 1.67]) box(g, [-2.08, y, -1.65], [.55, .024, 1.0], reclaimed(1))
  // Pans stacked at the far end and dark wet grit across the floor.
  for (let i = 0; i < 34; i++) {
    const q = random(i + 4700), x = -3.0 + (i % 4) * .2, z = -3.6 - q() * .9, y = .55 + (i % 3) * .2
    for (let k = 0; k < 1 + i % 4; k++) rod(g, [x, y + k * .045, z], [x, y + .04 + k * .045, z], .075 + q() * .03, k % 2 ? '#9aa0a0' : '#70767a', 14)
  }
  for (let i = 0; i < 260; i++) {
    const q = random(i + 4800)
    const x = -1.9 + q() * 1.7, z = -.1 - q() * 2
    // Keep loose grit outside the patch occupied by the dishes, tub and post.
    if (x > -1.53 && x < -.72 && z > -1.24) continue
    const tint = ['#14100c', '#5a5040', '#8a8474', '#2a3020'][i % 4]
    box(g, [x, .004, z], [.006 + q() * .035, .005, .005 + q() * .02], tint).rotation.y = q() * 3
  }
  // At the far left of the photograph a pan rack stands against the wall with washing hung over it.
  const tin = new T.MeshStandardMaterial({ color: '#8d9496', metalness: .75, roughness: .42 }), rim = new T.MeshStandardMaterial({ color: '#c4c6c0', metalness: .8, roughness: .28 })
  for (const y of [.42, .78, 1.1]) {
    box(g, [-1.82, y, -.95], [.22, .022, .9], reclaimed(1))
    for (let i = 0; i < 7; i++) {
      const q = random(i + 5000 + y * 100)
      // Each dish has its rolled lid, set down a little off the one below.
      const wide = .05 + q() * .018
      for (let k = 0; k < 1 + i % 3; k++) {
        const at = -.55 - i * .125 + (q() - .5) * .012, foot = y + .012 + k * .046
        rod(g, [-1.82, foot, at], [-1.82, foot + .036, at], wide, tin, 20)
        rod(g, [-1.82, foot + .036, at], [-1.82, foot + .045, at], wide * 1.09, rim, 20)
      }
      rod(g, [-1.82, y + .012 + (1 + i % 3) * .046, -.55 - i * .125], [-1.82, y + .026 + (1 + i % 3) * .046, -.55 - i * .125], .012, rim, 10)
    }
  }
  wire(g, [[-1.86, 1.98, -.3], [-1.8, 1.9, -.9], [-1.86, 1.96, -1.6]], .006, '#2f6a5a')
  for (let i = 0; i < 8; i++) {
    const q = random(i + 5200), shirt = box(g, [-1.8 - (i % 2) * .03, 1.66 - q() * .08, -.4 - i * .14], [.014, .36 + q() * .16, .1 + q() * .05], ['#3b4356', '#b9b4a6', '#2a3a5a', '#5a5a52', '#1c1c22'][i % 5])
    shirt.rotation.x = (q() - .5) * .25
  }
  // The lit tube in the room past the step, the pipe along the sill, and pans standing dark under the light.
  place(g, new T.Mesh(new T.CylinderGeometry(.018, .018, .5, 8), glow('#eef4e8', 2.2)), 1.45, 2.0, -1.05).rotation.z = 1.32
  rod(g, [.14, .07, .06], [.46, .09, .5], .045, '#3a302a', 10)
  for (let i = 0; i < 9; i++) rod(g, [1.34 + (i % 4) * .11, .9 + Math.floor(i / 4) * .22, -1.5], [1.34 + (i % 4) * .11, 1.04 + Math.floor(i / 4) * .22, -1.5], .05, '#15120f', 10)
  wire(g, [[.1, 2.5, -.05], [.14, 2.2, .02], [.09, 2.0, .03]], .006, '#b8ac90')
  const cook = person('clerk', { top: '#b59a3c', bottom: '#8a6a24' })
  cook.model.position.set(-1.62, 0, -1.75)
  cook.model.rotation.y = -1.95
  g.add(cook.model)
  cook.bones.torso.rotation.x = -.6
  cook.bones.head.rotation.x = -.2
  cook.model.updateMatrixWorld(true)
  cook.update(0, .5)
  holdStack(g, cook)
  // Her shirt in the photograph is a yellow and white check.
  const check = canvasMap(256, 256, c => {
    c.fillStyle = '#d8cfa8'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 32) {
      c.fillStyle = '#c89a2a90'
      c.fillRect(i, 0, 14, 256)
      c.fillRect(0, i, 256, 14)
      c.fillStyle = '#4a5a7a80'
      c.fillRect(i + 20, 0, 3, 256)
      c.fillRect(0, i + 20, 256, 3)
    }
  })
  check.wrapS = check.wrapT = T.RepeatWrapping
  check.repeat.set(3, 3)
  cook.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== 'b59a3c') return
    part.material = part.material.clone()
    part.material.map = check
    part.material.color.set('#ffffff')
  })
}

// A food packer's bench along a wall beside a stepped doorway, after P35. The cook and the carrier use the shared cast, so call loadPeople and loadCrowd first (see figures).
export function tiffin(): Shop {
  const g = new T.Group(), r = random(355), wall = grimy('#4a4438', 15, { dirt: 1.5, flour: .06, rust: true, smooth: true }), wood = reclaimed(1)
  const floor = concreteFloor()
  floor.color.set('#4e3422')
  floor.roughness = .09
  box(g, [-.24, -.04, -1.1], [3.32, .08, 2.2], floor)
  place(g, water(2.4, 2.1), -1.0, .0003, -1.0)
  place(g, glints(1.5, 2.0), -1.15, .0006, -.8)
  // One back wall, two side walls and a ceiling close the whole footprint.
  box(g, [.98, 1.3, -2.26], [1.84, 2.6, .12], wall)
  lane(g, wall, floor)
  box(g, [-1.96, 1.3, -.75], [.12, 2.6, 1.5], wall)
  box(g, [-.06, 2.66, -1.16], [3.92, .12, 2.32], plaster('#34302a', 20, 2))

  // Timber posts and boards between the bench and the doorway.
  for (const [x, w, z] of [[-.18, .09, -.03], [-.07, .11, -.06], [.06, .1, -.04]]) box(g, [x, 1.25, z], [w, 2.5, .08], wood)
  place(g, flaking(.11, 2.5), -.07, 1.25, -.018)
  place(g, flaking(.1, 2.5), .06, 1.25, .001)
  box(g, [-.03, 1.25, -.6], [.14, 2.5, 1.04], wall)

  // Partition behind the bench, running back and to the left.
  const run = place(g, new T.Group(), -.22, 0, -.12, -1.02)
  // Local +X runs along the partition towards the back; local +Z faces the lane.
  box(run, [.95, 1.2, -.07], [1.9, 2.4, .1], wall)
  for (const x of [.02, .5, 1.25]) box(run, [x, 1.2, .0], [.05, 2.4, .05], wood)
  // A chalked slate; the writing in the photograph cannot be read, so it stays as strokes.
  box(run, [.36, 1.62, .0], [.32, .46, .02], '#1f2622')
  for (let i = 0; i < 34; i++) box(run, [.24 + (i % 5) * .055 + r() * .02, 1.8 - Math.floor(i / 5) * .06 - r() * .015, .012], [.012 + r() * .026, .004, .002], '#9ea39a')
  for (const y of [1.3, 1.78]) board(run, .55, 1.6, y, .09, .2)
  for (let i = 0; i < 9; i++) {
    if (i % 3) bag(run, .62 + i * .11, 1.3, .1, .06, .1 + r() * .1, ['#b9b4a2', '#8a7a5a', '#cfccc0'][i % 3], i + 40)
    else bottle(run, .62 + i * .11, 1.3, .1, .22, '#3a2410', wares.sauce, '#b3281c')
  }
  cartons(run, wares.soap, .58, 1.78, .09, 5, 2, [.18, .11, .15], 352)
  for (let i = 0; i < 5; i++) {
    rod(run, [.2 + i * .3, 2.3, .06], [.2 + i * .3, 1.95 + r() * .2, .06], .003, '#1c1914', 4)
    bag(run, .2 + i * .3, 1.75 + r() * .2, .09, .07, .2, ['#8d2f2a', '#cfccc0', '#5a554a'][i % 3], i + 60)
  }
  rod(run, [0, 2.3, .06], [1.8, 2.3, .06], .012, '#3a2a1c')

  // Steel bench with two rice cookers and a tin box.
  const steel = aged('#7d807a'), bright = glossy({ color: '#b6b8b0' }, .45), cream = plaster('#b3ad8c', 61, 1.8)
  const bench = place(run, new T.Group(), .48, 0, .2)
  box(bench, [0, .72, 0], [.66, .035, .34], steel)
  for (const x of [-.31, .31]) for (const z of [-.15, .15]) rod(bench, [x, 0, z], [x, .72, z], .016, steel, 8)
  box(bench, [0, .26, 0], [.62, .02, .3], steel)
  for (const [i, x] of [-.15, .17].entries()) {
    drum(bench, x, .74, 0, .12, .18, cream, cream)
    drum(bench, x, .92, 0, .125, .025, bright, bright)
    drum(bench, x, .945, 0, .03, .03, bright, bright)
    box(bench, [x, .8, .122], [.09, .05, .008], '#8d2f22')
    rod(bench, [x + .08, .75, .1], [x + .2 + i * .1, .2, .2], .006, '#17150f', 5)
  }
  bag(bench, -.3, .73, .05, .08, .14, '#cfd0c4', 4)
  bag(bench, .0, .28, .02, .12, .24, '#b9b4a2', 7)
  drum(bench, -.19, .28, 0, .09, .16, print(wares.knorr, 2), bright)

  // Stacks of lidded aluminium dishes.
  const alloy = new T.MeshStandardMaterial({ color: '#b9bbb5', metalness: .75, roughness: .38 })
  const stack = dishStacks(r)
  stack(run, 1.02, .001, .44, 8, .11)
  stack(run, 1.25, .001, .18, 6, .095)
  stack(run, 1, .72, .17, 5, .08)
  drum(run, 1, .001, .17, .13, .719, wood as T.Material, wood as T.Material)
  stack(run, 1.55, .9, .1, 4, .09)
  box(run, [1.55, .45, .1], [.3, .9, .2], wood)
  // Wrapped containers waiting to go out.
  for (const [i, [x, z, n]] of ([[1.42, .34, 3], [1.62, .3, 2]] as const).entries()) wrappedDishes(run, x, 0, z, .09, .125, n, 80 + i)
  // Blue tub just in front of the bench legs.
  drum(run, .74, .001, .515, .12, .18, glossy({ color: '#1f4f9a' }, .2), glossy({ color: '#163a70' }, .2))

  // Built with +X away from the post, then mirrored so the run goes back and left.
  for (const child of run.children) child.position.x = -child.position.x

  // Tied white bags and a cooking oil tin at the post.
  const oil = new T.Group()
  place(g, oil, -.34, 0, .1, .15)
  box(oil, [0, .15, 0], [.2, .3, .2], glossy({ color: '#b9bbb0' }, .35))
  place(oil, art('oil', .13, .28), 0, .15, .102)
  carrierBag(g, -.34, .3, .1, .11, .27, 2)
  carrierBag(g, -.11, .0, .18, .125, .26, 5)
  carrierBag(g, -.15, .22, .09, .1, .24, 9)
  // Lidded pots and a second basket deep in the kitchen, and a rail of dark clothes.
  for (let i = 0; i < 14; i++) {
    const x = -3.05 + r() * .5, z = -2.2 + r() * .5, rad = .07 + r() * .07
    drum(g, x, 0, z, rad, .09 + r() * .14, steel, bright)
  }
  // The big basket in the near corner.
  const low = basket(.36, .52)
  place(g, low, -1.42, 0, .5)

  // The far end of the bench run: pot shelves, hung washing and stacked dishes.
  for (const y of [.55, .92, 1.3]) {
    board(g, -3.1, -2.1, y, -5.06, .22)
    for (let i = 0; i < 6; i++) {
      const rad = .045 + r() * .03, h = .08 + r() * .12
      drum(g, -3.02 + i * .15, y, -5.06, rad, h, alloy, alloy)
      drum(g, -3.02 + i * .15, y + h, -5.06, rad * 1.05, .012, bright, bright)
    }
  }
  // The run has already been mirrored. Keep the front row clear of the tub and the post.
  stack(run, -.854, .001, .75, 9, .1)
  stack(run, -.48, .001, .56, 4, .085)
  stack(run, -1.105, .001, .695, 7, .09)

  // Doorway: two worn steps up into a dark room with one tube.
  box(g, [.76, .07, -.22], [1.28, .14, .44], plaster('#4a463c', 16, 2))
  box(g, [.76, .14, -.66], [1.28, .28, .44], plaster('#3f3b33', 17, 2))
  box(g, [.12 + .02, 1.3, -1.35], [.04, 2.6, .94], wall)
  box(g, [.7, 1.3, -.98], [1.1, 2.6, .08], plaster('#24211a', 18, 2))
  box(g, [1.36, 1.25, -.06], [.13, 2.5, .12], '#1c1a15')
  for (let i = 0; i < 6; i++) rod(g, [1.13 + i * .035, .14, -.05], [1.13 + i * .035, 2.2, -.05], .006, '#24221c', 5)
  box(g, [.76, 2.55, -.05], [1.34, .14, .12], '#1c1a15')
  box(g, [1.14, 1.3, -1.86], [1.3, 2.6, .08], plaster('#6a6b60', 19, 2.4))
  for (const [x, y, w, h] of [[1.3, 1.95, .07, 1.3], [1.77, 1.95, .07, 1.3]] as const) box(g, [x, y, -.95], [w, h, .06], '#1c1a15')
  for (let i = 0; i < 4; i++) bottle(g, 1.42 + i * .09, 1.12, -1.55, .24, '#140c06', wares.sauce, '#5a1a14')
  box(g, [1.54, 1.09, -1.55], [.46, .05, .22], wood)
  box(g, [1.84, 1.3, -1.1], [.12, 2.6, 2.2], wall)
  box(g, [1.38, .42, -1.62], [.6, .56, .32], '#2a241c')
  for (let i = 0; i < 4; i++) drum(g, 1.18 + i * .13, .7, -1.62, .05, .1 + (i % 2) * .08, alloy, alloy)
  // The lit room beyond: a pale wall under its tube, and pots and kettles standing dark against it.
  box(g, [1.6, 2.1, -1.0], [.46, .045, .05], glow('#eef2e4', 2.8))
  light(g, [1.55, 1.9, -1.55], '#e8f0e0', 1.3, 2.2)
  light(g, [1.55, 1.95, -.88], '#eef2e4', .9, 1.4)
  place(g, new T.Mesh(new T.PlaneGeometry(.5, 1.6), new T.MeshStandardMaterial({ color: '#9da096', emissive: '#41453e', roughness: 1 })), 1.6, 1.55, -.93)
  box(g, [1.62, 1.22, -.82], [.44, .05, .2], '#1c1a15')
  for (const [x, rad, h] of [[1.47, .06, .2], [1.62, .085, .28], [1.75, .05, .14]] as const) {
    drum(g, x, 1.25, -.82, rad, h, plaster('#24221d', 63, 1), plaster('#35322b', 64, 1))
    drum(g, x, 1.25 + h, -.82, rad * .5, .05, plaster('#24221d', 63, 1), plaster('#35322b', 64, 1))
  }
  for (const [x, y] of [[1.5, 1.8], [1.72, 1.95]] as const) {
    rod(g, [x, 2.6, -.86], [x, y, -.86], .003, '#14130f', 4)
    drum(g, x, y - .11, -.86, .07, .11, plaster('#2e2c26', 65, 1), plaster('#2e2c26', 65, 1))
  }
  // Damp, peeling plaster inside the second doorway and soot down the kitchen wall.
  const peel = grimy('#4a4940', 57, { dirt: 1.2, flour: .2, rust: true })
  place(g, new T.Mesh(new T.PlaneGeometry(1.26, 2.4), peel), 1.14, 1.32, -1.818)
  place(g, new T.Mesh(new T.PlaneGeometry(1.06, 2.4), grimy('#24211a', 58, { dirt: 1.4, flour: .15 })), .7, 1.32, -.938)
  // Wrapped containers hang in pairs from the carrier's hands.
  cast(g, (p, from, to) => {
    const { x, y, z } = from.clone().lerp(to, .5)
    wrappedDishes(p, x, y - .4, z, .108, .13, 2, x > .7 ? 6 : 7)
    rod(p, from.toArray(), to.toArray(), .007, '#8a8678', 10)
    // A wire leg down from each end of the bar to the knot's two sides.
    for (const [end, out] of [[from, -1], [to, 1]] as const)
      wire(p, [end.toArray(), [x + out * .07, y - .09, z + (end.z - z) * .6], [x + out * .1, y - .15, z]], .004, '#8a8678')
  })
  // Pans hung on the post and a red bag above.
  const iron = aged('#3b3830')
  for (let i = 0; i < 3; i++) {
    const y = 1.05 + i * .24
    place(g, new T.Mesh(new T.SphereGeometry(.085 - i * .008, 20, 10, 0, 6.3, 0, 1.1), iron), -.36, y, -.02).rotation.x = -Math.PI / 2
    rod(g, [-.36, y + .06, .02], [-.36, y + .14, .02], .008, iron, 6)
  }
  // A bundle of pipes and flex dropping beside the door.
  for (let i = 0; i < 5; i++) wire(g, [[.16 + i * .025, 2.6, -.05], [.2 + i * .03, 1.6 - i * .1, -.02 - i * .01], [.15 + i * .012, .14, .0]], .006 + (i % 2) * .005, '#1a1813')
  bag(g, -.3, 1.95, .06, .09, .26, '#7d2a26', 15)

  // Carrier bags, cloths and cord hung thick over the lane, and lamp light standing in the wet below them.
  for (let i = 0; i < 26; i++) {
    const x = -2.6 + r() * 1.7, z = -.9 - r() * 2.4, y = 1.72 + r() * .55
    wire(g, [[x, 2.6, z], [x + (r() - .5) * .08, y + .3, z], [x, y + .16, z]], .003, '#15120e')
    if (i % 3) bag(g, x, y, z, .06 + r() * .08, .16 + r() * .2, ['#8d2f2a', '#b9b4a2', '#5a554a', '#2e3c56', '#a87a8a'][i % 5], 90 + i)
    else box(g, [x, y, z], [.14 + r() * .1, .3 + r() * .25, .02], ['#3a3428', '#6a6452', '#242a36'][i % 3]).rotation.set(0, r() - .5, (r() - .5) * .3)
  }
  const pool = canvasMap(128, 512, c => {
    for (let i = 0; i < 70; i++) {
      const smear = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      smear.addColorStop(0, `rgba(255,214,170,${.05 + r() ** 2 * .24})`)
      smear.addColorStop(1, 'rgba(255,214,170,0)')
      c.save()
      c.translate(64 + (r() - .5) * r() * 100, r() * 512)
      c.scale(2 + r() * 7, 20 + r() * 70)
      c.fillStyle = smear
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  for (const [w, d, x, z] of [[.5, 2.6, -1.35, -.7], [.3, 1.6, -.75, .0]] as const)
    place(g, new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: pool, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3 })), x, .0009, z).rotation.x = -Math.PI / 2

  // Ladles, coils of flex and paper notices crowding the partition above the cookers.
  for (let i = 0; i < 24; i++) {
    const x = -.5 - r() * .9, y = 1.05 + r() * 1.3, z = -.45 - (-.5 - x) * 1.5 + .06
    if (i % 3) rod(g, [x, y, z], [x + (r() - .5) * .08, y - .12 - r() * .2, z + .02], .004 + r() * .006, ['#8d8a80', '#2a2620', '#6a4a30'][i % 3], 5)
    else box(g, [x, y, z], [.06 + r() * .1, .08 + r() * .12, .006], ['#c9c2a8', '#a89a70', '#7d2a26'][Math.floor(r() * 3)]).rotation.set(0, 1.0, (r() - .5) * .4)
  }
  tube(g, -.9, 2.3, -.7, .7, 1.1, '#f4ecd8')
  // The hard warm light that picks out the man coming down the steps.
  light(g, [.2, 1.9, .35], '#ffd9b0', 1.5, 2.2)
  light(g, [.3, 2.0, .9], '#ffe6c4', 1.1, 4)
  light(g, [-.5, 1.9, -.2], '#f0ead8', 1.4, 3.5)
  return { group: g, footprint: { width: 5.18, depth: 5.32 }, solids: [[-1.9, -.1, -2.2, .25], [.1, 1.9, -2.2, -.05], [-3.16, -2.8, -4.9, -2.3], [-.45, -.06, -4.9, -2.3]] }
}

// The cook has the stack of dishes on the post between their two hands, to square it up.
function holdStack(g: T.Group, cook: ReturnType<typeof person>) {
  // The four lidded dishes on the post: their middle, the foot of the lowest and the rim's radius.
  const foot = new T.Vector3(-1.115, .9, -1.385), radius = .127
  const at = g.localToWorld(foot.clone())
  const ahead = at.clone().sub(cook.model.getWorldPosition(new T.Vector3())).setY(0).normalize()
  const right = new T.Vector3(-ahead.z, 0, ahead.x), solid = drumSolid(at, radius, .22)
  for (const [side, s, high] of [['L', -1, .1], ['R', 1, .14]] as const) {
    const out = right.clone().multiplyScalar(s * .94).addScaledVector(ahead, -.34).normalize()
    const point = at.clone().addScaledVector(out, radius).setY(at.y + high)
    lay(cook, side, point, out, ahead.clone().setY(-.25), { solid, shape: mixShapes(HAND_SHAPES.flat, HAND_SHAPES.wrapThick, .25) })
  }
}
