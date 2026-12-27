import { shadeLift } from '../../../../components/architecture/self-light'
import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rubble, wornSill, stoneFinish } from '../../../../components/props/worn-stone'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { weather } from '../../../../materials/weathering'
import { painted } from '../../../../materials/painted'
import { gateHalfWidth } from '../tung-tau-tsuen/shops/plan'
import { centerAt, points } from '../tung-tau-tsuen/approach/plan'
import { northExit } from '../../survey/map'
import { foldingGate } from '../../../../components/architecture/folding-gate'
import { barredFrontage } from '../../../../components/architecture/barred-frontage'
import { roomGlow } from '../../../../components/architecture/opening-light'
import { drapedSacking } from '../../../../components/household/draped-sacking'
import { wornSteps } from '../../../../components/architecture/worn-steps'
import { barredOpening } from '../../../../components/architecture/barred-opening'
import { meshWindow } from '../../../../components/architecture/mesh-window'
import { gatePost, stepFlight } from '../../../../components/architecture/gate-post'
import { glazedDoor } from '../../../../components/architecture/glazed-door'
import { balconyGrille } from '../../../../components/architecture/balcony-grille'
import { flakedWall } from '../../../../components/architecture/flaked-wall'
import { patch } from './wall-patches'
import { drumSize, grilleDrum, grilleOpening, stairWell } from './stair-grille'
import { grilleIron } from './grille-iron'
import { barRust, latticeLeaf } from '../../../../components/architecture/lattice-gate'
import { splitCane } from '../../../../components/props/split-cane'
import { enamelPlate } from '../../../../components/signs/enamel/plate'
import { louvreDoor } from '../../../../components/architecture/louvre-door'
import { rollerShutter } from '../../../../components/architecture/roller-shutter'
import { sheetDoor as ribbedDoor } from '../../../../components/architecture/sheet-door'

// Doors, gates and windows studied from reference cutouts (studies-surfaces.json, surfaces-4 to 14).
// Each is a shallow relief flush to a wall. Names and positions are invented.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'

type Paint = (c: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void

// Mottled paint: broad stains, fine grit, runs and a damp foot.
function grime(base: string, seed: number, spots = 'rgba(40,30,20,.35)', pale = 'rgba(210,205,190,.16)'): Paint {
  return (c, w, h) => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 150; i++) {
      const x = r() * w, y = r() * h, R = 6 + r() * r() * w * .4, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? spots : pale); g.addColorStop(1, 'rgba(90,80,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < w * h / 90; i++) { c.fillStyle = i % 2 ? spots : pale; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5) }
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,22,14,.16)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 20 + r() * h * .25) }
    const foot = c.createLinearGradient(0, h * .72, 0, h); foot.addColorStop(0, 'rgba(20,18,12,0)'); foot.addColorStop(1, 'rgba(20,18,12,.55)')
    c.fillStyle = foot; c.fillRect(0, h * .72, w, h * .28)
  }
}

// `fine` paints the same picture with that many times as many pixels, for a surface seen from arm's length.
function plate(o: T.Group, w: number, h: number, x: number, y: number, z: number, paint: Paint, seed = 1, rough = .85, fine = 1) {
  const map = canvasMap(Math.max(64, Math.round(w * 420 * fine)), Math.max(64, Math.round(h * 420 * fine)), c => {
    c.scale(fine, fine)
    paint(c, c.canvas.width / fine, c.canvas.height / fine, random(seed))
  })
  const m = new T.Mesh(new T.PlaneGeometry(w, h),
    new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: rough, alphaTest: .4 }))
  m.position.set(x, y, z)
  o.add(m)
  return m
}

// A block with the painted texture on its front.
function slab(o: T.Group, w: number, h: number, d: number, x: number, y: number, z: number, side: string, paint: Paint, seed = 1) {
  box(o, [x, y, z], [w, h, d], side)
  plate(o, w, h, x, y, z + d / 2 + .0015, paint, seed)
}

// Narrow vertical ribs of a pressed sheet.
function ribs(o: T.Group, w: number, h: number, x: number, y: number, z: number, pitch: number, a: string, b: string) {
  const n = Math.round(w / pitch)
  for (let i = 0; i < n; i++) {
    const px = x - w / 2 + (i + .5) * w / n
    box(o, [px, y, z], [w / n * .9, h, .012], a)
    rod(o, [px, y - h / 2, z + .007], [px, y + h / 2, z + .007], w / n * .22, b)
  }
}

const words = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, step = size * 1.05, down = true) => {
  c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + size + 'px ' + han
  ;[...text].forEach((t, i) => c.fillText(t, down ? x : x + i * step, down ? y + i * step : y))
}





function barredWindow(o: T.Group) {
  named(fitted(o, 1.4, 2.2, .1, g => { barredFrontage(g, { compact: true }); shadeLift(g, .1) }), { door: 'lane-sign-neighbours-door' })
}

function threshold(o: T.Group) {
  // The studied worn steps of P09, sheared into a shallow relief: each tread tips up to show its top and the flight
  // climbs into the dark, up and to the left, beside a leaning green wall.
  plate(o, .92, 2.2, 0, 1.1, .002, (c, w, h, r) => {
    grime('#6d5d4c', 472, 'rgba(14,10,6,.45)', 'rgba(190,165,130,.18)')(c, w, h, r)
    // The far wall of the well: old render, patched pale in places and cracked.
    for (let i = 0; i < 40; i++) { const x = w * (.45 + r() * .55), y = r() * h * .85, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(178,162,138,.4)' : 'rgba(40,30,20,.45)'); g.addColorStop(1, 'rgba(120,100,80,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    c.strokeStyle = 'rgba(24,16,10,.7)'; c.lineWidth = 2
    for (let i = 0; i < 6; i++) { let x = w * (.55 + r() * .4), y = r() * h * .7; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 8; k++) c.lineTo(x += (r() - .5) * 26, y += 6 + r() * 24); c.stroke() }
    const dark = c.createRadialGradient(w * .2, h * .08, 10, w * .2, h * .2, h * .5); dark.addColorStop(0, 'rgba(6,4,3,.97)'); dark.addColorStop(1, 'rgba(10,7,5,0)')
    c.fillStyle = dark; c.fillRect(0, 0, w, h)
    // No light reaches the head of the well.
    const head = c.createLinearGradient(0, 0, 0, h * .34); head.addColorStop(0, 'rgba(4,3,2,.96)'); head.addColorStop(1, 'rgba(8,6,4,0)')
    c.fillStyle = head; c.fillRect(0, 0, w, h * .34)
  })
  const steps = new T.Group()
  wornSteps(steps, { width: .7, steps: 7, rise: .13, going: .22 })
  const sill = wornSill(.78, .14, .16, 17, stoneFinish('#8a8476', .6))
  sill.position.set(.04, 0, .15)
  sill.rotation.y = Math.PI
  o.add(sill)
  const flight = new T.Group()
  flight.add(steps)
  flight.matrixAutoUpdate = false
  flight.matrix.set(1, 0, .34, .14, 0, 1, -.62, .1, 0, 0, .075, .128, 0, 0, 0, 1)
  o.add(flight)
  // The leaning side wall, pale green, mottled and rubbed bare.
  plate(o, .5, 2.2, -.33, 1.1, .175, (c, w, h, r) => {
    c.beginPath(); c.moveTo(0, h * .11); c.lineTo(w * .46, h * .17); c.lineTo(w * .99, h * .88); c.lineTo(w * .6, h); c.lineTo(0, h); c.clip()
    grime('#7d8268', 481, 'rgba(52,44,26,.55)', 'rgba(224,226,196,.34)')(c, w, h, r)
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(40,40,24,.5)' : 'rgba(220,222,196,.5)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 4) }
    // Pitted render, with bites out of the outer edge.
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(34,32,18,' + (.3 + r() * .5) + ')'; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * r() * 9, 1 + r() * r() * 7, r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 40; i++) { const k = r(); c.fillStyle = '#3b382a'; c.beginPath(); c.arc(w * (.46 + k * .53) - r() * 4, h * (.17 + k * .71), 1 + r() * 7, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(30,24,16,.8)'; c.lineWidth = 9; c.beginPath(); c.moveTo(w * .46, h * .17); c.lineTo(w * .99, h * .88); c.stroke()
  })
  // Broken mortar and grit lie at the foot, and loose stone against the wall.
  const spoil = random(483)
  for (let i = 0; i < 40; i++) {
    const k = spoil(), lump = rubble(.008 + spoil() * spoil() * .045, 1 + i % 12, stoneFinish(['#5c5245', '#6b6055', '#4a4238'][i % 3], .9))
    lump.position.set(-.34 + spoil() * .8, lump.userData.sink + (i % 3 ? 0 : k * k * .03), .2 + spoil() * .09)
    lump.rotation.set(spoil() * .5, spoil() * 6, spoil() * .5)
    o.add(lump)
  }
  // Fragments of the old stone nosing still set in the treads, polished pale, fading into the dark.
  for (let i = 0; i < 5; i++) {
    const fit = 1.16 - i * .07, y = .13 * (i + 1), z = -.22 * i - .2, edge = random(520 + i)
    const tone = new T.Color('#96876e').multiplyScalar(Math.max(.3, 1 - i * .15))
    const stone = stoneFinish('#' + tone.getHexString(), .5)
    for (let x = -.31; x < .27;) {
      const long = .12 + edge() * .2, wide = Math.min(long, .31 - x) - .012
      const nose = wornSill(wide * fit, .026, .07, i * 11 + Math.round(x * 40), stone)
      nose.rotation.y = Math.PI
      nose.position.set((x + wide / 2) * fit - .011 * i * i, y - .02 - edge() * .004, z + .04)
      steps.add(nose)
      x += long
    }
  }
  // The doorway is broken out of the render: a sagging concrete head and a jamb of uneven blocks, both standing
  // proud of the well, so the flight is seen through an opening.
  const rough = [stoneFinish('#6e685c', .9), stoneFinish('#57524a', .9), stoneFinish('#7c7768', .85)]
  const lintel = wornSill(1.1, .15, .19, 61, rough[0])
  lintel.position.set(0, 2.24, .08); lintel.rotation.z = -.018; o.add(lintel)
  const block = random(487)
  for (let y = 0, i = 0; y < 2.16; i++) {
    const tall = Math.min(2.17 - y, .2 + block() * .3)
    const jamb = wornSill(tall - .006, .09 + block() * .035, .13 + block() * .05, 63 + i, rough[i % 3])
    jamb.rotation.z = Math.PI / 2 + (block() - .5) * .025
    jamb.position.set(.475 + (block() - .5) * .018, y + tall / 2, .06)
    o.add(jamb)
    y += tall
  }
  // Chips of render still cling round the head.
  for (let i = 0; i < 44; i++) {
    const lump = rubble(.008 + block() * block() * .032, 1 + i % 12, rough[i % 3])
    lump.position.set(-.5 + block() * 1.02, 2.3 + block() * block() * .09, .03 + block() * .08)
    lump.rotation.set(block() * 3, block() * 3, block() * 3)
    o.add(lump)
  }
  // An iron pipe handrail on three cranked brackets follows the flight into the well.
  const rail = new T.MeshStandardMaterial({ color: '#8a7a66', metalness: .6, roughness: .32 })
  const foot: [number, number, number] = [.37, .8, .19], head: [number, number, number] = [.02, 1.62, .19]
  rod(o, foot, head, .017, rail, 12)
  for (const k of [.06, .5, .94]) {
    const at = foot.map((v, j) => v + (head[j] - v) * k) as [number, number, number]
    const wallAt: [number, number, number] = [at[0] + .045, at[1] - .045, .03]
    rod(o, [at[0], at[1] - .012, at[2]], [wallAt[0], wallAt[1], at[2]], .007, rail, 8)
    rod(o, [wallAt[0], wallAt[1], at[2]], wallAt, .007, rail, 8)
    rod(o, wallAt, [wallAt[0], wallAt[1], .045], .025, rail, 12)
  }
  rod(o, [-.46, 1.8, .2], [.16, 2.02, .12], .03, '#a9a28c')
  rod(o, [-.46, 1.87, .19], [.1, 2.05, .12], .011, '#77705e')
  for (let i = 0; i < 26; i++) box(o, [-.12 + spoil() * .09, 1.92 + spoil() * .09 - (i % 4) * .02, .17 + spoil() * .04], [.012 + spoil() * .03, .006 + spoil() * .014, .006], ['#8c8170', '#6a2e20', '#3a332a'][i % 3]).rotation.z = spoil() * 3
  for (const [x, len] of [[-.1, .2], [-.04, .13]]) wire(o, [[x, 1.93, .19], [x + .02, 1.93 - len * .5, .2], [x - .01, 1.93 - len, .19]], .003, '#5a5244')
  wire(o, [[-.3, 2.12, .1], [-.2, 1.9, .2], [-.27, 1.82, .2], [-.18, 1.73, .18]], .004, '#2a1c14')
  wire(o, [[-.46, 1.86, .2], [-.14, 1.94, .17], [.2, 2.08, .1]], .006, '#4a4034')
}

