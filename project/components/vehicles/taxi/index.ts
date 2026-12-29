// The urban taxi of 1989, a Nissan Cedric Y30 sedan, and the private cars that share its shell.
// The shapes come from model.py (taxi.glb, taxi-phone.glb). This file gives each material name its finish.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { canvasMap } from '../../../materials/canvas-map'
import { sceneImage } from '../../../../engine/scene-image'
import { hold } from '../../../materials/painted'
import { streetReflection } from '../../../materials/shop-reflection'
import { tier } from '../../../../engine/quality'
import { atlasUV, bodywork, flutes, glossMap, paneDirt, treadMap } from './wear'
import { parkedTyres } from './tyres'
import url from './taxi.glb?url'
import phoneUrl from './taxi-phone.glb?url'
import signUrl from './paint/roof-sign.webp'
import cardUrl from './paint/fare-card.webp'

type Shape = { group: string, name: string, geometry: T.BufferGeometry }
let shapes: Shape[] | undefined, loading: Promise<void> | undefined

// Await this before building a scene that copies or merges a taxi.
export function loadTaxi() {
  return loading ??= new GLTFLoader().loadAsync(tier === 'low' ? phoneUrl : url).then(({ scene }) => {
    scene.updateMatrixWorld(true)
    const out: Shape[] = []
    scene.traverse(object => {
      if (!(object instanceof T.Mesh)) return
      const [group, ...name] = object.name.split('_')
      const geometry: T.BufferGeometry = object.geometry.applyMatrix4(object.matrixWorld)
      const n = name.join('_')
      // Bodywork takes its place in the painted atlas from where it sits on the car.
      if (n === 'paint' || n === 'roof') {
        const at = geometry.attributes.position, normal = geometry.attributes.normal, uv = geometry.attributes.uv
        for (let i = 0; i < at.count; i++) uv.setXY(i, ...atlasUV(at.getX(i), at.getY(i), at.getZ(i), normal.getY(i) > .7))
      }
      out.push({ group, name: n, geometry })
    })
    shapes = out
  })
}

const cache = new Map<string, T.Material>()
function share(key: string, make: () => T.Material) {
  let material = cache.get(key)
  if (!material) cache.set(key, material = make())
  return material
}

const env = () => streetReflection()
// A picture file from paint/, held by the loading screen.
function painted(url: string) {
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // The model's UVs run down from the top, as glTF has them.
  map.flipY = false
  hold(sceneImage(url).then(image => { map.image = image; map.needsUpdate = true }))
  return map
}
const std = (color: string, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, envMap: env(), envMapIntensity: .5, ...more })

// Glass adds what it reflects to what lies behind it, so a clear pane still shows the street.
function pane(map: T.Texture) {
  return new T.MeshStandardMaterial({ map, roughness: .03, metalness: .55, envMap: env(), envMapIntensity: 1.25,
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    premultipliedAlpha: true })
}
function lens(map: T.Texture, opacity: number, glowing = '#000000') {
  return new T.MeshStandardMaterial({ map, roughness: .08, metalness: .15, envMap: env(), envMapIntensity: 1.3,
    transparent: true, opacity, depthWrite: false, emissive: glowing })
}

const finishes: Record<string, () => T.Material> = {
  black: () => std('#171715', .55),
  chrome: () => std('#d2d1ca', .2, 1, { envMapIntensity: 1.25 }),
  rubber: () => std('#242321', .85),
  gap: () => std('#090807', .9, 0, { envMapIntensity: .05 }),
  glass_screen: () => pane(paneDirt(true)),
  glass_side: () => pane(paneDirt(false)),
  lining: () => std('#b9b2a0', .9),
  reflector: () => std('#e8e6dd', .16, 1, { envMapIntensity: 1.6 }),
  lens_clear: () => lens(flutes('rgba(214,224,220,.35)', true), .75),
  lens_amber: () => lens(flutes('#cd7614', false), .94, '#241000'),
  lens_red: () => lens(flutes('#8c140e', false), .94, '#1c0201'),
  lens_white: () => lens(flutes('#c9c8bd', false), .9),
  tyre: () => std('#262523', .92, 0, { envMapIntensity: .25 }),
  steel: () => std('#8d8c84', .46, .75, { envMapIntensity: .8 }),
  under: () => std('#131210', .9, 0, { envMapIntensity: .1 }),
  exhaust: () => std('#5b4c40', .7, .6),
  carpet: () => std('#1d1a18', .98),
  trim: () => std('#34302d', .7),
  dash: () => std('#1f1e1c', .5),
  parcel: () => std('#282422', .9),
  seat: () => std('#3a302b', .5),
  cover: () => std('#d8d3c2', .92),
  meter: () => std('#4a4b47', .35, .6),
  meter_face: () => new T.MeshBasicMaterial({ map: canvasMap(128, 64, c => {
    c.fillStyle = '#14150f'
    c.fillRect(0, 0, 128, 64)
    c.fillStyle = '#d9c35a'
    c.font = 'bold 34px monospace'
    c.fillText('$ 5.50', 4, 44)
  }) }),
  sticker: () => std('#ffffff', .6, 0, { map: painted(cardUrl) }),
  sign_body: () => std('#d9d2b4', .3),
  sign: () => new T.MeshBasicMaterial({ map: painted(signUrl) }),
  shirt: () => std('#aab6bf', .85),
  trousers: () => std('#2c2e33', .9),
  skin: () => std('#a2735a', .6),
  hair: () => std('#181310', .55),
}

