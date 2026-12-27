import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../../engine/tag'
import { random } from '../../../../../engine/objects'
import { chalkStroke } from '../../../../components/signs/chalk-writing'
import { zone } from './fable-zone/plan'

// Where the stretch made only by Claude Fable begins: on the ground, a dashed chalk line across the street with
// chalked words before it (owner, 2026-12-25; the works sign that stood here is gone). The words are the project's own, not a period record.
export function fableStart(g: T.Group) {
  // The chalk marks, all on the ground. Their maps are bright at night too, as chalk is under a street lamp.
  const lay = (map: T.Texture, wide: number, deep: number, x: number, z: number, turn: number) => {
    const mark = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2),
      new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 }))
    mark.position.set(x, .014, z)
    mark.rotation.y = turn
    mark.userData.excludeFromBake = true
    g.add(tag(mark, 'fable-start'))
  }

  // A dashed line from the building line across the road to the far pavement, drawn by someone walking backwards
  // with a stick of chalk: no two dashes the same length, the line drifts, and some dashes are gone over twice.
  const length = 18, perMetre = 2048 / length
  const dashes = canvasMap(96, 2048, c => {
    const r = random(4107)
    let y = 14, drift = 48
    while (y < 2030) {
      const long = (.42 + r() * .3) * perMetre, to = Math.min(2040, y + long)
      const lean = (r() - .5) * 9
      drift = Math.max(30, Math.min(66, drift + (r() - .5) * 7))
      for (let pass = r() < .3 ? 2 : 1; pass > 0; pass--) {
        const off = (r() - .5) * 4
        chalkStroke(c, [drift + off, y, drift + off + lean * .6 + (r() - .5) * 3, (y + to) / 2, drift + off + lean, to], 9 + r() * 4, r)
      }
      y = to + (.22 + r() * .22) * perMetre
    }
  })
  lay(dashes, .26, length, zone.west, -length / 2 - .02, 0)

  // The words, chalked on the pavement in two lines just before the line, to be read by someone walking east.
  const wide = 3.1, deep = .86, scale = 1536 / wide
  const written = canvasMap(1536, Math.round(deep * scale), c => {
    const r = random(4111), unit = .118 * scale
    for (const [text, base, slope] of [['Beyond here are', .36 * scale, -.012], ['purely Claude Fable', .7 * scale, .01]] as const) {
      const all = [...text].reduce((sum, ch) => sum + (ch === ' ' ? .62 : 1.08), 0) * unit
      let x = (1536 - all) / 2 + (r() - .5) * 30
      for (const ch of text) {
        if (ch === ' ') { x += unit * (.55 + r() * .14); continue }
        // Each letter its own size and height on the line, as a hand writing on the ground makes them.
        const size = unit * (.92 + r() * .16), top = base + (x - 768) * slope - 1.6 * size + (r() - .5) * unit * .14
        const lean = (r() - .5) * .08
        for (const line of LETTERS[ch] ?? [])
          chalkStroke(c, line.map((v, i) => i % 2 ? top + v * size : x + (v + (1.6 - line[i + 1]) * lean) * size), 8 + r() * 3, r)
        x += unit * (1.02 + r() * .12)
      }
    }
  })
  lay(written, wide, deep, zone.west - .62, -1.75, -Math.PI / 2)
}

// Letters as a hand makes them with chalk: each stroke a few points in a box 1 wide and 1.6 tall (tails go lower).
const LETTERS: Record<string, number[][]> = {
  B: [[.16, 0, .13, 1.6], [.14, .04, .8, .22, .66, .66, .18, .76], [.18, .76, .9, .95, .82, 1.45, .14, 1.58]],
  C: [[.88, .3, .55, 0, .18, .4, .12, 1.1, .4, 1.58, .88, 1.35]],
  F: [[.18, 0, .16, 1.6], [.16, .05, .88, .02], [.17, .75, .7, .72]],
  a: [[.78, .85, .48, .62, .15, .95, .2, 1.45, .48, 1.6, .78, 1.3], [.8, .62, .82, 1.6]],
  b: [[.16, 0, .18, 1.6], [.18, .95, .5, .62, .84, .9, .8, 1.4, .5, 1.6, .2, 1.35]],
  d: [[.8, .9, .5, .62, .16, .95, .2, 1.45, .5, 1.6, .8, 1.3], [.82, 0, .84, 1.6]],
  e: [[.15, 1.1, .8, 1.05, .7, .72, .4, .62, .15, .95, .2, 1.4, .5, 1.6, .85, 1.42]],
  h: [[.15, 0, .16, 1.6], [.16, .98, .5, .64, .8, .8, .82, 1.6]],
  l: [[.48, 0, .5, 1.6]],
  n: [[.15, .62, .16, 1.6], [.16, .95, .5, .64, .8, .8, .82, 1.6]],
  o: [[.5, .62, .15, .9, .18, 1.4, .5, 1.6, .82, 1.35, .8, .85, .48, .62]],
  p: [[.16, .62, .18, 2.2], [.18, .9, .5, .62, .84, .9, .8, 1.4, .5, 1.6, .2, 1.35]],
  r: [[.18, .62, .2, 1.6], [.2, .95, .5, .65, .82, .72]],
  u: [[.15, .62, .18, 1.35, .45, 1.6, .78, 1.3], [.8, .62, .82, 1.6]],
  y: [[.1, .65, .45, 1.5], [.88, .62, .5, 1.6, .28, 2.15, .05, 2.2]],
}
