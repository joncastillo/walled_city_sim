import { canvasMap } from '../../../../materials/canvas-map'
import { reclaimed } from '../../../../materials/reclaimed'
import { T, box, place, random } from './kit'

// One worn plank shelf from x0 to x1, its top at y: old paper lining turned over the front edge in scallops,
// iron brackets, and the shade it throws on the wall behind.
export function shelving() {
  const wood = reclaimed(5)
  const liner = canvasMap(512, 48, c => {
    const r = random(611)
    c.fillStyle = '#b9aa84'
    c.fillRect(0, 0, 512, 24)
    for (let x = 0; x < 512; x += 32) {
      c.beginPath()
      c.arc(x + 16, 24, 16, 0, Math.PI)
      c.fill()
      c.clearRect(x + 13, 29, 6, 5)
    }
    // Newsprint, grease and fly dirt.
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? 'rgba(60,48,30,.34)' : 'rgba(150,40,26,.3)'
      c.fillRect(r() * 512, 5 + Math.floor(r() * 4) * 6, 3 + r() * 14, 2)
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(70,46,16,.16)'
      c.beginPath()
      c.arc(r() * 512, r() * 48, 3 + r() * 20, 0, 7)
      c.fill()
    }
  })
  const paper = new T.MeshStandardMaterial({ map: liner, roughness: .9, alphaTest: .5, side: T.DoubleSide })
  const fade = canvasMap(8, 64, c => {
    const g = c.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, 'rgba(12,8,4,.72)')
    g.addColorStop(1, 'rgba(12,8,4,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 8, 64)
  })
  const shade = new T.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false })
  return (g: T.Object3D, x0: number, x1: number, y: number, z: number, depth: number, wall: number) => {
    const piece = .066, pieces = Math.round((x1 - x0) / piece), wide = (x1 - x0) / pieces
    // Short pieces, so the run can be wrapped round the curved corner; each takes its own stretch of the lining.
    for (let i = 0; i < pieces; i++) {
      const x = x0 + (i + .5) * wide
      box(g, [x, y - .012, z], [wide + .001, .024, depth], wood)
      const strip = new T.PlaneGeometry(wide + .001, .032, 2, 1), uv = strip.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) * wide / .5)
      // Offset in the geometry, so that wrapping the run turns the lining about the plank's middle and keeps it in front.
      place(g, new T.Mesh(strip.translate(0, 0, depth / 2 + .002), paper), x, y - .016, z)
      place(g, new T.Mesh(new T.PlaneGeometry(wide + .001, .085), shade), x, y - .066, wall)
    }
    for (let x = x0 + .1; x < x1; x += .41) {
      box(g, [x, y - .03, z - depth * .2], [.012, .012, depth * .55], '#33241a')
      box(g, [x, y - .062, z - depth * .46], [.012, .07, .008], '#33241a')
    }
  }
}

// The slotted uprights: cream enamel gone brown, rusting where brackets have been moved.
export function enamelled() {
  const map = canvasMap(32, 512, c => {
    const r = random(317)
    c.fillStyle = '#bcb298'
    c.fillRect(0, 0, 32, 512)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 4 ? 'rgba(84,62,32,.22)' : 'rgba(118,58,20,.6)'
      c.fillRect(r() * 32, r() * 512, 1 + r() * (i % 4 ? 18 : 5), 1 + r() * (i % 4 ? 14 : 4))
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .55, metalness: .25 })
}

// The shopkeeper's price slips: torn card with the sum brushed in red, no two quite alike.
export function priceSlips() {
  return ['$1.2', '$2.5', '$3', '$4.8', '7\u6beb', '$6'].map((price, n) => {
    const map = canvasMap(96, 56, c => {
      const r = random(900 + n)
      c.fillStyle = ['#ddd2b0', '#d2c49c', '#e2dac2'][n % 3]
      c.beginPath()
      for (const [x, y] of [[2, 3], [50, 1], [94, 4], [92, 30], [95, 52], [48, 55], [3, 52], [5, 28]]) c.lineTo(x + r() * 4 - 2, y + r() * 4 - 2)
      c.fill()
      c.translate(48, 30)
      c.rotate((r() - .5) * .16)
      c.fillStyle = '#8a2418'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 34px "KaiTi",serif'
      c.fillText(price, 0, 0, 80)
      c.fillStyle = '#6a4a1c30'
      for (let i = 0; i < 40; i++) c.fillRect(r() * 90 - 45, r() * 50 - 25, 2 + r() * 6, 1 + r() * 3)
    })
    return new T.MeshStandardMaterial({ map, roughness: .9, alphaTest: .5, side: T.DoubleSide })
  })
}
