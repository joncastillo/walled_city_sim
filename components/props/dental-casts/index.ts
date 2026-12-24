import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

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

// One lower or upper jaw, about one unit wide, its arch bowing towards +z and its teeth up: a trimmed base, the gum
// ridge and unlike teeth, some missing. detail 0 is for phones.
export function jawCast(seed: number, tone: string, detail = 1) {
  const r = random(seed * 71 + 3), tint = new T.Color(tone), parts: T.BufferGeometry[] = []
  const half = .4 + r() * .04, deep = .44 + r() * .05
  const arc = (a: number, k = 1) => new T.Vector3(Math.cos(a) * half * k, 0, Math.sin(a) * deep * k - .18)

  // The base as the model trimmer leaves it: flat faces to a point in front, square behind.
  const thick = .09 + r() * .07, back = -.34 - r() * .1
  const outline: [number, number][] = [[0, .43], [.3, .32], [.53, .03], [.52, back], [.3, back - .06], [-.3, back - .06], [-.52, back], [-.53, .03], [-.3, .32]]
  const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x * (.96 + r() * .08), -z * (.96 + r() * .08))))
  const base = new T.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: .022, bevelThickness: .022, bevelSegments: 1 })
  base.rotateX(-Math.PI / 2).translate(0, -thick - .06, 0)
  parts.push(tinted(base, tint, (_x, y) => .06 + Math.max(0, -.1 - y) * 1.3, seed))

  const curve = new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => arc(i / 8 * Math.PI, .96)))
  const ridge = new T.TubeGeometry(curve, detail ? 28 : 14, .088, detail ? 8 : 5)
  ridge.scale(1, .95, 1).translate(0, -.012, 0)
  parts.push(tinted(ridge, tint, (_x, y) => y < -.035 ? .34 : y > .05 ? .26 : .1, seed + 1))
  for (const a of [0, Math.PI]) parts.push(tinted(block(8, 5, .8).scale(.18, .17, .18).translate(arc(a, .96).x, -.012, arc(a, .96).z), tint, () => .08, seed))

  const count = 12 + Math.floor(r() * 3)
  for (let i = 0; i < count; i++) {
    if (r() < .07) continue
    const a = (i + .5 + (r() - .5) * .18) / count * Math.PI, p = arc(a, .97 + (r() - .5) * .04), front = Math.sin(a)
    const kind: ToothKind = front > .84 ? 'incisor' : front > .6 ? 'eye' : 'molar'
    const width = kind === 'molar' ? .118 : kind === 'eye' ? .09 : .083
    const tall = (kind === 'molar' ? .118 : kind === 'eye' ? .17 : .155) * (.86 + r() * .28)
    const geo = tooth(kind, width, tall, kind === 'molar' ? .125 : .075, detail)
    geo.rotateZ((r() - .5) * .22).rotateX((r() - .5) * .18).rotateY(Math.atan2(-Math.cos(a) * deep, -Math.sin(a) * half)).translate(p.x, .045, p.z)
    // Grime lies in each tooth's neck; handling leaves the teeth a shade paler than the base.
    parts.push(tinted(geo, tint.clone().lerp(new T.Color('#f7f3e2'), .34), (_x, y) => Math.max(0, 1 - (y - .045) / (tall * .5)) * .62, seed + i))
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

export type Heap = { width: number, depth: number, height: number, seed?: number, detail?: number, lift?: number }
// Casts thrown in a row behind one another and on top of one another, higher at the back. Origin: the middle of the
// shelf they lie on; the front is +z. The lower and deeper a face lies, the darker it is.
export function castHeap({ width, depth, height, seed = 19, detail = 1, lift = 0 }: Heap) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  const shapes = Array.from({ length: detail ? 9 : 5 }, (_, i) => jawCast(seed + i, '#ffffff', detail))
  const tone = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler()
  const size = .118, layers = detail ? 5 : 3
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

export type ToothCard = { width: number, height: number, teeth: number, seed?: number, label?: string, upsideDown?: boolean, detail?: number }
let porcelain: T.MeshStandardMaterial | undefined
// A black card with a set of porcelain teeth waxed to it in two rows: uppers above, lowers below, front teeth in
// the middle of the card's run and molars at its ends. Origin: the middle of its face, which looks +z.
export function toothCard({ width, height, teeth, seed = 1, label = 'PANATOM · DIATORICS', upsideDown = false, detail = 1 }: ToothCard) {
  const g = new T.Group(), r = random(880 + seed)
  const face = canvasMap(512, 256, c => {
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
  const card = new T.Mesh(new T.BoxGeometry(width, height, .008), [0, 1, 2, 3, 4, 5].map(i => new T.MeshStandardMaterial(i === 4 ? { map: face, roughness: .4 } : { color: '#14120e', roughness: .55 })))
  card.position.z = -.004
  g.add(card)
  porcelain ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .2 })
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
