import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, hash, mix, smooth } from '../../../../materials/lattice-noise'

// Rendered brickwork and cast concrete for roof huts and parapets. Where the render has fallen the wall really
// steps back to the brick, with a broken edge. One painting wraps round all four sides, so nothing is stretched.

type V = [number, number, number]
// A flat face: 'right' and 'up' span it, and it looks toward right x up. 's' is where it starts on the painting.
type Face = { at: V, right: V, up: V, w: number, h: number, s: number, breaks: Ellipse[], patches: Ellipse[], holes: Rect[] }
type Ellipse = [number, number, number, number]
type Rect = [number, number, number, number]
export type Opening = { x0: number, x1: number, y0: number, y1: number }

// How far the brick lies behind the face of the render.
const deep = .016

// How far (a, b) on a face is inside one of its blots: above 0 is inside. The edge crumbles at several sizes.
function blot(face: Face, list: Ellipse[], a: number, b: number, seed: number) {
  let most = -9
  for (const [x, y, rx, ry] of list) most = Math.max(most, 1 - Math.hypot((a - x) / rx, (b - y) / ry))
  if (most < -1.4) return most
  const s = face.s + a
  most += (fbm(s / 2, b / 2, 17, 17, seed, 4) - .5) * 2.1
  // Arrises and the edges of openings hold, so no break is cut off straight.
  let edge = Math.min(a, face.w - a, b * 3, face.h - b)
  for (const [x0, x1, y0, y1] of face.holes) edge = Math.min(edge, Math.hypot(Math.max(x0 - a, a - x1, 0), Math.max(y0 - b, b - y1, 0)))
  if (edge < .012) return -9
  return most - Math.max(0, 1 - edge / .09) * 2.5
}

