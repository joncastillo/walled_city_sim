import { cordRadius, lineFolds, type Cut } from './line-folds'
import * as T from 'three'
import { suspend } from '../../../../engine/cloth'
import { box, rod, wire, random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'

// P60: a wash line sagging across the gap from a low hook up to a pulley, hung close with small clothes.
// Every garment hangs from its top edge at the origin and fills a box one unit wide and one unit long.

type Point = [number, number]
// A strip of cloth between four corners (top left, top right, bottom left, bottom right) with its depth.
type Panel = { at: [Point, Point, Point, Point], lift?: number }

const panels: Record<Cut, Panel[]> = {
  shirt: [
    { at: [[-.3, 0], [.3, 0], [-.27, -.5], [.27, -.5]] },
    { at: [[-.27, -.5], [.27, -.5], [-.33, -1], [.32, -.97]] },
    { at: [[-.3, -.01], [-.24, -.22], [-.5, -.34], [-.4, -.47]], lift: .008 },
    { at: [[.24, -.22], [.3, -.01], [.38, -.55], [.49, -.44]], lift: .008 },
  ],
  trousers: [
    { at: [[-.36, 0], [.36, 0], [-.38, -.34], [.38, -.34]] },
    { at: [[-.38, -.34], [-.01, -.34], [-.46, -1], [-.17, -.99]] },
    { at: [[.01, -.34], [.38, -.34], [.12, -.96], [.42, -.98]], lift: .007 },
  ],
  shorts: [
    { at: [[-.4, 0], [.4, 0], [-.43, -.5], [.43, -.5]] },
    { at: [[-.43, -.5], [-.01, -.5], [-.5, -1], [-.11, -.95]] },
    { at: [[.01, -.5], [.43, -.5], [.09, -.96], [.48, -.99]], lift: .006 },
  ],
  // A towel is thrown over the line: a long front fall and a short one behind.
  towel: [
    { at: [[-.47, .03], [.47, .03], [-.5, -1], [.48, -.95]], lift: .006 },
    { at: [[-.47, .03], [.47, .03], [-.43, -.55], [.45, -.62]], lift: -.022 },
  ],
}

function shape(cut: Cut, wide: number, long: number, seed: number) {
  const at: number[] = [], uv: number[] = [], index: number[] = [], r = random(seed + 3)
  // One phase for the whole garment, so panels that share an edge fold alike and never split apart.
  const across = 18, down = 14, phase = r() * 6.3
  panels[cut].forEach(({ at: [a, b, c, d], lift = 0 }, p) => {
    const base = at.length / 3
    for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
      const u = i / across, v = j / down
      const x = (a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + d[0] * u) * v
      let y = (a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + d[1] * u) * v
      const drop = Math.min(1, Math.max(0, -y))
      // The top sags between its two pegs and the hem hangs unevenly.
      if (y > -.001 || cut === 'towel' && j === 0) y -= .045 * Math.max(0, Math.sin((x + .3) / .6 * Math.PI))
      if (j === down && drop > .5) y += .022 * Math.sin(u * 7 + phase) - .012 * Math.abs(x)
      // Deep soft folds that open away from the pegs, small creases over them, and a curl at the sides.
      const z = lift * Math.min(1, v * 4) + p * .0004 + Math.sin(x * Math.PI * 5 + phase + drop * 2) * (.004 + .026 * drop)
        + Math.sin(x * 23 - drop * 17 + phase) * .0045 + Math.sin(x * 9 + drop * 29 + phase) * .003 + x * x * drop * .08
      at.push(x * wide, y * long, z)
      uv.push(x + .5, 1 + y)
    }
    for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
      const q = base + j * (across + 1) + i, s = q + across + 1
      index.push(q, s, q + 1, q + 1, s, s + 1)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// The dyed weave with its seams, fastenings and wear, painted over the same unit box as the cut.
function finish(cut: Cut, color: string, seed: number) {
  const r = random(seed), S = 512
  return new T.MeshStandardMaterial({ roughness: .96, side: T.DoubleSide, map: canvasMap(cut === 'shirt' ? 2 * S : S, S, c => {
    c.fillStyle = color
    c.fillRect(0, 0, S, S)
    const line = (points: Point[], style: string, width: number, dash: number[] = []) => {
      c.strokeStyle = style; c.lineWidth = width; c.setLineDash(dash); c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo((x + .5) * S, -y * S) : c.moveTo((x + .5) * S, -y * S))
      c.stroke(); c.setLineDash([])
    }
    // A seam is a shadow, a lit ridge and a run of stitches.
    const seam = (points: Point[]) => {
      line(points, 'rgba(40,28,18,.38)', 4)
      line(points.map(([x, y]) => [x + .008, y] as Point), 'rgba(255,250,236,.28)', 2)
      line(points.map(([x, y]) => [x - .009, y] as Point), 'rgba(40,28,18,.4)', 1.4, [5, 4])
    }
    // Creases wrung into the cloth, each a dark side and a light side.
    for (let i = 0; i < 34; i++) {
      const x = r() - .5, y = -r(), dx = (r() - .5) * .18, dy = -.03 - r() * .2
      line([[x, y], [x + dx * .6, y + dy * .5], [x + dx, y + dy]], 'rgba(40,30,22,.11)', 5 + r() * 8)
      line([[x + .018, y], [x + dx * .6 + .018, y + dy * .5], [x + dx + .018, y + dy]], 'rgba(255,248,232,.11)', 3 + r() * 5)
    }
    // Weave, then old stains, and the damp that has drained down to the hem.
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.08)'
      c.fillRect(r() * S, r() * S, r() < .5 ? 1 : 7, r() < .5 ? 7 : 1)
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * S, y = r() * S, g = c.createRadialGradient(x, y, 2, x, y, 24 + r() * 60)
      g.addColorStop(0, 'rgba(84,62,36,.17)'); g.addColorStop(1, 'rgba(84,62,36,0)')
      c.fillStyle = g; c.fillRect(0, 0, S, S)
    }
    const damp = c.createLinearGradient(0, S * .58, 0, S)
    damp.addColorStop(0, 'rgba(40,36,34,0)'); damp.addColorStop(1, 'rgba(40,36,34,.24)')
    c.fillStyle = damp; c.fillRect(0, S * .58, S, S * .42)
    if (cut === 'shirt') {
      for (const s of [-1, 1]) {
        seam([[s * .25, -.02], [s * .21, -.12], [s * .24, -.3]])
        seam([[s * .38, -.42], [s * .47, -.31]])
      }
      seam([[-.3, -.955], [0, -.955], [.3, -.955]])
      // Copy the worn cotton before adding the front placket, buttons and pocket.
      c.drawImage(c.canvas, 0, 0, S, S, S, 0, S, S)
      c.save()
      c.translate(S, 0)
      seam([[-.32, -.19], [0, -.22], [.32, -.19]])
      c.restore()
      for (const s of [-1, 1]) {
        c.fillStyle = 'rgba(255,250,236,.22)'
        c.beginPath(); c.moveTo(256, 34); c.lineTo(256 + s * 14, 4); c.lineTo(256 + s * 70, 8); c.lineTo(256 + s * 38, 62); c.closePath(); c.fill()
        line([[0, -.066], [s * .075, -.12], [s * .137, -.015]], 'rgba(40,28,18,.5)', 3)
      }
      seam([[.022, -.08], [.022, -.99]])
      line([[-.022, -.08], [-.022, -.99]], 'rgba(40,28,18,.35)', 2)
      for (let y = -.15; y > -.92; y -= .15) {
        c.fillStyle = 'rgba(48,36,24,.75)'; c.beginPath(); c.arc(S / 2, -y * S, 5, 0, 7); c.fill()
        c.fillStyle = 'rgba(245,238,220,.8)'; c.beginPath(); c.arc(S / 2 - 1, -y * S - 1, 3, 0, 7); c.fill()
      }
      seam([[-.2, -.27], [-.07, -.27], [-.07, -.42], [-.135, -.46], [-.2, -.42], [-.2, -.27]])
    } else if (cut === 'trousers' || cut === 'shorts') {
      const waist = cut === 'shorts' ? .11 : .075, crotch = cut === 'shorts' ? -.5 : -.34
      c.fillStyle = 'rgba(30,20,12,.14)'; c.fillRect(0, 0, S, waist * S)
      seam([[-.4, -waist], [.4, -waist]])
      if (cut === 'shorts') for (let x = -.38; x < .39; x += .032) line([[x, -.01], [x + .006, -waist + .012]], 'rgba(40,28,18,.3)', 3)
      else for (const x of [-.27, -.09, .09, .27]) line([[x, 0], [x, -waist - .012]], 'rgba(40,28,18,.45)', 7)
      seam([[0, -waist], [0, crotch]])
      line([[.012, -waist], [.07, -waist - .09], [.03, crotch + .06]], 'rgba(40,28,18,.4)', 2, [6, 4])
      for (const s of [-1, 1]) {
        seam([[s * .14, -waist], [s * .25, -waist - .09], [s * .36, -waist - .11]])
        line([[s * .2, crotch], [s * (cut === 'shorts' ? .29 : .3), -.95]], 'rgba(255,250,236,.2)', 6)
        seam([[s * .12, -.92], [s * .47, -.94]])
      }
    } else {
      for (const y of [-.1, -.8]) {
        c.fillStyle = 'rgba(120,48,40,.55)'; c.fillRect(0, -y * S, S, 26)
        c.fillStyle = 'rgba(46,74,96,.5)'; c.fillRect(0, -y * S + 34, S, 9)
      }
      for (let x = 0; x < S; x += 7) line([[x / S - .5, -.955 - r() * .01], [x / S - .5 + .004, -1]], 'rgba(40,28,18,.35)', 2)
      seam([[-.45, 0], [-.46, -.98]])
      seam([[.44, 0], [.45, -.94]])
    }
  }) })
}

