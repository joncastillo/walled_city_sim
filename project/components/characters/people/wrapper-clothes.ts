import * as T from 'three'
import type { Person } from '.'
import { crewNeck, ribs } from './crew-neck'
import { bareArms } from './wrapper-arms'
import type { Side } from './skeleton'

const { smoothstep, damp } = T.MathUtils
const sides = ['L', 'R'] as const
const tau = 2 * Math.PI

// Narrow knitted stripes run around the sleeve, including its folds.
// A pair of offset rows of light thread finish the last navy band.
function stripeKnit() {
  const width = 512, height = 512, pixels = new Uint8Array(width * height * 4)
  const light = [244, 238, 217], dark = [20, 39, 57]
  for (let y = 0; y < height; y++) {
    const mm = y / height * 200
    for (let x = 0; x < width; x++) {
      const h = mm + .21 * Math.sin(x * tau * 11 / width)
      const thread = Math.abs(h - 182) < .32 || Math.abs(h - 184) < .27
      const stripe = h > 51 && h < 186 && ((h - 28) % 25 < 8 || h >= 178)
      const weave = 1 + .033 * Math.sin(x * Math.PI / 2 + Math.sin(y * 1.15)) + .027 * Math.cos(y * 2.1)
      const tone = stripe && !(thread && x % 7 < 5) ? dark : light
      for (let k = 0; k < 3; k++) pixels[(y * width + x) * 4 + k] = Math.min(255, tone[k] * weave)
      pixels[(y * width + x) * 4 + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, width, height)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return new T.MeshStandardMaterial({ map, roughness: .89, side: T.DoubleSide })
}

// Distances down a limb and radii in mm. Fold the cloth back under
// the open hem so a camera behind the stool also sees its thickness.
type Ring = [number, number]
const short: Ring[] = [
  [-42,31], [-34,43], [-28,47], [-21,48], [-16,49], [-7,50], [4,50], [16,51],
  [24,52], [36,51], [49,52], [64,50],
  [78,51], [94,50], [109,49], [121,50], [133,51], [145,50], [153,51], [156,51],
  [159,52], [165,52], [167,51], [167,49], [163,48], [155,47],
]
const roll: Ring[] = [
  [221,39], [225,46], [222,50], [225,53], [237,53], [247,51], [256,52],
  [259,51], [262,49], [262,46], [258,42], [255,37],
]

function cotton(profile: Ring[], side: Side, material: T.Material) {
  const sleeve = profile === short
  const shape = profile.slice().reverse().map(([h, r]) => new T.Vector2(r / 1000, -h / 1000))
  const cloth = new T.LatheGeometry(shape, 48)
  const { position, uv } = cloth.attributes
  const swayX = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const swayZ = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * tau, h = -position.getY(i)
    const t = sleeve ? smoothstep(h, .01, .165) : .5
    const turn = a + (side === 'L' ? .64 : 1.53)
    const folds = .052 * Math.sin(5 * turn + h * 10) + .028 * Math.sin(8 * turn - h * 14)
    const curl = Math.cos(3 * turn) * .003 + Math.sin(7 * turn) * .0014
    const r = 1 + (.31 + t) * folds
    position.setXYZ(i, r * position.getX(i), -h + curl * t, r * position.getZ(i))
    uv.setY(i, (h + .023) / .2)
    swayX.setX(i, .012 * t ** 1.4)
    swayZ.setZ(i, .012 * t ** 1.4)
  }
  cloth.computeVertexNormals()
  if (sleeve) {
    cloth.morphTargetsRelative = true
    cloth.morphAttributes.position = [swayX, swayZ]
  }
  const part = new T.Mesh(cloth, material)
  part.name = (sleeve ? 'stripedSleeve' : 'rolledHem') + side
  return part
}

// Turn the crown of each sleeve up onto the shoulder. Share the shirt's
// skeleton at the seam so reaching with the arm also pulls the upper folds.
function setInSleeve(child: Person, shirt: T.SkinnedMesh, side: Side, knit: T.Material) {
  const { geometry, name } = cotton(short, side, knit)
  const sleeve = new T.SkinnedMesh(geometry, knit)
  sleeve.name = name
  const { position, uv } = geometry.attributes
  const { bones, boneInverses } = shirt.skeleton
  const torso = bones.indexOf(child.bones.torso), arm = bones.indexOf(child.bones[`arm${side}`])
  const bind = boneInverses[arm].clone().invert()
  const across = side === 'R' ? 1 : -1
  const cap = new T.Vector3(), p = new T.Vector3(), origin = new T.Vector3().setFromMatrixPosition(bind)
  const joints: number[] = [], weights: number[] = []
  const rotate = new T.Matrix3().setFromMatrix4(bind)
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const d = -p.y, upper = across * p.x
    const shoulder = 1 - smoothstep(d, -.035, .065)
    const pull = smoothstep(d, -.058, .064)
    cap.set(across * d, upper - .005, p.z + .003).add(origin)
    p.applyMatrix4(bind).lerp(cap, shoulder)
    // A few radiating folds below the seam, opening toward the elbow.
    const a = uv.getX(i) * tau
    const ripple = Math.sin(6 * a + 33 * d) * Math.sin(3 * a - 17 * d)
    p.y += .0019 * ripple * (1 - smoothstep(d, .002, .075))
    position.setXYZ(i, p.x, p.y, p.z)
    weights.push(1 - pull, pull, 0, 0)
    joints.push(torso, arm, 0, 0)
    for (const attr of geometry.morphAttributes.position!) {
      p.fromBufferAttribute(attr, i).applyMatrix3(rotate)
      attr.setXYZ(i, p.x, p.y, p.z)
    }
  }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geometry.computeVertexNormals()
  sleeve.bind(shirt.skeleton, shirt.bindMatrix)
  sleeve.boundingSphere = shirt.boundingSphere?.clone() ?? null
  sleeve.castShadow = sleeve.receiveShadow = true
  child.model.add(sleeve)
  return sleeve
}

