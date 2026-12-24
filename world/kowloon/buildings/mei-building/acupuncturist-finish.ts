// Fixed surfaces and fittings of the acupuncturist's home, its corner behind the stair and its washroom. No photo
// shows this home: floor tiles, painted dado and stained ceiling are analogues of period flats
// (public/references/study-6.jpg, photo U15), and the medicine stock is inferred from the family's trade.
// Every mesh stays out of the floor's light bake, which is matched by mesh count.
import * as T from 'three'
import { fbm, hash, mix, sheet, smooth } from './rooms/meis-home/surfaces'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { texturise } from '../../../../components/architecture/b1-parts/materials'
import { wallFinish } from './clinic-walls'
import { tag } from '../../../../engine/tag'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, flat, grime, jar, printed, slab, turned } from '../../../../components/household/acupuncture-things'
import { bakedMap, pbrFinish } from '../../../../materials/pbr/maps'
import { painted } from '../../../../materials/painted'

const jute = import.meta.glob<string>('../../../../components/props/sack/textures/*.webp', { eager: true, query: '?url', import: 'default' })
const planks = import.meta.glob<string>('../../../../components/retail/plank-shelf/textures/prop-plank-shelf-v1-*.webp', { eager: true, query: '?url', import: 'default' })

// The Blender parts carry colour only. Where the project already has a surface with relief, they take it from there:
// the sacks are the jute of components/props/sack whole, and the rest keep their colour and take its relief.
const reliefs: Record<string, () => [T.Texture, T.Texture, number]> = {
  'acu-trim': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-door-out': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-door': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .5],
  'acu-wood': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .7],
  'acu-board': () => [bakedMap(planks, 'prop-plank-shelf-v1-normal', false), bakedMap(planks, 'prop-plank-shelf-v1-rough', false), .7],
  'acu-card': () => surface('carton', 1),
  'acu-card-printed': () => surface('carton', 1),
  'acu-paint': () => surface('teal', .8),
  'acu-gate': () => surface('gate', 1),
  'acu-beam': () => surface('plaster', 1),
  'acu-conduit': () => surface('iron', .6),
  'acu-fuse': () => surface('iron', .6),
}
function surface(name: 'carton' | 'teal' | 'gate' | 'plaster' | 'iron', strength: number): [T.Texture, T.Texture, number] {
  const maps = painted(name)
  return [maps.normalMap!, maps.roughnessMap!, strength]
}

const dressed = new Map<T.Material, T.Material>()
function dress(material: T.MeshStandardMaterial) {
  if (material.name === 'acu-sacking') return pbrFinish(jute, 'prop-jute-sack', { color: '#c9b898', normal: 1.3, key: 'stock', envMapIntensity: .15, vertexColors: true })
  if (material.name === 'acu-mortar') return tarnished()
  // Printed slips lie on the card: see through where the picture is clear, and never hide each other.
  if (material.name.startsWith('acu-slips')) Object.assign(material, { transparent: true, depthWrite: false, alphaTest: .05 })
  const relief = reliefs[material.name]
  if (!relief || material.userData.textured) return material
  if (!dressed.has(material)) {
    const made = material.clone(), [normal, rough, strength] = relief()
    Object.assign(made, { normalMap: normal, roughnessMap: rough, roughness: 1, normalScale: new T.Vector2(strength, strength) })
    dressed.set(material, made)
  }
  return dressed.get(material)!
}

// Old brass: brown tarnish in blooms, verdigris in the low places, bright only where hands have been.
function tarnished() {
  return printed('acu-mortar-tarnish', 512, 256, (c, r) => {
    c.fillStyle = '#705428'; c.fillRect(0, 0, 512, 256)
    for (const [color, count, size] of [['rgba(64,42,20,.34)', 90, 34], ['rgba(40,28,16,.4)', 140, 9], ['rgba(74,104,80,.45)', 60, 7], ['rgba(216,178,96,.3)', 40, 18]] as const) {
      c.fillStyle = color
      for (let i = 0; i < count; i++) { c.beginPath(); c.ellipse(r() * 512, r() * 256, size * (.3 + r()), size * (.2 + r() * .6), r() * 3, 0, Math.PI * 2); c.fill() }
    }
    // turning marks left by the lathe
    c.strokeStyle = 'rgba(40,26,12,.3)'
    for (let y = 3; y < 256; y += 5 + r() * 9) { c.lineWidth = .6 + r() * 1.6; c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
  }, .42, .35)
}

function part(parent: T.Object3D, name: string, doc: string) {
  const at = parent.children.length
  b1Part(parent, name)
  for (const added of parent.children.slice(at)) tag(added, doc).traverse(o => { if (o instanceof T.Mesh) o.material = dress(o.material as T.MeshStandardMaterial) })
}

type Hole = { from: number, to: number, sill: number, head: number }
export type AcupuncturistShell = {
  // Floor and ceiling heights; the home's inside faces; the corner behind the stair; the washroom's inside faces.
  floor: number, ceiling: number,
  home: { west: number, east: number, north: number, south: number },
  corner: { west: number, east: number, north: number, south: number },
  washroom: { west: number, east: number, north: number, south: number },
  // Along x on the north wall and the washroom, along z on the east wall.
  cornerDoor: { from: number, to: number, head: number }, door: { from: number, to: number, head: number },
  window: Hole, cornerWindow: Hole, washroomDoor: { from: number, to: number },
}

const mix1 = (a: number, b: number, t: number) => a + (b - a) * t

// Crack segments [ax, ay, bx, by, half width a, half width b] in metres, binned in 10 cm cells.
function settlementCracks() {
  const cells = new Map<number, number[][]>()
  const grow = (x: number, y: number, heading: number, width: number, steps: number, seed: number) => {
    for (let i = 0; i < steps; i++) {
      const turn = heading + (hash(seed, i, 181) - .5) * 1.5, run = .03 + hash(seed, i, 183) * .05
      const next = [x + Math.cos(turn) * run, y + Math.sin(turn) * run]
      const segment = [x, y, next[0], next[1], width * (1 - i / steps), width * (1 - (i + 1) / steps)]
      for (let cx = Math.floor((Math.min(x, next[0]) - .01) / .1); cx <= Math.floor((Math.max(x, next[0]) + .01) / .1); cx++)
        for (let cy = Math.floor((Math.min(y, next[1]) - .01) / .1); cy <= Math.floor((Math.max(y, next[1]) + .01) / .1); cy++) {
          const key = cx + cy * 100
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key)!.push(segment)
        }
      if (width > .0012 && hash(seed, i, 187) > .74)
        grow(next[0], next[1], turn + (hash(seed, i, 189) > .5 ? .9 : -.9), width * (1 - i / steps) * .6, Math.ceil((steps - i) * .6), seed * 31 + i + 1)
      ;[x, y] = next
    }
  }
  // From the ceiling corner, the dado and the openings downwards and across.
  for (const [i, [x, y, heading]] of [[.3, 2.54, -1.2], [1.35, 2.5, -2.0], [2.05, 1.9, -.9], [3.1, 2.55, -1.8], [3.75, 2.1, -2.5], [.1, 1.0, .5], [2.7, 1.05, -1.3]].entries())
    grow(x, y, heading, .0032, 13, i + 3)
  return cells
}

