import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { shirtShape, trousersShape } from '../../household/washing/garments'

// Later projecting bays, beige render and the fittings on them, as on the centre block of
// public/references/study-5.jpg. Each piece faces +z with its wall at z 0 and sits at the origin of its own
// floor line; a location places it. Sizes are read by eye from the photograph and are not measured.

let shared: ReturnType<typeof finishes> | undefined
function finishes() {
  const glass = new T.MeshStandardMaterial({ color: '#27313a', roughness: .18, metalness: .35 })
  return {
    render: wallFinish('exterior', 311, '#d2b490'),
    parapet: wallFinish('exterior', 317, '#e6e0d0'),
    ledge: wallFinish('exterior', 319, '#c4b094'),
    soffit: wallFinish('cement', 323, '#4c443a'),
    frame: aged('#d6d2c2'),
    bar: aged('#8d877a'),
    iron: aged('#3a352e'),
    rust: aged('#6a4a36'),
    wood: aged('#7a705e'),
    glass,
    shirt: shirtShape(),
    trousers: trousersShape(),
    cotton: new Map<string, T.MeshStandardMaterial>(),
  }
}
const f = () => shared ??= finishes()

// Long drips of dirt and rust, clear between them, to lay just proud of a painted face.
const runs = new Map<number, T.MeshLambertMaterial>()
function drips(seed: number) {
  let m = runs.get(seed)
  if (m) return m
  const map = canvasMap(512, 256, c => {
    const r = random(seed)
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, long = 20 + r() * r() * 230, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 4 ? 'rgba(52,40,26,.42)' : 'rgba(128,66,28,.45)')
      run.addColorStop(1, 'rgba(52,40,26,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 1 + r() * r() * 9, long)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .6 ? 'rgba(40,30,18,.22)' : 'rgba(236,228,208,.2)'
      c.fillRect(r() * 512, r() * 256, 1 + r() * 4, 1 + r() * 3)
    }
  })
  m = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
  runs.set(seed, m)
  return m
}
export function dripSheet(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, seed: number) {
  const sheet = new T.Mesh(new T.PlaneGeometry(w, h), drips(seed))
  sheet.position.set(x, y, z)
  g.add(sheet)
}

/** A beige rendered panel over one floor of a wall, from y0 to y1, 22 mm proud. */
export function renderPanel(x: number, width: number, y0: number, y1: number, seed: number) {
  const g = new T.Group()
  box(g, [x, (y0 + y1) / 2, .012], [width, y1 - y0, .02], f().render)
  dripSheet(g, x, (y0 + y1) / 2, .024, width - .04, y1 - y0 - .04, seed)
  return g
}

/** A tall steel casement: dark glass behind a pale frame and bars, a sill, and one leaf sometimes open. */
export function casement(w: number, h: number, seed: number, { bars = true, open = false, sill = true } = {}) {
  const g = new T.Group(), m = f(), r = random(seed)
  box(g, [0, h / 2, .008], [w, h, .012], m.glass)
  for (const s of [-1, 1]) box(g, [s * (w / 2 + .015), h / 2, .03], [.04, h + .07, .056], m.frame)
  for (const y of [-.015, h + .015]) box(g, [0, y, .03], [w - .012, .036, .054], m.frame)
  box(g, [0, h * .68, .026], [w - .012, .024, .02], m.frame)
  const lights = Math.max(2, Math.round(w / .25))
  for (let i = 1; i < lights; i++) box(g, [-w / 2 + i * w / lights, h / 2, .024], [.022, h - .012, .014], m.frame)
  // Panes papered over or curtained from within.
  for (let i = 0; i < lights; i++) if (r() < .45) {
    const pw = w / lights - .03, ph = h * (.25 + r() * .35)
    box(g, [-w / 2 + (i + .5) * w / lights, ph / 2 + .04 + r() * (h * .65 - ph), .0175], [pw, ph, .003], aged(['#c8c0aa', '#8b9a92', '#a8605a', '#d8d2c0'][Math.floor(r() * 4)]))
  }
  if (sill) box(g, [0, -.065, .06], [w + .14, .05, .118], m.ledge)
  if (bars) {
    for (let x = -w / 2 + .05; x < w / 2; x += .1) rod(g, [x, .0, .09], [x, h * .62, .09], .007, m.iron, 5)
    for (const y of [.04, h * .32, h * .6]) rod(g, [-w / 2 - .02, y, .09], [w / 2 + .02, y, .09], .008, m.iron, 5)
    for (const s of [-1, 1]) for (const y of [.04, h * .6]) rod(g, [s * (w / 2), y, .058], [s * (w / 2), y, .09], .006, m.iron, 5)
  }
  if (open) {
    const leaf = new T.Group(), lw = w / lights
    box(leaf, [lw / 2, h / 2, 0], [lw - .02, h - .06, .01], m.glass)
    for (const y of [.03, h - .03]) box(leaf, [lw / 2, y, 0], [lw, .03, .022], m.wood)
    for (const x of [.01, lw - .01]) box(leaf, [x, h / 2, 0], [.022, h - .09, .024], m.wood)
    leaf.position.set(-w / 2, 0, .12)
    leaf.rotation.y = -.75
    g.add(leaf)
  }
  return g
}

