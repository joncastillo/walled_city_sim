import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { electrolytic, ferriteAerial, partFinishes, resistor } from '.'

// The printed board out of a transistor set, lying parts upward on the cut ends of its leads: ferrite aerial in
// its clips, tuning capacitor, coil cans, two small transformers, the volume control and earphone socket, and
// the small parts in rows. Loose leads and the battery snap trail off the front edge.
// Origin on the surface it lies on, at the middle; front edge toward +Z. The board is .17 x .12 m.
const wide = .17, deep = .12, lift = .0016, thick = .0016, pitch = .00254
type XYZ = [number, number, number]

export function radioBoard(seed = 2207) {
  const g = new T.Group(), r = random(seed), f = partFinishes(), hw = wide / 2, hd = deep / 2, top = lift + thick
  // Printed laminate, with the bare phenolic showing at the sawn edges.
  const edge = .0007, mid = lift + thick / 2
  box(g, [0, mid, 0], [wide - edge * 2, thick, deep - edge * 2], shopFinish('circuit', .46, 0, '#4f9a62', .25))
  for (const s of [-1, 1]) {
    box(g, [0, mid, s * (hd - edge / 2)], [wide, thick, edge], '#9a6c3a')
    box(g, [s * (hw - edge / 2), mid, 0], [edge, thick, deep - edge * 2], '#9a6c3a')
  }
  for (let i = 0; i < 12; i++) {
    const x = -hw + .01 + i * .0136 + r() * .004, z = hd - .004 - r() * .006
    rod(g, [x, 0, z], [x, lift, z], .0008, f.silver, 5)
  }

  // Each part claims its footprint, so nothing is set down through another.
  const taken: [number, number, number, number][] = []
  const hold = (x: number, z: number, w: number, d: number) => { taken.push([x, z, w, d]) }
  const claim = (x: number, z: number, w: number, d: number) => {
    if (taken.some(([ax, az, aw, ad]) => Math.abs(x - ax) < (w + aw) / 2 && Math.abs(z - az) < (d + ad) / 2)) return false
    hold(x, z, w, d)
    return true
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (hw - .007), z = sz * (hd - .007)
    rod(g, [x, top, z], [x, top + .0005, z], .0032, f.copper, 12)
    rod(g, [x, top, z], [x, top + .0006, z], .0018, '#0e0c0a', 10)
    hold(x, z, .009, .009)
  }

  // Ferrite aerial along the back edge in two nylon clips, its fine leads down to the board.
  const back = -hd + .009
  ferriteAerial(g, -.008, top + .0045, back, 0, wide * .78)
  for (const x of [-.066, .05]) box(g, [x, top + .0055, back], [.005, .011, .013], '#d8d2bf')
  for (const x of [-.05, -.02]) rod(g, [x, top + .009, back + .005], [x - .003, top, back + .012], .0004, f.copper, 4)
  hold(-.008, back - .003, wide, .024)

  // Tuning capacitor, then the oscillator coil and three intermediate frequency cans with their coloured cores.
  const row = -hd + .033
  box(g, [-.064, top + .0055, row], [.02, .011, .02], shopFinish('mouldplastic', .4, 0, '#d6cfb6', .2))
  rod(g, [-.064, top + .011, row], [-.064, top + .021, row], .003, f.tin, 12)
  for (const [dx, dz] of [[-.006, .006], [.006, -.006]]) {
    rod(g, [-.064 + dx, top + .011, row + dz], [-.064 + dx, top + .0116, row + dz], .0018, f.tin, 8)
  }
  hold(-.064, row, .023, .023)
  for (const [x, core] of [[-.038, '#b3271e'], [-.014, '#d8b23a'], [.01, '#e6e0cf'], [.034, '#1c1a16']] as const) {
    box(g, [x, top + .0063, row], [.0105, .0126, .0105], f.tin)
    rod(g, [x, top + .0126, row], [x, top + .0131, row], .003, core, 10)
    box(g, [x, top + .0132, row], [.0042, .0003, .0008], '#14110c')
    hold(x, row, .014, .014)
  }
  // Driver and output transformers: laminated core, taped winding across it.
  for (const [x, z, size, tape] of [[.066, row, 1, '#c9a23a'], [.064, row + .026, .8, '#a5431f']] as const) {
    box(g, [x, top + .008 * size, z], [.019 * size, .016 * size, .0075 * size], f.plate)
    box(g, [x, top + .0085 * size, z], [.011 * size, .0125 * size, .0175 * size], tape)
    hold(x, z, .021 * size, .02 * size)
  }

  // Volume control with its switch, the spindle out over the right edge; earphone socket at the left.
  const vz = hd - .024, vy = top + .0125
  rod(g, [.052, vy, vz], [.058, vy, vz], .0095, '#3a2c20', 18)
  rod(g, [.058, vy, vz], [.068, vy, vz], .0115, f.tin, 20)
  rod(g, [.068, vy, vz], [.074, vy, vz], .0045, f.tin, 12)
  rod(g, [.074, vy, vz], [.094, vy, vz], .003, f.silver, 12)
  for (const dz of [-.006, 0, .006]) box(g, [.063, top + .0015, vz + dz], [.0012, .003, .002], f.tin)
  hold(.064, vz, .03, .026)
  box(g, [-.074, top + .0045, hd - .02], [.014, .009, .012], '#1c1a18')
  rod(g, [-.081, top + .005, hd - .02], [-.0875, top + .005, hd - .02], .0035, f.tin, 12)
  hold(-.074, hd - .02, .017, .015)

  // Small parts on a tenth-inch grid, square to the edges as they were stuffed.
  const snap = (v: number) => Math.round(v / pitch) * pitch
  const place = (count: number, w: number, d: number, make: (x: number, z: number, turned: boolean, n: number) => void) => {
    for (let n = 0, tries = 0; n < count && tries < count * 120; tries++) {
      const turned = r() < .4, [fw, fd] = turned ? [d, w] : [w, d]
      const x = snap((r() - .5) * (wide - .014 - fw)), near = row + .012 + fd / 2, far = hd - .012 - fd / 2
      const z = snap(near + r() * (far - near))
      if (claim(x, z, fw + .002, fd + .002)) make(x, z, turned, n++)
    }
  }
  hold(-.008, hd - .006, .07, .008)
  // Two banks of resistors side by side, as the stages were laid out, then the rest wherever they fit.
  for (const [x, z, count] of [[-.034, row + .015, 5], [.012, row + .015, 4]]) for (let n = 0; n < count; n++) {
    const at = snap(z + n * .0102)
    resistor(g, x, top, at, 0, n * 7 + Math.round(x * 1000) + seed)
    hold(x, at, .034, .0085)
  }
  const sleeves = ['#2c4a7a', '#1c1a18', '#2c4a7a', '#8a8c84', '#1c1a18']
  for (const [n, rad] of [.0075, .006, .005, .0042, .0036].entries()) {
    place(1, rad * 2, rad * 2, (x, z) => electrolytic(g, x, top, z, rad, rad * 2.5, sleeves[n]))
  }
  place(4, .033, .0075, (x, z, turned, n) => resistor(g, x, top, z, turned ? Math.PI / 2 : 0, n * 5 + seed))
  place(7, .007, .007, (x, z, _turned, n) => transistor(g, x, top, z, n % 3 === 0))
  place(9, .009, .0045, (x, z, turned, n) => {
    const [ax, az] = turned ? [0, 1] : [1, 0]
    for (const s of [-1, 1]) {
      const lx = x + s * ax * .0025, lz = z + s * az * .0025
      rod(g, [lx, top, lz], [lx, top + .004, lz], .0004, f.tin, 4)
    }
    // Green polyester capacitors among the ceramic discs.
    if (n % 3 === 2) box(g, [x, top + .0075, z], turned ? [.0035, .009, .008] : [.008, .009, .0035], '#2f6a48')
    else {
      const tone = n % 2 ? '#c9762a' : '#b58a4a'
      rod(g, [x - az * .001, top + .0065, z - ax * .001], [x + az * .001, top + .0065, z + ax * .001], .0038, tone, 14)
    }
  })
  leads(g, r, top, hd)
  return g
}

