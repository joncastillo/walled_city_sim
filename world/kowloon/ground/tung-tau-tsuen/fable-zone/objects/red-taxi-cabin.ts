import * as T from 'three'
import { person } from '../../../../../../components/characters/people'
import { matte, metal, type Cell, type P3, type Parts } from './double-decker-bus-kit'
import { cells, sideUV, silverTop } from './red-taxi-paint'
import { COWL, DECK, topAt } from './red-taxi-shell'

// The glasshouse and what is inside it: silver roof and pillars, six panes, the seats with their white cotton
// covers, the dash with the meter and its flag, and the driver. Right-hand drive: the wheel is on the off side (-z).
export type Skins = { paint: T.Material, letters: T.Material, glass: T.Material }
const ROOF = 1.345, FRONT = -.4, BACK = 1.0, EDGE = .668, CHROME = '#cfd1ce', TRIM = '#2e2420', BLACK = '#121110'

// A straight bar of rectangular section between two points, for pillars and rails.
function beam(k: Parts, m: T.Material, a: P3, b: P3, wide: number, deep: number, o: { color?: string, uv?: typeof sideUV } = {}) {
  const from = new T.Vector3(...a), way = new T.Vector3(...b).sub(from), long = way.length()
  const g = new T.BoxGeometry(wide, long, deep).translate(0, long / 2, 0)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize()))
  k.add(g, m, { ...o, at: a })
}

// A pane of curved glass between four corners, given anticlockwise as seen from outside. It swells toward `out`:
// by `bow` at the middle of its width (less toward the top edge by `ease`) and by `roll` at the middle of its
// height, as toughened glass of the time did. Returns the points round its edge, corner to corner, for the frame.
function pane(k: Parts, glass: T.Material, corners: P3[], out: P3, bow: number, roll: number, cell: Cell, ease = 0, across = 8) {
  const [a, b, c, d] = corners.map(q => new T.Vector3(...q)), toward = new T.Vector3(...out), up = 4
  const at: number[] = [], uv: number[] = [], index: number[] = [], [u0, v0, u1, v1] = cell
  const p = new T.Vector3(), q = new T.Vector3()
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const u = i / across, v = j / up, s = u * 2 - 1, t = v * 2 - 1
    p.lerpVectors(a, b, u).lerp(q.lerpVectors(d, c, u), v).addScaledVector(toward, bow * (1 - s * s) * (1 - ease * v) + roll * (1 - t * t))
    at.push(p.x, p.y, p.z)
    uv.push(u0 + (u1 - u0) * u, v0 + (v1 - v0) * v)
  }
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) { const n = j * (across + 1) + i, o = n + across + 1; index.push(n, n + 1, o + 1, n, o + 1, o) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index); g.computeVertexNormals()
  k.add(g, glass)
  const point = (i: number, j: number): P3 => { const n = (j * (across + 1) + i) * 3; return [at[n], at[n + 1], at[n + 2]] }
  const edge: P3[] = []
  for (let i = 0; i < across; i++) edge.push(point(i, 0))
  for (let j = 0; j < up; j++) edge.push(point(across, j))
  for (let i = across; i > 0; i--) edge.push(point(i, up))
  for (let j = up; j >= 0; j--) edge.push(point(0, j))
  return edge
}