// The barred opening across from the folding gate (moma96, left edge), with the grime where it meets the paving.
function barredStair(o: T.Group) {
  o.add(barredOpening())
  footShade(o, .84, 0, .012, .2, .02)
}

function stairWindow(o: T.Group) {
  plate(o, 1.14, 2.245, 0, 1.128, .004, (c, w, h, r) => {
    // Old limewash, near white, flecked with black mould and rubbed through in small chips.
    c.fillStyle = '#dbd9d0'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h, R = 5 + r() * r() * 50, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(120,108,80,.14)' : 'rgba(255,255,250,.35)'); g.addColorStop(1, 'rgba(200,196,180,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 2600; i++) { c.fillStyle = 'rgba(38,36,28,' + (.2 + r() * .6) + ')'; c.beginPath(); c.arc(r() * w, r() * h, r() * r() * r() * 4, 0, 7); c.fill() }
    // Black water has run from the sill and the pipe clips, and green mould climbs out of the wet foot.
    for (let i = 0; i < 90; i++) {
      const x = w * (.12 + r() * .86), y = h * (i % 3 ? .71 : .08) + r() * 14, long = 18 + r() * r() * h * .2, f = c.createLinearGradient(0, y, 0, y + long)
      f.addColorStop(0, 'rgba(46,42,30,' + (.14 + r() * .3) + ')'); f.addColorStop(1, 'rgba(70,64,44,0)')
      c.fillStyle = f; c.fillRect(x, y, 1 + r() * r() * 6, long)
    }
    const damp = c.createLinearGradient(0, h * .74, 0, h)
    damp.addColorStop(0, 'rgba(70,66,48,0)'); damp.addColorStop(1, 'rgba(48,46,30,.72)')
    c.fillStyle = damp; c.fillRect(0, h * .74, w, h * .26)
    for (let i = 0; i < 2400; i++) { const up = r() * r(); c.fillStyle = i % 3 ? 'rgba(52,62,32,.45)' : 'rgba(24,22,14,.55)'; c.beginPath(); c.arc(r() * w, h * (1 - up * .3), .5 + r() * r() * 3.4 * (1 - up), 0, 7); c.fill() }
    // Hairline cracks run out from the corners of the opening.
    c.strokeStyle = 'rgba(60,54,40,.65)'; c.lineWidth = 1.4
    for (const [u, v, dx, dy] of [[.36, .17, -.012, -.014], [.93, .2, .006, -.016], [.38, .72, -.014, .016], [.9, .73, .008, .018]]) {
      let x = u * w, y = v * h; c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) c.lineTo(x += (dx + (r() - .5) * .014) * w, y += (dy + (r() - .5) * .012) * h)
      c.stroke()
    }
    // Sand in the render shows through the thin wash, and the brush has left its strokes in it.
    for (let i = 0; i < 14000; i++) { c.fillStyle = i % 2 ? 'rgba(60,54,40,' + (.06 + r() * .22) + ')' : 'rgba(255,253,240,' + (.15 + r() * .35) + ')'; c.fillRect(r() * w, r() * h, .5 + r(), .5 + r()) }
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(90,82,60,.07)' : 'rgba(255,253,244,.16)'; c.fillRect(r() * w, r() * h, 1 + r() * 2, 14 + r() * 46) }
  }, 1, .9, 2)
  // The studied window of P38, pressed close to the wall, its pipe running to the floor.
  const window = new T.Group()
  meshWindow(window, { width: .72, height: 1.18, fixings: true, stair: true })
  window.position.set(.22, .68, .032); window.scale.z = .6
  o.add(window)
  window.traverse(part => {
    const g = (part as T.Mesh).geometry as T.BoxGeometry | undefined
    if (g?.parameters?.height === .235) part.userData.doc = 'lane-sign-no-littering'
  })
  // The wall turns a corner at the left, and the conduit rakes down to it from under the stair above.
  plate(o, .17, 2.245, -.485, 1.128, .006, grime('#b9b6aa', 505, 'rgba(70,60,40,.28)'))
  rod(o, [-.4, .15, .012], [-.4, 2.25, .012], .006, '#8d8a7c')
  rod(o, [-.43, 2.24, .07], [-.19, 1.99, .06], .019, '#c3c1b4')
  // Saddle clips pin the conduit, each with two screw heads.
  for (const y of [.32, .74, 1.86, 2.14]) {
    box(o, [-.4, y, .016], [.05, .018, .012], '#6b6658')
    for (const s of [-1, 1]) rod(o, [-.4 + s * .018, y, .018], [-.4 + s * .018, y, .026], .0042, '#3a352c', 8)
  }
  // Below the sill the limewash has dropped off the wet foot of the wall, showing grey render.
  for (const [x, y, wide, tall, seed] of [[.16, .4, .36, .24, 507], [.43, .24, .17, .2, 508], [.47, 2.06, .14, .11, 509]]) {
    const fallen = patch('stairplaster', wide, tall, seed, '#b7b0a0', y)
    fallen.position.set(x, y, .006)
    o.add(fallen)
  }
  // Rusty runs weep from the sill fixings.
  for (const [x, long] of [[-.04, .14], [.5, .09]]) box(o, [x, .62 - long / 2, .0062], [.005, long, .001], '#8a6a4c')
  // Coarse sacking and a mustard cloth, bunched on a red iron hook. They hang clear of the conduit and its
  // clips, and ride out over the drain pipe where they cross it.
  const hung = o.children.length
  const nail: [number, number] = [-.64, 1.43]
  drapedSacking(o, [
    // A sack with its left edge hauled back up to the hook and a grey cloth behind; over them a second sack and
    // a short mustard rag, each slung from the hook to a nail beside it, so their folds hang in loops.
    { at: [-.455, 1.508, .07], wide: .46, long: 1, tone: '#9a8052', gather: .13, hitch: [0, .66, -.5, 1.44], hessian: true },
    { at: [-.43, 1.498, .088], wide: .3, long: .74, tone: '#827e73', gather: .09, hitch: [1, .6, -.43, 1.45] },
    { at: [-.43, 1.49, .104], wide: .34, long: .5, tone: '#a8905e', gather: .1, swag: nail, hessian: true },
    { at: [-.44, 1.478, .124], wide: .24, long: .36, tone: '#96722f', gather: .06, hitch: [0, .7, -.625, 1.432] },
  ], (x, y) => {
    // The drain pipe runs down at x = -.31 below the window's head, then cranks to the right.
    const pipe = y < 1.18 ? -.312 : y < 1.42 ? -.312 + (y - 1.18) / .24 * .072 : -.236
    return Math.abs(x - pipe) < .034 ? .09 : .036
  })
  // A screwed plate, a bent arm through the heads of the cloths and a turned-up end to hold them.
  const iron = new T.MeshStandardMaterial({ color: '#6e2a1c', metalness: .45, roughness: .55 })
  const bare = new T.MeshStandardMaterial({ color: '#4b3a2c', metalness: .6, roughness: .45 })
  box(o, [-.455, 1.53, .012], [.036, .09, .008], iron)
  for (const y of [1.5, 1.56]) rod(o, [-.455, y, .016], [-.455, y, .022], .007, bare, 10)
  // The second nail, bent up, that the looser cloths are caught on.
  box(o, [nail[0], nail[1], .0015], [.026, .04, .005], '#4b3a2c')
  rod(o, [nail[0], nail[1], .002], [nail[0], nail[1] + .004, .118], .0055, iron, 8)
  rod(o, [nail[0], nail[1] + .004, .118], [nail[0], nail[1] + .03, .128], .0045, bare, 8)
  const arm = new T.CatmullRomCurve3([[-.455, 1.535, .016], [-.455, 1.52, .06], [-.455, 1.49, .104], [-.455, 1.482, .14], [-.455, 1.5, .16], [-.455, 1.535, .162]].map(p => new T.Vector3(...p)))
  o.add(new T.Mesh(new T.TubeGeometry(arm, 40, .0065, 10), iron))
  const knob = new T.Mesh(new T.SphereGeometry(.0085, 12, 8), bare)
  knob.position.set(-.455, 1.536, .162)
  o.add(knob)
  for (const part of o.children.slice(hung)) tag(part, 'lane-hung-cloth')
  // Where the wall meets the paving: a soft dark line and the limewash that has dropped there.
  footShade(o, 1.14, 0, .004, .16, .006)
  const fell = random(523)
  const flakes = ['#b9b6a8', '#8d8474', '#57524a'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, flatShading: true }))
  for (let i = 0; i < 70; i++) {
    const size = .004 + fell() * fell() * .014
    const chip = new T.Mesh(new T.DodecahedronGeometry(size, 0), flakes[i % 3])
    chip.scale.set(1.3, .4, 1)
    chip.position.set(-.52 + fell() * 1.04, .006 + size * .42, .03 + fell() * fell() * .11)
    chip.rotation.y = fell() * 3
    o.add(chip)
  }
}

