import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { tier } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// 1C. Height, half thickness, half width and corner radius in mm.
// The broad face stays flat under all nine rows of tufts.
const sections = [
  [0, .25, .4, .2], [.55, 1.35, 1.95, 1.3], [2, 2.5, 4, 2.4], [6, 3.25, 5, 3],
  [35, 3.6, 5.5, 3], [70, 3.25, 5, 2.8], [88, 2.85, 4.3, 2.5],
  [113, 2.15, 3.35, 2], [134, 1.85, 2.8, 1.7], [143, 1.9, 2.85, 1.7],
  [147, 2.1, 3.35, 1.6], [151, 2.4, 5, 1.4], [153, 2.5, 5.55, 1.25],
  [178, 2.5, 5.55, 1.25], [180.2, 2.5, 5.4, 1.2], [181.5, 2.25, 4.6, 1.2],
  [182.25, 1.65, 3.1, 1.1], [182.5, .65, 1.5, .6],
]

function moulding() {
  const points: number[] = [], uv: number[] = [], faces: number[] = []
  const count = 24
  for (const [row, [height, depth, width, radius]] of sections.entries()) {
    const start = uv.length
    let distance = 0
    for (let i = 0; i <= count; i++) {
      const corner = Math.floor(i % count / 6)
      const angle = (corner + i % 6 / 5) * Math.PI / 2
      const x = (corner < 2 ? 1 : -1) * (depth - radius) + radius * Math.sin(angle)
      const z = (corner === 0 || corner === 3 ? 1 : -1) * (width - radius) + radius * Math.cos(angle)
      const a = points.length / 3, b = a - count - 1
      if (i) distance += Math.hypot(x - points[3 * a - 3] * 1000, z - points[3 * a - 1] * 1000)
      points.push(x / 1000, height / 1000, z / 1000)
      uv.push(distance, height / 182.5)
      if (row && i) faces.push(b - 1, b, a, b - 1, a, a - 1)
    }
    for (let i = start; i < uv.length; i += 2) uv[i] /= distance
  }
  const last = (sections.length - 1) * (count + 1)
  for (let i = 1; i < count - 1; i++) faces.push(0, i + 1, i, last, last + i, last + i + 1)
  const body = new T.BufferGeometry()
  body.setIndex(faces)
  body.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.computeVertexNormals()
  const normals = body.getAttribute('normal')
  for (let i = 0; i <= last; i += count + 1) {
    const n = new T.Vector3().fromBufferAttribute(normals, i)
    n.add(new T.Vector3().fromBufferAttribute(normals, i + count)).normalize()
    for (const index of [i, i + count]) normals.setXYZ(index, n.x, n.y, n.z)
  }
  return body
}

function wornPlastic() {
  const r = random(209)
  const map = canvasMap(256, 1024, c => {
    c.fillStyle = '#934434'
    c.fillRect(0, 0, 256, 1024)
    // Fine longitudinal scuffs, with more abrasion on the grip below the neck.
    for (let i = 0; i < 1800; i++) {
      const x = r() * 256, y = r() * 1024
      c.strokeStyle = i % 4 ? '#ffd4a526' : '#48170942'
      c.lineWidth = .3 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 4, y + 1 + r() ** 4 * (y > 390 ? 23 : 6))
      c.stroke()
    }
  })
  return new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: .00003, specular: '#806962', shininess: 42 })
}

function nylon() {
  const r = random(817)
  const low = tier === 'low'
  const rings = low ? 1 : 2, pitch = low ? .72 : .44
  const radius = low ? .32 : .19
  const sides = low ? 4 : 5
  const strands: T.BufferGeometry[] = []
  for (let row = 0; row < 9; row++) for (let col = -1; col <= 1; col++) {
    const length = 9.9 + r() * .5 - .55 * Math.sin(row * Math.PI / 8)
    // Hexagonal packing leaves room for the outer fibers to fan out.
    for (let i = -rings; i <= rings; i++) for (let j = -rings; j <= rings; j++) {
      if (Math.abs(i + j) > rings) continue
      const dy = pitch * (i + j / 2), dz = pitch * j * Math.sqrt(3) / 2
      const h = length + (r() - .5) * .5
      const strand = new T.CylinderGeometry(radius * .88, radius, h, sides, low ? 1 : 2)
      // Leave the root open where it meets the plastic.
      strand.setIndex(Array.from(strand.index!.array).slice(0, -3 * sides))
      const p = strand.getAttribute('position')
      const colors: number[] = []
      const shade = .84 + .16 * r()
      for (let k = 0; k < p.count; k++) {
        const t = Math.round(p.getY(k) / h * 2 + 1) / 2
        const spread = 1 + .36 * t * t
        const y = 155 + row * 3 + dy * spread + (row - 4) * .1 * t * t + p.getX(k)
        const z = col * (3 + .45 * t * t) + dz * spread + p.getZ(k)
        p.setXYZ(k, (-2.5 - h * t) / 1000, y / 1000, z / 1000)
        const value = shade * (.45 + .55 * t)
        colors.push(value, value * .91, value * .73)
      }
      strand.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      strand.computeVertexNormals()
      strands.push(strand)
    }
  }
  const material = new T.MeshPhongMaterial({ vertexColors: true, color: '#f4ebd8', shininess: 20, specular: '#695f50' })
  return new T.Mesh(mergeGeometries(strands), material)
}

export function redBrush(brush: T.Group) {
  const body = new T.Mesh(moulding(), wornPlastic())
  body.name = 'Red toothbrush'
  const fibers = nylon()
  fibers.name = 'Nylon brush tufts'
  brush.add(body, fibers)
}