// The home's walls, floor and ceiling, painted by the shared surface module. A P-H3-Image wrap of each scored lower
// in a blind comparison.
function procedural() {
  // 3.84 m along by 2.56 m up: distemper over a faded green oil dado, rubbed at chair height and damp at the foot.
  const cracks = settlementCracks()
  const wall = wallFinish((u, v) => {
    const x = u * 3.84, y = v * 2.56, grain = fbm(u, v, 240, 160, 37, 3), cloud = fbm(u, v, 9, 6, 41, 5), edge = fbm(u, v, 60, 40, 43, 4)
    const top = 1.1 + (fbm(u, v, 70, 5, 65, 3) - .5) * .035, dado = y < top
    let color = dado ? mix([84, 118, 98], [108, 138, 114], cloud) : mix([164, 158, 136], [188, 182, 158], cloud)
    let h = .6 + (grain - .5) * .015 + (fbm(u, v, 30, 20, 45, 4) - .5) * .06, rough = dado ? .48 : .88
    const low = 1 - smooth(.35, .9, y)
    // The paint flakes off where it is damp or knocked: round the foot, under the ceiling and in a few patches.
    const patch = fbm(u, v, 7, 5, 67, 5) * .75 + fbm(u, v, 40, 27, 69, 3) * .25 + (1 - smooth(0, .55, y)) * .09 + smooth(2.2, 2.56, y) * .06
    const under = smooth(.645, .67, patch), bare = smooth(.68, .7, patch), lip = smooth(.625, .645, patch) * (1 - under)
    const chip = smooth(.69, .72, fbm(u, v, 34, 23, 47, 5) * .8 + edge * .2 + low * .05)
    color = mix(color, mix([150, 140, 118], [180, 170, 146], grain), chip); h -= chip * .14; rough += chip * .35
    color = mix(color, dado ? [150, 148, 112] : [176, 156, 116], under); color = mix(color, mix([128, 112, 90], [160, 144, 118], grain), bare)
    h += lip * .25 - under * .14 - bare * .16; rough += bare * .4
    const rub = (1 - smooth(0, .22, Math.abs(y - .72))) * smooth(.45, .7, fbm(u, v, 24, 14, 53, 4))
    color = mix(color, [112, 96, 70], rub * .55)
    const hand = smooth(.56, .72, fbm(u, v, 11, 8, 57, 4)) * (1 - smooth(.3, .6, Math.abs(y - 1.25)))
    color = mix(color, [116, 100, 74], hand * .45)
    color = mix(color, [66, 58, 40], (1 - smooth(.02, .42, y - (cloud - .5) * .35)) * .75)
    color = mix(color, [120, 116, 98], smooth(2.3, 2.56, y + (cloud - .5) * .3) * .6)
    color = mix(color, [58, 60, 42], smooth(.56, .7, fbm(u, v, 80, 54, 115, 4)) * Math.max(smooth(2.25, 2.56, y), 1 - smooth(.05, .5, y)) * .8)
    const streak = smooth(.62, .8, fbm(u, v, 46, 3, 59, 4)) * smooth(1.5, 2.4, y)
    color = mix(color, [126, 106, 72], streak * .45)
    // Settlement cracks: short straight runs that wander, fork and thin out to nothing.
    let crack = 0
    for (const [ax, ay, bx, by, wa, wb] of cracks.get(Math.floor(x / .1) + Math.floor(y / .1) * 100) ?? []) {
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
      const d = Math.hypot(x - ax - dx * t + (grain - .5) * .004, y - ay - dy * t + (edge - .5) * .004), w = wa + (wb - wa) * t
      crack = Math.max(crack, (1 - smooth(w * .4, w * 1.6, d)) * Math.min(1, w / .0016))
    }
    color = mix(color, [74, 64, 48], crack * .85); h -= crack * .09
    color = mix(color, [214, 208, 188], crack * smooth(.5, .7, grain) * .2)
    // What years of living leave. 'box' is 1 inside a rectangle whose edges wander by 'torn' metres.
    const box = (x0: number, x1: number, y0: number, y1: number, torn: number) =>
      smooth(-.004, .004, Math.min(x - x0, x1 - x, y - y0, y1 - y) + (edge - .5) * torn)
    // Newsprint pasted over damp patches, yellowed, its columns still ruled.
    for (const [x0, x1, y0, y1] of [[.46, .93, 1.24, 1.58], [.86, 1.19, 1.42, 1.86], [2.9, 3.36, .42, .72]]) {
      const on = box(x0, x1, y0, y1, .045)
      if (!on) continue
      const col = Math.floor((x - x0) / .055), inCol = ((x - x0) % .055) / .055, row = Math.floor(y / .009)
      const type = inCol > .1 && inCol < .9 && y % .009 < .005 && hash(Math.floor(x / .006), row, 171) > .34 ? 1 : 0
      const head = y1 - y < .07 && y1 - y > .025 && hash(Math.floor(x / .022), col > 3 ? 1 : 0, 173) > .3 ? 1 : 0
      let sheet = mix([186, 170, 128], [204, 192, 156], cloud)
      sheet = mix(sheet, [92, 80, 62], Math.max(type * .6, head * .75))
      sheet = mix(sheet, [132, 100, 56], smooth(.5, .68, fbm(u, v, 13, 9, 177, 4)) * .7)
      color = mix(color, sheet, on); h += on * .045; rough = mix1(rough, .92, on)
      color = mix(color, [96, 78, 52], (box(x0 - .006, x1 + .006, y0 - .006, y1 + .006, .045) - on) * .5)
    }
    // Pale squares where pictures hung, each under its nail.
    for (const [x0, x1, y0, y1] of [[1.62, 1.95, 1.42, 1.86], [2.52, 2.76, 1.6, 1.78], [3.42, 3.7, 1.3, 1.66]]) {
      const on = box(x0, x1, y0, y1, .006)
      color = mix(color, [204, 196, 168], on * .55)
      color = mix(color, [118, 100, 72], (box(x0 - .012, x1 + .012, y0 - .02, y1 + .006, .02) - on) * .4)
      const nail = Math.hypot(x - (x0 + x1) / 2, y - y1 - .045)
      color = mix(color, [44, 34, 26], 1 - smooth(.006, .01, nail))
      color = mix(color, [132, 80, 42], (1 - smooth(.001, .006, Math.abs(x - (x0 + x1) / 2))) * box(0, 9, y1 - .06, y1 + .04, 0) * .55)
    }
    // A child's height pencilled against the wall, a mark a birthday.
    for (const [i, at] of [.86, .94, 1.01, 1.07, 1.16, 1.22].entries()) {
      const mark = box(2.14, 2.2 + (i % 3) * .014, at - .0022, at + .0022, .002) + box(2.23, 2.255, at - .008, at + .008, .01) * smooth(.45, .6, grain + edge * .3)
      color = mix(color, [62, 58, 56], Math.min(1, mark) * .8)
    }
    const line = 1 - smooth(.008, .016, Math.abs(y - 1.1 + (edge - .5) * .006))
    color = mix(color, [106, 66, 50], line * (1 - chip))
    return { color: color.map(c => c * (.94 + grain * .12 + (x % 1.9 < .5 && dado ? .012 : 0))), height: h, rough }
  }, 3.84, 2.56, 0, 1536, .12, .3)
  // 10 cm ceramic tiles, muted buff and grey, sunk grout, chips, and a dull path walked in from the door.
  const floor = wallFinish((u, v) => {
    const x = u * 16, y = v * 16, i = Math.floor(x), j = Math.floor(y), grain = fbm(u, v, 180, 180, 71, 3)
    const face = smooth(.03, .08, Math.min(x - i, i + 1 - x, y - j, j + 1 - y) + (fbm(u, v, 90, 90, 73, 2) - .5) * .05)
    let color = (i + j) % 2 ? mix([122, 102, 84], [142, 120, 98], hash(i, j, 79)) : mix([142, 138, 120], [164, 156, 134], hash(i, j, 83))
    if (hash(i, j, 89) > .93) color = mix(color, [104, 90, 66], .6)
    color = mix(color, [96, 84, 62], smooth(.5, .72, fbm(u, v, 5, 5, 97, 5)) * .55)
    color = mix(color, [176, 168, 146], smooth(.66, .7, fbm(u, v, 40, 40, 101, 4)) * .5)
    const crack = hash(i, j, 103) > .9 ? 1 - smooth(.004, .012, Math.abs(fbm(u, v, 14, 14, 107, 5) - .5)) : 0
    color = mix(color, [58, 48, 36], crack)
    // A few tiles have been lifted and filled with cement, a few have lost a corner, and none wears alike.
    const lost = hash(i, j, 131) > .955
    const cement = mix([72, 70, 62], [102, 98, 86], fbm(u, v, 110, 110, 137, 3))
    if (lost) color = mix(color, cement, smooth(.04, .12, Math.min(x - i, i + 1 - x, y - j, j + 1 - y) + (fbm(u, v, 70, 70, 139, 3) - .5) * .3))
    const cx = Math.round(x), cy = Math.round(y)
    const chip = hash(cx % 16, cy % 16, 149) > .8 ? 1 - smooth(.16, .2, Math.hypot(x - cx, y - cy) + (fbm(u, v, 80, 80, 151, 3) - .5) * .35) : 0
    color = mix(color, [92, 84, 68], chip)
    // Grime packed into the joints and out over the arrises, grey water marks, and bits trodden in.
    const dirt = smooth(.42, .7, fbm(u, v, 9, 9, 157, 5))
    color = mix(color, [52, 44, 32], (1 - smooth(.04, .2, Math.min(x - i, i + 1 - x, y - j, j + 1 - y))) * dirt * .75)
    color = mix(color, [112, 102, 84], smooth(.6, .63, fbm(u, v, 6, 6, 163, 5)) * (1 - smooth(.63, .7, fbm(u, v, 6, 6, 163, 5))) * .6)
    color = mix(color, [40, 32, 22], smooth(.79, .82, fbm(u, v, 130, 130, 167, 2)) * (.25 + dirt * .4))
    color = mix([66, 56, 42], color, face)
    return { color: color.map(c => c * (.93 + grain * .14)), height: face * .3 - crack * .08 + hash(i, j, 109) * .03 - (lost ? .08 : 0) - chip * .12, rough: face > .5 ? .34 + smooth(.4, .7, fbm(u, v, 6, 6, 113, 4)) * .45 : .92 }
  }, 1.6, 1.6, 0, 1024, .12, .35)
  // A painted concrete slab, 2.4 m a picture: board marks, hairline cracks, pale tide marks and thin soot.
  const ceiling = wallFinish((u, v) => {
    const grain = fbm(u, v, 140, 140, 121, 3), cloud = fbm(u, v, 5, 5, 127, 5), board = v * 12, at = Math.floor(board)
    let color = mix([152, 149, 134], [170, 166, 150], cloud)
    const joint = 1 - smooth(.012, .04, Math.min(board - at, at + 1 - board) + (grain - .5) * .03)
    color = mix(color, [122, 118, 104], joint * .5)
    color = color.map(c => c * (.97 + hash(at, 3, 131) * .06))
    const leak = fbm(u, v, 3, 3, 137, 6)
    color = mix(color, [134, 114, 80], smooth(.62, .66, leak) * .35 + smooth(.6, .62, leak) * (1 - smooth(.62, .635, leak)) * .5)
    color = mix(color, [108, 100, 82], smooth(.5, .78, fbm(u, v, 4, 4, 139, 4)) * .45)
    const flake = smooth(.71, .74, fbm(u, v, 22, 22, 149, 5))
    color = mix(color, [126, 122, 110], flake)
    const crack = (1 - smooth(.0008, .003, Math.abs(fbm(u, v, 4, 4, 151, 6) - .5))) * smooth(.5, .62, fbm(u, v, 3, 3, 157))
    color = mix(color, [80, 74, 62], crack)
    // Where the flat above leaks: tide rings one inside another, brown at the rim, and black mould spotting the wet.
    const wet = fbm(u, v, 3, 2, 163, 5) + (fbm(u, v, 30, 30, 167, 3) - .5) * .05
    const soaked = smooth(.56, .575, wet)
    color = mix(color, [146, 126, 90], soaked * .32)
    for (const [at, strength] of [[.566, .55], [.605, .32], [.65, .22]]) color = mix(color, [98, 70, 40], (1 - smooth(.002, .009, Math.abs(wet - at))) * strength)
    const spot = smooth(.68, .76, fbm(u, v, 190, 190, 173, 3)) * smooth(.58, .68, wet)
    color = mix(color, [66, 68, 52], spot * .6)
    // The wettest concrete has spalled away from its bars, which rust and stain what is round them.
    const gone = fbm(u, v, 9, 9, 179, 4) * .7 + wet * .3 + (fbm(u, v, 50, 50, 181, 3) - .5) * .1
    const hole = smooth(.625, .635, gone), edge = smooth(.605, .625, gone) * (1 - hole)
    const rib = 1 - smooth(.07, .12, Math.abs(((u * 16 + v * .9) % 1) - .5))
    color = mix(color, [182, 176, 158], edge * .55)
    color = mix(color, mix([92, 84, 70], [134, 124, 104], fbm(u, v, 120, 120, 191, 2)), hole)
    color = mix(color, mix([96, 48, 22], [150, 84, 38], grain), hole * rib)
    color = mix(color, [52, 44, 32], hole * (1 - smooth(.635, .655, gone)) * .75)
    const height = .6 + (grain - .5) * .025 - flake * .2 - joint * .1 - crack * .1 + edge * .15 - hole * .45 + hole * rib * .3
    return { color: color.map(c => c * (.95 + grain * .1)), height, rough: .94 }
  }, 2.4, 2.4, 0, 1024, .2, .3)
  return { wall, floor, ceiling }
}