function glasshouse(k: Parts, sk: Skins) {
  // The roof skin: a shallow crown that rolls over to the gutters and dips a little to the two screens.
  const nx = 12, nz = 12, at: number[] = [], index: number[] = []
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const u = i / nx * 2 - 1, v = Math.sin((j / nz * 2 - 1) * Math.PI / 2)
    at.push((FRONT + BACK) / 2 + u * ((BACK - FRONT) / 2 + .03), ROOF + .042 * (1 - Math.abs(v) ** 2.6) ** .6 * (1 - .25 * u ** 4) - .006 * u ** 4, v * (EDGE + .012))
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; index.push(a, a + 1, b + 1, a, b + 1, b) }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals()
  k.add(g, sk.paint, { uv: silverTop })
  k.box(matte(), (FRONT + BACK) / 2, ROOF - .012, 0, BACK - FRONT + .04, .012, EDGE * 2, { color: '#8e8a7c' })
  for (const x of [FRONT - .01, BACK + .01]) k.box(sk.paint, x, ROOF - .012, 0, .05, .035, EDGE * 2 + .01, { uv: sideUV })
  const cowl = topAt(COWL) + .005, deck = topAt(DECK) + .005
  for (const s of [-1, 1]) {
    // Pillars: the screen pillar, the middle pillar and the broad rear quarter.
    beam(k, sk.paint, [COWL + .02, cowl - .01, s * .75], [FRONT, ROOF, s * (EDGE - .012)], .06, .05, { uv: sideUV })
    beam(k, sk.paint, [.12, cowl, s * .775], [.12, ROOF, s * (EDGE - .008)], .075, .04, { uv: sideUV })
    const quarter: P3[] = [[1.05, deck - .01, s * .775], [DECK + .03, deck - .01, s * .755], [BACK + .02, ROOF, s * (EDGE - .008)], [.93, ROOF, s * (EDGE - .004)]]
    if (s > 0) k.quad(sk.paint, quarter[0], quarter[1], quarter[2], quarter[3], { uv: sideUV })
    else k.quad(sk.paint, quarter[3], quarter[2], quarter[1], quarter[0], { uv: sideUV })
    const lined = quarter.map(([x, y, z]) => [x, y, z - s * .03] as P3)
    if (s > 0) k.quad(matte(), lined[3], lined[2], lined[1], lined[0], { color: '#8e8a7c' })
    else k.quad(matte(), lined[0], lined[1], lined[2], lined[3], { color: '#8e8a7c' })
    beam(k, sk.paint, [FRONT, ROOF - .022, s * (EDGE - .012)], [BACK, ROOF - .022, s * (EDGE - .012)], .06, .045, { uv: sideUV })
    k.rod(metal(), [FRONT - .03, ROOF + .002, s * (EDGE + .014)], [BACK + .03, ROOF + .002, s * (EDGE + .014)], .009, { color: CHROME, sides: 6 })
    // Door glass, each pane in a bright metal frame.
    const panes: P3[][] = [
      [[COWL + .09, cowl, s * .772], [.08, cowl, s * .78], [.08, ROOF - .05, s * (EDGE + .008)], [FRONT + .075, ROOF - .05, s * (EDGE + .006)]],
      [[.16, cowl, s * .78], [1.03, deck - .012, s * .776], [.905, ROOF - .05, s * (EDGE + .008)], [.16, ROOF - .05, s * (EDGE + .008)]],
    ]
    for (const corners of panes) {
      // Seen from outside the off side runs the other way round.
      const edge = pane(k, sk.glass, s > 0 ? corners : [corners[1], corners[0], corners[3], corners[2]], [0, 0, s], .003, .008, [s + 1.2, 0, s + 2, 1], 0, 4)
      for (let i = 1; i < edge.length; i++) k.rod(metal(), edge[i - 1], edge[i], .008, { color: CHROME, sides: 5, open: true })
    }
  }
  // The two screens in their rubbers, with a bright bead let into the rubber.
  const screens: P3[][] = [
    [[COWL + .015, cowl, -.72], [COWL + .015, cowl, .72], [FRONT - .01, ROOF - .015, EDGE - .04], [FRONT - .01, ROOF - .015, -EDGE + .04]],
    [[DECK + .015, deck, .715], [DECK + .015, deck, -.715], [BACK + .02, ROOF - .015, -EDGE + .04], [BACK + .02, ROOF - .015, EDGE - .04]],
  ]
  screens.forEach((corners, rear) => {
    // Both screens are bowed in plan, most at the foot.
    const edge = pane(k, sk.glass, corners, [rear ? 1 : -1, 0, 0], .03, .004, [.2, 0, 1.5, 1], .5)
    for (let i = 1; i < edge.length; i++) {
      const p = edge[i - 1], q = edge[i]
      k.rod(matte(), p, q, .014, { color: BLACK, sides: 6, open: true })
      k.rod(metal(), [p[0], p[1] + .008, p[2]], [q[0], q[1] + .008, q[2]], .006, { color: CHROME, sides: 5, open: true })
    }
  })
}

// Everything inside is coloured as it looks in the shade of the roof: little light reaches below the window line.
const SHADE = .62
const shaded = (color: string) => '#' + new T.Color(color).multiplyScalar(SHADE).getHexString()

