import * as T from 'three'
import { tier } from '../../../../../../../../engine/quality'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// The hole in the water follows the same polygon on every graphics tier.
export const cupSides = 56
export const waterRadius = .054
const angle = -9 * Math.PI * 2 / cupSides
const along = new T.Vector3(Math.sin(angle), 0, Math.cos(angle))
const across = new T.Vector3(along.z, 0, -along.x)
const socket = .0615

function bowl() {
  // Radius, height above the foot and texture row. Give the narrow return
  // under the lip its own strip and most of the space to the two long walls.
  const profile = [
    [0, .002, 255], [.039, .002, 250], [.041, 0, 248], [.045, 0, 245],
    [.048, .001, 241], [.05, .004, 237], [waterRadius, .021, 219],
    [.059, .045, 194], [.0605, .048, 191], [.063, .061, 178],
    [.0635, .064, 175], [.065, .0645, 173], [.066, .066, 170],
    [.066, .068, 167], [.065, .07, 164], [.063, .071, 161],
    [.061, .071, 158], [.0595, .07, 155], [.059, .068, 152],
    [.0585, .064, 148], [.048, .012, 97], [.0465, .009, 93],
    [.044, .007, 89], [.039, .006, 84], [0, .006, 66],
  ]
  const geo = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), cupSides)
  const { position, uv } = geo.attributes
  const point = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const row = i % profile.length
    uv.setY(i, 1 - profile[row][2] / 256)
    // Flatten six facets into a seat for the flared root of the handle.
    if (row !== 8 && row !== 9) continue
    point.fromBufferAttribute(position, i)
    if (point.dot(along) < profile[row][0] * .94) continue
    point.addScaledVector(along, socket - point.dot(along))
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geo.computeVertexNormals()
  // Join the normals at the texture seam.
  const normal = geo.attributes.normal
  for (let i = 0; i < profile.length; i++) {
    const end = i + cupSides * profile.length
    point.fromBufferAttribute(normal, i).add(new T.Vector3().fromBufferAttribute(normal, end)).normalize()
    normal.setXYZ(i, point.x, point.y, point.z)
    normal.setXYZ(end, point.x, point.y, point.z)
  }
  for (let i = 0; i < position.count; i += profile.length) {
    normal.setXYZ(i, 0, -1, 0)
    normal.setXYZ(i + profile.length - 1, 0, 1, 0)
  }
  return geo
}

function grip(outline: T.Shape) {
  // The ten-sided low graphics pail brings the inner edge closer.
  const slope = tier === 'low' ? .204 : .194
  const geo = new T.ExtrudeGeometry(outline, {
    depth: .005, bevelThickness: .001, bevelSize: .001, bevelSegments: 3, curveSegments: 16,
  })
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const length = position.getX(i), width = position.getY(i)
    const run = socket + .00115 + length
    // Keep the underside straight across the long triangles over the rim.
    const height = .053 + slope * length + position.getZ(i)
    position.setXYZ(i, run * along.x + width * across.x, height, run * along.z + width * across.z)
    uv.setXY(i, .025 + length * 5.5, 1 - (32 + width * 1400) / 256)
  }
  geo.computeVertexNormals()
  return geo
}

let blue: T.MeshStandardMaterial
function wornPlastic() {
  if (blue) return blue
  const map = canvasMap(512, 256, c => {
    const rand = random(881)
    const fade = c.createLinearGradient(0, 0, 0, 256)
    const bands: [number, string][] = [
      [0, '#346586'], [32, '#5084a4'], [64, '#346586'],
      [66, '#32617e'], [87, '#264d68'], [146, '#40789a'], [160, '#6799b4'],
      [173, '#305d79'], [189, '#437c9e'], [218, '#396f92'], [223, '#285978'], [256, '#244b65'],
    ]
    for (const [row, color] of bands) fade.addColorStop(row / 256, color)
    c.fillStyle = fade
    c.fillRect(0, 0, 512, 256)
    // Scrubbing follows the lip. Rub marks on the grip run along its length.
    for (let i = 0; i < 950; i++) {
      const x = rand() * 512
      const y = i < 310 ? 153 + rand() * 14 : i < 500 ? 15 + rand() * 34 : rand() * 256
      c.strokeStyle = i % 4 ? '#c5e5ed47' : '#17394952'
      c.lineWidth = .25 + rand() * .5
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 2, y - .6, x + 1 + rand() ** 4 * 14, y + (rand() - .5) * (i < 500 ? 3 : 9))
      c.stroke()
    }
  })
  // Wet plastic below the waterline and hand polish around the grip.
  const sheen = canvasMap(128, 256, c => {
    const gloss = c.createLinearGradient(0, 0, 0, 256)
    gloss.addColorStop(0, '#888888')
    gloss.addColorStop(.125, '#505050')
    gloss.addColorStop(.25, '#858585')
    gloss.addColorStop(.62, '#737373')
    gloss.addColorStop(.84, '#636363')
    gloss.addColorStop(.86, '#303030')
    gloss.addColorStop(1, '#303030')
    c.fillStyle = gloss
    c.fillRect(0, 0, 128, 256)
  })
  sheen.colorSpace = T.NoColorSpace
  blue = new T.MeshStandardMaterial({ map, roughnessMap: sheen, bumpMap: map, bumpScale: .00018 })
  return blue
}

// Pail centre at floor level, in metres.
export function waterDipper(g: T.Group, x: number, y: number, z: number, outline: T.Shape) {
  const cup = new T.Mesh(bowl(), wornPlastic())
  const handle = new T.Mesh(grip(outline), wornPlastic())
  cup.name = 'Water dipper'
  handle.name = 'Dipper grip'
  cup.position.set(x + .045, y + .223, z - .015)
  handle.position.copy(cup.position)
  g.add(cup, handle)
}
