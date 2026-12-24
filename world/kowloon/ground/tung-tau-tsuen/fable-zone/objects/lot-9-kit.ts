import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { random } from '../../../../../../engine/objects'

// Shared tools for the Fable worker's objects (lot-9, white-van, road-surface): a geometry bag that joins every part
// drawn with one material into a single mesh, and painted textures that are redrawn once the brush font has loaded.
// Metres. A material made by tiled() repeats every `tile` metres whatever the size of the part it is put on.
export const FONT = '"SignBrushEstate", "DFKai-SB", "KaiTi", serif'
export const SCRIPT = '"Brush Script MT", "Segoe Script", "Snell Roundhand", "Apple Chancery", "URW Chancery L", cursive'
export type XYZ = [number, number, number]
export type Rect = [number, number, number, number]
export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void
export { random }

// The estate brush font is added by the game before the road is built. A preview of one object alone may paint first,
// so lettered textures are painted again when the font arrives.
let fontReady: Promise<unknown> | undefined
function brushFont() {
  return fontReady ??= (async () => {
    if (document.fonts.check('700 40px "SignBrushEstate"', '\u{58eb}')) return
    try { document.fonts.add(await new FontFace('SignBrushEstate', 'url(/fonts/signs-brush-estate.woff2)').load()) } catch { /* the device's own face stands in */ }
  })()
}

type Look = { rough?: number, metal?: number, tile?: number, lettered?: boolean, clear?: boolean, cut?: boolean, both?: boolean, bump?: number }
// A painted material. Parts put in a Bag are tinted by vertex colour, so one light texture serves many paints.
export function painted(w: number, h: number, draw: Draw, look: Look = {}) {
  const map = canvasMap(w, h, c => draw(c, w, h), look.lettered)
  const m = new T.MeshStandardMaterial({ map, roughness: look.rough ?? .85, metalness: look.metal ?? 0, vertexColors: true })
  if (look.bump) { m.bumpMap = map; m.bumpScale = look.bump }
  if (look.clear) { m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2 }
  if (look.cut) m.alphaTest = .5
  if (look.both) m.side = T.DoubleSide
  m.userData.tile = look.tile ?? 0
  if (look.lettered) void brushFont().then(() => {
    const surface = map.image as HTMLCanvasElement, c = surface.getContext?.('2d')
    if (!c || surface.width !== w) return
    c.clearRect(0, 0, w, h); draw(c, w, h); map.needsUpdate = true
  })
  return m
}

// Small marks scattered over a canvas: the grain that keeps a painted surface from reading as a flat tone.
export function speckle(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, count: number, colors: string[], size = 3) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colors[Math.floor(r() * colors.length)]
    c.fillRect(x + r() * w, y + r() * h, 1 + r() * size, 1 + r() * size)
  }
}

// A soft irregular blot, drawn nine times so that it wraps at the edges of a repeating texture.
export function blot(c: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, radius: number, color: string, wrap = true) {
  for (const dx of wrap ? [-w, 0, w] : [0]) for (const dy of wrap ? [-h, 0, h] : [0]) {
    const fade = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, radius)
    fade.addColorStop(0, color); fade.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'))
    c.fillStyle = fade; c.fillRect(x + dx - radius, y + dy - radius, radius * 2, radius * 2)
  }
}

// Streaks that start at a line and fade downward: rain off a sill, rust off a bolt, lime out of a crack.
export function runs(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, count: number, rgb: string, strength = .5) {
  for (let i = 0; i < count; i++) {
    const at = x + r() * w, long = h * (.2 + r() * .8), wide = 1 + r() * r() * 14
    const run = c.createLinearGradient(0, y, 0, y + long)
    run.addColorStop(0, 'rgba(' + rgb + ',' + (strength * (.3 + r() * .7)).toFixed(3) + ')'); run.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = run; c.fillRect(at, y, wide, long)
  }
}

// Map a shape's own 0 to 1 texture square into one rectangle (pixels, y down) of an atlas `size` pixels square.
export function inRect(geo: T.BufferGeometry, [x, y, w, h]: Rect, size = 1024) {
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / size, 1 - (y + (1 - uv.getY(i)) * h) / size)
  return geo
}

function color(tint: string | T.Color) { return typeof tint === 'string' ? new T.Color(tint) : tint }

// Texture coordinates taken from position, so a tiled texture keeps its scale on every part.
function worldUV(geo: T.BufferGeometry, tile: number) {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), uv = geo.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
    if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile)
    else if (ay >= az) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile)
    else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile)
  }
}

type Place = { at?: XYZ, turn?: XYZ, tint?: string | T.Color, size?: XYZ, fixedUV?: boolean }

// Collects parts by material and joins each material's parts into one mesh. within() nests a local frame.
export class Bag {
  private parts = new Map<T.Material, T.BufferGeometry[]>()
  private frames: T.Matrix4[] = [new T.Matrix4()]
  readonly group = new T.Group()