/** A small red lantern or altar box on a bracket. */
export function wallAltar(seed = 1) {
  const g = new T.Group(), red = aged(seed % 2 ? '#a8271f' : '#8e2a1e'), gold = aged('#b08a3a')
  box(g, [0, 0, .06], [.13, .24, .09], red)
  box(g, [0, .14, .065], [.18, .032, .13], gold)
  box(g, [0, -.135, .06], [.15, .026, .105], gold)
  box(g, [0, .01, .108], [.07, .13, .004], '#e8b54a')
  rod(g, [0, -.14, .01], [0, -.24, .0], .006, f().iron, 5)
  box(g, [0, -.155, .026], [.03, .02, .05], f().iron)
  return g
}

/** Joist ends under a ledge: the slab, its row of timbers with limewashed ends, and a dark soffit between. */
export function joistLedge(length: number, depth: number, count = 8) {
  const g = new T.Group(), m = f()
  box(g, [0, .06, depth / 2 + .012], [length, .11, depth], m.ledge)
  dripSheet(g, 0, .06, depth + .0145, length - .02, .1, 57)
  box(g, [0, -.0065, depth / 2 + .012], [length - .04, .02, depth - .04], m.soffit)
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + .5) * length / count
    box(g, [x, -.071, depth / 2 + .006], [.075, .105, depth - .02], m.wood)
    box(g, [x, -.071, depth - .001], [.07, .095, .008], '#e3ddcc')
  }
  return g
}

/** A welded triangular drying rack: arm out from the wall, strut back to it, plate and a hook at the end. */
export function rackArm(reach: number, drop: number, pale = true) {
  const g = new T.Group(), m = f(), steel = pale ? m.frame : m.iron
  rod(g, [0, 0, .01], [0, .02, reach], .013, steel, 6)
  rod(g, [0, -drop, .01], [0, .006, reach * .9], .01, steel, 6)
  for (const y of [0, -drop]) box(g, [0, y, .008], [.05, .1, .014], m.rust)
  wire(g, [[0, .02, reach], [0, .03, reach + .03], [0, .08, reach + .035]], .006, steel)
  return g
}

