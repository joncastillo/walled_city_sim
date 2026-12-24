import * as T from 'three'
import { col, Parts, rng, type Rect } from './lot-1-kit'
import type { Skins } from './hawker-stall-paint'

// The hawker's umbrella: eight gores of canvas on steel ribs, faded in two colours, one gore replaced with striped
// woven sheet and four holes patched with squares of other cloth. Built about the top of its pole (the origin),
// the cloth hanging below. The design is invented; big patched umbrellas stood over most such barrows.
const GORES = 8, R = .92, DROOP = .27, SAG = .05, HEM = .085

// A point of the cloth: gore k, t across the gore (0 and 1 are its ribs), r out from the pole. lift raises it
// off the cloth, for patches.
function cloth(k: number, t: number, r: number, lift = 0) {
  const a = (k + t) * Math.PI * 2 / GORES, f = Math.min(r, R) / R
  // Between two ribs the cloth is pulled straight, so the edge is a chord, and it sags a little under its weight.
  const chord = Math.cos(Math.PI / GORES) / Math.cos((t - .5) * Math.PI * 2 / GORES), out = r * (1 + (chord - 1) * f)
  let y = -DROOP * f * f - SAG * Math.sin(Math.PI * t) * f ** 1.5 + lift
  // Past the rim the hem hangs straight down, longest in the middle of each gore.
  if (r > R) y -= (r - R) / .1 * HEM * (.75 + .25 * Math.sin(Math.PI * t))
  const reach = r > R ? R * (1 + (chord - 1)) + (r - R) * .08 : out
  return new T.Vector3(Math.cos(a) * reach, y, Math.sin(a) * reach)
}

// A piece of the cloth surface as a grid, with texture coordinates fitted to rect.
function piece(k: number, t0: number, t1: number, r0: number, r1: number, nt: number, nr: number, rect: Rect, lift = 0, hem = false) {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], rows = nr + (hem ? 1 : 0)
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= nt; i++) {
    const t = t0 + (t1 - t0) * i / nt, r = j > nr ? R + .1 : r0 + (r1 - r0) * j / nr, p = cloth(k, t, r, lift)
    pos.push(p.x, p.y, p.z)
    uv.push(rect[0] + (rect[2] - rect[0]) * i / nt, rect[3] - (rect[3] - rect[1]) * (j > nr ? 1 : j / nr * (hem ? .9 : 1)))
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < nt; i++) { const a = j * (nt + 1) + i, b = a + nt + 1; index.push(a, a + 1, b, a + 1, b + 1, b) }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

export function umbrella(s: Skins) {
  const g = new T.Group(), canvas = new Parts(s.cloth), pics = new Parts(s.sheet), iron = new Parts(s.iron, .4), r = rng(733)
  g.name = 'hawker-umbrella'
  // Gores: faded brick red and cream by turns; the whole map lies across one gore, bleached end at the rim.
  const fade = ['#b5624e', '#d8cfb6', '#a9523f', '#cfc5aa', '#b86a55', '#d8cfb6', '#9f4c3c', '#d2c8ae']
  for (let k = 0; k < GORES; k++) {
    // One gore was torn out years ago and replaced with red, white and blue sheet.
    if (k === 5) { pics.add(piece(k, 0, 1, .02, R, 8, 8, s.rect('tarp'), 0, true), '#e6e2d6', { rect: [0, 0, 1, 1] }); continue }
    const tone = col(fade[k]).clone().multiplyScalar(.92 + r() * .14)
    canvas.add(piece(k, 0, 1, .02, R, 8, 8, [0, 0, 1, 1], 0, true), '#' + tone.getHexString(), { rect: [0, 0, 1, 1] })
  }
  // Patches, each sewn on a few millimetres proud: [gore, across from, to, out from, to, colour].
  const patches: [number, number, number, number, number, string][] = [[0, .3, .78, .5, .72, '#5d6f86'], [2, .12, .5, .62, .86, '#c9c2a4'], [3, .45, .9, .3, .5, '#6f7f5c'], [6, .2, .62, .4, .66, '#8a8478'], [7, .5, .88, .66, .9, '#b9a56a']]
  for (const [k, t0, t1, r0, r1, tone] of patches) pics.add(piece(k, t0, t1, r0 * R, r1 * R, 4, 3, s.rect('patch'), .004), tone, { rect: [0, 0, 1, 1] })
  // Ribs under the cloth from the crown to each point, stretchers from the runner on the pole to mid rib.
  const rust = '#6a5a4c'
  for (let k = 0; k < GORES; k++) {
    let last = cloth(k, 0, .03, -.006)
    for (let i = 1; i <= 5; i++) { const next = cloth(k, 0, R * i / 5, -.006); iron.rod(last.toArray(), next.toArray(), .0035, rust, 4); last = next }
    iron.rod([0, -.36, 0], cloth(k, 0, R * .5, -.008).toArray(), .003, '#7a6a58', 4)
    // A blob of cloth and twine where the rib's tip is tied in.
    canvas.add(new T.SphereGeometry(.011, 6, 4).translate(last.x, last.y - .004, last.z), '#c8bfa4')
  }
  // Crown cap, runner, and the knuckle that lets the top lean toward the sun.
  iron.add(new T.CylinderGeometry(.012, .03, .035, 10).translate(0, .012, 0), '#8a8478')
  iron.add(new T.CylinderGeometry(.022, .022, .05, 10).translate(0, -.36, 0), '#8a8478')
  iron.add(new T.CylinderGeometry(.0125, .0125, .62, 8).translate(0, -.31, 0), '#9a968c')
  iron.add(new T.SphereGeometry(.024, 8, 6).translate(0, -.62, 0), '#6f6a60')
  g.add(canvas.mesh('hawker-umbrella-canvas'), pics.mesh('hawker-umbrella-patches'), iron.mesh('hawker-umbrella-ribs'))
  return g
}
