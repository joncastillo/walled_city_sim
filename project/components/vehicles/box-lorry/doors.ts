import * as T from 'three'
import { random } from '../../../../engine/objects'

// Inferred knocks in the open sheet between the arch, handle and pressed belt line.
// The trim ends at 945 mm from centre and the skin starts at 975 mm here.
function knock(side: number) {
  return side > 0
    ? { x: 2.04, y: 1.07, width: .255, height: .142, depth: .013 }
    : { x: 2.31, y: .956, width: .184, height: .134, depth: .009 }
}

export function dentDoors(geometry: T.BufferGeometry) {
  const { position, normal } = geometry.attributes
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    if (Math.abs(z) < .97) continue
    const side = Math.sign(z)
    const d = knock(side)
    const u = (position.getX(i) - d.x) / d.width
    const v = (position.getY(i) - d.y) / d.height
    const f = 1 - u * u - v * v
    if (f <= 0) continue
    // A squared falloff joins the undamaged skin with zero slope. Tilt only
    // these normals so the exported sharp edges and UV seams stay intact.
    position.setZ(i, z - side * d.depth * f * f)
    n.fromBufferAttribute(normal, i)
    const slope = 4 * d.depth * f * side * n.z
    n.x -= slope * u / d.width
    n.y -= slope * v / d.height
    n.normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
}

// Draw the same marks into the colour and finish maps in cab.py coordinates.
export function doorWear(c: CanvasRenderingContext2D, side: number, finish: boolean) {
  const r = random(side > 0 ? 614 : 615)
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  // Follow the model's gap ribbon around the wheel and up the trailing edge.
  c.beginPath()
  c.moveTo(2.64, .74)
  for (let i = 0; i <= 12; i++) {
    const x = 2.2 - .7 * i / 12
    c.lineTo(x, Math.max(.72, .46 + Math.sqrt(.47 ** 2 - (x - 1.86) ** 2)))
  }
  c.lineTo(1.36, 1)
  c.lineTo(1.36, 2.13)
  c.lineWidth = .032
  c.strokeStyle = finish ? '#70a000' : 'rgba(45,30,15,.22)'
  c.stroke()
  c.lineWidth = .016
  c.strokeStyle = finish ? '#10d000' : 'rgba(28,21,14,.48)'
  c.stroke()

  // Fine key marks below the lock and a broken scrape across the dent.
  const d = knock(side)
  for (let i = 0; i < 44; i++) {
    const key = i < 16
    const offset = (r() - .5) * d.width * 1.45
    const x = key ? 1.635 + (r() - .5) * .046 : d.x + offset
    const y = key ? 1.255 - r() * .026 : d.y + .09 * offset + (r() - .5) * .026
    const dx = key ? (r() - .5) * .025 : .006 + r() * r() * .071
    const dy = key ? -.004 - r() * .02 : .09 * dx + (r() - .5) * .004
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + dx, y + dy)
    c.lineWidth = .001 + r() ** 2 * .004
    c.strokeStyle = finish ? '#54cf00' : i % 4 ? 'rgba(190,182,148,.52)' : 'rgba(102,46,19,.85)'
    c.stroke()
  }
  c.restore()
}
