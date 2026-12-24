// Shapes and finishes shared by the altar room's shrine, hangings and offering tables. Parts are gathered by
// material and merged, so a whole piece takes a few draws.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type XYZ = [number, number, number]

export class Parts {
  private list = new Map<T.Material, T.BufferGeometry[]>()
  add(material: T.Material, shape: T.BufferGeometry, [x, y, z]: XYZ = [0, 0, 0]) {
    const ready = shape.index ? shape.toNonIndexed() : shape.clone()
    ready.translate(x, y, z)
    let same = this.list.get(material)
    if (!same) this.list.set(material, same = [])
    same.push(ready)
  }
  box(material: T.Material, size: XYZ, at: XYZ, soft = .006) {
    this.add(material, new RoundedBoxGeometry(...size, 2, Math.min(soft, Math.min(...size) * .45)), at)
  }
  // A round bar from one point to another, narrowing from r to end.
  bar(material: T.Material, from: XYZ, to: XYZ, r: number, end = r, sides = 10) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to)
    const shape = new T.CylinderGeometry(end, r, a.distanceTo(b), sides)
    shape.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    this.add(material, shape, a.add(b).multiplyScalar(.5).toArray())
  }
  cord(material: T.Material, points: XYZ[], r: number) {
    this.add(material, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 6, r, 6))
  }
  ball(material: T.Material, size: XYZ, at: XYZ, sides = 16) {
    this.add(material, new T.SphereGeometry(.5, sides, Math.max(8, sides * .7 | 0)).scale(...size), at)
  }
  // Turned on a lathe from [radius, height] pairs, foot at `at`.
  turned(material: T.Material, profile: [number, number][], at: XYZ, sides = 24) {
    this.add(material, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides), at)
  }
  group() {
    const g = new T.Group()
    for (const [material, shapes] of this.list) g.add(new T.Mesh(mergeGeometries(shapes), material))
    return g
  }
}

type Draw = (c: CanvasRenderingContext2D, r: () => number, w: number, h: number) => void
// Age for any surface: faded patches, soot, specks and scratches.
export function age(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, amount = 1) {
  for (let i = 0; i < 40; i++) {
    const x = r() * w, y = r() * h, d = (.04 + r() * r() * .22) * Math.max(w, h), g = c.createRadialGradient(x, y, 0, x, y, d)
    g.addColorStop(0, r() < .7 ? `rgba(30,16,6,${.06 + r() * .14 * amount})` : `rgba(255,232,190,${.04 + r() * .08 * amount})`)
    g.addColorStop(1, 'rgba(30,16,6,0)')
    c.fillStyle = g
    c.fillRect(x - d, y - d, d * 2, d * 2)
  }
  for (let i = 0; i < w * h / 180 * amount; i++) {
    c.fillStyle = r() < .65 ? 'rgba(24,12,4,.28)' : 'rgba(255,240,205,.25)'
    c.fillRect(r() * w, r() * h, 1 + r() * 2, 1)
  }
}

export function texture(w: number, h: number, seed: number, draw: Draw) {
  const map = canvasMap(w, h, c => draw(c, random(seed), w, h))
  map.anisotropy = 8
  return map
}

const made = new Map<string, T.Material>()
export function material(key: string, make: () => T.Material) {
  let m = made.get(key)
  if (!m) made.set(key, m = make())
  return m
}
export const flat = (color: string, roughness = .7, metalness = 0) => material(`flat${color}${roughness}${metalness}`, () => {
  const map = texture(128, 128, 7, (c, r, w, h) => { c.fillStyle = '#f1ede6'; c.fillRect(0, 0, w, h); age(c, r, w, h) })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ color, map, roughness, metalness })
})
// Old vermilion lacquer and dark rosewood, with grain showing through.
const grained = (key: string, color: string, roughness: number) => material(key, () => {
  const map = texture(256, 256, key.length * 71, (c, r, w, h) => {
    c.fillStyle = '#e9e4dc'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
      const x = r() * w
      c.strokeStyle = r() < .7 ? `rgba(40,12,4,${.1 + r() * .25})` : 'rgba(255,230,200,.3)'
      c.lineWidth = .5 + r() * 2
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 16 - 8, h / 3, x + r() * 16 - 8, h * .66, x, h); c.stroke()
    }
    age(c, r, w, h)
  })
  return new T.MeshStandardMaterial({ color, map, roughness, metalness: .05 })
})
export const lacquer = () => grained('lacquer', '#8c2016', .34)
export const rosewood = () => grained('rosewood', '#3e2114', .42)
export const gilt = () => flat('#c29a3c', .36, .7)
export const brass = () => flat('#8d7036', .42, .75)
export const red = () => flat('#a52a1c', .75)
export const flame = () => material('altar-flame', () => glow('#ffb75a', 1.5))
export const ember = () => material('altar-ember', () => glow('#ff6a20', 1.2))

// Characters written down a strip or along a plaque, brushed in gold leaf with a dark edge.
export function write(c: CanvasRenderingContext2D, words: string, x: number, y: number, size: number, step: number, down = true, colour = '#e9c25e') {
  c.font = `bold ${size}px "Noto Serif CJK TC", "Songti TC", serif`
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineWidth = size * .06
  c.strokeStyle = 'rgba(48,14,4,.65)'
  c.fillStyle = colour
  ;[...words].forEach((word, i) => {
    const px = down ? x : x + i * step, py = down ? y + i * step : y
    c.strokeText(word, px, py)
    c.fillText(word, px, py)
  })
}

// A hung length of cloth: a sheet w by h whose top is at y 0, with shallow folds that open towards the hem and,
// when asked, a scalloped or pointed hem. Its picture runs once across it.
export function cloth(w: number, h: number, folds: number, depth: number, hem?: (u: number) => number) {
  const shape = new T.PlaneGeometry(w, h, Math.max(8, Math.ceil(w * 80)), 12), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / w + .5, v = .5 - at.getY(i) / h
    at.setXYZ(i, at.getX(i), -v * h - (hem ? hem(u) * Math.max(0, v - .75) * 4 : 0), Math.sin(u * Math.PI * 2 * folds) * depth * (.25 + v) + Math.sin(u * 23 + v * 9) * depth * .2)
  }
  shape.computeVertexNormals()
  return shape
}
export const bothSides = (map: T.Texture, roughness = .8) => new T.MeshStandardMaterial({ map, roughness, side: T.DoubleSide, alphaTest: .5 })

// A tassel hung from `at`: a bound head and its fall of threads.
export function tassel(p: Parts, at: XYZ, long: number, colour: T.Material = red()) {
  const [x, y, z] = at
  p.ball(gilt(), [.018, .02, .018], [x, y - .01, z], 10)
  p.turned(colour, [[0, -long], [.014, -long], [.009, -long * .45], [.006, -.022], [0, -.02]], at, 10)
}
