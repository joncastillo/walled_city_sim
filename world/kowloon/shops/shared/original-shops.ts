import { nameDentist } from './lane-docs'
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { textureURL } from '../../../../engine/quality'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { settle, shareMaterials } from './settle'
import { wahSingKeeper } from '../../../../components/characters/people/shopkeeper'
import { loadCrowd } from '../../../../components/characters/people'
import sundry from './original/sundry.glb?url'
import dentist from './original/dentist.glb?url'
import { projectUVs, wearMap } from '../../../../components/props/workshop-goods'
import wahAtlas from './prints/wahsing-atlas.webp'
import wahWalls from './prints/wahsing-walls.webp'
import clinicAtlas from './prints/dentist-atlas.webp'
import chart0 from './prints/dentist-chart0.webp'
import chart1 from './prints/dentist-chart1.webp'
import chart2 from './prints/dentist-chart2.webp'
import clinicPapers from './prints/dentist-papers.webp'

// Shops modelled from scratch in Blender and exported as one small GLB each (G65, G69). The model's shop runs towards
// -z, the room frame runs towards +z, so it is turned half a turn. Warm lamps are added here because lights do not export.
const files = { store: sundry, dentist }
const cache = new Map<string, Promise<T.Group>>()

// The finer prints (P-H3-Image paintings and redrawn labels, tools-project/shop-prints.py) laid over the model's
// own sheets, which they match square for square. Low keeps the model's smaller pictures.
const prints: Record<keyof typeof files, [RegExp, string][]> = {
  store: [[/^tex_atlas_/, wahAtlas], [/^tex_walls_shaded/, wahWalls]],
  dentist: [[/^tex_atlas_/, clinicAtlas], [/^tex_clinic_chart0/, chart0], [/^tex_clinic_chart1/, chart1], [/^tex_clinic_chart2/, chart2], [/^tex_clinic_paper/, clinicPapers]],
}
async function reprint(model: T.Group, kind: keyof typeof files) {
  const maps = new Map<string, Promise<T.Texture>>(), waiting: Promise<void>[] = []
  model.traverse(o => {
    const mat = (o as T.Mesh).material as T.MeshStandardMaterial | undefined
    // The small solid goods are coloured by vertex only: give them wear and grain.
    if (mat?.name === 'shop_vcol') {
      projectUVs((o as T.Mesh).geometry)
      mat.map = wearMap()
      mat.needsUpdate = true
    }
    const picture = mat && prints[kind].find(([like]) => like.test(mat.name))?.[1]
    if (!mat || !picture) return
    if (!maps.has(picture)) maps.set(picture, new T.TextureLoader().loadAsync(picture).then(map => {
      map.flipY = false
      map.colorSpace = T.SRGBColorSpace
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 8
      return map
    }))
    waiting.push(maps.get(picture)!.then(map => { mat.map = map; mat.needsUpdate = true }))
  })
  await Promise.all(waiting)
  return model
}

// The Wah Sing keeper sits behind the counter over the accounts and looks up when someone comes in.
function shopkeeper(room: T.Group) {
  loadCrowd().then(() => {
    const keeper = wahSingKeeper(), root = room.parent!, at = new T.Vector3()
    keeper.model.position.set(-.3, 0, 2.68)
    keeper.model.userData.live = true
    room.add(keeper.model)
    ;(root.userData.tickers ??= []).push((time: number, dt: number, eye: T.Vector3) => {
      keeper.model.visible = room.getWorldPosition(at).distanceToSquared(eye) < 100
      if (keeper.model.visible) keeper.update(time, dt, eye)
    })
    keeper.update(0, 0, at.set(0, 100, 0))
  })
}

