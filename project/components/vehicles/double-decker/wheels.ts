import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Metres in model/build.py. Both detail levels use the same wheel centres.
export const busGround = -.07
const rear = -3.12, front = 3.31
const hubHeight = busGround + .525

// The surfaces of revolution leave the exporter with zero UVs. Project across
// each wheel face so the rings stay continuous around the hub and sidewall.
export function wheelUVs(geometry: T.BufferGeometry) {
  const p = geometry.getAttribute('position')
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const dx = x - (x < 0 ? rear : front)
    const dy = p.getY(i) - hubHeight
    // Quarter turn on the front pair to vary the scuffs.
    const u = x < 0 ? dx : -dy
    const v = x < 0 ? dy : dx
    uv.setXY(i, .5 + Math.sign(p.getZ(i)) * u / 1.1, .5 + v / 1.1)
  }
  geometry.setAttribute('uv', uv)
}

export function wheelFinish(rubber: boolean) {
  const size = 512
  return canvasMap(size, size, c => {
    const r = random(rubber ? 319 : 427)
    c.translate(size / 2, size / 2)
    c.scale(size / 1.1, size / 1.1)
    const shade = c.createRadialGradient(0, 0, 0, 0, 0, .55)
    const band = (radius: number, tone: string) => shade.addColorStop(radius / .55, tone)
    if (rubber) {
      band(.305, '#131210')
      band(.336, '#292724')
      band(.41, '#35322d')
      band(.435, '#272522')
      band(.442, '#3c3933')
      band(.456, '#242320')
      band(.49, '#302e29')
      band(.508, '#171613')
      band(.525, '#34322e')
    } else {
      // Brake dust collects in the dish. The outer rolled lip rubs bare.
      band(0, '#812e23')
      band(.112, '#67221a')
      band(.128, '#471b15')
      band(.16, '#72251c')
      band(.236, '#421e16')
      band(.267, '#53251a')
      band(.289, '#892f21')
      band(.303, '#69271d')
      band(.315, '#341813')
    }
    c.fillStyle = shade
    c.fillRect(-.55, -.55, 1.1, 1.1)
    for (let i = 0; i < 18000; i++) {
      const x = r() - .5, y = r() - .5
      c.fillStyle = i % 3 ? '#140f0b28' : '#cfb59124'
      c.fillRect(x, y, .001 + r() * .004, .002 + r() * .003)
    }
    for (let i = 0; i < 160; i++) {
      const angle = r() * 2 * Math.PI
      const radius = rubber ? .435 + r() * .05 : .289 + r() * .017
      c.strokeStyle = rubber ? '#b59f7b24' : '#b9aa8e80'
      c.lineWidth = .001 + r() * .003
      c.beginPath()
      c.arc(0, 0, radius, angle, angle + r() ** 3 * (rubber ? .4 : .09))
      c.stroke()
    }
  })
}

// One soft footprint for the chassis and the six contact patches.
export function busShadow() {
  const map = canvasMap(512, 160, c => {
    c.scale(512 / 12.6, 160 / 3.6)
    c.translate(6.3, 1.8)
    c.filter = 'blur(9px)'
    c.fillStyle = '#0e0c0bb0'
    c.fillRect(-5, -1.12, 10, 2.24)
    c.filter = 'none'
    for (const side of [-1, 1]) {
      for (const [x, z] of [[front, 1.035], [rear, 1.05], [rear, .73]]) {
        const patch = c.createRadialGradient(x, side * z, .09, x, side * z, .33)
        patch.addColorStop(0, '#090806ee')
        patch.addColorStop(1, '#09080600')
        c.fillStyle = patch
        c.fillRect(x - .33, side * z - .33, .66, .66)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}