// A small transistor standing on its three legs: black moulded, or an older metal can.
function transistor(g: T.Group, x: number, y: number, z: number, can: boolean) {
  const f = partFinishes()
  for (const [dx, dz] of [[-.0016, 0], [0, .0012], [.0016, 0]]) rod(g, [x + dx, y, z + dz], [x + dx, y + .004, z + dz], .0003, f.tin, 4)
  if (can) rod(g, [x, y + .0036, z], [x, y + .0042, z], .0031, f.tin, 12)
  rod(g, [x, y + .004, z], [x, y + (can ? .0095 : .0088), z], can ? .0027 : .0024, can ? f.tin : '#161514', 12)
}

// Leads cut from the set, soldered at the front edge and lying where they fell; red and black end in the snap
// for a nine volt battery.
function leads(g: T.Group, r: () => number, top: number, hd: number) {
  const f = partFinishes(), z = hd - .006
  const run = (x: number, to: XYZ, tone: string, bare = true) => {
    const sag: XYZ = [(x * 2 + to[0]) / 3, .0012, hd + .008 + r() * .004]
    const bend: XYZ = [(x + to[0] * 2) / 3 + (r() - .5) * .012, .0011, (hd + to[2]) / 2 + .006]
    rod(g, [x, top, z], [x, top + .0007, z], .0014, f.silver, 8)
    wire(g, [[x, top + .0006, z], [x, top + .003, z + .004], sag, bend, to], .0009, tone)
    if (!bare) return
    const dx = to[0] - bend[0], dz = to[2] - bend[2], long = Math.hypot(dx, dz) || 1
    rod(g, to, [to[0] + dx / long * .005, to[1], to[2] + dz / long * .005], .0004, f.tin, 4)
  }
  const snap: XYZ = [-.046, .0025, hd + .04]
  box(g, snap, [.026, .005, .0125], '#1a1816')
  rod(g, [snap[0] - .0064, .005, snap[2]], [snap[0] - .0064, .0078, snap[2]], .0028, f.tin, 12)
  rod(g, [snap[0] + .0064, .005, snap[2]], [snap[0] + .0064, .0074, snap[2]], .004, f.tin, 6)
  run(-.034, [snap[0] - .004, .0012, snap[2] - .0062], '#b3271e', false)
  run(-.026, [snap[0] + .004, .0012, snap[2] - .0062], '#161514', false)
  run(-.004, [.004, .0011, hd + .036], '#c8a42c')
  run(.004, [.03, .0011, hd + .03], '#c8a42c')
  run(.018, [.048, .0011, hd + .042], '#e6e0cf')
}
