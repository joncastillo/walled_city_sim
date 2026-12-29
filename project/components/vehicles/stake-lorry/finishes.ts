import * as T from 'three'
import { random } from '../../../../engine/objects'
import { sceneImage } from '../../../../engine/scene-image'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { hold } from '../../../materials/painted'
import { streetReflection } from '../../../materials/shop-reflection'
import signURL from './art/door-sign.webp?url'
import { cabMaps } from './paintwork'
import { boards, mottled, sheetMap, sheetSurface, weave } from './textures'

// A surface for every material name in the models (model/*.py).
export type Finishes = Record<string, T.Material>

// Maps on a model file start at the top of the picture, the other way up from a painted canvas.
export function upright(map: T.Texture) {
  map.flipY = false
  return map
}

function gloss(options: T.MeshStandardMaterialParameters, shine = 1) {
  return new T.MeshStandardMaterial({ envMap: streetReflection(), envMapIntensity: shine, roughness: .2, ...options })
}

// Glass and lenses: the street caught on them at full strength, what is behind dimmed only as much as `opacity` says.
function pane(options: T.MeshStandardMaterialParameters, shine: number) {
  return gloss({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide, ...options }, shine)
}
const matte = (color: string, roughness = .85, metalness = 0, map?: T.Texture) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, map: map ?? null })

// Upright flutes, as pressed into lamp glass and reflectors.
function flutes(ground: string, ridge: string, count: number) {
  return upright(canvasMap(128, 64, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 128, 64)
    c.fillStyle = ridge
    for (let i = 0; i < count; i++) c.fillRect((i + .5) * 128 / count, 0, 64 / count, 64)
  }))
}

function lettered(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, roughness = .3) {
  return new T.MeshStandardMaterial({ map: upright(canvasMap(w, h, draw)), roughness, transparent: true, depthWrite: false })
}

function plate(number: string, ground: string) {
  return new T.MeshStandardMaterial({ roughness: .38, map: upright(canvasMap(512, 148, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 512, 148)
    c.strokeStyle = '#1b1812'; c.lineWidth = 7; c.strokeRect(8, 8, 496, 132)
    c.fillStyle = '#17140f'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 104px "Arial Narrow",Arial,sans-serif'
    c.fillText(number, 256, 80, 440)
    const r = random(53)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = 'rgba(74,58,36,' + r() * .35 + ')'
      c.fillRect(r() * 512, 148 - r() * r() * 110, 1 + r() * 5, 1 + r() * 3)
    }
    // The two screws that hold it on.
    c.fillStyle = '#55503f'
    for (const x of [36, 476]) { c.beginPath(); c.arc(x, 74, 7, 0, 7); c.fill() }
  })) })
}

// The door lettering is a picture of white brush strokes on black, used as the shape of the paint.
function doorSign() {
  const map = upright(new T.Texture())
  hold(sceneImage(textureURL('door-sign.webp', signURL)).then(image => { map.image = image; map.needsUpdate = true }))
  return new T.MeshStandardMaterial({ color: '#cfc8b0', roughness: .5, alphaMap: map, transparent: true, depthWrite: false })
}

// Dirt left on the screen, with the two arcs the wipers keep clear.
function screenFilm() {
  const map = upright(canvasMap(1024, 384, c => {
    const r = random(211)
    const foot = c.createLinearGradient(0, 0, 0, 384)
    foot.addColorStop(0, 'rgba(118,106,82,.2)'); foot.addColorStop(.25, 'rgba(118,106,82,.1)')
    foot.addColorStop(.75, 'rgba(118,106,82,.17)'); foot.addColorStop(1, 'rgba(104,90,64,.55)')
    c.fillStyle = foot
    c.fillRect(0, 0, 1024, 384)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = 'rgba(' + (r() < .7 ? '96,82,58,' : '186,176,150,') + (.08 + r() * .3) + ')'
      c.beginPath(); c.arc(r() * 1024, r() * 384, .5 + r() * r() * 3.5, 0, 7); c.fill()
    }
    // Each arc: the pivot below the glass, in the picture's own pixels (585 to a metre).
    const arcs = [[126, 406], [559, 406]]
    c.globalCompositeOperation = 'destination-out'
    for (const [x, y] of arcs) {
      c.fillStyle = 'rgba(0,0,0,.82)'
      c.beginPath(); c.arc(x, y, 372, -2.85, -.12); c.arc(x, y, 68, -.12, -2.85, true); c.closePath(); c.fill()
    }
    c.globalCompositeOperation = 'source-over'
    for (const [x, y] of arcs) for (const [far, ink] of [[377, .1], [372, .12], [366, .06], [70, .08]]) {
      c.strokeStyle = 'rgba(122,108,80,' + ink + ')'; c.lineWidth = far > 70 ? 8 : 4
      c.beginPath(); c.arc(x, y, far, -2.85, -.12); c.stroke()
    }
  }))
  return new T.MeshStandardMaterial({ map, color: '#8a8a84', transparent: true, depthWrite: false, roughness: .95 })
}

