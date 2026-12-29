import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// A small old oval tin, still sealed: tarnished tinplate with rolled seams, a friction lid, a browned paper label
// and a strip pasted over the lid. About .12 by .08 and .07 high. Base at the origin, label toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const WIDE = .06, HIGH = .058, FLAT = .66

let plate: T.Material | undefined, label: T.Material | undefined, body: T.BufferGeometry | undefined

// The foot seam, the wall, the lid's skirt standing proud over it, its rolled rim and the slightly sunk top.
// Radius as a share of WIDE, then height.
const SIDE: [number, number][] = [[.93, .0012], [.955, 0], [.995, 0], [1.022, .0018], [1.022, .0042], [1, .006], [.98, .0068], [.98, .016],
  [.98, .024], [.98, .032], [.98, HIGH - .0165], [.972, HIGH - .0157], [1.013, HIGH - .0152], [1.022, HIGH - .0137], [1.015, HIGH - .012],
  [1.015, HIGH - .0032], [1.008, HIGH - .001], [.99, HIGH + .0002], [.965, HIGH + .0002], [.94, HIGH - .0006], [.925, HIGH - .0018], [.9, HIGH - .0022]]
// How far along the side each point is, so the sheet is not stretched over the short wall.
const ALONG = SIDE.reduce<number[]>((all, [r, y], i) => i ? [...all, all[i - 1] + Math.hypot((r - SIDE[i - 1][0]) * WIDE, y - SIDE[i - 1][1])] : [0], [])
// The sheet's lower three quarters wrap the side; the top quarter is the lid, laid flat.
const sideV = (i: number) => .75 * ALONG[i] / ALONG[ALONG.length - 1]

// Tinplate gone brown: rust blooms, fine scratches, dirt held in the seams and the raised edges rubbed bright.
// The same marks drawn for roughness leave the rubbed metal smooth and the rust dull.
function tarnish(rough: boolean) {
  const map = canvasMap(512, 256, c => {
    const r = random(2203)
    const tone = (colour: string, grey: number, alpha: number) => rough ? `rgba(${grey},${grey},${grey},${alpha})` : `rgba(${colour},${alpha})`
    c.fillStyle = rough ? 'rgb(112,112,112)' : '#9c8250'
    c.fillRect(0, 0, 512, 256)
    const blot = (x: number, y: number, w: number, h: number, turn: number) => {
      // Drawn again one sheet over, so the wrap leaves no edge.
      for (const dx of [-512, 0, 512]) { c.beginPath(); c.ellipse(x + dx, y, w, h, turn, 0, 7); c.fill() }
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = [tone('74,42,18', 190, .3), tone('40,30,16', 165, .26), tone('206,184,128', 85, .18), tone('122,60,20', 215, .34)][i % 4]
      blot(r() * 512, r() * 256, 3 + r() ** 3 * 40, 2 + r() ** 3 * 24, r() * 3)
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = tone(i % 3 ? '86,40,14' : '34,22,10', 225, .55)
      c.fillRect(r() * 512, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < 170; i++) { c.fillStyle = tone('236,218,160', 70, .32); c.fillRect(r() * 512, r() * 256, 4 + r() * 30, 1) }
    // Canvas rows run down from the top of the sheet.
    const row = (v: number) => (1 - v) * 256
    const band = (from: number, to: number, style: string) => { c.fillStyle = style; c.fillRect(0, row(sideV(to)), 512, Math.max(2, row(sideV(from)) - row(sideV(to)))) }
    // Grime and rust in the foot seam, under the lid's skirt and in the groove inside the rim.
    for (const [from, to] of [[5, 6], [10, 12], [19, 21]]) band(from, to, tone('36,20,8', 220, .72))
    // Handling has worn the foot, the skirt's lip and the rim, in broken lengths.
    for (const [from, to] of [[2, 4], [12, 14], [16, 18]]) {
      for (let x = 0; x < 512;) {
        const long = 8 + r() * 46
        const top = row(sideV(to)), depth = row(sideV(from)) - top
        // Streaks follow the fold, with flecks of oxide left between them.
        for (let j = 0; j < 12; j++) {
          c.fillStyle = tone('228,212,164', 60, .18 + r() * .46)
          blot(x + long * (.2 + r() * .6), top + depth * (.2 + r() * .6), long * (.08 + r() * .24), .5 + r(), 0)
        }
        x += long + r() * 18
      }
    }
  })
  if (rough) map.colorSpace = T.NoColorSpace
  return map
}

function shell() {
  const points = [new T.Vector2(0, .0012), ...SIDE.map(([r, y]) => new T.Vector2(r * WIDE, y)), new T.Vector2(.86 * WIDE, HIGH - .0014), new T.Vector2(0, HIGH - .0012)]
  const lathe = new T.LatheGeometry(points, 56)
  const at = lathe.attributes.position, uv = lathe.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const n = i % points.length, x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    uv.setY(i, n && n <= SIDE.length ? sideV(n - 1) : n ? .75 : 0)
    // One small knock in the wall, beside the label.
    if (y > .007 && y < HIGH - .017) {
      const push = 1 - .035 * Math.exp(-(((Math.atan2(x, z) + 1.45) / .17) ** 2) - ((y - .025) / .008) ** 2)
      at.setXYZ(i, x * push, y, z * push)
    }
  }
  // Creased, so the seams and rim catch the light as separate folds.
  const made = toCreasedNormals(lathe, .6)
  const p = made.attributes.position, m = made.attributes.uv
  for (let i = 0; i < p.count; i += 3) {
    if (![i, i + 1, i + 2].every(k => p.getY(k) > HIGH - .0025 && Math.hypot(p.getX(k), p.getZ(k)) < WIDE * .901)) continue
    for (let k = i; k < i + 3; k++) m.setXY(k, .5 + p.getX(k) / .31, .875 - p.getZ(k) / WIDE * .11)
  }
  return made
}