function balconyGrilles(o: T.Group) {
  // The studied cage (P41), drawn down to the lane wall with its depth pressed nearly flat.
  const cage = new T.Group()
  balconyGrille(cage, { squash: .27 / .16 })
  cage.scale.set(.27, .27, .16)
  cage.position.set(0, .82, .156)
  o.add(cage)
  // Name the washing, pots, rack and hood for the narration.
  for (const part of cage.children) {
    const mesh = part as T.Mesh
    if (!mesh.isMesh) continue
    const { x, y, z } = mesh.position, kind = mesh.geometry.type
    const id = mesh.name === 'washing' || kind === 'PlaneGeometry' ? 'lane-balcony-washing'
      : mesh.name === 'hood' ? 'lane-balcony-hood'
        : mesh.name === 'pots' ? 'lane-balcony-pots'
          : mesh.name === 'shelf' ? 'lane-balcony-shelf' : ''
    if (id) tag(mesh, id)
  }
}

// The studied components are built to their own size. This stands one on the spot a relief had: centred, on the floor,
// shrunk only if it is wider or taller than the spot, and pressed back to `proud` of the wall.
function fitted(o: T.Group, w: number, h: number, proud: number, build: (g: T.Group) => void) {
  const g = new T.Group()
  build(g)
  const b = new T.Box3().setFromObject(g), size = b.getSize(new T.Vector3())
  const k = Math.min(1, w / size.x, h / size.y), deep = Math.min(k, proud / size.z)
  g.scale.set(k, k, deep)
  g.position.set(-(b.min.x + b.max.x) / 2 * k, -b.min.y * k, .002 - b.min.z * deep)
  o.add(g)
  return g
}

