import { canvasMap } from '../../../materials/canvas-map'
import * as T from 'three'
import { paintGeometry, paintedCells } from './painted-geometry'
import { batch, glow, grime, random } from '../../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { tier } from '../../../../engine/quality'
import { mouldTextures } from './build'
import { alleyBMetres, alleyWidth, crossLane, fromPlan, type Plan } from './plan'
import { lots } from './lots'
import { lotMetres, shops, abreast } from './shops'
import { casement, groundWindow } from './windows'
import { door, wallHoses, type Parts } from './fittings'
import { wallPapers } from './signage'
import { wallLitter } from './castoffs'
import { shareMaterials } from '../shops/shared/settle'

// Closes the block and finishes the gaps between lots, so every place that can be walked to has a floor and walls.
// The perimeter walls are not traced from the plan. They stand where the trace stops and butt against the towers in
// neighbours.ts, whose footprints they stay clear of. Corner points are in metres (x along the road, z into the city).
const perimeter: { walls: Plan[], storeys: number }[] = [
  { storeys: 11, walls: [[-29.5, 1.4], [-26.8, 1.4], [-29.4, 8], [-27, 12], [-29.7, 25], [-29.7, 27], [-30, 27], [-30, 13], [-29.5, 13]] },
  { storeys: 9, walls: [[-30, 27], [-29.7, 27], [-23, 31], [-13, 33.6], [-6, 37.4], [1.3, 40], [.5, 44], [-1.7, 48.7], [-1.7, 50], [-30, 50]] },
  { storeys: 12, walls: [[-1.7, 48.7], [1.6, 48.7], [3.9, 43.5], [5, 38.5], [5.2, 32.7], [18, 32.8], [22, 34.4], [23.6, 35.2], [27.6, 35], [30.4, 33.4], [30.5, 33.4], [30.5, 50], [-1.7, 50]] },
  { storeys: 10, walls: [[13.8, 13], [30.5, 13], [30.5, 33.4], [30.4, 33.4], [30.4, 23.6], [24.5, 23], [21.4, 24.2], [21.4, 17], [13.8, 15.8]] },
]
// Ground the neighbouring towers cover, as [x0, x1, z0, z1]. Nothing of ours is dressed against them.
const towers = [[-70, -29.5, 1.3, 13], [12, 70, 1.3, 13], [-70, -30, 13, 50], [30.5, 70, 13.6, 50], [-70, 70, 50, 66]]
export const perimeterWalls = perimeter.map(p => p.walls)

const storey = 2.9, dark = '#1c2022', bars = '#4a4a44', rust = '#6b4a35'

class Soup implements Parts {
  parts: T.BufferGeometry[] = []
  add(geo: T.BufferGeometry, color: string, x = 0, y = 0, z = 0, yaw = 0) {
    const g = paintGeometry(geo, color, x, y, z, yaw)
    this.parts.push(g)
  }
  box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0) {
    this.add(new T.BoxGeometry(sx, sy, sz), color, x, y, z, yaw)
  }
}

function inside(x: number, z: number, poly: Plan[]) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j]
    if (zi > z !== zj > z && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c
  }
  return c
}

function distToLine(x: number, z: number, line: Plan[]) {
  let best = 1e9
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz))
  }
  return best
}

type Face = { a: Plan, b: Plan, poly: Plan[], seed: number, floors: number, gap?: { x: number, z: number, half: number } }

