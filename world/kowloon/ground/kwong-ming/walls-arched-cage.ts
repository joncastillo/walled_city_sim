import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { scan } from '../../../../materials/scans'
import { clothCut, cutCloth, neckband, overLine, pegs, sagging, seams, sockCut, stripes, topCut, trousersCut, vestCut } from '../../../../components/household/rooftop-washing'
import { plain } from '../../../../components/household/cloth/print'
import { leafBlade, leafFinishes, sprig } from './walls-plants'

// A green cage with three round-headed bays, a shelf of pots and washing (P43). It faces +z with its back on a
// wall at z 0 and its floor near y 0. What stands behind the bars is inferred.

const W = 3.04, D = .56
type Random = () => number

const made = (color: string, roughness = .7, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })

function turned(o: T.Object3D, profile: number[][], m: T.Material, x: number, y: number, z: number, sides = 20) {
  const mesh = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), sides), m)
  mesh.position.set(x, y, z); o.add(mesh)
  return mesh
}

function ring(o: T.Object3D, at: XYZ, radius: number, tube: number, m: T.Material, arc = Math.PI * 2) {
  const mesh = new T.Mesh(new T.TorusGeometry(radius, tube, 5, 20, arc), m)
  mesh.position.set(...at); o.add(mesh)
  return mesh
}

// What a household leaves on a shelf from x0 to x1: tins, jars with lids, bottles, stacked bowls, boxes and folded cloth.
function household(o: T.Object3D, r: Random, x0: number, x1: number, y: number) {
  const tins = ['#8a7f68', '#7a3c2c', '#3c5a60', '#9a8a4c'].map(c => made(c, .45, .5)), glass = ['#3c5a3c', '#6a4420', '#98a8a0'].map(c => made(c, .12, .2))
  const bowl = made('#b8b4a4', .3), card = made('#8a6c48', .95), lid = made('#8c2c20', .4, .4)
  for (let x = x0 + .05; x < x1 - .04; x += .085 + r() * .06) {
    const z = .16 + r() * .1, kind = Math.floor(r() * 5), h = .07 + r() * .1, w = .028 + r() * .018
    if (kind === 0) { turned(o, [[0, 0], [w, 0], [w * 1.04, .006], [w, .012], [w, h], [w * 1.06, h + .004], [w * .9, h + .008], [0, h + .008]], tins[Math.floor(r() * 4)], x, y, z); turned(o, [[w * 1.03, h * .25], [w * 1.03, h * .72]], card, x, y, z) }
    else if (kind === 1) turned(o, [[0, 0], [w, 0], [w * 1.08, h * .3], [w, h * .55], [w * .34, h * .75], [w * .3, h * 1.1], [w * .38, h * 1.15], [0, h * 1.15]], glass[Math.floor(r() * 3)], x, y, z)
    else if (kind === 2) for (let k = 0; k < 3; k++) turned(o, [[0, k * .022], [w * .8, k * .022], [w * 1.45, k * .022 + .016], [w * 1.7, k * .022 + .03], [w * 1.55, k * .022 + .032], [0, k * .022 + .012]], bowl, x, y, z)
    else if (kind === 3) { turned(o, [[0, 0], [w * 1.2, 0], [w * 1.3, h * .7], [w, h * .82], [0, h * .82]], glass[2], x, y, z); turned(o, [[0, h * .821], [w, h * .821], [w, h * .95], [0, h * .95]], lid, x, y, z) }
    else {
      const wide = .07 + r() * .05, turn = (r() - .5) * .4
      box(o, [x, y + h * .3, z], [wide, h * .6, .08], card).rotation.y = turn
      box(o, [x, y + h * .6 + .013, z], [wide * .9, .024, .075], plain(['#54405c', '#7c8490', '#a08878'][Math.floor(r() * 3)])).rotation.y = turn * .6
    }
  }
}