let made: Record<'floor' | 'dado' | 'ceiling', T.MeshStandardMaterial> | undefined
function finishes() {
  if (made) return made
  const own = procedural()
  made = { floor: own.floor, dado: own.wall, ceiling: own.ceiling }
  return made
}

export function acupuncturistSurfaces(parent: T.Object3D, room: AcupuncturistShell) {
  const { floor, ceiling, home, corner, washroom: wc, door, cornerDoor, window: win } = room
  const finish = finishes(), lift = .004, g = new T.Group()
  const ground = sheet(), top = sheet(), dado = sheet()
  // One wall face from a to b, seen from inside the room, with its openings cut out.
  function face(on: ReturnType<typeof sheet>, a: [number, number], b: [number, number], high: number, wide: number, tall: number, holes: Hole[] = []) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length
    const piece = (from: number, to: number, low: number, up: number) => {
      if (to - from < .001 || up - low < .001) return
      const at = (s: number, y: number): [number, number, number] => [a[0] + dx * s + dz * lift, floor + y, a[1] + dz * s - dx * lift]
      const map = (s: number, y: number): [number, number] => [s / wide, y / tall]
      on.quad([at(to, low), at(from, low), at(from, up), at(to, up)], [map(to, low), map(from, low), map(from, up), map(to, up)])
    }
    let at = 0
    for (const hole of [...holes].sort((p, q) => p.from - q.from)) {
      piece(at, hole.from, 0, high)
      piece(hole.from, hole.to, 0, Math.min(high, hole.sill))
      piece(hole.from, hole.to, hole.head, high)
      at = hole.to
    }
    piece(at, length, 0, high)
  }
  const flatOn = (on: ReturnType<typeof sheet>, [a, b, c, d]: number[], y: number, up: boolean, size: number) => {
    const uv = (x: number, z: number): [number, number] => [x / size, z / size]
    const points: [number, number][] = up ? [[a, d], [b, d], [b, c], [a, c]] : [[a, c], [b, c], [b, d], [a, d]]
    on.quad(points.map(([x, z]): [number, number, number] => [x, y, z]), points.map(([x, z]) => uv(x, z)))
  }
  const wallT = .05, outer = { west: wc.west - wallT, north: wc.north - wallT }
  // The home's floor and ceiling go round the washroom (its own finishes are modelled, see build.ts) in its south-east corner.
  for (const rect of [[home.west, outer.west, home.north, home.south], [outer.west, home.east, home.north, outer.north],
    [corner.west, corner.east, corner.north, corner.south]]) {
    flatOn(ground, rect, floor + lift, true, 1.6)
    flatOn(top, rect, ceiling - lift, false, 2.4)
  }

  // Walls run clockwise seen from above, so each face looks into the room; holes are measured from its start.
  // The painted picture covers 3.84 m along and 2.56 m up.
  const h = ceiling - floor, hole = (from: number, to: number, head = 2.05): Hole => ({ from, to, sill: 0, head })
  face(dado, [home.west, home.north], [home.west, home.south], h, 3.84, 2.56)
  face(dado, [home.west, home.south], [outer.west, home.south], h, 3.84, 2.56,
    [{ from: win.from - home.west, to: win.to - home.west, sill: win.sill, head: win.head }])
  face(dado, [outer.west, home.south], [outer.west, outer.north], h, 3.84, 2.56)
  face(dado, [outer.west, outer.north], [home.east, outer.north], h, 3.84, 2.56, [hole(room.washroomDoor.from - outer.west, room.washroomDoor.to - outer.west)])
  face(dado, [home.east, outer.north], [home.east, home.north], h, 3.84, 2.56, [hole(outer.north - door.to, outer.north - door.from)])
  face(dado, [home.east, home.north], [home.west, home.north], h, 3.84, 2.56, [hole(home.east - cornerDoor.to, home.east - cornerDoor.from)])
  // The corner behind the stair, with its window in the north wall and its door in the south.
  const cw0 = room.cornerWindow
  face(dado, [corner.west, corner.north], [corner.west, corner.south], h, 3.84, 2.56)
  face(dado, [corner.west, corner.south], [corner.east, corner.south], h, 3.84, 2.56, [hole(cornerDoor.from - corner.west, cornerDoor.to - corner.west)])
  face(dado, [corner.east, corner.south], [corner.east, corner.north], h, 3.84, 2.56)
  face(dado, [corner.east, corner.north], [corner.west, corner.north], h, 3.84, 2.56,
    [{ from: corner.east - cw0.to, to: corner.east - cw0.from, sill: cw0.sill, head: cw0.head }])
  g.add(ground.mesh(finish.floor), top.mesh(finish.ceiling), dado.mesh(finish.dado))

  // The beams and surface wiring, modelled by tools-project/blender/b1/acu-wiring.py.
  part(g, 'acu-wiring', 'wires')
  // The landing and corner doors and the casement windows, modelled by tools-project/blender/b1/acu-openings.py.
  part(g, 'acu-doors', 'home-doorframe')
  part(g, 'acu-windows', 'room-window')
  part(g, 'acu-landing-door', 'home-doorframe')
  kitchenWall(g, floor, home)
  chestWall(g, floor, home)
  // The medicine stock in the corner, modelled by tools-project/blender/b1/acu-stock.py.
  const stock = { shelves: 'room-shelving', cartons: 'room-cartons', sacks: 'room-sacks', herbs: 'room-herb-trays', trays: 'room-herb-trays' }
  for (const [name, doc] of Object.entries(stock)) part(g, 'acu-corner-' + name, doc)
  // Waybills, tags, sack marks, cobwebs and what has dropped, laid onto them, by tools-project/blender/b1/acu-stock-bits.py.
  part(g, 'acu-bits-cartons', 'room-cartons')
  part(g, 'acu-bits-herbs', 'room-herb-trays')
  part(g, 'acu-bits-sacks', 'room-sacks')
  part(g, 'acu-bits-scale', 'room-shelving')
  // Tins, flasks, plank and basket above the set, and anything else still plain.
  texturise(g)
  cornerLife(g, floor, ceiling, corner)
  sillLife(g, floor, home, win)
  g.traverse(o => { o.userData.excludeFromBake = true })
  parent.add(g)
}

