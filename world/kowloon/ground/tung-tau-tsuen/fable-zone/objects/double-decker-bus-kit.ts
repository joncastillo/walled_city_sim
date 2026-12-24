import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { streetReflection } from '../../../../../../materials/shop-reflection'

// Parts collector shared by the bus, the taxi and the news stand. Every part is baked where it stands and merged by
// material when done(), so an object of hundreds of parts costs one draw a material. Metres.
export type P3 = [number, number, number]
export type UVOf = (p: T.Vector3, n: T.Vector3) => [number, number]
// at: where the part goes. turn: Euler angles applied first. color: a tint for materials that use vertex colours.
// uv: texture coordinates worked out from the finished position. cell: squeeze the part's own 0..1 coordinates
// into one cell of an atlas, given as [u0, v0, u1, v1].
export type Opt = { at?: P3, turn?: P3, color?: string, uv?: UVOf, cell?: Cell, scale?: P3 }
export type Cell = [number, number, number, number]

// A cell of a square atlas from its pixel box (y down, as painted).
export const cellOf = (x: number, y: number, w: number, h: number, size = 1024): Cell =>
  [x / size, 1 - (y + h) / size, (x + w) / size, 1 - y / size]

export function collector() {
  const lists = new Map<T.Material, T.BufferGeometry[]>()
  const p = new T.Vector3(), n = new T.Vector3(), tint = new T.Color()
  function add(source: T.BufferGeometry, m: T.Material, o: Opt = {}) {
    const g = source.index ? source.toNonIndexed() : source
    if (o.scale) g.scale(...o.scale)
    if (o.turn) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...o.turn)))
    if (o.at) g.translate(...o.at)
    if (!g.attributes.normal) g.computeVertexNormals()
    const at = g.attributes.position, count = at.count
    const uv = (g.attributes.uv as T.BufferAttribute | undefined) ?? new T.BufferAttribute(new Float32Array(count * 2), 2)
    if (o.uv) for (let i = 0; i < count; i++) {
      p.fromBufferAttribute(at, i); n.fromBufferAttribute(g.attributes.normal, i)
      uv.setXY(i, ...o.uv(p, n))
    } else if (o.cell) {
      const [u0, v0, u1, v1] = o.cell
      for (let i = 0; i < count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
    }
    g.setAttribute('uv', uv)
    const colors = new Float32Array(count * 3)
    tint.set(o.color ?? '#ffffff')
    for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name)
    const list = lists.get(m)
    if (list) list.push(g)
    else lists.set(m, [g])
    return g
  }
  const box = (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, o: Opt & { round?: number, smooth?: number } = {}) =>
    add(o.round ? new RoundedBoxGeometry(w, h, d, o.smooth ?? 1, Math.min(o.round, w / 2, h / 2, d / 2)) : new T.BoxGeometry(w, h, d), m, { ...o, at: [x, y, z] })
  // A round bar between two points.
  const rod = (m: T.Material, a: P3, b: P3, radius: number, o: Opt & { sides?: number, open?: boolean } = {}) => {
    const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), long = way.length()
    const g = new T.CylinderGeometry(radius, radius, long, o.sides ?? 8, 1, o.open ?? false).translate(0, long / 2, 0)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
    return add(g, m, { ...o, at: a })
  }
  // A bar bent through several points.
  const pipe = (m: T.Material, points: P3[], radius: number, o: Opt & { sides?: number } = {}) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q => new T.Vector3(...q)), false, 'catmullrom', .2), points.length * 5, radius, o.sides ?? 6), m, o)
  // A flat card facing +z before it is turned: w along x, h along y.
  const card = (m: T.Material, w: number, h: number, o: Opt = {}) => add(new T.PlaneGeometry(w, h), m, o)
  // A flat four-sided piece from its corners, anticlockwise as seen from the front.
  const quad = (m: T.Material, a: P3, b: P3, c: P3, d: P3, o: Opt = {}) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3))
    g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
    g.computeVertexNormals()
    return add(g, m, o)
  }
  // A turned shape from [radius, height] pairs, spun about y.
  const lathe = (m: T.Material, profile: [number, number][], o: Opt & { sides?: number } = {}) =>
    add(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), o.sides ?? 24), m, o)
  function done(name: string) {
    const root = new T.Group()
    root.name = name
    for (const [m, list] of lists) {
      const mesh = new T.Mesh(mergeGeometries(list), m)
      mesh.renderOrder = (m.userData.order as number | undefined) ?? 0
      root.add(mesh)
    }
    return root
  }
  return { add, box, rod, pipe, card, quad, lathe, done }
}
export type Parts = ReturnType<typeof collector>

// A fine speckle so that no tinted part is a flat tone. The tint comes from each part's vertex colours.
let speckle: T.Texture | undefined
function grain() {
  return speckle ??= canvasMap(128, 128, c => {
    const r = random(4117)
    c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,255,' + r() * .22 + ')' : 'rgba(60,54,44,' + r() * .13 + ')'
      c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 2)
    }
  })
}

// The finishes every object here shares. All take their colour from the part: matte for rubber, cloth, wood and
// painted iron; gloss for enamel and lamp lenses; metal for chrome and aluminium.
const kept = new Map<string, T.Material>()
const keep = <M extends T.Material>(key: string, make: () => M) => (kept.get(key) ?? kept.set(key, make()).get(key)!) as M
export const matte = () => keep('matte', () => new T.MeshStandardMaterial({ map: grain(), vertexColors: true, roughness: .86 }))
export const gloss = () => keep('gloss', () => new T.MeshStandardMaterial({ map: grain(), vertexColors: true, roughness: .2,
  metalness: .1, envMap: streetReflection(), envMapIntensity: .7 }))
export const metal = () => keep('metal', () => new T.MeshStandardMaterial({ map: grain(), vertexColors: true, roughness: .3,
  metalness: .92, envMap: streetReflection(), envMapIntensity: .9 }))

// Seeded helpers for the painted textures.
export function brush(c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed)
  return {
    r,
    fill: (color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h) },
    // Short random flecks of one colour over a box.
    flecks(color: string, count: number, x: number, y: number, w: number, h: number, long = 4, tall = 2) {
      c.fillStyle = color
      for (let i = 0; i < count; i++) c.fillRect(x + r() * w, y + r() * h, 1 + r() * long, 1 + r() * tall)
    },
    // Runs of dirt or rust falling from a line.
    streaks(rgb: string, count: number, x: number, y: number, w: number, reach: number, strength = .3) {
      for (let i = 0; i < count; i++) {
        const sx = x + r() * w, long = reach * (.25 + r() * .75), wide = 1 + r() * 4
        const run = c.createLinearGradient(0, y, 0, y + long)
        run.addColorStop(0, 'rgba(' + rgb + ',' + strength * (.4 + r() * .6) + ')'); run.addColorStop(1, 'rgba(' + rgb + ',0)')
        c.fillStyle = run; c.fillRect(sx, y, wide, long)
      }
    },
    // A soft round stain.
    blot(rgb: string, x: number, y: number, rx: number, ry: number, strength: number) {
      c.save(); c.translate(x, y); c.scale(1, ry / rx)
      const stain = c.createRadialGradient(0, 0, 0, 0, 0, rx)
      stain.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')'); stain.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = stain; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore()
    },
  }
}

// The brush face asked for on every Chinese sign here; Latin lettering uses a plain grotesque of the period.
export const BRUSH = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
export const GROTESQUE = '"Helvetica Neue", Helvetica, Arial, sans-serif'
