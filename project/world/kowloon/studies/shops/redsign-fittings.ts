import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, box, rod, wire, canvasMap, random, place, plaster } from './kit'

// Iron, timber and the splashed foot round the P28 painted sign (public/references/study-1.jpg).
// The shop is placed at half width, so round things are made twice as wide as they are deep.

const iron = () => new T.MeshStandardMaterial({ color: '#23211e', roughness: .5, metalness: .65 })

function post(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, material: T.Material) {
  const mesh = place(g, new T.Mesh(new T.CylinderGeometry(radius, radius, height, 14), material), x, y, z)
  mesh.scale.x = 2
  return mesh
}

// The steel pipe that stands in front of the board from the floor up into the dark, with a collar near each end
// and two brackets back to the wall. Rust shows at its foot.
export function signPole(g: T.Object3D, x: number, z: number) {
  const steel = iron(), rust = new T.MeshStandardMaterial({ color: '#4a2c18', roughness: .8, metalness: .3 })
  post(g, x, 1.36, z, .022, 2.72, steel)
  post(g, x, .012, z, .038, .024, rust)
  post(g, x, .1, z, .0235, .12, rust)
  for (const y of [.26, 1.66]) {
    post(g, x, y, z, .03, .055, steel)
    for (const dy of [-.02, .02]) post(g, x, y + dy, z, .033, .008, rust)
  }
  for (const y of [.62, 1.98]) {
    post(g, x, y, z, .027, .022, steel)
    // Stop just short of the collar. The lower foot rests on the proud render,
    // the upper one on the bare pier above the sign.
    const back = y < 1 ? -.0105 : -.0195
    const front = z - .0272
    box(g, [x, y, (front + back) / 2], [.03, .016, front - back], steel)
  }
}

// The dark board hung right of the pipe: warped, split, and ending in a ragged point.
export function darkStrip() {
  const g = new T.Group(), r = random(3290)
  const shape = new T.Shape([[-.08, .2], [.08, .19], [.083, -.12], [.05, -.15], [.028, -.21], [.006, -.155], [-.077, -.14]].map(([x, y]) => new T.Vector2(x, y)))
  const map = canvasMap(128, 384, c => {
    c.fillStyle = '#1b130d'
    c.fillRect(0, 0, 128, 384)
    for (let i = 0; i < 220; i++) {
      c.fillStyle = i % 3 ? '#05030290' : '#6a503438'
      c.fillRect(r() * 128, r() * 384, 1 + r() * 3, 8 + r() * 70)
    }
  })
  map.repeat.set(6, 2.4)
  map.offset.set(.5, .5)
  map.wrapS = map.wrapT = T.RepeatWrapping
  const wood = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .8 })
  g.add(new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .022, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }), wood))
  const nail = iron()
  for (const [x, y] of [[-.05, .17], [.05, .165], [0, -.11]]) rod(g, [x, y, .024], [x, y, .032], .007, nail, 8)
  return g
}

// Above the board: its top batten, a rough ledge with cables slung over it and down across the paint, a strip of
// expanded metal, a bracket and a black round switch.
export function signHead(g: T.Object3D) {
  const steel = iron(), r = random(3291)
  box(g, [.19, 1.845, -.001], [1.4, .034, .036], '#17120d').rotation.z = .014
  for (let i = 0; i < 5; i++) rod(g, [-.42 + i * .31, 1.845 + i * .004, .016], [-.42 + i * .31, 1.845 + i * .004, .024], .007, steel, 8)
  // The ledge stops short of the pipe.
  box(g, [-.19, 1.935, -.006], [.64, .05, .072], plaster('#5a4632', 92, 2)).rotation.z = -.012
  for (let i = 0; i < 9; i++) box(g, [-.47 + r() * .55, 1.966 + r() * .006, -.01 + r() * .03], [.03 + r() * .07, .012 + r() * .016, .02 + r() * .03], ['#3a2c1e', '#6a5238', '#221a12'][i % 3]).rotation.z = (r() - .5) * .5
  const cable = ['#100e0c', '#1c1915', '#0c0b0a']
  wire(g, [[-.5, 2.12, .03], [-.36, 1.97, .048], [-.2, 1.78, .03], [-.06, 1.93, .046], [.07, 2.06, .03]], .009, cable[0])
  wire(g, [[-.46, 2.05, .04], [-.27, 1.975, .062], [-.14, 1.9, .075], [.02, 1.96, .06], [.11, 2.14, .04]], .007, cable[1])
  wire(g, [[-.52, 1.99, .02], [-.4, 1.82, .02], [-.34, 1.965, .045], [-.1, 1.99, .04], [.1, 1.9, .02], [.34, 2.02, .03]], .006, cable[2])
  // Expanded metal: a narrow frame crossed by slanting wires.
  const mesh = place(g, new T.Group(), .285, 2.04, .016)
  const zinc = new T.MeshStandardMaterial({ color: '#a7a698', roughness: .45, metalness: .7 })
  for (const x of [-.06, .06]) box(mesh, [x, 0, 0], [.012, .34, .006], zinc)
  for (const y of [-.176, .176]) box(mesh, [0, y, 0], [.132, .012, .006], zinc)
  for (let i = 0; i < 9; i++) {
    const y = -.17 + i * .035
    rod(mesh, [-.054, y, -.001], [.054, y + .045, -.001], .0022, zinc, 4)
    rod(mesh, [-.054, y + .045, .002], [.054, y, .002], .0022, zinc, 4)
  }
  // The pale edge of an angle bracket.
  box(g, [.57, 1.875, .012], [.13, .016, .05], zinc).rotation.z = -.05
  box(g, [.625, 1.93, -.004], [.022, .09, .016], zinc)
  const knob = place(g, new T.Group(), .25, 1.54, -.01)
  knob.scale.x = 2
  const bakelite = new T.MeshPhongMaterial({ color: '#040404', specular: '#0c0b0a', shininess: 40 })
  rod(knob, [0, 0, 0], [0, 0, .02], .036, bakelite, 20)
  rod(knob, [0, 0, .02], [0, 0, .036], .022, bakelite, 18)
  rod(knob, [0, 0, .036], [0, 0, .042], .007, steel, 10)
}