// Limewash over an old green dado: brush marks, damp rising, runs from the slab above, cracks and soot.
function plaster() {
  return canvasMap(1024, 704, c => {
    const r = random(4304), W = 1024, H = 704
    c.fillStyle = '#4a4034'; c.fillRect(0, 0, W, H)
    c.fillStyle = '#26382f'; c.fillRect(0, H * .56, W, H * .44)
    c.fillStyle = '#6a2c1c'; c.fillRect(0, H * .555, W, 7)
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(220,208,180,.07)' : 'rgba(10,8,6,.1)'; c.fillRect(r() * W, r() * H, 2 + r() * 14, 1 + r() * 3) }
    for (let i = 0; i < 80; i++) {
      const x = r() * W, y = i < 50 ? H * (.75 + r() * .3) : r() * H * .5, s = 20 + r() * r() * 120, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 3 ? 'rgba(14,12,8,.42)' : 'rgba(150,130,96,.22)'); g.addColorStop(1, 'rgba(20,16,10,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 60; i++) { const x = r() * W, long = 40 + r() * 260, g = c.createLinearGradient(0, 0, 0, long); g.addColorStop(0, 'rgba(30,18,8,.5)'); g.addColorStop(1, 'rgba(30,18,8,0)'); c.fillStyle = g; c.fillRect(x, 0, 2 + r() * 8, long) }
    // Flakes of fallen paint, each with a lit lower lip.
    for (let i = 0; i < 46; i++) {
      const x = r() * W, y = r() * H, s = 4 + r() * r() * 30
      const edge = Array.from({ length: 11 }, (_, k) => [x + Math.cos(k / 11 * 6.28) * s * (.5 + r()), y + Math.sin(k / 11 * 6.28) * s * (.35 + r() * .5)])
      for (const [dy, tone] of [[2, 'rgba(180,164,130,.6)'], [0, '#2c261e']] as const) { c.fillStyle = tone; c.beginPath(); for (const [px, py] of edge) c.lineTo(px, py + dy); c.fill() }
    }
    c.strokeStyle = 'rgba(8,6,4,.7)'; c.lineWidth = 1.2
    for (let i = 0; i < 14; i++) { let x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 14; k++) c.lineTo(x += (r() - .5) * 26, y += r() * 16); c.stroke() }
  })
}