function paintWall(faces: Face[], long: number, high: number, seed: number, tone: number[]) {
  const per = 132, wide = Math.round(long * per), tall = Math.round(high * per)
  const relief = new Uint8ClampedArray(wide * tall)
  const map = canvasMap(wide, tall, c => {
    const image = c.createImageData(wide, tall)
    for (let x = 0; x < wide; x++) {
      const s = (x + .5) * long / wide, face = faces.filter(f => f.s <= s).pop() ?? faces[0], a = s - face.s
      // Each run off the top has its own length; damp climbs to its own height.
      const reach = .25 + Math.max(0, fbm(s / 4, .3, 23, 1, seed + 5, 3) - .3) * 5
      const climb = .12 + fbm(s / 4, .7, 11, 1, seed + 6, 3) * .55
      for (let y = 0; y < tall; y++) {
        const b = (tall - y - .5) * high / tall, at = y * wide + x, grain = hash(x, y, seed) - .5
        const mottle = fbm(s / 2, b / 2, 13, 13, seed + 1, 4) - .5
        const fine = fbm(s / 2, b / 2, 70, 70, seed + 3, 2) - .5
        let colour = tone.map(v => v + mottle * 46 + fine * 30 + grain * 16), height = 170 + fine * 90 + grain * 40
        const patch = blot(face, face.patches, a, b, seed + 9)
        if (patch > -.3) {
          // Thin passes of the trowel leave old render visible through the margins.
          const stroke = fbm(s / 2, (b + s * .17) / 2, 9, 84, seed + 10, 2) - .5
          const cover = smooth(-.26, .34, patch + fine * .25 + grain * .12)
          const cement = 145 + stroke * 32 + mottle * 35 + fine * 21 + grain * 14
          colour = mix(colour, [cement, cement - 3, cement - 10], cover * .8)
          height += cover * (16 + stroke * 50 - fine * 45)
        }
        const broken = blot(face, face.breaks, a, b, seed + 2)
        if (broken > -.32) {
          const sand = 158 + grain * 58 + fine * 46
          const lip = smooth(-.32, .02, broken + grain * .15)
          colour = mix(colour, [sand, sand - 9, sand - 24], lip * .68)
          height -= lip * 32
        }
        if (broken > -.08) {
          const row = Math.floor(b / .072), shifted = s + (row & 1) * .115 + hash(row, 3, seed) * .03
          const col = Math.floor(shifted / .23), kind = hash(col, row, seed + 4)
          const joint = Math.min(shifted - col * .23, b - row * .072) + fine * .006
          const mortar = 1 - smooth(.006, .015, joint + grain * .004)
          const brick = mix([108, 66, 50], [134, 100, 76], kind).map(v => v * (kind > .86 ? .62 : 1) + mottle * 50 + fine * 60 + grain * 24)
          const bed = mix(brick, [126 + fine * 70, 118 + fine * 70, 102 + fine * 60], mortar)
          // More of the old bedding clings under the broken lip.
          const dust = smooth(.4, .75, fbm(s / 2, b / 2, 40, 40, seed + 8, 3))
          const exposed = smooth(-.08, .22, broken + grain * .14)
          colour = mix(colour, mix(bed, [120, 114, 100], dust * .7), exposed)
          height += exposed * (90 - mortar * 48 + dust * 28 + fine * 78 + grain * 38 - height)
        }
        const column = fbm(s / 4 + mottle * .004, b / 24, 75, 5, seed + 2, 3)
        // Runs break and fade on their way down.
        const run = smooth(.47, .72, column) * smooth(reach, 0, face.h - b) * smooth(-.3, .15, mottle + fine * .5)
        const head = smooth(.3 + mottle * .3, 0, face.h - b)
        const soot = smooth(.5, .72, fbm(s / 4, b / 4, 7, 7, seed + 7, 4))
        const dirt = Math.min(.84, run * .9 + head * .45 + soot * .38)
        colour = mix(colour, [34 + grain * 20, 35 + grain * 20, 31 + grain * 18], broken > 0 ? dirt * .6 : dirt)
        const top = climb + fine * .12 + mottle * .2
        const damp = smooth(top + .04, top - .2, b)
        colour = mix(colour, [38 + fine * 60, 45 + fine * 70, 32 + fine * 50], damp * (.55 + soot * .35))
        // The tide line where the water stops and leaves its salts.
        const tide = 1 - smooth(0, .022, Math.abs(b - top - .02))
        colour = mix(colour, [158, 154, 136], tide * smooth(-.1, .2, fine) * .5)
        image.data.set([...colour, 255], at * 4)
        relief[at] = height
      }
    }
    c.putImageData(image, 0, 0)
    // Hair cracks that wander, fork and die out.
    const r = random(seed * 31 + 7)
    const crack = (x: number, y: number, heading: number, width: number, steps: number) => {
      for (let k = 0; k < steps; k++) {
        heading += (r() - .5) * 1.1
        const nx = x + Math.cos(heading) * 6, ny = y + Math.sin(heading) * 6
        c.lineWidth = width * (1 - k / steps) + .2
        c.strokeStyle = 'rgba(22,21,18,.62)'; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke()
        c.strokeStyle = 'rgba(196,190,172,.22)'; c.beginPath(); c.moveTo(x + 1.2, y); c.lineTo(nx + 1.2, ny); c.stroke()
        if (width > 1 && r() < .07) crack(nx, ny, heading + (r() < .5 ? -.9 : .9), width * .6, Math.floor(steps / 3))
        x = nx; y = ny
      }
    }
    for (const face of faces) {
      for (const [a, b, rx] of face.breaks) if (r() < .75)
        crack((face.s + a + rx * .6) * per, (high - b) * per, r() * 6, 1.6, 5 + Math.floor(r() * 12))
      // Openings crack the render from their corners.
      for (const [x0, x1, y0, y1] of face.holes) {
        crack((face.s + x0) * per, (high - y1) * per, -2.2, 1.5, 14)
        crack((face.s + x1) * per, (high - y0) * per, .9, 1.3, 16)
      }
    }
  })
  const bump = canvasMap(wide, tall, c => {
    const image = c.createImageData(wide, tall)
    for (let i = 0; i < relief.length; i++) image.data.set([relief[i], relief[i], relief[i], 255], i * 4)
    c.putImageData(image, 0, 0)
  })
  map.wrapT = bump.wrapT = T.ClampToEdgeWrapping
  bump.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .93, vertexColors: true })
}

