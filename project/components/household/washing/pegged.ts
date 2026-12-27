// Washing on open roof lines: sagging cords and poles, garments cut to shape and pegged with sprung wooden pegs.
// Distances are metres. A line runs along x at one z; cloth hangs below it and folds toward +z and -z.
// Printed cloth takes its picture from ./art (flat guides until the painted ones replace them).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { suspend } from '../../../../engine/cloth'
import { sheer, type Weave } from '../cloth/sheer'
import { canvasMap } from '../../../materials/canvas-map'
import { weave } from '../cloth'

export type Kind = 'sheet' | 'towel' | 'fold' | 'shirt' | 'vest' | 'trousers' | 'shorts' | 'strip' | 'sock' | 'bag'
// 'weave' makes a piece see-through: knit, string mesh, crochet or worn thin cotton, in 'color'.
export type Cloth = { color?: string, print?: string, fit?: boolean, stripes?: boolean, trim?: string, weave?: Weave }
export type Item = { id: string, kind: Kind, x: number, wide: number, drop: number, cloth: Cloth }
export type Line = { from: [number, number], to: [number, number], z: number, sag: number, cord?: string, pole?: boolean }

// One picture tile is half a metre of cloth.
const tile = .5
const files = import.meta.glob<string>('./art/*.webp', { eager: true, query: '?url', import: 'default' })
const made = new Map<string, T.MeshStandardMaterial>()

// Undyed threads, faded patches and old marks, the same for every plain cloth.
let worn: T.Texture | undefined
const soil = () => worn ??= canvasMap(256, 256, c => {
  const r = random(61)
  c.fillStyle = '#ece8df'
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#ffffff55' : '#3c32281c'; c.fillRect(r() * 256, r() * 256, 1, 1 + r() * 3) }
  for (let i = 0; i < 22; i++) {
    const x = 30 + r() * 196, y = 30 + r() * 196, s = 8 + r() * 26, blot = c.createRadialGradient(x, y, 0, x, y, s)
    blot.addColorStop(0, i % 3 ? '#6a54341f' : '#ffffff45')
    blot.addColorStop(1, '#6a543400')
    c.fillStyle = blot
    c.fillRect(x - s, y - s, s * 2, s * 2)
  }
})

// A grey blanket's pairs of white stripes, across one tile.
let banded: T.Texture | undefined
const stripes = () => banded ??= canvasMap(256, 256, c => {
  c.drawImage(soil().image as HTMLCanvasElement, 0, 0)
  c.globalCompositeOperation = 'multiply'
  c.fillStyle = '#8a8682'
  c.fillRect(0, 0, 256, 256)
  c.globalCompositeOperation = 'source-over'
  for (const x of [30, 58, 158, 186]) { c.fillStyle = '#d5d0c4'; c.fillRect(x, 0, 12, 256) }
})

function material({ color = '#ffffff', print, stripes: striped, weave: open }: Cloth) {
  if (open) return sheer(open, color, { shaded: true })
  const key = print ?? color + (striped ? 's' : '')
  let m = made.get(key)
  if (m) return m
  m = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true })
  if (print) {
    const map = new T.TextureLoader().load(files['./art/' + print + '.webp'])
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    m.map = map
  } else if (striped) m.map = stripes()
  else {
    m.color.set(color)
    m.map = soil()
  }
  weave(m, tile, tile)
  // Sun through thin cotton keeps the shaded side from going black.
  m.emissive.set(print || striped ? '#ffffff' : color)
  m.emissiveMap = m.map
  m.emissiveIntensity = .09
  // The glow takes the shade of the folds and the dark trim too.
  m.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
  }
  m.customProgramCacheKey = () => 'pegged-shade'
  made.set(key, m)
  return m
}

// How heavy each kind hangs beside a shirt: wet terry and sheets swing slow and little, thin things quickly.
const heft: Record<Kind, number> = { sheet: 2, towel: 2.2, fold: 1.5, shirt: 1, vest: .8, trousers: 1.7, shorts: 1.3,
  strip: .7, sock: 1, bag: .6 }

