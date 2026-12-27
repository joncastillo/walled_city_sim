import * as T from 'three'
import { cellUV, seeded, type Parts, type V3 } from './canvas-lorry-kit'
import { block, cord, wire } from './kerb-bikes-parts'
import { bikeSkins, cell, within } from './kerb-bikes-skins'

// What the delivery motorbike carries: a slatted wooden crate of provisions strapped on the rear carrier and a
// wire basket in front. The firm on the crate and every brand in it are invented.

// A crate standing on y = at[1], its middle at at, long along x. The stencilled board faces both long sides.
export function crate(k: Parts, at: V3, long = .4, wide = .3, high = .24) {
  const s = bikeSkins(), P = s.pictures, r = seeded(77), [x, y, z] = at
  const grain = () => { const u = r() * .5, v0 = r() * .75; return within('wood', u, v0, u + .5, v0 + .25) }
  const board = (px: number, py: number, pz: number, w: number, h: number, d: number, turn: V3 = [0, 0, 0]) => block(k, P, grain(), [x + px, y + py, z + pz], [w, h, d], turn)
  // Floor boards on two battens, corner posts, then the side slats nailed outside them.
  for (const pz of [-1, 0, 1]) board(0, .021, pz * (wide / 2 - .052), long - .004, .012, .094)
  for (const px of [-1, 1]) board(px * (long / 2 - .05), .0075, 0, .04, .015, wide)
  for (const px of [-1, 1]) for (const pz of [-1, 1]) board(px * (long / 2 - .022), high / 2 + .008, pz * (wide / 2 - .022), .024, high - .016, .024, [0, (r() - .5) * .04, 0])
  for (const pz of [-1, 1] as const) {
    board(0, .045, pz * (wide / 2 - .005), long, .055, .01, [0, 0, (r() - .5) * .012])
    block(k, P, cell('stencil'), [x, y + .137, z + pz * (wide / 2 - .005)], [long, .112, .01], [0, 0, (r() - .5) * .008])
    board(0, high - .018, pz * (wide / 2 - .005), long, .036, .01, [0, 0, (r() - .5) * .012])
  }
  for (const px of [-1, 1]) for (const [py, h] of [[.045, .055], [.125, .075], [high - .03, .06]]) board(px * (long / 2 - .005), py, 0, .01, h, wide - .022, [(r() - .5) * .02, 0, 0])
  // Inside: six bottles of beer, two tins of cooking oil and a parcel in newspaper.
  const profile = [[0, 0], [.03, 0], [.032, .01], [.032, .14], [.026, .17], [.014, .2], [.012, .245], [.015, .248], [.015, .258], [0, .258]].map(([rad, h]) => new T.Vector2(rad, h))
  for (let i = 0; i < 6; i++) {
    const bottle = new T.LatheGeometry(profile, 10), uv = bottle.attributes.uv, c = cell('bottle')
    for (let n = 0; n < uv.count; n++) uv.setXY(n, c[0] + (c[2] - c[0]) * uv.getX(n), c[1] + (c[3] - c[1]) * (1 - Math.min(1, bottle.attributes.position.getY(n) / .2)))
    k.put(P, bottle, [x - long / 2 + .06 + (i % 2) * .078 + (r() - .5) * .008, y + .028, z - wide / 2 + .062 + Math.floor(i / 2) * .084 + (r() - .5) * .01], [0, r() * 6, 0])
  }
  for (const [px, pz, turn] of [[.045, -.062, .08], [.05, .07, -.1]]) block(k, P, cell('tin'), [x + px, y + .028 + .105, z + pz], [.115, .21, .115], [0, turn, 0])
  const parcel = new T.BoxGeometry(.075, .15, .22, 2, 2, 2), p = parcel.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + .1 * Math.sin(p.getY(i) * 30)), p.getY(i), p.getZ(i) + .006 * Math.sin(p.getX(i) * 50))
  parcel.computeVertexNormals()
  k.put(P, cellUV(parcel, cell('paper')), [x + .138, y + .105, z + .003], [0, .05, .06])
  cord(k, P, cell('rope'), [[x + .138, y + .028, z - .02], [x + .096, y + .1, z - .02], [x + .138, y + .184, z - .022], [x + .181, y + .1, z - .02]], .0025, 5, .2, .03, true)
  // Two straps cut from an inner tube, hooked under the carrier on each side and pulled over the load.
  for (const px of [-.1, .1]) {
    const lift = px < 0 ? .255 : .245
    cord(k, P, cell('strap'), [[x + px, y - .012, z - .1], [x + px, y + .04, z - wide / 2 - .008], [x + px, y + high - .01, z - wide / 2 - .009], [x + px + .004, y + lift, z - .07], [x + px + .006, y + lift + .004, z + .06], [x + px, y + high - .01, z + wide / 2 + .009], [x + px, y + .04, z + wide / 2 + .008], [x + px, y - .012, z + .1]], .0055, 4, .12)
  }
}

// A galvanised wire basket, open at the top, wider at the rim than the floor: from x0 to x1 and y0 to y1, half
// widths w0 at the floor and w1 at the rim. A folded newspaper and an oily rag lie in it.
export function basket(k: Parts, x0: number, x1: number, y0: number, y1: number, w0: number, w1: number) {
  const s = bikeSkins(), W = s.alloy, P = s.pictures, flare = .012
  const ring = (t: number, r: number) => { const y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t, f = flare * t; k.pipe(W, [[x0 - f, y, -w], [x1 + f, y, -w], [x1 + f, y, w], [x0 - f, y, w]], r, 5, .03, .25, true) }
  ring(1, .0042); ring(0, .003); ring(.36, .0018); ring(.7, .0018)
  const nx = Math.round((x1 - x0) / .026), nz = Math.round(w0 * 2 / .026)
  for (let i = 0; i <= nx; i++) {
    const t = i / nx, xa = x0 + (x1 - x0) * t, xb = x0 - flare + (x1 - x0 + flare * 2) * t
    for (const side of [-1, 1]) wire(k, W, [xa, y0, side * w0], [xb, y1, side * w1], .0014, 4)
    if (i % 2 === 0) wire(k, W, [xa, y0, -w0], [xa, y0, w0], .0014, 4)
  }
  for (let i = 1; i < nz; i++) {
    const t = i / nz, za = -w0 + w0 * 2 * t, zb = -w1 + w1 * 2 * t
    wire(k, W, [x0, y0, za], [x0 - flare, y1, zb], .0014, 4)
    wire(k, W, [x1, y0, za], [x1 + flare, y1, zb], .0014, 4)
    if (i % 2 === 0) wire(k, W, [x0, y0, za], [x1, y0, za], .0014, 4)
  }
  const mid = (x0 + x1) / 2
  const paper = new T.BoxGeometry((x1 - x0) * .62, .018, w0 * 1.5, 3, 1, 1), p = paper.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .012 * Math.abs(p.getX(i)) / (x1 - x0))
  paper.computeVertexNormals()
  k.put(P, cellUV(paper, cell('paper')), [mid - .01, y0 + .014, .004], [0, Math.PI / 2 + .08, 0])
  const rag = new T.SphereGeometry(.05, 10, 6), q = rag.attributes.position
  for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (1 + .25 * Math.sin(q.getZ(i) * 90)), q.getY(i) * .38 * (1 + .3 * Math.sin(q.getX(i) * 70)), q.getZ(i) * 1.3)
  rag.computeVertexNormals()
  k.put(P, cellUV(rag, cell('rag')), [mid + .03, y0 + .045, -.03], [0, .5, 0])
}
