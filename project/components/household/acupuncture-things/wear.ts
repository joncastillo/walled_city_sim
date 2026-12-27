// What years of use leave where the acupuncturist's bunks and table meet the floor and the wall: rust rings under
// steel feet, drag marks from the folding table, lint the broom misses under a bed and the greasy rub of a sleeper
// against the paint. All are thin see-through sheets in the piece's own frame (metres, feet on y 0, back to -Z),
// kept out of the light bake. No photo shows this home: each mark follows from how the piece is used.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const films = new Map<string, T.MeshStandardMaterial>()
function film(key: string, w: number, h: number, roughness: number, draw: Draw) {
  if (!films.has(key)) {
    const r = random(key.length * 131 + w)
    const map = canvasMap(w, h, c => draw(c, r))
    map.wrapS = map.wrapT = T.ClampToEdgeWrapping
    const lifted = { polygonOffset: true, polygonOffsetFactor: -3 }
    films.set(key, new T.MeshStandardMaterial({ map, roughness, transparent: true, depthWrite: false, ...lifted }))
  }
  return films.get(key)!
}
function lay(g: T.Object3D, shape: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(shape, finish)
  mesh.position.set(x, y, z)
  mesh.userData.excludeFromBake = true
  g.add(mesh)
  return mesh
}
const blot = (c: CanvasRenderingContext2D, x: number, y: number, size: number, ink: string, alpha: number) => {
  const fade = c.createRadialGradient(x, y, 0, x, y, size)
  fade.addColorStop(0, `rgba(${ink},${alpha})`)
  fade.addColorStop(1, `rgba(${ink},0)`)
  c.fillStyle = fade
  c.fillRect(x - size, y - size, size * 2, size * 2)
}

// Mop water stands round a steel foot and dries brown: a ragged ring at the tube's edge, a paler bloom beyond.
const rustRing = () => film('acu-foot-rust', 128, 128, .9, (c, r) => {
  for (let i = 0; i < 26; i++) blot(c, 64 + (r() - .5) * 44, 64 + (r() - .5) * 44, 10 + r() * 16, '104,58,22', .1 + r() * .1)
  for (let i = 0; i < 90; i++) {
    const a = r() * 7, reach = 20 + r() * r() * 16
    c.fillStyle = `rgba(${i % 3 ? '84,40,14' : '48,26,12'},${.25 + r() * .4})`
    c.beginPath(); c.ellipse(64 + Math.cos(a) * reach, 64 + Math.sin(a) * reach, 1 + r() * 3.5, .8 + r() * 2, a, 0, 7); c.fill()
  }
})

// Black rubber dragged over tile: short dark streaks, all one way, some broken where the foot skipped.
const dragMark = () => film('acu-foot-drag', 256, 64, .6, (c, r) => {
  for (let i = 0; i < 14; i++) {
    const y = 14 + r() * 36, from = r() * 90, long = 60 + r() * 150
    c.strokeStyle = `rgba(22,19,16,${.1 + r() * .22})`
    c.lineWidth = 1 + r() * 4
    c.setLineDash(i % 3 ? [] : [18 + r() * 30, 6 + r() * 14])
    c.beginPath()
    c.moveTo(from, y)
    c.quadraticCurveTo(from + long / 2, y + (r() - .5) * 10, Math.min(250, from + long), y + (r() - .5) * 6)
    c.stroke()
  }
})

// Lint, hair and grit gather against the wall under a bed, thinning toward the open side (the bottom of the picture).
const lint = () => film('acu-bed-lint', 512, 128, 1, (c, r) => {
  for (let i = 0; i < 40; i++) {
    const y = r() * r() * 100
    blot(c, 20 + r() * 472, y, 16 + r() * 30, '150,142,126', .05 + .1 * (1 - y / 100))
  }
  for (let i = 0; i < 700; i++) {
    const x = 6 + r() * 500, y = r() * r() * 118
    c.fillStyle = `rgba(${i % 4 ? '176,168,150' : '52,44,36'},${(.2 + r() * .4) * (1 - y / 128)})`
    c.fillRect(x, y, 1 + r() * 2, 1 + r() * 1.5)
  }
  c.lineWidth = .8
  for (let i = 0; i < 46; i++) {
    const x = 10 + r() * 490, y = r() * r() * 90, a = r() * 7, long = 5 + r() * 12
    c.strokeStyle = `rgba(40,34,28,${.25 + r() * .3})`
    c.beginPath()
    c.moveTo(x, y)
    const far = long * 1.6
    c.quadraticCurveTo(x + Math.cos(a) * long, y + Math.sin(a + 1) * long, x + Math.cos(a + .8) * far, y + Math.sin(a + .8) * far)
    c.stroke()
  }
})

// Hair oil and shoulders darken the paint beside a pillow (the left of the picture); bedding dulls a band along
// the mattress line (the bottom), and the frame has knocked a few hard scuffs into it.
const sleeperRub = () => film('acu-bed-rub', 512, 192, .42, (c, r) => {
  for (let i = 0; i < 60; i++) blot(c, 40 + r() * r() * 260, 178 - r() * r() * 150, 26 + r() * 40, '70,50,28', .05 + r() * .06)
  for (let i = 0; i < 70; i++) blot(c, 20 + r() * 472, 186 - r() * r() * 46, 14 + r() * 26, '58,44,28', .04 + r() * .05)
  for (let i = 0; i < 9; i++) {
    const x = 30 + r() * 420, y = 120 + r() * 60
    c.strokeStyle = `rgba(34,28,22,${.12 + r() * .2})`
    c.lineWidth = .8 + r() * 1.6
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + r() * 46, y + (r() - .5) * 5); c.stroke()
  }
})

/** Rust rings on the floor under steel feet at [x, z]. */
export function footRust(g: T.Object3D, feet: [number, number][], size = .13) {
  const ring = () => new T.PlaneGeometry(size, size).rotateX(-Math.PI / 2)
  for (const [i, [x, z]] of feet.entries()) lay(g, ring().rotateY(i * 2.1), rustRing(), x, .009, z)
}

/** Marks where rubber feet at [x, z] have been dragged, each `long` metres toward +Z, the way the table is pulled out. */
export function footDrag(g: T.Object3D, feet: [number, number][], long = .3) {
  for (const [i, [x, z]] of feet.entries()) {
    const streak = new T.PlaneGeometry(long, .07).rotateX(-Math.PI / 2).rotateY(Math.PI / 2 + (i % 2 ? .12 : -.08))
    lay(g, streak, dragMark(), x + (i % 2 ? .008 : -.006), .0085, z + long * .32)
  }
}

/** Lint on the floor under a bed `wide` across, from the wall (`back`, a z) out `deep` metres. */
export function bedLint(g: T.Object3D, wide: number, back: number, deep = .34) {
  lay(g, new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), lint(), 0, .008, back + deep / 2)
}

/** The rub on the wall behind a berth: from x `head` (the pillow end, the lower x) to `foot`, `tall` metres up from
 *  `y`, on the wall face at z `wall`. */
export function wallRub(g: T.Object3D, head: number, foot: number, y: number, tall: number, wall: number) {
  lay(g, new T.PlaneGeometry(foot - head, tall), sleeperRub(), (head + foot) / 2, y + tall / 2, wall + .008)
}