// The dark where a wall fitting meets the paving: black against the wall, gone a hand's width out.
function footShade(o: T.Group, wide: number, x: number, y: number, out: number, z = 0) {
  const map = canvasMap(256, 64, c => {
    const f = c.createLinearGradient(0, 0, 0, 64)
    f.addColorStop(0, 'rgba(6,5,4,.9)'); f.addColorStop(.45, 'rgba(6,5,4,.5)'); f.addColorStop(1, 'rgba(6,5,4,0)')
    c.fillStyle = f; c.fillRect(0, 0, 256, 64)
    c.globalCompositeOperation = 'destination-in'
    const ends = c.createLinearGradient(0, 0, 256, 0)
    ends.addColorStop(0, 'rgba(0,0,0,0)'); ends.addColorStop(.12, '#000'); ends.addColorStop(.88, '#000'); ends.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = ends; c.fillRect(0, 0, 256, 64)
  })
  // Without this the dark top row is filtered into the outer edge and draws a line across the paving.
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const shade = new T.Mesh(new T.PlaneGeometry(wide, out), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  shade.rotation.x = -Math.PI / 2
  shade.position.set(x, y, z + out / 2)
  o.add(shade)
}

// Names the parts a component calls 'sign' or 'board' for tap narration.
function named(g: T.Object3D, ids: Record<string, string>) {
  g.traverse(part => { if (ids[part.name]) part.userData.doc = ids[part.name] })
}

function sheetDoor(o: T.Group) {
  fitted(o, .6, 2.2, .08, g => ribbedDoor(g, { gap: false }))
  // Damp dirt darkens the paving just clear of the sill and posts.
  footShade(o, .62, 0, .005, .15, .067)
}

function panelDoor(o: T.Group) {
  named(fitted(o, 1, 2.45, .12, g => glazedDoor(g, { compact: true, couplet: '\u{8857}\u{574a}\u{50f9}\u{9322}', trade: '\u{5229}\u{6c11}\u{5f71}\u{8863}', sign: '\u{5229}\u{6c11}\u{5f71}\u{8863}\u{793e}' })), { sign: 'lane-sign-lee-man' })
}

function lattice(o: T.Group) {
  // P40: a dark iron leaf under a slanting brace, and beside it a screen of split bamboo bound with wire.
  roomGlow(o, .62, 1.4, { x: -.2, y: .7, z: .002, seed: 421, tone: [235, 190, 125], lampAt: [.6, .34], floor: .8 })
  const leaf = fitted(o, .66, 1.75, .09, g => latticeLeaf(g, { width: .66, height: 1.32, rise: .2, pairs: 5, lashes: 11 }))
  leaf.position.x -= .19
  // Old brown iron, rubbed pale where hands draw the leaf across; each tone of the casting keeps its own shade.
  leaf.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.isMeshStandardMaterial) return
    const lit = m.clone(); lit.color.multiply(new T.Color(1.15, 1.02, .9)); lit.metalness = .55; lit.roughness = .36; mesh.material = lit
  })
  latticeSurround(o)
  const r = random(422)
  // Shadow and grime pool along the foot of the gate, over the kerb stones.
  const shade = canvasMap(256, 64, c => { const f = c.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(8,6,4,.92)'); f.addColorStop(.55, 'rgba(8,6,4,.8)'); f.addColorStop(1, 'rgba(8,6,4,0)'); c.fillStyle = f; c.fillRect(0, 0, 256, 64)
    c.globalCompositeOperation = 'destination-in'
    const ends = c.createLinearGradient(0, 0, 256, 0)
    ends.addColorStop(0, 'rgba(0,0,0,0)'); ends.addColorStop(.18, '#000'); ends.addColorStop(.82, '#000'); ends.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = ends; c.fillRect(0, 0, 256, 64)
  })
  const pool = new T.Mesh(new T.PlaneGeometry(1.2, .46), new T.MeshStandardMaterial({ map: shade, transparent: true, depthWrite: false, roughness: 1 }))
  pool.rotation.x = -Math.PI / 2; pool.position.set(-.42, .14, .23); o.add(pool)
  // A far run of the same ironwork carries on past the screen, into the passage.
  const far = new T.Group(); o.add(far)
  const farScale = barRust(424)
  const farIron = new T.MeshStandardMaterial({ color: '#453b31', map: farScale, bumpMap: farScale, bumpScale: 2, roughness: .5, metalness: .45 })
  const farWire = new T.MeshStandardMaterial({ color: '#817a6c', map: farScale, roughness: .42, metalness: .55 })
  for (let i = 0; i < 13; i++) {
    const x = .5 + i * .045, z = .05 + (i % 2) * .008
    wire(far, [[x, .1, z], [x + (i % 2 ? .02 : -.02), .55, z], [x, .9, z], [x + (i % 2 ? .015 : -.015), 1.25, z], [x, 1.58, z]], .0075, farIron)
  }
  for (const y of [.14, .9, 1.55]) rod(far, [.48, y, .075], [1.06, y, .075], .012, farIron)
  // Wire is wound where two bowed bars come together: each odd bar and the next, at the two bends.
  for (let i = 1; i < 12; i += 2) for (const [y, bow] of [[.55, .02], [1.25, .015]]) {
    if (r() < .5) continue
    const mid = .5 + i * .045 + .0225, wide = (.045 - bow * 2) / 2 + .0115
    wire(far, Array.from({ length: 25 }, (_, k) => { const a = k / 8 * Math.PI * 2; return [mid + Math.cos(a) * wide, y + k * .0008 - .01, .054 + Math.sin(a) * .0165] as [number, number, number] }), .0022, farWire)
  }
  const scale = barRust(425)
  rod(o, [-.56, .98, .13], [.12, 1.5, .13], .03, new T.MeshStandardMaterial({ color: '#4c453c', map: scale, bumpMap: scale, bumpScale: 2, roughness: .5, metalness: .4 }), 14)
  // Its ends are capped and bolted through.
  for (const [x, y] of [[-.56, .98], [.12, 1.5]]) rod(o, [x, y, .15], [x, y, .172], .016, '#7d6a54', 6)
  // A sheet of rusted tin, ribbed and nailed, closes the gap over the leaf.
  const tin = new T.MeshStandardMaterial({ color: '#77695a', map: scale, bumpMap: scale, bumpScale: 2, roughness: .6, metalness: .45 })
  box(o, [-.2, 1.43, .012], [.62, .3, .012], tin)
  for (let x = -.48; x < .1; x += .052) rod(o, [x, 1.29, .018], [x + .003, 1.575, .018], .01, tin, 8)
  for (let x = -.47; x < .1; x += .104) rod(o, [x, 1.545, .024], [x, 1.545, .033], .006, '#3a2e24', 6)
  rod(o, [-.56, 1.01, .155], [.12, 1.53, .155], .006, '#7a756a', 6)
  // The screen stands out from the wall at a slant, as a second leaf swung back.
  const screen = new T.Group()
  o.add(screen)
  // Each split cane has weathered its own way: straw, umber, grey where the rain reaches, a few still greenish.
  const tones = ['#a08a55', '#6d5332', '#8d8874', '#b59c66', '#4e3f28', '#7b7446', '#93774a']
  const canes = Array.from({ length: 34 }, (_, i) => {
    const x = .15 + i * .011, z = .045 + (i % 2) * .012 + i * .004
    const radius = .0049 + r() * .0016, snapped = i === 11 || i === 27
    // The first canes rest on the sill and stop under the concrete head.
    const foot = i < 6 ? .075 + r() * .012 : .008 + r() * .045
    const top = i < 6 ? 1.5 + r() * .025 : snapped ? 1.02 + r() * .3 : 1.6 - i * .003 + r() * .1
    const bow = (r() - .5) * .014, lean = (r() - .5) * .006
    const points = [0, .33, .66, 1].map((t, k) => [x + (k % 3 ? bow + (r() - .5) * .004 : k ? lean : -lean), foot + (top - foot) * t, z] as [number, number, number])
    const turn = r() < .2 ? Math.PI + (r() - .5) * .9 : (r() - .5) * 1.3
    const at = splitCane(screen, points, { radius, seed: 430 + i, tone: tones[Math.floor(r() * tones.length)], turn })
    return { at, radius, top }
  })
  const lacingScale = barRust(427)
  const lacings = ['#7a7264', '#66442f'].map(color => new T.MeshStandardMaterial({ color, map: lacingScale, roughness: .45, metalness: .55 }))
  for (const [level, slope] of [[.36, .03], [.78, -.02], [1.2, .04], [1.44, -.02]]) {
    const height = (k: number) => level + slope * Math.sin(k / 33 * Math.PI)
    // Two wires laced through the screen, one passing in front of a cane where the other goes behind.
    lacings.forEach((finish, strand) => {
      const points: [number, number, number][] = []
      canes.forEach((cane, k) => {
        if (height(k) > cane.top - .02) return
        const front = (k + strand) % 2 === 0, y = height(k) + (strand ? -.004 : .004) + (r() - .5) * .004
        const p = cane.at(y)
        points.push([p.x, y, p.z + (front ? cane.radius * 1.25 + .002 : -cane.radius * .3 - .002)])
      })
      wire(screen, points, .0018, finish)
    })
    // Knotted off round the outer cane, both tails left hanging.
    const last = canes[33], p = last.at(height(33)), R = last.radius + .0035
    wire(screen, Array.from({ length: 21 }, (_, k) => { const a = k / 8 * Math.PI * 2; return [p.x + Math.sin(a) * R, p.y - .004 + k * .0004, p.z + Math.cos(a) * R] as [number, number, number] }), .0018, lacings[0])
    for (const [dx, drop] of [[.01, .045], [.019, .025]]) wire(screen, [[p.x, p.y, p.z + R], [p.x + dx * .6, p.y - .012, p.z + R + .006], [p.x + dx, p.y - drop - r() * .02, p.z + R]], .0016, lacings[0])
  }
  screen.rotation.set(0, -.55, -.05)
  screen.position.set(.15 - .15 * Math.cos(.55), 0, .15 * Math.sin(-.55) + .02)
  // Bright worn paving runs past the screen, scored by a drain line.
  const paving = new T.Group(); o.add(paving)
  // Its edge wears away into the darker ground.
  const worn = canvasMap(512, 384, c => {
    const w = 512, h = 384
    grime('#aaa597', 423, 'rgba(70,62,48,.3)', 'rgba(240,238,228,.4)')(c, w, h, random(423))
    c.globalCompositeOperation = 'destination-in'; c.setTransform(1, 0, 0, h / w, 0, 0)
    const fade = c.createRadialGradient(w * .46, w / 2, w * .12, w * .46, w / 2, w * .45)
    fade.addColorStop(0, '#000'); fade.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = fade; c.fillRect(0, 0, w, w)
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'
  })
  const floor = new T.Mesh(new T.PlaneGeometry(1.9, 1.3), new T.MeshStandardMaterial({ map: worn, transparent: true, depthWrite: false, roughness: .8 }))
  floor.rotation.x = -Math.PI / 2; floor.position.set(.9, .014, .6); paving.add(floor)
  rod(paving, [.4, .018, .1], [.84, .018, .84], .009, '#4a453a')
  for (const [a, b] of [[[.66, .018, .5], [1.08, .018, .42]], [[.8, .018, .58], [.95, .018, .6]]] as const) rod(paving, [...a], [...b], .006, '#4f4a3e')
}

function shutter(o: T.Group) {
  named(fitted(o, 1.24, 2.5, .12, g => rollerShutter(g, { width: .66, height: 1.86, gate: .2, compact: true })), { sign: 'lane-sign-world-dental', board: 'lane-sign-chan-dentist' })
  footShade(o, 1.12, 0, .006, .2, .03)
}

// The folding gate and the post with its drain pipe, side by side as in the photo.
function metalGate(o: T.Group) {
  const post = new T.Group()
  const leaves = new T.Group(); leaves.position.x = -.34; post.add(leaves)
  foldingGate(leaves, { width: .4, height: 2.24, leaves: 4, seed: 19, band: true })
  gatePost(post, { height: 2.3, wall: .48 })
  // The steel of the leaves is painted pale, and whiter where it has been rubbed.
  leaves.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.isMeshStandardMaterial || !m.map) return
    const pale = m.clone(); pale.color.setRGB(1.9, 1.95, 2.15); pale.metalness = .1
    mesh.material = pale
  })
  const pipe = new T.MeshStandardMaterial({ color: '#2c2e38', roughness: .35, metalness: .4 })
  for (const [from, to, radius] of [[.3, 2.3, .027], [.2, .52, .05], [.5, .55, .062]]) { const m = new T.Mesh(new T.CylinderGeometry(radius, radius, to - from, 14), pipe); m.position.set(.2, (from + to) / 2, .025); post.add(m) }
  // Galvanised clips and couplings hold the hose and pipe to the post.
  const clip = new T.MeshStandardMaterial({ color: '#787d86', roughness: .38, metalness: .7 })
  for (const [y, radius] of [[.34, .056], [.52, .066], [.82, .033], [1.38, .033], [1.96, .033]]) {
    const band = new T.Mesh(new T.CylinderGeometry(radius, radius, .026, 14), clip)
    band.position.set(.2, y, .025); post.add(band)
    const lug = new T.Mesh(new T.BoxGeometry(.03, .02, .02), clip)
    lug.position.set(.2 + radius, y, .025); post.add(lug)
  }
  // Its own depth: the hoses keep their round and the silt heap stands a little way into the lane.
  post.scale.z = .5
  post.position.set(-.08, 0, .07)
  o.add(post)
  // Outside the squashed group, so the treads keep their depth.
  const steps = new T.Group(); steps.position.x = post.position.x; stepFlight(steps, 143); o.add(steps)
  gateIronwork(o)
}