// Part of the label sheet: `from` and `to` are heights in the picture, counted from its foot.
function cut(geometry: T.BufferGeometry, from: number, to: number) {
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, from + uv.getY(i) * (to - from))
  return geometry
}

export function opiumTin() {
  const g = new T.Group(), oval = new T.Group()
  oval.scale.z = FLAT
  g.add(oval)
  if (!plate) {
    // Dull oxide stands just proud of the rubbed plate.
    const oxide = tarnish(true)
    plate = new T.MeshStandardMaterial({
      map: tarnish(false), roughnessMap: oxide, bumpMap: oxide, bumpScale: .00008,
      metalness: .55, roughness: 1, envMapIntensity: .9,
    })
  }
  label ??= new T.MeshStandardMaterial({
    map: bakedMap(maps, 'opium-tin-label', true), roughness: .89, side: T.DoubleSide,
  })
  body ??= shell()
  oval.add(new T.Mesh(body, plate))
  const front = new T.Mesh(cut(new T.CylinderGeometry(WIDE * .988, WIDE * .988, .032, 28, 1, true, -1.2, 2.4), 1 / 3, 1), label)
  front.position.y = .024
  oval.add(front)
  // The strip is pasted from the front of the wall, over the skirt and into the sunk lid, then down the back.
  // Each point is a share of WIDE and a height, lying a hair off the metal or label beneath.
  // Bridge the undercut, then follow each fold of the actual rolled rim.
  const half: [number, number][] = [[.996, .034], [.996, .0402], [1.023, .0428]]
  for (const [radius, y] of SIDE.slice(13)) {
    const over = radius <= .99
    half.push([radius + (over ? 0 : .009), y + (over ? .00055 : .00025)])
  }
  half.push([.86, HIGH - .00085])
  const path = [...half, ...half.map(([z, y]): [number, number] => [-z, y]).reverse()].map(([z, y]): [number, number] => [z * WIDE, y])
  const length = path.slice(1).reduce((sum, p, i) => sum + Math.hypot((p[0] - path[i][0]) * FLAT, p[1] - path[i][1]), 0)
  const points: number[] = [], uv: number[] = [], index: number[] = []
  const ACROSS = 9
  let run = 0
  path.forEach(([z, y], i) => {
    if (i) run += Math.hypot((z - path[i - 1][0]) * FLAT, y - path[i - 1][1])
    for (let j = 0; j < ACROSS; j++) {
      const x = -.011 + .022 * j / (ACROSS - 1)
      // Towards the ends the paper bends round the oval with the wall.
      const round = Math.abs(z) > WIDE * .8 ? Math.sign(z) * Math.sqrt(z * z - x * x) : z
      // A slight lift along one paper edge where the strip changes direction.
      const lift = .00038 * (j / (ACROSS - 1)) ** 4 * (.5 + .5 * Math.cos(run * 310))
      const onTop = y > HIGH - .002
      points.push(x, onTop ? y + lift : y, round * FLAT + (onTop ? 0 : Math.sign(z) * lift))
      uv.push(run / length, (1 - j / (ACROSS - 1)) / 3)
      if (i && j) { const k = i * ACROSS + j, o = k - ACROSS; index.push(o - 1, o, k, o - 1, k, k - 1) }
    }
  })
  const strip = new T.BufferGeometry()
  strip.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  strip.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  strip.setIndex(index)
  strip.computeVertexNormals()
  g.add(new T.Mesh(strip, label))
  return g
}
