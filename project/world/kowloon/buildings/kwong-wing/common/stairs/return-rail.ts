import * as T from 'three'
import { tier } from '../../../../../../../engine/quality'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { aged } from '../../../../../../materials/oxidation'
import { stair } from '../../plan'

const { landing, turn, divide, tread } = stair
const bend = .08, radius = .023, z = divide + bend

// Continue the adjacent red enamel. Hands smooth the crown most at the turns.
function enamel() {
  const width = 128, height = tier === 'low' ? 512 : 2048
  function surface(rough: boolean) {
    const rand = random(3817)
    const map = canvasMap(width, height, ctx => {
      const pixels = ctx.createImageData(width, height)
      for (let row = 0; row < height; row++) {
        const t = row / height
        const blend = T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, .045)
        const contact = .52 + .15 * Math.sin(t * 41) + .09 * Math.sin(t * 93) + .28 * Math.abs(2 * t - 1) ** 6
        const centre = 64 + 5 * Math.sin(31 * t) + 2 * Math.sin(85 * t)
        for (let col = 0; col < width; col++) {
          const grain = rand() - .5
          const rub = blend * contact * Math.exp(-(((col - centre) / 19) ** 2))
          const crown = Math.cos(Math.PI * (col - 64) / 64)
          const edge = .84 + .18 * T.MathUtils.smoothstep(crown, .19, .98)
          const light = T.MathUtils.lerp(edge, .81 + .19 * crown + grain * .09, blend)
          const i = 4 * (row * width + col)
          const gloss = 130 + blend * (40 + 18 * grain) - 102 * rub
          pixels.data[i] = rough ? gloss : 145 * light + 23 * rub
          pixels.data[i + 1] = rough ? gloss : 57 * light + 33 * rub
          pixels.data[i + 2] = rough ? gloss : 33 * light + 24 * rub
          pixels.data[i + 3] = 255
        }
      }
      ctx.putImageData(pixels, 0, 0)
      // Small breaks along the exposed shoulders.
      for (let i = 0; i < 46; i++) {
        const x = (i % 2 ? 34 : 81) + rand() * 14, y = rand() * height
        for (let j = 0; j < 8; j++) {
          ctx.fillStyle = rough ? '#cccccc' : j % 3 ? '#55372c' : '#855032'
          ctx.fillRect(x + rand() * 2, y + rand() * height * .003, rand() + .4, height * .0012)
        }
      }
    }, false, height)
    if (rough) map.colorSpace = T.NoColorSpace
    return map
  }
  const roughnessMap = surface(true)
  return new T.MeshStandardMaterial({ map: surface(false), roughnessMap, bumpMap: roughnessMap, bumpScale: .024, metalness: .18 })
}

function grip(mid: number, slope: number) {
  const sides = tier === 'low' ? 8 : 16, steps = sides * 2
  const positions: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = []
  const length = turn - landing + 2 * Math.PI * bend
  function ring(x: number, y: number, depth: number, heading: number, pitch: number, distance: number) {
    const side = new T.Vector3(-Math.sin(heading), 0, Math.cos(heading))
    const down = new T.Vector3(pitch * Math.cos(heading), -1, pitch * Math.sin(heading)).normalize()
    for (let j = 0; j <= sides; j++) {
      const a = 2 * Math.PI * j / sides
      const n = down.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
      const i = positions.length / 3, b = i - sides - 1
      positions.push(x + radius * n.x, y + radius * n.y, depth + radius * n.z)
      normals.push(n.x, n.y, n.z)
      uv.push(j / sides, distance / length)
      if (j && b > 0) indices.push(b - 1, i - 1, b, b, i - 1, i)
    }
  }
  // Ease the pitch through each half-circle. Both open rings match the
  // direction, diameter and side count of the adjoining flights.
  for (const upper of [false, true]) {
    const sign = upper ? -1 : 1
    const start = upper ? length - Math.PI * bend : 0
    const level = upper ? mid + (turn - landing) * slope : mid
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI * i / steps
      const x = (upper ? landing : turn) + sign * bend * Math.sin(a)
      const y = level + slope * bend * Math.sin(2 * a) / 2
      ring(x, y, divide - sign * bend * Math.cos(a), upper ? Math.PI + a : a, slope * Math.cos(2 * a), start + bend * a)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const rail = new T.Mesh(geo, enamel())
  rail.name = 'Return flight handrail'
  return rail
}

export function returnRail(g: T.Group, floor: number, height: number) {
  const mid = floor + height / 2 + .9, slope = height / (16 * tread)
  const at = (x: number) => mid + (turn - x) * slope
  const scale = Math.hypot(1, slope)
  const rail = grip(mid, slope)
  g.add(rail)
  const steel = (aged('#4c463e') as T.MeshStandardMaterial).clone()
  steel.roughness = .72
  steel.normalScale.set(.24, .24)
  const sides = tier === 'low' ? 16 : 24
  const post = (i: number) => landing + (i + .5) * tread
  const bar = .012
  // Keep the foot and the flared weld in one turned profile. Cut the
  // saddle to the actual facets of the pipe, including the curved end.
  for (let i = 0; i <= 8; i++) {
    const nose = i === 8, main = nose || i === 0 || i === 3 || i === 7
    const x = nose ? turn + bend : post(i), depth = nose ? divide : z
    const y = nose ? mid : at(x), r = main ? .018 : .009
    const base = main ? floor + height - i * height / 16 + .0005 : y - .62
    const profile = main ? [
      [.027, base], [.027, base + .004], [.026, base + .006],
      [.022, base + .007], [.021, base + .021], [r, base + .024],
    ] : [[r, base], [r, base + .03]]
    profile.push([r, y - .06], [r, y - .006], [r + .0015, y - .003], [r + .002, y])
    const geo = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), sides)
    const { position, uv } = geo.attributes
    const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0))
    for (let j = 0; j < position.count; j++) {
      const dx = position.getX(j), dz = position.getZ(j)
      const row = j % profile.length, gap = profile.length - 1 - row
      if (gap <= 2) {
        ray.ray.origin.set(x + dx, y - .1, depth + dz)
        const hit = ray.intersectObject(rail, false)[0]
        position.setY(j, (hit?.point.y ?? y - .04) - gap * .003 - .0007)
      } else if (!main && !row) {
        position.setY(j, base - slope * dx + scale * Math.sqrt(bar ** 2 - dz ** 2) + .0003)
      }
      uv.setXY(j, uv.getX(j) * .22 + i * .13, position.getY(j) * 1.8)
    }
    geo.computeVertexNormals()
    const upright = new T.Mesh(geo, steel)
    upright.position.set(x, 0, depth)
    g.add(upright)
  }

  // End each lower rail against the outside of the two full-height posts.
  for (const [a, b] of [[0, 3], [3, 7]]) {
    const geo = new T.CylinderGeometry(bar, bar, 1, sides, 1, true)
    const { position, normal, uv } = geo.attributes
    for (let j = 0; j < position.count; j++) {
      const dz = position.getZ(j), left = position.getY(j) > 0
      const offset = Math.sqrt(.018 ** 2 - dz ** 2) + .0003
      const x = left ? post(a) + offset : post(b) - offset
      const ny = normal.getX(j) / scale
      position.setXYZ(j, x, at(x) - .62 + ny * scale ** 2 * bar, z + dz)
      normal.setXYZ(j, slope * ny, ny, normal.getZ(j))
      uv.setXY(j, uv.getX(j) * .15, x * scale * 1.8)
    }
    g.add(new T.Mesh(geo, steel))
  }
}
