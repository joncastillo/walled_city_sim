import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A used bar of yellow laundry soap: hollowed by rubbing, its corners gone, dried and split at the ends.
// The origin is its middle and the long side runs along z.
let skin: T.Material | undefined
function soap() {
  return skin ??= new T.MeshStandardMaterial({ roughness: .42, map: canvasMap(128, 128, c => {
    const r = random(67)
    c.fillStyle = '#c79b40'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 2 ? 'rgba(238,212,138,.16)' : 'rgba(132,88,30,.12)'
      c.beginPath(); c.arc(r() * 128, r() * 128, 2 + r() * 12, 0, 7); c.fill()
    }
    c.strokeStyle = 'rgba(92,60,22,.55)'; c.lineWidth = .8
    for (let i = 0; i < 16; i++) {
      let x = r() * 128, y = r() < .5 ? 0 : 128
      const into = y ? -1 : 1
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) c.lineTo(x += (r() - .5) * 8, y += into * r() * 8)
      c.stroke()
    }
  }) })
}

const bars = new Map<string, T.BufferGeometry>()
export function soapBar(width: number, height: number, length: number) {
  const key = [width, height, length].join()
  let bar = bars.get(key)
  if (!bar) {
    bar = new RoundedBoxGeometry(width, height, length, 4, Math.min(width, height, length) * .42)
    const at = bar.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i) / width * 2, z = at.getZ(i) / length * 2
      // Worn thinnest in the middle and narrower there, one end more than the other.
      const hollow = Math.max(0, 1 - x * x * .6) * Math.max(0, 1 - z * z)
      at.setXYZ(i, at.getX(i) * (1 - .08 * (1 - z * z)), at.getY(i) * (1 - .3 * hollow - .07 * z), at.getZ(i))
    }
    bar.computeVertexNormals()
    bars.set(key, bar)
  }
  const mesh = new T.Mesh(bar, soap())
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