// Old boards: long grain, knots, a damp tide at the foot and rust bled from the two rows of nails.
function board(seed: number) {
  const map = canvasMap(64, 384, c => {
    const r = random(seed)
    c.fillStyle = ['#c8a878', '#b89c70', '#d0b488', '#a89068'][seed % 4]; c.fillRect(0, 0, 64, 384)
    for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? 'rgba(70,44,22,.28)' : 'rgba(240,222,184,.2)'; c.fillRect(r() * 64, r() * 384, 1 + r(), 30 + r() * 160) }
    for (let i = 0; i < 2; i++) { const x = 10 + r() * 44, y = 60 + r() * 260; c.fillStyle = 'rgba(54,30,14,.75)'; c.beginPath(); c.ellipse(x, y, 3 + r() * 4, 6 + r() * 6, 0, 0, 7); c.fill() }
    const tide = c.createLinearGradient(0, 384, 0, 250 + r() * 50)
    tide.addColorStop(0, 'rgba(34,28,16,.85)'); tide.addColorStop(.7, 'rgba(60,46,26,.35)'); tide.addColorStop(1, 'rgba(60,46,26,0)')
    c.fillStyle = tide; c.fillRect(0, 200, 64, 184)
    for (const y of [96, 320]) { const run = c.createLinearGradient(0, y, 0, y + 60); run.addColorStop(0, 'rgba(100,44,14,.7)'); run.addColorStop(1, 'rgba(100,44,14,0)'); c.fillStyle = run; c.fillRect(30, y, 4 + r() * 3, 60) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .9, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
}

// The wall of the room behind the bars, with its window, door, lining, cupboard and hung things.
function room(o: T.Object3D, r: Random) {
  const map = plaster()
  const back = new T.Mesh(new T.PlaneGeometry(W, 2.06), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: 1 }))
  back.position.set(0, 1.07, .012); o.add(back)
  const timber = painted('teal', '#6a9a8a', .7), iron = made('#2c2620', .6, .6)

  // A casement window: frame, sill, two leaves of small panes with dim glass behind.
  const pane = canvasMap(256, 256, c => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#26343a'); g.addColorStop(1, '#0c1212')
    c.fillStyle = g; c.fillRect(0, 0, 256, 256)
    // A drawn-back curtain inside, the sky's slant across the panes, and grime in the corners.
    for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? 'rgba(150,132,104,.55)' : 'rgba(96,80,62,.55)'; c.fillRect(i * 9, 0, 9, 256) }
    c.fillStyle = 'rgba(170,196,204,.1)'; c.beginPath(); c.moveTo(110, 0); c.lineTo(180, 0); c.lineTo(100, 256); c.lineTo(50, 256); c.fill()
    for (let i = 0; i < 500; i++) { c.fillStyle = 'rgba(150,134,108,' + r() * .18 + ')'; c.fillRect(r() * 256, 256 - r() * r() * 110, 1 + r() * 4, 1 + r() * 3) }
  })
  const glass = new T.MeshStandardMaterial({ map: pane, roughness: .12, metalness: .2 })
  box(o, [-.98, 1.51, .016], [.62, .66, .004], glass)
  for (const x of [-1.305, -.99, -.97, -.655]) box(o, [x, 1.51, .031], [x === -.99 || x === -.97 ? .018 : .04, .66, .022], timber)
  for (const y of [1.165, 1.855]) box(o, [-.98, y, .032], [.7, .032, .028], timber)
  for (const x of [-1.145, -.815]) for (const y of [1.4, 1.63]) box(o, [x, y, .025], [.29, .014, .01], timber)
  box(o, [-.98, 1.139, .045], [.76, .018, .06], timber)

  // Blue door at the right: planks, ledges, hinges and a knob in a timber frame.
  const blue = new T.MeshStandardMaterial({ map: painted('teal').map, color: '#8c9cd0', emissive: '#2a3a70', emissiveIntensity: .18, roughness: .8 })
  for (let k = 0; k < 5; k++) box(o, [.896 + k * .112, .72, .036], [.108, 1.36, .03], blue)
  for (const x of [.822, 1.418]) box(o, [x, .73, .044], [.035, 1.39, .056], timber)
  box(o, [1.12, 1.443, .044], [.631, .035, .056], timber)
  for (const y of [.14, .8, 1.3]) {
    box(o, [1.12, y, .058], [.53, .06, .012], blue)
    box(o, [1.34, y, .067], [.1, .022, .004], iron)
  }
  rod(o, [.9, .66, .05], [.9, .66, .078], .008, iron, 8)
  turned(o, [[0, 0], [.012, .002], [.021, .012], [.018, .024], [0, .028]], made('#b09a60', .35, .8), .9, .66, .076).rotation.x = Math.PI / 2

  // A cupboard of two panelled leaves.
  const green = new T.MeshStandardMaterial({ map: painted('teal').map, color: '#7ab494', emissive: '#1c4a38', emissiveIntensity: .18, roughness: .75 })
  box(o, [.93, .34, D - .14], [.36, .6, .1], green)
  box(o, [.93, .652, D - .136], [.39, .022, .12], green)
  for (const x of [.84, 1.02]) {
    for (const y of [.09, .59]) box(o, [x, y, D - .086], [.15, .022, .007], green)
    for (const side of [-1, 1]) box(o, [x + side * .064, .34, D - .086], [.022, .476, .007], green)
  }
  box(o, [.93, .34, D - .0875], [.006, .58, .003], '#14261e')
  for (const x of [.905, .955]) rod(o, [x, .36, D - .083], [x, .36, D - .065], .008, '#c8b890', 8)

  // Lidded tins stacked at the left end.
  const enamel = [made('#9a8a78', .4, .4), made('#7c5a48', .45, .4), made('#8a9488', .4, .4)]
  for (const [x, y, rad, i] of [[-1.38, .041, .075, 0], [-1.38, .254, .068, 1], [-1.238, .041, .058, 2]]) {
    turned(o, [[0, 0], [rad * .96, 0], [rad, .008], [rad, .19], [rad * 1.04, .194], [rad * 1.04, .206], [rad * .5, .212], [0, .212]], enamel[i], x, y, D - .09)
    for (const h of [.04, .15]) ring(o, [x, y + h, D - .09], rad, .003, enamel[i]).rotation.x = Math.PI / 2
  }

  // The lining boards along the foot, nailed to a batten.
  const boards = [0, 1, 2, 3, 4, 5].map(k => board(4310 + k))
  box(o, [-.224, .42, D - .11], [1.9, .05, .014], '#3a2a1c')
  for (let i = 0; i < 17; i++) {
    const h = .5 + (i > 8 && i < 13 ? .1 : 0) + r() * .05, x = -1.12 + i * .112, z = D - .09 + r() * .008
    box(o, [x, h / 2 + .045, z], [.102 + r() * .007, h, .018], boards[Math.floor(r() * 6)]).rotation.z = (r() - .5) * .012
    for (const y of [.14, .42]) rod(o, [x + (r() - .5) * .02, y, z + .009], [x, y, z + .014], .0055, '#4a3424', 6)
  }

  // Shelves on iron brackets.
  const wood = painted('sacking', '#6a5038', .5)
  for (const y of [.67, 1.01]) {
    box(o, [-.45, y, .2], [2.1, .02, .26], wood)
    for (const x of [-1.4, -.45, .44]) {
      rod(o, [x, y - .15, .018], [x, y - .014, .018], .006, iron, 6)
      rod(o, [x, y - .14, .018], [x, y - .016, .26], .006, iron, 6)
    }
  }
  household(o, r, -1.45, -.75, .681)
  household(o, r, -.6, .5, .681)
  household(o, r, -1.45, -.75, 1.021)
  household(o, r, -.6, .5, 1.021)

  // A blue checked curtain in pleats on its rod.
  const check = canvasMap(128, 384, c => {
    c.fillStyle = '#5a6c9c'; c.fillRect(0, 0, 128, 384)
    for (let x = 0; x < 128; x += 16) { c.fillStyle = 'rgba(214,218,232,.45)'; c.fillRect(x, 0, 5, 384) }
    for (let y = 0; y < 384; y += 18) { c.fillStyle = 'rgba(20,26,60,.45)'; c.fillRect(0, y, 128, 5) }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(16,14,20,.3)'; c.fillRect(r() * 128, r() * 384, 3, 5) }
  })
  const drape = new T.PlaneGeometry(.23, .9, 32, 16), p = drape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / .23, v = .5 - p.getY(i) / .9
    p.setXYZ(i, p.getX(i) * (.94 + .1 * v), p.getY(i) - (v > .99 ? .012 * Math.sin(u * 19) : 0), Math.sin(u * 31 + v * 1.4) * (.007 + .007 * v))
  }
  drape.computeVertexNormals()
  const curtain = new T.Mesh(drape, new T.MeshStandardMaterial({ map: check, emissive: '#ffffff', emissiveMap: check, emissiveIntensity: .1, roughness: .95, side: T.DoubleSide }))
  curtain.position.set(.735, .92, .096); o.add(curtain)
  rod(o, [.595, 1.385, .096], [.875, 1.385, .096], .006, iron, 8)
  for (let x = .63; x < .85; x += .042) ring(o, [x, 1.38, .096], .011, .0025, iron).rotation.y = Math.PI / 2

  // An enamel basin and a winnowing tray on nails, and the flat wiring with its switch.
  const basin = turned(o, [[0, 0], [.095, 0], [.135, .045], [.147, .05], [.142, .056], [.128, .05], [.09, .012], [0, .012]], made('#c4c0ac', .25, .1), .24, 1.56, .016, 32)
  basin.rotation.x = Math.PI / 2
  ring(o, [.24, 1.56, .067], .146, .004, made('#1c2a48', .3, .4))
  const cane = painted('sacking', '#b08850', .2)
  for (let k = 0; k < 7; k++) ring(o, [-.36, 1.58, .022], .022 + k * .022, .007, cane)
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; rod(o, [-.36, 1.58, .03], [-.36 + Math.cos(a) * .155, 1.58 + Math.sin(a) * .155, .03], .0035, cane, 5) }
  for (const [x, y] of [[.24, 1.71], [-.36, 1.74]]) rod(o, [x, y, .012], [x, y, .04], .005, iron, 6)
  wire(o, [[-1.5, 1.99, .02], [-.6, 1.965, .022], [.3, 1.98, .02], [1.5, 1.955, .022]], .006, '#b8b0a0')
  wire(o, [[.6, 1.974, .03], [.56, 1.7, .022], [.57, 1.48, .024]], .005, '#b8b0a0')
  box(o, [.57, 1.45, .027], [.065, .085, .026], made('#2a1c14', .35))
  rod(o, [.57, 1.45, .04], [.57, 1.465, .056], .006, '#c8c0a8', 8)
}