// The red and the silver are the Transport Department's urban taxi colours, as weathered paint.
const RED = '#99140f', SILVER = '#aeb0ac'
function paintwork(color: string, silver: boolean) {
  return share((silver ? 'roof' : 'paint') + color, () => new T.MeshPhysicalMaterial({
    map: bodywork(color, silver ? 41 : 77), roughnessMap: glossMap(), roughness: 1, metalness: silver ? .62 : .18,
    clearcoat: .7, clearcoatRoughness: .08, envMap: env(), envMapIntensity: silver ? 1.15 : .8 }))
}

function plate(front: boolean, text: string) {
  return share('plate' + text + front, () => new T.MeshStandardMaterial({ roughness: .32, envMap: env(), envMapIntensity: .3,
    map: canvasMap(512, 134, c => {
      c.fillStyle = front ? '#e6e5da' : '#e2ae1f'
      c.fillRect(0, 0, 512, 134)
      c.strokeStyle = '#191712'
      c.lineWidth = 5
      c.strokeRect(6, 6, 500, 122)
      c.fillStyle = '#151310'
      c.textAlign = 'center'
      c.font = 'bold 100px Arial'
      c.fillText(text, 256, 103, 462)
      // grime collected along the foot and two bolt heads
      const low = c.createLinearGradient(0, 134, 0, 70)
      low.addColorStop(0, 'rgba(78,62,40,.55)')
      low.addColorStop(1, 'rgba(78,62,40,0)')
      c.fillStyle = low
      c.fillRect(0, 0, 512, 134)
      for (const x of [30, 482]) {
        c.fillStyle = '#6d6a60'
        c.beginPath()
        c.arc(x, 67, 7, 0, Math.PI * 2)
        c.fill()
      }
    }) }))
}

function fill(g: T.Group, bodyColor: string | undefined, waiting: boolean) {
  const cab = !bodyColor
  for (const { group, name, geometry } of shapes!) {
    if (group === 'cab' && !cab || group === 'driver' && waiting) continue
    if (cab && waiting && name === 'tyre') {
      const rubber = share('parked-tyre', () => {
        const map = treadMap()
        return std('#282725', .88, 0, {
          map, vertexColors: true, envMapIntensity: .25,
          bumpMap: tier === 'low' ? null : map, bumpScale: .002,
        })
      })
      g.add(new T.Mesh(parkedTyres(tier === 'low'), rubber))
      continue
    }
    const material = name === 'paint' ? paintwork(bodyColor ?? RED, false)
      : name === 'roof' ? paintwork(bodyColor ?? SILVER, cab)
      : share(name, finishes[name])
    // Its own copy: the street's batching moves the vertices of what it merges.
    const mesh = new T.Mesh(geometry.clone(), material)
    // Glass and lenses are drawn after what lies behind them.
    if (material.transparent) mesh.renderOrder = 1
    g.add(mesh)
  }
  const number = cab ? (waiting ? 'CK 4127' : 'CK 3817') : bodyColor === '#40586c' ? 'BX 2086' : 'DN 7543'
  // Hong Kong plates: white to the front, yellow to the rear. The numbers are invented.
  for (const [x, front] of [[2.358, true], [-2.35, false]] as const) {
    const sign = new T.Mesh(new T.PlaneGeometry(.42, .11), plate(front, number))
    sign.position.set(x, .47, 0)
    sign.rotation.y = front ? Math.PI / 2 : -Math.PI / 2
    g.add(sign)
  }
}

// The lit flag stood behind the windscreen on the passenger's side while the cab is free.
function forHire(g: T.Group) {
  const face = share('for-hire', () => new T.MeshBasicMaterial({ map: canvasMap(256, 192, c => {
    c.fillStyle = '#b3150e'
    c.fillRect(0, 0, 256, 192)
    c.strokeStyle = '#d9d2c0'
    c.lineWidth = 8
    c.strokeRect(8, 8, 240, 176)
    c.fillStyle = '#f7ecd2'
    c.textAlign = 'center'
    c.font = 'bold 100px "Noto Sans CJK TC",sans-serif'
    c.fillText('\u7a7a\u8eca', 128, 112)
    c.font = 'bold 38px Arial'
    c.fillText('FOR HIRE', 128, 164)
  }) }))
  const flag = new T.Mesh(new T.PlaneGeometry(.19, .14), face)
  flag.position.set(.83, 1.03, -.37)
  flag.rotation.y = Math.PI / 2
  g.add(flag)
  for (const [x, y, w, h, d] of [[.824, 1.03, .008, .14, .19], [.815, .965, .016, .04, .03]]) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), share('black', finishes.black))
    part.position.set(x, y, -.37)
    g.add(part)
  }
}

// Origin at road level under the body centre, nose toward +x. 4.69 long over the bumpers, 1.69 wide.
// `bodyColor` makes a private car of the same shell. `waiting` is the cab at the stand: nobody inside and the
// for-hire flag showing. Without a loadTaxi() beforehand the car appears when its model arrives.
export function taxi(bodyColor?: string, waiting = false) {
  const g = new T.Group()
  const build = () => {
    fill(g, bodyColor, waiting)
    if (waiting) forHire(g)
  }
  if (shapes) build()
  else void loadTaxi().then(build)
  return g
}
