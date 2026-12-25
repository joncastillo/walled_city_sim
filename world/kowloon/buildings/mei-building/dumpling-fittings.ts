// What the 6/F dumpling works has fixed to its slab and left on its floor, in world metres: the wiring to the tubes
// and fans, the floor drain, the mop, broom and hose, and what drops while cabbage and leeks are chopped. Inferred.
import * as T from 'three'
import { broom } from '../../../../components/household/broom'
import { age, cloth, flat, Parts, texture, type XYZ } from '../../../../components/props/parts'
import { asCloth } from '../../../../materials/grain'
import calendarPicture from '../../../../components/signs/dumpling-works/calendar.webp'
import { jar, towel } from '../../../../components/household/storeroom'
import { bottle, mirror } from './corner-goods'
import godPicture from '../../../../components/signs/dumpling-works/kitchen-god.webp'
import noticePicture from '../../../../components/signs/dumpling-works/water-notice.webp'
import { hat, onWall, socket, switchRun } from './flat-kit'
import orderPicture from '../../../../components/signs/dumpling-works/order-board.webp'
import slipPicture from '../../../../components/signs/dumpling-works/door-slip.webp'
import { random } from '../../../../engine/objects'
import { floorY } from './plan'

const floor = floorY(6), slab = floorY(7) - .204

// Steel conduit saddled to the slab, a junction box at each branch, dipping under the beams where it crosses them.
function wiring(p: Parts) {
  const steel = flat('#4b4a43', .55, .45), tin = flat('#77735f', .6, .35), flex = flat('#23201b', .7)
  const up = slab - .012, under = slab - .116
  const run = (...points: XYZ[]) => points.slice(1).forEach((to, i) => {
    const from = points[i], along = new T.Vector3(...to).sub(new T.Vector3(...from)), length = along.length()
    p.bar(steel, from, to, .011)
    p.ball(steel, [.024, .024, .024], to, 8)
    if (length > .5 && from[1] === to[1]) for (let d = .25; d < length; d += .55) {
      const at = new T.Vector3(...from).addScaledVector(along, d / length)
      p.box(tin, [.032, .022, .032], [at.x, at.y + .003, at.z], .002)
    }
  })
  const junction = (x: number, z: number) => {
    p.bar(tin, [x, slab - .034, z], [x, slab, z], .044, .044, 16)
    p.bar(steel, [x, slab - .04, z], [x, slab - .034, z], .034, .034, 16)
  }
  // Along the slab from the board by the stair door, one branch over each beam's side.
  const hop = (x: number, from: number, to: number, at: number) => {
    const s = Math.sign(to - from), near = at - s * .09, far = at + s * .09
    run([x, up, from], [x, up, near - s * .05], [x, under, near], [x, under, far], [x, up, far + s * .05], [x, up, to])
  }
  run([-2.95, slab - .4, -1.988], [-2.95, up, -1.988], [-2.95, up, -1.2])
  junction(-2.95, -1.2)
  run([-2.95, up, -1.2], [-5.75, up, -1.2])
  junction(-3.75, -1.2); junction(-5.15, -1.2); junction(-5.75, -1.2)
  run([-3.75, up, -1.2], [-3.75, up, -1.14])
  run([-5.15, up, -1.2], [-5.15, up, -.96])
  run([-5.75, up, -1.2], [-5.75, up, -.74])
  hop(-5.75, -.74, .24, -.62)
  hop(-2.95, -1.2, .9, -.62)
  run([-2.95, up, .9], [-3.05, up, 1.14])
  junction(-3.05, 1.14)
  // Twisted flex off the last boxes, sagging to the fittings.
  for (const [x, z] of [[-5.15, -.95], [-3.05, 1.16]]) p.cord(flex, [[x, slab - .03, z], [x + .07, slab - .075, z + .02], [x + .14, slab - .05, z]], .004)
}

// A cast iron grating over the drain, sunk in a cement surround, with a scrap caught on it.
function drain(p: Parts) {
  const iron = flat('#2b231c', .45, .6), rust = flat('#4a2c18', .75, .3), cement = flat('#4c483e', .8)
  const x = -2.72, z = 1.32
  p.box(cement, [.26, .006, .26], [x, floor + .006, z], .002)
  p.box(flat('#070605', 1), [.19, .002, .19], [x, floor + .0095, z], 0)
  for (const s of [-1, 1]) {
    p.box(rust, [.2, .006, .016], [x, floor + .012, z + s * .092], .002)
    p.box(rust, [.016, .006, .2], [x + s * .092, floor + .012, z], .002)
  }
  for (let i = -3; i <= 3; i++) p.box(iron, [.009, .006, .18], [x + i * .024, floor + .012, z], .002)
}