// What holds and locks the folding gate: a weathered lintel and pressed head hood, a chain and padlock,
// iron saddles over the hoses, and rust bled down from the fixings.
function gateIronwork(o: T.Group) {
  const r = random(431)
  const iron = new T.MeshStandardMaterial({ color: '#5a564e', roughness: .45, metalness: .6 })
  const rust = new T.MeshStandardMaterial({ color: '#7a4a2e', roughness: .75, metalness: .25 })
  const steel = new T.MeshStandardMaterial({ color: '#6f706a', roughness: .46, metalness: .7 })
  // The head bar is scaled and blotched, with old black paint left in places.
  const scale = canvasMap(512, 32, c => {
    const q = random(437)
    c.fillStyle = '#6b4330'; c.fillRect(0, 0, 512, 32)
    for (let i = 0; i < 500; i++) { c.fillStyle = ['rgba(38,22,16,.6)', 'rgba(150,82,38,.45)', 'rgba(28,28,30,.55)', 'rgba(150,132,116,.25)'][i % 4]; c.beginPath(); c.arc(q() * 512, q() * 32, .5 + q() * q() * 9, 0, 7); c.fill() }
  })
  const bar = new T.MeshStandardMaterial({ map: scale, bumpMap: scale, bumpScale: 1.5, roughness: .72, metalness: .3 })
  const lintel = wornSill(.86, .13, .17, 29, stoneFinish('#8f887a', .85))
  lintel.position.set(-.38, 2.36, .06)
  o.add(lintel)
  box(o, [-.4, 2.305, .11], [.66, .1, .07], iron)
  rod(o, [-.73, 2.255, .145], [-.07, 2.255, .145], .012, bar)
  for (let x = -.69; x < -.08; x += .115) {
    rod(o, [x, 2.32, .145], [x, 2.32, .154], .009, steel, 8)
    box(o, [x + (r() - .5) * .02, 2.3 - .04 * r(), .1462], [.005, .03 + r() * .05, .001], rust)
  }
  chainLock(o)
  // Grit washed against the foot of the sill, each crumb resting on the floor.
  const grit = ['#85795f', '#5c5344', '#9a917e'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, flatShading: true }))
  const q = random(439)
  for (let i = 0; i < 70; i++) {
    const size = .0018 + q() * q() * .0055
    const crumb = new T.Mesh(new T.DodecahedronGeometry(size, 0), grit[i % 3])
    crumb.scale.set(1.3, .5, 1)
    crumb.position.set(-.61 + q() * .37, size * .5, .115 + q() * q() * .07)
    crumb.rotation.y = q() * 3
    o.add(crumb)
  }
  // Two flat saddles strap the hoses to the wall, each with a screw at either end.
  for (const [y, from, to, z] of [[1.55, .26, .66, .09], [.8, .17, .54, .14]]) {
    box(o, [(from + to) / 2, y, z], [to - from, .032, .012], iron)
    for (const x of [from + .025, to - .025]) {
      box(o, [x, y, z / 2], [.02, .032, z], iron)
      rod(o, [x, y, z + .006], [x, y, z + .014], .01, steel, 8)
    }
    box(o, [from + .02, y - .09, .008], [.007, .15, .001], rust)
  }
  footShade(o, 1.5, -.05, .012, .34, .04)
}

// A chain from a staple on each outer leaf of the folding gate, the two ends locked together by a padlock. It
// hangs just clear of the front folds of the leaves, which stand 87 mm off the wall.
function chainLock(o: T.Group) {
  const r = random(433)
  const iron = new T.MeshStandardMaterial({ color: '#3f3b36', roughness: .55, metalness: .65 })
  // Old zinc gone grey, with rust in patches.
  const map = canvasMap(128, 64, c => {
    c.fillStyle = '#8b8982'; c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 260; i++) { c.fillStyle = ['rgba(92,48,22,.5)', 'rgba(30,26,22,.45)', 'rgba(196,194,186,.3)'][i % 3]; c.beginPath(); c.arc(r() * 128, r() * 64, .5 + r() * r() * 7, 0, 7); c.fill() }
  })
  const zinc = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1, roughness: .48, metalness: .65 })
  // An oval link of 6 mm wire, 39 mm long. Each passes through the next, turned a quarter.
  const half = .0085, bend = .0085
  const oval = new T.CatmullRomCurve3(Array.from({ length: 16 }, (_, k) => {
    const a = (k + .5) / 16 * Math.PI * 2
    return new T.Vector3(Math.cos(a) * bend + Math.sign(Math.cos(a)) * half, Math.sin(a) * bend, 0)
  }), true)
  const link = new T.TubeGeometry(oval, 20, .0031, 6, true)
  const lock: [number, number] = [-.408, 1.0]
  // The staple plates have rusted browner than the chain; their screw heads are rubbed.
  const rusted = new T.MeshStandardMaterial({ color: '#94735c', map, bumpMap: map, bumpScale: 1.5, roughness: .62, metalness: .45 })
  for (const end of [-.558, -.258]) {
    // The staple: a screwed plate on the fold with a bent loop standing from it.
    const plate = new T.Mesh(new RoundedBoxGeometry(.028, .048, .004, 2, .0018), rusted)
    plate.position.set(end, 1.13, .089)
    o.add(plate)
    for (const dy of [-.017, .017]) {
      rod(o, [end, 1.13 + dy, .091], [end, 1.13 + dy, .0933], .0046, zinc, 10)
      box(o, [end, 1.13 + dy, .0936], [.0064, .0012, .0006], '#1a130e')
    }
    const staple = new T.Mesh(new T.TorusGeometry(.011, .0032, 8, 16, Math.PI), iron)
    staple.rotation.set(0, -Math.PI / 2, -Math.PI / 2)
    staple.position.set(end, 1.13, .091)
    o.add(staple)
    // Slack, so the run sags below the straight line from the staple to the lock.
    const side = Math.sign(end - lock[0])
    const run = new T.CatmullRomCurve3([
      new T.Vector3(end, 1.13, .1),
      new T.Vector3(end - side * .04, 1.065, .104),
      new T.Vector3(lock[0] + side * .055, 1.01, .106),
      new T.Vector3(lock[0] + side * .006, lock[1], .106 + side * .004),
    ])
    const count = Math.round(run.getLength() / .0255)
    for (let i = 0; i <= count; i++) {
      const m = new T.Mesh(link, zinc)
      m.position.copy(run.getPointAt(i / count))
      m.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), run.getTangentAt(i / count))
      m.rotateX((i % 2 ? 1 : -1) * Math.PI / 4)
      o.add(m)
    }
  }
  // The shackle runs through both end links and down into a worn brass body.
  const [x, y] = lock, z = .107
  const bow = new T.CatmullRomCurve3([[-.014, -.03], [-.014, -.012], [-.0105, -.002], [0, .002], [.0105, -.002], [.014, -.012], [.014, -.03]].map(([dx, dy]) => new T.Vector3(x + dx, y + dy, z)))
  o.add(new T.Mesh(new T.TubeGeometry(bow, 40, .0045, 10), zinc))
  const skin = canvasMap(128, 128, c => {
    c.fillStyle = '#9a7a3e'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 300; i++) { c.fillStyle = ['rgba(52,36,16,.18)', 'rgba(70,92,60,.1)', 'rgba(232,204,132,.16)'][i % 3]; c.beginPath(); c.arc(r() * 128, r() * 128, 1 + r() * r() * 11, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(240,218,160,.55)'; c.lineWidth = 1
    for (let i = 0; i < 40; i++) { const u = r() * 128, v = r() * 128; c.beginPath(); c.moveTo(u, v); c.lineTo(u + (r() - .5) * 30, v + (r() - .5) * 8); c.stroke() }
  })
  const brass = new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: .8, roughness: .4, metalness: .6 })
  const body = new T.Mesh(new RoundedBoxGeometry(.056, .048, .024, 3, .007), brass)
  body.position.set(x, y - .048, z)
  o.add(body)
  // Pressed face: two rivets and the round key plug with its slot.
  for (const dx of [-.019, .019]) rod(o, [x + dx, y - .034, z + .011], [x + dx, y - .034, z + .0132], .0028, iron, 8)
  rod(o, [x, y - .055, z + .011], [x, y - .055, z + .0136], .0085, zinc, 16)
  box(o, [x, y - .055, z + .0142], [.0022, .01, .001], '#120e0a')
}

// The broken render doorcase round the lattice: a concrete head, a jamb that the leaf hangs from on two pintles,
// a sill, and a padlock hasped to the frame.
function latticeSurround(o: T.Group) {
  const iron = new T.MeshStandardMaterial({ color: '#7d6c58', roughness: .4, metalness: .6 })
  const rust = new T.MeshStandardMaterial({ color: '#8a5434', roughness: .7, metalness: .3 })
  const stone = stoneFinish('#8c8576', .85)
  const head = wornSill(.76, .13, .16, 41, stone)
  head.position.set(-.24, 1.61, .06)
  head.rotation.z = .02
  o.add(head)
  const jamb = wornSill(1.56, .1, .14, 43, stone)
  jamb.rotation.set(0, 0, Math.PI / 2)
  jamb.position.set(-.51, .84, .06)
  o.add(jamb)
  const sill = wornSill(.74, .09, .2, 47, stoneFinish('#7d776b', .6))
  sill.rotation.y = Math.PI
  sill.position.set(-.18, .02, .1)
  o.add(sill)
  for (const y of [.34, 1.3]) {
    rod(o, [-.515, y - .045, .14], [-.515, y + .045, .14], .019, rust)
    box(o, [-.485, y, .14], [.07, .03, .012], iron)
  }
  // The hasp: a strap screwed to the leaf, turned over a staple.
  box(o, [.115, .86, .15], [.1, .032, .012], iron)
  for (const x of [.078, .098]) rod(o, [x, .86, .156], [x, .86, .1595], .0055, iron, 8)
  // An old brass padlock, browned, its corners rubbed; the shackle passes over the end of the strap.
  const q = random(429)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#d8d2c4'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = ['rgba(62,40,16,.3)', 'rgba(70,96,70,.16)', 'rgba(255,246,214,.3)'][i % 3]; c.beginPath(); c.arc(q() * 128, q() * 128, .6 + q() * q() * 9, 0, 7); c.fill() }
  })
  const brass = new T.MeshStandardMaterial({ color: '#8f7238', map, bumpMap: map, bumpScale: .5, roughness: .4, metalness: .7 })
  const steel = new T.MeshStandardMaterial({ color: '#77756e', roughness: .34, metalness: .8 })
  const shackle = new T.Mesh(new T.TorusGeometry(.02, .0055, 10, 24, Math.PI), steel)
  shackle.position.set(.128, .842, .166)
  o.add(shackle)
  for (const dx of [-.02, .02]) rod(o, [.128 + dx, .842, .166], [.128 + dx, .818, .166], .0055, steel, 12)
  const body = new T.Mesh(new RoundedBoxGeometry(.064, .06, .028, 4, .01), brass)
  body.position.set(.128, .79, .166)
  o.add(body)
  for (const dx of [-.022, .022]) rod(o, [.128 + dx, .808, .1795], [.128 + dx, .808, .1815], .0032, steel, 8)
  rod(o, [.128, .781, .1795], [.128, .781, .1825], .0095, steel, 16)
  box(o, [.128, .781, .1832], [.0024, .012, .001], new T.MeshStandardMaterial({ color: '#120e0a', roughness: .9 }))
}

