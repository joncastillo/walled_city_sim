// Debris on a flight: crumpled paper, torn wrappers, cigarette ends, curled leaves and grit, swept by feet into the
// corner under each riser and against the wall. One mesh, coloured by vertex.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { fine, type FineKind } from '../../../../materials/fine'
import { stair } from './plan'

const finish = (kind: FineKind) => new T.MeshStandardMaterial({ map: fine(kind), vertexColors: true, roughness: .93, side: T.DoubleSide })

function tint(geometry: T.BufferGeometry, color: string, r: () => number, spread = .25) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const count = flat.attributes.position.count, colors = new Float32Array(count * 3), base = new T.Color(color)
  for (let i = 0; i < count; i += 3) {
    const k = 1 - spread * r()
    for (let j = i; j < Math.min(i + 3, count); j++) colors.set([base.r * k, base.g * k, base.b * k], j * 3)
  }
  flat.setAttribute('color', new T.BufferAttribute(colors, 3))
  flat.computeVertexNormals()
  return flat
}

// A torn, creased sheet: a small grid with a ragged outline, lifted unevenly.
function sheet(w: number, d: number, lift: number, r: () => number) {
  const g = new T.PlaneGeometry(w, d, 4, 3), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), edge = Math.abs(x) > w * .49 || Math.abs(y) > d * .49
    p.setXYZ(i, x * (edge ? .72 + .5 * r() : 1), y * (edge ? .72 + .5 * r() : 1), r() * lift * (edge ? 1 : .6))
  }
  return g.rotateX(-Math.PI / 2)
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
    // Dirt packed into both ends of the riser corner.
    for (let i = 0; i < 110; i++) {
      const end = i % 2 ? wall + .012 + r() * r() * .14 : wall + .02 + r() * .84, size = .002 + r() * r() * .009
      put(new T.TetrahedronGeometry(size).scale(1, .4, 1), ['#3a352c', '#544d3f', '#6e6554'][i % 3], back + .012 + r() * r() * .05, y + size * .12, end)
    }
    for (let i = Math.floor(40 + r() * 60); i > 0; i--) {
      const [x, z] = spot(), size = .0015 + r() * r() * .006
      put(new T.TetrahedronGeometry(size).scale(1, .55, 1), ['#4a453b', '#6b6354', '#8c8270', '#2c2924'][Math.floor(r() * 4)], x, y + size * .2, z)
    }
    for (let i = Math.floor(.7 + r() * 2); i > 0; i--) {
      const [x, z] = spot(), w = .035 + r() * .06
      put(sheet(w, w * (.5 + r() * .5), .028, r), ['#b9b3a2', '#a89c80', '#9c4b3a', '#7d8a86', '#b59a52'][Math.floor(r() * 5)], x, y, z, .35)
    }
    if (r() < .6) {
      const [x, z] = spot(), size = .012 + r() * .013
      const ball = new T.IcosahedronGeometry(size, 1), p = ball.attributes.position
      // The same corner must move alike on every face that shares it, or the ball comes apart.
      for (let i = 0; i < p.count; i++) {
        const k = .65 + .7 * Math.abs(Math.sin(p.getX(i) * 911 + p.getY(i) * 577 + p.getZ(i) * 353))
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .7, p.getZ(i) * k)
      }
      put(ball, '#c2bcaa', x, y + size * .45, z, .3)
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
      put(new T.TetrahedronGeometry(size).scale(1, .5, 1), '#5a5040', back + .012 + r() * .08, y + size * .2, wall + .01 + r() * r() * .26)
    }
  }
  const out = new T.Group()
  for (const [list, kind] of [[parts, 'paper'], [leaves, 'leaf']] as const) {
    if (!list.length) continue
    const mesh = new T.Mesh(mergeGeometries(list), finish(kind))
    mesh.userData.excludeFromBake = true
    out.add(mesh)
  }
  return out
}