// What the drying and weighing leave behind: crumbs of root and leaf on the tiles, and cobweb up in the corners.
function cornerLife(g: T.Group, floor: number, ceiling: number, corner: AcupuncturistShell['corner']) {
  const r = random(977), flake = new T.CircleGeometry(1, 5), one = new T.Object3D()
  for (const [n, color] of ['#8a6a34', '#6c6a3a', '#b0965c'].entries()) {
    const crumbs = new T.InstancedMesh(flake, new T.MeshStandardMaterial({ color, roughness: 1 }), 46)
    for (let i = 0; i < 46; i++) {
      // Thickest along the walls, where the broom misses.
      const x = corner.west + .06 + r() * r() * (corner.east - corner.west - .2), z = corner.north + .06 + r() * r() * (corner.south - corner.north - .2)
      one.position.set(x, floor + .007 + n * .0004 + r() * .002, z)
      one.rotation.set(-Math.PI / 2 + (r() - .5) * .5, 0, r() * 6)
      one.scale.set(.006 + r() * .016, .003 + r() * .006, 1)
      one.updateMatrix()
      crumbs.setMatrixAt(i, one.matrix)
    }
    g.add(tag(crumbs, 'room-herb-trays'))
  }
  const web = new T.MeshBasicMaterial({ color: '#9a968a', transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide, map: canvasMap(128, 128, c => {
    c.strokeStyle = '#fff'; c.lineWidth = 1
    const spoke = (i: number) => [Math.cos(i / 6 * Math.PI / 2), Math.sin(i / 6 * Math.PI / 2)]
    for (let i = 0; i <= 6; i++) { const [x, y] = spoke(i); c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 122, y * 122); c.stroke() }
    for (let ring = 22; ring < 118; ring += 12) for (let i = 0; i < 6; i++) {
      const [x, y] = spoke(i), [u, v] = spoke(i + 1)
      c.beginPath(); c.moveTo(x * ring, y * ring); c.quadraticCurveTo((x + u) * ring * .42, (y + v) * ring * .42, u * ring, v * ring); c.stroke()
    }
  }) })
  for (const [x, turn] of [[corner.west + .14, Math.PI / 4], [corner.east - .14, -Math.PI / 4]]) {
    const net = new T.Mesh(new T.PlaneGeometry(.34, .34), web)
    net.position.set(x, ceiling - .18, corner.north + .14)
    net.rotation.set(0, turn, x < (corner.west + corner.east) / 2 ? Math.PI : Math.PI / 2, 'YXZ')
    g.add(net)
  }
}