let pool: T.Material | undefined
export function yard() {
  const root = new T.Group(), soup = new Soup(), detail = new T.Group(), decals: T.Mesh[] = []
  root.name = 'yard'
  const low = tier === 'low', r = random(5309), mould = mouldTextures()
  const cross = crossLane.map(fromPlan)
  const piles: T.Group[] = [], litter = wallLitter(random(929))

  const solids = [...lots.map(l => lotMetres(l.id)), ...perimeterWalls, ...towers.map(([x0, x1, z0, z1]): Plan[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]])]
  const within = ([x, z]: Plan) => solids.some(poly => inside(x, z, poly))

  // Thin strips of rubbish at a wall foot, as along the lanes.
  function strew(x: number, z: number, yaw: number) {
    const length = .5 + r() * .6, depth = .2 + r() * .08
    const kind = (['household', 'market', 'paper', 'builder'] as const)[Math.floor(r() * 4)]
    const pile = litter.pile(length, depth, kind)
    pile.position.set(x, 0, z)
    // The yard uses +Z for the wall normal. The household strip faces +X.
    pile.rotation.y = kind === 'household' ? yaw - Math.PI / 2 : yaw
    piles.push(pile)
  }

  // One wall face: doors and barred windows at street level, casements above, pipes, hoses, posters, mould and a tube.
  function dress({ a, b, poly, seed, floors, gap }: Face) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (L < 1.4) return
    const mid: Plan = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    let n: Plan = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]
    if (inside(mid[0] + n[0] * .3, mid[1] + n[1] * .3, poly)) n = [-n[0], -n[1]]
    const t: Plan = [n[1], -n[0]], yaw = Math.atan2(n[0], n[1])
    const at = (u: number, out: number): Plan => [mid[0] + t[0] * u + n[0] * out, mid[1] + t[1] * u + n[1] * out]
    const shut = (u: number, half: number) => {
      if (!gap) return false
      const [x, z] = at(u, 0)
      return Math.hypot(x - gap.x, z - gap.z) < gap.half + half
    }
    // In a tight gap nothing stands proud of the wall below head height, so the way through stays open and unsnagged.
    const tight = (u: number) => [.6, .95, 1.3].some(out => within(at(u, out)))
    for (let u = -L / 2 + .9; u < L / 2 - .7; u += 2.3 + r() * 1.4) {
      if (shut(u, .7) || tight(u)) continue
      if (r() < .55) door(soup, at, yaw, u, seed * 41 + Math.round(u * 10), { sheet: r() < .5 })
      else groundWindow(soup, { at, yaw, u, y: 1.5, seed: 0, dark, bars })
    }
    for (let u = -L / 2 + 1 + r() * 2; u < L / 2 - .6; u += (low ? 7 : 3.5) + r() * 3) if (!shut(u, .6) && !tight(u)) strew(...at(u, .03), yaw)
    for (let f = 1; f < Math.min(floors, low ? 4 : 7); f++) {
      for (let u = -L / 2 + 1; u < L / 2 - .6; u += low ? 3.2 : 2.4) {
        if (r() < .2) continue
        const y = f * storey + 1.25
        casement(soup, { at, yaw, u, y, seed: seed * 53 + f * 7 + Math.round(u * 10), dark, bars })
        const [x, z] = at(u, .12)
        soup.box('#777667', x, y - .6, z, 1.4, .07, .22, yaw)
        if (r() < .1) { const [cx, cz] = at(u + .1, .3); soup.box('#b9b6a8', cx, y + .2, cz, .8, .5, .4, yaw) }
      }
    }
    const height = floors * storey
    for (let k = 0; k < L / 3.2; k++) {
      const u = -L / 2 + .5 + r() * (L - 1), [x, z] = at(u, .07)
      if (!shut(u, .1) && !abreast(x, z, .1)) soup.add(new T.CylinderGeometry(.045, .045, height * .9, 6), r() < .6 ? rust : '#7b7d78', x, height * .45, z)
    }
    if (L > 2.5 && ![-.4, 0, .4].some(k => tight(k * L))) wallHoses(soup, at, yaw, L, seed * 97 + 5, 9, .03, gap ? gap.half + .3 : 0, low)
    wallPapers(decals, { at, yaw, L, seed: seed + 400, opening: gap ? gap.half * 2 : undefined })
    for (let k = 0; k < Math.floor(L / (low ? 5 : 2.6)); k++) {
      const u = -L / 2 + r() * L, size = 1.1 + r() * 1.4
      if (shut(u, size / 2)) continue
      const decal = new T.Mesh(new T.PlaneGeometry(size, size * 2), mould[Math.floor(r() * 3)])
      const [x, z] = at(u, .02)
      decal.position.set(x, 1.1 + r() * 2.2, z)
      decal.rotation.y = yaw
      decals.push(decal)
    }
    if (L > 3) {
      const [x, z] = at((r() - .5) * (L - 1), .12)
      const tube = new T.Mesh(new T.BoxGeometry(.7, .05, .05), glow('#dff3e5', 2.2))
      tube.position.set(x, 2.55, z)
      tube.rotation.y = yaw
      detail.add(tube)
      // Its light on the wall behind and on the ground below.
      pool ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
        const g = c.createRadialGradient(64, 64, 2, 64, 64, 63)
        g.addColorStop(0, 'rgba(150,180,160,.34)'); g.addColorStop(.45, 'rgba(110,140,122,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.fillRect(0, 0, 128, 128)
      }) })
      const spill = new T.Mesh(new T.PlaneGeometry(3.4, 3.2), pool)
      const [sx, sz] = at((x - mid[0]) * t[0] + (z - mid[1]) * t[1], .045)
      spill.position.set(sx, 2.15, sz); spill.rotation.y = yaw
      const [fx, fz] = at((x - mid[0]) * t[0] + (z - mid[1]) * t[1], .9)
      const floorSpill = new T.Mesh(new T.PlaneGeometry(2.6, 2), pool)
      floorSpill.position.set(fx, .012, fz); floorSpill.rotation.set(-Math.PI / 2, 0, yaw)
      decals.push(spill, floorSpill)
    }
  }

  // Lot faces that the block builder leaves bare: those away from the road and both lanes.
  lots.forEach(({ id }, li) => {
    const poly = lotMetres(id)
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2
      if (Math.max(a[1], b[1]) < 3 || distToLine(mx, mz, alleyBMetres) < alleyWidth / 2 + 3.2 || distToLine(mx, mz, cross) < 3.4) return
      const shop = shops.find(s => s.lot === id && s.edge === i)
      dress({ a, b, poly, seed: li * 31 + i, floors: 8, gap: shop && { x: shop.x, z: shop.z, half: shop.width / 2 } })
    })
  })

  // The backs of the wall linings along alley B (build.ts gives them a lane face only). They are seen from the gaps.
  const back = alleyWidth / 2 + .81
  for (const side of [-1, 1]) for (let k = 0; k < alleyBMetres.length - 1; k++) {
    const [ax, az] = alleyBMetres[k], [bx, bz] = alleyBMetres[k + 1]
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, nx = -dz * side, nz = dx * side
    const yaw = Math.atan2(nx, nz)
    for (let u = 0; u < len; u += 1.3) {
      const px = ax + dx * (u + .65), pz = az + dz * (u + .65)
      if (pz < 6 || distToLine(px, pz, cross) < 1.7) continue
      // Where a shop opens onto the lane there is no lining, so nothing to back.
      if (abreast(px + nx * alleyWidth / 2, pz + nz * alleyWidth / 2, .65)) continue
      if (within([px + nx * (back + .25), pz + nz * (back + .25)])) continue
      const tight = [.6, .95, 1.3].some(out => within([px + nx * (back + out), pz + nz * (back + out)]))
      const at = (v: number, out: number): Plan => [px + nx * (back + out) + nz * v, pz + nz * (back + out) - nx * v]
      const seed = 9100 + k * 11 + Math.round(u * 3) + (side > 0 ? 500 : 0)
      if (!tight && r() < .4) door(soup, at, yaw, 0, seed, { sheet: r() < .5 })
      else if (!tight) groundWindow(soup, { at, yaw, u: 0, y: 1.5, seed: 0, dark, bars })
      for (let f = 1; f < (low ? 3 : 5); f++) if (r() < .7) casement(soup, { at, yaw, u: 0, y: f * storey + 1.25, seed: seed + f, dark, bars })
      if (r() < .5) {
        const [x, z] = at((r() - .5) * .9, .06), pipe = new T.CylinderGeometry(.045, .045, 12, 6), paintOf = r() < .6 ? rust : '#7b7d78'
        if (!abreast(x, z, .1)) soup.add(pipe, paintOf, x, 6, z)
      }
      if (r() < (low ? .3 : .6)) {
        const size = 1 + r(), decal = new T.Mesh(new T.PlaneGeometry(size, size * 2), mould[Math.floor(r() * 3)])
        const [x, z] = at(0, .015)
        decal.position.set(x, 1.1 + r() * 2.2, z)
        decal.rotation.y = yaw
        decals.push(decal)
      }
      if (!tight && r() < .25) strew(...at(0, .02), yaw)
    }
  }

  // The perimeter buildings.
  const finishes = [wallFinish('cement', 71, '#77776f', .9), wallFinish('exterior', 72, '#857a6c', .9)]
  const cap = new T.MeshLambertMaterial({ color: '#6f6a60' })
  perimeter.forEach(({ walls, storeys }, k) => {
    const g = new T.ExtrudeGeometry(new T.Shape(walls.map(([x, z]) => new T.Vector2(x, z))), { depth: storeys * storey, bevelEnabled: false })
    g.rotateX(Math.PI / 2)
    g.translate(0, storeys * storey, 0)
    root.add(new T.Mesh(g, [cap, finishes[k % 2]]))
    walls.forEach((a, i) => {
      const b = walls[(i + 1) % walls.length], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2
      // Faces against a tower, and the seams between two of these walls, are never seen.
      const covered = towers.some(([x0, x1, z0, z1]) => mx > x0 - .05 && mx < x1 + .05 && mz > z0 - .05 && mz < z1 + .05)
      const seam = perimeter.some((p, j) => j !== k && p.walls.some((c, m) => {
        const d = p.walls[(m + 1) % p.walls.length]
        return Math.hypot(c[0] - b[0], c[1] - b[1]) < .01 && Math.hypot(d[0] - a[0], d[1] - a[1]) < .01
      }))
      if (covered || seam) return
      dress({ a, b, poly: walls, seed: 600 + k * 20 + i, floors: storeys })
    })
  })

  // The corner of the east tower that shows into the yard behind lot 1.
  const corner: Plan[] = [[12, 1.3], [30, 1.3], [30, 13], [12, 13]]
  dress({ a: [12, 11.5], b: [12, 13], poly: corner, seed: 701, floors: 4 })
  dress({ a: [12, 13], b: [13.8, 13], poly: corner, seed: 702, floors: 4 })

  const paving = floor()
  litter.seat(paving)
  detail.add(...decals, ...piles)
  shareMaterials(detail)
  batch(detail)
  if (soup.parts.length) root.add(paintedCells(soup.parts, new T.MeshLambertMaterial({ vertexColors: true, map: grime })))
  root.add(detail, paving)
  return root
}