// A cotton string mop standing head up to dry, its pail beside it.
function mop(p: Parts, x: number, z: number) {
  const cane = flat('#8d6d42', .6), string = flat('#77705f', .95), band = flat('#54402e', .6, .4)
  const top: XYZ = [-6.262, floor + 1.34, z + .02], foot: XYZ = [x - .1, floor + .02, z]
  p.bar(cane, foot, top, .013)
  const r = random(17)
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.28, far = .03 + r() * .05
    p.cord(string, [[top[0] - .006, top[1], top[2]], [top[0] - .02 - Math.abs(Math.cos(a)) * far * .6, top[1] - .02 - r() * .03, top[2] + Math.sin(a) * far],
      [top[0] - .018 - Math.abs(Math.cos(a)) * far * .7, top[1] - .2 - r() * .14, top[2] + Math.sin(a) * far * 1.2]], .0035)
  }
  p.bar(band, [top[0] - .004, top[1] - .035, top[2]], [top[0], top[1] + .005, top[2]], .02)
}

// A galvanised pail of grey mop water.
function pail(p: Parts, x: number, z: number) {
  const zinc = flat('#7f847c', .42, .65), dark = flat('#4b4e48', .5, .6)
  p.turned(zinc, [[0, .006], [.1, .006], [.108, .016], [.135, .25], [.142, .258], [.135, .264], [.128, .25], [.103, .02], [0, .02]], [x, floor, z])
  p.add(flat('#4a463a', .06, .1), new T.CircleGeometry(.118, 28).rotateX(-Math.PI / 2), [x, floor + .15, z])
  for (const y of [.05, .2]) p.add(dark, new T.TorusGeometry(.108 + y * .128, .004, 6, 32).rotateX(Math.PI / 2), [x, floor + y, z])
  p.cord(dark, [[x - .14, floor + .24, z], [x - .1, floor + .31, z + .08], [x, floor + .33, z + .11], [x + .1, floor + .31, z + .08], [x + .14, floor + .24, z]], .004)
}

// A tin dustpan with a wooden grip, swept flour still in it.
function dustpan(p: Parts, x: number, z: number) {
  const tin = flat('#5d6a60', .45, .6), wood = flat('#6a4a2e', .6)
  p.box(tin, [.24, .004, .22], [x, floor + .008, z], .001)
  p.box(tin, [.004, .085, .22], [x + .118, floor + .048, z], .001)
  for (const s of [-1, 1]) p.box(tin, [.2, .05, .004], [x + .018, floor + .03, z + s * .108], .001)
  p.bar(wood, [x + .12, floor + .08, z], [x + .24, floor + .12, z], .012)
  p.add(flat('#b9b29c', .98), new T.SphereGeometry(.07, 14, 8, 0, 6.29, 0, 1.57).scale(1, .2, 1.1), [x + .05, floor + .01, z])
}

// A rubber hose coiled over two pegs on the side of the washroom block, its end trailing on the floor.
function hose(p: Parts) {
  const rubber = flat('#2f4a35', .45), peg = flat('#3c332a', .6, .5), brass = flat('#8a7038', .4, .7)
  const x = -3.742, z = 2.3, y = floor + 1.2
  for (const s of [-1, 1]) p.bar(peg, [x - .006, y + .17, z + s * .07], [x + .09, y + .18, z + s * .07], .011)
  for (let turn = 0; turn < 5; turn++) {
    const points: XYZ[] = []
    for (let i = 0; i <= 14; i++) {
      const a = i / 14 * Math.PI * 2, r = .14 + turn * .019 + Math.sin(a * 2 + turn * 2) * .012
      points.push([x + .02 + turn * .012 + Math.sin(a + turn) * .006, y + Math.cos(a) * r * 1.12 - turn * .012, z + Math.sin(a) * r * .8 + Math.sin(turn * 2.4) * .018])
    }
    p.cord(rubber, points, .011)
  }
  p.cord(rubber, [[x + .08, y - .14, z + .1], [x + .07, floor + .55, z + .17], [x + .09, floor + .09, z + .16], [x + .2, floor + .016, z + .02], [x + .14, floor + .016, z - .28], [x + .26, floor + .016, z - .46]], .011)
  p.bar(brass, [x + .26, floor + .016, z - .46], [x + .31, floor + .016, z - .5], .016, .009)
}