function fittings(real: Parts, sk: Skins) {
  // The same collector, with every tint taken down to the cabin's shade.
  const dim = <O extends { color?: string }>(o?: O) => ({ ...o, color: shaded(o?.color ?? '#ffffff') }) as O & { color: string }
  const k = {
    ...real,
    box: (m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, o?: Parameters<Parts['box']>[7]) => real.box(m, x, y, z, w, h, d, dim(o)),
    rod: (m: T.Material, a: P3, b: P3, r: number, o?: Parameters<Parts['rod']>[4]) => real.rod(m, a, b, r, dim(o)),
    card: (m: T.Material, w: number, h: number, o?: Parameters<Parts['card']>[3]) => real.card(m, w, h, dim(o)),
    add: (g: T.BufferGeometry, m: T.Material, o?: Parameters<Parts['add']>[2]) => real.add(g, m, dim(o)),
  }
  const m = matte(), toward: P3 = [0, Math.PI / 2, 0], ahead: P3 = [0, -Math.PI / 2, 0]
  // Floor, door trims, bulkheads and the shelf under the rear screen.
  k.box(m, .25, .27, 0, 2.4, .06, 1.5, { color: '#1f1b18' })
  for (const s of [-1, 1]) {
    k.box(m, .25, .61, s * .752, 2.4, .62, .02, { color: TRIM })
    k.box(m, .25, .9, s * .74, 2.4, .05, .04, { color: '#221a17', round: .015 })
    k.box(metal(), -.3, .7, s * .738, .1, .02, .012, { color: CHROME }); k.box(metal(), .75, .7, s * .738, .1, .02, .012, { color: CHROME })
  }
  k.box(m, COWL + .03, .59, 0, .02, .6, 1.46, { color: BLACK })
  k.box(m, DECK - .01, .59, 0, .02, .6, 1.46, { color: BLACK })
  k.box(m, 1.37, .93, 0, .26, .02, 1.42, { color: '#3a332d' })
  k.box(sk.letters, 1.38, .98, .22, .12, .08, .23, { cell: cells.tissues, turn: [0, .3, 0] })
  k.card(sk.letters, .17, .09, { at: [1.335, 1.06, -.38], turn: toward, cell: cells.sticker })
  // The dash, its dials, the wheel on its column, the mirror and the visors.
  k.box(m, -.8, .8, 0, .32, .26, 1.48, { color: '#1e1917', round: .06 })
  k.box(m, -.86, .925, 0, .22, .02, 1.46, { color: '#191513' })
  k.box(m, -.7, .93, -.36, .16, .09, .36, { color: '#1e1917', round: .03 })
  k.card(sk.letters, .3, .1, { at: [-.616, .925, -.36], turn: toward, cell: cells.dials })
  k.add(new T.TorusGeometry(.185, .014, 8, 28).rotateY(Math.PI / 2), m, { turn: [0, 0, .42], at: [-.5, .97, -.36], color: BLACK })
  k.rod(m, [-.68, .89, -.36], [-.5, .97, -.36], .022, { color: BLACK })
  k.box(m, -.5, .97, -.36, .03, .05, .34, { color: BLACK, turn: [0, 0, .42] })
  k.box(m, -.47, 1.27, 0, .025, .055, .22, { color: BLACK, round: .01 })
  k.box(metal(), -.455, 1.27, 0, .004, .045, .2, { color: '#cdd2d2' })
  for (const z of [-.33, .33]) k.box(m, -.43, 1.315, z, .13, .012, .34, { color: '#7d7a6e' })
  // The meter on the dash, its flag up for hire and showing through the screen, and the driver's card.
  k.box(m, -.8, .99, .16, .09, .11, .15, { color: '#1b1b1c', round: .012 })
  k.card(sk.letters, .15, .11, { at: [-.752, .99, .16], turn: toward, cell: cells.meter })
  k.rod(metal(), [-.83, 1.02, .26], [-.83, 1.1, .3], .006, { color: CHROME, sides: 5 })
  k.card(sk.letters, .12, .12, { at: [-.834, 1.11, .32], turn: ahead, cell: cells.flag })
  k.card(sk.letters, .12, .12, { at: [-.826, 1.11, .32], turn: toward, cell: cells.flag })
  k.card(sk.letters, .1, .073, { at: [-.636, .87, .46], turn: toward, cell: cells.card })
  k.card(sk.letters, .06, .06, { at: [-.86, 1.0, .62], turn: ahead, cell: cells.disc })
  // Seats in brown vinyl. Every taxi dressed the tops of the backs in white cotton.
  for (const z of [-.37, .37]) {
    k.box(m, .02, .5, z, .5, .14, .52, { color: TRIM, round: .05, smooth: 2 })
    k.box(m, .32, .82, z, .13, .56, .52, { color: TRIM, round: .05, smooth: 2, turn: [0, 0, -.2] })
    k.box(sk.letters, .365, .97, z, .14, .3, .53, { cell: cells.cover, round: .05, turn: [0, 0, -.2] })
    k.box(m, .45, 1.2, z, .09, .16, .26, { color: TRIM, round: .04 })
  }
  k.box(m, .9, .48, 0, .54, .16, 1.4, { color: TRIM, round: .06, smooth: 2 })
  k.box(m, 1.2, .8, 0, .15, .56, 1.4, { color: TRIM, round: .06, smooth: 2, turn: [0, 0, -.27] })
  k.box(sk.letters, 1.262, .97, 0, .16, .27, 1.41, { cell: cells.cover, round: .06, turn: [0, 0, -.27] })
}

// The driver, one hand on the wheel and one on his knee. Left out if the cast has not been loaded.
function driver(car: T.Group) {
  try {
    const man = person('porter', { top: '#dcdcd4', bottom: '#30323a', rolled: true }), holder = new T.Group(), { bones } = man
    holder.position.set(.14, .2, -.37)
    holder.rotation.y = Math.PI / 2
    holder.add(man.model)
    bones.hips.position.y -= .6
    for (const side of ['L', 'R'] as const) { bones[`hip${side}`].rotation.x = 1.75; bones[`knee${side}`].rotation.x = -.8; bones[`ankle${side}`].rotation.x = .35 }
    bones.torso.rotation.x = .1
    bones.head.rotation.y = .25
    car.add(holder)
    car.userData.settle = () => {
      holder.updateMatrixWorld(true)
      const spot = (x: number, y: number, z: number) => holder.localToWorld(new T.Vector3(x, y, z))
      man.reach('R', spot(.16, .83, -.66)); man.reach('L', spot(-.17, .81, -.66))
      man.close('L', .7); man.close('R', .7)
      man.update(0, .5)
    }
  } catch { /* no cast, no driver */ }
}

export function cabin(k: Parts, sk: Skins) {
  glasshouse(k, sk)
  fittings(k, sk)
  return driver
}