// Washing on a bamboo pole tied up to the side rails: each piece cut to its own outline and hung in folds.
function washing(o: T.Object3D) {
  const z = .4, west = -1.5, east = 1.5, line = sagging(west, east, 1.7, .022)
  wire(o, Array.from({ length: 13 }, (_, i): XYZ => { const x = west + (east - west) * i / 12; return [x, line(x), z] }), .0095, painted('sacking', '#a88a48', .2))
  for (const x of [-1.2, -.4, .3, 1.1]) ring(o, [x, line(x), z], .0105, .0022, made('#5a4424', .8)).rotation.y = Math.PI / 2
  for (const x of [west, east]) wire(o, [[x, 2.066, z], [x * 1.002, 1.85, z], [x, line(x) + .008, z]], .004, '#6a665c')
  const hang = { line, z: z + .004 }
  cutCloth(o, hang, -1.22, topCut(.46, .62), '#c4948a', 4321, neckband(.46, .62, '#8a5a54'))
  cutCloth(o, hang, -.76, trousersCut(.3, .76), '#4a5468', 4322, seams(.3, .76, '#1c2030aa'))
  cutCloth(o, hang, -.51, sockCut(.24, 1), '#b8b0a0', 4323)
  cutCloth(o, hang, -.35, sockCut(.25, -1), '#b8b0a0', 4324)
  cutCloth(o, hang, .7, vestCut(.3, .54), '#d8d4c6', 4325, neckband(.3, .54, '#a8a498'))
  cutCloth(o, hang, 1.32, clothCut(.25, .6), '#b47c70', 4326, stripes(['#e0d0b8', '#7a3428'], .44, .05, .018))
  overLine(o, { line, z }, 1.01, .29, .68, plain('#c8b898'), 4327, { flap: .3, fold: .03, breeze: .012 })
  pegs(o, line, z, [-1.31, -1.13, -.87, -.65, -.51, -.35, .62, .78, 1.24, 1.4])
}

