import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { paintedMap } from '../../../materials/painted'
import { canvasMap } from '../../../materials/canvas-map'

// What fills the narrow mouths between the front plots: rain pipes on both walls, cables slung across, a tube lamp on
// its conduit, a lettered warning and a few things left against the wall. Invented; the plan only marks the gaps.
const half = .75

export function mouthDressing(x: number, seed: number, low: boolean) {
  const g = new T.Group(), r = random(seed)
  const enamel = (color: string) => new T.MeshStandardMaterial({ map: paintedMap('wornenamel', 'color'), color, roughness: .6, metalness: .2 })
  const pipe = enamel('#5d6660'), rust = enamel('#7a4a34'), iron = enamel('#3c3b38'), card = enamel('#a8845a')
  // Down pipes and a thinner water main, clipped to each wall.
  for (const [side, z, radius, material, top] of [[-1, .9, .055, pipe, 8], [1, 2.3, .06, rust, 9], [-1, 3.8, .025, rust, 6], [1, .75, .022, pipe, 7], [-1, 6.5, .05, pipe, 8]] as const) {
    const px = x + side * (half - radius - .025)
    rod(g, [px, .25, z], [px, top, z], radius, material, 12)
    wire(g, [[px, .27, z], [px - side * .05, .13, z], [px - side * .13, .1, z + .02]], radius, material)
    for (let y = .7; y < top; y += 1.3) {
      rod(g, [px, y - .045, z], [px, y + .045, z], radius * 1.3, material, 12)
      box(g, [x + side * (half - .015), y + .09, z], [.03, .03, radius * 3.2], iron)
    }
  }
  // Conduit runs along the walls, and cables strung across at head height and above.
  for (const side of [-1, 1]) for (const y of [2.32, 2.4]) wire(g, [[x + side * (half - .02), y, .5], [x + side * (half - .03), y - .02, 3], [x + side * (half - .02), y + .03, 6], [x + side * (half - .02), y, 9]], .011, iron)
  for (let i = 0; i < (low ? 6 : 14); i++) {
    const z = .7 + r() * 7, a = 2.3 + r() * 3.4, b = 2.3 + r() * 3.4
    wire(g, [[x - half + .02, a, z], [x + (r() - .5) * .4, Math.min(a, b) - .08 - r() * .28, z + (r() - .5) * .5], [x + half - .02, b, z + (r() - .5) * .8]], .005 + r() * .007, iron)
  }
  // A tube lamp on the left wall, lit.
  box(g, [x - half + .03, 2.62, 1.9], [.06, .09, .7], iron)
  rod(g, [x - half + .085, 2.6, 1.6], [x - half + .085, 2.6, 2.2], .019, new T.MeshBasicMaterial({ color: '#cfe4d6' }), 8)
  // The painted plate: no dumping here.
  const sign = new T.MeshStandardMaterial({ roughness: .6, map: canvasMap(128, 320, c => {
    c.fillStyle = '#d8d2bf'; c.fillRect(0, 0, 128, 320)
    c.strokeStyle = '#8f2219'; c.lineWidth = 6; c.strokeRect(6, 6, 116, 308)
    c.fillStyle = '#8f2219'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 66px "DFKai-SB", "KaiTi", serif'
    ;[...'\u{8acb}\u{52ff}\u{68c4}\u{7f6e}'].forEach((ch, i) => c.fillText(ch, 64, 50 + i * 74))
    for (let i = 0; i < 120; i++) { c.fillStyle = 'rgba(80,58,30,' + (.08 + r() * .2) + ')'; c.fillRect(r() * 128, r() * 320, 1 + r() * 5, 2 + r() * 22) }
  }) })
  const plate = new T.Mesh(new T.PlaneGeometry(.2, .5), sign)
  plate.position.set(x + half - .012, 1.75, 1.35)
  plate.rotation.y = -Math.PI / 2
  g.add(plate)
  // A meter box, cartons and a bucket, all kept against the walls.
  box(g, [x + half - .08, 1.55, 3.1], [.16, .42, .3], pipe)
  box(g, [x + half - .165, 1.62, 3.1], [.015, .13, .18], iron)
  for (const [dz, y, w, h] of [[1.5, .16, .42, .32], [1.55, .45, .34, .26], [2.0, .11, .3, .22]]) box(g, [x - half + .2, y, dz], [.32, h, w], card).rotation.y = (r() - .5) * .3
  rod(g, [x + half - .2, .02, 1.7], [x + half - .2, .3, 1.7], .14, enamel('#2f5f9a'), 16)
  // Where the pipes end: an iron drain grate in a ring of damp, and broken brick swept to the walls.
  const wet = new T.MeshStandardMaterial({ color: '#23251f', roughness: .18, transparent: true, opacity: .55, depthWrite: false })
  const patch = new T.Mesh(new T.CircleGeometry(.34, 18).rotateX(-Math.PI / 2), wet)
  patch.position.set(x - .12, .094, 1.15); patch.scale.z = 1.7
  g.add(patch)
  box(g, [x - .12, .097, 1.15], [.3, .006, .3], iron)
  for (let i = -3; i <= 3; i++) box(g, [x - .12 + i * .038, .102, 1.15], [.016, .006, .26], rust)
  for (let i = 0; i < (low ? 8 : 26); i++) {
    const side = i % 2 ? 1 : -1, s = .025 + r() * .055
    box(g, [x + side * (half - .05 - r() * .16), .09 + s * .3, .4 + r() * 6], [s * 1.6, s * .6, s], i % 3 ? card : rust).rotation.y = r() * 3
  }
  g.userData.bendCorners = true // stretches with the plots beside it where the road turns (road-bend.ts)
  return g
}
