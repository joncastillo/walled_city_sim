import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box,random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { pendulumClock } from '../../../../components/household/pendulum-clock'
import { wallClock } from '../../../../components/household/wall-clock'

// Each helper dresses one part of the clock, radio and television stall, in the stall's own frame.
const steel = () => new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })

// Each set in for repair carries the customer's tag on a string.
export function radioTickets(g: T.Group) {
  const r = random(97)
  const spots: [number, number, number][] = [[2.46, .41, -4.89], [2.92, .41, -4.89], [3.38, .41, -4.89], [3.84, .41, -4.89], [4.3, .41, -4.89],
    [2.5, .63, -4.94], [3.38, .63, -4.94], [3.82, .63, -4.94], [2.48, .98, -4.96]]
  for (const [i, [x, y, z]] of spots.entries()) {
    wire(g, [[x + .05, y + .01, z - .02], [x + .06, y - .02, z + .006]], .001, '#c9b990')
    const slip = shelfTag(['\u9673\u5e2b\u5976', '\u963f\u5f37', '\u674e\u751f', '\u4e09\u6a13\u9ec3', '\u5df2\u4fee\u597d'][i % 5], ['$8', '$12', '$5'][i % 3], .062, i % 4 === 3 ? '#d9a09a' : '#e8dab2')
    slip.position.set(x + .06, y - .036, z + .008)
    slip.rotation.z = (r() - .5) * .3
    g.add(slip)
  }
}

// Clocks waiting on the wall above the bench, each stopped at its own time, with the owner's ticket on a string.
export function wallClocks(g: T.Group) {
  const z = -5.318
  const hang = (clock: T.Group, x: number, y: number) => {
    clock.position.set(x, y, z)
    g.add(clock)
  }
  const ticket = (x: number, y: number, name: string, price: string) => {
    wire(g, [[x, y + .04, z + .05], [x + .012, y - .012, z + .054]], .0008, '#c9b990')
    const slip = shelfTag(name, price, .056)
    slip.position.set(x + .014, y - .036, z + .055)
    slip.rotation.z = -.14
    g.add(slip)
  }
  hang(pendulumClock(1, [4, 37]), 2.42, 1.8)
  ticket(2.45, 1.45, '\u9673\u5e2b\u5976', '$18')
  hang(pendulumClock(2, [10, 8], '#5c2c1a'), 3.38, 1.77)
  hang(pendulumClock(3, [1, 52], '#8a5a2c'), 4.37, 1.82)
  ticket(4.34, 1.47, '\u674e\u751f', '$25')
  for (const [x, y, color, time] of [[2.9, 1.42, '#b4a26a', [7, 45]], [3.93, 1.43, '#2c4a3a', [11, 24]]] as const) {
    const small = wallClock('round', color, { stopped: [time[0], time[1]] })
    small.scale.setScalar(.72)
    hang(small, x, y)
  }
}

export type ShelvedSet = { piece: T.Group, model: number, row: number, slot: number }

// The measurements of each model the leads, dust and labels are laid to, by the model number of `crt`: walnut,
// colour, then the two portables. `grommet` is where the mains lead leaves the back, `edge` how far to the side
// it can run on the board clear of the plinth and feet, `top` the flat of the case (half width, back, front,
// height) and `glass` the bowed tube (centre x, y, z, width, height, bulge).
const fits = [
  { grommet: [-.129, .124, -.216], edge: .24, front: .156, top: [.225, -.165, .07, .409], glass: [-.052, .23, .1662, .352, .282, .0268] },
  { grommet: [-.12, .103, -.22], edge: .235, front: .153, top: [.165, -.165, .09, .36], glass: [0, .215, .1694, .333, .25, .023] },
  { grommet: [-.075, .102, -.161], edge: .158, front: .141, top: [.086, -.085, .05, .304], glass: [0, .19, .1574, .267, .2, .023] },
]
// Lacquer and plastic fade and yellow by the years and the window each set stood in.
const fades = ['#ffffff', '#d9cbae', '#b9b6b0', '#f1dfbd', '#a89e94']
const faded = new Map<string, T.Material>()

function fade(piece: T.Group, tone: string) {
  for (const part of piece.children) {
    if (!(part instanceof T.Mesh) || !(part.geometry instanceof RoundedBoxGeometry)) continue
    const from = part.material as T.MeshStandardMaterial, key = from.uuid + tone
    let made = faded.get(key)
    if (!made) {
      const copy = from.clone()
      copy.color.multiply(new T.Color(tone))
      faded.set(key, made = copy)
    }
    part.material = made
  }
}