// The window sill: a scallion growing in a tin, the stick that props the casement and the damp run down below.
function sillLife(g: T.Group, floor: number, home: AcupuncturistShell['home'], win: AcupuncturistShell['window']) {
  const y = floor + win.sill, z = home.south - .06, x = win.from + .22
  turned(g, [[0, 0], [.048, 0], [.052, .1], [.046, .1], [.044, .012], [0, .012]], [x, y, z], flat('sill-tin', '#8a8f86', .45, .6))
  const leaf = flat('sill-leaf', '#4e7a34', .8)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, lean = .02 + (i % 3) * .018
    const blade = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(x + Math.cos(a) * .02, y + .07, z + Math.sin(a) * .02),
      new T.Vector3(x + Math.cos(a) * .03, y + .18, z + Math.sin(a) * .03), new T.Vector3(x + Math.cos(a) * (.04 + lean), y + .2 + (i % 4) * .025, z + Math.sin(a) * lean)), 8, .0042, 5)
    g.add(new T.Mesh(blade, leaf))
  }
  const stick = new T.Mesh(new T.CylinderGeometry(.009, .009, .4, 7).rotateZ(Math.PI / 2), flat('stock-wood', '#5a3c22', .75, 0, 2))
  stick.position.set(win.to - .3, y + .012, z)
  stick.rotation.y = .12
  g.add(stick)
  const runs = canvasMap(256, 256, c => {
    const r = random(52)
    for (let i = 0; i < 20; i++) {
      const at = 14 + r() * 228, long = 50 + r() * 200, fade = c.createLinearGradient(0, 0, 0, long)
      fade.addColorStop(0, `rgba(72,52,30,${.3 + r() * .4})`); fade.addColorStop(1, 'rgba(72,52,30,0)')
      c.fillStyle = fade; c.fillRect(at, 0, 2 + r() * 8, long)
    }
  })
  const damp = new T.Mesh(new T.PlaneGeometry(win.to - win.from, .6).rotateY(Math.PI), new T.MeshStandardMaterial({ map: runs, transparent: true, depthWrite: false, roughness: .7 }))
  damp.position.set((win.from + win.to) / 2, y - .34, home.south - .012)
  g.add(damp)
}