// Clay and glazed pots with their lime bloom and damp foot, on a railed shelf outside the bars.
function potShelf(o: T.Object3D, r: Random, rusty: T.Material) {
  const z = D + .105
  box(o, [.1, 1.19, D + .137], [1.18, .025, .214], rusty)
  rod(o, [-.485, 1.235, D + .236], [.685, 1.235, D + .236], .005, rusty, 6)
  for (const x of [-.485, .1, .685]) rod(o, [x, 1.2, D + .236], [x, 1.237, D + .236], .005, rusty, 6)
  // Brackets of flat iron clipped to the cage rail.
  for (const x of [-.42, .1, .62]) {
    box(o, [x, 1.09, D + .029], [.022, .174, .006], rusty)
    rod(o, [x, 1.012, D + .033], [x, 1.172, D + .2], .007, rusty, 6)
  }
  const profile = [[0, 0], [.62, 0], [.74, .06], [.94, .3], [1, .55], [.93, .74], [.8, .87], [.82, .9], [.93, .93], [.93, .99], [.85, 1], [.78, .97], [.74, .86]]
  const smooth = new T.SplineCurve(profile.map(([a, b]) => new T.Vector2(a, b))).getPoints(48)
  const soil = made('#2a1e14', 1)
  const pots = [[-.37, .2, .095, '#b06040', 1], [-.15, .16, .078, '#a8765c', 2], [.08, .22, .105, '#8e4a32', 0], [.3, .12, .09, '#3e625a', 2], [.52, .17, .072, '#7c4a38', 1]] as const
  pots.forEach(([x, h, wide, tone, grown], n) => {
    const map = canvasMap(256, 128, c => {
      const q = random(4330 + n)
      c.fillStyle = tone; c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 1400; i++) { c.fillStyle = i % 2 ? 'rgba(30,14,8,.11)' : 'rgba(255,220,190,.07)'; c.fillRect(q() * 256, q() * 128, 1 + q() * 3, 1 + q() * 2) }
      // Lime bloom crusts in a ragged tide above the foot; green damp lies under it.
      for (let i = 0; i < 700; i++) { const px = q() * 256, up = q() * q() * (22 + 20 * Math.sin(px * .07 + n)); c.fillStyle = 'rgba(206,196,172,' + (.06 + q() * .3) + ')'; c.fillRect(px, 112 - up, 1 + q() * 4, 1 + q() * 3) }
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(40,56,30,' + (.2 + q() * .4) + ')'; c.fillRect(q() * 256, 128 - q() * q() * 24, 2 + q() * 5, 2 + q() * 4) }
      for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(24,12,6,.3)'; c.fillRect(q() * 256, 4 + q() * 20, 1 + q() * 3, 20 + q() * 60) }
    })
    const glazed = n === 3
    const clay = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: glazed ? .3 : 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .05, roughness: glazed ? .3 : .92, side: T.DoubleSide })
    turned(o, [[0, 0], [wide * .72, 0], [wide * .8, .012], [wide * .74, .012], [wide * .68, .006], [0, .006]], clay, x, 1.203, z + .01)
    turned(o, smooth.map(v => [v.x * wide, v.y * h]), clay, x, 1.21, z + .01, 28)
    const earth = new T.Mesh(new T.CircleGeometry(wide * .76, 18).rotateX(-Math.PI / 2), soil)
    earth.position.set(x, 1.21 + h * .88, z + .01); o.add(earth)
    if (grown === 1) sprig(o, r, x, 1.21 + h * .88, z + .02, 28, .2, .06)
    if (grown === 2) sprig(o, r, x, 1.21 + h * .88, z + .02, 16, .09, .035)
  })
}