/** Small washing on a short rail, pegged out under a ledge. */
export function smallWashing(width: number, colours: string[], seed: number) {
  const g = new T.Group(), m = f(), r = random(seed)
  rod(g, [-width / 2, 0, .3], [width / 2, 0, .3], .009, m.wood, 6)
  for (const s of [-1, 1]) {
    rod(g, [s * width * .48, 0, .3], [s * width * .48, .04, .01], .008, m.iron, 5)
    box(g, [s * width * .48, .04, .008], [.04, .07, .012], m.rust)
  }
  const step = width / colours.length
  colours.forEach((colour, i) => {
    let cotton = m.cotton.get(colour)
    if (!cotton) m.cotton.set(colour, cotton = new T.MeshStandardMaterial({ color: colour, roughness: .93, side: T.DoubleSide }))
    const w = step * (.86 + r() * .25), h = .2 + r() * .22
    const cloth = new T.Mesh(r() < .25 ? m.trousers : m.shirt, cotton)
    cloth.scale.set(w, h, 1)
    cloth.position.set(-width / 2 + (i + .5) * step, -h / 2 - .008, .3 + (r() - .5) * .02)
    cloth.rotation.y = (r() - .5) * .35
    g.add(cloth)
  })
  return g
}

/** A small corrugated sun eave over a window, on two iron struts. Its back edge is at y 0 on the wall. */
export function sunEave(width: number, out: number, seed: number) {
  const g = new T.Group(), m = f(), r = random(seed), sheet = new T.Group()
  const tin = aged(['#6f6b60', '#5f6660', '#776a58'][Math.floor(r() * 3)])
  box(sheet, [0, 0, out / 2], [width, .012, out], tin)
  for (let x = -width / 2 + .03; x < width / 2 - .02; x += .08) box(sheet, [x, .0095, out / 2 + .004], [.03, .009, out - .012], tin)
  box(sheet, [0, -.008, out + .004], [width + .006, .02, .012], m.rust)
  sheet.position.set(0, 0, .012)
  sheet.rotation.x = .32
  g.add(sheet)
  for (const s of [-1, 1]) {
    rod(g, [s * width * .42, -.24, .008], [s * width * .42, -out * .28, out * .82], .007, m.iron, 5)
    box(g, [s * width * .42, -.24, .008], [.035, .07, .012], m.rust)
  }
  return g
}

/** A louvred steel shutter folded back beside a window, hinged at x 0; `side` is the way it swings. */
export function louvreLeaf(w: number, h: number, side: 1 | -1) {
  const g = new T.Group(), leaf = new T.Group(), paint = aged('#8f948a')
  for (const e of [.014, w - .014]) box(leaf, [side * e, h / 2, 0], [.028, h, .024], paint)
  for (const y of [.02, h / 2, h - .02]) box(leaf, [side * w / 2, y, 0], [w - .054, .038, .022], paint)
  for (let y = .075; y < h - .06; y += .058) if (Math.abs(y - h / 2) > .045) box(leaf, [side * w / 2, y, 0], [w - .054, .04, .006], paint).rotation.x = .7
  leaf.position.z = .11
  leaf.rotation.y = -side * .35
  for (const y of [h * .15, h * .85]) box(g, [0, y, .06], [.02, .05, .1], f().iron)
  g.add(leaf)
  return g
}

/** A long pole run out from the wall with a few things pegged along it. +z is out from the wall. */
export function dryingPole(reach: number, lean: number, colours: string[], seed: number) {
  const g = new T.Group(), m = f(), r = random(seed)
  rod(g, [0, 0, .006], [lean, .09, reach], .013, m.wood, 6)
  box(g, [0, 0, .008], [.06, .08, .012], m.rust)
  wire(g, [[lean * .9, .08, reach * .9], [lean * .45, .34, reach * .45], [0, .5, .008]], .003, '#26241f')
  colours.forEach((colour, i) => {
    let cotton = m.cotton.get(colour)
    if (!cotton) m.cotton.set(colour, cotton = new T.MeshStandardMaterial({ color: colour, roughness: .93, side: T.DoubleSide }))
    const t = .34 + i * .6 / colours.length, h = .34 + r() * .22
    const cloth = new T.Mesh(r() < .4 ? m.trousers : m.shirt, cotton)
    cloth.scale.set(.24 + r() * .1, h, 1)
    cloth.position.set(lean * t, .09 * t - h / 2 - .012, reach * t)
    // Turned by the wind, so that few hang edge-on to the road.
    cloth.rotation.y = .3 + (r() - .5) * 1.1
    g.add(cloth)
  })
  return g
}