// A grocer's wall calendar: a picture head over one month of days, hung from a tin strip.
function calendar(g: T.Group, [x, y, z]: [number, number, number]) {
  const print = printed('acu-calendar-print', 256, 384, (c, r) => {
    c.fillStyle = '#d6ccb0'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#8f2a20'; c.fillRect(8, 8, 240, 150)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#e3b85c' : '#d6765a'
      const fx = 40 + r() * 176, fy = 40 + r() * 80
      for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(fx + Math.cos(k) * 14, fy + Math.sin(k) * 14, 13, 8, k, 0, Math.PI * 2); c.fill() }
    }
    c.fillStyle = '#f0d79a'; c.font = 'bold 30px serif'; c.textAlign = 'center'; c.fillText('恭賀新禧', 128, 146)
    c.fillStyle = '#2c2118'; c.font = 'bold 26px serif'; c.fillText('一九七九年 十二月', 128, 196)
    c.font = '18px serif'
    for (const [i, day] of [...'日一二三四五六'].entries()) c.fillText(day, 26 + i * 34, 228)
    for (let d = 1; d <= 31; d++) {
      const at = d + 5
      c.fillStyle = at % 7 ? '#2c2118' : '#8f2a20'
      c.fillText(String(d), 26 + (at % 7) * 34, 258 + Math.floor(at / 7) * 27)
    }
    grime(c, r, 256, 384, 1.2)
  }, .85)
  add(g, new T.PlaneGeometry(.27, .4, 8, 12).rotateY(-Math.PI / 2), print, [x - .004, y, z])
  slab(g, [.008, .012, .28], [x - .006, y + .205, z], flat('acu-steel', '#77786f', .35, .8))
  add(g, new T.TorusGeometry(.012, .0018, 5, 16).rotateY(Math.PI / 2), flat('acu-steel', '#77786f', .35, .8), [x - .006, y + .222, z])
}