function ironFrames(o: T.Group) {
  const door = fitted(o, 1.15, 2.5, .12, g => louvreDoor(g, { height: 2.2, door: .46, screen: .48 }))
  footShade(o, 1.3, 0, .1, .26)
  // Pipes and slack wires knot together over the doorway.
  const r = random(463), sx = 1, rail = door.scale.z * .1
  // Old paint on the pipework: each riser has its colour, chipped to rust, streaked, with grime on the joints.
  const painted = (colour: string, seed: number) => {
    const map = canvasMap(128, 512, c => {
      const q = random(seed)
      c.fillStyle = colour; c.fillRect(0, 0, 128, 512)
      for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? `rgba(10,10,12,${.12 + q() * .25})` : `rgba(190,196,196,${.08 + q() * .18})`; c.fillRect(q() * 128, q() * 512, 2 + q() * 7, 14 + q() * q() * 140) }
      // Rust breaks through in ragged patches of many small bites, a stained edge round each. The sheet is stretched
      // along the pipe, so the bites are drawn squat.
      for (let i = 0; i < 70; i++) {
        const x = q() * 128, y = q() * 512, R = 2 + q() * q() * 15
        const bites = Array.from({ length: 6 + Math.round(R * 2) }, () => [x + (q() - .5) * R * 2.4, y + (q() - .5) * R * 1.5 + (q() - .5) * q() * R * 3, 1 + q() * R * .4])
        for (const [fill, grow] of [['rgba(138,82,50,.5)', 1.7], [i % 3 ? '#3c2014' : '#5e3018', 1]] as const) {
          c.fillStyle = fill
          for (const [bx, by, br] of bites) { c.beginPath(); c.ellipse(bx, by, br * grow, br * grow * .5, 0, 0, 7); c.fill() }
        }
      }
      for (let i = 0; i < 2500; i++) { c.fillStyle = i % 2 ? 'rgba(8,6,4,.4)' : 'rgba(156,138,112,.3)'; c.fillRect(q() * 128, q() * 512, 1.6, 1.6) }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .55, metalness: .35 })
  }
  // A screwed socket: a short sleeve with a raised lip at each end.
  const fitting = stoneFinish('#453a32', .55), clipIron = stoneFinish('#4a3326', .6)
  const socket = (a: T.Vector3, b: T.Vector3, t: number, radius: number) => {
    const along = b.clone().sub(a).normalize(), at = a.clone().lerp(b, t)
    const span = (from: number, to: number, fat: number) => rod(o, at.clone().addScaledVector(along, from).toArray(), at.clone().addScaledVector(along, to).toArray(), radius * fat, fitting, 16)
    span(-.022, .022, 1.2)
    for (const s of [-1, 1]) span(s * .022 - .004, s * .022 + .004, 1.34)
  }
  const skins = ['#2e353d', '#4a5660', '#6a4434', '#384450'].map((colour, i) => painted(colour, 480 + i))
  for (let i = 0; i < 9; i++) {
    const y = 2.3 + r() * .42, z = .14 + r() * .14
    const a = new T.Vector3(-.62 * sx, y + (r() - .5) * .14, z), b = new T.Vector3(.62 * sx, y + (r() - .5) * .24, z + (r() - .5) * .08)
    const radius = .012 + r() * .018, skin = skins[i % 4]
    rod(o, a.toArray(), b.toArray(), radius, skin, 16)
    // A saddle and stud hold each end of the run off a strut on the wall.
    for (const x of [-.56, .56]) {
      const at = a.clone().lerp(b, (x - a.x) / (b.x - a.x))
      const strap = new T.Mesh(new T.TorusGeometry(radius + .003, .004, 8, 24), clipIron)
      strap.rotation.y = Math.PI / 2
      strap.position.copy(at)
      o.add(strap)
      rod(o, [x, at.y, .012], [x, at.y, at.z - radius - .002], .007, clipIron, 10)
    }
    // A screwed socket at each cut end and one along the run.
    for (const t of [.012, .3 + (i % 5) * .1, .988]) socket(a, b, t, radius)
  }
  // A cable comes out of the wall, except over the post, which stands proud of it: there it hangs in front.
  const root = (x: number, z: number) => x > .12 && x < .46 ? z : .012
  for (const x of [-.56, .56]) {
    box(o, [x, 2.52, .008], [.034, .52, .008], clipIron)
    for (const y of [2.28, 2.76]) rod(o, [x, y, .012], [x, y, .017], .008, '#6e655a', 8)
  }
  for (let i = 0; i < 22; i++) {
    const x = -.55 + r() * 1.1, y = 2.3 + r() * .4, z = .1 + r() * .18
    wire(o, [[x, y + .18, root(x, z)], [x + (r() - .5) * .3, y - r() * .22, z + .03], [x + (r() - .5) * .4, y + r() * .2, z - .02 + rail]], .004 + r() * .004, i % 4 ? '#0c0e12' : '#4a525c')
  }
  // Heavy risers stand proud of the screen, held off the door and screen rails by saddle clips (on the door rails they sit over the rivet heads). The pair over the door
  // stand clear of its sill on floor flanges; the one by the screen turns back into the sheet below it.
  const k = door.scale.x, face = (z: number) => door.position.z + z * door.scale.z
  for (const [x, radius, colour] of [[-.5, .026, '#5c6a72'], [-.2, .03, '#48545e'], [-.06, .018, '#7a4a34']] as const) {
    const skin = painted(colour, 464 + Math.round(x * 20)), overDoor = x > -.4
    // The sill comes .12 out from the door's own plane; a flange on the floor must clear it.
    const z = overDoor ? face(.12) + radius * 1.6 + .003 : .15
    const a = new T.Vector3(x, overDoor ? .002 : .8, z), b = new T.Vector3(x + (r() - .5) * .05, 2.55 + r() * .2, z + .01)
    rod(o, a.toArray(), b.toArray(), radius, skin, 20)
    const along = (y: number) => a.clone().lerp(b, (y - a.y) / (b.y - a.y))
    for (const y of [1.25, 1.95, 2.4]) socket(a, b, (y - a.y) / (b.y - a.y), radius)
    if (overDoor) rod(o, [x, .002, z], [x, .022, z], radius * 1.6, clipIron, 16)
    else {
      const wall = face(.04)
      const bend = new T.QuadraticBezierCurve3(a.clone(), new T.Vector3(x, .66, .15), new T.Vector3(x, .62, wall))
      const elbow = new T.Mesh(new T.TubeGeometry(bend, 16, radius, 20), skin)
      o.add(elbow)
      rod(o, [x, .62, wall], [x, .62, wall + .012], radius * 1.7, clipIron, 16)
    }
    // Each clip: a strap round the pipe, a stud back to the rail and its screwed foot plate.
    for (const [y, rail] of overDoor ? [[.82, .047], [1.6, .047], [2.16, .047]] : [[.72, .045], [1.75, .045], [2.25, .045]]) {
      if (y * k < a.y) continue
      const at = along(y * k), back = face(rail)
      const strap = new T.Mesh(new T.TorusGeometry(radius + .003, .004, 8, 24), clipIron)
      strap.rotation.x = Math.PI / 2
      strap.position.copy(at)
      o.add(strap)
      rod(o, [at.x, at.y, back], [at.x, at.y, at.z - radius - .002], .007, clipIron, 10)
      box(o, [at.x, at.y, back + .003], [.05, .026, .005], clipIron)
      for (const s of [-1, 1]) rod(o, [at.x + s * .017, at.y, back + .005], [at.x + s * .017, at.y, back + .009], .0045, '#8a847a', 8)
    }
  }
  for (let i = 0; i < 10; i++) {
    const y = 2.46 + r() * .42, z = .1 + r() * .26
    const a = new T.Vector3(-.64 + r() * .5, y, z), b = new T.Vector3(.05 + r() * .58, y + .1 + r() * .34, z - r() * .07)
    const radius = .008 + r() * .014, skin = skins[i % 3]
    rod(o, a.toArray(), b.toArray(), radius, skin, 12)
    for (const t of [.015, .985]) socket(a, b, t, radius)
  }
  // Loose cable loops hang in the gaps and trail down the wall.
  for (let i = 0; i < 30; i++) {
    const x = -.66 + r() * 1.3, y = 2.34 + r() * .5, z = .12 + r() * .2, drop = .08 + r() * r() * .5, span = (r() - .5) * .5
    wire(o, [[x, y + .1, root(x, z)], [x + span * .5, y - drop, z + .04], [x + span, y + (r() - .3) * .2, root(x + span, z)]], .0028 + r() * .0035, i % 5 ? '#090b0f' : '#6a6f74')
  }
  // The plate the narration reads, fixed to the post.
  about(o, 'lane-sign-keep-clear', () => {
    const sign = enamelPlate({ text: '\u{8acb}\u{52ff}\u{963b}\u{585e}', number: 'TC2188', width: .15, height: .42, seed: 462 })
    sign.position.set(.49, 1.45, door.scale.z * .2 + .016)
    o.add(sign)
    // Two rusty straps pass behind it and are screwed to the post either side, with a wire end left twisted round one.
    const z = sign.position.z - .002
    for (const y of [1.6, 1.3]) {
      box(o, [.49, y, z], [.22, .022, .004], clipIron)
      for (const s of [-1, 1]) box(o, [.49 + s * .095, y, z + .003], [.012, .012, .006], '#8a7662')
    }
    wire(o, [[.57, 1.6, z + .006], [.605, 1.55, z + .03], [.585, 1.47, z + .02], [.62, 1.4, z + .012]], .0022, '#6a5a48')
  })
}

