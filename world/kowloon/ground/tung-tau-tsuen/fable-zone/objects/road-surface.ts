import * as T from 'three'
import { Bag, random, type Rect } from './lot-9-kit'
import { cast, laid, mark, roadPaints, type RoadPaints } from './road-surface-paint'

// What lies on the carriageway of the zone: 28 m of road, 12 m between kerbs, about the origin (x -14 to 14 along the
// road, z -6 at the estate kerb to z 6 at the city kerb). Everything is within 1 cm of y 0. Traffic keeps left, so
// the northern half (z below 0) runs east. The crossing lines up with the refuge island at x 8.8.
// Copied from the brief's reading of the junction photographs: a zebra crossing, yellow lines at both kerbs.
// Invented: where each patch, stain, grating and cover lies, the broken centre line, the stop lines.
const KERB = 6, CROSSING = { from: 7.5, to: 10.3 }
// The two gully gratings in the kerb channels: [x, z].
const GULLIES: [number, number][] = [[-8.2, KERB - .26], [5.3, -KERB + .26]]

// One flat piece of a drawing, laid on the road: w along the road, d across it, turned by `spin` about the vertical.
function lay(b: Bag, m: T.Material, [rx, ry, rw, rh]: Rect, x: number, z: number, w: number, d: number, y: number, spin = 0, tint = '#ffffff') {
  const map = (m as T.MeshStandardMaterial).map!.image as { width: number, height: number }
  const geo = new T.PlaneGeometry(w, d), uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / map.width, 1 - (ry + (1 - uv.getY(i)) * rh) / map.height)
  b.put(m, geo, { at: [x, y, z], turn: [-Math.PI / 2, 0, spin], tint, fixedUV: true })
}

// Trenches dug for pipes and cables and filled again, each in its own batch of material.
function trenches(b: Bag, p: RoadPaints) {
  lay(b, p.laid, laid.dark, -7.6, 4.1, 9.2, .75, .002)
  lay(b, p.laid, laid.cross, -5.4, -2.3, 7.2, .7, .0022, Math.PI / 2 + .02)
  lay(b, p.laid, laid.square, 2.6, -2.7, 1.5, 1.3, .002, .04)
  lay(b, p.laid, laid.grey, 3.4, 2.2, 6.4, .62, .002, -.03)
  lay(b, p.laid, laid.pale, 12.3, -3.6, 2.6, .9, .002, Math.PI / 2)
  lay(b, p.laid, laid.dark, -11.6, -4.9, 3.4, .6, .0021, Math.PI)
  // Joints between the widths the road was paved in, and one across it where a day's work ended.
  for (let i = 0; i < 4; i++) { lay(b, p.laid, laid.seam, -10.5 + i * 7, 2.95, 7, .12, .0024, i % 2 ? Math.PI : 0); if (i < 3) lay(b, p.laid, laid.seam, -10.5 + i * 7, -3.05, 7, .12, .0024, i % 2 ? 0 : Math.PI) }
  lay(b, p.laid, laid.seam, -12.6, 0, 11.6, .12, .0024, Math.PI / 2)
}

// Rubbish pressed flat into the road by wheels.
function litter(b: Bag, p: RoadPaints) {
  lay(b, p.laid, laid.paper, 1.4, 4.9, .42, .34, .0045, .5); lay(b, p.laid, laid.paper, -12.2, -5.2, .42, .34, .0045, 2.1)
  lay(b, p.laid, laid.can, -4.1, 5.5, .09, .12, .0046, 1.1); lay(b, p.laid, laid.can, 6.4, -5.45, .09, .12, .0046, .2); lay(b, p.laid, laid.can, 11.8, 5.2, .09, .12, .0046, 2.6)
  lay(b, p.laid, laid.board, 9.6, -5.3, .5, .36, .0045, .3); lay(b, p.laid, laid.board, -9.9, 5.25, .4, .3, .0045, 1.9)
}

// Dirt, wear and cracks under the paint.
function soiling(b: Bag, p: RoadPaints) {
  const r = random(5)
  // The channel along each kerb, in lengths of 3.5 m.
  for (let i = 0; i < 8; i++) { const x = -12.25 + i * 3.5; lay(b, p.marks, mark.channel, x, KERB - .32, 3.5, .64, .003); lay(b, p.marks, mark.channel, x, -KERB + .32, 3.5, .64, .003, Math.PI) }
  // Wheel tracks: two to a lane, four lanes.
  for (const z of [-4.9, -3.3, -2.2, -.7, .7, 2.2, 3.3, 4.9]) for (let i = 0; i < 4; i++) lay(b, p.marks, mark.track, -10.5 + i * 7, z, 7, .62, .0032, i % 2 ? Math.PI : 0)
  // Oil where vehicles stand in the kerb lanes, heaviest under the parked van and the lorry.
  const drops: [number, number, number][] = [[-4.6, -4.5, 1.5], [-3.4, -4.7, 1.1], [3.2, 4.6, 1.6], [4.6, 4.4, 1.0], [-10.2, 4.7, 1.2], [-11.5, -4.4, .9], [0.6, -4.6, .8], [8.2, 4.8, .7], [-7.3, 4.5, .8], [12.6, -4.6, 1.0]]
  drops.forEach(([x, z, size], i) => lay(b, p.marks, mark.oil[i % 3], x, z, size, size * (.8 + r() * .3), .0034, r() * 6))
  // Crazing where the base has failed, and long cracks wandering down the lanes.
  lay(b, p.marks, mark.crazed, -1.2, 3.1, 2.2, 1.8, .0036, .3); lay(b, p.marks, mark.crazed, 6.1, -1.5, 1.6, 1.5, .0036, 2)
  lay(b, p.marks, mark.longCracks, -9.5, -1.4, 4.4, 3.2, .0036, .2); lay(b, p.marks, mark.longCracks, 4.2, .9, 5.2, 2.4, .0036, 3.3); lay(b, p.marks, mark.longCracks, 11.4, 2.6, 3.6, 3, .0036, 1.2)
  // Rubber left by braking before the crossing, in each direction.
  lay(b, p.marks, mark.scuff, 5.2, -2.7, 4.2, 1.3, .0037); lay(b, p.marks, mark.scuff, 12.6, 2.9, 4.0, 1.2, .0037, Math.PI)
}

