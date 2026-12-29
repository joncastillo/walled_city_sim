import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Plaster jaw casts and cards of false teeth, as a Kowloon City dentist heaped them in the window (after P19). The
// preview study and the lane clinic share them. Plaster wear and the shade where casts lie on one another are held
// in vertex colours, so a whole heap is one mesh with one material.

export const castTones = ['#9ec9b8', '#b9d9cc', '#7fae9e', '#e3ddca', '#a3ab9b', '#c9ddd0', '#cdbba6']

// A superellipsoid one unit across: the rounded block every tooth starts from.
function block(wide: number, rings: number, square = .62) {
  const geo = new T.SphereGeometry(.5, wide, rings), at = geo.attributes.position
  const soft = (v: number) => Math.sign(v) * Math.abs(v * 2) ** square / 2
  for (let i = 0; i < at.count; i++) at.setXYZ(i, soft(at.getX(i)), soft(at.getY(i)), soft(at.getZ(i)))
  return geo
}

export type ToothKind = 'incisor' | 'eye' | 'molar'
// A tooth standing on y = 0, x along the arch, z through it: narrow at the neck; incisors thin to a biting edge,
// eye teeth come to a point, molars carry four cusps round a fissure.
export function tooth(kind: ToothKind, width: number, tall: number, thick: number, detail = 1) {
  const geo = block(detail > 1 ? 16 : detail ? 9 : 6, detail > 1 ? 12 : detail ? 7 : 4)
  const at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const up = y + .5, neck = .74 + .26 * Math.min(1, up * 1.8)
    x *= neck; z *= neck
    if (kind === 'incisor') z *= 1 - .68 * Math.max(0, up - .45) / .55
    if (kind === 'eye') { const k = Math.max(0, up - .6) * 2.5; x *= 1 - .38 * k; z *= 1 - .4 * k; y += .07 * k * (1 - Math.min(1, Math.abs(x) * 4)) }
    if (kind === 'molar' && up > .7) y += (up - .7) / .3 * (.2 * Math.min(1, Math.abs(x * z) * 14) - .12)
    at.setXYZ(i, x * width, (y + .5) * tall, z * thick)
  }
  geo.computeVertexNormals()
  return geo
}

// Colour every vertex: the tint, darker and browner where `shade` says dirt has settled, mottled by damp and handling.
function tinted(geo: T.BufferGeometry, tint: T.Color, shade: (x: number, y: number, z: number) => number, seed: number) {
  const out = geo.index ? geo.toNonIndexed() : geo
  const at = out.attributes.position, normal = out.attributes.normal, color = new Float32Array(at.count * 3), uv = new Float32Array(at.count * 2)
  const dirt = new T.Color('#4a3d27'), c = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const mottle = Math.sin(x * 13 + seed) * Math.sin(z * 11 + seed * 2.3) + Math.sin((x + y) * 29 - seed) * .5
    c.copy(tint).lerp(dirt, Math.min(.7, Math.max(0, shade(x, y, z) + mottle * .1))).toArray(color, i * 3)
    // Lay the grain on whichever plane the face is nearest, or it smears into streaks down the sides.
    const flat = Math.abs(normal.getY(i)) > .6, side = Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i))
    uv[i * 2] = (flat ? x : side ? z : x) * 1.5; uv[i * 2 + 1] = (flat ? z : y) * 1.5
  }
  out.setAttribute('color', new T.BufferAttribute(color, 3))
  out.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return out
}

// What sets one cast apart from another. plate: a full model on its trimmed base; arch: the horseshoe alone, open in
// the middle; slab: a long rough base block; piece: a broken corner with a few teeth.
export type CastForm = 'plate' | 'arch' | 'slab' | 'piece'
export type CastMarks = {
  form?: CastForm
  blue?: boolean    // blue pencil: a line round the base and dots on a few teeth
  stumps?: boolean  // some teeth trimmed to pegs for crowns, ringed in pencil
  sockets?: boolean // gaps left by drawn teeth, dark in the bottom
  wax?: boolean     // a layer of pink wax under the base
  stain?: number    // 0 to 1: brown from handling
}