// Pale paint and torn bills flaking off a damp stretch between a door post and the fuse boxes (P34).
function flakedBay(o: T.Group) {
  const set = new T.Group()
  flakedWall(set)
  set.scale.set(1.35, 1.35, .8)
  set.position.y = .99
  o.add(set)
  // Name the vent, fuse boxes and pipes for the narration.
  for (const part of set.children) {
    const { x, y } = part.position
    const id = x < -.15 && y > .4 ? 'lane-wall-vent' : x > .26 && x < .42 && y > -.45 && y < .2 ? 'lane-fuse-boxes' : x > .17 && x <= .3 ? 'pipe' : ''
    if (id) tag(part, id)
  }
}

// A rag hanging from its top edge at the origin: creased across its width, twisting, and torn ragged at the foot.
function tornStrip(wide: number, long: number, r: () => number) {
  const g = new T.PlaneGeometry(wide, long, 4, 6), p = g.attributes.position, seed = r() * 9
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide, v = .5 - p.getY(i) / long
    const torn = v > .99 ? (r() - .3) * long * .35 : 0
    p.setXYZ(i, p.getX(i) * (1 - .35 * v + .12 * Math.sin(v * 9 + seed)), -v * long + torn, Math.sin(u * 11 + seed + v * 3) * wide * .22 * (.3 + v))
  }
  g.computeVertexNormals()
  return g
}

// One jamb of the stair grille: blockwork under a skin of render with real holes broken through it, so the lip
// of each break stands above what it shows. 'side' is -1 or 1, 'inner' the half width of the opening. Each hole
// is [x, y, width, height].
function renderedJamb(o: T.Group, side: number, inner: number, high: number, paint: Paint, holes: number[][], seed: number) {
  const wide = .27, depth = .16, skin = .012, middle = side * (inner + wide / 2), r = random(seed)
  const core = depth - skin - .0006
  box(o, [middle - side * .006, high / 2, core / 2], [wide - .012, high, core], '#453d48')
  const face = new T.Shape()
  // The free edge of the render is knocked about; the edge against the ironwork stays true.
  const points: [number, number][] = [[side * inner, 0]]
  for (let i = 0; i <= 40; i++) points.push([side * (inner + wide - (i % 40 ? r() * r() * .011 : 0)), i / 40 * high])
  points.push([side * inner, high])
  if (side < 0) points.reverse()
  points.forEach(([x, y], i) => face[i ? 'lineTo' : 'moveTo'](x, y))
  for (const [x, y, w, h] of holes) {
    const hole = new T.Path()
    for (let k = 0; k < 26; k++) {
      const a = -k / 26 * Math.PI * 2, far = (k % 2 ? .78 : .86) + r() * .14
      // Squarer than an oval, as render breaks along its courses.
      const cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .7, cy = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .7
      hole[k ? 'lineTo' : 'moveTo'](x + cx * w / 2 * far, y + cy * h / 2 * far)
    }
    face.holes.push(hole)
  }
  const cut = new T.ExtrudeGeometry(face, { depth: skin, bevelEnabled: false }).translate(0, 0, depth - skin)
  const at = cut.attributes.position, uv = cut.attributes.uv
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - middle) / wide + .5, at.getY(i) / high)
  const map = canvasMap(Math.round(wide * 900), Math.round(high * 900), c => {
    const W = c.canvas.width, H = c.canvas.height, q = random(seed + 1)
    paint(c, W, H, random(seed))
    // Cracks wander on from each break, thinning as they go.
    for (const [x, y, w, h] of holes) for (let n = 0; n < 4; n++) {
      let angle = n * Math.PI / 2 + .5 + q() * .6
      let px = ((x + Math.cos(angle) * w * .4 - middle) / wide + .5) * W, py = (1 - (y + Math.sin(angle) * h * .4) / high) * H
      for (let k = 0; k < 9; k++) {
        c.strokeStyle = 'rgba(8,4,8,.85)'; c.lineWidth = 2.6 * (1 - k / 10)
        c.beginPath(); c.moveTo(px, py)
        angle += (q() - .5) * 1.1
        c.lineTo(px += Math.cos(angle) * (6 + q() * 9), py -= Math.sin(angle) * (6 + q() * 9)); c.stroke()
      }
    }
  })
  // The painted face and the broken edges are separate meshes, so weathering reaches both.
  const finish = [new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .85 }),
    new T.MeshStandardMaterial({ color: '#54484e', roughness: .95 })]
  cut.groups.forEach((group, n) => {
    const part = new T.BufferGeometry()
    for (const [name, a] of Object.entries(cut.attributes)) part.setAttribute(name, new T.BufferAttribute(
      a.array.slice(group.start * a.itemSize, (group.start + group.count) * a.itemSize), a.itemSize))
    o.add(new T.Mesh(part, finish[group.materialIndex ?? n]))
  })
  // Behind each break: coursed block in grey mortar, gritty and uneven in tone.
  for (const [x, y, w, h] of holes) {
    const block = canvasMap(Math.round(w * 900), Math.round(h * 900), c => {
      const W = c.canvas.width, H = c.canvas.height, q = random(seed + Math.round(y * 100))
      c.fillStyle = '#6e6664'; c.fillRect(0, 0, W, H)
      for (let row = 0, top = -q() * 40; top < H; row++, top += 58) for (let left = -(row % 2) * 90 - q() * 30; left < W; left += 182) {
        c.fillStyle = ['#59342e', '#4a2e33', '#634034', '#403134'][Math.floor(q() * 4)]
        c.fillRect(left + 4, top + 4, 172, 48)
      }
      for (let i = 0; i < W * H / 14; i++) {
        c.fillStyle = ['rgba(24,16,20,.55)', 'rgba(188,172,160,.4)', 'rgba(70,54,46,.5)'][i % 3]
        c.fillRect(q() * W, q() * H, 1 + q() * q() * 5, 1 + q() * q() * 4)
      }
      // The upper lip shades what lies under it.
      const under = c.createLinearGradient(0, 0, 0, H * .45)
      under.addColorStop(0, 'rgba(8,4,8,.7)'); under.addColorStop(1, 'rgba(8,4,8,0)')
      c.fillStyle = under; c.fillRect(0, 0, W, H)
    })
    const back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: block, bumpMap: block, bumpScale: 3, roughness: .95 }))
    back.position.set(x, y, core + .0003)
    o.add(back)
    brokenBlocks(o, x, y, w, h, core, seed + Math.round(y * 100))
  }
}

// The block that a break lays bare stands out of its mortar: each piece its own thickness, with chipped ends.
function brokenBlocks(o: T.Group, x: number, y: number, w: number, h: number, core: number, seed: number) {
  const r = random(seed), course = .032, long = .09
  const clay = ['#5a342e', '#482b32', '#643e34', '#403236'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, flatShading: true }))
  // Courses stay inside the break, narrower toward its head and foot.
  for (let row = 0, top = y - h * .36; top + course <= y + h * .36; row++, top += course) {
    // The tightest the break gets over this course: its outline is never inside this squared-off oval.
    const off = Math.max(Math.abs(top - y), Math.abs(top + course - y)) / (h * .39)
    const half = w * .39 * Math.max(0, 1 - off ** 2.86) ** .35 - .002
    for (let left = x - half - (row % 2) * long / 2; left < x + half; left += long) {
      const a = Math.max(left + .003, x - half), b = Math.min(left + long - .003, x + half)
      if (b - a < .012) continue
      const face = new T.Shape()
      face.moveTo(a + r() * .005, top + .003 + r() * .003); face.lineTo(b - r() * .006, top + .003)
      face.lineTo(b, top + course * .55); face.lineTo(b - r() * .007, top + course - .003)
      face.lineTo(a + r() * .007, top + course - .003 - r() * .003); face.lineTo(a, top + course * .4)
      o.add(new T.Mesh(new T.ExtrudeGeometry(face, { depth: .002 + r() * .005, bevelEnabled: false })
        .translate(0, 0, core + .0006), clay[Math.floor(r() * 4)]))
    }
  }
}

