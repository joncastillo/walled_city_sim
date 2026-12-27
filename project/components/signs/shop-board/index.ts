import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { reclaimed } from '../../../materials/reclaimed'
import { aged } from '../../../materials/oxidation'

// How a shop's name board was made and how it has worn.
// plank: paint on jointed boards. enamel: fired enamel on steel. tin: paint on sheet tin.
export type BoardStyle = { kind: 'plank' | 'enamel' | 'tin', seed: number, frame: string }

// Wear painted over finished lettering. The context is the face, w by h.
export function weatherBoard(c: CanvasRenderingContext2D, w: number, h: number, { kind, seed }: BoardStyle) {
  const r = random(seed * 977 + 41)
  const blot = (x: number, y: number, reach: number, inner: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, reach)
    g.addColorStop(0, inner)
    g.addColorStop(1, inner.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
  for (let i = 0; i < 46; i++) blot(r() * w, r() * h, 4 + r() ** 2 * 46, r() < .7 ? '#4a35183a' : '#f4ecd238')
  if (kind === 'plank') {
    // Joints and grain show through the paint, which lifts along them.
    const boards = 3 + seed % 2
    for (let i = 1; i < boards; i++) {
      const y = h * i / boards + (r() - .5) * 2
      c.fillStyle = '#1c120aa8'
      c.fillRect(0, y, w, 1.1)
      c.fillStyle = '#f7eed040'
      c.fillRect(0, y + 1.1, w, .7)
      for (let k = 0; k < 45; k++) { c.fillStyle = r() < .6 ? '#6c5034c0' : '#d8cdb088'; c.fillRect(r() * w, y - 1.5 + r() * 3, 1 + r() * r() * 11, .6 + r() * 1.6) }
    }
    for (let i = 0; i < 170; i++) { c.fillStyle = '#2a1a0c24'; c.fillRect(r() * w, r() * h, 8 + r() * 36, .5) }
  }
  if (kind === 'enamel') for (let i = 0; i < 26; i++) {
    // Chips break to black iron with a ring of rust.
    const edge = i < 18, x = edge && r() < .5 ? (r() < .5 ? r() * 6 : w - r() * 6) : r() * w, y = edge ? (r() < .5 ? r() * 5 : h - r() * 5) : r() * h
    const size = .7 + r() ** 3 * 5
    blot(x, y, size * 3.2, '#8c461acc')
    c.fillStyle = '#1b120d'
    c.beginPath()
    c.ellipse(x, y, size, size * (.5 + r() * .5), r() * 3, 0, 6.3)
    c.fill()
  }
  if (kind === 'tin') {
    for (let i = 0; i < 9; i++) {
      const x = r() * w, y = r() * h, reach = 8 + r() * 18
      blot(x, y - 2, reach, '#fff6da55')
      blot(x, y + 3, reach, '#1c140c58')
    }
    for (let i = 0; i < 320; i++) {
      c.fillStyle = r() < .5 ? '#7c3d1490' : '#4c240c90'
      c.beginPath()
      c.ellipse(r() * w, h - r() ** 4 * h * .26, .5 + r() * 1.3, .4 + r(), r() * 3, 0, 6.3)
      c.fill()
    }
  }
  // Rust weeping from the fixings, rain runs from the top edge, soot and splash.
  for (const [x, y] of [[9, 8], [w - 9, 8], [9, h - 8], [w - 9, h - 8]]) {
    blot(x, y, 9, '#7a3c16d0')
    const run = c.createLinearGradient(0, y, 0, y + h * .35)
    run.addColorStop(0, '#7a3c1688')
    run.addColorStop(1, '#7a3c1600')
    c.fillStyle = run
    c.fillRect(x - 1.5, y, 2 + r() * 2, h * .35)
  }
  for (let i = 0; i < 26; i++) {
    const x = r() * w, len = h * (.15 + r() * .65)
    const run = c.createLinearGradient(0, 0, 0, len)
    run.addColorStop(0, '#2c221655')
    run.addColorStop(1, '#2c221600')
    c.fillStyle = run
    c.fillRect(x, 0, .6 + r() * 3, len)
  }
  const soot = c.createLinearGradient(0, 0, 0, h)
  soot.addColorStop(0, '#1d171066')
  soot.addColorStop(.2, '#1d171000')
  soot.addColorStop(.8, '#40301800')
  soot.addColorStop(1, '#40301870')
  c.fillStyle = soot
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#1a120a40' : '#f4ebcc2c'; c.fillRect(r() * w, r() * h, .6 + r() * 1.4, .6 + r() * 1.4) }
}

// A moulded frame with its backing, screw heads and two hanging straps.
// Metres. The face opening is width by height, centred on the origin, facing +Z at z = .028.
export function boardFrame(g: T.Group, width: number, height: number, { kind, seed, frame }: BoardStyle) {
  const r = random(seed * 53 + 2)
  const stock = kind === 'plank' ? reclaimed(seed) : aged(frame)
  const lip = aged(kind === 'enamel' ? '#3e3a32' : frame), iron = aged('#4a4034')
  box(g, [0, 0, -.004], [width + .02, height + .02, .05], stock)
  for (const s of [-1, 1]) {
    box(g, [0, s * (height / 2 + .017), .012], [width + .086, .043, .07], stock)
    box(g, [s * (width / 2 + .0215), 0, .012], [.043, height - .009, .07], stock)
    box(g, [0, s * (height / 2 - .004), .033], [width - .008, .012, .016], lip)
    box(g, [s * (width / 2 - .004), 0, .033], [.012, height - .032, .016], lip)
    for (const t of [-1, 1]) {
      const x = s * (width / 2 + .021), y = t * (height / 2 + .017)
      rod(g, [x, y, .046], [x, y, .052], .009, iron, 8)
    }
  }
  // A strip of roofing tin nailed over the top edge to shed the drips from above, on two small stays.
  const tin = aged(kind === 'enamel' ? '#77776c' : '#6c6256')
  const hood = new T.Group()
  hood.position.set(0, height / 2 + .1, .09)
  hood.rotation.x = .34
  box(hood, [0, 0, 0], [width + .13, .008, .2], tin)
  for (let x = -width / 2 - .04; x <= width / 2 + .05; x += .076) rod(hood, [x, .006, -.1], [x, .006, .103 + r() * .012], .009, tin, 6)
  g.add(hood)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .045), height / 2 + .062, .05], [.014, .055, .1], iron)
  for (const s of [-1, 1]) {
    const x = s * width * (.32 + r() * .06)
    box(g, [x, height / 2 + .03, .05], [.028, .085, .006], iron)
    box(g, [x, height / 2 + .075, .012], [.028, .006, .082], iron)
    rod(g, [x, height / 2 - .001, .053], [x, height / 2 - .001, .06], .007, iron, 8)
  }
}
