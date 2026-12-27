import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'
import { timberFinish } from './timber'
import { corrugatedSheet } from '../corrugated-sheet'

// The loft's netting, roofing, fittings and dirt. Sizes come from the loft itself, in metres.
export type LoftSize = { w: number, d: number, h: number, leg: number }

function canvasTexture(size: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

// Hexagonal chicken wire, one tile of two cells by two rows.
function netting(width: number, height: number) {
  const map = canvasTexture(128, c => {
    c.strokeStyle = '#a7a79c'
    c.lineWidth = 3.4
    for (const [ox, oy] of [[0, 0], [64, 0], [32, 64], [-32, 64], [96, 64], [0, 128], [64, 128]]) {
      c.beginPath()
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI / 6 + i * Math.PI / 3
        c[i ? 'lineTo' : 'moveTo'](ox + Math.cos(a) * 37, oy + Math.sin(a) * 37)
      }
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(width / .07, height / .07)
  const finish = new T.MeshStandardMaterial({ map, alphaTest: .35, side: T.DoubleSide, roughness: .5, metalness: .55 })
  return new T.Mesh(new T.PlaneGeometry(width, height), finish)
}

// White and grey splashes of droppings, on a clear ground.
function droppings(width: number, depth: number, count: number, seed: number) {
  const r = random(seed)
  const map = canvasTexture(256, c => {
    for (let i = 0; i < count; i++) {
      const x = 128 + (r() + r() - 1) * 118, y = 128 + (r() + r() - 1) * 118, size = .7 + r() ** 3 * 2.8
      c.fillStyle = i % 5 ? `rgba(168,165,152,${.18 + r() * .42})` : 'rgba(52,46,34,.6)'
      c.beginPath()
      c.ellipse(x, y, size, size * (.5 + r() * .5), r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  const finish = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9, polygonOffset: true,
    polygonOffsetFactor: -2 })
  return new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), finish)
}

export function dressLoft(g: T.Group, { w, d, h, leg }: LoftSize, roof: T.Mesh) {
  const front = d / 2, iron = aged('#6d6e68'), rust = aged('#6e4a30'), r = random(83)
  const timber = (at: [number, number, number], size: [number, number, number], shade = 1) => box(g, at, size, timberFinish(shade))
  // Netting in a batten frame above the skirt.
  const net = netting(w - .02, h - .385)
  net.position.set(0, leg + .385 + (h - .385) / 2, front + .016)
  g.add(net)
  for (const x of [-w / 2 + .02, -.3, .3, w / 2 - .02]) timber([x, leg + .38 + (h - .38) / 2, front + .031], [.038, h - .39, .022], 3)
  for (const y of [leg + .4, leg + h * .66, leg + h - .02]) timber([0, y, front + .05], [w - .006, .036, .014], 1)
  // Nails at the frame joints, and tie wire where the netting has been patched.
  for (const x of [-w / 2 + .02, -.3, .3, w / 2 - .02]) for (const y of [leg + .4, leg + h * .66, leg + h - .02])
    rod(g, [x, y, front + .056], [x, y, front + .061], .006, rust, 6)
  for (let i = 0; i < 9; i++) {
    const x = .42 + r() * .32, y = leg + .62 + r() * .22
    wire(g, [[x, y, front + .02], [x + .03 + r() * .05, y + (r() - .5) * .06, front + .026]], .0016, rust)
  }
  // The trap: bob wires over a dark doorway in the skirt, above the landing board.
  box(g, [-.2, leg + .235, front + .0185], [.4, .18, .003], '#0e0b08')
  for (let i = 0; i <= 8; i++) rod(g, [-.39 + i * .0475, leg + .34, front + .028], [-.39 + i * .0475, leg + .145, front + .034], .0028, iron, 5)
  rod(g, [-.41, leg + .34, front + .028], [.01, leg + .34, front + .028], .005, iron, 6)
  for (const x of [-.55, .15]) rod(g, [x, leg + .1, front + .34], [x, leg - .08, front + .02], .012, rust, 6)
  // Nest boxes and a perch behind the netting.
  timber([0, leg + .52, -front + .14], [w - .08, .022, .24], 2)
  for (let i = 0; i <= 5; i++) timber([-w / 2 + .05 + i * (w - .1) / 5, leg + .665, -front + .14], [.018, .268, .232], 2)
  timber([0, leg + .81, -front + .14], [w - .08, .018, .24], 2)
  for (let i = 0; i < 150; i++) {
    const x = -w / 2 + .1 + r() * (w - .2), z = -front + .05 + r() * .19, a = r() * Math.PI
    rod(g, [x, leg + .534 + r() * .015, z], [x + Math.cos(a) * .07, leg + .536 + r() * .03, z + Math.sin(a) * .03], .0017,
      i % 3 ? '#a58d52' : '#7c6a3e', 3)
  }
  // Corrugated iron over the roof board, held by bricks and a length of pipe.
  const tin = corrugatedSheet(-(w + .36) / 2, (w + .36) / 2, .042, -(d + .46) / 2, (d + .46) / 2, 0,
    painted('roof', '#77736a').clone(), { pitch: .076, rise: .011, seed: 12 })
  tin.position.copy(roof.position)
  tin.rotation.copy(roof.rotation)
  g.add(tin)
  const weights = new T.Group()
  weights.position.copy(roof.position)
  weights.rotation.copy(roof.rotation)
  for (const [x, z, turn] of [[-.72, -.3, .25], [.15, .36, -.4], [.8, -.05, 1.35]]) {
    const brick = box(weights, [x, .087, z], [.21, .058, .1], z > 0 ? '#86503c' : '#7a5a48')
    brick.rotation.y = turn
  }
  rod(weights, [-.55, .07, .12], [.5, .07, .17], .015, rust, 8)
  g.add(weights)
  const spill = droppings(.82, .34, 130, 5)
  spill.position.set(-.2, leg + .137, front + .2)
  const under = droppings(w + .5, d + .55, 1100, 9)
  under.position.set(0, .0046, .14)
  g.add(spill, under)
}

// A faded red rag knotted to the flushing pole, hanging in folds.
export function flag(x: number, y: number, z: number) {
  const geometry = new T.PlaneGeometry(.24, .26, 10, 8)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = .5 - at.getX(i) / .24, py = at.getY(i)
    at.setXYZ(i, -u * .2, py * (1 - u * .35) - u * u * .11 + Math.sin(u * 9) * .008, Math.sin(u * 11 + py * 14) * .026 * u)
  }
  geometry.computeVertexNormals()
  const cloth = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: '#963a30', roughness: .97, side: T.DoubleSide }))
  cloth.position.set(x, y, z)
  return cloth
}