function paintwork(b: Bag, p: RoadPaints) {
  const r = random(8)
  // Yellow lines 0.3 m off each kerb, double on the city side toward the junction, broken off at the crossing.
  const yellow = (z: number, from: number, to: number) => {
    // Lengths of line between the gaps left for the crossing and for each gully.
    const gaps: [number, number][] = [[CROSSING.from - .9, CROSSING.to + .9], ...GULLIES.filter(g => Math.abs(g[1] - z) < .3).map(g => [g[0] - .36, g[0] + .36] as [number, number])]
    const cuts = [from, ...gaps.flat().filter(x => x > from && x < to).sort((a, c) => a - c), to]
    for (let k = 0; k < cuts.length - 1; k += 2) for (let x = cuts[k]; x < cuts[k + 1] - .01; x += 2.5) {
      const long = Math.min(2.5, cuts[k + 1] - x)
      lay(b, p.marks, r() < .5 ? mark.yellow : mark.yellowB, x + long / 2, z, long, .1, .005, z > 0 ? 0 : Math.PI)
    }
  }
  yellow(KERB - .3, -14, 14); yellow(KERB - .48, -1.5, 14); yellow(-KERB + .3, -14, 14)
  // The zebra crossing: bars 0.6 m wide with 0.6 m between, left out where the refuge island stands.
  for (let i = 0; i < 10; i++) {
    const z = -5.4 + i * 1.2
    if (Math.abs(z) < .7) continue
    const worn = [-4.9, -3.3, -2.2, 2.2, 3.3, 4.9].some(track => Math.abs(track - z) < .45)
    lay(b, p.marks, worn ? mark.barWorn : mark.barSound, (CROSSING.from + CROSSING.to) / 2, z, CROSSING.to - CROSSING.from, .6, .005, i % 2 ? Math.PI : 0)
  }
  // Stop lines before the crossing, one for each direction, and a broken centre line up to the island.
  lay(b, p.marks, mark.barSound, CROSSING.from - 1.1, -3, 5.4, .3, .005, Math.PI / 2); lay(b, p.marks, mark.barWorn, CROSSING.to + 1.1, 3, 5.4, .3, .005, -Math.PI / 2)
  for (let x = -13; x < 5; x += 6) lay(b, p.marks, mark.white, x + 1, 0, 2, .1, .005, r() < .5 ? Math.PI : 0)
}

// A gully grating in the channel: frame and bars of cast iron standing a few millimetres proud, the pit dark below.
function grating(b: Bag, p: RoadPaints, x: number, z: number) {
  const w = .6, d = .45, iron = '#4a4540'
  lay(b, p.marks, mark.wet, x + .1, z, 1.9, 1.0, .0038)
  lay(b, p.iron, cast.pit, x, z, w, d, .004)
  const bar = (bx: number, bz: number, bw: number, bd: number, high: number) => {
    const geo = new T.BoxGeometry(bw, high, bd), uv = geo.getAttribute('uv'), [rx, ry, rw, rh] = cast.plain
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw * Math.min(1, bw / .6)) / 1024, 1 - (ry + uv.getY(i) * rh * Math.min(1, bd / .6)) / 512)
    b.put(p.iron, geo, { at: [x + bx, .0045 + high / 2, z + bz], tint: iron, fixedUV: true })
  }
  for (const s of [-1, 1]) { bar(0, s * (d / 2 - .02), w, .04, .0045); bar(s * (w / 2 - .02), 0, .04, d - .08, .0044) }
  for (let i = 0; i < 9; i++) bar(-w / 2 + .075 + i * .0565, 0, .024, d - .08, .004)
  bar(0, 0, w - .08, .02, .0036)
}

// A round cover in its frame and concrete collar, a little off square to the road.
function manhole(b: Bag, p: RoadPaints, x: number, z: number) {
  lay(b, p.iron, cast.collar, x, z, .9, .9, .004, .12)
  const size = (geo: T.BufferGeometry, [rx, ry, rw, rh]: Rect) => { const uv = geo.getAttribute('uv'); for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / 1024, 1 - (ry + (1 - uv.getY(i)) * rh) / 512); return geo }
  b.put(p.iron, size(new T.CylinderGeometry(.345, .35, .004, 40), cast.plain), { at: [x, .0062, z], tint: '#4a4540', fixedUV: true })
  b.put(p.iron, size(new T.CylinderGeometry(.305, .307, .003, 40), cast.cover), { at: [x, .0082, z], turn: [0, .5, 0], fixedUV: true })
}

export function build(): T.Object3D {
  const b = new Bag(), p = roadPaints()
  trenches(b, p); soiling(b, p); paintwork(b, p); litter(b, p)
  for (const [x, z] of GULLIES) grating(b, p, x, z)
  manhole(b, p, -1.6, 1.3)
  const g = b.finish()
  // Layers are drawn in the order they lie: patches and litter, then stains and paint, then iron.
  for (const child of g.children) child.renderOrder = ((child as T.Mesh).material as T.Material).userData.order as number
  g.name = 'road-surface'
  return g
}