// Above the chest on the north wall: the family's photographs, faded to brown, and a crocheted cloth on the chest
// (acu-chest, modelled by tools-project/blender/b1/acu.py, stands .853 high with its top's edge .44 off the wall).
function chestWall(g: T.Group, floor: number, { west, north }: AcupuncturistShell['home']) {
  const x = west + 2.05, frame = flat('acu-photo-frame', '#3a2416', .45), gilt = flat('acu-photo-gilt', '#9a7a3c', .35, .7)
  for (const [i, [dx, y, wide, high, people]] of ([[-.2, 1.5, .21, .27, 1], [.11, 1.46, .3, .22, 3], [-.04, 1.77, .16, .13, 2]] as const).entries()) {
    const print = printed('acu-family-photo-' + i, 256, Math.round(256 * high / wide), (c, r) => {
      const w = 256, h = Math.round(256 * high / wide)
      c.fillStyle = '#d8cbac'; c.fillRect(0, 0, w, h)
      const back = c.createLinearGradient(0, 14, 0, h - 14)
      back.addColorStop(0, '#a89478'); back.addColorStop(1, '#6d5a44')
      c.fillStyle = back; c.fillRect(16, 16, w - 32, h - 32)
      c.save(); c.beginPath(); c.rect(16, 16, w - 32, h - 32); c.clip()
      for (let k = 0; k < people; k++) {
        const u = w * (k + 1) / (people + 1), head = Math.min(w / (people + 1) * .3, h * .15), top = h * (.36 + (k % 2) * .08)
        c.fillStyle = k % 2 ? '#574536' : '#3b2e24'
        c.beginPath(); c.ellipse(u, top + head * 3.6, head * 1.75, head * 2.6, 0, 0, 7); c.fill()
        c.fillStyle = '#c9b596'; c.fillRect(u - head * .3, top + head * .7, head * .6, head * .7)
        c.beginPath(); c.ellipse(u, top, head * .8, head, 0, 0, 7); c.fill()
        c.fillStyle = '#2a201a'; c.beginPath(); c.ellipse(u, top - head * .38, head * .9, head * .72, 0, Math.PI, Math.PI * 2); c.fill()
        for (const e of [-1, 1]) c.fillRect(u + e * head * .3 - 2, top - 2, 4, 3)
        c.fillRect(u - head * .22, top + head * .45, head * .44, 2)
      }
      c.restore()
      grime(c, r, w, h, 1.6)
    }, .25)
    const at = x + dx, up = floor + y, z = north + .014
    add(g, new T.PlaneGeometry(wide, high), print, [at, up, z])
    for (const e of [-1, 1]) {
      slab(g, [wide + .036, .018, .022], [at, up + e * (high / 2 + .009), z], frame, .003)
      slab(g, [.018, high, .022], [at + e * (wide / 2 + .009), up, z], frame, .003)
      slab(g, [wide, .004, .006], [at, up + e * (high / 2 - .002), z + .006], gilt)
      slab(g, [.004, high, .006], [at + e * (wide / 2 - .002), up, z + .006], gilt)
      add(g, new T.CylinderGeometry(.0012, .0012, .09, 4).rotateZ(e * .95), frame, [at + e * .034, up + high / 2 + .042, z - .006])
    }
    add(g, new T.SphereGeometry(.006, 8, 6), gilt, [at, up + high / 2 + .068, z - .006])
  }
  const lace = printed('acu-chest-lace', 512, 192, c => {
    c.strokeStyle = c.fillStyle = '#d9d0b8'
    c.fillRect(0, 0, 512, 10)
    c.lineWidth = 4
    for (let u = 0; u <= 512; u += 32) for (let v = 24; v < 130; v += 28) {
      const shift = (v - 24) % 56 ? 16 : 0
      c.beginPath(); c.arc(u + shift, v, 14, 0, 7); c.stroke()
      c.beginPath(); c.arc(u + shift, v, 3.5, 0, 7); c.fill()
    }
    // the scalloped border
    for (let u = 32; u < 512; u += 64) {
      for (const radius of [30, 20]) { c.beginPath(); c.arc(u, 138, radius, 0, Math.PI); c.stroke() }
      for (let k = 0; k <= 6; k++) { c.beginPath(); c.arc(u + Math.cos(k * Math.PI / 6) * 37, 138 + Math.sin(k * Math.PI / 6) * 37, 5, 0, 7); c.fill() }
    }
  }, .95)
  Object.assign(lace, { alphaTest: .3, side: T.DoubleSide })
  add(g, new T.PlaneGeometry(.5, .12), lace, [x + .02, floor + .81, north + .444])
}

