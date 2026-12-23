import * as T from 'three'
import { box, random, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// Chipped enamel over the whole can, the painted owner's mark, the cap on its chain and the oil it leaves.
export function jerryWear(can: T.Group) {
  const r = random(518)
  const enamel = canvasMap(256, 256, c => {
    c.fillStyle = '#a82a1c'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .6 ? '#3a0e0830' : '#ff8a6a22'
      c.beginPath(); c.arc(r() * 256, r() * 256, 1 + r() ** 2 * 16, 0, 7); c.fill()
    }
    // Chips down to primer and rust, thickest along the foot.
    for (let i = 0; i < 190; i++) {
      const x = r() * 256, y = i % 2 ? 256 - r() ** 2 * 90 : r() * 256, s = 1 + r() ** 3 * 8
      c.fillStyle = '#c9b7a0aa'; c.fillRect(x - 1, y - 1, s + 2, s + 2)
      c.fillStyle = r() < .7 ? '#5a2a10' : '#2a1a12'; c.fillRect(x, y, s, s)
    }
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = '#e8d4c030'; c.lineWidth = 1
      const x = r() * 256, y = r() * 256
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 40 - 20, y + r() * 16 - 8); c.stroke()
    }
  })
  const red = new T.MeshStandardMaterial({ map: enamel, roughness: .42, metalness: .25 })
  can.traverse(o => {
    const m = o as T.Mesh
    if (!m.isMesh) return
    const colour = (m.material as T.MeshStandardMaterial)
    if (colour.color.getHexString() !== '1d0806') m.material = red
  })
  const mark = new T.Mesh(new T.PlaneGeometry(.15, .1), new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 170, c => {
    c.fillStyle = '#f0e6c8dd'
    c.textAlign = 'center'
    c.font = 'bold 66px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u706b\u6c34', 128, 78)
    c.font = 'bold 54px sans-serif'
    c.fillText('No. 27', 128, 146)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 300; i++) c.fillRect(r() * 256, r() * 170, 1 + r() * 7, 1 + r() * 3)
  }) }))
  mark.position.set(0, .2, .0915)
  can.add(mark)
  wire(can, [[-.045, .47, -.02], [-.015, .445, .02], [.01, .42, .05], [.04, .445, .058]], .0022, '#8d8a80')
  box(can, [-.116, .02, 0], [.004, .012, .15], '#2a120c')
  const oil = new T.Mesh(new T.CircleGeometry(.19, 30), new T.MeshStandardMaterial({ color: '#0d0b09', roughness: .08, metalness: .5, transparent: true, opacity: .55, depthWrite: false }))
  oil.rotation.x = -Math.PI / 2
  oil.position.set(.03, .0085, .02)
  oil.scale.y = .72
  can.add(oil)
}
