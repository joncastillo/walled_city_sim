import { bend, metal, turned } from '../../../../../../../components/household/fittings'
import { pailWater } from './wash-water'
import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { random, rod } from '../../../../../../../engine/objects'

let plastic: T.Material
function pailFinish() {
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
      c.quadraticCurveTo(x + 2, y - .7, x + 1 + 13 * r() ** 5, y + (r() - .5) * (i < 420 ? 4 : 14))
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
  plastic = new T.MeshPhongMaterial({ map, specularMap: map, specular: '#eddccc', shininess: 9 })
  return plastic
}

// Give most of the tile to the long outer wall. The rolled lip has
// many closely spaced rings that would take up most of a lathe UV.
function pailUv(part: T.Mesh) {
  const v = [0, .01, .02, .04, .07, .09, .56, .57, .58, .59, .61, .62,
    .63, .64, .67, .68, .7, .72, .73, .74, .77, .96, .97, 1]
  const uv = part.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, v[i % v.length])
}

export function washPail(g: T.Group, x: number, y: number, z: number) {
  const pail = turned(g, 'Plastic pail', [x, y, z], [
    [0, .005], [.108, .005], [.112, 0], [.12, 0], [.121, .007],
    [.124, .011], [.149, .26], [.154, .261], [.154, .264], [.15, .265],
    [.151, .285], [.155, .285], [.155, .278], [.16, .278], [.16, .295],
    [.158, .299], [.154, .3], [.149, .3], [.146, .298], [.145, .295],
    [.144, .273], [.117, .019], [.113, .015], [0, .015],
  ], pailFinish(), 56)
  pailUv(pail)
  pailWater(g, x, y, z)
  const wire = metal('#625e53').clone() as T.MeshPhongMaterial
  wire.specular.set('#d7d6c9')
  wire.shininess = 12
  for (const side of [-1, 1]) {
    const eye = x + .159 * side
    const loop = new T.Mesh(new T.TorusGeometry(.009, .0023, 8, 18), wire)
    loop.rotation.y = Math.PI / 2
    loop.position.set(eye, y + .25, z)
    g.add(loop)
  }
  bend(g, 'Wire bail', [
    [x - .159, y + .243, z + .006], [x - .154, y + .198, z + .05],
    [x - .121, y + .145, z + .103], [x - .064, y + .114, z + .134],
    [x, y + .108, z + .14], [x + .064, y + .114, z + .134],
    [x + .121, y + .145, z + .103], [x + .154, y + .198, z + .05],
    [x + .159, y + .243, z + .006],
  ], .0023, wire)
  turned(g, 'Water dipper', [x + .045, y + .223, z - .015], [
    [0, 0], [.05, 0], [.063, .068], [.06, .071], [.057, .066], [.045, .006], [0, .006],
  ], '#3a667d', 28)
  rod(g, [x - .01, y + .276, z], [x - .145, y + .389, z + .092], .012, '#3a667d')
}
