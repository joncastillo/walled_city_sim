import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, canvasMap, random, place, glass } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { art } from './art'
import { enamel } from './tobacco-freezer'
import { iceBars } from './tobacco-sweets'

// The counter and the sloped-lid chest before it. P15 gives the Mountain Cream name, the glass lid and the order
// of the goods; the enamel, board, wear and packets are inferred.
const finishes = () => {
  const map = enamel(417)
  return {
    skin: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .4, metalness: .12 }),
    alu: new T.MeshStandardMaterial({ color: '#9a9c96', metalness: .75, roughness: .4 }),
    black: new T.MeshStandardMaterial({ color: '#191a18', roughness: .55 }),
  }
}
const rounded = (g: T.Object3D, size: [number, number, number], at: [number, number, number], material: T.Material, radius: number) =>
  place(g, new T.Mesh(new RoundedBoxGeometry(...size, 3, radius), material), ...at)

// The name plate's cream enamel: browned toward the edges, chipped there and rusted round the two screws.
function plateEnamel() {
  const map = canvasMap(512, 120, c => {
    const r = random(212)
    c.fillStyle = '#d4ccb0'
    c.fillRect(0, 0, 512, 120)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#5a42201c' : '#f4efdc20'
      c.fillRect(r() * 512, r() * 120, 1 + r() * 9, 1 + r() * 4)
    }
    // Screws sit 1 cm in from each end; their rust weeps downward.
    for (const x of [11, 501]) {
      const run = c.createLinearGradient(0, 60, 0, 118)
      run.addColorStop(0, '#6a341499')
      run.addColorStop(1, '#6a341400')
      c.fillStyle = run
      c.fillRect(x - 3, 60, 6, 58)
      c.fillStyle = '#6a3414aa'
      c.beginPath(); c.arc(x, 60, 10, 0, 7); c.fill()
    }
    for (let i = 0; i < 60; i++) {
      const along = r() * 512, x = i % 4 ? along : (i % 8 ? 2 : 510), y = i % 4 ? (i % 2 ? 1 : 119) : r() * 120
      for (const [size, colour] of [[1, '#7a4a2288'], [.55, '#2e1a0e']] as const) {
        c.fillStyle = colour
        c.beginPath(); c.ellipse(x, y, size * (2 + (i % 5) * 1.6), size * (1.5 + (i % 3) * 1.4), i, 0, 7); c.fill()
      }
    }
    c.strokeStyle = '#4a3a2250'
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 120
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 40, y + (r() - .5) * 9); c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .4, roughness: .4, metalness: .08 })
}

// An ice cream chest with a plank across it. Origin on the floor under the middle; the board finishes .77 up.
export function boardCounter() {
  const g = new T.Group(), { skin, alu, black } = finishes(), r = random(52)
  rounded(g, [.98, .69, .42], [0, .38, 0], skin, .03)
  // Gasket line of the chest lid, then two battens carrying the board.
  box(g, [0, .729, 0], [.982, .008, .422], black)
  for (const x of [-.36, .36]) box(g, [x, .74, 0], [.05, .014, .44], reclaimed(1))
  const plank = reclaimed(2).clone()
  plank.color.multiplyScalar(1.15)
  rounded(g, [1.02, .023, .46], [0, .7585, 0], plank, .006)
  // The painted name sits on a cream plate screwed to the front.
  box(g, [-.19, .66, .212], [.45, .105, .004], plateEnamel())
  // The redraw keeps the photograph's dim light, so the plate is lifted to read as paint.
  const name = art('mountain-cream', .4, .08)
  name.material = (name.material as T.MeshStandardMaterial).clone()
  ;(name.material as T.MeshStandardMaterial).color.setScalar(2.4)
  place(g, name, -.19, .66, .2145)
  for (const x of [-.405, .025]) rod(g, [x, .66, .212], [x, .66, .218], .006, alu, 8)
  // Chrome kick strip, a chest handle and black feet.
  box(g, [0, .085, .212], [.95, .03, .004], alu)
  rod(g, [.2, .6, .23], [.36, .6, .23], .009, alu, 10)
  for (const x of [.205, .355]) rod(g, [x, .6, .208], [x, .6, .23], .007, alu, 8)
  for (const x of [-.44, .44]) for (const z of [-.17, .17]) rod(g, [x, 0, z], [x, .04, z], .025, black, 10)
  // The nailed board ends, and their heads.
  for (const x of [-.47, .47]) for (const z of [-.16, .16]) rod(g, [x + (r() - .5) * .02, .769, z], [x, .7715, z], .004, '#4a4038', 8)
  return g
}