// A hanging pot with its trailing stems, the dry vine along the arches and a small red lamp.
function trailing(o: T.Object3D, r: Random) {
  const leaves = leafFinishes(), dry = made('#6a5030', .9)
  dry.side = T.DoubleSide
  const leaf = (at: XYZ, size: number, m: T.Material) => {
    const mesh = new T.Mesh(leafBlade, m)
    mesh.position.set(...at); mesh.rotation.set((r() - .5) * 1.6, (r() - .5) * 1.6, Math.PI + (r() - .5) * 1.8); mesh.scale.setScalar(size); o.add(mesh)
  }
  const x = .24, y = 1.86, z = .45
  turned(o, [[0, 0], [.05, 0], [.082, .05], [.09, .09], [.096, .095], [.084, .1], [.078, .085]], painted('barecement', '#9a5a40', .3), x, y, z)
  const soil = new T.Mesh(new T.CircleGeometry(.08, 16).rotateX(-Math.PI / 2), made('#2a1e14', 1))
  soil.position.set(x, y + .085, z); o.add(soil)
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + .5; wire(o, [[x + Math.cos(a) * .093, y + .095, z + Math.sin(a) * .06], [x, 2.134, z]], .0025, '#4a4438') }
  for (let s = 0; s < 16; s++) {
    const a = s / 16 * Math.PI * 2 + r() * .3, out = .1 + r() * .09, long = .12 + r() * .3
    const path: XYZ[] = [
      [x + Math.cos(a) * .05, y + .09, z + Math.sin(a) * .03], [x + Math.cos(a) * .11, y + .115 + r() * .04, z + Math.sin(a) * .045],
      [x + Math.cos(a) * out * 1.3, y + .04, z + .03 + Math.abs(Math.sin(a)) * .04], [x + Math.cos(a) * out * 1.4 + (r() - .5) * .06, y + .04 - long, z + .04 + Math.abs(Math.sin(a)) * .03 + (r() - .5) * .02],
    ]
    wire(o, path, .0024, '#44521e')
    const curve = new T.CatmullRomCurve3(path.map(v => new T.Vector3(...v)))
    for (let t = .2; t < 1; t += .085) {
      const at = curve.getPoint(t)
      leaf([at.x + (r() - .5) * .035, at.y + (r() - .5) * .02, at.z + (r() - .5) * .025], .03 + r() * .025, leaves[Math.floor(r() * 3)])
    }
  }
  // Last year's creeper, dead on the ironwork.
  const front = D + .046
  const stem = Array.from({ length: 12 }, (_, i): XYZ => [-1.16 + i * .1 + (r() - .5) * .04, 2.07 - i * .04 + Math.sin(i * 1.7) * .035, front])
  wire(o, stem, .0042, '#3a281a')
  for (const [px, py] of stem) {
    const end: XYZ = [px + (r() - .5) * .14, py - .04 - r() * .11, front + .004]
    wire(o, [[px, py, front], [(px + end[0]) / 2 + (r() - .5) * .06, (py + end[1]) / 2, front + .006], end], .0018, '#4a3420')
    if (r() < .7) leaf(end, .025 + r() * .02, dry)
  }
  // The red lamp hangs on its flex from the top rail.
  const red = new T.MeshStandardMaterial({ color: '#b8301c', emissive: '#801808', emissiveIntensity: .6, roughness: .4 })
  const brass = made('#8a6c30', .4, .8), at = D + .1
  wire(o, [[.46, 2.085, D + .024], [.46, 2.075, at - .02], [.46, 2.045, at]], .003, '#1c1a18')
  turned(o, [[0, 0], [.02, .004], [.042, .025], [.05, .055], [.042, .085], [.02, .106], [0, .11]], red, .46, 1.92, at)
  for (const y of [1.912, 2.026]) turned(o, [[0, 0], [.022, 0], [.024, .01], [.012, .02], [0, .02]], brass, .46, y, at)
  for (let k = 0; k < 7; k++) wire(o, [[.46 + (k - 3) * .004, 1.912, at], [.46 + (k - 3) * .008, 1.85 + r() * .015, at]], .0016, '#a83020')
}