type Span = (v: number) => number
type Patch = {
  left: Span, right: Span, top?: number, bottom: number,
  // Which side of the cord it hangs, and how far off it.
  z?: number,
  // A slant of the top and bottom edges, per metre along the patch.
  slope?: number, cols?: number,
}

// The outline of each kind of washing, as patches about x = 0 with depth measured down from the cord.
function cut(kind: Kind, w: number, h: number): Patch[] {
  const half = w / 2, line = (a: number, b: number): Span => v => a + (b - a) * v
  switch (kind) {
    case 'sheet': case 'towel': return [
      { left: line(-half, -half * .97), right: line(half, half * .98), bottom: h, z: .013 },
      { left: line(-half, -half * .96), right: line(half, half * .95), bottom: h * (kind === 'sheet' ? .34 : .5), z: -.013 }]
    case 'fold': return [
      { left: line(-half, -half * .9), right: line(half, half * .94), bottom: h, z: .013 },
      { left: line(-half * .96, -half), right: line(half * .97, half * .9), bottom: h * .72, z: -.013 }]
    case 'strip': return [{ left: line(-half, -half * .8), right: line(half, half * 1.1), bottom: h, z: .012, cols: 3 }]
    case 'shirt': {
      const body = w * .29
      return [
        { left: v => -body * (v < .3 ? 1 : .96 + .12 * (v - .3)), right: v => body * (v < .3 ? 1 : .96 + .12 * (v - .3)), bottom: h, z: .012 },
        // Sleeves fall from the shoulders, a little clear of the body, with narrow cuffs.
        { left: line(-half * .84, -half), right: line(-body + .03, -half * .72), top: .006, bottom: h * .78, z: .008, cols: 5 },
        { left: line(body - .03, half * .72), right: line(half * .84, half), top: .006, bottom: h * .78, z: .008, cols: 5 }]
    }
    case 'vest': return [
      // Two straps down to a scooped neck, then the body, flaring to the hem.
      { left: () => -half * .7, right: () => -half * .38, bottom: h * .2 + .02, z: .008, cols: 3 },
      { left: () => half * .38, right: () => half * .7, bottom: h * .2 + .02, z: .008, cols: 3 },
      { left: v => -half * (.72 + .28 * Math.min(1, v * 2.4)), right: v => half * (.72 + .28 * Math.min(1, v * 2.4)), top: h * .2, bottom: h, z: .012 }]
    case 'trousers': return [
      { left: line(-half, -half * 1.02), right: line(half, half * 1.02), bottom: h * .3 + .02, z: .012 },
      { left: line(-half * 1.02, -half * 1.08), right: line(-.012, -half * .34), top: h * .3, bottom: h, z: .008, cols: 5 },
      { left: line(.012, half * .3), right: line(half * 1.02, half), top: h * .3, bottom: h * .97, z: .016, cols: 5 }]
    case 'shorts': return [
      { left: line(-half * .86, -half * .93), right: line(half * .86, half * .93), bottom: h * .45 + .02, z: .012 },
      { left: line(-half * .93, -half), right: line(-.008, -half * .2), top: h * .45, bottom: h, z: .008, cols: 5 },
      { left: line(.008, half * .2), right: line(half * .93, half), top: h * .45, bottom: h * .98, z: .015, cols: 5 }]
    case 'sock': return [
      { left: line(-half, -half * .7), right: line(half * .3, half * .4), bottom: h, z: .012, cols: 3 }]
    case 'bag': return [
      // Pegged open by both handles: the mouth gapes and the belly swells below.
      { left: v => -half * (.8 + .2 * Math.sin(v * 2.6)), right: v => half * (.8 + .2 * Math.sin(v * 2.6)), top: h * .16, bottom: h, z: .03 },
      { left: line(-half * .76, -half * .8), right: line(half * .76, half * .8), top: h * .16, bottom: h * .9, z: -.014 }]
  }
}

type Draft = { at: number[], uv: number[], shade: number[], index: number[] }
const draft = (): Draft => ({ at: [], uv: [], shade: [], index: [] })
function finish(d: Draft) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(d.at, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(d.uv, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(d.shade, 3))
  g.setIndex(d.index)
  g.computeVertexNormals()
  return g
}
function quads(d: Draft, base: number, cols: number, rows: number) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = base + j * (cols + 1) + i, q = p + cols + 1
    d.index.push(p, q, p + 1, p + 1, q, q + 1)
  }
}

