import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Body } from './surfaces'

// Each wheel gets the same face-on projection, mirrored across the car.
// Keep the tread and inner wall on plain rubber.
export function tyreUV(p: T.Vector3, body: Body): [number, number] {
  const axle = p.x < 0 ? body.axles[0] : body.axles[1]
  const diameter = 2 * body.tyre
  return [.5 + Math.sign(p.z) * (p.x - axle) / diameter, p.y / diameter]
}

// Generic mould marks, not a claim about the supplier or size fitted on this road.
function sidewall(relief: boolean) {
  return canvasMap(512, 512, c => {
    const rand = random(910)
    c.fillStyle = relief ? '#444' : '#232220'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    c.scale(256 / 292, 256 / 292)
    if (!relief) {
      const dust = c.createRadialGradient(0, 0, 182, 0, 0, 268)
      dust.addColorStop(0, '#181817')
      dust.addColorStop(.28, '#2b2926')
      dust.addColorStop(.64, '#222220')
      dust.addColorStop(.87, '#302d28')
      dust.addColorStop(1, '#232220')
      c.fillStyle = dust
      c.beginPath()
      c.arc(0, 0, 268, 0, 2 * Math.PI)
      c.fill()
    }
    c.strokeStyle = relief ? '#999' : '#383530'
    for (const r of [194, 198, 229, 248, 260]) {
      c.lineWidth = r === 194 ? 2 : 1.3
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 144; i++) {
      c.rotate(Math.PI / 72)
      c.fillStyle = relief ? '#888' : '#272522'
      c.fillRect(-.8, -258, 1.6, 8)
    }
    c.font = 'bold 18px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = relief ? '#ccc' : '#34322e'
    for (const angle of [-.4, Math.PI - .4]) {
      c.save()
      c.rotate(angle)
      for (const letter of 'RADIAL') {
        c.fillText(letter, 0, -206)
        c.rotate(.078)
      }
      c.restore()
    }
    // Fine road grit caught between the bead and shoulder.
    if (!relief) for (let i = 0; i < 4200; i++) {
      c.rotate(rand() * 6.28)
      c.fillStyle = rand() < .5 ? 'rgba(123,104,82,.16)' : 'rgba(0,0,0,.22)'
      c.fillRect(0, 186 + rand() * 78, 1 + rand() * 2, 1)
    }
  })
}

export function saloonTyre() {
  const bumpMap = sidewall(true)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: sidewall(false), bumpMap, bumpScale: .32, roughness: .91 })
}
