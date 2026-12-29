import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { random, type XYZ } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'

// Rubber and PVC hose along a smooth path, in metres, with the joints a tenant's line collects.
const skins = new Map<string, T.Material>()
let scuffs: T.Texture | undefined

function skin(tone: string) {
  if (skins.has(tone)) return skins.get(tone)!
  scuffs ??= (() => {
    const map = canvasMap(256, 64, c => {
      const r = random(818)
      c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, 256, 64)
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 4 ? 'rgba(70,60,48,.28)' : 'rgba(255,252,240,.55)'
        c.fillRect(r() * 256, r() * 64, 1 + r() * r() * 18, 1 + r() * 2)
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    return map
  })()
  const made = new T.MeshStandardMaterial({ color: tone, map: scuffs, roughness: .34, metalness: .05, bumpMap: scuffs, bumpScale: .6 })
  skins.set(tone, made)
  return made
}

export function hose(o: T.Object3D, points: XYZ[], radius: number, tone: string, { joint = 0 } = {}) {
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)), false, 'centripetal')
  const low = tier === 'low', length = path.getLength()
  const geometry = new T.TubeGeometry(path, low ? points.length * 4 : Math.ceil(length * 28), radius, low ? 5 : 10)
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * length * 3)
  const mesh = new T.Mesh(geometry, skin(tone))
  o.add(mesh)
  const made: T.Mesh[] = [mesh]
  // A repair: a short brass barb with a worm drive clip either side.
  if (joint > 0 && joint < 1) {
    const at = path.getPointAt(joint), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(joint))
    const piece = (r: number, long: number, along: number, material: T.Material, sides: number) => {
      const part = new T.Mesh(new T.CylinderGeometry(r, r, long, sides), material)
      part.position.copy(at).addScaledVector(path.getTangentAt(joint), along)
      part.quaternion.copy(turn)
      o.add(part); made.push(part)
    }
    const brass = aged('#9b8048'), steel = aged('#9a9a92')
    piece(radius * 1.28, radius * 2.2, 0, brass, 6)
    for (const s of [-1, 1]) { piece(radius * 1.18, radius * 1.1, s * radius * 2.6, steel, 16); piece(radius * .45, radius * 1.1, s * radius * 2.6, steel, 4) }
  }
  return made
}

// A cut length with moulded ribs. Root radius and rib height are in metres.
// Sample by distance so the folds close up on the inside of a bend.
export function corrugatedHose(o: T.Object3D, points: XYZ[], root: number, rise: number, ribs: number, tone: string) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'centripetal')
  const low = tier === 'low', sides = low ? 8 : 16, steps = low ? 4 : 6
  const count = steps * ribs, length = path.getLength()
  const frames = path.computeFrenetFrames(count, false)
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const vertex = new T.Vector3()
  const ring = (i: number, radius: number, shade: number) => {
    const center = path.getPointAt(i / count)
    const first = positions.length / 3
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * 2 * Math.PI
      vertex.copy(center)
        .addScaledVector(frames.normals[i], -radius * Math.cos(angle))
        .addScaledVector(frames.binormals[i], radius * Math.sin(angle))
      positions.push(vertex.x, vertex.y, vertex.z)
      uv.push(i / count * length * 3, j / sides)
      colors.push(shade, shade, shade)
      if (first && j) {
        const b = first + j - 1, a = b - sides - 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  for (let i = 0; i <= count; i++) {
    const crest = Math.sin(Math.PI * (i % steps) / steps) ** 2
    ring(i, root + rise * crest, .57 + .55 * crest)
  }
  // Turn the rubber back into a darker bore. Its smooth wall needs fewer rings.
  for (let i = count; i >= 0; i -= steps) ring(i, root * .76, i === count ? .72 : .21)
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  // The two edges of the UV wrap share one highlight.
  const normals = shape.attributes.normal, other = new T.Vector3()
  for (let i = 0; i < normals.count; i += sides + 1) {
    vertex.fromBufferAttribute(normals, i).add(other.fromBufferAttribute(normals, i + sides)).normalize()
    normals.setXYZ(i, vertex.x, vertex.y, vertex.z)
    normals.setXYZ(i + sides, vertex.x, vertex.y, vertex.z)
  }
  const rubber = skin(tone).clone()
  rubber.vertexColors = true
  o.add(new T.Mesh(shape, rubber))
}