// Keep one continuous skin. The ragged bevel sinks into the brick bed and shallow
// trowel hollows fade back to the original wall plane without crossing fittings.
function recess(face: Face, a: number, b: number, seed: number) {
  const broken = blot(face, face.breaks, a, b, seed + 2)
  const patch = blot(face, face.patches, a, b, seed + 9)
  if (broken <= -.32 && patch <= -.26) return 0
  const grit = fbm((face.s + a) / 2, b / 2, 63, 63, seed + 11, 2)
  const loss = smooth(-.32, .2, broken)
  const hollow = smooth(-.26, .15, patch) * (.001 + grit * .002)
  return hollow * (1 - loss) + loss * (deep + (grit - .5) * .004)
}

function relieve(face: Face, seed: number, long: number, high: number, position: number[], uv: number[], shade: number[]) {
  const cell = tier === 'low' ? .05 : .022
  const marks = (end: number, extra: number[]) => {
    const n = Math.max(1, Math.ceil(end / cell))
    const grid = Array.from({ length: n - 1 }, (_, i) => end * (i + 1) / n)
    const inside = grid.filter(v => extra.every(edge => Math.abs(edge - v) > .001))
    return [0, ...inside, ...extra, end].sort((p, q) => p - q)
  }
  const xs = marks(face.w, face.holes.flatMap(h => [h[0], h[1]])), ys = marks(face.h, face.holes.flatMap(h => [h[2], h[3]]))
  const [rx, ry, rz] = face.right, [ux, uy, uz] = face.up
  const normal = [ry * uz - rz * uy, rz * ux - rx * uz, rx * uy - ry * ux]
  const push = (i: number, j: number, back: number) => {
    const light = 1 - back * 13
    shade.push(light, light, light)
    position.push(...face.at.map((v, k) => v + face.right[k] * xs[i] + face.up[k] * ys[j] - normal[k] * back))
    uv.push((face.s + xs[i]) / long, ys[j] / high)
  }
  const row = (b: number) => xs.map(a => recess(face, a, b, seed))
  let lower = row(0)
  for (let j = 0; j + 1 < ys.length; j++) {
    const upper = row(ys[j + 1])
    const level = (ys[j] + ys[j + 1]) / 2
    const holes = face.holes.filter(([, , y0, y1]) => level > y0 && level < y1)
    const open = (i: number) => holes.some(([x0, x1]) => xs[i] >= x0 && xs[i + 1] <= x1)
    const flat = (i: number) => lower[i] === 0 && upper[i] === 0
    for (let i = 0; i + 1 < xs.length;) {
      if (open(i)) { i++; continue }
      // Join only undamaged cells. Both rows share the exact same depth at each edge.
      let end = i + 1
      if (flat(i) && flat(end)) {
        while (end + 1 < xs.length && !open(end) && flat(end + 1)) end++
      }
      push(i, j, lower[i])
      push(end, j, lower[end])
      push(end, j + 1, upper[end])
      push(i, j, lower[i])
      push(end, j + 1, upper[end])
      push(i, j + 1, upper[i])
      i = end
    }
    lower = upper
  }
}

