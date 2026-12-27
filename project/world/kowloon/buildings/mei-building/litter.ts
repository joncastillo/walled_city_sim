// Debris on a flight: crumpled paper, torn wrappers, cigarette ends, curled leaves and grit, swept by feet into the
// corner under each riser and against the wall. One mesh, coloured by vertex.
import * as T from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { fine, type FineKind } from '../../../../materials/fine'
import { stair } from './plan'

export const litterFinish = (kind: FineKind) => new T.MeshStandardMaterial({ map: fine(kind), vertexColors: true, roughness: .93, side: T.DoubleSide })

export function tint(geometry: T.BufferGeometry, color: string, r: () => number, spread = .25) {
  // Indexed pieces are soft things (paper, dirt): shade them smoothly. The rest are stones and keep their facets.
  const soft = !!geometry.index
  if (soft) geometry.computeVertexNormals()
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const count = flat.attributes.position.count, colors = new Float32Array(count * 3), base = new T.Color(color)
  for (let i = 0; i < count; i += 3) {
    const k = 1 - spread * r()
    for (let j = i; j < Math.min(i + 3, count); j++) colors.set([base.r * k, base.g * k, base.b * k], j * 3)
  }
  flat.setAttribute('color', new T.BufferAttribute(colors, 3))
  if (!soft) flat.computeVertexNormals()
  return flat
}

// A torn, creased sheet: a fine grid with a ragged outline, rumpled over a few slanting folds.
export function sheet(w: number, d: number, lift: number, r: () => number) {
  const g = new T.PlaneGeometry(w, d, 10, 8), p = g.attributes.position
  const folds = [0, 1, 2].map(() => ({ a: r() * 7, off: (r() - .5) * Math.min(w, d) * .7, high: r() * lift * .7 }))
  const ragged = [r() * 7, r() * 7, .1 + r() * .2]
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    let z = 0
    for (const f of folds) z += f.high * Math.max(0, 1 - Math.abs(x * Math.cos(f.a) + y * Math.sin(f.a) - f.off) / (w * .3))
    // The outline wanders in and out; neighbours move together so the edge tears rather than saws.
    const turn = Math.atan2(y / d, x / w)
    const out = 1 + ragged[2] * (Math.sin(turn * 3 + ragged[0]) * .7 + Math.sin(turn * 7 + ragged[1]) * .4) * Math.min(1, 2 * Math.max(Math.abs(x) / w, Math.abs(y) / d))
    p.setXYZ(i, x * out, y * out, z + r() * lift * .08 + .0006)
  }
  return g.rotateX(-Math.PI / 2)
}

// Print on a scrap: rows of dark strokes and a coloured band, painted into its corners.
export function printed(flat: T.BufferGeometry, r: () => number) {
  const p = flat.attributes.position, c = flat.attributes.color
  const rows = 180 + r() * 250, band = r()
  for (let i = 0; i < p.count; i += 3) {
    const at = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3
    const k = Math.sin(at * rows * 2) > .55 && r() < .75 ? .5 : 1
    for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k, c.getY(j) * k * (band < .3 && k < 1 ? .5 : 1), c.getZ(j) * k * (band < .3 && k < 1 ? .5 : 1))
  }
  return flat
}

// A little drift of packed dirt: a flattened, lumpy heap with a feathered foot.
export function drift(long: number, deep: number, high: number, r: () => number) {
  const g = new T.CircleGeometry(1, 18), p = g.attributes.position
  g.rotateX(-Math.PI / 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rim = Math.hypot(x, z) > .5
    const k = rim ? .55 + r() * .75 : 1
    p.setXYZ(i, x * long * k, rim ? .0004 : high * (.6 + r() * .6), z * deep * k)
  }
  return g
}

// An oval leaf with a stalk, its sides curled up.
function leaf(long: number, r: () => number) {
  const g = new T.PlaneGeometry(long, long * .55, 8, 2), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / long + .5, side = p.getY(i) / (long * .275)
    const width = Math.sin(Math.PI * Math.min(1, u * .92 + .04)) * (.85 + .3 * r())
    p.setXYZ(i, p.getX(i), p.getY(i) * width, Math.abs(side) * width * long * .16 + u * u * long * .1)
  }
  return g.rotateX(-Math.PI / 2)
}