// One piece in a cloth of the caller's own, its top edge at the origin.
export const hanging = (cut: Cut, wide: number, long: number, material: T.Material, seed: number) => new T.Mesh(shape(cut, wide, long, seed), material)

export function sagLine(span = 2) {
  const g = new T.Group()
  const iron = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#4a4640', roughness: .8, metalness: .2 })
  const wood = new T.MeshStandardMaterial({ color: '#b59970', roughness: .85 })
  const at = (x: number) => .26 * (x + span / 2) ** 2 / span
  const line: XYZ[] = Array.from({ length: 33 }, (_, i) => {
    const x = (i / 32 - .5) * span
    return [x, at(x), 0]
  })
  // Trim both tube ends to the vertical supports, even where the cord climbs steeply.
  const run = (points: XYZ[], radius: number, color: string) => {
    const tube = wire(g, points, radius, new T.MeshStandardMaterial({ color, roughness: .94 }))
    const { position, uv } = tube.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i)
      if (u === 0 || u === 1) position.setX(i, (u - .5) * (span - .0002))
    }
  }
  run(line, cordRadius, '#b3a587')
  run(line.map(([x, y]) => [x, y + .045, -.028]), .003, '#867b66')

  // Keep the small wash in a single row, with free space between neighbouring sleeves.
  const hung: [Cut, number, number, string][] = [
    ['towel', .2, .35, '#cfc9ba'], ['towel', .15, .39, '#aeb6bc'], ['towel', .2, .34, '#d8d3c6'],
    ['shorts', .14, .24, '#ddd8ca'], ['shirt', .24, .31, '#c9c4b8'], ['shorts', .18, .24, '#56606e'],
    ['shirt', .22, .26, '#a9564c'], ['towel', .1, .29, '#8f7f70'], ['shirt', .22, .28, '#dcd8ce'],
    ['shirt', .19, .25, '#b9c4c2'], ['trousers', .17, .54, '#6e6a62'], ['towel', .15, .43, '#c8b496'],
  ]
  const scale = Math.min(1, span / 2.56)
  const gap = (span - hung.reduce((sum, [, w]) => sum + w * scale, 0)) / (hung.length + 3)
  let left = -span / 2 + 2 * gap
  hung.forEach(([cut, w, length, color], i) => {
    const width = w * scale, x = left + width / 2
    left += width + gap
    const geo = lineFolds(cut, width, length, i * 2.4, dx => at(x + dx) - at(x))
    const cloth = new T.Mesh(geo, finish(cut, color, 60 + i))
    cloth.position.set(x, at(x), 0)
    suspend(cloth, width, length, .025 + at(left - gap) - at(x - width / 2), .012, cut === 'towel' ? 2 : 1)
    g.add(cloth)
    for (const side of [-1, 1]) {
      const px = x + side * width * (cut === 'shirt' ? .235 : .31)
      const clip = new T.Group()
      clip.position.set(px, at(px), 0)
      clip.rotation.z = Math.atan(.52 * (px / span + .5))
      g.add(clip)
      for (const face of [-1, 1]) box(clip, [0, .014, face * .00865], [.01, .051, .007], wood)
      rod(clip, [-.007, .017, 0], [.007, .017, 0], .0051, '#77726a', 10)
    }
  })
  for (const end of [-1, 1]) {
    const x = end * span / 2, y = at(x)
    box(g, [x + end * .03, y - .14, -.02], [.06, .6, .06], iron)
    const pulley = new T.Mesh(new T.TorusGeometry(.04, .012, 8, 20), iron)
    pulley.position.set(x + end * .03, y + .022, .0225)
    g.add(pulley)
  }
  return g
}
