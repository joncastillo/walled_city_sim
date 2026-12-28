import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Post left in a folding gate: a folded newspaper and two envelopes. On a shut gate (P10) they are slid in
// behind the drop bolt, which is what holds them; `held` says where the bolt crosses each piece.

// Small marks in the shape of written or printed characters, not readable as any one.
function glyph(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, size: number, ink: string) {
  c.strokeStyle = ink
  c.lineWidth = Math.max(.7, size * .09)
  c.lineCap = 'round'
  c.beginPath()
  for (let k = 0; k < 6; k++) {
    const flat = k % 2 === 0, ax = x + r() * size * (flat ? .3 : .85), ay = y + r() * size * (flat ? .85 : .3)
    const long = size * (.3 + r() * .5)
    c.moveTo(ax, ay)
    c.quadraticCurveTo(ax + (flat ? long * .5 : (r() - .5) * size * .2), ay + (flat ? (r() - .6) * size * .2 : long * .5),
      ax + (flat ? long : (r() - .5) * size * .3), ay + (flat ? (r() - .7) * size * .15 : long))
  }
  c.stroke()
}

// Damp yellowing and grime, thicker toward the lower edge, and rubbed edges.
function stain(c: CanvasRenderingContext2D, r: () => number, wide: number, high: number) {
  for (let i = 0; i < 40; i++) {
    const x = r() * wide, y = high - r() * r() * high * .8, R = 3 + r() * r() * wide * .18, blot = c.createRadialGradient(x, y, 0, x, y, R)
    blot.addColorStop(0, 'rgba(128,96,52,.2)'); blot.addColorStop(1, 'rgba(128,96,52,0)')
    c.fillStyle = blot; c.fillRect(x - R, y - R, R * 2, R * 2)
  }
  for (let i = 0; i < wide * high / 40; i++) {
    c.fillStyle = r() < .6 ? 'rgba(74,58,36,.16)' : 'rgba(255,248,228,.16)'
    c.fillRect(r() * wide, r() * high, 1 + r() * 2, 1)
  }
  for (let i = 0; i < 120; i++) {
    const t = r(), side = i % 4
    c.fillStyle = 'rgba(86,66,40,.3)'
    c.fillRect(side < 2 ? t * wide : side === 2 ? r() * 3 : wide - r() * 3, side > 1 ? t * high : side ? r() * 3 : high - r() * 3, 1 + r() * 3, 1 + r() * 2)
  }
}

function newspaper() {
  return canvasMap(512, 768, c => {
    const r = random(320), ink = () => `rgba(38,34,28,${.55 + r() * .4})`
    c.fillStyle = '#c4bda6'; c.fillRect(0, 0, 512, 768)
    // A masthead, headlines, narrow columns read top to bottom and a halftone picture.
    for (let x = 68; x < 420; x += 72) glyph(c, r, x, 24, 58, ink())
    c.fillStyle = 'rgba(36,32,26,.7)'; c.fillRect(20, 100, 472, 4); c.fillRect(20, 180, 472, 2)
    for (let x = 28; x < 460; x += 44) glyph(c, r, x, 122, 38, ink())
    for (let x = 476, col = 0; x > 20; x -= 17, col++) {
      for (let y = 200; y < 735; y += 13) {
        if (x > 40 && x < 250 && y > 196 && y < 410) continue
        if (r() < .93 && (col % 9 || y % 5)) glyph(c, r, x, y, 11, ink())
      }
      if (col % 9 === 8) { c.fillStyle = 'rgba(36,32,26,.45)'; c.fillRect(x - 3, 424, 1.5, 310) }
    }
    for (let x = 48; x < 250; x += 6) for (let y = 204; y < 404; y += 6) {
      c.fillStyle = 'rgba(40,36,30,.85)'
      c.beginPath(); c.arc(x + (y % 12 ? 3 : 0), y, .6 + 2.8 * Math.abs(Math.sin(x * .022 + 1) * Math.cos(y * .019)) * (.6 + r() * .4), 0, 7); c.fill()
    }
    // Folded in four: a shaded and a lit side to each crease.
    for (const [x, y, w, h] of [[0, 382, 512, 4], [254, 0, 4, 768]]) {
      c.fillStyle = 'rgba(80,66,44,.3)'; c.fillRect(x, y, w, h)
      c.fillStyle = 'rgba(255,250,232,.4)'; c.fillRect(x + (w < 5 ? 4 : 0), y + (h < 5 ? 4 : 0), w, h)
    }
    stain(c, r, 512, 768)
  })
}

