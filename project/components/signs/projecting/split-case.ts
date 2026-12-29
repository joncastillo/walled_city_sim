import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Rain collects under the frame and the two fasteners on the splice.
export function frameRunoff(c: CanvasRenderingContext2D, w: number, h: number, joint: number) {
  const r = random(178)
  for (const right of [false, true]) {
    const edge = right ? w : 0
    const shade = c.createLinearGradient(edge, 0, edge + (right ? -1 : 1) * w * .09, 0)
    shade.addColorStop(0, '#291c10a0')
    shade.addColorStop(1, '#291c1000')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    const x = w * (right ? .82 : .18), y = h * joint
    for (let i = 0; i < 6; i++) {
      const length = (.05 + r() * .46) * w
      const stain = c.createLinearGradient(0, y, 0, y + length)
      stain.addColorStop(0, '#71361655')
      stain.addColorStop(1, '#71361600')
      c.strokeStyle = stain
      c.lineWidth = .5 + r() * 2
      c.beginPath()
      c.moveTo(x + r() * 6 - 3, y)
      c.quadraticCurveTo(x + r() * 8 - 4, y + length * .3, x + r() * 10 - 5, y + length)
      c.stroke()
    }
  }
  for (let i = 0; i < 140; i++) {
    c.fillStyle = r() < .5 ? '#34211752' : '#8a491444'
    c.beginPath()
    c.ellipse(r() * w, h - 2 - r() * r() * w * .09, .5 + r() * 2, .4 + r(), r() * 3, 0, 7)
    c.fill()
  }
}

// Dimensions in metres. The construction behind the lettering is inferred.
// Preview on Tung Tau Tsuen Road with ?area=lane&start=signs178.
export function splitCase(g: T.Group, w: number, h: number, back: number, joint: number,
  texture: T.Texture, glow: T.Color, black: T.Material, iron: T.Material) {
  const edge = w / 2 + .06, top = h / 2 + .06
  const trim = aged('#3a2a20')
  const steel = new T.MeshStandardMaterial({ color: '#968675', roughness: .46, metalness: .65 })
  const acrylic = new T.MeshStandardMaterial({
    map: texture, color: '#70675b', roughness: .34, emissive: glow, emissiveMap: texture,
  })
  box(g, [0, 0, 0], [.098, 2 * top, 2 * edge], black)
  const seam = h * (.5 - joint)
  const rows = Math.round(h / .3)
  for (const side of [-1, 1]) {
    // Keep the original lettering coordinates across the expansion gap.
    for (const [lo, hi, depth] of [[-h / 2, seam - .002, .063], [seam + .002, h / 2, .065]]) {
      const seat = depth - .0005
      box(g, [side * (.05 + seat) / 2, (lo + hi) / 2, 0], [seat - .05, hi - lo, w], trim)
      const sheet = new T.PlaneGeometry(w, hi - lo)
      const uv = sheet.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, .5 + (uv.getY(i) ? hi : lo) / h)
      const panel = new T.Mesh(sheet, acrylic)
      panel.rotation.y = side * Math.PI / 2
      panel.position.set(side * depth, (lo + hi) / 2, 0)
      g.add(panel)
    }
    box(g, [side * .0675, seam, 0], [.004, .014, w - .01], steel)
    for (const end of [-1, 1]) {
      const z = end * (w / 2 + .0075)
      for (let i = 0; i <= rows; i++) {
        const y = (i / rows - .5) * (h - .04)
        rod(g, [side * .0884, y, z], [side * .09, y, z], .008, trim, 12)
        rod(g, [side * .0904, y, z], [side * .095, y, z], .0055, steel, 6)
      }
      const at = end * .32 * w
      rod(g, [side * .07, seam, at], [side * .073, seam, at], .005, trim, 8)
    }
  }

  // Fold the rain cap and bottom drip clear of the bevel on both faces.
  for (const end of [-1, 1]) {
    box(g, [0, end * (top + .0025), 0], [.194, .004, 2 * edge + .024], iron)
    for (const side of [-1, 1]) {
      box(g, [side * .095, end * (top - .008), 0], [.004, .016, 2 * edge + .024], trim)
    }
  }
  // Street-side service cover with a recessed gasket, hinge barrels and a turn catch.
  box(g, [0, 0, -edge - .002], [.086, h * .62 + .006, .003], trim)
  box(g, [0, 0, -edge - .007], [.08, h * .62, .006], iron)
  for (const end of [-1, 1]) {
    const y = end * h * .22
    rod(g, [.046, y - .035, -edge - .011], [.046, y + .035, -edge - .011], .0055, steel)
  }
  rod(g, [-.025, 0, -edge - .0105], [-.025, 0, -edge - .019], .011, steel)
  box(g, [-.025, 0, -edge - .023], [.012, .045, .007], trim)
  supports(g, edge, back, h * .37, iron, trim)
}

function supports(g: T.Group, edge: number, back: number, arm: number, iron: T.Material, trim: T.Material) {
  const plate = back - .025
  for (const y of [-arm, arm]) {
    box(g, [0, y, (plate + edge) / 2], [.048, .049, plate - edge - .002], iron)
    box(g, [0, y, plate + .012], [.13, .17, .023], iron)
    for (const x of [-.045, .045]) for (const dy of [-.062, .062]) {
      rod(g, [x, y + dy, plate], [x, y + dy, plate - .012], .011, trim, 6)
    }
  }
  // Split each stay at the nuts and tensioner so the steel lengths meet end to end.
  for (const x of [-.032, .032]) {
    const along = (t: number): XYZ => [x, arm + .082 + .668 * t, edge + .006 + (plate - edge - .012) * t]
    box(g, [x, arm + .75, plate + .012], [.058, .075, .023], trim)
    const stops = [0, .4, .418, .582, .6, 1]
    for (const [i, radius] of [.012, .022, .018, .022, .012].entries()) {
      rod(g, along(stops[i]), along(stops[i + 1] - .0002), radius, i === 2 ? trim : iron, i % 2 ? 6 : 10)
    }
  }
  const foot = -arm - .42
  box(g, [0, foot, plate + .012], [.07, .075, .023], trim)
  rod(g, [0, -arm - .039, edge + .55 * (plate - edge)], [0, foot, plate - .006], .014, iron, 8)
  const y = arm + .30
  rod(g, [0, y, back - .055], [0, y, back - .002], .026, '#d9d5c6', 12)
  wire(g, [[0, y, edge + .005], [0, y, edge + .12], [0, arm + .14, (edge + plate) / 2],
    [0, y, back - .18], [0, y, back - .056]], .007, '#1d1b18')
}
