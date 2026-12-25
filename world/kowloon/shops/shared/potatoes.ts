import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { priceCard } from '../../../../components/retail/price-card'
import { canvasMap } from '../../../../materials/canvas-map'
import { mirroredMap } from '../../../../materials/painted'

let skins: T.MeshStandardMaterial[] | undefined

// Thin tan skin with eyes, corky freckles and the earth still on it.
function skin() {
  return skins ??= ['#b9935a', '#a87f4a', '#c4a068'].map((ground, n) => {
    const r = random(1913 + n)
    const map = canvasMap(256, 128, c => {
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 22; i++) {
        const x = r() * 256, y = r() * 128, size = 10 + r() * 26
        const g = c.createRadialGradient(x, y, 0, x, y, size)
        g.addColorStop(0, ['#5e452a90', '#d9bc8470', '#7a5a3280'][i % 3]); g.addColorStop(1, '#7a5a3200')
        c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? '#5a3c2070' : '#e8d2a060'; c.fillRect(r() * 256, r() * 128, 1 + r() * 2, 1 + r()) }
      // Each eye is a dark pit under a curved brow.
      for (let i = 0; i < 16; i++) {
        const x = 8 + r() * 240, y = 8 + r() * 112
        c.fillStyle = '#3e2812d0'; c.beginPath(); c.ellipse(x, y, 2 + r() * 2, 1.4, 0, 0, 7); c.fill()
        c.strokeStyle = '#6a4824b0'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y + 2, 6, 3.8, 5.6); c.stroke()
      }
    })
    map.wrapS = T.RepeatWrapping
    // One in three wears the shop's painted skin picture.
    const face = n ? map : mirroredMap('potatoskin')
    return new T.MeshStandardMaterial({ map: face, bumpMap: map, bumpScale: 1.2, roughness: .72, envMapIntensity: .25,
      emissive: '#ffffff', emissiveMap: face, emissiveIntensity: .09 })
  })
}

// A lumpy tuber: a ball stretched and dented a different way each time.
function tuber(r: () => number) {
  const geometry = new T.SphereGeometry(1, 20, 14), at = geometry.attributes.position, p = new T.Vector3()
  const long = .032 + r() * .012, high = .022 + r() * .006, wide = .025 + r() * .007
  const a = r() * 6, b = r() * 6, c = r() * 6
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const k = 1 + .09 * Math.sin(p.x * 3.1 + a) * Math.sin(p.z * 3.7 + b) + .06 * Math.sin(p.y * 4.3 + p.x * 2.2 + c)
    at.setXYZ(i, p.x * long * k, p.y * high * k, p.z * wide * k)
  }
  geometry.computeVertexNormals()
  return geometry
}

// A heap of potatoes in one tray, with crumbs of soil under it. `at` is the tray floor; the tray is .375 by .3 m.
export function potatoHeap(g: T.Group, x: number, y: number, z: number) {
  const r = random(8087)
  const lay = (px: number, py: number, pz: number) => {
    const piece = new T.Mesh(tuber(r), skin()[Math.floor(r() * 3)])
    piece.position.set(px, py, pz)
    piece.rotation.set((r() - .5) * .7, r() * 6.3, (r() - .5) * .5)
    g.add(piece)
  }
  // The crown of the heap stays clear of the ginger sieve at the other end.
  for (const [across, deep, up, over] of [[5, 4, .026, 0], [4, 3, .058, -.012], [2, 2, .087, -.09]])
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++)
      lay(x + over + (i - (across - 1) / 2) * .068 + (r() - .5) * .014, y + up + (r() - .5) * .006,
        z + (j - (deep - 1) / 2) * .065 + (r() - .5) * .014)
  for (let i = 0; i < 120; i++)
    box(g, [x + (r() - .5) * .35, y + .002 + r() * .004, z + (r() - .5) * .28], [.003 + r() * .007, .003, .003 + r() * .006], i % 3 ? '#4a3420' : '#6a4e30')
  const card = priceCard('\u85af\u4ed4', '$1.5 \u65a4', .085, .062)
  card.position.set(x - .1, y + .068, z - .182)
  card.rotation.y = Math.PI
  g.add(card)
}