export function archedCage() {
  const o = new T.Group(), r = random(4301), z = D
  const green = painted('grimycream', '#e4ffff', .5)
  const rusty = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#b08a70', roughness: 1, envMapIntensity: .35 })
  rusty.userData.grain = .4
  room(o, r)
  washing(o)

  // Floor slab, rusty drip edge and angle brackets down to the wall.
  box(o, [0, -.02, D / 2 + .02], [W + .14, .12, D + .06], painted('barecement', '#4a4438', 1))
  box(o, [0, -.065, D + .056], [W + .12, .035, .012], rusty)
  for (const x of [-1.42, -.5, .52, 1.42]) {
    box(o, [x, -.35, .007], [.045, .12, .012], rusty)
    rod(o, [x, -.39, .018], [x, -.092, D - .06], .016, rusty, 6)
    box(o, [x, -.089, D / 2], [.04, .014, D - .06], rusty)
  }
  // A low hood under a lapped run of corrugated sheet.
  box(o, [0, 2.16, D / 2 + .03], [W + .16, .05, D + .1], rusty)
  const long = D + .2, sheet = new T.PlaneGeometry(W + .2, long, Math.round((W + .2) / .019), 4).rotateX(-Math.PI / 2)
  const at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), run = at.getZ(i) / long + .5
    at.setXYZ(i, x, 2.216 - .012 * run + .012 * Math.sin(x * Math.PI * 2 / .076) - (run > .99 ? .004 * Math.abs(Math.sin(x * 9)) : 0), run * long)
  }
  sheet.computeVertexNormals()
  const zinc = rusty.clone()
  zinc.color.set('#8a8478'); zinc.side = T.DoubleSide
  o.add(new T.Mesh(sheet, zinc))

  const bar = (a: XYZ, b: XYZ, rad = .009, m: T.Material = green) => rod(o, a, b, rad, m, 8)
  for (let i = 0; i <= 26; i++) { const x = -W / 2 + i * W / 26; bar([x, .04, z], [x, 2.08, z], .0085) }
  for (const x of [-W / 2, -.5, .52, W / 2]) box(o, [x, 1.07, z + .008], [.045, 2.1, .03], green)
  for (const y of [.06, .56, .66, 1.12, 2.08]) box(o, [0, y, z + .012], [W + .04, y === .56 || y === .66 ? .022 : .038, .022], green)
  for (const [a, b] of [[-W / 2, -.5], [-.5, .52], [.52, W / 2]]) {
    const mid = (a + b) / 2, half = (b - a) / 2 - .03
    const arc = (drop: number, rad: number) => wire(o, Array.from({ length: 13 }, (_, i) => {
      const t = i / 12 * Math.PI
      return [mid - Math.cos(t) * (half - drop), 1.56 + Math.sin(t) * (.47 - drop), z + .022] as XYZ
    }), rad, green)
    arc(0, .017); arc(.1, .009)
    bar([a, 1.56, z + .02], [b, 1.56, z + .02], .011)
    for (let x = a + .11; x < b - .05; x += .2) ring(o, [x, 1.46, z + .022], .045, .007, green)
    // Scrolls in the spandrels.
    for (const s of [-1, 1]) ring(o, [mid + s * (half - .09), 1.95, z + .022], .065, .007, green)
  }
  for (let x = -W / 2; x < W / 2 - .1; x += W / 26 * 2) {
    bar([x, .08, z + .006], [x + W / 13, .55, z + .006], .006)
    bar([x + W / 13, .08, z + .006], [x, .55, z + .006], .006)
  }
  for (const x of [-W / 2, W / 2]) {
    for (const y of [.06, .62, 1.12, 2.08]) bar([x, y, .02], [x, y, z], .014)
    for (let k = 1; k < 4; k++) bar([x, .06, k * D / 4], [x, 2.08, k * D / 4])
  }
  // Small scrolls fill the head of the cage between the bars.
  for (let x = -W / 2 + .06; x < W / 2; x += W / 26) for (const [y, a] of [[1.78, 0], [1.99, Math.PI]] as const)
    ring(o, [x, y, z + .018], .038, .0045, green, 4.4).rotation.z = a
  const flake = new T.IcosahedronGeometry(1, 0), rustFlake = made('#6e3e22', .95)
  // Rust breaks through where rails cross the bars, and bleeds down from some.
  for (const y of [.06, .56, .66, 1.12, 2.08]) for (let i = 1; i < 26; i++) {
    if (r() < .6) continue
    const x = -W / 2 + i * W / 26
    const crust = new T.Mesh(flake, rustFlake)
    crust.position.set(x, y, z + .0245); crust.rotation.z = r() * 6.3; crust.scale.set(.004 + r() * .008, .003 + r() * .006, .001); o.add(crust)
    if (r() < .4) { const run = .02 + r() * .05; box(o, [x, y - .022 - run / 2, z + .0095], [.005, run, .002], '#7a4a2a') }
  }

  potShelf(o, r, rusty)
  trailing(o, r)
  return o
}