// Outer cabbage leaves, leek ends and crumbs of dough under the benches.
function scraps(p: Parts) {
  const r = random(61)
  const leaf = [flat('#7e8a52', .85), flat('#98a06a', .85), flat('#6c6a3a', .9)], white = flat('#b9bd9a', .7), dough = flat('#c2b48d', .9)
  const spots: [number, number, number][] = [[-2.55, 2.55, .42], [-3.1, 1.5, .4], [-5.45, -1.05, .35], [-4.15, -1.08, .35], [-7.45, .9, .35]]
  spots.forEach(([x, z, spread], n) => {
    const at = (): [number, number] => { const a = r() * 6.28, d = spread * Math.sqrt(r()); return [x + Math.cos(a) * d, z + Math.sin(a) * d] }
    for (let i = 0; i < 9; i++) {
      const [u, v] = at(), size = .018 + r() * .035, shape = new T.CircleGeometry(size, 9), points = shape.attributes.position
      for (let k = 0; k < points.count; k++) points.setZ(k, Math.sin(points.getX(k) * 190 + i) * size * .2 + Math.abs(points.getY(k)) * .25)
      shape.rotateX(-Math.PI / 2).rotateY(r() * 6.28).computeVertexNormals()
      p.add(leaf[(i + n) % 3], shape, [u, floor + .009 + size * .2, v])
    }
    for (let i = 0; i < 12; i++) {
      const [u, v] = at(), a = r() * 3.14, long = .006 + r() * .025
      p.bar(white, [u, floor + .009, v], [u + Math.cos(a) * long, floor + .009, v + Math.sin(a) * long], .0042, .003, 6)
    }
    for (let i = 0; i < 10; i++) {
      const [u, v] = at(), s = .008 + r() * .018
      p.ball(dough, [s, s * .35, s * (.6 + r() * .6)], [u, floor + .008, v], 8)
    }
  })
}

// A printed sheet from a picture file, its lower edge stirring off the wall a little.
function printed(g: T.Object3D, url: string, wide: number, tall: number, at: XYZ, turn = 0) {
  const map = new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const shape = new T.PlaneGeometry(wide, tall, 8, 12), points = shape.attributes.position
  for (let i = 0; i < points.count; i++) points.setZ(i, .002 + .006 * Math.max(0, -points.getY(i) / tall) ** 2 * (1 + Math.sin(points.getX(i) * 31)))
  shape.computeVertexNormals()
  const sheet = new T.Mesh(shape, new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .04 }))
  sheet.position.set(at[0], at[1], at[2] + .004)
  sheet.rotation.z = turn
  g.add(sheet)
  const p = new Parts()
  p.ball(flat('#6a5a3a', .45, .7), [.012, .012, .008], [at[0], at[1] + tall / 2 - .012, at[2] + .012], 8)
  g.add(p.group())
}

