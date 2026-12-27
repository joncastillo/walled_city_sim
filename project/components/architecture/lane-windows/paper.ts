import * as T from 'three'
import { wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { noise } from './hewn'

// Old printed paper wired up behind the grille window's mesh. Laid out for that window: w by h metres about its
// middle, facing +z, the reveal's foot 13 mm above its lower edge and the mesh no nearer than z = .058.
// The print is only broken rules and blocks. It gives no words, shop or date.

type Sheet = {
  x: number, y: number, wide: number, long: number, lean: number, seed: number
  // The depth it hangs at, and the nearest and furthest it may reach.
  z: number, back: number, front: number
  // How far its free lower corner has rolled forward, as the radius of the roll. None if it lies flat.
  roll?: number
}

export function hangingPaper(o: T.Object3D, w: number, h: number, r: () => number, iron: T.Material, dent: (x: number, y: number) => number) {
  const print = (seed: number) => new T.MeshStandardMaterial({ roughness: .94, side: T.DoubleSide, map: canvasMap(256, 512, c => {
    c.fillStyle = '#a49b83'; c.fillRect(0, 0, 256, 512)
    // Yellowed unevenly, most along the edges that the air reached.
    for (let i = 0; i < 16; i++) {
      const x = i % 2 ? r() * 256 : r() < .5 ? 0 : 256, y = r() * 512, s = 30 + r() * 80, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, 'rgba(134,98,48,.22)'); g.addColorStop(1, 'rgba(134,98,48,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    // Columns of small print, a heading across two of them and one coarse picture, all too faded to read.
    c.fillStyle = 'rgba(38,34,30,.62)'
    for (let x = 18; x < 214; x += 17 + r() * 4) c.fillRect(x, 30 + r() * 6, 11 + r() * 5, 17)
    c.fillRect(14, 58, 226, 2)
    for (let col = 0; col < 6; col++) for (let y = 68; y < 486; y += 6) {
      if (col > 2 && y > 180 && y < 292) continue
      for (let x = 16 + col * 38; x < 48 + col * 38; x += 3 + r() * 2) if (r() < .86) {
        c.fillStyle = 'rgba(38,34,30,' + (.2 + r() * .45) + ')'; c.fillRect(x, y, 2, 3)
      }
    }
    for (let y = 184; y < 288; y += 4) for (let x = 130; x < 240; x += 4) {
      c.fillStyle = 'rgba(38,34,30,' + (.1 + noise(x / 27, y / 27, seed) * .65) + ')'; c.fillRect(x, y, 3, 3)
    }
    // Damp has risen and dried, leaving a brown tide line with a faint wash below it.
    const tide = (x: number) => 360 + (noise(x / 45, 2, seed) - .5) * 80 + (noise(x / 9, 5, seed) - .5) * 14
    c.beginPath(); c.moveTo(0, 512); for (let x = 0; x <= 256; x += 4) c.lineTo(x, tide(x)); c.lineTo(256, 512)
    c.fillStyle = 'rgba(112,80,38,.2)'; c.fill()
    c.beginPath(); for (let x = 0; x <= 256; x += 4) c.lineTo(x, tide(x))
    c.strokeStyle = 'rgba(92,60,26,.5)'; c.lineWidth = 2.5; c.stroke()
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(105,66,28,' + (.15 + r() * .35) + ')'; c.beginPath(); c.arc(r() * 256, r() * 512, .5 + r() * r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 2200; i++) { c.fillStyle = i % 2 ? 'rgba(48,38,22,.16)' : 'rgba(232,226,204,.16)'; c.fillRect(r() * 256, r() * 512, 1 + r() * 3, 1) }
    // The torn side and foot show a pale furred lip where the fibres pulled apart.
    for (let i = 0; i < 700; i++) {
      c.fillStyle = 'rgba(212,205,184,' + (.35 + r() * .5) + ')'
      if (i % 3) c.fillRect(256 - r() * r() * 9, r() * 512, 9, 1 + r() * 2)
      else c.fillRect(r() * 256, 512 - r() * r() * 10, 1 + r() * 2, 10)
    }
  }) })

  const hang = ({ x, y, wide, long, lean, seed, z, back, front, roll = 0 }: Sheet) => {
    const g = new T.PlaneGeometry(wide, long, 30, 56), p = g.attributes.position
    // A sharp fold along the line through (a, b) at the given angle, raised toward one side or the other.
    const fold = (px: number, py: number, a: number, b: number, angle: number, rise: number) =>
      rise * Math.max(0, 1 - Math.abs((px - a * wide) * Math.sin(angle) - (py + b * long) * Math.cos(angle)) / .028)
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / wide + .5, v = .5 - p.getY(i) / long
      // One side keeps the straight cut of the sheet. The other is torn, and the foot is torn away on a slant.
      const right = 1 - .24 * noise(v * 3.5, 3, seed) - .08 * noise(v * 17, 8, seed) - .035 * noise(v * 55, 2, seed)
      const foot = 1 - .24 * u - .1 * noise(u * 4, 1, seed + 4) - .025 * noise(u * 22, 6, seed)
      let px = (u * right - .5) * wide, py = -v * long * foot
      let pz = fold(px, py, 0, .42, .06, .006) + fold(px, py, .08, .5, 1.62, -.004) + fold(px, py, -.2, .78, .7, .004)
      // Damp cockle, slight, and nothing where the head is held.
      pz = (pz + (noise(u * 4, v * 8, seed) - .5) * .006) * Math.min(1, v * 6)
      pz += .004 * Math.sin(v * 3) * (u - .3)
      px += lean * v * v * long
      // Past a slanting line the free corner rolls forward on itself.
      const past = (u - .72) * wide * .6 + (v - .8) * long * .8
      if (roll && past > 0) {
        const turn = Math.min(Math.PI * 1.1, past / roll), shift = past - roll * Math.sin(turn)
        px -= shift * .6; py += shift * .8
        pz += roll * (1 - Math.cos(turn))
      }
      p.setXYZ(i, x + px, y + py, T.MathUtils.clamp(z + pz, back, front))
    }
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    // Creases stay sharp and the rest smooth: each corner takes a share of the sheet's soft normal.
    g.computeVertexNormals()
    const soft = g.toNonIndexed().attributes.normal, normal = flat.attributes.normal, n = new T.Vector3()
    for (let i = 0; i < normal.count; i++) {
      n.fromBufferAttribute(normal, i).lerp(new T.Vector3().fromBufferAttribute(soft, i), .55).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }
    o.add(new T.Mesh(flat, print(seed)))
    g.dispose()
  }

  // The mesh's level wires stand every 22 mm up from 40 mm above the foot: each sheet is tied to one.
  const level = (y: number) => -h / 2 + .04 + Math.round((y + h / 2 - .04) / .022) * .022
  // The wire comes forward through the mesh and hooks over that level wire, wherever the mesh has been knocked to.
  const tie = (x: number, y: number, z: number) => {
    const knock = dent(x, y)
    wire(o, [[x - .004, y - .009, z], [x - .001, y - .004, .066 + knock], [x, y + .0035, .0722 + knock], [x + .002, y + .002, .0745 + knock], [x + .004, y - .004, .0728 + knock]], .0007, iron)
  }
  const big = level(-h * .08), small = level(-h * .2)
  hang({ x: w * .25, y: big + .012, wide: .15, long: .29, lean: -.09, seed: 5, z: .042, back: .034, front: .056, roll: .0075 })
  hang({ x: w * .1, y: small + .01, wide: .095, long: .19, lean: .16, seed: 23, z: .025, back: .018, front: .031 })
  tie(w * .25 - .055, big, .043); tie(w * .25 + .045, big, .042); tie(w * .1 - .025, small, .026)
  // A corner left on its wire where another sheet was pulled away.
  hang({ x: -w * .27, y: level(h * .27) + .007, wide: .052, long: .045, lean: .25, seed: 41, z: .046, back: .038, front: .054 })
  tie(-w * .27 - .012, level(h * .27), .046)

  // Scraps fallen to the foot, creased and ragged, each propped where it landed and resting on the reveal.
  const scrap = print(61)
  scrap.color.set('#b4aa96')
  const floor = -h / 2 + .0134
  for (const [at, size, lean, turn] of [[.05, .05, -.45, .2], [.21, .066, -.6, -.14], [.34, .034, -.9, .5], [-.3, .042, -1.1, -.35]]) {
    const g = new T.PlaneGeometry(size, size * .72, 5, 4), p = g.attributes.position, uv = g.attributes.uv
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), n = (s: number) => noise(x * 90 + at * 40, y * 90, s) - .5
      const edge = Math.abs(x) > size * .49 || Math.abs(y) > size * .35 ? .34 : .08
      p.setXYZ(k, x + n(1) * size * edge, y + n(2) * size * edge, n(3) * .014)
      // A small piece of the sheet, so its print stays the size of print.
      uv.setXY(k, .1 + at + uv.getX(k) * size / .15, .3 + uv.getY(k) * size / .4)
    }
    const flat = g.toNonIndexed()
    flat.computeVertexNormals()
    flat.rotateZ(turn).rotateX(lean)
    flat.computeBoundingBox()
    const m = new T.Mesh(flat, scrap)
    m.position.set(w * at, floor - flat.boundingBox!.min.y, .039)
    o.add(m)
    g.dispose()
  }
}