// A masonry block from x0..x1 and z0..z1, 'high' tall, standing on y = 0. It has no top: a slab or coping goes
// there. 'opening' is a window through the +Z side, with reveals 'thick' deep.
export function masonry(parent: T.Object3D, seed: number, [x0, x1]: [number, number], [z0, z1]: [number, number], high: number,
  { opening, thick = .2, tone = [134, 134, 124] }: { opening?: Opening, thick?: number, tone?: number[] } = {}) {
  const r = random(seed), w = x1 - x0, d = z1 - z0
  const faces: Face[] = []
  let long = 0
  const add = (at: V, right: V, up: V, wide: number, tall: number, holes: Rect[] = [], weathered = true) => {
    const some = (count: number, least: number, most: number, low: number): Ellipse[] => {
      const list: Ellipse[] = []
      for (let i = 0; i < count; i++) {
        const size = least + r() * r() * (most - least), x = r() * wide
        // Mostly near the foot, where the damp gets behind the render.
        const y = r() < low ? .06 + r() * r() * tall * .35 : r() * tall
        list.push([x, y, size * (1 + r()), size], [x + (r() - .3) * size * 2, y + (r() - .5) * size * 2, size * .8, size * .7])
      }
      return list
    }
    const area = weathered ? wide * tall : 0
    faces.push({ at, right, up, w: wide, h: tall, s: long, holes,
      breaks: some(Math.round(area * .75), .055, .19, .6), patches: some(Math.round(area * .45), .07, .26, .2) })
    long += wide
  }
  const up: V = [0, 1, 0]
  add([x0, 0, z0], [0, 0, 1], up, d, high)
  add([x0, 0, z1], [1, 0, 0], up, w, high, opening ? [[opening.x0 - x0, opening.x1 - x0, opening.y0, opening.y1]] : [])
  add([x1, 0, z1], [0, 0, -1], up, d, high)
  add([x1, 0, z0], [-1, 0, 0], up, w, high)
  if (opening) {
    const tall = opening.y1 - opening.y0
    add([opening.x0, opening.y0, z1], [0, 0, -1], up, thick, tall, [], false)
    add([opening.x1, opening.y0, z1 - thick], [0, 0, 1], up, thick, tall, [], false)
    add([opening.x0, opening.y1, z1 - thick], [1, 0, 0], [0, 0, 1], opening.x1 - opening.x0, thick, [], false)
    add([opening.x0, opening.y0, z1], [1, 0, 0], [0, 0, -1], opening.x1 - opening.x0, thick, [], false)
  }
  const position: number[] = [], uv: number[] = [], shade: number[] = []
  for (const face of faces) relieve(face, seed, long, high, position, uv, shade)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  geometry.computeVertexNormals()
  parent.add(new T.Mesh(geometry, paintWall(faces, long, high, seed, tone)))
}

const castSkins = new WeakMap<T.Material, T.Material>()

// Cast concrete: arrises knocked and rubbed pale, with chips out of them, and its grain at true size.
// 'skin' is a picture of one metre.
export function castBlock(parent: T.Object3D, seed: number, x: number, y: number, z: number, w: number, h: number, d: number, skin: T.MeshStandardMaterial) {
  const size = [w, h, d], cuts = size.map(v => Math.max(3, Math.ceil(v / .04)))
  const geometry = new T.BoxGeometry(w, h, d, cuts[0], cuts[1], cuts[2])
  const { position, normal, uv } = geometry.attributes, colour: number[] = []
  for (let i = 0; i < position.count; i++) {
    const p = [position.getX(i), position.getY(i), position.getZ(i)]
    const face = Math.abs(normal.getX(i)) > .5 ? 0 : Math.abs(normal.getY(i)) > .5 ? 1 : 2
    const [a, b] = [[2, 1], [0, 2], [0, 1]][face]
    uv.setXY(i, p[a] + seed * .137 + face * .31, p[b] + seed * .071)
    const edge = p.map((v, k) => size[k] / 2 - Math.abs(v) < 1e-5), arris = edge.filter(Boolean).length > 1
    // Worked out from the place alone, so the faces that meet on an arris stay closed.
    const knock = fbm((p[0] + p[2] * .7) / 2, (p[1] - p[2] * .5) / 2, 26, 26, seed, 3)
    const chip = Math.min(.003 + smooth(.6, .74, knock) * .014, Math.min(w, h, d) * .3)
    if (arris) position.setXYZ(i, ...p.map((v, k) => edge[k] ? v - Math.sign(v) * chip : v) as V)
    const shade = arris ? 1.05 + knock * .25 : 1
    colour.push(shade, shade, shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  // Each facet keeps its own normal, so a chip reads as broken stone and not as a soft lump.
  const broken = geometry.toNonIndexed()
  broken.computeVertexNormals()
  geometry.dispose()
  const material = castSkins.get(skin) ?? Object.assign(skin.clone(), { vertexColors: true })
  castSkins.set(skin, material)
  const mesh = new T.Mesh(broken, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
