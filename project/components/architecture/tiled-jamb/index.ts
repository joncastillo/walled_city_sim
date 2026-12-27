import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The black and white glazed tiles up the two cheeks of a narrow doorway, chessboard fashion, as in the road
// photograph (public/references/study-5.jpg). Faces +z; origin on the floor at the middle of the doorway.
function tiles(shift: number, high: number) {
  const rows = Math.round(high / .12)
  const map = canvasMap(128, rows * 64, c => {
    const r = random(123 + shift)
    c.fillStyle = '#6a655a'; c.fillRect(0, 0, 128, rows * 64)
    for (let row = 0; row < rows; row++) for (let col = 0; col < 2; col++) {
      const x = col * 64, y = row * 64, white = (row + col + shift) % 2
      c.fillStyle = white ? ['#d8d4c4', '#cfcab8', '#dedac9'][Math.floor(r() * 3)] : ['#1c1b18', '#242320'][Math.floor(r() * 2)]
      c.fillRect(x + 2, y + 2, 60, 60)
      c.fillStyle = '#ffffff20'; c.fillRect(x + 5, y + 5, 54, 3)
      // Crazed glaze, a knocked corner here and there.
      if (r() < .2) { c.strokeStyle = white ? '#6a5a4090' : '#8a867a60'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r() * 60, y); c.lineTo(x + r() * 60, y + 64); c.stroke() }
      if (r() < .09) { c.fillStyle = '#8d8474'; c.beginPath(); c.moveTo(x + 2, y + 2); c.lineTo(x + 8 + r() * 16, y + 2); c.lineTo(x + 2, y + 8 + r() * 14); c.fill() }
    }
    const h = rows * 64, foot = c.createLinearGradient(0, h - 260, 0, h)
    foot.addColorStop(0, '#2a1f1000'); foot.addColorStop(1, '#2a1f10c0')
    c.fillStyle = foot; c.fillRect(0, h - 260, 128, 260)
    for (let i = 0; i < 500; i++) { c.fillStyle = '#3a2c1830'; c.fillRect(r() * 128, r() * h, 1 + r() * 4, 2 + r() * 12) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .24, metalness: .08 })
}

export function tiledJamb(opening = .2, high = 2.4) {
  const g = new T.Group()
  for (const s of [-1, 1]) {
    const face = new T.Mesh(new T.PlaneGeometry(.2, high), tiles(s < 0 ? 0 : 1, high))
    face.position.set(s * (opening + .2) / 2, high / 2, .051)
    g.add(face)
    box(g, [s * (opening + .2) / 2, high / 2, .025], [.204, high, .048], '#6a655a')
  }
  // The dark stair behind, its threshold and the lintel over both cheeks.
  box(g, [0, high / 2, .006], [opening, high, .012], '#0e0d0b')
  box(g, [0, .03, .07], [opening + .42, .06, .14], '#6f695d')
  box(g, [0, high + .06, .04], [opening + .44, .12, .08], '#7a7366')
  return g
}
