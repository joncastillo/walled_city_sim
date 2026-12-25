// The medicine cabinet over the doctor's desk: a wall-hung glazed cupboard of varnished wood, one door left ajar and
// its key in the lock, over an open shelf of dressings and instruments. Back to the wall at z 0, floor at y 0.
// Size and place follow the drawn prop; the stock is inferred.
import * as T from 'three'
import { flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { forceps, gauze, kidneyDish, swabJar } from '../theatre/instruments'
import { glass } from '../theatre/finishes'
import { bottle, carton, painted, shade } from './kit'

const wide = .82, deep = .2, gap = .003, foot = 1.5, head = 2.09
const side = .022, inner = wide - side * 2 - .014

// Red-brown varnish over a long grain, rubbed pale where hands go.
const wood = () => material('surg-cabinet-wood', () => {
  const map = texture(512, 512, 29, (c, r, w, h) => {
    c.fillStyle = '#7c4a2a'; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) {
      const x = r() * w
      c.strokeStyle = r() < .65 ? `rgba(40,18,6,${.15 + r() * .35})` : `rgba(196,140,86,${.12 + r() * .2})`
      c.lineWidth = .6 + r() * 2.6
      c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + r() * 18 - 9, h * .33, x + r() * 18 - 9, h * .66, x + r() * 6 - 3, h); c.stroke()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = r() < .5 ? 'rgba(230,190,130,.14)' : 'rgba(20,10,4,.18)'
      c.beginPath(); c.ellipse(r() * w, r() * h, 4 + r() * 30, 2 + r() * 10, 0, 0, 7); c.fill()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: .34 })
})
const brass = () => flat('#a8884c', .32, .85)

// A glazed door in its own frame, hinged on its outer edge: `way` -1 is hinged on the left, 1 on the right.
function door(way: -1 | 1, open: number) {
  const p = new Parts(), w = inner / 2 + .006, h = head - foot - .062, stile = .038
  const mid = -way * w / 2
  for (const x of [-way * stile / 2, -way * (w - stile / 2)]) p.box(wood(), [stile, h, .018], [x, 0, 0], .003)
  // The rails stop inside the stiles and stand a hair back from their faces.
  for (const s of [-1, 1]) p.box(wood(), [w - stile * 2 + .004, stile, .014], [mid, s * (h - stile) / 2, -.0004], .002)
  p.box(wood(), [w - stile * 2 + .004, .014, .011], [mid, .015, -.0008], .001)
  p.add(glass('#cfe4dc', .13), new T.PlaneGeometry(w - stile * 1.6, h - stile * 1.6), [mid, 0, -.002])
  // The maker of the cabinet glazed a red cross into each door.
  const red = flat('#a32018', .3)
  p.box(red, [.052, .017, .0012], [mid, h * .29, .0016], .0004)
  for (const s of [-1, 1]) p.box(red, [.017, .0175, .0012], [mid, h * .29 + s * .0178, .0016], .0004)
  p.ball(brass(), [.02, .02, .016], [-way * (w - stile / 2), .02, .019], 14)
  p.box(brass(), [.012, .034, .003], [-way * (w - stile / 2), -.035, .0102], .001)
  for (const y of [-h * .34, h * .34]) p.bar(brass(), [0, y - .028, .008], [0, y + .028, .008], .0052)
  if (way > 0) {
    // The key left in the lock, its tag on a loop of red string.
    const x = -(w - stile / 2)
    p.bar(brass(), [x, -.035, .012], [x, -.035, .034], .0026)
    p.add(brass(), new T.TorusGeometry(.009, .0024, 6, 18), [x, -.035, .042])
    p.cord(flat('#8c241c', .8), [[x, -.044, .042], [x + .012, -.072, .032], [x + .008, -.098, .028]], .0011)
    p.box(flat('#d8cfb4', .9), [.028, .036, .0016], [x + .008, -.115, .028], .0005)
  }
  const g = p.group()
  g.position.set(way * (inner / 2 + .007), (foot + head) / 2 + .003, gap + deep + .011)
  // Positive opens the door out into the room.
  g.rotation.y = way * open
  return g
}

export function cabinet() {
  const p = new Parts(), z = gap + deep / 2
  // Carcass: two sides, a back set between them, and a top and foot that oversail.
  for (const s of [-1, 1]) p.box(wood(), [side, head - foot - .044, deep], [s * (wide - side) / 2, (foot + head) / 2, z], .003)
  p.box(painted('#d6d2be', 31), [wide - side * 2 + .004, head - foot - .04, .008], [0, (foot + head) / 2, gap + .006], .001)
  p.box(wood(), [wide + .03, .026, deep + .036], [0, head - .013, z + .012], .006)
  p.box(wood(), [wide + .008, .01, deep + .014], [0, head - .031, z + .004], .003)
  p.box(wood(), [wide + .012, .026, deep + .028], [0, foot + .013, z + .008], .005)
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
  p.box(wood(), [wide - .02, .022, deep + .02], [0, y - .011, gap + (deep + .02) / 2], .004)
  for (const s of [-1, 1]) {
    const x = s * (wide / 2 - .09), iron = flat('#2e2b26', .55, .5)
    p.box(iron, [.02, .12, .004], [x, y - .082, gap + .002], .001)
    p.box(iron, [.02, .004, deep * .8], [x, y - .0245, gap + .004 + deep * .4], .001)
    p.bar(iron, [x, y - .13, gap + .006], [x, y - .027, gap + deep * .66], .004, .004, 8)
  }
  // An enamel tray of instruments, the dressing jar, folded gauze and a kidney dish.
  p.box(flat('#d6d3c4', .28), [.21, .006, .13], [-.25, y + .003, gap + .11], .002)
  for (const s of [-1, 1]) {
    p.box(flat('#31507a', .3), [.21, .016, .004], [-.25, y + .012, gap + .11 + s * .065], .0015)
    p.box(flat('#d6d3c4', .28), [.004, .015, .124], [-.25 + s * .104, y + .0115, gap + .11], .0015)
  }
  forceps(p, [-.26, y + .006, gap + .09], .15, Math.PI / 2 + .08)
  forceps(p, [-.245, y + .006, gap + .135], .13, Math.PI / 2 - .12)
  swabJar(p, [-.06, y, gap + .09])
  gauze(p, [.07, y, gap + .12], 5, .075)
  kidneyDish(p, [.2, y, gap + .115], .08)
  bottle(p, at(.32, y, -.01), .032, .155, 8, '#b9cfc4', '#8f241c', -.2)

  const g = p.group()
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  g.add(door(-1, 0), door(1, .42))
  const behind = shade('#0e0a06', .7, wide * 1.12, (head - foot) * 1.1, true, 27)
  behind.position.set(.015, (foot + head) / 2 - .03, .0012)
  const under = shade('#0c0804', .75, wide * 1.05, .14, true, 28)
  under.position.set(.015, y - .085, .0017)
  g.add(behind, under)
  return g
}
