import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

// Years of work on the bench top: iron scorches, cup rings, knife scores, solder spatter, oil and the pale
// patch worn where the repairer leans. A clear film laid just over the planks. Metres.
export function benchWear(width: number, depth: number) {
  const px = 1024 / width, r = random(3907), H = Math.round(depth * px)
  const map = canvasMap(1024, H, c => {
    const blot = (x: number, y: number, rad: number, rgb: string, a: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, `rgba(${rgb},${a})`)
      g.addColorStop(.65, `rgba(${rgb},${a * .7})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // Worn pale along the front, most where the seat is.
    for (let i = 0; i < 90; i++) blot(430 + (r() - .5) * 520, H - r() * r() * 70, 8 + r() * 34, '196,160,112', .12)
    for (let i = 0; i < 26; i++) blot(r() * 1024, r() * H, 12 + r() * 46, '24,14,6', .28)
    for (let i = 0; i < 34; i++) {
      const x = r() * 1024, y = H * (.35 + r() * .65), rad = 3 + r() * 7
      blot(x, y, rad * 2.2, '40,20,6', .55)
      c.fillStyle = 'rgba(8,5,3,.85)'
      c.beginPath(); c.ellipse(x, y, rad, rad * (.35 + r() * .3), r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = `rgba(30,18,8,${.25 + r() * .3})`
      c.lineWidth = 2 + r() * 3
      c.beginPath(); c.arc(r() * 1024, r() * H, 14 + r() * 5, r() * 6, r() * 6 + 4.6); c.stroke()
    }
    for (let i = 0; i < 240; i++) {
      const x = r() * 1024, y = r() * H, a = (r() - .5) * .9, long = 6 + r() * r() * 70
      c.strokeStyle = r() < .6 ? `rgba(215,178,128,${.18 + r() * .3})` : `rgba(14,8,3,${.3 + r() * .35})`
      c.lineWidth = .7 + r()
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
    for (let i = 0; i < 130; i++) {
      const x = 260 + (r() - .5) * 460 + (i % 3) * 190, y = H * .5 + (r() - .5) * H * .8
      c.fillStyle = `rgba(150,154,146,${.3 + r() * .45})`
      c.beginPath(); c.ellipse(x, y, .5 + r() * r() * 1.8, .5 + r() * r() * 1.3, r() * 3, 0, 7); c.fill()
    }
  })
  map.anisotropy = 8
  const film = new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .55 }))
  film.renderOrder = -1
  return film
}