export function flightLitter(seed: number, entry: number, low: number, rise: number, wall: number, drifted = false) {
  const r = random(seed), parts: T.BufferGeometry[] = [], leaves: T.BufferGeometry[] = []
  const put = (geometry: T.BufferGeometry, color: string, x: number, y: number, z: number, spread?: number) => {
    geometry.rotateY(r() * 7)
    geometry.translate(x, y, z)
    parts.push(tint(geometry, color, r, spread))
  }
  for (let s = 0; s < 8; s++) {
    const back = entry - (s + 1) * stair.tread, y = low + (s + 1) * rise + .004
    // Where the next thing comes to rest: mostly against the riser behind, often near the wall.
    const spot = (): [number, number] => [back + .022 + r() * r() * (stair.tread - .06), wall + .03 + (r() < .65 ? r() * r() * .3 : r() * .8)]
    // Drifts banked against the riser, thickest at the ends where no foot falls.
    for (let i = 0; i < 9; i++) {
      const end = i < 3 ? wall + .05 + r() * .08 : i < 5 ? wall + .78 + r() * .08 : wall + .08 + r() * .7
      const g = drift(.008 + r() * .012, .02 + r() * r() * (i < 5 ? .09 : .045), .002 + r() * .005, r)
      g.translate(back + .014 + r() * .008, y - .002, end)
      parts.push(tint(g, ['#3b362b', '#494234', '#57503f'][i % 3], r, .45))
    }
    // Hairs, straws and spent matches.
    for (let i = Math.floor(5 + r() * 9); i > 0; i--) {
      const [x, z] = spot(), match = r() < .25
      put(new T.CylinderGeometry(match ? .0016 : .0005, match ? .0016 : .0005, match ? .03 + r() * .015 : .025 + r() * .06, 4).rotateZ(Math.PI / 2), match ? '#a58c5c' : ['#1f1c17', '#8d8467', '#6a5b3c'][i % 3], x, y + (match ? .0016 : .0008), z)
    }
    // Dirt packed into both ends of the riser corner.
    for (let i = 0; i < 110; i++) {
      const end = i % 2 ? wall + .012 + r() * r() * .14 : wall + .02 + r() * .84, size = .002 + r() * r() * .009
      put(new T.IcosahedronGeometry(size * .85, 0).scale(1, .4, 1), ['#3a352c', '#544d3f', '#6e6554'][i % 3], back + .012 + r() * r() * .05, y + size * .12, end)
    }
    for (let i = Math.floor(40 + r() * 60); i > 0; i--) {
      const [x, z] = spot(), size = .0015 + r() * r() * .006
      put(new T.IcosahedronGeometry(size * .85, 0).scale(1, .55, 1), ['#4a453b', '#6b6354', '#8c8270', '#2c2924'][Math.floor(r() * 4)], x, y + size * .2, z)
    }
    for (let i = Math.floor(1 + r() * 3); i > 0; i--) {
      const [x, z] = spot(), w = .022 + r() * r() * .085
      put(sheet(w, w * (.45 + r() * .55), .006 + r() * .022, r), ['#b9b3a2', '#a89c80', '#9c4b3a', '#7d8a86', '#b59a52'][Math.floor(r() * 5)], x, y, z, .12)
      printed(parts[parts.length - 1], r)
    }
    if (r() < .6) {
      const [x, z] = spot(), size = .012 + r() * .013
      // Welded first, so the creases shade softly rather than as flat triangles.
      const ball = mergeVertices(new T.IcosahedronGeometry(size, 3).deleteAttribute('uv').deleteAttribute('normal')), p = ball.attributes.position
      // The same corner must move alike on every face that shares it, or the ball comes apart.
      for (let i = 0; i < p.count; i++) {
        const k = .7 + .35 * Math.abs(Math.sin(p.getX(i) * 311 + p.getY(i) * 207)) + .3 * Math.abs(Math.sin(p.getZ(i) * 420 - p.getX(i) * 160))
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k)
      }
      ball.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.count * 2).map((_, i) => p.getX(i >> 1) * (i & 1 ? 9 : 17) + p.getY(i >> 1) * (i & 1 ? 13 : 5)), 2))
      put(ball, '#c2bcaa', x, y + size * .45, z, .12)
    }
    for (let i = Math.floor(r() * 4); i > 0; i--) {
      const [x, z] = spot(), turn = r() * 7, long = .008 + r() * .042
      for (const [length, color, at] of [[long, '#bdb6a6', 0], [.016, '#a86c34', (long + .016) / 2]] as const)
        parts.push(tint(new T.CylinderGeometry(.0038, .0038, length, 7).rotateZ(Math.PI / 2).scale(1, .55 + .45 * (long * 37 % 1), 1).translate(at, 0, 0).rotateY(turn).translate(x, y + .0036, z), color, r, .2))
    }
    for (let i = Math.floor(r() * 2.6); i > 0; i--) {
      const [x, z] = spot()
      put(leaf(.03 + r() * .045, r), ['#9a8044', '#776032', '#a8903c', '#67693e'][Math.floor(r() * 4)], x, y, z, .4)
      leaves.push(parts.pop()!)
    }
    // Where no broom reaches, leaves and crumbs heap into the angle of riser and wall.
    for (let i = drifted ? Math.floor(12 + r() * r() * 34) : 0; i > 0; i--) {
      const out = r() * r(), along = r() * r()
      put(leaf(.038 + r() * .045, r), ['#b08a48', '#8c6434', '#c2a25c', '#705a34'][Math.floor(r() * 4)], back + .02 + out * .17, y + r() * .022 * (1 - out) * (1 - along), wall + .03 + along * .34, .3)
      leaves.push(parts.pop()!)
      const size = .002 + r() * .006
      put(new T.IcosahedronGeometry(size * .85, 0).scale(1, .5, 1), '#5a5040', back + .012 + r() * .08, y + size * .2, wall + .01 + r() * r() * .26)
    }
  }
  const out = new T.Group()
  for (const [list, kind] of [[parts, 'paper'], [leaves, 'leaf']] as const) {
    if (!list.length) continue
    const mesh = new T.Mesh(mergeGeometries(list), litterFinish(kind))
    mesh.userData.excludeFromBake = true
    out.add(mesh)
  }
  return out
}