// A looser back and a little extra cloth at the tucked waist. Preserve
// the collar, the shoulders and the weights on the seated figure.
function blouse(top: T.SkinnedMesh) {
  const geo = top.geometry = top.geometry.clone()
  const { position } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i) - .022
    const t = smoothstep(y, .68, .778) * (1 - smoothstep(y, .86, 1.024))
    const front = smoothstep(-z, .003, .048) * smoothstep(y, .8, .96) * (1 - smoothstep(y, 1.01, 1.058))
    const crease = Math.sin(129 * x + y * 30) + .76 * Math.cos(207 * x - y * 13)
    const drape = .0019 * crease * front * smoothstep(Math.abs(x), .008, .079)
    const angle = Math.atan2(z, x)
    const fall = .023 * Math.sin(angle * 11 + y * 12) + .014 * Math.sin(angle * 7 - y * 31)
    const gather = .054 * Math.cos(y * 93 + angle * 2) * (1 - smoothstep(y, .75, .83))
    position.setXYZ(i, x * (1 + t * (.115 + fall + gather)), y, .022 + z * (1 + t * (.21 + fall + gather)) + drape)
  }
  const cotton = top.material as T.MeshPhysicalMaterial
  cotton.color.multiplyScalar(1.31)
  cotton.bumpMap = ribs()
  cotton.bumpScale = .1
  geo.computeVertexNormals()
}

