import * as T from 'three'
import { fitSurface, type PortraitFit } from './fit-surface'
import { upperLashes } from './lashes'
import { sweptHair } from './swept-hair'

// Calibrated on the fitted portrait meshes in bind millimetres.
const companion: PortraitFit = {
  grain: .31, warmth: 1, closure: 1.46, tuck: -.00009, iris: [.96, .917, .933, .00038],
  lid: { lower: [27.8, 1461.2, .65, 2.82], upper: [8.27, .05, 3.39, 1.86] },
}
// Keep each worker's own painted features. The clean head separates ears,
// hair and face. Lid heights come from the opening on each fitted mesh.
const grey: PortraitFit = {
  grain: .33, warmth: 1, closure: 1.29, tuck: -.00009, iris: [1, .975, .933, .00039],
  lid: { lower: [28.71, 1461.09, .25, 2.35], upper: [7.34, .23, 3.44, 1.94] },
}

const plum: PortraitFit = {
  grain: .32, warmth: 1, closure: 1.44, tuck: -.0001, iris: [1.022, .978, .933, .00034],
  lid: { lower: [27.57, 1461.06, .42, 3.01], upper: [8.57, .38, 3.84, 1.96] },
}
const blue: PortraitFit = {
  grain: .31, warmth: 1, closure: 1.22, tuck: -.00009, iris: [1.029, .995, .933, .00035],
  lid: { lower: [27.54, 1461.39, .3, 1.9], upper: [6.55, .38, 3.37, 1.87] },
}
const yellow: PortraitFit = {
  grain: .36, warmth: 1, closure: 1.26, tuck: -.0001, iris: [1.026, .996, .933, .00038],
  lid: { lower: [27.94, 1461.08, -.11, 2.1], upper: [6.73, -.16, 3.52, 1.93] },
}

export function residentPortrait(id?: string) {
  if (id === 'street-front-b6') return companion
  if (id === 'packing-woman-a') return grey
  if (id === 'packing-woman-b') return plum
  if (id === 'passage-table-woman') return blue
  if (id === 'passage-back-worker') return yellow
}

const mother: PortraitFit = {
  grain: .28, warmth: 1, closure: 1.24, tuck: -.00009, iris: [1, .965, .9329, .0006],
  lid: { lower: [29.65, 1460.17, .26, 3.28], upper: [8.81, .35, 3.885, 2.08] },
}
const hairdresser: PortraitFit = {
  grain: .39, warmth: 1, closure: 1.41, tuck: -.0001, iris: [1.052, 1.081, .93265, .00076],
  lid: { lower: [32.2, 1577.57, .215, 2.546], upper: [9.05, .12, 2.76, 1.69] },
}

export function adultPortrait(id: string | undefined) {
  return id === 'mei-mum' ? mother : id === 'salon-barber' ? hairdresser : undefined
}

// The last few millimetres at each corner close from both rims.
// Use the bind height, so the adjustment follows turns and head tilts.
function corners(head: T.SkinnedMesh, mesh: T.BufferGeometry, fit: PortraitFit, mum: boolean) {
  const position = mesh.attributes.position
  const lid = mesh.morphAttributes.position![head.morphTargetDictionary!.blink]
  const { smoothstep } = T.MathUtils
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(Math.abs(position.getX(i)) * 1000 - fit.lid.lower[0])
    const y = position.getY(i) * 1000 - (mum ? 1465 : 1582)
    if (x < 5 || x > 18 || Math.abs(y) > 10 || position.getZ(i) > (mum ? -.02 : -.08)) continue
    const side = smoothstep(x, 5, 10) * (1 - smoothstep(x, 13, 18))
    const travel = side * (1 - smoothstep(Math.abs(y), 4, 10)) * (mum ? .00071 : .00112)
    const upper = smoothstep(-lid.getY(i) * 1000, .26, 1.2)
    const lower = smoothstep(-y, 0, 1.15) * (1 - smoothstep(-y, 3, 7))
    lid.setY(i, lid.getY(i) + travel * (.56 * lower * (1 - upper) - upper))
    lid.setZ(i, lid.getZ(i) + travel * (.23 * upper - .15 * lower))
  }
}

export function wearPortrait(model: T.Group, fit: PortraitFit) {
  const mum = fit !== hairdresser, name = mum ? 'mum' : 'barber'
  const fitted = mum && fit !== mother
  const head = model.getObjectByName(name + 'Head') as T.SkinnedMesh
  const eyes = model.getObjectByName(name + 'Eyes') as T.SkinnedMesh
  const mouth = model.getObjectByName(name + 'Mouth') as T.SkinnedMesh
  if (!fitted) head.userData.face = mum ? 'mei-mum' : 'salon-barber'
  else {
    for (const slot of ['Hair', 'Strands']) {
      const previous = model.getObjectByName(name + slot)
      if (previous) previous.visible = false
    }
  }
  for (const part of [head, eyes]) {
    const geometry = fitted ? part.geometry : part.geometry.clone()
    fitSurface(part, geometry, fit)
    if (part === head) corners(head, geometry, fit, mum)
    part.geometry = geometry
  }
  // Use the fitted atlas for skin, moving eyes and mouth. Each tier has
  // already been sized offline. Do not shrink the face a second time.
  const skin = head.material as T.MeshPhysicalMaterial
  skin.map!.userData.keepSize = true
  if (skin.normalMap) skin.normalMap.userData.inView = true
  skin.vertexColors = !fitted && head.geometry.hasAttribute('color')
  // Keep the tangent map active for the creases, eyelids and pores.
  skin.normalScale.setScalar(fitted ? .13 : .32)
  skin.color.set(fitted ? '#fff9f4' : mum ? '#f1e6dc' : '#f0e6d9')
  skin.specularIntensity = .36
  skin.emissive.copy(skin.color).multiplyScalar(mum ? .112 : .09)
  for (const part of [eyes, mouth]) {
    const material = part.material as T.MeshPhongMaterial | T.MeshPhysicalMaterial
    material.map = skin.map
    if (material.emissiveMap) material.emissiveMap = skin.map
  }
  const cut = fit === grey ? 'round' : fit === plum ? 'flipped' : fit === blue ? 'cropped' : undefined
  sweptHair(head, mum, fit === companion, cut)
  upperLashes(head, fit.lid, head.morphTargetDictionary!.blink)
}
