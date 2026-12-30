import { describe } from '../../../../engine/entities'
import { sandals, workClothes } from './work-clothes'
import { rolledSleeves, sleeveCuffs } from './sleeves'
import { jacket } from './jacket'
import { bareWrist, bangle } from './packing-wrist'
import { blouse, type Sleeve } from './blouse'
import { barePressed, handTone, leatherShoes } from './finish'
import { lipShapes } from './lip-shapes'
import { speechGesture } from './speech-gesture'
import { addWrinkles } from './wrinkles'
import { lightGraphics, desktopHigh, textureURL, tier } from '../../../../engine/quality'
import { preserveTextureSources } from '../../../../engine/phone-textures'
import customerHead from '../worker/customer-head.glb?url'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import full from './people.glb?url'
import mum from './mum.glb?url'
import mumHead from './mum-head.glb?url'
import { adultPortrait, residentPortrait, wearPortrait } from './adult-portrait'
import crowd from './crowd.glb?url'
import clinic from './clinic.glb?url'
import { eyes, glance } from './eyes'
import { closableLids } from './lids'
import { childProfile } from './children'
import { tiedHair } from './tied-hair'
import { bunHair } from './bun-hair'
import { prepareMei, wearFace } from './faces'
import { performanceFor } from './expression'
import { mouthAt, type Cue } from './mouth'
import { reach, straighten, type Side } from './skeleton'
import { fingersOf } from './hand'

export { HAND_SHAPES, mixShapes, rod, block, either, within, type FingerName, type HandShape, type HandShapeName, type Solid } from './hand'

export type PersonName = 'keeper' | 'barber' | 'customer' | 'mei' | 'mum' | 'porter' | 'clerk' | 'elder' | 'patient' | 'nurse' | 'boy' | 'surgeon'
export type Clothes = { top?: string, bottom?: string, vest?: 'shorts' | 'trousers', bare?: boolean, boots?: boolean, rolled?: boolean | 'fitted', jacket?: string, stringVest?: boolean,
  /** Bare forearms in the figure's own hand colour, and leather shoes of this colour. */
  ownSkin?: boolean, shoes?: string, blouse?: Sleeve,
  /** This one person's face, by the id it was made under (tools/faces/pack.py). */
  face?: string,
  /** Multipliers on the cast's skin and hair pictures, in linear light, to tell figures that share a head apart. */
  skin?: [number, number, number], hair?: [number, number, number] }

// The Mid files keep the full rig and mesh with smaller embedded face maps.
function castURL(key: string, file: string) {
  return textureURL(key, file, tier === 'high' && !desktopHigh ? 'mid' : tier)
}

let source: T.Group | undefined
function keepCast(root: T.Group) {
  if (lightGraphics) preserveTextureSources(root)
  return root
}

export async function loadPeople(family = false) {
  const loader = new GLTFLoader()
  const people = source ?? loader.loadAsync(castURL('people.glb',full)).then(asset => keepCast(asset.scene))
  // Avoid decoding both character files alongside the shop models on recovery.
  if (lightGraphics) await people
  const [cast, home] = await Promise.all([
    people, family && !source?.getObjectByName('mum') ? loader.loadAsync(castURL('mum.glb',mum)) : null,
    prepareMei(),
  ])
  source = cast
  if (home) source.add(keepCast(home.scene))
  await loadOwnHeads(loader, family)
}

// Spare people for streets and stairs. Call after loadPeople. The file is loaded on demand for the active tier.
let crowdLoading: Promise<unknown> | undefined
export async function loadCrowd() {
  if (!source) throw Error('Call loadPeople first')
  if (source.getObjectByName('porter')) return
  const cast = source
  crowdLoading ??= new GLTFLoader().loadAsync(castURL('crowd.glb', crowd))
    .then(asset => cast.add(keepCast(asset.scene))).finally(() => { crowdLoading = undefined })
  await crowdLoading
}

// The shared child rig and the people in the 7 / F doctors' rooms.
let clinicLoading: Promise<unknown> | undefined
export async function loadClinicCast() {
  if (!source) throw Error('Call loadPeople first')
  if (source.getObjectByName('patient')) return
  const cast = source
  clinicLoading ??= new GLTFLoader().loadAsync(castURL('clinic.glb', clinic))
    .then(asset => cast.add(keepCast(asset.scene))).finally(() => { clinicLoading = undefined })
  await clinicLoading
}

