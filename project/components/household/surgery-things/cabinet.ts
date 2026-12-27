// The medicine cabinet over the doctor's desk: a wall-hung glazed cupboard of varnished wood, one door left ajar and
// its key in the lock, over an open shelf of dressings and instruments, with moulded cornice and foot, and brass ears
// screwed to the wall. Back to the wall at z 0, floor at y 0.
// Size and place follow the drawn prop; the stock is inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { forceps, gauze, kidneyDish, swabJar } from '../theatre/instruments'
import { enamel, glass } from '../theatre/finishes'
import { bottle, carton, painted, shade } from './kit'

const wide = .82, deep = .2, gap = .003, foot = 1.5, head = 2.09
const side = .022, inner = wide - side * 2 - .014

// Red-brown varnish over a long grain that runs up the sheet, with open pores and old scratches.
const wood = () => material('surg-cabinet-wood', () => {
  const map = texture(512, 1024, 29, (c, r, w, h) => {
    c.fillStyle = '#7c4a2a'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      const x = r() * w
      c.strokeStyle = r() < .65 ? `rgba(40,18,6,${.15 + r() * .35})` : `rgba(196,140,86,${.12 + r() * .2})`
      c.lineWidth = .6 + r() * 2.6
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 18 - 9, h * .33, x + r() * 18 - 9, h * .66, x, h); c.stroke()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = r() < .5 ? 'rgba(230,190,130,.14)' : 'rgba(20,10,4,.18)'
      c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 16, 12 + r() * 60, 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(30,12,4,${.2 + r() * .4})`
      c.fillRect(r() * w, r() * h, 1, 2 + r() * 7)
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h
      c.strokeStyle = `rgba(226,188,140,${.15 + r() * .25})`; c.lineWidth = .7
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 50 - 25, y + r() * 30 - 15); c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: .34, bumpMap: map, bumpScale: .4 })
})
const brass = () => flat('#a8884c', .32, .85)
// Metres of timber one sheet of grain covers, across and along.
const across = .24, along = .7

// A softened length of timber. Its grain keeps one size and runs the long way, so stiles and rails read as
// separate pieces of wood.
function timber(p: Parts, size: XYZ, at: XYZ, soft: number) {
  const shape = new RoundedBoxGeometry(...size, 2, Math.min(soft, Math.min(...size) * .45))
  const pos = shape.getAttribute('position'), uv = shape.getAttribute('uv'), long = size.indexOf(Math.max(...size))
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3()
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2)
    const n = b.sub(a).cross(c.sub(a)).toArray().map(Math.abs), face = n.indexOf(Math.max(...n))
    const v = face === long ? (long + 1) % 3 : long, u = 3 - face - v
    for (let k = i; k < i + 3; k++) uv.setXY(k,
      pos.getComponent(k, u) / across + at[0] * 3.7 + at[1] * 2.3, pos.getComponent(k, v) / along + at[1] * 1.9 + at[0])
  }
  p.add(wood(), shape, at)
}

// A moulding run round the front and both ends with mitred corners, closed above and below. The profile is
// [projection, height] pairs from foot to head.
function moulding(p: Parts, profile: [number, number][], half: number, front: number) {
  const points: number[] = [], uvs: number[] = []
  const ring = ([out, y]: [number, number]): XYZ[] => [[-half - out, y, gap], [-half - out, y, front + out], [half + out, y, front + out], [half + out, y, gap]]
  const quad = (corners: XYZ[], uv: [number, number][]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) { points.push(...corners[i]); uvs.push(...uv[i]) }
  }
  let run = 0
  for (let j = 1; j < profile.length; j++) {
    const low = ring(profile[j - 1]), high = ring(profile[j])
    const next = run + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1])
    for (let k = 0; k < 3; k++) {
      const corners = [low[k], low[k + 1], high[k + 1], high[k]], axis = k === 1 ? 0 : 2
      quad(corners, corners.map((v, i): [number, number] => [(i < 2 ? run : next) / across, v[axis] / along]))
    }
    run = next
  }
  for (const [at, order] of [[0, [3, 2, 1, 0]], [profile.length - 1, [0, 1, 2, 3]]] as const) {
    const lid = ring(profile[at]), corners = order.map(i => lid[i])
    quad(corners, corners.map((v): [number, number] => [v[2] / across, v[0] / along]))
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  shape.computeVertexNormals()
  p.add(wood(), shape)
}

// A slotted screw head facing the room.
function screw(p: Parts, [x, y, z]: XYZ, r = .0024) {
  p.ball(brass(), [r * 2, r * 2, r], [x, y, z], 8)
  p.box(flat('#3a2c14', .6, .4), [r * 1.6, r * .35, .0004], [x, y, z + r * .5], .0001)
}

// A glazed door in its own frame, hinged on its outer edge: `way` -1 is hinged on the left, 1 on the right.
function door(way: -1 | 1, open: number) {
  const p = new Parts(), w = inner / 2 + .006, h = head - foot - .062, stile = .038
  const mid = -way * w / 2
  for (const x of [-way * stile / 2, -way * (w - stile / 2)]) timber(p, [stile, h, .018], [x, 0, 0], .003)
  // The rails stop inside the stiles and stand a hair back from their faces.
  for (const s of [-1, 1]) timber(p, [w - stile * 2 + .004, stile, .014], [mid, s * (h - stile) / 2, -.0004], .002)
  timber(p, [w - stile * 2 + .004, .014, .011], [mid, .015, -.0008], .001)
  // Rounded beads pin the glass into the frame.
  const openW = w - stile * 2, openH = h - stile * 2
  for (const s of [-1, 1]) {
    timber(p, [openW, .007, .01], [mid, s * (openH / 2 - .0032), .003], .003)
    timber(p, [.007, openH - .012, .01], [mid + s * (openW / 2 - .0032), 0, .003], .003)
  }
  // The closed leaf carries the strip that covers the meeting gap.
  if (way < 0) timber(p, [.008, h - .004, .006], [w - .002, 0, .0115], .0028)
  p.add(glass('#cfe4dc', .13), new T.PlaneGeometry(w - stile * 1.6, h - stile * 1.6), [mid, 0, -.002])
  // The maker of the cabinet glazed a red cross into each door.
  const red = flat('#a32018', .3)
  // Painted on the face of the pane.
  p.box(red, [.052, .017, .0012], [mid, h * .29, -.0013], .0004)
  for (const s of [-1, 1]) p.box(red, [.017, .0175, .0012], [mid, h * .29 + s * .0178, -.0013], .0004)

  const x = -way * (w - stile / 2)
  // A turned knob on its stem and rose.
  p.add(brass(), new T.CylinderGeometry(.0075, .0085, .0024, 18).rotateX(Math.PI / 2), [x, .02, .0101])
  p.bar(brass(), [x, .02, .01], [x, .02, .02], .0038)
  p.ball(brass(), [.02, .02, .015], [x, .02, .025], 14)
  // An oval keyhole plate, screwed top and bottom.
  p.add(brass(), new T.CylinderGeometry(.008, .008, .0022, 20).rotateX(Math.PI / 2).scale(.8, 1.7, 1), [x, -.035, .0099])
  for (const s of [-1, 1]) screw(p, [x, -.035 + s * .0095, .011], .0017)
  const dark = flat('#171008', .8)
  p.add(dark, new T.CircleGeometry(.0024, 12), [x, -.0335, .01115])
  p.box(dark, [.0022, .006, .0004], [x, -.0375, .01105], .0001)
  // Butt hinges: three knuckles with finials, and the leaf screwed to the stile.
  for (const y of [-h * .34, h * .34]) {
    p.box(brass(), [.012, .052, .0014], [-way * .0065, y, .0095], .0004)
    for (const s of [-1, 0, 1]) p.bar(brass(), [0, y + s * .0185 - .0088, .009], [0, y + s * .0185 + .0088, .009], .005)
    for (const s of [-1, 1]) {
      p.ball(brass(), [.007, .009, .007], [0, y + s * .03, .009], 8)
      screw(p, [-way * .0085, y + s * .018, .0105])
    }
  }
  if (way > 0) {
    // The key left part-turned in the lock: collar, shank and a flat oval bow, its tag on a loop of red string.
    p.bar(brass(), [x, -.035, .01], [x, -.035, .032], .0024)
    p.bar(brass(), [x, -.035, .017], [x, -.035, .02], .0042)
    p.add(brass(), new T.TorusGeometry(.0095, .0024, 8, 22).rotateY(Math.PI / 2).scale(1, .8, 1).rotateZ(.9), [x, -.035, .041])
    p.cord(flat('#8c241c', .8), [[x + .0055, -.04, .0395], [x - .001, -.062, .035], [x + .003, -.084, .03], [x + .008, -.102, .029],
      [x + .009, -.084, .033], [x + .004, -.062, .04], [x + .0065, -.04, .0425]], .0008)
    p.add(flat('#d8cfb4', .9), new RoundedBoxGeometry(.028, .038, .0016, 2, .0005).rotateZ(.12), [x + .009, -.115, .028])
    p.add(brass(), new T.TorusGeometry(.0032, .0009, 6, 14), [x + .0082, -.102, .0292])
  }
  const g = p.group()
  g.position.set(way * (inner / 2 + .007), (foot + head) / 2 + .003, gap + deep + .011)
  // Positive opens the door out into the room.
  g.rotation.y = way * open
  // Varnish rubbed pale about the knob, and finger grease on the glass beside it.
  const rubbed = shade('#e0ab70', .5, .05, .15, true, 31)
  rubbed.position.set(x, -.004, .0093)
  const grease = shade('#b9ae8c', .2, .08, .12, true, 32)
  grease.position.set(x + way * .06, -.02, -.0011)
  g.add(rubbed, grease)
  return g
}

export function cabinet() {
  const p = new Parts(), z = gap + deep / 2
  // Carcass: two sides and a boarded back between a moulded foot and cornice.
  for (const s of [-1, 1]) timber(p, [side, head - foot - .044, deep], [s * (wide - side) / 2, (foot + head) / 2, z], .003)
  const boards = 6, board = (wide - side * 2 + .004) / boards
  p.box(flat('#4a3a26', .9), [board * boards, head - foot - .04, .003], [0, (foot + head) / 2, gap + .0025], .001)
  for (let i = 0; i < boards; i++) p.box(painted('#d6d2be', 31), [board - .0016, head - foot - .04, .008],
    [(i - (boards - 1) / 2) * board, (foot + head) / 2, gap + .0075], .0015)
  moulding(p, [[0, head - .026], [.004, head - .026], [.004, head - .022], [.006, head - .017], [.011, head - .012],
    [.018, head - .009], [.022, head - .008], [.022, head - .002], [.02, head]], wide / 2, gap + deep + .021)
  moulding(p, [[.006, foot], [.015, foot + .003], [.018, foot + .009], [.015, foot + .015], [.009, foot + .018],
    [.008, foot + .026]], wide / 2, gap + deep + .013)
  // Brass ears screwed through to the wall.
  for (const s of [-1, 1]) {
    p.box(brass(), [.032, .018, .0016], [s * (wide / 2 + .013), head - .09, .0028], .0007)
    screw(p, [s * (wide / 2 + .019), head - .09, .0042], .0038)
  }
  // A glass shelf on brass pegs, its green edge forward.
  const shelf = foot + .292
  p.add(glass('#a8d4c0', .42), new T.BoxGeometry(wide - side * 2 - .004, .006, deep - .03), [0, shelf, z])
  for (const s of [-1, 1]) for (const dz of [-.06, .06]) p.bar(brass(), [s * (wide / 2 - side + .002), shelf - .007, z + dz], [s * (wide / 2 - side - .016), shelf - .007, z + dz], .0035)

  const low = foot + .026, high = shelf + .003, at = (x: number, y: number, dz = 0): XYZ => [x, y, z + dz]
  // Above: brown and green bottles, tallest at the back.
  const top: [number, number, number, number, string][] = [
    [-.34, .03, .17, 0, '#4a2208'], [-.272, .026, .135, 9, '#5a2c0c'], [-.215, .031, .19, 6, '#b9cfc4'], [-.14, .023, .11, 11, '#1f4632'],
    [.065, .032, .175, 1, '#cfc8b4'], [.135, .026, .14, 10, '#4a2208'], [.2, .026, .14, 13, '#4a2208'],
    [.34, .03, .16, 7, '#d5dccf'],
  ]
  top.forEach(([x, r, h, cell, color], i) => bottle(p, at(x, high, i % 3 * .014 - .02), r, h, cell, color, i % 2 ? '#25221d' : '#8f241c', Math.sin(i * 4) * .3))
  carton(p, at(-.052, high, -.01), [.085, .12, .06], 3, .08)
  carton(p, at(.272, high, -.02), [.062, .105, .05], 4, -.1, '#d6d2c2')
  // Below: stacked cartons, squat jars and the tall ones.
  carton(p, at(-.305, low, .005), [.12, .062, .085], 15, .04)
  carton(p, at(-.305, low + .062, .005), [.11, .055, .075], 5, -.11, '#d6d2c2')
  bottle(p, at(-.21, low, .02), .026, .12, 8, '#d5dccf', '#8f241c', .2)
  bottle(p, at(-.15, low, -.035), .03, .165, 2, '#4a2208', '#25221d', -.15)
  carton(p, at(-.065, low, -.015), [.08, .15, .055], 2, .05, '#c7a85e')
  bottle(p, at(.028, low, .02), .033, .13, 12, '#cfc8b4', '#31507a', .1)
  for (let i = 0; i < 3; i++) carton(p, at(.135, low + i * .036, -.005), [.13, .036, .09], [14, 3, 15][i], Math.sin(i * 5) * .09)
  bottle(p, at(.255, low, .012), .028, .19, 0, '#4a2208', '#25221d', -.2)
  bottle(p, at(.33, low, -.03), .031, .2, 9, '#5a2c0c', '#25221d', .15)

  // The open shelf below, on two brackets.
  const y = 1.3
  timber(p, [wide - .02, .022, deep + .02], [0, y - .011, gap + (deep + .02) / 2], .007)
  for (const s of [-1, 1]) {
    const x = s * (wide / 2 - .09), iron = flat('#2e2b26', .55, .5)
    p.box(iron, [.02, .12, .004], [x, y - .082, gap + .002], .001)
    p.box(iron, [.02, .004, deep * .8], [x, y - .0245, gap + .004 + deep * .4], .001)
    p.bar(iron, [x, y - .13, gap + .006], [x, y - .027, gap + deep * .66], .004, .004, 8)
    for (const dy of [.038, .104]) screw(p, [x, y - dy, gap + .0045])
  }
  // An enamel tray of instruments, the dressing jar, folded gauze and a kidney dish.
  p.box(enamel('#d6d3c4'), [.21, .006, .13], [-.25, y + .003, gap + .11], .002)
  for (const s of [-1, 1]) {
    p.box(enamel('#31507a'), [.21, .016, .004], [-.25, y + .012, gap + .11 + s * .065], .0015)
    p.box(enamel('#d6d3c4'), [.004, .015, .124], [-.25 + s * .104, y + .0115, gap + .11], .0015)
  }
  forceps(p, [-.26, y + .006, gap + .09], .15, Math.PI / 2 + .08)
  forceps(p, [-.245, y + .006, gap + .135], .13, Math.PI / 2 - .12)
  swabJar(p, [-.06, y, gap + .09])
  gauze(p, [.07, y, gap + .12], 5, .075)
  kidneyDish(p, [.2, y, gap + .115], .08)
  bottle(p, at(.32, y, -.01), .032, .155, 8, '#b9cfc4', '#8f241c', -.2)

  const g = p.group()
  g.add(door(-1, 0), door(1, .42))
  // Every solid part takes and throws shadow, doors included; glass and soft shade throw none.
  g.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.receiveShadow = true
    o.castShadow = !(o.material as T.Material).transparent
  })
  const behind = shade('#0e0a06', .7, wide * 1.12, (head - foot) * 1.1, true, 27)
  behind.position.set(.015, (foot + head) / 2 - .03, .0012)
  const under = shade('#0c0804', .75, wide * 1.05, .14, true, 28)
  under.position.set(.015, y - .085, .0017)
  g.add(behind, under)
  return g
}