// Grey fluff settled on a case top, with a hand print and the drag of something lifted off it.
let fluff: T.Material | undefined
function dust() {
  if (fluff) return fluff
  const r = random(419)
  const map = canvasMap(256, 192, c => {
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${i % 5 ? '184,174,152' : '62,54,42'},${.12 + r() * .4})`
      c.fillRect(r() * 256, r() * r() * 192, 1 + r() * 2, 1)
    }
    c.globalCompositeOperation = 'destination-out'
    c.lineCap = 'round'
    c.strokeStyle = 'rgba(0,0,0,.85)'
    c.lineWidth = 9
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(160 + i * 13, 192); c.quadraticCurveTo(150 + i * 14, 150, 156 + i * 16, 122 + Math.abs(i - 1.5) * 11); c.stroke() }
    c.lineWidth = 22
    c.beginPath(); c.moveTo(20, 140); c.lineTo(104, 62); c.stroke()
  })
  return fluff = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

// A torn strip of masking tape on the glass with the job written on it, lying to the bow of the tube.
const tapes = new Map<string, T.Material>()
function tape(text: string, [gx, gy, gz, w, h, bulge]: number[], left: number, lean: number) {
  let material = tapes.get(text)
  if (!material) {
    const r = random(text.charCodeAt(0) + text.length * 71)
    const map = canvasMap(192, 64, c => {
      c.fillStyle = '#cdb884'
      c.beginPath()
      c.moveTo(6, 4); c.lineTo(186, 6)
      for (let y = 6; y <= 60; y += 9) c.lineTo(182 + r() * 10, y)
      c.lineTo(8, 58)
      for (let y = 58; y >= 4; y -= 9) c.lineTo(r() * 10, y)
      c.fill()
      for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? '#fff2c830' : '#6a522430'; c.fillRect(10 + r() * 172, 6 + r() * 52, 1, 2 + r() * 7) }
      c.fillStyle = '#1c2038'
      c.textAlign = 'center'
      c.font = 'bold 36px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(text, 96, 45, 160)
    })
    tapes.set(text, material = new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .85 }))
  }
  const geometry = new T.PlaneGeometry(.082, .027, 10, 3).rotateZ(lean).translate(left * w * .22, h * .24, 0)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) * 2 / w, v = at.getY(i) * 2 / h
    at.setXYZ(i, gx + at.getX(i), gy + at.getY(i), gz + bulge * (1 - u * u) * (1 - v * v) + .0012)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

// What makes a shelf of sets a repairer's stock: each has faded to its own shade under its own dust, its mains
// lead hangs over the lip, small sets have their aerials left out, and job numbers and tickets mark them. Sets
// face +Z in their own frames; what meets the shelf is laid in the stall's frame, where the lip is at x 4.975.
export function shelfSets(g: T.Group, sets: ShelvedSet[]) {
  const r = random(6011), metal = steel()
  const flex = new T.MeshStandardMaterial({ color: '#1a1816', roughness: .55 })
  const brown = new T.MeshStandardMaterial({ color: '#4a2f22', roughness: .5 })
  const grey = new T.MeshStandardMaterial({ color: '#8d887b', roughness: .5 })
  const plug = new T.MeshStandardMaterial({ color: '#d9d2bd', roughness: .5 })
  // Clear of the angle iron and its bolt heads.
  const hang = 4.963
  for (const [i, { piece, model, row, slot }] of sets.entries()) {
    const small = model > 1, wide = small ? .36 : .53
    const fit = fits[Math.min(model, 2)]
    fade(piece, fades[(i * 3 + row) % fades.length])
    const shade = contactShadow(wide + .09, .4, .0015)
    piece.add(shade)
    const [halfTop, back, fore, height] = fit.top
    const film = new T.Mesh(new T.PlaneGeometry(halfTop * 2, fore - back).rotateX(-Math.PI / 2), dust())
    film.position.set(0, height + .0007, (back + fore) / 2)
    film.rotation.y = i % 2 ? Math.PI : 0
    piece.add(film)
    if (i % 3 !== 1) piece.add(tape(['\u9673 27', '\u7b49\u81bd', '\u674e 8', '\u5df2\u4fee', '\u5f37 15'][i % 5], fit.glass, i % 2 ? 1 : -1, (r() - .5) * .3))

    // Lead from the grommet down behind the case, along the board beside the plinth and over the lip.
    piece.updateMatrix()
    const board = piece.position.y
    const set = (x: number, y: number, z: number) => new T.Vector3(x, y, z).applyMatrix4(piece.matrix).toArray()
    const [gx, gy, gz] = fit.grommet
    const side = (row + slot) % 2 ? 1 : -1, edge = side * fit.edge
    const cord = [flex, brown, flex, grey, flex][i % 5]
    const run = set(edge, .0048, .1 + r() * .03)
    // Held off the angle-iron posts at each end of the shelves.
    const z = T.MathUtils.clamp(run[2] + (r() - .5) * .02, -5.2, -3.2)
    const path: [number, number, number][] = [set(gx, gy, gz), set(gx, gy * .5, gz - .012), set(gx + side * .025, .0048, gz - .01),
      set(edge, .0048, gz + .06), run, [4.992, board + .0055, z], [4.974, board + .0055, z], [hang, board - .006, z]]
    // The lowest shelf's leads reach the floor; some above are still coiled and tied as they came in.
    let end: [number, number, number]
    if (row === 0) {
      const out = 4.88 - r() * .06
      path.push([hang - .002, .022, z], [hang - .014, .0048, z + .008], [out, .0048, z + .03 * side])
      end = [out, .0048, z + .03 * side]
    } else if (i % 3 === 0) {
      const radius = .026 + r() * .006, middle = board - .045
      for (let k = 0; k <= 20; k++) {
        const a = k / 8 * Math.PI * 2
        path.push([hang - k * .0004, middle + Math.cos(a) * radius * 1.2, z + Math.sin(a) * radius * (1 + .08 * (k % 3))])
      }
      box(g, [hang - .004, middle + radius * 1.2, z], [.014, .011, .007], plug)
      end = [hang - .012, board - .09, z + radius + .012]
      path.push([hang - .012, board - .058, z + radius + .006], end)
    } else {
      const drop = .06 + r() * .05
      end = [hang, board - drop, z + (r() - .5) * .02]
      path.push([hang, board - drop * .55, z + (r() - .5) * .012], end)
    }
    wire(g, path, .0042, cord)
    const [px, py, pz] = end, body = (row + slot) % 3 ? flex : plug
    if (row === 0) {
      box(g, [px - .01, .0068, pz], [.022, .012, .017], body)
      for (const s of [-.0042, .0042]) box(g, [px - .0265, .0068, pz + s], [.011, .004, .0025], metal)
    } else {
      box(g, [px, py - .011, pz], [.012, .022, .017], body)
      for (const s of [-.0042, .0042]) box(g, [px, py - .027, pz + s], [.004, .011, .0025], metal)
    }
    if (small && slot % 2 === 0) {
      const lean = .11 + r() * .07
      for (const s of [-1, 1]) {
        rod(piece, [s * .018, .3, -.1], [s * (.018 + lean * .55), .37, -.11], .0038, metal, 8)
        rod(piece, [s * (.018 + lean * .55), .37, -.11], [s * (.018 + lean * 1.25), .43, -.12], .0024, metal, 6)
        rod(piece, [s * (.018 + lean * 1.25), .43, -.12], [s * (.018 + lean * 1.3), .434, -.121], .0055, metal, 8)
      }
    }
    if ((row * 3 + slot) % 2 === 0) {
      const x = -side * (wide * .28), from = set(x - .012, .032, fit.front), at = set(x, 0, .2)[2]
      wire(g, [from, [4.99, board + .005, at], [4.972, board + .005, at], [hang, board - .012, at], [hang, board - .024, at]], .0009, '#c9b990')
      const slip = shelfTag(['\u9673\u5e2b\u5976', '\u963f\u5f37', '\u674e\u751f', '\u4e09\u6a13\u9ec3', '\u7b49\u96f6\u4ef6'][(row + slot * 2) % 5], ['$25', '$40', '$18'][slot % 3], .072, slot % 3 === 2 ? '#d9a09a' : '#e8dab2')
      slip.position.set(hang - .002, board - .04, at)
      slip.rotation.set(0, -Math.PI / 2, (r() - .5) * .35)
      g.add(slip)
    }
  }
  // Angle-iron lips under each board, on end and middle bearers.
  const iron = new T.MeshStandardMaterial({ color: '#4c473d', roughness: .6, metalness: .55 })
  for (let row = 0; row < 5; row++) {
    const y = .06 + row * .5 - .015
    box(g, [4.978, y - .022, -4.2], [.006, .018, 2.14], iron)
    for (const z of [-5.26, -4.2, -3.14]) {
      box(g, [5.22, y - .022, z], [.47, .014, .022], iron)
      wire(g, [[5.44, y - .15, z], [5.08, y - .03, z]], .006, iron)
      for (const x of [4.976, 5.4]) rod(g, [x - .004, y - .022, z], [x, y - .022, z], .006, metal, 8)
    }
  }
}

export { flexHank } from './wire-coils'
