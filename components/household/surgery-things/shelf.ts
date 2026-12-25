// Three painted boards on iron brackets by the east window, holding the clinic's spare stock: cartons and bottles with
// printed labels, paper dose envelopes, an ampoule box, gauze and bandage, with paper stock slips on the board edges,
// a clipped bunch on a nail and a spike of old ones. Back to the wall at z 0, floor at y 0.
// The boards and their heights follow the drawn prop it replaces; what stands on them is inferred.
import * as T from 'three'
import { flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { pressureGauge } from '../surgery'
import { bottle, carton, painted, shade } from './kit'
import { slip } from './slips'

const wide = .62, deep = .2, thick = .022, gap = .002

function board(p: Parts, y: number) {
  p.box(painted('#8fa08c'), [wide, thick, deep], [0, y - thick / 2, gap + deep / 2], .004)
  for (const x of [-.24, .24]) {
    const iron = flat('#2e2b26', .55, .5)
    p.box(iron, [.022, .15, .004], [x, y - thick - .075, gap + .002], .001)
    // Slotted screw heads hold the leg to the wall.
    for (const dy of [.052, .136]) {
      p.ball(flat('#57524a', .45, .7), [.011, .011, .005], [x, y - thick - dy, gap + .0045], 10)
      p.box(flat('#14120f', .9), [.008, .0016, .001], [x, y - thick - dy, gap + .0072], .0003)
    }
    p.box(iron, [.022, .004, deep * .82], [x, y - thick - .003, gap + .004 + deep * .41], .001)
    p.bar(iron, [x, y - thick - .13, gap + .006], [x, y - thick - .006, gap + deep * .7], .0045, .0045, 8)
    for (const dy of [.03, .12]) p.ball(flat('#6e4326', .8, .3), [.008, .008, .004], [x, y - thick - dy, gap + .006], 8)
  }
}

// The paint on a board's front edge, rubbed to the wood where hands reach in and chipped along the arrises.
const rubbed = () => material('surg-shelf-edge', () => {
  const map = texture(1024, 36, 43, (c, r, w, h) => {
    for (let i = 0; i < 9; i++) {
      const x = r() * w, d = 30 + r() * 90, g = c.createRadialGradient(x, 4, 0, x, 4, d)
      g.addColorStop(0, 'rgba(156,120,76,.8)'); g.addColorStop(1, 'rgba(156,120,76,0)')
      c.fillStyle = g; c.fillRect(x - d, 0, d * 2, h)
    }
    for (let i = 0; i < 150; i++) {
      c.fillStyle = r() < .55 ? 'rgba(84,56,32,.95)' : r() < .5 ? 'rgba(38,28,18,.9)' : 'rgba(206,200,176,.7)'
      c.beginPath(); c.ellipse(r() * w, r() < .5 ? r() * 4 : h - r() * 5, 1 + r() * r() * 14, 1 + r() * 3, 0, 0, 7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 })
})

// Stock notes pasted along a board's front edge, under what they count: [x, width, paper, lean].
function edgeSlips(p: Parts, y: number, notes: [number, number, number, number][]) {
  for (const [x, w, kind, lean] of notes) slip(p, [x, y - .003, gap + deep + .0012], w, .027, kind, lean, .006)
}

// A bunch of order slips in a bulldog clip, hung on a nail below the lower board.
function clipped(p: Parts, [x, y, z]: XYZ) {
  const nail = flat('#3a332a', .6, .6), steel = flat('#22211f', .4, .7)
  p.bar(nail, [x, y, gap], [x, y + .003, z + .014], .0022)
  p.ball(nail, [.008, .008, .004], [x, y + .003, z + .015], 8)
  p.add(steel, new T.TorusGeometry(.009, .0014, 6, 18), [x, y - .007, z + .009])
  p.box(steel, [.032, .016, .007], [x, y - .022, z + .006], .002)
  for (const [i, [w, h, kind, lean]] of ([[.058, .098, 3, .09], [.052, .082, 1, -.11], [.048, .066, 0, .02], [.04, .05, 2, -.05]] as const).entries())
    slip(p, [x, y - .024, z + .0025 + i * .0016], w, h, kind, lean, .005 + i * .001)
}

// Old slips run down on a wire spike in a turned wood foot.
function spike(p: Parts, [x, y, z]: XYZ) {
  p.turned(flat('#5a3a22', .45), [[0, 0], [.03, 0], [.032, .004], [.027, .011], [.008, .014], [0, .014]], [x, y, z], 20)
  p.bar(flat('#7d776b', .3, .85), [x, y + .012, z], [x, y + .125, z], .0018, .0004, 8)
  for (let i = 0; i < 11; i++)
    slip(p, [x + Math.sin(i * 5.1) * .004, y + .019 + i * .0038, z + Math.cos(i * 3.7) * .004], .066, .046, [0, 3, 0, 1, 3, 2][i % 6], Math.sin(i * 2.3) * .7, .009, true)
}

// A stack of folded paper dose envelopes, each a little out of line.
function envelopes(p: Parts, [x, y, z]: XYZ, n: number) {
  for (let i = 0; i < n; i++)
    p.add(flat(i % 4 ? '#e2d6b4' : '#cdbd94', .95), new T.BoxGeometry(.062, .0034, .09).rotateY(Math.sin(i * 7.3) * .14), [x + Math.sin(i * 3.1) * .003, y + .0019 + i * .0036, z])
}

export function shelf() {
  const p = new Parts(), upper = 1.72, lower = 1.35, gaugeBoard = 2.05
  board(p, upper); board(p, lower)
  const z = gap + deep * .55

  // Upper board: cartons in ranks, two of them doubled up, and tall bottles.
  carton(p, [-.25, upper, z], [.085, .12, .05], 0, .06)
  carton(p, [-.158, upper, z + .012], [.08, .12, .05], 1, -.1)
  carton(p, [-.205, upper + .12, z + .004], [.11, .045, .06], 15, .12)
  bottle(p, [-.075, upper, z - .01], .032, .165, 0, '#4a2208', '#25221d', .1)
  bottle(p, [-.006, upper, z + .018], .029, .15, 9, '#5a2c0c', '#8f241c', -.25)
  carton(p, [.072, upper, z], [.072, .095, .045], 2, .03, '#c7a85e')
  carton(p, [.072, upper + .095, z], [.072, .095, .045], 2, -.14, '#c7a85e')
  bottle(p, [.155, upper, z - .02], .036, .19, 6, '#b9cfc4', '#b9bbb2', .15)
  bottle(p, [.243, upper, z + .006], .032, .17, 8, '#d5dccf', '#8f241c', -.1)

  // Lower board: the things reached for every day.
  envelopes(p, [-.262, lower, z + .016], 16)
  // A rubber band holds the stack: up the front and back over the top.
  const rubber = flat('#8a4a2c', .7)
  p.box(rubber, [.004, .059, .0014], [-.262, lower + .0295, z + .066], .0005)
  p.box(rubber, [.004, .0014, .096], [-.262, lower + .0588, z + .019], .0005)
  carton(p, [-.18, lower, z - .028], [.075, .14, .055], 10, .18)
  for (const [i, x] of [-.115, -.067].entries()) bottle(p, [x, lower, z + .03 - i * .03], .022, .09 + i * .014, 11 + i * 2, '#4a2208', '#d9d5c6', i * .2 - .1)
  // An open ampoule box: a card tray with its row of sealed glass necks.
  p.box(flat('#b9a678', .9), [.11, .012, .075], [.012, lower + .006, z + .02], .001)
  for (const s of [-1, 1]) p.box(flat('#b9a678', .9), [.11, .022, .003], [.012, lower + .023, z + .02 + s * .036], .001)
  for (let i = 0; i < 8; i++) {
    const x = -.034 + i * .0132
    p.turned(flat(i % 5 ? '#c9b27a' : '#7a4a1c', .08, .3), [[0, 0], [.0055, .001], [.0055, .036], [.0022, .042], [.0032, .048], [.0012, .058], [0, .059]], [x, lower + .012, z + .02], 10)
  }
  carton(p, [.012, lower, z - .058], [.12, .085, .03], 5, 0, '#d6d2c2')
  // Cotton wool in its blue paper, and rolled bandages.
  p.add(flat('#e6e4da', 1), new T.CylinderGeometry(.038, .038, .1, 20).rotateZ(Math.PI / 2).rotateY(.2), [.125, lower + .038, z - .02])
  p.add(flat('#31507a', .8), new T.CylinderGeometry(.0385, .0385, .046, 20, 1, true).rotateZ(Math.PI / 2).rotateY(.2), [.125, lower + .0385, z - .02])
  // The wool pushes out of both ends of the paper in a soft uneven tuft.
  for (const s of [-1, 1]) {
    const tuft = new T.SphereGeometry(1, 28, 20), at = tuft.getAttribute('position')
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
      const lump = 1 + Math.sin(x * 7 + y * 11 + s) * Math.sin(y * 9 - z * 8) * .13 + Math.sin(z * 17 + x * 13) * .05
      at.setXYZ(i, x * lump * .011, y * lump * .034, z * lump * .034)
    }
    tuft.computeVertexNormals()
    p.add(flat('#e6e4da', 1), tuft.rotateY(.2), [.125 + Math.cos(.2) * s * .05, lower + .038, z - .02 - Math.sin(.2) * s * .05])
  }
  for (const [i, [x, y, out]] of ([[.21, 0, .03], [.258, 0, .022], [.232, .04, .026]] as const).entries()) {
    p.turned(flat('#ddd8c6', 1), [[.006, 0], [.022, .001], [.023, .004], [.023, .038], [.022, .041], [.006, .042]], [x, lower + y, z + out], 18)
    // The turns of the winding show on top.
    for (const r of [.011, .017]) p.add(flat('#aaa390', 1), new T.TorusGeometry(r, .0007, 4, 24).rotateX(Math.PI / 2), [x, lower + y + .0421, z + out])
    // The top roll's loose end has slipped down its front.
    if (i === 2) p.box(flat('#ddd8c6', 1), [.017, .034, .0012], [x + .004, lower + y + .023, z + out + .0234], .0004)
  }
  carton(p, [.235, lower, z - .058], [.11, .06, .04], 13, -.08)

  // A third board above, for the pressure gauge in its case: the television stands below.
  board(p, gaugeBoard)
  pressureGauge(p, -.1, gaugeBoard)
  spike(p, [.17, gaugeBoard, z])

  edgeSlips(p, upper, [[-.215, .052, 0, .05], [-.04, .044, 1, -.08], [.072, .038, 3, .03], [.2, .05, 2, -.04]])
  edgeSlips(p, lower, [[-.262, .042, 7, -.06], [-.092, .048, 4, .09], [.012, .056, 5, -.02], [.232, .04, 6, .12]])
  clipped(p, [.085, lower - .045, gap])

  const g = p.group()
  g.traverse(o => { o.castShadow = o.receiveShadow = true })
  for (const y of [upper, lower, gaugeBoard]) {
    const edge = new T.Mesh(new T.PlaneGeometry(wide - .008, thick - .001), rubbed())
    edge.position.set(y === upper ? 0 : y === lower ? .001 : -.001, y - thick / 2, gap + deep + .0005)
    if (y === lower) edge.rotation.z = Math.PI
    g.add(edge)
  }
  // Years of dust shadow on the wall, and each board's own shade under it.
  const grime = shade('#2a1e10', .55, wide * 1.25, .72, true, 5)
  grime.position.set(0, 1.55, .0012)
  g.add(grime)
  for (const y of [upper, lower]) {
    const under = shade('#0c0804', .8, wide * 1.08, .12, true, 9)
    under.position.set(.02, y - .075, .0016)
    const dust = shade('#3a2c18', .7, wide * .94, deep * .9, false, 11)
    dust.position.set(0, y + .0008, gap + deep / 2)
    g.add(under, dust)
  }
  return g
}
