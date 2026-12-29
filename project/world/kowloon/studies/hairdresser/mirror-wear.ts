import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Age on the salon's long mirror: the silver has gone where damp got in at the edges, worst along the foot
// where the basins and spray bottle splash it. Inferred wear; no photograph shows the glass this closely.
export function mirrorWear(width: number, height: number) {
  const map = canvasMap(1536, 480, c => {
    const w = 1536, h = 480, r = random(1987)
    const blot = (x: number, y: number, radius: number, color: string, alpha: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, radius)
      fade.addColorStop(0, color + Math.round(alpha * 255).toString(16).padStart(2, '0'))
      fade.addColorStop(.6, color + Math.round(alpha * 150).toString(16).padStart(2, '0'))
      fade.addColorStop(1, color + '00')
      c.fillStyle = fade
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    // Black rot creeping in from the edges, in ragged clumps with gaps between.
    for (let i = 0; i < 90; i++) {
      const side = r(), along = r()
      const [x, y, inX, inY] = side < .55 ? [along * w, h, 0, -1] : side < .7 ? [along * w, 0, 0, 1]
        : side < .85 ? [0, along * h, 1, 0] : [w, along * h, -1, 0]
      const deep = (side < .55 ? 22 : 12) * r() ** 2
      for (let k = 0; k < 14; k++) {
        const far = deep * r() ** 1.5
        blot(x + inX * far + (r() - .5) * 26 * Math.abs(inY), y + inY * far + (r() - .5) * 26 * Math.abs(inX), 1.5 + r() * 5, '#2b2a22', .35 + r() * .5)
      }
    }
    // The bottom corners are furthest gone.
    for (const x of [0, w]) for (let i = 0; i < 110; i++) {
      const a = r(), b = r()
      blot(x + (x ? -1 : 1) * 85 * a * a, h - 70 * b * b * (1 - a), 2 + r() * 7, i % 4 ? '#302e24' : '#6e5b36', .3 + r() * .45)
    }
    // Brown foxing freckles, thinning up the glass.
    for (let i = 0; i < 420; i++) blot(r() * w, h - h * r() ** 3, .7 + r() ** 3 * 3.5, '#5a4a2c', .25 + r() * .45)
    // Dried splashes low down: pale rings of lime.
    c.lineWidth = .55
    for (let i = 0; i < 190; i++) {
      c.strokeStyle = `rgba(222,226,214,${.025 + r() * .065})`
      c.beginPath()
      c.arc(r() * w, h - 8 - 130 * r() ** 2, .8 + r() ** 2 * 3, 0, Math.PI * 2)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const wear = new T.Mesh(new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .4 }))
  wear.position.z = .0008
  wear.layers.set(1)
  wear.userData.excludeFromBake = true
  return wear
}