// Heads made from one person's own reference picture. Only that person is given one; others built from the same
// cast figure keep the cast's head. Mei's head is painted on the cast figure itself (people.py).
export const ownHeads: { customer?: T.Group, mum?: T.Group } = {}
async function loadOwnHeads(loader: GLTFLoader, family: boolean) {
  if (family && !ownHeads.mum) {
    ownHeads.mum = (await loader.loadAsync(textureURL('mum-head.glb', mumHead))).scene
    // Keep bind data available for residents who arrive after the home has streamed out.
    for (const slot of ['Head', 'Eyes', 'Mouth']) {
      const part = ownHeads.mum.getObjectByName('mum' + slot) as T.Mesh
      part.geometry.userData.live = true
    }
  }
  ownHeads.customer ??= (await loader.loadAsync(textureURL('customer-head.glb', customerHead))).scene
}

const wind = { value: 0 }
// Tips drift in a light draught, each strand a little out of step.
function breeze(material: T.Material) {
  material.onBeforeCompile = shader => {
    shader.uniforms.wind = wind
    shader.vertexShader = 'uniform float wind;\nattribute vec2 uv1;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfloat tip = uv1.x * uv1.x;\ntransformed.x += sin(wind * 2.1 + uv1.y * 17.0) * tip * 0.0035;\ntransformed.z += sin(wind * 3.3 + uv1.y * 29.0) * tip * 0.0025;')
  }
}


function dress(material: T.MeshStandardMaterial, clothes: Clothes, name = '', ownPortrait = false) {
  // Blender numbers repeated names, such as Hair.001.
  const { map } = material, slot = material.name.split('.')[0]
  // A lamp reflected in the eye keeps a face from looking blank.
  if (slot === 'Eyes') {
    const fitted = ownPortrait || (!!clothes.face && !!childProfile(clothes.face))
    // The clerk has the stock iris UVs. Keep the reflected lamp on
    // that island, without the lower rim from the fitted child atlas.
    const id = clothes.face
    if (id === 'wrapping-woman' || id === 'packing-sack-man' ||
        id?.startsWith('packing-ladder-') || id === 'passage-walker') return eyes(map, .9)
    return eyes(map, name === 'mei' || fitted ? 1 : name === 'boy' ? .65 : 0, fitted)
  }
  const copy = new T.MeshPhysicalMaterial({ map, normalMap: material.normalMap, roughness: material.roughness })
  // Overhead tubes would otherwise bleach dark hair and cheeks.
  if (slot === 'Strands') { copy.normalMap = null; if (material.userData.name === 'keeperStrands') copy.color.set('#c9c9cc'); copy.side = T.DoubleSide; copy.specularIntensity = .3; breeze(copy) }
  if (slot === 'Head') { copy.color.set(name === 'mei' ? '#d4cbb7' : '#d3cac4'); copy.roughness = .7; copy.specularIntensity = .22 }
  if (slot === 'Head' && name === 'mei') copy.normalScale.setScalar(.48)
  if (clothes.face === 'wrapping-woman') {
    if (slot === 'Head') {
      copy.color.set('#f2e6de')
      copy.normalScale.setScalar(.26)
      copy.specularIntensity = .36
    }
    if (slot === 'Limbs') copy.color.set('#dccebf')
  }
  if (slot === 'Limbs' && clothes.blouse) {
    copy.color.set('#e3d5c7')
    bareWrist(copy)
  }
  if (slot === 'Hair') { copy.roughness = .8; copy.specularIntensity = .15 }
  // Uncle Keung's hands are seen close by candle light: keep them the tone of his face.
  if (slot === 'Limbs' && name === 'keeper') { copy.color.set('#c6b2a6'); copy.specularIntensity = .2 }
  if (slot === 'Mouth') copy.color.set('#9a8a88')
  if (slot === 'Top') copy.color.set(clothes.top ?? '#d8d0bd')
  if (slot === 'Bottom') copy.color.set(clothes.bottom ?? '#39383a')
  if (clothes.skin && (slot === 'Head' || slot === 'Limbs')) copy.color.multiply(new T.Color(...clothes.skin))
  if (clothes.hair && (slot === 'Hair' || slot === 'Strands')) copy.color.multiply(new T.Color(...clothes.hair))
  if (slot === 'Hair') {
    copy.alphaTest = .012
    copy.transparent = true
    copy.depthWrite = false
    copy.side = T.DoubleSide
  }
  return copy
}

// Feet at the origin, facing -Z, in metres. Turn the bones to pose the body.
const held = new T.Quaternion(), turn = new T.Quaternion(), above = new T.Quaternion(), none = new T.Quaternion()
const knuckles = new T.Vector3(), along = new T.Vector3()

