import * as T from 'three'
import { rod, wire } from '../../../../../engine/objects'
import { cotton } from './bedding'
import { carrier } from './carriers'

// Rebuild the short privacy curtain on a rod clipped below the top bunk.
// Leave a gap for the ladder and keep the fabric inside the outer track.
export function bedside(g: T.Object3D, seed: number) {
  const rail = '#8d8269'
  const edge = seed === 27 ? -.14 : -.39, left = -.84
  const top = 1.245, depth = .424
  for (const x of [left, edge])
    rod(g, [x, 1.28, .38], [x, top, depth], .006, rail)
  rod(g, [left, top, depth], [edge, top, depth], .006, rail)
  const count = seed === 27 ? 9 : 7
  const geo = new T.PlaneGeometry(1, 1, count * 7, 18)
  const { position: p, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = 1 - uv.getY(i)
    const x = left + (edge - left) * u
    const wave = u * count * 2 * Math.PI + v * Math.sin(9 * u + seed + v)
    const y = top - .015 - .912 * v + v * v * (.03 * Math.sin(5 * u + seed) + .008 * Math.sin(wave))
    p.setXYZ(i, x, y - .012 * (1 - Math.cos(wave)) * (1 - v), depth + .019 * Math.sin(wave))
    uv.setXY(i, x * 3, y * 2)
  }
  geo.computeVertexNormals()
  const fabric = cotton(seed === 13 ? 'indigo' : seed === 20 ? 'checks' : 'jade').clone()
  fabric.side = T.DoubleSide
  g.add(new T.Mesh(geo, fabric))
  for (let i = 0; i <= count; i++) {
    const x = left + i * (edge - left) / count
    wire(g, [[x, top - .025, depth], [x, top, depth - .011], [x, top + .011, depth],
      [x, top, depth + .011], [x, top - .025, depth]], .002, rail)
  }
  // The knotted carrier sits below the guardrail and clear of the ladder.
  carrier(g, .39, 1.28, .39, .078, seed % 3)
}

// A flannel hung over the end rail. Follow the 24 mm tube for half
// a turn, leaving enough room for the mattress and the rung below it.
export function flannel(g: T.Object3D, seed: number) {
  const y = seed === 20 ? .98 : 1.62
  const center = seed === 13 ? .11 : seed === 20 ? .025 : -.10
  const geo = new T.PlaneGeometry(1, 1, 20, 28)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = 2 * uv.getX(i) - 1, t = (uv.getY(i) - .5) * 28
    const bend = Math.max(-1, Math.min(1, t / 3)) * Math.PI / 2
    const v = Math.max(0, Math.abs(t) - 3) / 11
    const wave = 9 * u + Math.sin(u * 4 + v + seed)
    const x = .9 + (.0125 + .005 * v) * Math.sin(bend) + .006 * v * Math.cos(wave)
    const drop = (t > 0 ? .209 : .152) + .013 * u + .006 * Math.sin(wave)
    position.setXYZ(i, x, y + .0125 * Math.cos(bend) - drop * v, center + .12 * u + .014 * v)
    uv.setXY(i, u * .42, t * .05)
  }
  geo.computeVertexNormals()
  const fabric = cotton(seed === 13 ? 'checks' : seed === 20 ? 'checkBlue' : 'calico').clone()
  fabric.side = T.DoubleSide
  const towel = new T.Mesh(geo, fabric)
  towel.name = 'Cotton flannel over end rail'
  g.add(towel)
}