  // Run a builder with its own origin and turn about y.
  within(at: XYZ, turnY: number, build: () => void) {
    const m = new T.Matrix4().makeRotationY(turnY).setPosition(...at)
    this.frames.push(this.frames[this.frames.length - 1].clone().multiply(m))
    build()
    this.frames.pop()
  }

  get frame() { return this.frames[this.frames.length - 1] }

  put(m: T.Material, shape: T.BufferGeometry, place: Place = {}) {
    const geo = shape.index ? shape.toNonIndexed() : shape
    const local = new T.Matrix4().compose(new T.Vector3(...(place.at ?? [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(place.turn ?? [0, 0, 0]))), new T.Vector3(...(place.size ?? [1, 1, 1])))
    geo.applyMatrix4(this.frame.clone().multiply(local))
    if (!geo.getAttribute('normal')) geo.computeVertexNormals()
    const tile = m.userData.tile as number
    if (tile && !place.fixedUV) worldUV(geo, tile)
    if (!geo.getAttribute('color')) {
      const tint = color(place.tint ?? '#ffffff'), count = geo.getAttribute('position').count, data = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) data.set([tint.r, tint.g, tint.b], i * 3)
      geo.setAttribute('color', new T.BufferAttribute(data, 3))
    }
    const list = this.parts.get(m) ?? []
    list.push(geo); this.parts.set(m, list)
    return geo
  }

  box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, tint?: string | T.Color, turn?: XYZ) {
    return this.put(m, new T.BoxGeometry(w, h, d), { at: [x, y, z], tint, turn })
  }

  // A round bar or pipe from one point to another.
  rod(m: T.Material, from: XYZ, to: XYZ, radius: number, tint?: string | T.Color, sides = 8) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), long = a.distanceTo(b), tile = (m.userData.tile as number) || 1
    const geo = new T.CylinderGeometry(radius, radius, long, sides, 1, false), uv = geo.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(radius * 6.28 / tile)), uv.getY(i) * long / tile)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    return this.put(m, geo, { at: [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], tint, fixedUV: true })
  }

  // A flat panel showing one rectangle (in pixels, y down) of an atlas `size` pixels square. Faces +z until turned.
  // `bend` moves each vertex: it gets the position across (u) and down (v) the panel from 0 to 1.
  panel(m: T.Material, rect: Rect, size: number, w: number, h: number, place: Place = {}, cuts: [number, number] = [1, 1], bend?: (u: number, v: number, p: T.Vector3) => void) {
    const geo = new T.PlaneGeometry(w, h, cuts[0], cuts[1]), uv = geo.getAttribute('uv'), p = geo.getAttribute('position'), v3 = new T.Vector3()
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = 1 - uv.getY(i)
      if (bend) { v3.fromBufferAttribute(p, i); bend(u, v, v3); p.setXYZ(i, v3.x, v3.y, v3.z) }
      uv.setXY(i, (rect[0] + u * rect[2]) / size, 1 - (rect[1] + v * rect[3]) / size)
    }
    if (bend) geo.computeVertexNormals()
    return this.put(m, geo, { ...place, fixedUV: true })
  }

  // Many copies of one small thing in a single draw, each with its own tint.
  many(m: T.Material, geo: T.BufferGeometry, at: { p: XYZ, turn?: number, tint?: string, size?: XYZ }[]) {
    // A material tinted by vertex colour needs the attribute even here, or the copies draw black.
    if (!geo.getAttribute('color')) geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3))
    const mesh = new T.InstancedMesh(geo, m, at.length), d = new T.Object3D()
    at.forEach((one, i) => {
      d.position.set(...one.p); d.rotation.set(0, one.turn ?? 0, 0); d.scale.set(...(one.size ?? [1, 1, 1])); d.updateMatrix()
      mesh.setMatrixAt(i, this.frame.clone().multiply(d.matrix))
      mesh.setColorAt(i, color(one.tint ?? '#ffffff'))
    })
    this.group.add(mesh)
    return mesh
  }

  // Join what has been collected. Call once, when the object is complete.
  finish() {
    for (const [m, list] of this.parts) {
      const joined = new T.BufferGeometry()
      for (const [name, width] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) {
        const data = new Float32Array(list.reduce((sum, geo) => sum + geo.getAttribute('position').count, 0) * width)
        let at = 0
        for (const geo of list) { const from = geo.getAttribute(name); data.set((from.array as Float32Array).subarray(0, from.count * width), at); at += from.count * width }
        joined.setAttribute(name, new T.BufferAttribute(data, width))
      }
      const mesh = new T.Mesh(joined, m)
      mesh.name = m.name
      if (m.transparent) mesh.renderOrder = 2
      this.group.add(mesh)
    }
    this.parts.clear()
    return this.group
  }
}