export function washing(parent: T.Object3D, line: Line, items: Item[]) {
  const [[ax, ay], [bx, by]] = [line.from, line.to]
  const height = (x: number) => {
    const t = T.MathUtils.clamp((x - ax) / (bx - ax), 0, 1)
    return ay + (by - ay) * t - line.sag * 4 * t * (1 - t)
  }
  const cordRadius = line.pole ? .017 : .0045
  const points = Array.from({ length: 41 }, (_, i) => { const x = ax + (bx - ax) * i / 40; return new T.Vector3(x, height(x), line.z) })
  const cord = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 80, cordRadius, 7),
    new T.MeshStandardMaterial({ color: line.cord ?? (line.pole ? '#86683c' : '#8d8470'), roughness: line.pole ? .6 : .9 }))
  parent.add(cord)
  const pegs: T.BufferGeometry[] = []
  const r = random(Math.round(line.z * 100) + 977)
  const wood = new T.MeshStandardMaterial({ color: '#b08a5c', roughness: .75 })

  const black = new T.MeshStandardMaterial({ color: '#17140f', roughness: .85 })
  const built = items.map((item, n) => {
    const d = draft(), phase = r() * 6.3, { x, wide, drop } = item
    const mid = height(x)
    // Picture tiles for printed cloth; a see-through weave reads its UVs in metres.
    const unit = item.cloth.weave ? 1 : tile
    // Pegs: a pair for wide pieces, more along a sheet, one for a sock or strip.
    const hold = item.kind === 'shirt' ? wide * .46 : item.kind === 'vest' ? wide * .54 : item.kind === 'bag' ? wide * .6 : wide * .86
    const count = wide < .15 ? 1 : Math.max(2, Math.round(wide / .55) + 1)
    // A long top edge droops between one peg and the next.
    const droop = (local: number) => count < 3 || Math.abs(local) > hold / 2 ? 0 : .03 * Math.sin(Math.PI * (local / hold + .5) * (count - 1)) ** 2
    for (const patch of cut(item.kind, wide, drop)) {
      const top = patch.top ?? 0, cols = patch.cols ?? Math.max(8, Math.round(wide * 44)), rows = Math.max(4, Math.round((patch.bottom - top) * 30))
      const base = d.at.length / 3, z = patch.z ?? .012
      for (let j = 0; j <= rows; j++) {
        const down = top + (patch.bottom - top) * j / rows, v = down / drop
        for (let i = 0; i <= cols; i++) {
          const u = i / cols, local = T.MathUtils.lerp(patch.left(v), patch.right(v), u)
          // Folds deepen away from the pegs and the hem droops unevenly.
          const loose = Math.min(1, down * 5)
          const wave = Math.sin(local * 27 + phase + v * 1.7) + .45 * Math.sin(local * 61 - v * 4 + phase * 2)
          // Both flaps of a doubled cloth take the same fold, so they never cross.
          const fold = (wave * (.005 + .024 * v) * (wide < .15 ? .4 : 1) + (wide > .6 ? .03 * v * Math.sin(local * 7.3 + phase * 3) : 0)) * loose
          const hang = down + (.016 * Math.sin(local * 19 + phase) + .007 * Math.sin(local * 47)) * v * v + droop(local) * (1 - v)
          // The top edge follows the cord; lower down the cloth settles level.
          const y = T.MathUtils.lerp(height(x + local), mid, Math.min(1, v * 1.4)) - hang - cordRadius * .4
          const off = Math.sign(z) * (Math.abs(z) + cordRadius - .0045)
          d.at.push(x + local * (1 - .035 * Math.sin(v * Math.PI)), y, line.z + off + fold)
          if (item.cloth.fit) d.uv.push(local / wide + .5, 1 - v)
          else d.uv.push((local + phase * .1) / unit, -down / unit)
          const edge = i === 0 || i === cols || j === rows
          // Valleys of the folds sit in shade; hems and the last damp inches are darker.
          let tone = (edge ? .72 : .93) + .11 * wave * loose - .1 * Math.max(0, v - .72)
          if (z < 0) tone *= .9
          // A towel blanket's woven bands above the hem.
          if (item.kind === 'towel' && (v > .78 && v < .84 || v > .88 && v < .91)) tone *= .68
          if (item.cloth.trim && (j <= 3 || j >= rows - 1 || i <= 1 || i >= cols - 1)) { d.shade.push(.03, .035, .05); continue }
          d.shade.push(tone, tone, tone)
        }
      }
      quads(d, base, cols, rows)
    }
    // Cloth thrown over the cord turns across the top of it.
    if (item.kind === 'sheet' || item.kind === 'towel' || item.kind === 'fold') {
      const cols = Math.max(8, Math.round(wide * 44)), base = d.at.length / 3
      const turn = [[.013, -.4], [.01, .75], [0, 1.15], [-.01, .75], [-.013, -.4]]
      for (const [dz, up] of turn) for (let i = 0; i <= cols; i++) {
        const local = (i / cols - .5) * wide
        d.at.push(x + local, height(x + local) + up * (cordRadius + .004) - droop(local) * (up < 0 ? 1 : 0), line.z + dz + Math.sign(dz) * (cordRadius - .0045))
        d.uv.push((local + phase * .1) / unit, up * .02)
        d.shade.push(.96, .96, .96)
      }
      quads(d, base, cols, turn.length - 1)
    }
    const mesh = new T.Mesh(finish(d), material(item.cloth))
    mesh.userData.doc = item.id
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    suspend(mesh, wide, drop, .045, .018, heft[item.kind])
    // The bag's black handles, looped up to the pegs.
    if (item.kind === 'bag') for (const s of [-1, 1]) {
      const at = (dx: number, down: number, dz: number) => new T.Vector3(x + dx, height(x + dx) - down, line.z + dz)
      const loop = new T.CatmullRomCurve3([at(s * wide * .34, drop * .2, .032), at(s * wide * .31, 0, .016), at(s * wide * .24, -.012, 0),
        at(s * wide * .19, 0, -.016), at(s * wide * .14, drop * .2, .02)])
      const strap = new T.Mesh(new T.TubeGeometry(loop, 24, .007, 6), black)
      strap.userData.doc = item.id
      parent.add(strap)
    }
    for (let k = 0; k < count; k++) pegs.push(...peg(x + (count === 1 ? 0 : (k / (count - 1) - .5) * hold), line.z, height, cordRadius, (r() - .5) * .32))
    return mesh
  })
  // A few pegs left on the bare cord between the pieces.
  const left: number[] = []
  for (let k = 0; k < 5; k++) {
    const x = ax + (bx - ax) * (.06 + r() * .88)
    if (left.every(o => Math.abs(x - o) > .08) && items.every(i => Math.abs(x - i.x) > i.wide / 2 + .04) && left.push(x)) pegs.push(...peg(x, line.z, height, cordRadius, (r() - .5) * .9))
  }
  const held = new T.Mesh(mergeGeometries(pegs)!, wood)
  held.userData.doc = 'home-clothes-pegs'
  parent.add(held)
  return { cord, cloths: built, height }
}

// A sprung peg astride the cord: two shaped sticks, apart at the tail, and the wire coil between them.
function peg(x: number, z: number, height: (x: number) => number, cordRadius: number, tilt: number) {
  const parts: T.BufferGeometry[] = [], y = height(x)
  for (const s of [-1, 1]) {
    const stick = new T.BoxGeometry(.012, .078, .007)
    stick.rotateX(-s * .09)
    stick.translate(0, -.008, s * (.016 + cordRadius))
    parts.push(stick)
  }
  const coil = new T.CylinderGeometry(.0035, .0035, .042 + cordRadius * 2, 6)
  coil.rotateX(Math.PI / 2)
  coil.translate(0, .004, 0)
  parts.push(coil)
  for (const g of parts) { g.rotateZ(tilt); g.translate(x, y, z) }
  return parts
}