// Cage bars of a bay's open end, from y0 to y1, on its front face.
function barPanel(g: T.Object3D, x0: number, x1: number, y0: number, y1: number, z: number) {
  const m = f()
  for (let x = x0; x <= x1 + .001; x += .11) rod(g, [x, y0, z], [x, y1, z], .008, m.frame, 5)
  for (const y of [y0, (y0 + y1) / 2, y1]) rod(g, [x0 - .02, y, z], [x1 + .02, y, z], .011, m.frame, 5)
}

// Inferred end frames for deep bays. The front member stops behind the head beam.
// Each light sits inside its own opening, recessed from the painted rails.
function bayEnds(g: T.Group, width: number, depth: number, sill: number, head: number, glazed: boolean) {
  const m = f(), rear = .008, front = depth - .109
  const span = front - rear, mid = (rear + front) / 2, post = .034
  const bottom = sill + .046, height = head - bottom
  const pitch = (height - .032) / 3
  const fill = glazed ? m.glass : aged('#918b73')
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - .02)
    box(g, [x, sill + .022, mid], [.066, .042, span], m.ledge)
    box(g, [x, head + .024, mid], [.04, .046, span], m.frame)
    for (const z of [rear + post / 2, mid, front - post / 2]) {
      box(g, [x, bottom + height / 2, z], [.036, height - .002, post], m.frame)
    }
    const opening = span / 2 - 1.5 * post - .002
    for (const half of [-1, 1]) {
      const z = mid + half * (span - post) / 4
      for (let row = 0; row <= 3; row++) {
        const y = bottom + .016 + row * pitch
        box(g, [x, y, z], [.03, .028, opening], m.frame)
        if (row === 3) continue
        box(g, [x - side * .006, y + pitch / 2, z], [.01, pitch - .03, opening], fill)
      }
    }
    // Folded corner flashing bridges the reveal beside the front lights.
    box(g, [side * (width / 2 - .01), bottom + height / 2, depth - .055], [.016, height - .004, .104], m.frame)
    // Runoff below the joints on the two exposed cheeks.
    const stain = new T.Group()
    stain.rotation.y = side * Math.PI / 2
    stain.position.set(side * (width / 2 + .002), sill - .42, mid)
    dripSheet(stain, 0, 0, 0, span - .01, .82, side < 0 ? 317 : 319)
    g.add(stain)
  }
}

/**
 * A bay built out from a wall over one floor: a solid parapet with a dark underside, above it either a band of
 * white glazed lights or a screened and boarded front with bars, and a corrugated cap. `base` is the parapet's foot.
 * Use enclosedEnds for deeper bays with framed sides and a shallow roof pitch.
 */