function envelope(paper: string, seed: number) {
  return canvasMap(384, 240, c => {
    const r = random(seed)
    c.fillStyle = paper; c.fillRect(0, 0, 384, 240)
    // The flap's edge shows through from behind.
    c.strokeStyle = 'rgba(70,56,36,.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(4, 4); c.quadraticCurveTo(120, 80, 192, 104); c.quadraticCurveTo(264, 80, 380, 4); c.stroke()
    // The address, written by hand: two lines that drift.
    for (const [from, y, size, long] of [[78, 112, 27, 8], [112, 156, 21, 7]]) for (let k = 0; k < long; k++)
      glyph(c, r, from + k * size * 1.08 + r() * 3, y + k * .8 + r() * 4, size * (.85 + r() * .25), 'rgba(28,34,62,.82)')
    // A toothed stamp and the postmark struck across its corner.
    c.fillStyle = '#d8d0bc'; c.fillRect(310, 18, 52, 64)
    c.fillStyle = paper
    for (let k = 0; k <= 7; k++) for (const [x, y] of [[310 + k * 52 / 7, 18], [310 + k * 52 / 7, 82], [310, 18 + k * 64 / 7], [362, 18 + k * 64 / 7]]) {
      c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill()
    }
    c.fillStyle = '#80463a'; c.fillRect(315, 23, 42, 54)
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(222,200,176,.3)'; c.fillRect(316 + r() * 38, 24 + r() * 50, 1 + r() * 5, 1 + r() * 2) }
    c.strokeStyle = 'rgba(34,30,34,.5)'; c.lineWidth = 2.5
    for (const R of [27, 19]) { c.beginPath(); c.arc(304, 66, R, .3, 6); c.stroke() }
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(214, 52 + k * 9); for (let x = 214; x < 278; x += 8) c.lineTo(x, 52 + k * 9 + Math.sin(x * .2) * 2.5); c.stroke() }
    stain(c, r, 384, 240)
  })
}

// Without `held`, a piece is caught by one edge in a fold and curls out from there.
type Place = { width: number, height: number, out: number, y: number, z: number, tilt: number, held?: number }

export type GateMail = { paper: Place, brown: Place, white: Place }

export function gateMail(g: T.Group, side: number, x0: number, places: GateMail) {
  const sheet = ({ width, height, out, y, z, tilt, held }: Place, map: T.Texture, color: string) => {
    const geometry = new T.PlaneGeometry(width, height, 24, 10), p = geometry.attributes.position
    const bolt = held === undefined ? 0 : (held - z) * side
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / width + .5, v = p.getY(i) / height
      // Behind the bolt it lies flat, and only the paper well clear of the rod lifts, its corners most.
      const free = held === undefined ? u : Math.max(0, Math.abs(p.getX(i) - bolt) - .014) / (width / 2)
      p.setZ(i, held === undefined ? free * free * .022 + Math.sin(v * 7 + u * 5) * .0025
        : free * free * (.009 + .006 * v) + Math.sin(v * 9 + u * 23) * .0007 * Math.min(1, free * 3))
    }
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, color, roughness: .93, side: T.DoubleSide }))
    m.position.set(x0 - side * out, y, z)
    m.rotation.order = 'YXZ'
    m.rotation.set(0, -side * Math.PI / 2, tilt)
    g.add(m)
    return geometry
  }
  const news = newspaper()
  const front = sheet(places.paper, news, '#d6c9a4')
  // The back half of the fold shows as a second thickness along one side and the foot.
  const under = front.clone()
  const back = new T.Mesh(under, new T.MeshStandardMaterial({ color: '#8f866d', roughness: .95, side: T.DoubleSide }))
  back.position.set(x0 - side * (places.paper.out - .0011), places.paper.y - .0025, places.paper.z + side * .0035)
  back.rotation.order = 'YXZ'
  back.rotation.set(0, -side * Math.PI / 2, places.paper.tilt)
  g.add(back)
  sheet(places.brown, envelope('#96744a', 321), '#ffffff')
  sheet(places.white, envelope('#b6b09c', 322), '#ffffff')
}
