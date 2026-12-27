// Worn wall, floor and ceiling sheets painted in code for the 8/F rooms. A sheet lies a few millimetres inside the
// built box and is left out of the light bake, so the baked meshes under it keep their layout. Each picture is laid
// out in metres over its whole surface, so damp, soot and chips sit where the room puts them. One data picture holds
// the relief (red) and the roughness (green).
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random, type XYZ } from '../../../../../engine/objects'

export type Ctx = CanvasRenderingContext2D
export const scale = 420

// The two canvases of a surface, both addressed in metres: x from the left, y up from the foot.
export type Brush = {
  c: Ctx, d: Ctx, wide: number, tall: number, r: () => number,
  // A flat rectangle of paint, with its relief and roughness (0 to 1; leave out to keep what is there).
  rect(x: number, y: number, w: number, h: number, color: string, relief?: number, rough?: number): void,
  // A soft round stain, w by h metres across.
  soft(x: number, y: number, w: number, h: number, rgb: string, alpha: number): void,
  // A ragged flake about 'size' metres across.
  flake(x: number, y: number, size: number, color: string, relief?: number, rough?: number): void,
  // A wandering hair crack.
  crack(x: number, y: number, long: number, heading: number, color: string): void,
  // A run of water or grease down from a point.
  run(x: number, y: number, long: number, w: number, rgb: string, alpha: number): void,
  // Fine grain over the whole surface.
  grain(count: number, dark: number, light: number): void,
}

const data = (relief: number, rough: number, alpha = 1) => `rgba(${Math.round(relief * 255)},${Math.round(rough * 255)},0,${alpha})`