// The doorway every original shop shares: a worn concrete sill across the front, chipped along its nosing, with the
// grime that collects against it and the dark tracks of feet in the middle. Inferred, not copied from a photograph.
function threshold(room: T.Group, model: T.Object3D) {
  room.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(model).applyMatrix4(room.matrixWorld.clone().invert())
  const wide = Math.min(box.max.x - box.min.x, 4.2) - .1, x = (box.min.x + box.max.x) / 2, z = box.min.z
  const stone = new T.MeshStandardMaterial({ color: '#77736a', roughness: .8, map: wearMap() })
  const nosing = new T.MeshStandardMaterial({ color: '#9b968a', roughness: .5, map: wearMap() })
  const part = (geo: T.BufferGeometry, m: T.Material, u: number, y: number, w: number) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(u, y, w)
    room.add(mesh)
  }
  // Laid in three lengths of slightly different height, so the joints show.
  for (const [k, high] of [.042, .034, .046].entries()) {
    part(new T.BoxGeometry(wide / 3 - .012, high, .2), stone, x + (k - 1) * wide / 3, high / 2, z + .04)
    part(new T.CylinderGeometry(.012, .012, wide / 3 - .04 - k * .05, 8).rotateZ(Math.PI / 2), nosing, x + (k - 1) * wide / 3, high - .006, z - .06)
  }
  const dirt = new T.MeshBasicMaterial({ color: '#0d0a06', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 32, c => {
    const fade = c.createLinearGradient(0, 0, 0, 32)
    fade.addColorStop(0, 'rgba(255,255,255,0)'); fade.addColorStop(1, 'rgba(255,255,255,.7)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 32)
  }) })
  part(new T.PlaneGeometry(wide, .22).rotateX(-Math.PI / 2).rotateY(Math.PI), dirt, x, .006, z - .17)
}

// Three leaves vertex colours out of the glow. On goods coloured that way a white glow washed red pails, dark washing
// and brown bottles out to pale, so their glow is tinted by the same colour.
function glowInColour(mat: T.MeshStandardMaterial) {
  if (mat.userData.glowInColour) return
  mat.userData.glowInColour = true
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
        totalEmissiveRadiance *= vColor.rgb;
      #endif`)
  }
  mat.customProgramCacheKey = () => 'glow-in-colour'
  mat.needsUpdate = true
}

export function originalShop(room: T.Group, kind: 'store' | 'dentist', low: boolean, dress?: (model: T.Group) => void) {
  const url = textureURL(kind === 'store' ? 'sundry.glb' : 'dentist.glb', files[kind])
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).then(g => low ? g.scene : reprint(g.scene, kind)))
  const fitted = cache.get(url)!.then(source => {
    const model = source.clone(true)
    model.rotation.y = Math.PI
    model.traverse(o => {
      const mesh = o as T.Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as T.MeshStandardMaterial
      if (mat.name === 'shop_glass' || mat.name === 'shop_glint') { mat.transparent = true; mat.depthWrite = false }
      if (mat.name.includes('clinic_paper')) mesh.position.y -= .126 // rest on the casts below
      if (mat.name === 'shop_glint') { mat.emissive = new T.Color('#dfe8e4'); mat.emissiveIntensity = .25 } // daylight on the panes
      // Printed goods, paper and tiles carry a little of their own colour, standing in for bounce light (Low has no lamps here).
      if (mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.emissive = mat.color.clone(); mat.emissiveIntensity = .1; mat.needsUpdate = true }
      if (mat.vertexColors) glowInColour(mat)
      if (/^tex_clinic_(mosaic|sign|side|stripe)/.test(mat.name)) { mat.emissive.multiply(new T.Color('#ffdcae')); mat.emissiveIntensity = .34 } // warm daylight on the clinic's street front (P05)
      if (mat.name.startsWith('tex_clinic_basin')) mat.emissiveIntensity = 0 // wet stone takes only the light that falls on it
      if (mat.name === 'shop_glow') { mat.emissive = new T.Color('#fff2cc'); mat.emissiveIntensity = .7 }
      if (low && mat.name === 'shop_glass') mesh.visible = false
    })
    // The fitted room never moves; unmerged it was several hundred draw calls.
    if (kind === 'dentist') {
      nameDentist(model)
      dress?.(model)
    }
    shareMaterials(model)
    settle(model)
    room.add(model)
    threshold(room, model)
  })
  if (kind === 'store') shopkeeper(room)
  if (!low) {
    // One light inside: a daylight tube in the clinic, a warm bulb under the enamel shade over the sundry counter.
    const lamp = kind === 'store' ? new T.PointLight('#ffc47a', 1.6, 4.5, 1.6) : new T.PointLight('#fff0d8', 6, 9, 1.6)
    if (kind === 'store') lamp.position.set(-.55, 2.12, 1.95)
    else lamp.position.set(-.55, 2.6, 1.5) // warm, between the chair's lamp and the tube, so the corners fall off
    room.add(lamp)
    if (kind === 'dentist') {
      // A low afternoon sun from one side, so the street front is not flat.
      const sun = new T.PointLight('#ffcf8a', 4.5, 5, 1.6)
      sun.position.set(1.9, 2.5, -1.7)
      room.add(sun)
    }
  }
  return fitted
}