// P28 plinth in metres. The pier face is at -.020. Leave a small gap behind
// the mortar and another behind the tiles. The lowest loose lead passes on the right.
const left = -.53, width = 1.45, height = .366
const bedFront = -.0095, tileBack = bedFront + .0005

function mortarBed() {
  const r = random(3293), outline = new T.Shape()
  outline.moveTo(left, .001)
  outline.lineTo(left + width, .001)
  // The broken lip stays below the lowest tilted edge of the lettering.
  for (let i = 64; i >= 0; i--) {
    const loss = r() ** 4 * .008
    outline.lineTo(left + width * i / 64, height + .008 + r() * .002 - loss)
  }
  outline.closePath()
  const back = -.019
  const bed = new T.ExtrudeGeometry(outline, { depth: bedFront - back, bevelEnabled: false })
  return bed.translate(0, 0, back)
}

// Cut back a few corners to expose the bed, especially in the lower course.
function tileCourse(y0: number, y1: number, seed: number) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  const pitch = width * 148 / 1024
  for (let i = 0; i < 7; i++) {
    const x0 = left + pitch * i + .004, x1 = left + Math.min(width, pitch * (i + 1)) - .004
    const chip = .002 + r() ** 3 * (y0 < .1 ? .024 : .009)
    const tile = new T.Shape()
    tile.moveTo(x0 + chip, y0)
    tile.lineTo(x1, y0)
    tile.lineTo(x1, y1 - .002)
    tile.lineTo(x1 - .003, y1)
    tile.lineTo(x0, y1)
    tile.lineTo(x0, y0 + chip * .6)
    tile.lineTo(x0 + chip * .55, y0 + chip * .42)
    tile.closePath()
    const bevel = .0012
    const part = new T.ExtrudeGeometry(tile, {
      depth: .0055 - r() * .001, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
    })
    part.translate(0, 0, tileBack + bevel)
    // Project the old splash pattern over both courses, including the bevels.
    const { position, uv } = part.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, (position.getX(j) - left) / width, position.getY(j) / height)
    }
    parts.push(part)
  }
  return parts
}

export function signPlinth(g: T.Object3D) {
  const map = canvasMap(1024, 256, c => {
    const r = random(3292)
    c.fillStyle = '#1d1b1a'
    c.fillRect(0, 0, 1024, 256)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? '#00000050' : '#6a605028'
      c.beginPath()
      c.ellipse(r() * 1024, r() * 256, 3 + r() * 40, 3 + r() * 22, r() * 3, 0, 6.3)
      c.fill()
    }
    const damp = c.createLinearGradient(0, 185, 0, 256)
    damp.addColorStop(0, '#09080500')
    damp.addColorStop(.8, '#09080566')
    damp.addColorStop(1, '#060503c0')
    c.fillStyle = damp
    c.fillRect(0, 185, 1024, 71)
    // Splash from the lane, thickest low on the left, and limewash runs.
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 4 ? '#cfc8b888' : '#efe9dccc'
      c.beginPath()
      c.ellipse(r() ** 1.6 * 1024, 256 - r() ** 2.2 * 210, 1 + r() ** 4 * 8, 1 + r() ** 4 * 9, 0, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 34; i++) {
      const x = r() ** 1.5 * 700, y = 20 + r() * 150, long = 14 + r() ** 2 * 100, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, '#d8d2c230')
      run.addColorStop(1, '#d8d2c2b0')
      c.fillStyle = run
      c.fillRect(x, y, 1.5 + r() * 3, long)
      c.beginPath()
      c.arc(x + 2, y + long, 2 + r() * 3, 0, 6.3)
      c.fill()
    }
  })
  const joint = height * (1 - 119.5 / 256)
  const tiles = mergeGeometries([
    ...tileCourse(.003, joint - .003, 3294),
    ...tileCourse(joint + .003, height - .002, 3295),
  ])
  const skin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .32, roughness: .48 })
  g.add(new T.Mesh(mortarBed(), plaster('#39352d', 93, 2)), new T.Mesh(tiles, skin))
}
