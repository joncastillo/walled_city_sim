import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// A small old oval tin, still sealed: tarnished tinplate with rolled seams, a friction lid, a browned paper label
// and a strip pasted over the lid. About .12 by .08 and .07 high. Base at the origin, label toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const WIDE = .06, HIGH = .058, FLAT = .66

let plate: T.Material | undefined, label: T.Material | undefined

function tarnish() {
  return canvasMap(256, 128, c => {
    const r = random(2203)
    c.fillStyle = '#a58a52'
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = ['rgba(74,42,18,.3)', 'rgba(40,30,16,.24)', 'rgba(214,190,130,.2)', 'rgba(122,60,20,.34)'][i % 4]
      c.beginPath(); c.ellipse(r() * 256, r() * 128, 2 + r() ** 3 * 22, 1 + r() ** 3 * 14, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(236,218,160,.3)'; c.fillRect(r() * 256, r() * 128, 3 + r() * 14, 1) }
  })
}

// Part of the label sheet: `from` and `to` are heights in the picture, counted from its foot.
function cut(geometry: T.BufferGeometry, from: number, to: number) {
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, from + uv.getY(i) * (to - from))
  return geometry
}

export function opiumTin() {
  const g = new T.Group(), oval = new T.Group()
  oval.scale.z = FLAT
  g.add(oval)
  plate ??= new T.MeshStandardMaterial({ map: tarnish(), metalness: .55, roughness: .48, envMapIntensity: .9 })
  label ??= new T.MeshLambertMaterial({ map: bakedMap(maps, 'opium-tin-label', true), emissive: '#ffffff', emissiveMap: bakedMap(maps, 'opium-tin-label', true),
    emissiveIntensity: .05, side: T.DoubleSide })
  // Foot seam, wall, the lid's skirt standing a hair proud, its rolled edge and the slightly sunk top.
  const side: [number, number][] = [[0, .001], [WIDE * .96, 0], [WIDE * 1.02, .003], [WIDE * .99, .006], [WIDE * .98, .008], [WIDE * .98, HIGH - .016],
    [WIDE * 1.015, HIGH - .015], [WIDE * 1.015, HIGH - .003], [WIDE, HIGH], [WIDE * .93, HIGH - .0005], [WIDE * .9, HIGH - .002], [0, HIGH - .0012]]
  oval.add(new T.Mesh(new T.LatheGeometry(side.map(([x, y]) => new T.Vector2(x, y)), 40), plate))
  const front = new T.Mesh(cut(new T.CylinderGeometry(WIDE * .988, WIDE * .988, .032, 28, 1, true, -1.2, 2.4), 1 / 3, 1), label)
  front.position.y = .024
  oval.add(front)
  // The strip runs from the front of the wall, up over the lid and down the back.
  const path: [number, number][] = [[WIDE * 1.025, HIGH - .024], [WIDE * 1.025, HIGH - .002], [WIDE * .99, HIGH + .0012], [-WIDE * .99, HIGH + .0012],
    [-WIDE * 1.025, HIGH - .002], [-WIDE * 1.025, HIGH - .024]]
  const length = path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0)
  const points: number[] = [], uv: number[] = [], index: number[] = []
  let run = 0
  path.forEach(([z, y], i) => {
    if (i) run += Math.hypot(z - path[i - 1][0], y - path[i - 1][1])
    for (const [x, v] of [[-.011, 1 / 3], [.011, 0]]) { points.push(x, y, z * FLAT); uv.push(run / length, v) }
    if (i) { const k = i * 2; index.push(k - 2, k - 1, k + 1, k - 2, k + 1, k) }
  })
  const strip = new T.BufferGeometry()
  strip.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  strip.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  strip.setIndex(index)
  strip.computeVertexNormals()
  g.add(new T.Mesh(strip, label))
  return g
}
