import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { collector, matte, metal, type P3, type Parts } from './double-decker-bus-kit'
import { H, HALF, axles } from './double-decker-bus-paint'
import { FIGURES, riders, type Rider } from './double-decker-bus-riders'

// What shows through the windows: two floors, the stair, the cab, rows of vinyl benches and the people on them.
// The saloons get no daylight of their own in the game, so every colour here is mixed darker than it would be outside.
export const FLOOR1 = .62, FLOOR2 = 2.46, CAB = .82
const LINING = '#7a765f', DECK = '#2f2e2a', CEILING = '#a39c80', VINYL = '#24483a', TUBE = '#9a9b94'

// One bench for two, facing -x, standing on the floor at its origin. Kept to a few hundred triangles: there are
// more than forty of them.
function bench() {
  const k = collector(), m = matte()
  k.box(m, -.02, .43, 0, .42, .1, .88, { color: VINYL, round: .035 })
  k.box(m, .2, .74, 0, .07, .52, .88, { color: VINYL, round: .03, turn: [0, 0, -.1] })
  k.box(m, .236, .74, 0, .012, .44, .84, { color: '#4d4b40', turn: [0, 0, -.1] })
  for (const z of [-.36, .36]) k.box(m, -.02, .19, z, .04, .38, .04, { color: '#55564f' })
  k.rod(metal(), [.25, 1.02, -.42], [.25, 1.02, .42], .014, { color: TUBE, sides: 5, open: true })
  for (const z of [-.42, .42]) k.rod(metal(), [.23, .8, z], [.25, 1.02, z], .014, { color: TUBE, sides: 5, open: true })
  return k.done('bench').children.map(c => c as T.Mesh)
}

// Where the benches stand: [x, floor, z].
function layout() {
  const seats: [number, number, number][] = []
  for (const x of [-1.5, -.74, .02, .78, 1.54, 2.3]) seats.push([x, FLOOR1, -.74])
  for (const x of [-2.6, -1.84, -1.2, .95, 1.7, 2.45]) seats.push([x, FLOOR1, .74])
  for (const z of [-.47, .47]) seats.push([2.98, FLOOR1, z], [4.3, FLOOR2, z])
  for (let i = 0; i < 10; i++) {
    const x = -3.95 + i * .8
    seats.push([x, FLOOR2, .74])
    // The stair comes up through the off side behind the cab.
    if (i !== 1 && i !== 2) seats.push([x, FLOOR2, -.74])
  }
  return seats
}

function instanced(source: T.Mesh, places: T.Matrix4[]) {
  const mesh = new T.InstancedMesh(source.geometry, source.material, places.length)
  places.forEach((m, i) => mesh.setMatrixAt(i, m))
  return mesh
}

