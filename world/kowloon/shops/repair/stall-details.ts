import { paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { shelfTag } from '../../../../components/retail/shelf-tag'

// Each helper dresses one part of the clock, radio and television stall, in the stall's own frame.
const steel = () => new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })

// Drawers with cup pulls under the top, a worn front lip and a small vice clamped at the end.
export function benchFittings(g: T.Group) {
  const metal = steel()
  for (const x of [2.78, 3.98]) {
    box(g, [x, .735, -4.665], [.98, .11, .018], '#6e4a2c')
    box(g, [x, .735, -4.654], [.95, .086, .006], '#7e5834')
    rod(g, [x - .06, .735, -4.646], [x + .06, .735, -4.646], .009, metal, 10)
    shelfTagAt(g, x + .3, .735, -4.649, x < 3 ? '\u96f6\u4ef6' : '\u5de5\u5177')
  }
  box(g, [3.4, .848, -4.633], [2.4, .006, .014], '#b08a5e')
  box(g, [4.45, .875, -4.72], [.09, .06, .075], '#41504a')
  box(g, [4.45, .925, -4.7], [.1, .045, .022], '#53635c')
  box(g, [4.45, .925, -4.655], [.1, .045, .022], '#53635c')
  rod(g, [4.45, .89, -4.69], [4.45, .89, -4.59], .008, metal, 10)
  rod(g, [4.4, .89, -4.595], [4.5, .89, -4.595], .005, metal, 8)
}
function shelfTagAt(g: T.Group, x: number, y: number, z: number, name: string) {
  const slip = shelfTag(name, '\u2022', .09)
  slip.position.set(x, y, z)
  g.add(slip)
}

// The opened set's back panel lies beside it, with a soldering iron on its spring stand and spare valves.
export function openSetParts(g: T.Group) {
  const metal = steel()
  const back = box(g, [3.82, .9, -5.07], [.34, .012, .27], '#5a4030')
  back.rotation.set(.34, -.3, 0)
  for (let i = 0; i < 6; i++) box(back as unknown as T.Group, [-.12 + i * .048, .0075, -.02], [.014, .002, .15], '#1b130e')
  for (let i = 0; i < 9; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.019, .0028, 5, 16), metal)
    ring.rotation.y = Math.PI / 2
    ring.position.set(3.0 + i * .012, .877, -4.76)
    g.add(ring)
  }
  wire(g, [[3.0, .852, -4.76], [3.03, .86, -4.76], [3.13, .86, -4.76], [3.14, .852, -4.76]], .004, metal)
  rod(g, [2.99, .882, -4.76], [3.14, .884, -4.76], .0055, metal, 10)
  rod(g, [3.14, .884, -4.76], [3.25, .886, -4.755], .016, '#7a2a1c', 14)
  wire(g, [[3.25, .886, -4.755], [3.33, .853, -4.72], [3.3, .852, -4.66], [3.42, .852, -4.64]], .0038, '#181614')
}

// Glass valves, resistors and a green circuit board sorted on the newspaper, and a tray of screws.
export function valvesAndBoards(g: T.Group) {
  const r = random(833), metal = steel()
  const glass = new T.MeshPhongMaterial({ color: '#cfe0e0', transparent: true, opacity: .4, depthWrite: false, shininess: 110 })
  for (let i = 0; i < 9; i++) {
    const x = 3.62 + (i % 5) * .044 + (r() - .5) * .008, z = -4.86 + Math.floor(i / 5) * .055, tall = .045 + r() * .03
    rod(g, [x, .85, z], [x, .865, z], .016, '#2a241e', 12)
    rod(g, [x, .865, z], [x, .865 + tall, z], .0145, glass, 12)
    box(g, [x, .865 + tall * .5, z], [.011, tall * .72, .004], '#6a6a66')
    const dome = new T.Mesh(new T.SphereGeometry(.0145, 10, 5, 0, 6.3, 0, Math.PI / 2), glass)
    dome.position.set(x, .865 + tall, z)
    g.add(dome)
  }
  box(g, [2.82, .855, -4.9], [.17, .006, .12], '#2f6a42')
  const tracks = new T.Mesh(new T.PlaneGeometry(.17, .12).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ map: paintedMap('circuit', 'color') }))
  tracks.position.set(2.82, .8583, -4.9)
  g.add(tracks)
  for (let i = 0; i < 34; i++) {
    const x = 2.75 + r() * .14, z = -4.945 + r() * .09
    if (i % 3) rod(g, [x, .862, z], [x + .016, .862, z], .0032, ['#b98a52', '#3a5a8a', '#a53a2a'][i % 3], 7)
    else rod(g, [x, .858, z], [x, .874, z], .0055, i % 2 ? '#c4a23a' : '#22303a', 9)
  }
  for (const [dx, dz, w, d] of [[0, -.06, .2, .006], [0, .06, .2, .006], [-.1, 0, .006, .12], [0, 0, .006, .12], [.1, 0, .006, .12]])
    box(g, [2.56 + dx, .862, -4.8 + dz], [w, .032, d], '#8a8c84')
  box(g, [2.56, .849, -4.8], [.2, .004, .12], '#73756e')
  for (let i = 0; i < 70; i++) rod(g, [2.47 + r() * .18, .854 + r() * .008, -4.85 + r() * .1], [2.48 + r() * .18, .854 + r() * .008, -4.85 + r() * .1], .0022, metal, 5)
}