// Set plaster is never true: push vertices about by their own position, so shared corners stay shut.
function chalky(geo: T.BufferGeometry, amount: number, seed: number) {
  const at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    at.setXYZ(i, x + Math.sin(y * 41 + z * 23 + seed) * amount, y + Math.sin(x * 37 - z * 31 + seed * 2) * amount, z + Math.sin(x * 29 + y * 47 + seed * 3) * amount)
  }
  geo.computeVertexNormals()
  return geo
}

// One lower or upper jaw, about one unit wide, its arch bowing towards +z and its teeth up: a trimmed base, the gum
// ridge and unlike teeth, some missing. detail 0 is for phones.
export function jawCast(seed: number, tone: string, detail = 1, marks: CastMarks = {}) {
  const r = random(seed * 71 + 3), tint = new T.Color(tone), parts: T.BufferGeometry[] = []
  const { form = 'plate', blue = false, stumps = false, sockets = false, wax = false, stain = 0 } = marks
  tint.lerp(new T.Color('#7d6a45'), stain * .45)
  const pencil = new T.Color('#2a4a8c'), pink = new T.Color('#c99a96'), dark = new T.Color('#241c12')
  const half = .4 + r() * .04, deep = .44 + r() * .05
  const arc = (a: number, k = 1) => new T.Vector3(Math.cos(a) * half * k, 0, Math.sin(a) * deep * k - .18)
  const line = (points: T.Vector3[], radius: number, color: T.Color, closed = false) =>
    parts.push(tinted(new T.TubeGeometry(new T.CatmullRomCurve3(points, closed, 'catmullrom', .15), points.length * (detail ? 5 : 2), radius, 4, closed), color, () => r() * .2, seed))

  const thick = .09 + r() * .07, back = -.34 - r() * .1, low = -thick - .06
  if (form === 'plate') {
    // The base as the model trimmer leaves it: flat faces to a point in front, square behind.
    const outline: [number, number][] = [[0, .43], [.3, .32], [.53, .03], [.52, back], [.3, back - .06], [-.3, back - .06], [-.52, back], [-.53, .03], [-.3, .32]]
    // More than half are lower jaws, sawn out where the tongue was, so they lie as horseshoes.
    if (r() < .6) outline.splice(5, 0, [.22, back - .05], [.19, -.14], [.08, .02], [-.08, .02], [-.19, -.14], [-.22, back - .05])
    const at = outline.map(([x, z]) => new T.Vector2(x * (.96 + r() * .08), z * (.96 + r() * .08)))
    const slab = (depth: number, y: number, color: T.Color, grow = 0) => {
      const base = new T.ExtrudeGeometry(new T.Shape(at.map(p => new T.Vector2(p.x * (1 + grow), -p.y * (1 + grow)))),
        { depth, bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: detail ? 2 : 1 })
      base.rotateX(-Math.PI / 2).translate(0, y, 0)
      parts.push(tinted(base, color, (_x, up) => .08 + Math.max(0, -.1 - up) * 1.3, seed))
    }
    slab(thick, low, tint)
    if (wax) slab(.035, low - .08, pink, .025)
    if (blue) line(at.map(p => new T.Vector3(p.x * 1.048, low + thick * .66, p.y * 1.048)), .0085, pencil, true)
  }
  if (form === 'arch') {
    // The horseshoe band alone, its inner wall rough where the palate was sawn out.
    const ring = (k: number) => Array.from({ length: 13 }, (_, i) => arc(i / 12 * Math.PI, k))
    const shape = new T.Shape([...ring(1.22), ...ring(.66).reverse()].map(p => new T.Vector2(p.x, -p.z)))
    const band = new T.ExtrudeGeometry(shape, { depth: .15, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: detail ? 2 : 1 })
    band.rotateX(-Math.PI / 2).translate(0, -.21, 0)
    parts.push(tinted(chalky(band, .006, seed), tint, (_x, y) => y < -.15 ? .2 : .07, seed))
    if (blue) line(ring(1.29).map(p => p.setY(-.11)), .009, pencil)
  }
  if (form === 'slab') {
    const rock = block(detail ? 20 : 10, detail ? 12 : 6, .18).scale(1.2, .15, .48)
    const end = tinted(chalky(rock, .014, seed), tint, (_x, y) => .1 + Math.max(0, -y) * 1.2, seed)
    const at = end.attributes.position, color = end.attributes.color, c = new T.Color()
    for (let i = 0; i < at.count; i++) if (at.getX(i) > .42) { c.fromBufferAttribute(color, i).lerp(pink, Math.min(1, (at.getX(i) - .42) * 7)); color.setXYZ(i, c.r, c.g, c.b) }
    parts.push(end)
    if (blue) line([-.55, -.2, .15, .5].map((x, i) => new T.Vector3(x, .015 + (i % 2) * .02, .243)), .008, pencil)
  } else {
    const from = form === 'piece' ? .28 + r() * .25 : 0, span = form === 'piece' ? .3 : 1
    const curve = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => arc((from + span * i / 8) * Math.PI, .96)))
    const ridge = new T.TubeGeometry(curve, detail ? 36 : 14, .09, detail ? 10 : 5)
    ridge.scale(1, .95, 1).translate(0, -.012, 0)
    parts.push(tinted(chalky(ridge, .007, seed), tint, (_x, y) => y < -.035 ? .36 : y > .05 ? .24 : .08, seed + 1))
    for (const a of [from * Math.PI, (from + span) * Math.PI]) parts.push(tinted(chalky(block(10, 7, .8).scale(.18, .17, .18).translate(arc(a, .96).x, -.012, arc(a, .96).z), .01, seed), tint, () => .1, seed))

    const count = 12 + Math.floor(r() * 3)
    for (let i = 0; i < count; i++) {
      const u = (i + .5 + (r() - .5) * .18) / count
      if (u < from || u > from + span) continue
      const a = u * Math.PI, p = arc(a, .97 + (r() - .5) * .04), front = Math.sin(a)
      if (r() < (sockets ? .3 : .06)) {
        if (sockets) parts.push(tinted(block(8, 6).scale(.062, .03, .062).translate(p.x, .066, p.z), dark, () => 0, seed))
        continue
      }
      const kind: ToothKind = front > .84 ? 'incisor' : front > .6 ? 'eye' : 'molar'
      const stump = stumps && r() < .35
      const width = kind === 'molar' ? .118 : kind === 'eye' ? .09 : .083
      const tall = (kind === 'molar' ? .118 : kind === 'eye' ? .17 : .155) * (.86 + r() * .28) * (stump ? .65 : 1)
      const geo = stump ? new T.CylinderGeometry(width * .27, width * .46, tall, detail ? 10 : 6).translate(0, tall / 2, 0)
        : tooth(kind, width, tall, kind === 'molar' ? .125 : .075, detail)
      const facing = Math.atan2(-Math.cos(a) * deep, -Math.sin(a) * half)
      geo.rotateZ((r() - .5) * .22).rotateX((r() - .5) * .18).rotateY(facing).translate(p.x, .045, p.z)
      // Grime lies in each tooth's neck; handling leaves the teeth a shade paler than the base.
      parts.push(tinted(geo, tint.clone().lerp(new T.Color('#f7f3e2'), .34), (_x, y) => Math.max(0, 1 - (y - .045) / (tall * .5)) * .66, seed + i))
      if (stump) parts.push(tinted(new T.TorusGeometry(width * .43, .007, 4, 12).rotateX(Math.PI / 2).translate(p.x, .045 + tall * .2, p.z), pencil, () => 0, seed))
      else if (blue && r() < .22) parts.push(tinted(block(6, 4, 1).scale(.024, .012, .024).translate(p.x, .045 + tall * .96, p.z), pencil, () => .1, seed))
    }
  }
  const merged = mergeGeometries(parts)!
  for (const p of parts) p.dispose()
  return merged
}