// own is a file with a head of this figure's own (tools/faces/own_head.py): its parts stand in for the cast's.
export function person(name: PersonName, clothes: Clothes = {}, own?: T.Object3D) {
  if (!source) throw Error('Call loadPeople before adding a person')
  const original = source.getObjectByName(name)!
  const { bones, rest, curl, inverse } = straighten(original, name)
  const model = new T.Group(), faces: T.Mesh[] = []
  describe(model, 'person', name)
  model.add(bones.hips)
  model.updateMatrixWorld(true)
  let gaze: T.Vector2 | undefined
  const child = clothes.face ? childProfile(clothes.face) : undefined
  const portrait = own && adultPortrait(clothes.face)
  const template = name === 'mum' ? ownHeads.mum : undefined
  const resident = template && residentPortrait(clothes.face)
  const bob = resident && clothes.face === 'street-front-b6'
  let wrinkle: ReturnType<typeof addWrinkles> | undefined
  // The hand colour is wanted before the shirt is made.
  let skinTone: T.Color | null = null
  if (clothes.ownSkin) original.traverse(part => {
    if (part instanceof T.SkinnedMesh && part.material.name.startsWith('Limbs') && part.material.map)
      skinTone = handTone(part.geometry, part.material.map, part.skeleton.bones.map(b => b.name.slice(name.length + 1) as keyof typeof bones))
  })
  // Painted arms and legs take the same tone as the face.
  if (clothes.skin) (skinTone as T.Color | null)?.multiply(new T.Color(...clothes.skin))
  original.traverse(shared => {
    if (!(shared instanceof T.Mesh)) return
    if (portrait && /(?:Hair|Strands)$/.test(shared.name)) return
    const part = (own?.getObjectByName(shared.name) ?? shared) as typeof shared
    const look = dress(part.material, clothes, name, !!portrait || !!resident)
    if (look instanceof T.MeshPhongMaterial) gaze = look.userData.gaze
    // The GLB already contains the portrait map sized for this tier.
    if (part.material.name.startsWith('Head') && look.map)
      look.map.userData.tierSized = true
    if (part.material.name.startsWith('Head') &&
        look instanceof T.MeshPhysicalMaterial && new URLSearchParams(location.search).get('wrinkles') !== 'off')
      wrinkle = addWrinkles(look, tier === 'low' && name !== 'mei', name, resident ?? portrait ?? child?.portrait)
    if (name === 'mei' && look instanceof T.MeshPhysicalMaterial && /^(Top|Bottom|Limbs)/.test(part.material.name)) {
      // Mei moves between shops and dark stairs. Let local lights and probes shade her.
      const cloth = !part.material.name.startsWith('Limbs')
      look.specularIntensity = cloth ? .12 : .21
      if (!cloth) look.color.set('#b6ad9c')
      else look.roughness = .86
    }
    // Stationary characters retain their soft reflected fill.
    if (name !== 'mei' && look instanceof T.MeshPhysicalMaterial &&
        (name === 'mum' || /^(Head|Limbs|Strands)/.test(part.material.name))) {
      look.emissiveMap = look.map
      look.emissive.copy(look.color).multiplyScalar(name === 'mum' ? .17 : clothes.face === 'wrapping-woman' ? .125 : .09)
    }
    // Beside skin painted from a photo, the cast's unlit eyes and teeth read as black holes: give them some fill.
    if (part !== shared && /^(Eyes|Mouth)/.test(part.material.name)) {
      const inner = look as T.MeshPhongMaterial
      inner.emissiveMap = inner.map
      inner.emissive.set('#ffffff').multiplyScalar(part.material.name.startsWith('Eyes') ? .16 : .3)
    }
    let mesh: T.Mesh
    if (part instanceof T.SkinnedMesh) {
      const joints = part.skeleton.bones.map(b => b.name.slice(name.length + 1) as keyof typeof bones)
      const flatNeck = name === 'porter' && !!clothes.face?.startsWith('street-') && part.material.name.startsWith('Top')
      let geometry = clothes.vest && look instanceof T.MeshPhysicalMaterial && /^(Top|Bottom|Limbs)/.test(part.material.name)
        ? workClothes(part.geometry, look, clothes.vest === 'shorts', {
          flatNeck, bare: clothes.bare, boots: clothes.boots, tone: skinTone, string: clothes.stringVest,
        }) : part.geometry
      if (clothes.ownSkin && clothes.vest && part.material.name.startsWith('Top'))
        geometry = barePressed(geometry, joints, rest, flatNeck ? clothes.vest : undefined)
      if (clothes.rolled && look instanceof T.MeshPhysicalMaterial && part.material.name.startsWith('Top'))
        geometry = rolledSleeves(part.geometry, look, joints, rest, skinTone, clothes.rolled === 'fitted')
      if (clothes.shoes && look instanceof T.MeshPhysicalMaterial && /^(Limbs|Bottom|Top)/.test(part.material.name))
        leatherShoes(look, clothes.shoes)
      const skin = new T.SkinnedMesh(geometry, look)
      skin.bind(new T.Skeleton(joints.map(j => bones[j]), joints.map(inverse)), new T.Matrix4())
      // Cover crouching, reaching and walking in model space, even off the street.
      skin.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2)
      model.add(mesh = skin)
    } else {
      mesh = new T.Mesh(part.geometry, look)
      mesh.position.copy(rest.get('head')!).negate()
      bones.head.add(mesh)
    }
    mesh.name = part.name
    const lit = mesh.material as T.MeshPhysicalMaterial, unpainted = lit.map
    const blink = part.morphTargetDictionary?.blink
    const skinned = mesh.material as T.MeshPhysicalMaterial
    if (!portrait && blink !== undefined && skinned.map && part.geometry.index) {
      skinned.map = closableLids(skinned.map, part.geometry, blink, part !== shared || name === 'mei')
    }
    if (part !== shared && lit.emissiveMap === unpainted) lit.emissiveMap = lit.map
    if (part.morphTargetDictionary) {
      mesh.morphTargetDictionary = part.morphTargetDictionary
      mesh.morphTargetInfluences = part.morphTargetInfluences!.map(() => 0)
      faces.push(mesh)
    }
  })
  if (name === 'mei') {
    // The eyes, teeth and strands read separate regions of the same atlas.
    // Share the lid canvas so the phone uploads only one full-size copy.
    const material = (slot: string) => (model.getObjectByName('mei' + slot) as T.Mesh).material as T.MeshPhysicalMaterial
    const head = material('Head')
    for (const slot of ['Eyes', 'Mouth', 'Strands']) material(slot).map = head.map
    // Keep the desktop portrait through the repeated phone texture passes.
    for (const map of [head.map, head.normalMap, head.roughnessMap, material('Fringe').map]) {
      if (map) map.userData.keepSize = true
    }
    if (head.normalMap) head.normalMap.userData.inView = true
    if (head.roughnessMap) head.roughnessMap.userData.inView = true
  }
  const moveShirt = name !== 'mum' ? undefined
    : clothes.blouse ? blouse(model, clothes.top, clothes.blouse)
      : bob ? blouse(model, '#e1d3b7') : portrait ? blouse(model) : undefined
  if (clothes.face === 'packing-woman-a') bangle(bones, rest, inverse)
  let moveHair: ReturnType<typeof tiedHair> | undefined
  if (portrait) wearPortrait(model, portrait)
  else if (clothes.face) {
    const worn = (slot: string) => model.getObjectByName(name + slot) as T.Mesh
    const fitted = template && resident && { template, finish: () => wearPortrait(model, resident) }
    wearFace(clothes.face, { Head: worn('Head'), Eyes: worn('Eyes'), Mouth: worn('Mouth') }, fitted)
    if (clothes.face === 'tobacco-child') bunHair(worn('Head') as T.SkinnedMesh, bones)
    if (clothes.face === 'wrapping-girl') moveHair = tiedHair(worn('Head') as T.SkinnedMesh, bones)
  }
  // Scale the head as a unit so the hair, ears and moving lids stay aligned.
  if (name === 'mei') bones.head.scale.set(.934, .989, .975)
  const now: Record<string, number> = {}, goal: Record<string, number> = {}
  for (const face of faces) for (const key in face.morphTargetDictionary) now[key] = 0
  // Worn over the figure's own top, which comes off once the jacket has been fitted to it.
  if (clothes.jacket) jacket(model, bones, clothes.jacket)
  if (clothes.rolled) sleeveCuffs(bones, clothes.top ?? '#d8d0bd', clothes.rolled === 'fitted')
  if (clothes.vest && !clothes.boots) sandals(bones, inverse, clothes.vest === 'shorts', skinTone)
  const gesture = speechGesture(bones, name)
  const fingers = fingersOf(bones, curl)
  let perform: ReturnType<typeof performanceFor>
  let cues: Cue[] | null = null, clock = () => 0
  const aim = new T.Vector2()
  // Pavement poses own the neck and torso. They only need the moving
  // eyes and expressions, without applying the speech gesture as well.
  let lastFold = 0
  function updateFace(time: number) {
    if (bob) {
      moveShirt?.(time, T.MathUtils.clamp(time - lastFold, 0, .1))
      lastFold = time
    }
    now.blink = glance(name, time, gaze, child?.firstBlink)
    // The upper lids follow the irises down the page, including between blinks.
    if (((portrait || resident) && name === 'mum') || clothes.face === 'wrapping-woman') now.blink += (1 - now.blink) * .2 * T.MathUtils.smoothstep(-aim.y, .002, .009)
    gaze?.add(aim)
    wrinkle?.(now)
    for (const face of faces) for (const key in face.morphTargetDictionary)
      face.morphTargetInfluences![face.morphTargetDictionary[key]] = now[key]
  }
  return {
    updateFace,
    // Where the eyes are turned, in iris texture units on top of their own small darts.
    aim,
    restAnkles: { L: rest.get('ankleL')!, R: rest.get('ankleR')! },
    model, bones, curl, head: bones.chin as T.Object3D,
    reach: (side: Side, target: T.Vector3, elbow?: T.Vector3) => reach(bones, side, target, elbow),
    // Turn the wrist so the fingers wrap a rod lying along axis (in the world), and give the point in the world
    // the rod should pass through. Call after reach, with the matrices up to date.
    grip(side: Side, axis: T.Vector3, out: T.Vector3) {
      const hand = bones[`hand${side}`]
      hand.rotation.set(0, 0, 0)
      hand.updateWorldMatrix(true, false)
      hand.getWorldQuaternion(held)
      knuckles.copy(curl[side]).applyQuaternion(held).normalize()
      along.copy(axis).normalize()
      if (knuckles.dot(along) < 0) along.negate()
      turn.setFromUnitVectors(knuckles, along)
      // No wrist goes further than this.
      const angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w)))
      if (angle > 1.7) turn.slerp(none, 1 - 1.7 / angle)
      hand.parent!.getWorldQuaternion(above).invert()
      hand.quaternion.copy(above).multiply(turn).multiply(held)
      hand.updateWorldMatrix(false, true)
      // Just past the knuckles, on the side the fingers close towards.
      out.set(curl[side].z, 0, -curl[side].x).multiplyScalar(.022)
      out.y -= .085
      return hand.localToWorld(out)
    },
    // Zero is an open hand and one is a fist. All four fingers curl together; the thumb is left as it is.
    close(side: Side, amount: number) {
      bones[`grip${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.15)
      bones[`tips${side}`].quaternion.setFromAxisAngle(curl[side], amount * 1.5)
    },
    // Separate fingers (hand.ts): finger(side, 'index', bend, spread), thumb(side, bends), a whole named shape such
    // as shape(side, 'pinch'), and tip(side, 'index', out) for where a fingertip is in the world.
    // wrap(side, solid) closes the fingers until they touch a thing and gives the shape; fingerTo() bends one finger to a point.
    finger: fingers.finger, thumb: fingers.thumb, shape: fingers.shape, tip: fingers.tip, wrap: fingers.wrap, fingerTo: fingers.fingerTo, jointsIn: fingers.jointsIn,
    get talking() { return cues !== null },
    // The clock gives seconds into the recording, so lips follow the sound itself.
    say(next: Cue[], seconds: () => number, direction = '') {
      lipShapes(source!, model, name, now)
      cues = next
      clock = seconds
      gesture.begin(direction)
      perform = performanceFor(direction, cues)
    },
    hush() { cues = null },
    update(time: number, dt: number, smile = 0) {
      wind.value = time
      moveHair?.(time, dt)
      if (!bob) moveShirt?.(time, dt)
      gesture.update(dt, cues ? clock() : null)
      for (const key in now) goal[key] = 0
      if (cues) {
        const seconds = clock()
        mouthAt(cues, seconds, goal)
        perform(seconds, goal)
      } else {
        if (name === 'keeper') goal.pp = .32 * (1 - smile)
        goal.smile = smile
        goal.cheeks = .55 * smile
      }
      for (const key in now) {
        const speed = /^(smile|frown|knit|worry|brows|cheeks)$/.test(key) ? 9 : 32
        now[key] = T.MathUtils.damp(now[key], goal[key], speed, dt)
      }
      updateFace(time)
    },
  }
}
export type Person = ReturnType<typeof person>
