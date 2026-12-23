import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random } from '../../../../../../../engine/objects'

let plastic: T.Material
export function pailFinish() {
  if (plastic) return plastic
  const map = canvasMap(768, 256, c => {
    const r = random(318)
    const red = c.createLinearGradient(0, 0, 0, 256)
    red.addColorStop(0, '#6e2a1f')
    red.addColorStop(.11, '#933b2e')
    red.addColorStop(.23, '#bd4935')
    red.addColorStop(.28, '#d96246')
    red.addColorStop(.34, '#b94431')
    red.addColorStop(.39, '#8c3326')
    red.addColorStop(.45, '#be4832')
    red.addColorStop(.85, '#b4422f')
    red.addColorStop(.92, '#873124')
    red.addColorStop(1, '#792b21')
    c.fillStyle = red
    c.fillRect(0, 0, 768, 256)
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = i % 2 ? '#ffbe9014' : '#63180513'
      c.fillRect(r() * 768, r() * 256, 1.2, .9)
    }
    for (let i = 0; i < 1150; i++) {
      const x = r() * 768
      const y = i < 420 ? 72 + r() * 12 : i < 930 ? 234 - r() ** 3 * 41 : 116 + r() * 113
      c.strokeStyle = i % 3 ? '#ffce9980' : '#5c231952'
      c.lineWidth = .16 + r() ** 3 * .73
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 1 + 17 * r() ** 4, y + (r() - .5) * 4)
      c.stroke()
    }
    // Small abrasions where the wire turns against the pivot.
    for (const x of [192, 576]) {
      for (let i = 0; i < 55; i++) {
        const a = r() * Math.PI
        c.strokeStyle = '#f9b89442'
        c.beginPath()
        c.arc(x, 117, 10 + r() * 8, a, a + .18)
        c.stroke()
      }
    }
  })
  plastic = new T.MeshPhongMaterial({ map, specular: '#624e43', shininess: 24 })
  return plastic
}

// Give most of the tile to the long outer wall. The rolled lip has
// many closely spaced rings that would take up most of a lathe UV.
export function pailUv(part: T.Mesh) {
  const v = [0, .01, .02, .04, .07, .09, .56, .57, .58, .59, .61, .62,
    .63, .64, .67, .68, .7, .72, .73, .74, .77, .96, .97, 1]
  const uv = part.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, v[i % v.length])
}
