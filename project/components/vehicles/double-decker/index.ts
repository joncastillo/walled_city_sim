import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { sceneImage } from '../../../../engine/scene-image'
import { textureURL, tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { hold } from '../../../materials/painted'
import { streetReflection } from '../../../materials/shop-reflection'
import { wheelFinish, wheelUVs } from './wheels'
import fullURL from './bus.glb?url'
import lowURL from './bus-low.glb?url'

// A Kowloon Motor Bus Leyland Victory Mk2 double-decker in cream and red (see README.md). Metres; nose along +X, doors on
// -Z. The road is 7 cm below the origin. The shape comes from model/build.py and the pictures from model/paint.py.
const files = import.meta.glob<string>('./paint/*.webp', { eager: true, query: '?url', import: 'default' })

let source: T.Group | undefined
let loading: Promise<void> | undefined
export function loadDoubleDecker() {
  loading ??= new GLTFLoader().loadAsync(tier === 'low' ? lowURL : fullURL).then(gltf => { source = gltf.scene })
  return loading
}
// The street builds its vehicles in one go, so the model is on its way before that and held with the painted pictures.
// The wait of one tick lets the graphics setting be chosen first.
if (typeof window !== 'undefined') hold(Promise.resolve().then(loadDoubleDecker))

function picture(name: string, colour = true) {
  const map = new T.Texture()
  map.flipY = false
  map.anisotropy = 8
  if (colour) map.colorSpace = T.SRGBColorSpace
  hold(sceneImage(textureURL(name + '.webp', files['./paint/' + name + '.webp'])).then(image => { map.image = image; map.needsUpdate = true }))
  return map
}

// The film of dirt on the windows. On the two windscreens the wipers have cleared their arcs.
function dirt(screen: boolean) {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = 'rgba(38,52,52,.30)'
    c.fillRect(0, 0, 256, 256)
    const low = c.createLinearGradient(0, 90, 0, 256)
    low.addColorStop(0, 'rgba(120,108,82,0)')
    low.addColorStop(1, screen ? 'rgba(146,132,100,.45)' : 'rgba(128,116,90,.34)')
    c.fillStyle = low
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 3 ? 'rgba(150,138,110,.3)' : 'rgba(200,196,180,.22)'
      c.fillRect((i * 97) % 256, 256 - ((i * 53) % 251) * ((i % 11) / 11), 1 + i % 2, 1 + (i % 5 ? 0 : 3))
    }
    if (screen) {
      // Cleared: the sweep of a blade hung from the top edge.
      c.globalCompositeOperation = 'destination-out'
      c.filter = 'blur(5px)'
      c.strokeStyle = 'rgba(0,0,0,.4)'
      c.lineWidth = 112
      c.beginPath()
      c.arc(128, 4, 140, Math.PI * .24, Math.PI * .76)
      c.stroke()
      c.globalCompositeOperation = 'source-over'
      c.filter = 'none'
    }
  })
  map.flipY = false
  return map
}

let looks: Record<string, T.Material> | undefined
function materials() {
  if (looks) return looks
  const envMap = streetReflection()
  const std = (color: string, roughness: number, metalness = 0, more: T.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, envMap, envMapIntensity: .5, ...more })
  const painted = (name: string) => new T.MeshPhysicalMaterial({ map: picture(name), roughness: 1, roughnessMap: picture(name + '-rough', false),
    bumpMap: picture(name + '-bump', false), bumpScale: 2.5, clearcoat: .35, clearcoatRoughness: .14, envMap, envMapIntensity: .65 })
  const glass = (screen: boolean) => new T.MeshStandardMaterial({ map: dirt(screen), roughness: .05, metalness: .35, envMap,
    envMapIntensity: 2.2, transparent: true, depthWrite: false })
  const lens = (color: string, opacity: number) => std(color, .08, .2, { transparent: true, opacity, depthWrite: false, envMapIntensity: 1.6 })
  const sheet = picture('bus-letters')
  return looks = {
    paint_side: painted('bus-side'),
    paint_ends: painted('bus-ends'),
    paint_roof: std('#ffffff', .62, 0, { map: picture('bus-roof') }),
    red: std('#8c2119', .34, .05),
    white: std('#d8d2bc', .4),
    lining: std('#9da389', .6),
    floor: std('#3b342b', .8),
    rubber: std('#1c1b19', .72),
    black: std('#151514', .42),
    gap: std('#16120e', .9, 0, { envMapIntensity: 0 }),
    under: std('#1d1a16', .9, .2, { envMapIntensity: .1 }),
    alu: std('#a8a79e', .42, .85, { envMapIntensity: .9 }),
    chrome: std('#d0cfc9', .18, 1, { envMapIntensity: 1.1 }),
    reflector: std('#e4e4de', .08, 1, { envMapIntensity: 1.6 }),
    mirror: std('#c4ccce', .03, 1, { envMapIntensity: 1.3 }),
    lamp: std('#e8dfc4', .3, 0, { emissive: new T.Color('#3a3322') }),
    glass: glass(false),
    glass_screen: glass(true),
    lens_clear: lens('#dfe8e6', .22),
    lens_amber: lens('#e08a12', .86),
    lens_red: lens('#8e120c', .88),
    tyre: std('#ffffff', .88, 0, { map: wheelFinish(true), envMapIntensity: .2 }),
    rim: std('#ffffff', .55, .45, { map: wheelFinish(false) }),
    seat: std('#24483c', .5),
    skin: std('#8f6248', .7),
    hair: std('#14100d', .55),
    cloth: std('#a9a596', .9),
    seatshirt: std('#7d3a32', .9),
    uniform: std('#8e9aa4', .85),
    trousers: std('#262a33', .9),
    letters: std('#ffffff', .4, .1, { map: sheet }),
    // Blinds are lit from inside their box, faintly by day.
    blind: std('#ffffff', .5, 0, { map: sheet, emissive: new T.Color('#ffffff'), emissiveMap: sheet, emissiveIntensity: .22 }),
    advert: std('#ffffff', .45, 0, { map: picture('bus-advert') }),
  }
}

function fill(bus: T.Group) {
  const look = materials()
  source!.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const name = (part.material as T.Material).name
    if (!look[name]) throw Error('The bus model has no look for ' + name)
    // Its own copy of the shape: batching moves a mesh's points.
    const geometry = part.geometry.clone()
    if (name === 'tyre' || name === 'rim') wheelUVs(geometry)
    bus.add(new T.Mesh(geometry, look[name]))
  })
}

export function doubleDecker() {
  const bus = new T.Group()
  if (source) fill(bus)
  else fillLater(bus)
  return bus
}

// The explorer lays its passing traffic before any model has arrived, and copies the bus at once (shops/traffic.ts).
// Each such bus, and each copy taken of it meanwhile, gets the body when the model is here.
function fillLater(bus: T.Group) {
  const waiting = [bus]
  bus.clone = function (this: T.Group, recursive?: boolean) {
    const copy = T.Group.prototype.clone.call(this, recursive) as T.Group
    waiting.push(copy)
    return copy as T.Group & ReturnType<T.Group['clone']>
  }
  loadDoubleDecker().then(() => {
    waiting.forEach(fill)
    Reflect.deleteProperty(bus, 'clone')
  })
}