export function projectingBay(width: number, depth: number, base: number, top: number, kind: 'glazed' | 'screened',
  seed: number, enclosedEnds = false) {
  const g = new T.Group(), m = f(), r = random(seed)
  const sill = base + .86, head = top - .16, z = depth
  // Parapet slab: front and the two cheeks, with the dark soffit and beam under it.
  box(g, [0, (base + sill) / 2, z - .04], [width, sill - base, .08], m.parapet)
  for (const s of [-1, 1]) box(g, [s * (width / 2 - .035), (base + sill) / 2, (z - .082) / 2 + .001], [.07, sill - base - .006, z - .084], m.parapet)
  box(g, [0, base - .015, z / 2], [width - .03, .026, z - .03], m.soffit)
  for (const x of [-width / 2 + .12, 0, width / 2 - .12]) box(g, [x, base - .083, (z - .09) / 2 + .002], [.09, .11, z - .1], m.soffit)
  box(g, [0, base + .02, z + .012], [width + .03, .05, .022], m.ledge)
  const dripBottom = base + (enclosedEnds ? .047 : .015)
  dripSheet(g, 0, (dripBottom + sill - .015) / 2, z + .0035, width - .06, sill - .015 - dripBottom, seed)
  box(g, [0, sill + .022, z - .02], [width + .06, .044, .13], m.ledge)

  const inner = width - .1
  box(g, [0, (sill + .044 + head) / 2, z - .19], [inner, head - sill - .046, .02], '#1a1c1b')
  if (enclosedEnds) bayEnds(g, width, depth, sill, head, kind === 'glazed')
  else for (const s of [-1, 1]) {
    box(g, [s * (width / 2 - .02), (sill + .05 + head) / 2, (z - .1) / 2], [.035, head - sill - .06, .035], m.frame)
  }
  if (kind === 'glazed') {
    // White casement lights the whole way across, the end third left as an open cage.
    const glazed = inner * .72, x0 = -inner / 2, lights = Math.round(glazed / .26)
    for (let i = 0; i < lights; i++) {
      const x = x0 + (i + .5) * glazed / lights, pw = glazed / lights - .026
      for (let k = 0; k < 3; k++) {
        const low = sill + .06 + k * (head - sill - .08) / 3, ph = (head - sill - .08) / 3 - .02
        box(g, [x, low + ph / 2, z - .074], [pw, ph, .006], r() < .55 ? aged(['#c9c3ac', '#8fa49a', '#b4ae9a'][Math.floor(r() * 3)]) : m.glass)
      }
    }
    for (let i = 0; i <= lights; i++) box(g, [x0 + i * glazed / lights, (sill + .05 + head) / 2, z - .06], [i % 2 ? .026 : .042, head - sill - .056, .03], m.frame)
    for (let k = 0; k <= 3; k++) box(g, [x0 + glazed / 2, sill + .06 + k * (head - sill - .08) / 3 - .01, z - .054], [glazed + .02, .03, .028], m.frame)
    barPanel(g, x0 + glazed + .07, inner / 2 - .04, sill + .05, head - .02, z - .03)
  } else {
    // Boards and faded screening behind a light rail of bars, with a sheet or two of paper pinned on.
    for (let x = -inner / 2; x < inner / 2 - .05; x += .15) {
      const w = Math.min(.142, inner / 2 - x), tall = head - sill - .08
      box(g, [x + w / 2, sill + .06 + tall / 2, z - .1 - r() * .006], [w, tall, .016], aged(['#8a8672', '#7d7a68', '#938c74', '#6f7266'][Math.floor(r() * 4)]))
    }
    dripSheet(g, 0, (sill + head) / 2, z - .088, inner - .06, head - sill - .1, seed + 5)
    for (const [x, y, w, h] of [[-.2, .66, .2, .26], [-.02, .34, .14, .2]]) box(g, [x, sill + y, z - .082], [w, h, .004], '#cfc7b0')
    barPanel(g, -inner / 2 + .03, inner / 2 - .2, sill + .05, sill + .7, z - .02)
    barPanel(g, inner / 2 - .17, inner / 2 - .03, sill + .05, head - .02, z - .02)
  }
  // Head beam and a tin cap standing out past the front, its ribs rusting at the lip.
  box(g, [0, head + .045, z - .05], [width, .09, .11], m.ledge)
  const cap = new T.Group()
  const capWidth = width + (enclosedEnds ? .036 : .1)
  const tin = enclosedEnds ? aged('#888578') : '#77736a'
  box(cap, [0, 0, 0], [capWidth, .014, depth + .1], tin)
  for (let x = -width / 2; x <= width / 2; x += .09) {
    box(cap, [x, enclosedEnds ? .014 : .012, 0], [.028, .012, depth + .1], enclosedEnds ? m.bar : '#6c655a')
  }
  box(cap, [0, enclosedEnds ? -.015 : -.011, depth / 2 + .045], [capWidth, .014, .012], m.rust)
  // Keep the deeper cap above the beam and under the next floor band.
  cap.position.set(0, top - (enclosedEnds ? .035 : .06), depth / 2 + .07)
  cap.rotation.x = enclosedEnds ? .06 : .12
  g.add(cap)
  return g
}