// Screwdrivers with fluted handles and bright shafts, standing in a drilled block.
export function driverRack(g: T.Group) {
  const metal = steel()
  box(g, [4.2, .872, -4.7], [.27, .048, .062], '#8a6238')
  for (const [i, tone] of ['#b3271e', '#d0a02c', '#2a5c46', '#2c4a7a', '#b3271e', '#1c1a18'].entries()) {
    const x = 4.095 + i * .042, tall = .06 + (i % 3) * .016
    rod(g, [x, .896, -4.7], [x, .896 + tall, -4.7], .0035, metal, 8)
    rod(g, [x, .896 + tall, -4.7], [x, .896 + tall + .012, -4.7], .007, metal, 10)
    rod(g, [x, .908 + tall, -4.7], [x, .962 + tall, -4.7], .0125, tone, 8)
    rod(g, [x, .962 + tall, -4.7], [x, .974 + tall, -4.7], .009, tone, 8)
  }
}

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

// Clocks waiting on the wall above the bench, each stopped at its own time.
export function wallClocks(g: T.Group) {
  const r = random(5151)
  for (const [i, [x, y, size]] of ([[2.45, 1.62, .13], [2.82, 1.78, .1], [3.14, 1.58, .115], [3.5, 1.82, .09], [4.3, 1.66, .14]] as const).entries()) {
    const face = canvasMap(128, 128, c => {
      c.fillStyle = '#ece5cf'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill()
      c.fillStyle = '#1d1a16'
      for (let k = 0; k < 12; k++) { c.save(); c.translate(64, 64); c.rotate(k * Math.PI / 6); c.fillRect(-2, -55, 4, k % 3 ? 7 : 13); c.restore() }
      for (const [a, long, wide] of [[r() * 6.3, 30, 6], [r() * 6.3, 46, 3]] as const) {
        c.save(); c.translate(64, 64); c.rotate(a); c.fillRect(-wide / 2, -long, wide, long + 8); c.restore()
      }
    })
    const z = -5.315
    rod(g, [x, y, z - .03], [x, y, z + .025], size, ['#5f3a1f', '#2c4a3a', '#8a2a20', '#b4a26a', '#3a3a38'][i], i === 0 ? 8 : 32)
    const dial = new T.Mesh(new T.CircleGeometry(size * .82, 32), new T.MeshLambertMaterial({ map: face, emissive: '#2a281f' }))
    dial.position.set(x, y, z + .027)
    g.add(dial)
    if (i % 2 === 0) {
      box(g, [x, y - size - .08, z], [size * .7, .16, .03], '#4a2c18')
      wire(g, [[x, y - size, z + .02], [x, y - size - .12, z + .022]], .0022, '#b89a52')
      rod(g, [x, y - size - .12, z + .012], [x, y - size - .12, z + .028], .022, '#b89a52', 20)
    }
  }
}

// A stitched seat on the stool, a ring brace and splayed feet.
export function stoolSeat(g: T.Group) {
  const pad = new T.Mesh(new T.SphereGeometry(.158, 28, 8, 0, 6.3, 0, Math.PI / 2), new T.MeshPhongMaterial({ color: '#8a3b26', shininess: 30 }))
  pad.scale.y = .22
  pad.position.set(3.2, .498, -4.38)
  g.add(pad)
  const piping = new T.Mesh(new T.TorusGeometry(.158, .007, 7, 40), new T.MeshLambertMaterial({ color: '#4a1c12' }))
  piping.rotation.x = Math.PI / 2
  piping.position.set(3.2, .5, -4.38)
  g.add(piping)
  const metal = steel()
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + .4, x = 3.2 + Math.cos(a) * .17, z = -4.38 + Math.sin(a) * .17
    rod(g, [3.2, .24, -4.38], [x, .012, z], .016, metal, 10)
    rod(g, [x, 0, z], [x, .024, z], .024, '#1c1a16', 12)
  }
  box(g, [3.3, .53, -4.33], [.09, .006, .06], '#7a7466').rotation.y = .5
}

// A felt mat, the handset flex and a card of customers' numbers under the telephone.
export function telephoneCorner(g: T.Group) {
  box(g, [2.86, .848, -5.1], [.3, .006, .25], '#6a2a24')
  const slip = shelfTag('\u96fb\u8a71', '3-825 661', .12)
  slip.position.set(2.86, .835, -4.955)
  g.add(slip)
  for (let i = 0; i < 3; i++) box(g, [2.66, .852 + i * .012, -5.1], [.13, .01, .18], i % 2 ? '#2c4a5a' : '#8a2a22').rotation.y = .06 * i
  wire(g, [[2.95, .9, -5.16], [3.06, .855, -5.22], [3.14, .85, -5.28], [3.18, .6, -5.3]], .0042, '#1d1b19')
}

// A customer's slip taped to the top corner of a set on the repair shelves.
export function setTicket(set: T.Group, i: number, top: number, front: number) {
  const slip = shelfTag(['\u5f35\u592a', '\u5169\u6a13\u4f55', '\u660e\u4ed4', '\u5f85\u96f6\u4ef6'][i % 4], ['$45', '$60', '$30'][i % 3], .066, i % 3 ? '#e8dab2' : '#d9a09a')
  slip.position.set(-.09, top - .022, front)
  slip.rotation.z = (i % 5 - 2) * .06
  set.add(slip)
}
