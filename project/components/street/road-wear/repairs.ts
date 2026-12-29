import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import type { wearAtlas } from './atlas'
import type { Road } from './index'

// Sample the sawn joint at pixel 12 on each side of the patch picture.
function cuts(size: number, count: number) {
  const inner = Array.from({ length: count + 1 }, (_, i) => 22 + (size - 44) * i / count)
  return [0, 8, 12, 16, ...inner, size - 16, size - 12, size - 8, size].map(p => p / size)
}

// One indexed surface for the repairs. Heights in metres stay between the tone and the ironwork.
export function repairs(road: Road, atlas: ReturnType<typeof wearAtlas>) {
  const position: number[] = [], uv: number[] = [], colour: number[] = [], index: number[] = []
  const occupied: T.Box2[] = []
  const r = random(8201)
  const nx = cuts(512, lightGraphics ? 5 : 13), nz = cuts(352, lightGraphics ? 3 : 8)

  function surface(name: string, x: number, z: number, yaw: number, flip: boolean, columns: number) {
    const [u0, v0, u1, v1] = atlas.cell(name)
    const c = Math.cos(yaw), s = Math.sin(yaw), start = position.length / 3
    const bounds = new T.Box2()
    const point = new T.Vector2()
    function add(dx: number, dz: number, y: number, u: number, v: number, shade: number, alpha: number) {
      point.set(x + dx * c + dz * s, z - dx * s + dz * c)
      bounds.expandByPoint(point)
      const i = position.length / 3
      position.push(point.x, y, point.y)
      uv.push(u0 + (flip ? 1 - u : u) * (u1 - u0), v1 - v * (v1 - v0))
      colour.push(shade, shade, shade, alpha)
      if (i >= start + columns && (i - start) % columns) {
        const a = i - columns - 1
        index.push(a, i - 1, a + 1, a + 1, i - 1, i)
      }
    }
    const firstIndex = index.length
    function finish() {
      if (bounds.min.x >= road.west && bounds.max.x <= road.east &&
          bounds.min.y > road.farCurb + .5 && bounds.max.y < road.curb - .5 &&
          !occupied.some(box => box.intersectsBox(bounds))) {
        occupied.push(bounds)
        return
      }
      position.length = start * 3
      uv.length = start * 2
      colour.length = start * 4
      index.length = firstIndex
    }
    return { add, finish }
  }

  function patch(name: string, x: number, z: number, w: number, d: number, yaw: number, alpha: number, flip: boolean, shade: number) {
    const grid = surface(name, x, z, yaw, flip, nx.length)
    const crown = name === 'patch' ? .00065 : .00035
    for (const v of nz) for (const u of nx) {
      const edge = Math.min(512 * Math.min(u, 1 - u), 352 * Math.min(v, 1 - v))
      // A compacted centre with a narrow lip of tar and a worn shoulder inside it.
      const rise = edge < 10 ? 0 : edge < 14 ? .00092 : edge < 20 ? .00018 : crown
      const y = .0015 + rise * (.7 + .3 * r())
      const dx = (u - .5 + (r() - .5) * .0035) * w
      const dz = (v - .5 + (r() - .5) * .005) * d
      grid.add(dx, dz, y, u, v, shade * (.88 + r() * .22), alpha)
    }
    grid.finish()
  }

  function seal(x: number, z: number, length: number, yaw: number, flip: boolean) {
    const grid = surface('seam', x, z, yaw, flip, 5)
    const steps = Math.ceil(length / (lightGraphics ? .09 : .045))
    let drift = 0
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, taper = Math.min(1, t * 14, (1 - t) * 14)
      drift = drift * .91 + (r() - .5) * .026
      const width = (.006 + r() * .009 + (r() < .08 ? .008 : 0)) * (.15 + taper * .85)
      const rise = (.00055 + r() * .00042) * taper
      const shade = .65 + r() * .6
      for (const side of [1, .55, 0, -.55, -1]) {
        const y = .0015 + rise * (1 - side * side)
        const alpha = Math.abs(side) === 1 ? 0 : taper * .92
        grid.add((t - .5) * length, drift + side * width, y, t, .5 + side * .45, shade, alpha)
      }
    }
    grid.finish()
  }

  function mesh() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 4))
    geometry.setIndex(index)
    geometry.computeVertexNormals()
    const material = new T.MeshStandardMaterial({
      map: atlas.map, vertexColors: true, roughness: .74, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    })
    const result = new T.Mesh(geometry, material)
    result.renderOrder = -2.5
    return result
  }
  return { patch, seal, mesh }
}