export function inside(k: Parts): T.Object3D[] {
  const m = matte()
  // Floors, ceilings, the engine bulkhead and the lining under the windows.
  // The lower floor: one strip down the middle and side strips that stop at the wheel boxes, so that no floor
  // cuts across a wheel.
  k.box(m, -.7, FLOOR1 - .03, 0, 8.0, .06, 1.34, { color: DECK })
  const gaps = [-4.7, ...axles.flatMap(x => [x - .68, x + .68]), 3.3]
  for (let i = 0; i < gaps.length; i += 2) for (const s of [-1, 1])
    k.box(m, (gaps[i] + gaps[i + 1]) / 2, FLOOR1 - .03, s * .935, gaps[i + 1] - gaps[i], .06, .53, { color: DECK })
  k.box(m, 3.3, 1.5, 0, .05, 1.74, 2.4, { color: LINING })
  k.box(m, 4.0, 1.9, 0, 1.4, .05, 2.4, { color: '#3d3b33' })
  k.box(m, 0, FLOOR2 - .075, 0, 9.44, .05, 2.42, { color: CEILING })
  k.box(m, 0, FLOOR2 - .025, 0, 9.44, .05, 2.42, { color: DECK })
  k.box(m, 0, H.cant - .03, 0, 9.44, .03, 2.42, { color: CEILING })
  for (const s of [-1, 1]) {
    // Downstairs the lining stops at the wheel boxes, which stand up out of the floor. A box has no outer face,
    // so that from the road the dark liner shows through the wheel opening and not the saloon.
    const stops = [-4.7, ...axles.flatMap(x => [x - .68, x + .68]), 3.3]
    for (let i = 0; i < stops.length; i += 2)
      k.box(m, (stops[i] + stops[i + 1]) / 2, (FLOOR1 + H.sill1) / 2, s * (HALF - .05), stops[i + 1] - stops[i], H.sill1 - FLOOR1, .012, { color: LINING })
    for (const x of axles) {
      const z0 = s * (HALF - .045), z1 = s * (HALF - .58), y0 = FLOOR1, y1 = 1.2, a = x - .68, b = x + .68, q = { color: '#57554a' }
      const face = (p: P3, q2: P3, r: P3, t: P3) => s > 0 ? k.quad(m, p, q2, r, t, q) : k.quad(m, t, r, q2, p, q)
      face([a, y1, z1], [b, y1, z1], [b, y1, z0], [a, y1, z0])
      face([b, y0, z1], [a, y0, z1], [a, y1, z1], [b, y1, z1])
      face([a, y0, z1], [a, y0, z0], [a, y1, z0], [a, y1, z1])
      face([b, y0, z0], [b, y0, z1], [b, y1, z1], [b, y1, z0])
      k.box(m, x, .78, s * (HALF - .57), 1.3, .84, .012, { color: '#0e0e0d' })
    }
    k.box(m, 0, (FLOOR2 + H.sill2) / 2, s * (HALF - .05), 9.3, H.sill2 - FLOOR2, .012, { color: LINING })
    // Ceiling grab rails downstairs.
    k.rod(metal(), [-3.1, 2.16, s * .36], [3.1, 2.16, s * .36], .016, { color: TUBE })
    for (const x of [-3.1, -1, 1.1, 3.1]) k.rod(metal(), [x, 2.16, s * .36], [x, 2.34, s * .36], .012, { color: TUBE })
  }
  // The underframe, seen below the skirt and through the wheel openings.
  k.box(m, 0, .47, 0, 9.0, .26, 1.24, { color: '#121211' })
  for (const x of [-2.6, 2.52]) k.rod(m, [x, .52, -1.0], [x, .52, 1.0], .09, { color: '#1a1917', sides: 10 })
  // The stair on the off side: seven treads climbing toward the back inside a panelled well.
  // Over the front wheel the outer part of a tread starts above the wheel liner, so that no stair shows through
  // the wheel opening from the road.
  for (let i = 0; i < 7; i++) {
    const x = -3.5 + i * .21, top = FLOOR1 + (i + 1) * .26, color = i % 2 ? '#3a3934' : '#33322d'
    const foot = Math.abs(x - axles[0]) < .7 ? 1.16 : FLOOR1
    k.box(m, x, (FLOOR1 + top) / 2, -.585, .22, top - FLOOR1, .17, { color })
    if (top > foot + .01) k.box(m, x, (foot + top) / 2, -.925, .22, top - foot, .51, { color })
  }
  k.box(m, -2.9, 1.2, -.48, 1.5, 1.16, .03, { color: LINING })
  k.rod(metal(), [-3.6, 1.5, -.46], [-2.2, 2.3, -.46], .016, { color: TUBE })
  // The cab: a raised floor, the seat, the wheel on its column, the dash and the screen behind the driver.
  k.box(m, -4.24, (FLOOR1 + CAB) / 2, -.74, 1.0, CAB - FLOOR1, .9, { color: DECK })
  k.box(m, -3.95, CAB + .41, -.74, .44, .1, .46, { color: '#1f1e1c', round: .04 })
  k.box(m, -3.74, CAB + .78, -.74, .08, .66, .46, { color: '#1f1e1c', round: .035 })
  k.box(m, -3.95, CAB + .18, -.74, .1, .36, .1, { color: '#3b3b37' })
  k.box(m, -4.62, 1.26, -.74, .24, .3, .92, { color: '#191817', round: .04 })
  k.rod(m, [-4.62, 1.3, -.74], [-4.4, 1.57, -.74], .025, { color: '#191817' })
  k.add(new T.TorusGeometry(.235, .017, 8, 30).rotateX(Math.PI / 2), m, { turn: [0, 0, -.42], at: [-4.39, 1.58, -.74], color: '#141312' })
  for (let i = 0; i < 3; i++) k.rod(m, [-4.39, 1.58, -.74], [-4.39 + Math.cos(i * 2.094 + .5) * .21 * .9, 1.58 + Math.cos(i * 2.094 + .5) * .09, -.74 + Math.sin(i * 2.094 + .5) * .23], .012, { color: '#141312', sides: 5 })
  k.box(m, -3.66, 1.42, -.78, .03, 1.2, .86, { color: LINING })
  // The fare box at the entrance and poles at both doors.
  k.box(metal(), -4.3, 1.22, -.08, .26, .34, .24, { color: '#77787a', round: .02 })
  k.box(m, -4.3, .86, -.08, .1, .48, .1, { color: '#3b3b37' })
  for (const [x, z] of [[-3.28, .62], [-.66, .95], [.58, .95], [-3.3, -.42]]) k.rod(metal(), [x, FLOOR1, z], [x, FLOOR2 - .1, z], .017, { color: TUBE })
  // Entrance steps behind both doors.
  for (const x of [-3.88, -.04]) k.box(m, x, .5, .94, 1.1, .2, .46, { color: '#383732' })

  // Benches and passengers. Who sits where is drawn from a fixed seed; the front seats upstairs are always taken.
  const r = random(1989), seats = layout(), turnTo = new T.Object3D()
  // Benches over a wheel box stand on it, a step higher than the rest.
  const lift = (x: number, y: number) => y === FLOOR1 && axles.some(a => Math.abs(x - a) < .9) ? .2 : 0
  const benches = seats.map(([x, y, z]) => new T.Matrix4().makeTranslation(x, y + lift(x, y), z))
  const seated: Rider[] = []
  // No two neighbours are the same figure.
  let figure = 0
  const cloth = ['#d9d6cc', '#c9cdd3', '#7f95ad', '#2e3440', '#8c3a30', '#c7b98f', '#4f6b52', '#b9a3a8', '#e3dfd2', '#5a5148', '#33506b']
  for (const [x, y, z] of seats) for (const side of [-1, 1]) {
    const window = side * Math.sign(z) > 0, front = y === FLOOR2 && x < -3.9
    if (r() > (front ? .95 : window ? .62 : .26)) continue
    turnTo.position.set(x + .03 + (r() - .5) * .03, y + .48 + lift(x, y), z + side * .21)
    // The figures already look ahead, aside or down; each is turned a little more, and some lean to the window.
    turnTo.rotation.set((r() - .5) * .08, (r() - .5) * .4 + (window && r() < .4 ? -Math.sign(z) * .45 : 0), (r() - .5) * .08)
    turnTo.scale.setScalar(.94 + r() * .1)
    turnTo.updateMatrix()
    // Shirts and faces are mixed darker than outdoors, as the rest of the saloon is.
    figure = (figure + 1 + Math.floor(r() * (FIGURES.length - 1))) % FIGURES.length
    seated.push({ figure, place: turnTo.matrix.clone(),
      shirt: new T.Color(cloth[Math.floor(r() * cloth.length)]).multiplyScalar(.8), shade: .62 + r() * .2 })
  }
  return [...bench().map(b => instanced(b, benches)), riders(seated)]
}
