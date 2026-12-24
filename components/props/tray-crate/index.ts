import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// A shallow nailed softwood market tray: gapped floor and wall slats, corner blocks and a stencil.
// Metres. Origin at the middle of the floor's top face, so produce is heaped from y 0. The stencil faces -Z.
let woods: T.MeshStandardMaterial[] | undefined
function softwood() {
  return woods ??= [0, 1, 2].map(tone => {
    const r = random(71 + tone * 19)
    const map = canvasMap(512, 64, c => {
      c.fillStyle = ['#a88a62', '#977b58', '#8b7a62'][tone]
      c.fillRect(0, 0, 512, 64)
      for (let i = 0; i < 70; i++) {
        const y = r() * 64, sway = r() * 6
        c.strokeStyle = i % 3 ? 'rgba(78,52,28,.42)' : 'rgba(224,200,158,.35)'
        c.lineWidth = .5 + r() * 1.6
        c.beginPath()
        for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 90 + sway) * 2.2)
        c.stroke()
      }
      // Knots, sap stains, rubbed edges and the black that handling leaves.
      for (let i = 0; i < 3; i++) {
        const x = r() * 512, y = 8 + r() * 48
        c.fillStyle = 'rgba(58,35,18,.75)'
        c.beginPath(); c.ellipse(x, y, 3 + r() * 6, 2 + r() * 3, 0, 0, 7); c.fill()
      }
      for (let i = 0; i < 22; i++) {
        const x = r() * 512, y = r() * 64, size = 8 + r() * 36
        const blot = c.createRadialGradient(x, y, 0, x, y, size)
        blot.addColorStop(0, i % 4 ? 'rgba(48,34,20,.38)' : 'rgba(168,160,140,.45)')
        blot.addColorStop(1, 'rgba(60,44,28,0)')
        c.fillStyle = blot
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 2 ? 'rgba(40,26,14,.3)' : 'rgba(236,218,180,.28)'
        c.fillRect(r() * 512, r() * 64, 1 + r() * 3, 1)
      }
    })
    return new T.MeshStandardMaterial({ color: '#d3c8b8', map, bumpMap: map, bumpScale: .6, roughness: .88 })
  })
}

const stencils = new Map<number, T.Material>()
function stencil(seed: number) {
  let made = stencils.get(seed % 3)
  if (made) return made
  const r = random(seed % 3 + 5)
  const map = canvasMap(256, 40, c => {
    c.fillStyle = ['#7a1e12f4', '#123624f4', '#1a1816ec'][seed % 3]
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 28px "SignBrush","Noto Sans CJK TC",sans-serif'
    c.fillText(['\u65b0\u754c\u679c\u83dc', '\u5609\u5229\u679c\u6b04', '\u9999\u6e2f\u83dc\u7ad9'][seed % 3] + '  ' + (seed * 7 % 40 + 10), 128, 21)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 380; i++) c.fillRect(r() * 256, r() * 40, 1 + r() * 4, 1 + r() * 2)
  })
  stencils.set(seed % 3, made = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  return made
}

export function trayCrate(width: number, depth: number, seed: number) {
  const g = new T.Group(), r = random(seed * 331 + 7), wood = softwood(), iron = aged('#4a3a2c')
  const pick = () => wood[Math.floor(r() * wood.length)]
  const slat = .011, post = .024, floor = .012
  // Floor slats run front to back, with gaps a finger wide.
  const boards = 5, across = (width - .006) / boards
  for (let i = 0; i < boards; i++) {
    const m = box(g, [-width / 2 + .003 + (i + .5) * across, -floor / 2, (r() - .5) * .004], [across - .007, floor, depth - .006], pick())
    // Turn the grain to run along the board.
    const uv = m.geometry.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getY(k), uv.getX(k))
  }
  for (const x of [-1, 1]) for (const z of [-1, 1])
    box(g, [x * (width / 2 - slat - post / 2), .053, z * (depth / 2 - slat - post / 2)], [post, .13, post], pick())
  const nail = (x: number, y: number, z: number, dx: number, dz: number) =>
    rod(g, [x, y, z], [x + dx * .0022, y, z + dz * .0022], .0036, iron, 7)
  for (const [row, y] of [.014, .092].entries()) {
    for (const s of [-1, 1]) {
      // One front top slat in three has sprung at an end.
      const sprung = row === 1 && s === -1 && seed % 3 === 1
      const long = box(g, [(r() - .5) * .005, y - (sprung ? .006 : 0), s * (depth / 2 - slat / 2)], [width, .04 + r() * .004, slat], pick())
      long.rotation.z = sprung ? -.04 : (r() - .5) * .018
      const end = box(g, [s * (width / 2 - slat / 2), y + (r() - .5) * .004, 0], [depth - 2 * slat, .04, slat], pick())
      end.rotation.y = Math.PI / 2
      for (const e of [-1, 1]) {
        const x = e * (width / 2 - slat - post / 2)
        if (!(sprung && e === 1)) for (const dy of [-.009, .009]) nail(x, y + dy, s * (depth / 2), 0, s)
        nail(s * (width / 2), y, e * (depth / 2 - slat - post / 2), s, 0)
      }
    }
  }
  const mark = new T.Mesh(new T.PlaneGeometry(width * .68, .034), stencil(seed))
  mark.position.set(0, .014, -depth / 2 - .0008)
  mark.rotation.y = Math.PI
  g.add(mark)
  return g
}
