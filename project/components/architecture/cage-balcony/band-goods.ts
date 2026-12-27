import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The household things seen through the glazed band: each in a unit box, standing on -y with its front at +z.
export type GoodsKind = 'crock' | 'flask' | 'basin' | 'bowls' | 'canister' | 'carton'

type Part = [geometry: T.BufferGeometry, tone: number]

// One geometry from several, each shaded by a vertex tone that multiplies the instance colour.
function toned(parts: Part[]) {
  return mergeGeometries(parts.map(([g, tone]) => {
    const flat = g.index ? g.toNonIndexed() : g
    flat.setAttribute('color', new T.Float32BufferAttribute(new Array(flat.attributes.position.count * 3).fill(tone), 3))
    return flat
  }))!
}

const turned = (profile: number[][], sides: number) => new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), sides)

export function goodsShapes(low: boolean): Record<GoodsKind, [T.BufferGeometry, T.Material]> {
  const sides = low ? 7 : 20
  const finish = (roughness: number, map: T.Texture | null = null) => new T.MeshStandardMaterial({ map, roughness, vertexColors: true, side: T.DoubleSide })
  // A shouldered jar: paper label round the belly, tin lid screwed on the neck.
  const crock = toned([
    [turned([[0, -.5], [.44, -.5], [.5, -.43], [.5, -.24]], sides), .8],
    [turned([[.5, -.24], [.505, -.23], [.505, .06], [.5, .07]], sides), 1.5],
    [turned([[.5, .07], [.5, .14], [.42, .27], [.23, .33], [.23, .39]], sides), .85],
    [turned([[.23, .39], [.31, .4], [.31, .49], [.28, .5], [0, .5]], sides), .45],
  ])
  // A vacuum flask: foot ring, painted body, bright collar, cork cap and a side handle.
  const handle = new T.TorusGeometry(.2, .035, low ? 3 : 6, low ? 6 : 16, Math.PI).rotateZ(-Math.PI / 2).scale(.6, 1.1, 1).translate(.36, -.04, 0)
  const flask = toned([
    [turned([[0, -.5], [.4, -.5], [.4, -.43], [.35, -.42]], sides), .5],
    [turned([[.35, -.42], [.35, .22], [.3, .27]], sides), 1],
    [turned([[.3, .27], [.22, .3], [.22, .4]], sides), 1.6],
    [turned([[.22, .4], [.17, .41], [.17, .49], [.13, .5], [0, .5]], sides), .4],
    [handle, .55],
  ])
  // An enamel washbasin, hollow, with its dark rolled rim and a chip or two showing iron.
  const basin = toned([
    [turned([[0, -.5], [.3, -.5], [.34, -.4], [.46, .42]], sides), .9],
    [turned([[.46, .42], [.5, .44], [.5, .5], [.45, .5]], sides), .22],
    [turned([[.45, .5], [.4, .42], [.29, -.3], [.24, -.38], [.1, -.4]], sides), 1.15],
    [turned([[.1, -.4], [0, -.39]], sides), .3],
  ])
  // Rice bowls stacked one in the next, each with a painted band.
  const bowls = toned([0, 1, 2, 3].flatMap(k => {
    const base = -.5 + k * .2
    const lift = (g: T.BufferGeometry) => g.translate(0, base, 0)
    return [
      [lift(turned([[0, 0], [.22, 0], [.25, .05], [.4, .14], [.46, .23]], sides)), 1],
      [lift(turned([[.46, .23], [.485, .3]], sides)), .45],
      [lift(turned([[.485, .3], [.5, .4], [.46, .4], [.3, .2], [0, .16]], sides)), 1.1],
    ] as Part[]
  }))
  // A biscuit tin with its deeper lid and a printed panel.
  const canister = toned([
    [new T.BoxGeometry(.94, .84, .94).translate(0, -.08, 0), .85],
    [new T.BoxGeometry(1, .16, 1).translate(0, .42, 0), .6],
    [new T.PlaneGeometry(.66, .48).translate(0, -.1, .476), 1.55],
    [new T.PlaneGeometry(.4, .09).translate(0, -.02, .479), .55],
  ])
  // Cardboard: flute marks, a strip of tape down the middle, scuffed corners.
  const card = canvasMap(128, 128, c => {
    const q = random(73)
    c.fillStyle = '#e6e2da'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 3 ? 'rgba(80,56,30,.18)' : 'rgba(255,250,235,.35)'; c.fillRect(q() * 128, q() * 128, 1 + q() * 3, 1) }
    c.fillStyle = 'rgba(120,80,30,.45)'; c.fillRect(55, 0, 18, 128)
    c.fillStyle = 'rgba(40,30,18,.35)'; c.fillRect(0, 62, 55, 2); c.fillRect(73, 62, 55, 2)
    c.lineWidth = 6; c.strokeStyle = 'rgba(70,46,24,.35)'; c.strokeRect(0, 0, 128, 128)
  })
  return {
    crock: [crock, finish(.3)],
    flask: [flask, finish(.35)],
    basin: [basin, finish(.22)],
    bowls: [bowls, finish(.2)],
    canister: [canister, finish(.45)],
    carton: [toned([[new T.BoxGeometry(1, 1, 1), 1]]), finish(.92, card)],
  }
}