// Wet concrete in the gaps, in quarter metre squares. It stays under the lane ribbons so their pits and drain still show.
function floor() {
  const step = .25, x0 = -33, x1 = 33, z0 = 1.2, z1 = 50
  const lanes = [{ line: alleyBMetres, half: alleyWidth / 2 }, { line: crossLane.map(fromPlan), half: alleyWidth * .45 }]
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step)
  const position: number[] = [], color: number[] = [], index: number[] = [], under: boolean[] = [], r = random(77)
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + k * step
    const lane = Math.min(...lanes.map(l => distToLine(x, z, l.line) - l.half))
    under.push(lane < -.15)
    // Just inside a ribbon edge the floor tucks below it. Outside it meets the edge height and levels off.
    // Below the deepest pit inside a lane, so it never shows through the lane floor.
    const y = lane < .05 ? -.3 : -.045 // Well under the lane floors, so the two never fight for the same pixels.
    position.push(x, y, z)
    // Broad damp patches over a speckled slab.
    const damp = Math.max(0, Math.sin(x * 1.7 + Math.sin(z * .8) * 2) * Math.sin(z * 1.1 + x * .4) - .35)
    // Matched by eye to the lane ribbons beside it, which read much darker than their vertex colour.
    const shade = .11 + (r() - .5) * .05 + .02 * Math.sin(x * 1.3) * Math.cos(z * .9) - damp * .09
    color.push(shade * .62, shade * .6, shade * .56)
  }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    const a = k * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1
    if (under[a] && under[b] && under[c] && under[d]) continue
    index.push(a, c, b, b, c, d)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05, map: grime }))
}
