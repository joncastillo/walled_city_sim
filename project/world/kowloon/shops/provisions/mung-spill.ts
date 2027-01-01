import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Olive skins and pale seed scars from the form notes in kwong-ming/shelf-sources.md.
function seedCoat() {
  const r = random(581)
  return canvasMap(128, 64, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 650; i++) {
      c.fillStyle = i % 5 ? '#47391516' : '#88744d32'
      c.fillRect(r() * 128, r() * 64, r() * 3, r() * 2)
    }
    const oval = (width: number, height: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(64, 32, width, height, 0, 0, Math.PI * 2)
      c.fill()
    }
    oval(5, 10, '#605133')
    oval(3.8, 8.5, '#fff6cd')
    oval(1, 6, '#b19c64')
  })
}

export function mungSeeds(count: number, sides: number, rows: number) {
  const shape = new T.SphereGeometry(1, sides, rows)
  const p = shape.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Full shoulders, one slightly narrower end and a shallow hollow along the hilum.
    const girth = 1 + .22 * y * y - .055 * y
    const hollow = Math.max(0, x) ** 12 * Math.exp(-6 * y * y)
    p.setXYZ(i, x * girth - .09 * hollow, y, z * girth)
    colors.push(.21 + .68 * hollow, .26 + .55 * hollow, .046 + .48 * hollow)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.computeVertexNormals()
  // The UV seam has two vertices at the same point. Give both the same normal.
  const normal = shape.attributes.normal
  for (let row = 1; row < rows; row++) {
    const start = row * (sides + 1), end = start + sides
    const n = new T.Vector3().fromBufferAttribute(normal, start)
    n.add(new T.Vector3().fromBufferAttribute(normal, end)).normalize()
    normal.setXYZ(start, n.x, n.y, n.z)
    normal.setXYZ(end, n.x, n.y, n.z)
  }
  shape.rotateZ(Math.PI / 2)
  const material = new T.MeshStandardMaterial({ map: seedCoat(), vertexColors: true, roughness: .51 })
  return new T.InstancedMesh(shape, material, count)
}

// Local metres around the sack. Keep the spill inside the space left by shrimpSpill in provisions.ts.
export function mungSpill() {
  const group = new T.Group()
  const r = random(5209)
  const seeds = mungSeeds(62, 16, 10)
  const p = seeds.geometry.attributes.position
  const piece = new T.Object3D()
  const spots: { x: number, z: number, radius: number, angle: number }[] = []
  const tones = ['#eeeece', '#bfceaf', '#ffffed', '#cabe83', '#f4daaf']
  for (let attempt = 0; attempt < 400 && spots.length < seeds.instanceMatrix.count; attempt++) {
    // Two small drifts and a few strays, all on the aisle side of the cabinet.
    const a = r() < .25 ? r() * 2.9 : (r() < .7 ? 2.3 : .65) + (r() + r() - 1) * .45
    const d = .126 + .05 * r()
    const x = Math.cos(a) * d, z = Math.sin(a) * d
    const radius = .00235 + .0006 * r()
    if (spots.some(s => Math.hypot(x - s.x, z - s.z) < radius + s.radius + .00025)) continue
    const angle = r() * Math.PI * 2
    piece.rotation.set(r() * Math.PI * 2, angle, 0, 'YXZ')
    piece.scale.set(radius, radius * .76, radius * .79)
    piece.updateMatrix()
    // Rest the lowest vertex just above the tile for every roll and size.
    let low = 0
    const v = new T.Vector3()
    for (let j = 0; j < p.count; j++) low = Math.min(low, v.fromBufferAttribute(p, j).applyMatrix4(piece.matrix).y)
    piece.matrix.setPosition(x, .00028 - low, z)
    seeds.setMatrixAt(spots.length, piece.matrix)
    seeds.setColorAt(spots.length, new T.Color(tones[Math.floor(r() * tones.length)]))
    spots.push({ x, z, radius, angle })
  }
  seeds.count = spots.length
  group.add(seeds)

  // One soft footprint per seed, on one sheet so overlapping shadows blend once.
  const shade = canvasMap(512, 256, c => {
    c.scale(512 / .38, 256 / .19)
    for (const s of spots) {
      c.save()
      c.translate(.19 + s.x, .005 + s.z)
      c.rotate(-s.angle)
      c.scale(s.radius * 1.55, s.radius * 1.16)
      const falloff = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      falloff.addColorStop(0, '#1d160ee0')
      falloff.addColorStop(.55, '#1d160e70')
      falloff.addColorStop(1, '#1d160e00')
      c.fillStyle = falloff
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(.38, .19),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, .0002, .09)
  group.add(shadow)
  return group
}