// The dark that gathers under something round standing on the floor, at x and z, never reaching back past 'wall'.
function contactShade(o: T.Group, x: number, z: number, radius: number, wall: number) {
  const reach = radius * 1.5, deep = z + reach - wall
  const map = canvasMap(256, 256, c => {
    const px = 256 / (reach * 2), pz = 256 / deep
    c.scale(px / pz, 1)
    const g = c.createRadialGradient(reach * pz, (z - wall) * pz, radius * .8 * pz, reach * pz, (z - wall) * pz, reach * pz)
    g.addColorStop(0, 'rgba(6,5,4,.85)'); g.addColorStop(.35, 'rgba(6,5,4,.4)'); g.addColorStop(1, 'rgba(6,5,4,0)')
    c.fillStyle = g; c.fillRect(0, 0, reach * 2 * pz, 256)
  })
  const shade = new T.Mesh(new T.PlaneGeometry(reach * 2, deep), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  shade.rotation.x = -Math.PI / 2
  shade.position.set(x, .0016, wall + deep / 2)
  o.add(shade)
}

// The foot of a stair seen through an iron grille, with a steel drum before it (P24). The well behind is
// pressed shallow so it stands on the passage wall.
function grilleBay(o: T.Group) {
  const well = new T.Group()
  stairWell(well, 241)
  well.scale.z = .2
  well.position.z = .144
  o.add(well)
  // The ironwork keeps its true depth, so the bars stay round.
  const bars = new T.Group(), plane = .15
  grilleIron(bars, 243)
  bars.position.z = plane
  o.add(bars)
  const { w, h } = grilleOpening
  // The well sinks into dark toward the foot of the stair.
  const fall = canvasMap(64, 256, c => { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(14,8,20,.35)'); g.addColorStop(.18, 'rgba(14,8,20,0)'); g.addColorStop(.52, 'rgba(14,8,20,.1)'); g.addColorStop(.78, 'rgba(14,8,20,.42)'); g.addColorStop(1, 'rgba(14,8,20,.82)'); c.fillStyle = g; c.fillRect(0, 0, 64, 256) })
  const veil = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: fall, transparent: true, depthWrite: false }))
  veil.position.set(0, h / 2, .137); o.add(veil)
  // Rags and torn wrappings, knotted to the head rail and left to rot.
  const r = random(245)
  const cloths = ['#b8b0a8', '#5c3c54', '#9c9490', '#342c3c', '#7a6a62'].map((color, i) => new T.MeshStandardMaterial({ map: painted('sacking').map, color, roughness: 1, side: T.DoubleSide, emissive: color, emissiveIntensity: .06 + .04 * (i % 2) }))
  for (let i = 0; i < 19; i++) {
    const x = -w * .34 + i / 19 * w * .74 + r() * .02, top = h - .032 - r() * .03
    const cloth = tornStrip(.022 + r() * .04, .05 + r() * r() * .2, r)
    cloth.rotateY((r() - .5) * .9).rotateZ((r() - .5) * .5)
    // Where a fold would swing back through the bars it lies flat against them.
    const points = cloth.attributes.position
    for (let k = 0; k < points.count; k++) points.setZ(k, Math.max(points.getZ(k), (k % 5) * .0002))
    cloth.computeVertexNormals()
    const rag = new T.Mesh(cloth, cloths[i % 5])
    rag.position.set(x, top, plane + .019 + (i % 3) * .0015); o.add(rag)
    const size = .011 + r() * .008
    const knot = new T.Mesh(new T.IcosahedronGeometry(size, 0), cloths[i % 5])
    knot.position.set(x, top, plane + .0102 + size); knot.scale.y = .7; o.add(knot)
  }
  wire(o, [[-.272, h - .05, plane + .0145], [-.1, h - .075, plane + .016], [.12, h - .04, plane + .0145], [.27, h - .09, plane + .0145]], .0035, '#1a141c')
  // Rendered jambs and a head close the sides of the well. Render has broken off the jambs at barrow height and
  // above, down to the block behind, and the frame lugs bleed rust down them.
  for (const x of [-1, 1]) renderedJamb(o, x, w / 2, h + .1,
    grime(x > 0 ? '#1d1622' : '#4a414e', 242 + x, 'rgba(12,8,16,.5)', x > 0 ? 'rgba(130,120,140,.08)' : 'rgba(130,120,140,.2)'),
    x < 0 ? [[-.45, .42, .15, .34], [-.4, 1.58, .09, .15]] : [[.43, .9, .14, .24], [.43, .42, .15, .27]], 246 + x)
  slab(o, w, .12, .16, 0, h + .05, .08, '#453d48', grime('#4a414e', 244, 'rgba(12,8,16,.5)', 'rgba(130,120,140,.2)'))
  // Render has broken off the jambs at barrow height and above, and the frame lugs bleed rust down them.
  for (const s of [-1, 1]) for (const y of [.84, 1.4, h - .16]) {
    const long = .14 + r() * .1
    box(o, [s * (w / 2 + .038), y - .018 - long / 2, .1621], [.006 + r() * .008, long, .0008], '#4e2a22')
  }
  // The drum stands round and whole, just clear of the jamb and the lugs behind it.
  const drumX = -w / 2 - .02, drumZ = .177 + drumSize.reach
  const drum = new T.Group()
  grilleDrum(drum, drumX, drumZ)
  o.add(drum)
  contactShade(o, drumX, drumZ, drumSize.reach, .172)
  footShade(o, w + .46, 0, .004, .26, .15)
  // Grit, flakes of render and crumbs of block swept against the sill and round the drum's foot.
  const chips = ['#383238', '#211b20', '#4c4648', '#402620'].map(color => new T.MeshStandardMaterial({ color, roughness: .95, flatShading: true }))
  for (let i = 0; i < 90; i++) {
    const x = -w / 2 - .22 + r() * (w + .5), z = .187 + r() * r() * .2, size = .003 + r() * r() * .012
    if (Math.hypot(x - drumX, z - drumZ) < drumSize.reach + size) continue
    const chip = new T.Mesh(new T.DodecahedronGeometry(size, 0), chips[i % 4])
    chip.scale.set(1.3, .45, 1)
    // Resting on the floor: no corner of a squashed, turned chip reaches further down than this.
    chip.position.set(x, size * .46, z); chip.rotation.y = r() * 3
    o.add(chip)
  }
  // The well takes little light and the drum is a deep, stained maroon.
  for (const [group, tone, glow] of [[well, .7, .7], [drum, .38, .45]] as const) group.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    if (!mesh.isMesh || !m?.color) return
    const dim = m.clone(); dim.color.multiplyScalar(tone); if (dim.emissiveMap) dim.emissiveIntensity *= glow; mesh.material = dim
  })
}

// Where the approach wall stands: it leans as the passage turns toward the road.
const lean = Math.atan((points[0].x - points[1].x) / (points[0].z - points[1].z))
const passage = (side: number, z: number) => ({ x: centerAt(z) + side * gateHalfWidth, yaw: lean })
const flat = (x: number) => ({ x, yaw: 0 })

export const surfaceSpots = {
  sheetDoor: { side: -1, z: -11.02, wall: flat(-1.5), build: sheetDoor, fitted: true },
  panelDoor: { side: 1, z: northExit - 5, wall: passage(1, northExit - 5), build: panelDoor, fitted: true },
  shutter: { side: -1, z: -14.45, wall: flat(-1.5), build: shutter, fitted: true },
  barredWindow: { side: 1, z: -12, wall: flat(1.5), build: barredWindow, fitted: true },
  stairWindow: { side: -1, z: northExit - 4.3, wall: passage(-1, northExit - 4.3), build: stairWindow, fitted: true },
  threshold: { side: 1, z: northExit - 6.35, wall: passage(1, northExit - 6.35), build: threshold, fitted: true },
  metalGate: { side: 1, z: northExit - 2.1, wall: passage(1, northExit - 2.1), build: metalGate, fitted: true },
  lattice: { side: -1, z: northExit - 2.5, wall: passage(-1, northExit - 2.5), build: lattice, fitted: true },
  ironFrames: { side: 1, z: northExit - 7.7, wall: passage(1, northExit - 7.7), build: ironFrames, fitted: true },
  flaked: { side: -1, z: northExit - 8.5, wall: passage(-1, northExit - 8.5), build: flakedBay, fitted: true },
  stairGrille: { side: -1, z: northExit - 7, wall: passage(-1, northExit - 7), build: grilleBay, fitted: true },
  balcony: { side: 1, z: northExit - 9.45, wall: passage(1, northExit - 9.45), build: balconyGrilles, fitted: true },
  barredStair: { side: -1, z: northExit - 1.42, wall: passage(-1, northExit - 1.42), build: barredStair, fitted: true },
}

const surfaceIds: Record<keyof typeof surfaceSpots, string> = {
  sheetDoor: 'lane-door-sheet', panelDoor: 'lane-door-panel', shutter: 'lane-dentist-shutter', barredWindow: 'lane-window-scraps',
  stairWindow: 'lane-stair-window', threshold: 'lane-stair-threshold', metalGate: 'lane-gate-metal', lattice: 'lane-lattice',
  ironFrames: 'lane-iron-frames', flaked: 'lane-flaked-wall', stairGrille: 'lane-stair-grille', balcony: 'lane-balcony-grille', barredStair: 'lane-stair-window',
}

// Squashes a relief so nothing stands more than a few centimetres off its wall.
export function flush(o: T.Group, most = .045) {
  o.updateMatrixWorld(true)
  const front = new T.Box3().setFromObject(o).max.z - o.position.z
  if (front > most) o.scale.z *= most / front
}

export function laneSurfaces(g: T.Group) {
  for (const [name, s] of Object.entries(surfaceSpots)) {
    const o = new T.Group(), out = -s.side
    const relief = new T.Group()
    s.build(relief)
    // The fitted components set their own depth.
    if (!('fitted' in s)) flush(relief)
    weather(relief, { grime: .8, wet: .4 })
    // The stair grille stands in the deepest shade of the lane.
    if (name === 'stairGrille') shadeLift(relief, .12, true)
    o.add(relief)
    // The approach leaves its plain door out behind each relief, so this sits on the wall itself.
    o.position.set(s.wall.x + out * .004, 0, s.z)
    o.rotation.y = out * Math.PI / 2 + s.wall.yaw
    g.add(tag(o, surfaceIds[name as keyof typeof surfaceSpots]))
  }
}