// The hands and shoes share the cast's limb map. Tint only the shoes,
// leaving the hands and the new bare forearms in one continuous material.
function slippers(mesh: T.SkinnedMesh, skin: boolean) {
  const material = mesh.material as T.MeshPhysicalMaterial
  const geometry = mesh.geometry = mesh.geometry.clone()
  const { position } = geometry.attributes
  const rgb = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const ink = new T.Color('#252226'), sole = new T.Color('#181818')
  if (skin) {
    bareArms(mesh, material)
    material.color.set('#fff4e3')
    material.emissiveMap = material.map
    material.emissive.setScalar(.022)
  }
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const tone = y < .016 ? sole : ink
    if (y < .09) rgb.setXYZ(i, tone.r, tone.g, tone.b)
    else rgb.setXYZ(i, 1, 1, 1)
  }
  material.vertexColors = true
  geometry.setAttribute('color', rgb)
}

export function wrappingClothes(child: Person) {
  const mesh = (part: string) => child.model.getObjectByName('mei' + part) as T.SkinnedMesh
  blouse(mesh('Top'))
  crewNeck(mesh('Top'), '#fff9ed')
  slippers(mesh('Bottom'), false)
  slippers(mesh('Limbs'), true)
  const knit = stripeKnit()
  const linen = new T.MeshStandardMaterial({ color: '#e7e1d3', roughness: .92, side: T.DoubleSide })
  const moves = sides.map(side => {
    const arm = child.bones[`arm${side}`], leg = child.bones[`knee${side}`]
    const sleeve = setInSleeve(child, mesh('Top'), side, knit)
    leg.add(cotton(roll, side, linen))
    const turn = new T.Quaternion(), down = new T.Vector3(), weights = sleeve.morphTargetInfluences!
    return (dt: number) => {
      // The hem hangs vertically as the arm turns. The shoulder stays sewn in place.
      down.set(0, -1, 0).applyQuaternion(arm.getWorldQuaternion(turn).invert())
      weights[0] = damp(weights[0], down.x, 13, dt)
      weights[1] = damp(weights[1], down.z, 13, dt)
    }
  })
  const band = new T.Mesh(new T.TorusGeometry(.027, .0021, 10, 48), new T.MeshStandardMaterial({ color: '#b5ae88' }))
  band.name = 'wristBand'
  band.rotation.x = Math.PI * .5
  band.position.set(.0038, child.bones.handR.position.y + .037, -.0006)
  child.bones.elbowR.add(band)
  return (dt: number) => { for (const move of moves) move(dt) }
}

// Flatten just the underside of the trouser legs against the existing seat.
// The legs stay planted, so fit once after the hips and knees have been posed.
export function seatCloth(child: Person, frame: T.Group, height: number) {
  const trousers = child.model.getObjectByName('meiBottom') as T.SkinnedMesh
  const { position } = trousers.geometry.attributes
  const scale = child.model.scale.y
  const rest = new T.Vector3(), p = new T.Vector3(), across = new T.Vector3(), axis = new T.Vector3()
  const turn = Math.cos(.12), skew = Math.sin(.12)
  const point = (i: number, x: number, y: number, z: number) =>
    trousers.applyBoneTransform(i, across.set(x, y, z).add(rest)).y
  for (let i = 0; i < position.count; i++) {
    rest.fromBufferAttribute(position, i)
    const y = trousers.getVertexPosition(i, p).y
    if (y * scale > height + .025 || y * scale < height - .09) continue
    frame.worldToLocal(trousers.localToWorld(p))
    const x = p.x + .06, z = p.z - .04
    const edge = Math.max(Math.abs(x * turn - z * skew), Math.abs(z * turn + x * skew))
    if (edge > .208) continue
    // Project the up direction into the weighted bind frame of this vertex.
    axis.set(point(i, 1, 0, 0) - y, point(i, 0, 1, 0) - y, point(i, 0, 0, 1) - y)
    const push = Math.max(0, height + .0012 - p.y) * (1 - smoothstep(edge, .162, .208))
    rest.addScaledVector(axis, push / (scale * axis.lengthSq()))
    position.setXYZ(i, rest.x, rest.y, rest.z)
  }
  trousers.geometry.computeVertexNormals()
}
