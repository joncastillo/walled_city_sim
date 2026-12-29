import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { map, mesh } from './lane-goods-kit'

// Open sheets in metres. A foil twist pinches in twice and fans out at the torn ends.
function creasedSheet(foil: boolean, r: () => number) {
  const columns = foil ? 10 : 7, rows = 8
  const sheet = new T.PlaneGeometry(1, 1, columns, rows)
  const p = sheet.attributes.position
  const curl = .7 + r() * .8, phase = r() * 6
  const neck = [1, .62, .16, .55, .9, 1, .84, .46, .15, .59, .94]
  const folds = Array.from({ length: rows + 1 }, () => r() * .006)
  for (let i = 0; i < p.count; i++) {
    const col = i % (columns + 1), row = Math.floor(i / (columns + 1))
    const u = 2 * col / columns - 1, v = 2 * row / rows - 1
    const end = Math.abs(u) ** 4
    const x = u * (foil ? .022 : .035) + end * (r() - .5) * .003
    if (foil) {
      const angle = v * (2.5 - end) + u * 1.8 + phase
      const radius = neck[col] * (.007 + .003 * (row % 2) + r() * .001)
      p.setXYZ(i, x, .007 * end + radius * Math.cos(angle), radius * Math.sin(angle))
    } else {
      const angle = v * curl + .48 * u
      const ridge = Math.max(0, 1 - Math.abs(u + .4 * v) * 3)
      const lift = .013 * ridge + folds[row] + end * (.006 + .005 * Math.cos(phase + v * 3))
      p.setXYZ(i, x, lift + .021 * (1 - Math.cos(angle)), .022 * Math.sin(v * 1.25 + .15 * u))
    }
  }
  sheet.computeVertexNormals()
  sheet.computeBoundingBox()
  sheet.translate(0, -sheet.boundingBox!.min.y, 0)
  return sheet
}

function wrapperFinish(foil: boolean) {
  const print = map(128, 128, (c, r) => {
    c.fillStyle = '#f2ebdc'
    c.fillRect(0, 0, 128, 128)
    for (const x of [7, 104]) {
      c.fillStyle = foil ? '#dab678' : '#a45546'
      c.fillRect(x, 0, 17, 128)
      c.fillStyle = '#fff6dc'
      c.fillRect(x + 4, 0, 2, 128)
    }
    for (let i = 0; i < 850; i++) {
      c.fillStyle = r() < .5 ? '#57402f33' : '#ffffff70'
      c.fillRect(r() * 128, r() * 128, 1 + r() ** 5 * 10, 1)
    }
  }, foil ? 88 : 87)
  return new T.MeshStandardMaterial({
    map: print, bumpMap: print, bumpScale: .08, side: T.DoubleSide,
    vertexColors: true, flatShading: true, roughness: foil ? .29 : .66, metalness: foil ? .52 : 0,
  })
}

// Leave the case, basin, lid and cassette ribbon clear. Radii enclose each folded sheet at any yaw.
export function radioWrappers(g: T.Group) {
  const r = random(212)
  const occupied = [[-.233, -.01, .125], [-.15, .187, .061], [.21, .164, .061]]
  for (const foil of [false, true]) {
    const material = wrapperFinish(foil)
    const tints = foil ? ['#b9a4c8', '#e8e4dc', '#c04a30', '#c8a040', '#7a5a8a'] : ['#ffffff', '#e8d4ee', '#f4e4c8']
    const shapes = Array.from({ length: 5 }, () => creasedSheet(foil, r))
    for (let i = 0; i < (foil ? 600 : 140); i++) {
      const scale = .55 + .45 * r(), radius = scale * (foil ? .027 : .044)
      const x = r() * .72 - .37, z = r() * .53 - .27
      if (x - radius < -.37 || x + radius > .35 || z - radius < -.27 || z + radius > .26) continue
      if (x + radius > -.11 && x - radius < .30 && z - radius < .091 && z + radius > -.025) continue
      if (x + radius > -.115 && x - radius < .195 && z + radius > -.24 && z - radius < -.025) continue
      if (x + radius > .08 && z + radius > .18) continue
      if (occupied.some(([a, b, size]) => Math.hypot(x - a, z - b) < radius + size + .001)) continue
      occupied.push([x, z, radius])
      const shape = shapes[i % shapes.length].clone()
      const tint = new T.Color(tints[Math.floor(r() * tints.length)])
      const colors = []
      const p = shape.attributes.position
      for (let j = 0; j < p.count; j++) {
        const shade = Math.min(1, .64 + p.getY(j) * 22)
        colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
      }
      shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      const scrap = mesh(g, shape, material, x, .0006, z)
      scrap.rotation.y = r() * Math.PI * 2
      scrap.scale.setScalar(scale)
    }
  }
}