// Set plaster: pinholes, chips and grit over the vertex colour. lift gives a shaded window some of the colour back,
// standing in for the light that bounces about inside it.
const finishes = new Map<number, T.MeshStandardMaterial>()
export function castMaterial(lift = 0) {
  const made = finishes.get(lift)
  if (made) return made
  const map = canvasMap(256, 256, c => {
    const r = random(727)
    c.fillStyle = '#eeeeea'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = ['rgba(52,58,48,.07)', 'rgba(255,255,255,.18)', 'rgba(120,100,70,.06)'][i % 3]
      c.beginPath()
      c.arc(r() * 256, r() * 256, .4 + r() ** 3 * 11, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 150; i++) {
      c.fillStyle = '#2c2a2040'
      c.beginPath()
      c.arc(r() * 256, r() * 256, .5 + r() * 1.1, 0, 6.3)
      c.fill()
    }
  })
  const finish = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .78, vertexColors: true })
  if (lift) {
    finish.onBeforeCompile = shader => { shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * ${lift.toFixed(3)};`) }
    finish.customProgramCacheKey = () => 'cast-lift-' + lift
  }
  finishes.set(lift, finish)
  return finish
}

export type Heap = { width: number, depth: number, height: number, seed?: number, detail?: number, lift?: number, size?: number }
// Casts thrown in a row behind one another and on top of one another, higher at the back. Origin: the middle of the
// shelf they lie on; the front is +z. The lower and deeper a face lies, the darker it is.
export function castHeap({ width, depth, height, seed = 19, detail = 1, lift = 0, size = .118 }: Heap) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  const shapes = Array.from({ length: detail ? 9 : 5 }, (_, i) => jawCast(seed + i, '#ffffff', detail))
  const tone = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler()
  const layers = detail ? 5 : 3
  for (let layer = 0; layer < layers; layer++) {
    const rise = layer / (layers - 1), deep = depth * (1 - rise * .6)
    const rows = layer < 2 && detail ? 3 : 2
    for (let row = 0; row < rows; row++) {
      const along = Math.max(3, Math.round((width - rise * .12) / (size * (detail ? .93 : 1))))
      for (let i = 0; i < along; i++) {
        if (layer > 2 && r() < .3) continue
        const x = ((i + .5 + (r() - .5) * .7) / along - .5) * (width - size * .9 - rise * .1)
        const z = -depth / 2 + size * .42 + (deep - size * .8) * (row + r() * .7) / rows
        const y = .026 + rise * (height - .075) + (r() - .5) * .022
        // Most show their teeth to the glass; some have rolled on a side or onto their backs.
        const roll = r(), flipped = roll < .08, sideways = roll > .86
        e.set(flipped ? 2.6 : .28 + r() * .55 - rise * .06, (r() - .5) * (r() < .2 ? 4.5 : 1.5), sideways ? (r() < .5 ? 1.1 : -1.1) : (r() - .5) * .55, 'YXZ')
        const s = size * (.84 + r() * .28)
        m.compose(new T.Vector3(x, y, z), q.setFromEuler(e), new T.Vector3(s, s, s))
        const geo = shapes[Math.floor(r() * shapes.length)].clone().applyMatrix4(m)
        tone.set(castTones[[0, 0, 0, 1, 2, 2, 3, 4, 5, 6][Math.floor(r() * 10)]])
        const at = geo.attributes.position, color = geo.attributes.color
        for (let k = 0; k < at.count; k++) {
          const lit = .6 + .4 * T.MathUtils.clamp((at.getY(k) - .008) / (height * .5) + (at.getZ(k) + depth / 2) / depth * .42, 0, 1)
          color.setXYZ(k, color.getX(k) * tone.r * lit, color.getY(k) * tone.g * lit, color.getZ(k) * tone.b * lit)
        }
        parts.push(geo)
      }
    }
  }
  const mesh = new T.Mesh(mergeGeometries(parts)!, castMaterial(lift))
  for (const p of [...parts, ...shapes]) p.dispose()
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export type ToothCard = { width: number, height: number, teeth: number, seed?: number, label?: string, upsideDown?: boolean, detail?: number,
  face?: T.Texture,  // the printed face, in place of the drawn one
  back?: boolean     // a set of back teeth only: molars and premolars, closer together
}
let porcelain: T.MeshStandardMaterial | undefined
// The close row in the lane window. The narrower premolars have two cusps,
// the molars four. Keep the grooves and the tea-coloured shading in register.
function backCrown(premolar: boolean, detail: number, ivory: T.Color, skew: number) {
  const base = block(detail ? 20 : 8, detail ? 16 : 6, premolar ? .82 : .66)
  base.deleteAttribute('uv')
  base.deleteAttribute('normal')
  const geo = mergeVertices(base, .00001)
  base.dispose()
  const at = geo.attributes.position, colors = new Float32Array(at.count * 3)
  const tint = new T.Color(), amber = new T.Color('#916032')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), up = at.getY(i) + .5
    const neck = Math.max(0, 1 - up * 1.65)
    const bite = T.MathUtils.smoothstep(up, .72, .97)
    const groove = z + skew * x + .035 * Math.sin(x * 12)
    const split = premolar ? 0 : Math.exp(-95 * (x - skew * z) ** 2)
    const fissure = bite * Math.max(Math.exp(-120 * groove ** 2), split * .82)
    const ridge = bite * (.09 - .4 * (x * x + z * z) + .08 * z)
    at.setXYZ(i, x * (1 - .28 * neck), up - .5 + ridge - .115 * fissure, z * (1 - .23 * neck))
    tint.copy(ivory).lerp(amber, .38 * neck + .32 * fissure).toArray(colors, i * 3)
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

const wax = new T.MeshStandardMaterial({ color: '#83483e', roughness: .69 })
function mountBackTeeth(g: T.Group, width: number, height: number, teeth: number, detail: number, r: () => number) {
  const step = width * .72 / teeth, parts: T.BufferGeometry[] = []
  const shades = ['#dcc994', '#e8d8a8', '#d2bb84', '#eee0b8'].map(hex => new T.Color(hex))
  const strip = new RoundedBoxGeometry(step * (teeth + .25), height * .15, .0014, 1, .0005)
  for (let row = 0; row < 2; row++) {
    const x = row ? step * .28 : 0, y = height * (row ? -.1 : .19)
    const seat = new T.Mesh(strip, wax)
    seat.position.set(x, y, .0008)
    seat.receiveShadow = true
    g.add(seat)
    for (let k = 0; k < teeth; k++) {
      const premolar = Math.abs(k - (teeth - 1) / 2) < teeth / 4
      const geo = backCrown(premolar, detail, shades[Math.floor(r() * shades.length)], (r() - .5) * .32)
      geo.scale(step * (premolar ? .82 : .96), height * (.2 + r() * .018), step * .84)
      geo.rotateX(.78 + (r() - .5) * .12)
      geo.rotateZ((row ? 0 : Math.PI) + (r() - .5) * .15)
      // Fit the tilted crown inside its slot, with its lowest point just clear of the wax.
      geo.computeBoundingBox()
      const bounds = geo.boundingBox!, size = bounds.getSize(new T.Vector3()), centre = bounds.getCenter(new T.Vector3())
      geo.translate(-centre.x, -centre.y, -bounds.min.z)
      geo.scale(Math.min(1, step * .96 / size.x), Math.min(1, height * .27 / size.y), 1)
      geo.translate(x + (k - (teeth - 1) / 2) * step, y, .0016)
      parts.push(geo)
    }
  }
  const crowns = new T.Mesh(mergeGeometries(parts)!, porcelain)
  crowns.castShadow = crowns.receiveShadow = true
  g.add(crowns)
  for (const part of parts) part.dispose()
}

// A black card with a set of porcelain teeth waxed to it in two rows: uppers above, lowers below, front teeth in
// the middle of the card's run and molars at its ends. Origin: the middle of its face, which looks +z.
export function toothCard({ width, height, teeth, seed = 1, label = 'PANATOM · DIATORICS', upsideDown = false, detail = 1, face: printed, back = false }: ToothCard) {
  const g = new T.Group(), r = random(880 + seed)
  const face = printed ?? canvasMap(512, 256, c => {
    c.fillStyle = '#17150f'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? '#d8d0b814' : '#00000040'; c.fillRect(r() * 512, r() * 256, 1 + r() * 5, 1) }
    // Scuffed corners and a faded border.
    for (const [x, y] of [[0, 0], [512, 0], [0, 256], [512, 256]]) for (let i = 0; i < 26; i++) { c.fillStyle = '#a59c8250'; c.fillRect(x + (r() - .5) * r() * 70, y + (r() - .5) * r() * 46, 2 + r() * 6, 1 + r() * 2) }
    c.strokeStyle = '#8a8674'
    c.lineWidth = 2.5
    c.strokeRect(12, 11, 488, 234)
    // The pink wax strips that hold the teeth.
    c.fillStyle = '#5a2c2670'
    for (const y of [78, 154]) c.fillRect(34, y, 444, 17)
    c.fillStyle = '#d6d1bc'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.save()
    c.translate(256, 222)
    if (upsideDown) c.rotate(Math.PI)
    c.font = 'bold 31px Arial'
    c.fillText(label, 0, 0, 440)
    c.restore()
    c.font = '18px Arial'
    c.fillText('MOULD ' + (30 + seed), 66, 32); c.fillText('SHADE ' + (60 + seed * 3), 442, 32)
  })
  const depth = back ? .004 : .008
  const card = new T.Mesh(new T.BoxGeometry(width, height, depth), [0, 1, 2, 3, 4, 5].map(i =>
    new T.MeshStandardMaterial(i === 4 ? { map: face, roughness: .4 } : { color: '#14120e', roughness: .55 })))
  card.position.z = -depth / 2
  card.receiveShadow = back
  g.add(card)
  porcelain ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .16, emissive: '#1a150a' })
  if (back) {
    mountBackTeeth(g, width, height, teeth, detail, r)
    return g
  }
  const parts: T.BufferGeometry[] = [], step = width * .86 / teeth, ivory = new T.Color()
  for (let row = 0; row < 2; row++) for (let k = 0; k < teeth; k++) {
    const out = Math.abs(k - (teeth - 1) / 2) / (teeth / 2)
    const kind: ToothKind = out > .5 ? 'molar' : out > .3 ? 'eye' : 'incisor'
    const tall = height * (kind === 'molar' ? .2 : .25) * (.92 + r() * .14)
    const geo = tooth(kind, step * (kind === 'molar' ? .97 : .8) * (.94 + r() * .08), tall, step * .62, detail ? 2 : 0)
    // A molar is mounted with its biting face to the glass; the lowers' edges point down.
    geo.translate(0, -tall / 2, 0)
    if (kind === 'molar') geo.rotateX(Math.PI * .34)
    if (!row) geo.rotateZ(Math.PI)
    geo.rotateZ((r() - .5) * .22).translate((k - (teeth - 1) / 2) * step, height * (row ? -.1 : .19), step * .22)
    ivory.set(['#cdb785', '#d9c596', '#c3a874', '#dfcea4'][Math.floor(r() * 4)])
    parts.push(tinted(geo, ivory, () => r() * .03, k + row))
  }
  g.add(new T.Mesh(mergeGeometries(parts)!, porcelain))
  for (const p of parts) p.dispose()
  return g
}