// A cook's apron of faded blue drill on a nail: bib, neck loop, tied strings hanging, flour down the front.
function apron(g: T.Object3D, x: number, y: number) {
  const drill = new T.MeshStandardMaterial({ color: '#6d7f93', roughness: .95, side: T.DoubleSide, map: canvasPatches() })
  asCloth(drill)
  const body = cloth(.36, .5, 2.5, .022), points = body.attributes.position
  // Narrow at the neck, flaring below the waist.
  for (let i = 0; i < points.count; i++) points.setX(i, points.getX(i) * (.55 + .5 * Math.min(1, -points.getY(i) * 2.6)))
  body.computeVertexNormals()
  const sheet = new T.Mesh(body, drill)
  sheet.position.set(x, y - .14, .035)
  g.add(sheet)
  const p = new Parts(), tape = flat('#5a6b7e', .95)
  p.ball(flat('#37312b', .5, .6), [.018, .018, .03], [x, y, .012], 8)
  p.cord(tape, [[x - .08, y - .14, .04], [x - .035, y - .05, .03], [x, y + .004, .026], [x + .035, y - .05, .03], [x + .08, y - .14, .04]], .006)
  for (const s of [-1, 1]) p.cord(tape, [[x + s * .13, y - .36, .045], [x + s * .19, y - .45, .03], [x + s * .165, y - .6, .034], [x + s * .2, y - .74, .026]], .006)
  g.add(p.group())
}
let patches: T.Texture | undefined
function canvasPatches() {
  return patches ??= texture(256, 320, 43, (c, r, w, h) => {
    c.fillStyle = '#dcdcdc'
    c.fillRect(0, 0, w, h)
    age(c, r, w, h)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(255,252,236,${r() * .5})`
      c.fillRect(w * (.5 + (r() - .5) * r() * 1.1), h * (.6 + (r() - .5) * r() * .9), 1 + r() * 3, 1 + r() * 3)
    }
  })
}

// The east wall, x running south from the stair's wall: an apron, the seasoning shelf under the north window and the
// flour merchant's calendar on the pier.
function eastWall(parent: T.Object3D) {
  const w = onWall(parent, { from: [-1.6, -2.03], to: [-1.6, 3.05] })
  w.position.y = floor
  apron(w, .17, 1.62)
  printed(w, calendarPicture, .25, .385, [1.41, 1.55, 0], -.018)
  const p = new Parts(), wood = flat('#6a4a2e', .6), iron = flat('#37312b', .5, .6)
  p.box(wood, [.66, .024, .15], [.75, .68, .078], .004)
  for (const x of [.5, 1]) {
    p.box(iron, [.022, .15, .006], [x, .595, .004], .001)
    p.bar(iron, [x, .53, .008], [x, .666, .12], .006)
  }
  w.add(p.group())
  for (const [i, x] of [.5, .68].entries()) {
    const crock = jar(.19 - i * .03, .065)
    crock.position.set(x, .692, .078)
    crock.rotation.y = .25 - i * .4
    w.add(crock)
  }
  for (const [i, [x, colour, high]] of ([[.83, '#2a1408', .24], [.9, '#4a3608', .2], [.975, '#1c2a12', .17]] as const).entries()) {
    const flask = bottle(colour, high, .03)
    flask.position.set(x, .692, .07 + (i % 2) * .02)
    w.add(flask)
  }
  const rag = towel('#b9ae90', 5, .2, .22, 0, 0)
  rag.position.set(1.02, .69, .15)
  rag.rotation.y = -Math.PI / 2
  w.add(rag)
}

// The board the tubes and fans are fed from: a varnished backboard with porcelain fuse carriers and the iron main
// switch with its handle up.
function fuseBoard(p: Parts, x: number, y: number) {
  const wood = flat('#4a2f1c', .55), china = flat('#d8d4c2', .22), iron = flat('#35302a', .5, .6), brass = flat('#9a7a3a', .35, .7), grip = flat('#201712', .4)
  p.box(wood, [.34, .3, .024], [x, y, .012], .004)
  for (const i of [0, 1, 2]) {
    const at = x - .1 + i * .062
    p.box(china, [.046, .085, .032], [at, y + .055, .04], .01)
    p.box(china, [.03, .04, .016], [at, y + .055, .062], .006)
    for (const s of [-1, 1]) p.ball(brass, [.012, .012, .006], [at, y + .055 + s * .032, .058], 8)
    // Its wires down to the neutral bar.
    p.cord(grip, [[at, y + .012, .034], [at + .006, y - .045, .036], [x - .1 + i * .055, y - .095, .032]], .0036)
  }
  p.box(brass, [.17, .016, .008], [x - .045, y - .1, .028], .002)
  p.box(iron, [.085, .15, .045], [x + .105, y - .01, .046], .008)
  p.bar(iron, [x + .15, y - .02, .05], [x + .17, y - .02, .05], .016)
  p.bar(iron, [x + .17, y - .02, .05], [x + .178, y + .075, .075], .006)
  p.ball(grip, [.028, .028, .028], [x + .178, y + .08, .076], 10)
  for (const [dx, dy] of [[-.15, .13], [.15, .13], [-.15, -.13], [.15, -.13]]) p.ball(iron, [.012, .012, .007], [x + dx, y + dy, .025], 8)
}

// The north wall, x running east from the west wall: the fuse board and switches by the stair door, the chalked
// orders, and last New Year's slip over the doorway.
function northWall(parent: T.Object3D) {
  const w = onWall(parent, { from: [-8.35, -2.03], to: [-1.6, -2.03] })
  w.position.y = floor
  const p = new Parts()
  fuseBoard(p, 5.38, 1.8)
  w.add(p.group())
  switchRun(w, 5.55, 1.3, 1.64)
  socket(w, 5.3, 1.3)
  printed(w, slipPicture, .56, .16, [6.15, 2.17, 0], .008)
  // The blackboard on two nails, its chalk on a little ledge.
  printed(w, orderPicture, .48, .32, [4.74, 1.36, .006], -.012)
  const ledge = new Parts(), wood = flat('#5a3c22', .6), chalk = flat('#d9d8cc', .95)
  ledge.box(wood, [.5, .016, .034], [4.74, 1.188, .02], .003)
  ledge.bar(chalk, [4.63, 1.203, .024], [4.69, 1.203, .028], .006)
  ledge.bar(chalk, [4.72, 1.203, .022], [4.75, 1.203, .026], .006)
  w.add(ledge.group())
}

// The washroom block's face, x running west from its east corner: the shared hand mirror, towels, the switches of
// the two washroom lamps, the water notice and the supply pipe with its stop cock.
function washFront(parent: T.Object3D) {
  const w = onWall(parent, { from: [-3.75, 1.8], to: [-6.25, 1.8] })
  w.position.y = floor
  const glass = mirror(.22, .3)
  glass.position.set(1.25, 1.5, .012)
  w.add(glass)
  printed(w, noticePicture, .22, .3, [1.25, 1.94, 0], .022)
  switchRun(w, 1.02, 1.3, 2.3)
  switchRun(w, 1.48, 1.3, 2.3)
  const p = new Parts(), wood = flat('#6a4a2e', .6), galv = flat('#777c74', .45, .6), rust = flat('#5a3218', .7, .4), brass = flat('#8a7038', .4, .7)
  // A soap dish and a rail for the hand cloths.
  p.box(flat('#9a9c92', .35, .5), [.12, .012, .07], [1.25, 1.27, .04], .004)
  p.box(flat('#b98a4a', .5), [.075, .028, .048], [1.245, 1.29, .042], .012)
  p.bar(wood, [1.02, 1.1, .05], [1.48, 1.1, .05], .012)
  for (const x of [1.03, 1.47]) p.box(wood, [.02, .03, .06], [x, 1.1, .03], .003)
  // The supply comes through the east corner, runs over both doors and drops to a cock by the west one.
  p.bar(galv, [-.02, 2.34, .032], [2.38, 2.34, .032], .017)
  p.bar(galv, [2.38, 2.34, .032], [2.38, .52, .032], .017)
  for (const x of [.1, .9, 1.62, 2.38]) p.box(rust, [.022, .05, .05], [x, 2.34, .024], .003)
  for (const y of [1.9, 1.1]) p.box(rust, [.05, .022, .05], [2.38, y, .024], .003)
  for (const [x, y] of [[2.38, 2.34], [2.38, .52], [.95, 2.34]]) p.ball(rust, [.05, .05, .05], [x, y, .032], 12)
  p.bar(brass, [2.38, .52, .032], [2.38, .52, .11], .014)
  p.bar(brass, [2.38, .52, .11], [2.38, .47, .125], .011)
  p.bar(flat('#8c2f24', .5, .4), [2.34, .55, .07], [2.42, .55, .07], .007)
  w.add(p.group())
  for (const [x, colour, seed, drop] of [[1.13, '#b9584f', 11, .34], [1.36, '#c9c2a8', 13, .29]] as const) {
    const cloth = towel(colour, seed, .17, drop, 0, 0)
    cloth.position.set(x, 1.1, .05)
    cloth.rotation.y = -Math.PI / 2
    w.add(cloth)
  }
}

// The piers of the south wall, x running west from the lane corner: the boss's bamboo hat behind the flour.
function southPiers(parent: T.Object3D) {
  const w = onWall(parent, { from: [-1.6, 3.05], to: [-8.35, 3.05] })
  w.position.y = floor
  hat(w, 6.33, 1.72)
  const p = new Parts()
  p.ball(flat('#37312b', .5, .6), [.02, .02, .05], [6.33, 1.81, .02], 8)
  w.add(p.group())
}

// The kitchen god's paper over his little shelf: a tin of joss sticks, a red lamp and two oranges.
function shrine(w: T.Object3D, x: number, y: number) {
  printed(w, godPicture, .2, .333, [x, y + .2, 0], .006)
  const p = new Parts(), red = flat('#7e1c14', .45), brass = flat('#9a7a3a', .35, .7), ash = flat('#8d877a', 1), stick = flat('#8d6a32', .8)
  p.box(red, [.3, .018, .14], [x, y, .072], .003)
  for (const s of [-1, 1]) p.bar(red, [x + s * .12, y - .1, .006], [x + s * .12, y - .006, .11], .008)
  p.turned(brass, [[0, 0], [.028, 0], [.036, .048], [.031, .05], [.028, .042], [0, .042]], [x, y + .009, .085], 18)
  p.add(ash, new T.CircleGeometry(.029, 14).rotateX(-Math.PI / 2), [x, y + .052, .085])
  for (const lean of [-.022, .003, .026]) p.bar(stick, [x + lean * .3, y + .052, .085], [x + lean, y + .175 - Math.abs(lean), .085 + lean * .3], .0017, .0017, 5)
  for (const dx of [-.098, -.062]) p.ball(flat('#c8741a', .55), [.044, .042, .044], [x + dx, y + .03, .09], 14)
  p.bar(brass, [x + .1, y + .009, .06], [x + .1, y + .07, .06], .005)
  w.add(p.group())
  const glow = new T.Mesh(new T.SphereGeometry(.016, 12, 8).scale(1, 1.35, 1), new T.MeshBasicMaterial({ color: '#ff4a2a' }))
  glow.position.set(x + .1, y + .09, .06)
  w.add(glow)
}

// A round chopping board cut across the tree, and a wire strainer on its cane handle, hung up to dry.
function boardAndStrainer(p: Parts, x: number, y: number) {
  const wood = flat('#8a6a44', .75), end = flat('#6e5030', .8), iron = flat('#3a352e', .45, .6), cane = flat('#a5854e', .65), wire = flat('#8a8a80', .4, .8)
  p.add(wood, new T.CylinderGeometry(.14, .14, .045, 32).rotateX(Math.PI / 2), [x, y, .03])
  for (const r of [.04, .085, .115]) p.add(end, new T.TorusGeometry(r, .0018, 4, 32), [x + .006, y - .004, .053])
  p.add(iron, new T.TorusGeometry(.141, .006, 6, 36), [x, y, .03])
  p.cord(cane, [[x - .03, y + .135, .03], [x, y + .2, .012], [x + .03, y + .135, .03]], .004)
  p.ball(iron, [.016, .016, .03], [x, y + .2, .014], 8)
  const sx = x - .24, sy = y - .1
  p.add(wire, new T.TorusGeometry(.095, .005, 6, 28), [sx, sy, .03])
  for (let i = -4; i <= 4; i++) {
    const d = i * .021, half = Math.sqrt(.009 - d * d)
    p.bar(wire, [sx + d, sy - half, .03], [sx + d, sy + half, .03], .0013, .0013, 4)
    p.bar(wire, [sx - half, sy + d, .031], [sx + half, sy + d, .031], .0013, .0013, 4)
  }
  p.bar(cane, [sx, sy + .095, .03], [sx, sy + .4, .028], .011)
  p.ball(iron, [.014, .014, .028], [sx, sy + .41, .014], 8)
}

// The west wall, x running north from the lane-side corner.
function westWall(parent: T.Object3D) {
  const w = onWall(parent, { from: [-8.35, 3.05], to: [-8.35, -2.03] })
  w.position.y = floor
  shrine(w, 2.32, 1.68)
  const p = new Parts()
  boardAndStrainer(p, .3, 1.78)
  w.add(p.group())
}

export function dumplingFittings(parent: T.Object3D) {
  const p = new Parts()
  wiring(p)
  drain(p)
  hose(p)
  scraps(p)
  // Against the west face of the washroom block, out of the way of its doors.
  mop(p, -6.33, 2.2)
  pail(p, -6.41, 2.62)
  dustpan(p, -6.5, 1.95)
  const g = p.group()
  eastWall(g)
  northWall(g)
  washFront(g)
  southPiers(g)
  westWall(g)
  const sweep = broom(83)
  sweep.position.set(-6.38, floor, 1.84)
  sweep.rotation.y = 0
  g.add(sweep)
  g.traverse(o => {
    o.userData.excludeFromBake = true
    o.userData.ownWear = true
    if (o instanceof T.Mesh) o.receiveShadow = true
  })
  parent.add(g)
}
