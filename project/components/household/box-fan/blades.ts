import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const bead = new T.MeshStandardMaterial({ color: '#d0d4cc', roughness: .3, metalness: .45 })

let skin: T.MeshStandardMaterial | undefined
// Pale painted aluminium, so the blades still read in a dim corner: dust on the leading edge, grease by the hub.
function bladeSkin() {
  return skin ??= new T.MeshStandardMaterial({ roughness: .46, metalness: .14, map: canvasMap(256, 256, c => {
    const r = random(631)
    c.fillStyle = '#bed2cf'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .5 ? 'rgba(255,255,245,.1)' : 'rgba(46,44,32,.1)'
      c.fillRect(r() * 256, r() * 256, 2, 2)
    }
    // The rotor turns clockwise. The lower edge of each unturned blade leads.
    const dirt = c.createLinearGradient(0, 218, 0, 256)
    dirt.addColorStop(0, 'rgba(72,58,32,0)')
    dirt.addColorStop(.8, 'rgba(72,58,32,.38)')
    dirt.addColorStop(1, 'rgba(72,58,32,.68)')
    c.fillStyle = dirt
    c.fillRect(0, 218, 256, 38)
    for (let i = 0; i < 700; i++) {
      // The dust clings in a fuzzy band where the edge cuts the air.
      c.fillStyle = `rgba(92,78,54,${.12 + r() * .3})`
      c.fillRect(r() * 256, 253 - r() ** 2 * 34, 2 + r() * 4, 1 + r() * 3)
    }
    const hub = c.createLinearGradient(0, 0, 110, 0)
    hub.addColorStop(0, 'rgba(66,48,24,.55)')
    hub.addColorStop(1, 'rgba(66,48,24,0)')
    c.fillStyle = hub
    c.fillRect(0, 0, 110, 256)
  }) })
}

// Each row follows the chord of a pressed blade. Keep the root on the hub
// and pull the tip corners back inside the swept circle.
function bladeParts(length: number) {
  const rows = 16, cols = 12, stride = cols + 1
  const at: number[] = [], uv: number[] = [], faces: number[] = [], rim: number[] = []
  const back = (rows + 1) * stride
  for (const side of [1, -1]) {
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      const spread = .42 + .09 * Math.sin(Math.PI * u)
      const sweep = .065 * u
      for (let j = 0; j <= cols; j++) {
        const v = 2 * j / cols - 1
        const r = length * (.1455 + u * (.8545 - .11 * v ** 4))
        const angle = sweep + spread * v
        const pitch = (.49 - .25 * u) * v
        const crown = .095 * (1 - v * v)
        const z = r * spread * (pitch + crown)
        at.push(r * Math.cos(angle), r * Math.sin(angle), z + side * .00065)
        uv.push(.01 + .98 * u, .5 + .49 * v)
        if (i === rows || j === cols) continue
        const a = i * stride + j, b = a + stride
        if (side > 0) faces.push(a, b, b + 1, a, b + 1, a + 1)
        else faces.push(back + a, back + b + 1, back + b, back + a, back + a + 1, back + b + 1)
      }
    }
  }
  // Join the two skins with a bright cut edge. Separate normals keep the
  // narrow edge highlight from spreading across the painted face.
  function join(a: number, b: number) {
    rim.push(a, a + back, b + back, a, b + back, b)
  }
  for (let i = 0; i < rows; i++) {
    join(i * stride, (i + 1) * stride)
    join((i + 1) * stride + cols, i * stride + cols)
  }
  for (let j = 0; j < cols; j++) {
    join(rows * stride + j, rows * stride + j + 1)
    join(j + 1, j)
  }
  function surface(indices: number[]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }
  return { sheet: surface(faces), edge: surface(rim) }
}

export function blades(rotor: T.Group, length: number) {
  const { sheet, edge } = bladeParts(length)
  for (let i = 0; i < 4; i++) for (const [shape, finish] of [[sheet, bladeSkin()], [edge, bead]] as const) {
    const m = new T.Mesh(shape, finish)
    m.rotation.z = i * Math.PI / 2 + .4
    m.position.z = .014
    rotor.add(m)
  }
}