export function finishes(color: string, number: string, sheet: string): Finishes {
  const street = streetReflection(), paint = cabMaps(color)
  const skin = new T.MeshPhysicalMaterial({ map: paint.color, roughnessMap: paint.rough, roughness: 1, metalness: .15,
    clearcoat: .5, clearcoatRoughness: .14, envMap: street, envMapIntensity: .6 })
  const grain = mottled('#8a8880', 61, ['#5d554544', '#b4ac9a40', '#3f302030'])
  const steel = mottled('#565c55', 23, ['#6e3a1c99', '#2c251b77', '#8d938855'], 90)
  const canvas = upright(sheetSurface())
  const rope = matte('#a28f68', 1, 0, weave('#c9b98e', 5))
  return {
    paint: skin,
    lining: matte('#2b2b27', .9),
    rubber: new T.MeshStandardMaterial({ color: '#151514', roughness: .62, side: T.DoubleSide }),
    gap: matte('#0b0a09', .9),
    satin: gloss({ color: '#83847d', roughness: .38, metalness: .85 }, .8),
    badge: lettered(512, 90, c => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 84px Arial,sans-serif'
      c.lineWidth = 9; c.strokeStyle = '#111110'; c.strokeText('ISUZU', 256, 48, 490)
      c.fillStyle = '#d5d6ce'; c.fillText('ISUZU', 256, 48, 490)
    }),
    elfbadge: lettered(256, 76, c => {
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 66px Arial,sans-serif'
      c.lineWidth = 7; c.strokeStyle = '#4a4b47'; c.strokeText('ELF', 128, 40, 230)
      c.fillStyle = '#d5d6ce'; c.fillText('ELF', 128, 40, 230)
    }),
    amber: gloss({ color: '#b9620c', map: flutes('#a8a8a8', '#ffffff', 11), roughness: .12, metalness: .15 }, 1),
    red: gloss({ color: '#7c120c', roughness: .14 }, .8),
    white: gloss({ color: '#bfc2bb', roughness: .16, metalness: .3 }, .8),
    reflector: gloss({ color: '#dcddd6', map: flutes('#b9bab4', '#ffffff', 9), roughness: .16, metalness: .95 }, 1.3),
    bulb: gloss({ color: '#d8d0b0', roughness: .05 }, 1),
    lens: pane({ color: '#202220', map: flutes('#777777', '#ffffff', 16), opacity: .14, roughness: .06 }, 4),
    foglamp: gloss({ color: '#c99514', map: flutes('#cccccc', '#ffffff', 12), roughness: .1, metalness: .25 }, 1),
    bumper: gloss({ color: '#c2c2ba', map: grain, roughness: .46, metalness: .45 }, .5),
    platefront: plate(number, '#e4e2d6'),
    platerear: plate(number, '#d5a526'),
    mirrorshell: gloss({ color: '#141413', roughness: .34, side: T.DoubleSide }, .5),
    mirrorglass: gloss({ color: '#c2c8c8', roughness: .03, metalness: 1 }, 1),
    doorsign: doorSign(),
    chassis: matte('#4a4640', .72, .35, grain),
    liner: new T.MeshStandardMaterial({ color: '#15130f', roughness: 1, side: T.DoubleSide }),
    glass: pane({ color: '#000000', opacity: .26, roughness: .03 }, 1.5),
    screenfilm: screenFilm(),
    seat: matte('#332c25', .55),
    towel: matte('#ffffff', 1, 0, upright(canvasMap(64, 64, c => {
      c.fillStyle = '#c9c4b4'; c.fillRect(0, 0, 64, 64)
      c.fillStyle = '#48667a'; for (const y of [8, 16, 46]) c.fillRect(0, y, 64, 4)
    }))),
    dash: matte('#25241f', .6),
    flask: gloss({ color: '#8f3426', roughness: .25, metalness: .35 }, .6),
    paper: matte('#c4bda8', .95),
    tissue: matte('#b9a9a0', .9),
    tyre: matte('#8c8880', .9, 0, mottled('#2b2a27', 7, ['#6b604c55', '#12121177', '#3d3a3466'])),
    rim: gloss({ color: '#c0bfb4', map: mottled('#8f9089', 31, ['#6b4a2a66', '#3d362a55', '#b8b6aa44']), roughness: .5, metalness: .45 }, .45),
    rimdark: matte('#4b3a2c', .7, .4),
    tank: gloss({ color: '#ffffff', map: steel, roughness: .42, metalness: .4 }, .5),
    exhaust: matte('#ffffff', .85, .3, mottled('#4a3426', 89, ['#7a3d1c88', '#1d160f88'])),
    wood: new T.MeshStandardMaterial({ map: upright(boards()), bumpMap: upright(boards()), bumpScale: 1.4, roughness: .9 }),
    bedsteel: gloss({ color: '#ffffff', map: steel, roughness: .55, metalness: .3 }, .35),
    rust: matte('#ffffff', .82, .35, mottled('#5a3520', 41, ['#8a4a1e99', '#2a190f99', '#5d605855'])),
    tarp: new T.MeshStandardMaterial({
      map: upright(sheetMap(sheet)), bumpMap: canvas, bumpScale: .007,
      roughnessMap: canvas, roughness: 1, side: T.DoubleSide,
    }),
    rope,
    drum: gloss({ color: '#ffffff', map: mottled('#733324', 97, ['#3b231999', '#a0583155', '#1f161066']), roughness: .45, metalness: .3 }, .4),
    sack: new T.MeshStandardMaterial({ map: weave('#a08b63', 9), bumpMap: weave('#a08b63', 9), bumpScale: 2, roughness: 1, side: T.DoubleSide }),
  }
}