// The front chest: its top slopes to the lane under a sliding glass lid. Origin on the floor under the middle of the lid.
export function slopedChest() {
  const g = new T.Group(), { skin, alu, black } = finishes()
  const W = .93, D = .32, high = .6, low = .54, well = .1
  // Ends and walls follow the slope; the floor of the well is closed below them.
  const slope = (z: number) => low + (high - low) * (D / 2 - z) / D
  const end = new T.Shape([[-D / 2, low - well], [D / 2, low - well], [D / 2, low], [-D / 2, high]].map(([z, y]) => new T.Vector2(z, y)))
  const cheek = new T.ExtrudeGeometry(end, { depth: .028, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 }).rotateY(-Math.PI / 2)
  const uv = cheek.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.4 + .5, uv.getY(i) * 1.6)
  for (const x of [-W / 2 + .032, W / 2 - .004]) place(g, new T.Mesh(cheek, skin), x, 0, 0)
  rounded(g, [W, low - well - .03, D + .008], [0, (low - well + .03) / 2, 0], skin, .025)
  rounded(g, [W - .05, well, .028], [0, low - well / 2, D / 2 - .014], skin, .008)
  rounded(g, [W - .05, high - low + well, .028], [0, (high + low - well) / 2, -D / 2 + .014], skin, .008)
  const liner = new T.MeshStandardMaterial({ color: '#9aa6a6', roughness: .6 })
  box(g, [0, low - well + .003, 0], [W - .075, .004, D - .06], liner)
  g.add(iceBars(low - well + .0055))
  const lid = place(g, new T.Group(), 0, (high + low) / 2 + .006, 0)
  lid.rotation.x = Math.atan((high - low) / D)
  const deep = Math.hypot(D, high - low) + .012
  for (const z of [-deep / 2 + .014, deep / 2 - .014]) rounded(lid, [W + .012, .016, .028], [0, 0, z], alu, .006)
  for (const x of [-W / 2 + .012, W / 2 - .012]) rounded(lid, [.026, .016, deep], [x, 0, 0], alu, .006)
  for (const [x, y] of [[-.226, .002], [.226, .007]]) {
    box(lid, [x, y, 0], [.45, .004, deep - .05], glass())
    for (const e of [-.222, .222]) box(lid, [x + e, y + .002, 0], [.012, .008, deep - .05], alu)
    rounded(lid, [.11, .012, .016], [x, y + .008, deep / 2 - .06], black, .005)
  }
  // A long reflection of the tube on one pane.
  const shine = canvasMap(128, 64, c => {
    const fade = c.createLinearGradient(0, 8, 0, 34)
    fade.addColorStop(0, '#dfeae400')
    fade.addColorStop(.5, '#dfeae416')
    fade.addColorStop(1, '#dfeae400')
    c.fillStyle = fade
    c.fillRect(6, 8, 116, 26)
  })
  place(lid, new T.Mesh(new T.PlaneGeometry(.42, deep - .08).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false })), .226, .0125, 0)
  for (const x of [-.42, .42]) for (const z of [-.12, .12]) rod(g, [x, 0, z], [x, .035, z], .022, black, 10)
  // The flex trails off behind.
  wire(g, [[.4, .12, -D / 2], [.52, .012, -D / 2 - .02], [.6, .008, -D / 2 - .08]], .006, '#14130f')
  return g
}

// A wooden cash box with its lid, brass hasp and a slot worn pale by coins.
export function cashBox() {
  const g = new T.Group(), wood = reclaimed(3)
  rounded(g, [.16, .042, .12], [0, .021, 0], wood, .005)
  rounded(g, [.166, .016, .126], [0, .05, 0], wood, .005)
  const brass = new T.MeshStandardMaterial({ color: '#a8863c', metalness: .8, roughness: .4 })
  box(g, [0, .046, .0645], [.02, .024, .003], brass)
  rod(g, [0, .038, .066], [0, .038, .07], .004, brass, 8)
  box(g, [0, .0585, 0], [.05, .001, .007], '#141008')
  for (const x of [-.074, .074]) for (const z of [-.054, .054]) box(g, [x, .0585, z], [.014, .002, .014], brass)
  return g
}

// An enamel mug with a dark rim, half full of tea. Origin under its middle, handle towards -X.
export function enamelMug() {
  const g = new T.Group()
  const map = canvasMap(256, 128, c => {
    const s = random(64)
    c.fillStyle = '#d8d4c4'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#9a2a1e'
    c.fillRect(0, 58, 256, 7)
    c.fillRect(0, 71, 256, 3)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = i % 3 ? '#1a1612' : '#7a4a22'
      c.beginPath()
      c.ellipse(s() * 256, i % 2 ? s() * 10 : 128 - s() * 14, 1 + s() * 5, 1 + s() * 3, 0, 0, 7)
      c.fill()
    }
  })
  const skin = new T.MeshStandardMaterial({ map, roughness: .28, side: T.DoubleSide })
  const rim = new T.MeshStandardMaterial({ color: '#1c2c4a', roughness: .3 })
  place(g, new T.Mesh(new T.CylinderGeometry(.038, .036, .084, 24, 1, true), skin), 0, .042, 0)
  for (const y of [.004, .084]) place(g, new T.Mesh(new T.TorusGeometry(.037, .0028, 8, 28).rotateX(Math.PI / 2), rim), 0, y, 0)
  place(g, new T.Mesh(new T.CircleGeometry(.0365, 24).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#4a2408', roughness: .12 })), 0, .058, 0)
  place(g, new T.Mesh(new T.TorusGeometry(.022, .0055, 8, 16, Math.PI * 1.2), skin), -.038, .044, 0).rotation.z = Math.PI * .4
  return g
}
