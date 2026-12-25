import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { fine } from '../../../materials/fine'

// Merge parts that share one material, to keep draw calls low.
function merged(parent: T.Object3D, parts: T.BufferGeometry[], material: T.Material) {
  const mesh = new T.Mesh(mergeGeometries(parts), material)
  parts.forEach(part => part.dispose())
  parent.add(mesh)
  return mesh
}

// Wood wool to cushion fruit. Origin at the center of the tray floor.
export function woodWool(parent: T.Object3D, at: [number, number, number], [width, depth]: [number, number],
  random: () => number, count = 420, color = '#c6a96c') {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    // A thin shaving, curled along its length and sideways, not a straight stick.
    const length = .022 + random() * .04, strand = new T.PlaneGeometry(length, .0022, 8, 1).rotateX(-Math.PI / 2)
    const p = strand.attributes.position, turns = 90 + (i * 37 % 11) * 14, curl = .0022 + (i * 53 % 7) * .0007
    for (let v = 0; v < p.count; v++) {
      const along = p.getX(v) * turns + i
      p.setXYZ(v, p.getX(v), p.getY(v) + Math.sin(along) * curl * .6, p.getZ(v) + Math.cos(along) * curl)
    }
    strand.rotateZ((random() - .5) * .7)
    strand.rotateY(random() * Math.PI)
    strand.translate(at[0] + (random() - .5) * width, at[1] + .003 + random() * .02, at[2] + (random() - .5) * depth)
    strand.computeVertexNormals()
    parts.push(strand)
  }
  return merged(parent, parts, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
}

// A square of tissue or a foam net gathered up round each fruit.
export function collars(parent: T.Object3D, fruit: T.Object3D[], random: () => number,
  { color = '#e9dcc4', net = false, radius = .04, height = .042, every = 1 } = {}) {
  const map = net ? canvasMap(128, 64, c => {
    c.strokeStyle = '#ffffff'
    c.lineWidth = 3
    for (let x = -64; x < 192; x += 14) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 64, 64); c.stroke()
      c.beginPath(); c.moveTo(x, 64); c.lineTo(x + 64, 0); c.stroke()
    }
  }) : fine('paper')
  if (net) map.repeat.set(2, 1)
  const material = new T.MeshLambertMaterial({ color, side: T.DoubleSide, map, alphaTest: net ? .4 : 0, emissive: color, emissiveIntensity: .05 })
  const parts: T.BufferGeometry[] = []
  fruit.forEach((piece, n) => {
    if (n % every) return
    const cup = new T.CylinderGeometry(radius * 1.12, radius * .62, height, 18, 2, true)
    const p = cup.attributes.position
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < height * .49) continue
      // Torn, uneven points on the upper edge.
      const out = .9 + random() * .26
      p.setXYZ(i, p.getX(i) * out, p.getY(i) + (random() - .4) * height * (net ? .12 : .55), p.getZ(i) * out)
    }
    cup.computeVertexNormals()
    cup.rotateY(random() * 6.28)
    // It sits under the fruit's foot (its origin) and takes the fruit's size and tilt.
    cup.translate(0, height / 2 - .004, 0)
    cup.scale(piece.scale.x, piece.scale.y, piece.scale.z)
    cup.applyQuaternion(piece.quaternion)
    cup.translate(piece.position.x, piece.position.y, piece.position.z)
    parts.push(cup)
  })
  return merged(parent, parts, material)
}

// Long pointed leaves and bits of stalk left on fruit sold by the bunch.
export function fruitLeaves(parent: T.Object3D, at: [number, number, number], [width, depth]: [number, number],
  random: () => number, count = 22) {
  const map = canvasMap(128, 48, c => {
    c.fillStyle = '#48662a'
    c.fillRect(0, 0, 128, 48)
    c.strokeStyle = '#a9b86a'
    c.lineWidth = 3
    c.beginPath(); c.moveTo(0, 24); c.lineTo(128, 24); c.stroke()
    c.lineWidth = 1
    for (let x = 8; x < 120; x += 12) for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(x, 24); c.quadraticCurveTo(x + 12, 24 + s * 10, x + 22, 24 + s * 22); c.stroke()
    }
  })
  const leaves: T.BufferGeometry[] = [], stalks: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    const length = .06 + random() * .045, leaf = new T.PlaneGeometry(length, length * .34, 8, 2)
    const p = leaf.attributes.position
    for (let v = 0; v < p.count; v++) {
      const u = p.getX(v) / length, y = p.getY(v)
      p.setXYZ(v, p.getX(v), y * Math.max(.04, 1 - (2 * u) ** 2), Math.abs(y) * .35 - u * u * length * .3)
    }
    leaf.computeVertexNormals()
    leaf.rotateX(-Math.PI / 2 + (random() - .5) * .7)
    leaf.rotateY(random() * 6.28)
    const x = at[0] + (random() - .5) * width, y = at[1] + random() * .018, z = at[2] + (random() - .5) * depth
    leaf.translate(x, y, z)
    leaves.push(leaf)
    if (i % 3) continue
    const stalk = new T.CylinderGeometry(.0022, .0028, .07, 5)
    stalk.rotateZ(Math.PI / 2 - .25)
    stalk.rotateY(random() * 6.28)
    stalk.translate(x, y - .006, z)
    stalks.push(stalk)
  }
  merged(parent, leaves, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  merged(parent, stalks, new T.MeshLambertMaterial({ color: '#5e4426' }))
}

// Loose dry skins shed by onions.
export function skins(parent: T.Object3D, at: [number, number, number], [width, depth]: [number, number],
  random: () => number, count = 26, color = '#c4824a') {
  const parts: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    const r = .012 + random() * .016
    const flake = new T.SphereGeometry(r, 6, 3, random() * 6, 1 + random(), .5, .7 + random() * .5)
    flake.scale(1, .5, 1)
    flake.rotateX(random() * 3)
    flake.rotateY(random() * 6.28)
    flake.translate(at[0] + (random() - .5) * width, at[1] + random() * .016, at[2] + (random() - .5) * depth)
    parts.push(flake)
  }
  return merged(parent, parts, new T.MeshPhongMaterial({ color, side: T.DoubleSide, shininess: 24 }))
}
