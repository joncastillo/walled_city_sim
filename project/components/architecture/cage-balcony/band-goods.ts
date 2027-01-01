import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The household things seen through the glazed band: each in a unit box, standing on -y with its front at +z.
export type GoodsKind = 'crock' | 'flask' | 'basin' | 'bowls' | 'canister' | 'carton'

type Part = [geometry: T.BufferGeometry, tone: number | [number, number, number]]

// One geometry from several, each shaded by a vertex tone that multiplies the instance colour.
function toned(parts: Part[]) {
  return mergeGeometries(parts.map(([g, tone]) => {
    const flat = g.index ? g.toNonIndexed() : g
    const rgb = typeof tone === 'number' ? [tone, tone, tone] : tone
    const colors = new Float32Array(flat.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) colors.set(rgb, i)
    flat.setAttribute('color', new T.BufferAttribute(colors, 3))
    return flat
  }))!
}

const turned = (profile: number[][], sides: number) => new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), sides)

export function goodsShapes(low: boolean): Record<GoodsKind, [T.BufferGeometry, T.Material]> {
  const sides = low ? 7 : 32
  const finish = (roughness: number, map: T.Texture | null = null) => new T.MeshStandardMaterial({ map, roughness, vertexColors: true, side: T.DoubleSide })
  // A shouldered jar: paper label round the belly, tin lid screwed on the neck.
  const crock = toned([
    [turned([[0, -.5], [.44, -.5], [.5, -.43], [.5, -.24]], sides), .8],
    [turned([[.5, -.24], [.505, -.23], [.505, .06], [.5, .07]], sides), 1.5],
    [turned([[.5, .07], [.5, .14], [.42, .27], [.23, .33], [.23, .39]], sides), .85],
    [turned([[.23, .39], [.31, .4], [.31, .49], [.28, .5], [0, .5]], sides), .45],
  ])
  // A vacuum flask: foot ring, painted body, bright collar, cork cap and a side handle.
  const handle = new T.TorusGeometry(.2, .024, low ? 3 : 6, low ? 6 : 16, Math.PI)
    .rotateZ(-Math.PI / 2).scale(.64, 1.1, 1).translate(.352, -.075, 0)
  const flask = toned([
    [turned([[0, -.5], [.4, -.5], [.4, -.43], [.35, -.42]], sides), .5],
    [turned([[.35, -.42], [.35, -.38], [.36, -.37], [.36, -.35], [.35, -.34]], sides), 1.65],
    [turned([[.35, -.34], [.35, .17]], sides), 1],
    [turned([[.35, .17], [.36, .18], [.36, .2], [.35, .21]], sides), 1.65],
    [turned([[.35, .21], [.35, .22], [.3, .27]], sides), .82],
    [turned([[.3, .27], [.22, .3], [.22, .4]], sides), 1.6],
    [turned([[.22, .4], [.17, .41], [.17, .49], [.13, .5], [0, .5]], sides), .4],
    [handle, .55],
  ])
  // An enamel washbasin, hollow, with its dark rolled rim and curved inner well.
  const basin = toned([
    [turned([[0, -.5], [.3, -.5], [.34, -.4], [.46, .42]], sides), .9],
    [turned([[.46, .42], [.489, .42], [.5, .46], [.49, .5], [.45, .5]], sides), [.045, .1, .18]],
    [turned([[.45, .5], [.4, .42], [.29, -.3], [.24, -.38], [.1, -.4]], sides), 1.15],
    [turned([[.1, -.4], [0, -.4]], sides), 1.1],
  ])
  // Only the top bowl exposes its well. Each lower rim turns in under the next bowl.
  const blue: [number, number, number] = [.042, .12, .31]
  const stack: Part[] = [
    [turned([[0, -.5], [.21, -.5], [.22, -.48], [.22, -.445], [.34, -.38]], sides), .72],
  ]
  for (let i = 0; i < 4; i++) {
    const y = -.38 + i * .22
    const ring = (points: number[][], tone: Part[1]) =>
      stack.push([turned(points, sides).translate(0, y, 0), tone])
    ring([[.34, 0], [.4, .045], [.452, .11]], .88)
    ring([[.452, .11], [.47, .14]], blue)
    ring([[.47, .14], [.48, .162]], 1.2)
    ring([[.48, .162], [.486, .176]], blue)
    ring([[.486, .176], [.5, .21], [.49, .22], [.46, .22]], 1.15)
    if (i < 3) ring([[.46, .22], [.34, .22]], .36)
    else ring([[.46, .22], [.41, .116], [.31, .025], [.22, -.01], [0, -.014]], .94)
  }
  const bowls = toned(stack)

  // Rolled seams and a friction lid on the tin. Keep the enamel decoration unlettered.
  const brass: [number, number, number] = [2.1, 1.35, .54]
  const canister = toned([
    [turned([[0, -.5], [.48, -.5], [.5, -.48], [.5, -.455], [.47, -.45]], sides), brass],
    [turned([[.47, -.45], [.47, -.39]], sides), .52],
    [turned([[.47, -.39], [.47, -.365]], sides), brass],
    [turned([[.47, -.365], [.47, .25]], sides), 1.2],
    [turned([[.47, .25], [.47, .275]], sides), brass],
    [turned([[.47, .275], [.47, .32], [.5, .33]], sides), .38],
    [turned([[.5, .33], [.5, .355], [.488, .36]], sides), brass],
    [turned([[.488, .36], [.488, .48], [.472, .5], [.43, .5], [.41, .48], [0, .48]], sides), .74],
  ])
  const enamel = low ? null : canvasMap(256, 128, c => {
    const q = random(572)
    c.fillStyle = '#fffdf4'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 950; i++) {
      c.fillStyle = i % 4 ? '#61381326' : '#33241755'
      c.fillRect(q() * 256, i % 2 ? q() * 128 : q() ** 4 * 40, .5 + q(), 1 + q() * 2)
    }
  })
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
    flask: [flask, finish(.31, enamel)],
    basin: [basin, finish(.26, enamel)],
    bowls: [bowls, finish(.2)],
    canister: [canister, finish(.38, enamel)],
    carton: [toned([[new T.BoxGeometry(1, 1, 1), 1]]), finish(.92, card)],
  }
}