// Above the set: a plank of flasks and tins, a calendar and a round basket on a nail.
function kitchenWall(g: T.Group, floor: number, { east, north }: AcupuncturistShell['home']) {
  const wood = flat('stock-wood', '#5a3c22', .75, 0, 2), z = north + 2.55
  slab(g, [.16, .025, .72], [east - .08, floor + 1.55, z], wood)
  for (const s of [-.3, .3]) slab(g, [.13, .02, .02], [east - .07, floor + 1.525, z + s], flat('acu-steel', '#77786f', .35, .8))
  // Vacuum flasks: a painted tin jacket with its flower, a pressed shoulder, the screwed cup on top and a handle.
  const tin = flat('acu-flask-tin', '#8d8b80', .3, .75)
  for (const [i, [body, bloom]] of ([['#8a2a1e', '#e9c46a'], ['#2f625e', '#e58c74'], ['#b7aa80', '#8f3a2c']] as const).entries()) {
    const at = z - .27 + i * .125, base = floor + 1.563, x = east - .09
    const jacket = printed('acu-flask-jacket-' + i, 512, 256, (c, r) => {
      c.fillStyle = body; c.fillRect(0, 0, 512, 256)
      for (const y of [14, 30, 222, 240]) { c.fillStyle = bloom; c.fillRect(0, y, 512, 5) }
      // the printed sprig faces the room (the far quarter of the wrap), with a second behind
      for (const u of [128, 384]) {
        c.strokeStyle = '#3d5a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(u - 30, 196); c.quadraticCurveTo(u - 4, 150, u + 12, 96); c.stroke()
        for (const [dx, dy, size] of [[14, 92, 30], [-24, 132, 22], [30, 158, 17]] as const) {
          c.fillStyle = bloom
          for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(u + dx + Math.cos(k * 1.047) * size * .55, dy + Math.sin(k * 1.047) * size * .55, size * .5, size * .3, k * 1.047, 0, 7); c.fill() }
          c.fillStyle = '#5a2a14'; c.beginPath(); c.arc(u + dx, dy, size * .22, 0, 7); c.fill()
        }
      }
      grime(c, r, 512, 256, .8)
    }, .34, .3)
    add(g, new T.CylinderGeometry(.05, .05, .185, 28, 1, true).rotateY(Math.PI), jacket, [x, base + .11, at])
    turned(g, [[0, 0], [.053, 0], [.054, .012], [.049, .018]], [x, base, at], tin)
    turned(g, [[.051, .2], [.052, .208], [.046, .222], [.03, .24], [.028, .252]], [x, base, at], tin)
    turned(g, [[.034, .25], [.033, .296], [.028, .3], [0, .3]], [x, base, at], flat('acu-flask-cup-' + i, body, .28, .3))
    add(g, new T.TorusGeometry(.058, .0065, 8, 24, Math.PI).rotateZ(Math.PI / 2), tin, [x - .047, base + .125, at])
  }
  jar(g, [east - .09, floor + 1.563, z + .14], .13, 4)
  slab(g, [.11, .09, .14], [east - .09, floor + 1.61, z + .28], flat('biscuit-tin', '#7d2a20', .4, .4), .01)
  calendar(g, [east - .012, floor + 1.99, z - .2])
  // A flat bamboo sieve hung by its loop: over-and-under weave inside a bound rim.
  const weave = printed('acu-sieve-weave', 256, 256, (c, r) => {
    c.fillStyle = '#4a3618'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      const across = (Math.floor(i / 2) + j) % 2 === 0, shade = 118 + Math.floor(r() * 52)
      c.fillStyle = `rgb(${shade + 40},${shade + 4},${Math.floor(shade * .52)})`
      c.fillRect(i * 16 + (across ? 0 : 2), j * 16 + (across ? 2 : 0), across ? 16 : 12, across ? 12 : 16)
    }
    grime(c, r, 256, 256, 1.4)
  }, .8)
  const rim = flat('stock-rattan', '#8a6c3c', .85, 0, 2), at: [number, number, number] = [east - .035, floor + 1.94, z + .24]
  add(g, new T.CircleGeometry(.135, 40).rotateY(-Math.PI / 2), weave, at)
  add(g, new T.TorusGeometry(.14, .013, 8, 44).rotateY(Math.PI / 2), rim, at)
  for (let k = 0; k < 22; k++) {
    const a = k / 22 * Math.PI * 2
    add(g, new T.TorusGeometry(.015, .0022, 5, 10).rotateX(-a), flat('acu-sieve-binding', '#4d3517', .9), [at[0], at[1] + Math.sin(a) * .14, at[2] + Math.cos(a) * .14])
  }
  add(g, new T.TorusGeometry(.02, .003, 6, 16).rotateY(Math.PI / 2), flat('acu-sieve-binding', '#4d3517', .9), [at[0], at[1] + .168, at[2]])
  // Years of frying: an amber film and soot fanned up the wall behind the stove, with spatters and a few runs.
  const grease = printed('acu-grease', 512, 512, (c, r) => {
    const blot = (x: number, y: number, size: number, ink: string) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, `rgba(${ink})`); fade.addColorStop(1, `rgba(${ink.replace(/[^,]+$/, '0')})`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 70; i++) { const up = r(); blot(256 + (r() - .5) * (170 + up * 150), 430 - up * 300, 40 + r() * 46, i % 4 ? '112,72,22,.34' : '34,24,14,.32') }
    for (let i = 0; i < 520; i++) {
      const x = 256 + (r() - .5) * 420 * r(), y = 470 - r() * r() * 380
      c.fillStyle = `rgba(92,56,18,${.18 + r() * .45})`; c.beginPath(); c.arc(x, y, .6 + r() * r() * 4, 0, 7); c.fill()
    }
    for (let i = 0; i < 11; i++) {
      const x = 130 + r() * 250, y = 180 + r() * 180, long = 30 + r() * 80
      c.fillStyle = 'rgba(104,66,22,.3)'; c.fillRect(x, y, 1.6 + r() * 1.6, long)
      c.beginPath(); c.arc(x + 1.5, y + long, 2.6, 0, 7); c.fill()
    }
  }, .42)
  Object.assign(grease, { transparent: true, depthWrite: false })
  add(g, new T.PlaneGeometry(.92, .9).rotateY(-Math.PI / 2), grease, [east - .006, floor + 1.22, north + 1.62])
}