function brush(c: Ctx, d: Ctx, wide: number, tall: number, seed: number): Brush {
  const r = random(seed), X = (x: number) => x * scale, Y = (y: number) => (tall - y) * scale
  const knot = (ctx: Ctx, x: number, y: number, size: number, points: [number, number, number][]) => {
    ctx.beginPath()
    for (const [dx, dy, s] of points) {
      const px = X(x + dx * size), py = Y(y + dy * size), radius = Math.max(.6, s * size * scale)
      ctx.moveTo(px + radius, py)
      ctx.arc(px, py, radius, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  const soft: Brush['soft'] = (x, y, w, h, rgb, alpha) => {
    c.save()
    c.translate(X(x), Y(y))
    c.scale(w * scale / 2, h * scale / 2)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, `rgba(${rgb},${alpha})`)
    g.addColorStop(.55, `rgba(${rgb},${alpha * .55})`)
    g.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  return {
    c, d, wide, tall, r, soft,
    rect(x, y, w, h, color, relief, rough) {
      c.fillStyle = color
      c.fillRect(X(x), Y(y + h), w * scale, h * scale)
      if (relief === undefined) return
      d.fillStyle = data(relief, rough ?? .85)
      d.fillRect(X(x), Y(y + h), w * scale, h * scale)
    },
    flake(x, y, size, color, relief, rough) {
      const points = Array.from({ length: 12 }, (): [number, number, number] => {
        const a = r() * Math.PI * 2, far = r() * .5
        return [Math.cos(a) * far * 1.3, Math.sin(a) * far * .8, .08 + r() * .24]
      })
      c.fillStyle = color
      knot(c, x, y, size, points)
      if (relief === undefined) return
      d.fillStyle = data(relief, rough ?? .9)
      knot(d, x, y, size, points)
    },
    crack(x, y, long, heading, color) {
      const steps = Math.ceil(long / .025)
      c.strokeStyle = color
      d.strokeStyle = data(.2, .9)
      c.lineCap = d.lineCap = 'round'
      let px = x, py = y, a = heading
      for (let i = 0; i < steps; i++) {
        const nx = px + Math.cos(a) * .025, ny = py + Math.sin(a) * .025
        for (const ctx of [c, d]) {
          ctx.lineWidth = Math.max(.6, (1 - i / steps) * 2.2)
          ctx.beginPath(); ctx.moveTo(X(px), Y(py)); ctx.lineTo(X(nx), Y(ny)); ctx.stroke()
        }
        px = nx; py = ny
        a += (r() - .5) * 1.1 + (heading - a) * .15
      }
    },
    run(x, y, long, w, rgb, alpha) {
      const g = c.createLinearGradient(0, Y(y), 0, Y(y - long))
      g.addColorStop(0, `rgba(${rgb},${alpha})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g
      c.fillRect(X(x), Y(y), w * scale, long * scale)
    },
    grain(count, dark, light) {
      for (let i = 0; i < count; i++) {
        const x = r() * wide * scale, y = r() * tall * scale, s = 1 + r() * 2.6, dim = r() < .6
        c.fillStyle = dim ? `rgba(38,26,16,${r() * dark})` : `rgba(255,246,228,${r() * light})`
        c.fillRect(x, y, s, s)
        d.fillStyle = data(dim ? .38 : .66, .88, .35)
        d.fillRect(x, y, s, s)
      }
    },
  }
}

export type Picture = { wide: number, tall: number, map: T.Texture, data: T.Texture }

export function picture(wide: number, tall: number, seed: number, draw: (b: Brush) => void): Picture {
  const w = Math.round(wide * scale), h = Math.round(tall * scale)
  const relief = document.createElement('canvas')
  relief.width = w
  relief.height = h
  const d = relief.getContext('2d', { willReadFrequently: true })!
  d.fillStyle = data(.5, .86)
  d.fillRect(0, 0, w, h)
  const map = canvasMap(w, h, c => draw(brush(c, d, wide, tall, seed)))
  const shape = canvasMap(w, h, ctx => ctx.drawImage(relief, 0, 0))
  shape.colorSpace = T.NoColorSpace
  relief.width = relief.height = 0
  return { wide, tall, map, data: shape }
}

// 'fill' stands for the room's bounced light, which a sheet outside the bake does not get otherwise.
export function worn(p: Picture, fill = .07, bump = 2.2) {
  return new T.MeshStandardMaterial({ map: p.map, bumpMap: p.data, roughnessMap: p.data, roughness: 1, bumpScale: bump,
    emissive: '#ffffff', emissiveMap: p.map, emissiveIntensity: fill })
}

// A hole in a wall: from and to along the wall in building coordinates, low and high above the floor.
export type Hole = [from: number, to: number, low: number, high: number]
// 'n' is a north wall seen from inside the room, so it faces south, and so on.
export type Face = 'n' | 's' | 'w' | 'e'

function add(g: T.Object3D, corners: XYZ[], uvs: [number, number][], finish: T.Material) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs.flat(), 2))
  geo.setIndex([0, 2, 1, 2, 3, 1])
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, finish)
  mesh.userData.excludeFromBake = true
  mesh.receiveShadow = true
  g.add(mesh)
}

// The wall standing at 'at', running u0 to u1 along x or z, from the floor at y up to 'tall'. The picture reads left
// to right as seen from inside, and 'offset' is how far along the picture this stretch starts.
export function wallSheet(g: T.Object3D, face: Face, at: number, u0: number, u1: number, y: number, tall: number, finish: T.Material,
  p: Picture, holes: Hole[] = [], offset = 0) {
  const backwards = face === 's' || face === 'w'
  const rect = (a: number, b: number, low: number, high: number) => {
    if (b - a < .002 || high - low < .002) return
    const [left, right] = backwards ? [b, a] : [a, b]
    const s = (u: number) => (offset + (backwards ? u1 - u : u - u0)) / p.wide
    const point = (u: number, h: number): XYZ => face === 'n' || face === 's' ? [u, y + h, at] : [at, y + h, u]
    add(g, [point(left, high), point(right, high), point(left, low), point(right, low)],
      [[s(left), high / p.tall], [s(right), high / p.tall], [s(left), low / p.tall], [s(right), low / p.tall]], finish)
  }
  let from = u0
  for (const [a, b, low, high] of [...holes].sort((m, n) => m[0] - n[0])) {
    rect(from, a, 0, tall)
    rect(a, b, 0, low)
    rect(a, b, high, tall)
    from = b
  }
  rect(from, u1, 0, tall)
}

// A floor or ceiling rectangle cut from a picture of the whole room, whose north-west corner is (west, north). The
// picture's left edge is west and its foot is south.
export function flatSheet(g: T.Object3D, up: boolean, height: number, [a, b, c, d]: number[], finish: T.Material, p: Picture, west: number, north: number) {
  const s = (x: number) => (x - west) / p.wide, t = (z: number) => 1 - (z - north) / p.tall
  const corners: XYZ[] = up ? [[a, height, c], [b, height, c], [a, height, d], [b, height, d]] : [[a, height, d], [b, height, d], [a, height, c], [b, height, c]]
  add(g, corners, corners.map(([x, , z]): [number, number] => [s(x), t(z)]), finish)
}
