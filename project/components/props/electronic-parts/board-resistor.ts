import * as T from 'three'
import { partFinishes } from '.'

// Axial parts on the radio board. The varnish and its bands share one skin.
const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: .54 })
const bands = ['#693425', '#241f19', '#ad3925', '#cf6528', '#c39835', '#386749', '#344a73', '#77746a']
const reach = 14

function body(code: number) {
  const rings = [[0, -6.6], [1.65, -6.52], [2.36, -6.1], [2.6, -5.45], [2.6, -4.85], [2.31, -4.1],
    [2.31, -3.25], [2.31, -2.25], [2.31, -1.4], [2.31, -.4], [2.31, .45], [2.31, 2.8], [2.31, 3.65],
    [2.31, 4.1], [2.6, 4.85], [2.6, 5.45], [2.36, 6.1], [1.65, 6.52], [0, 6.6]]
  const geo = new T.LatheGeometry(rings.map(p => new T.Vector2(...p)), 14).toNonIndexed()
  const colors = new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
  const base = new T.Color(code % 3 ? '#a7895e' : '#917950')
  const stripes = [0, 1, 2].map(i => new T.Color(bands[(code * (i + 3) + i) % 8]))
  stripes.push(new T.Color('#c39e50'))
  for (let i = 0; i < colors.count; i++) {
    const segment = Math.floor(i / 6) % (rings.length - 1)
    const c = stripes[[5, 7, 9, 11].indexOf(segment)] ?? base
    colors.setXYZ(i, c.r, c.g, c.b)
  }
  geo.setAttribute('color', colors)
  return geo.rotateZ(-Math.PI / 2)
}

// Millimetres within the assembly. The clipped ends below support the board.
export function boardResistor(parent: T.Group, x: number, top: number, z: number, yaw: number, code: number) {
  const g = new T.Group(), tin = partFinishes().tin
  g.position.set(x, top, z)
  g.scale.setScalar(.001)
  g.rotation.y = -yaw
  parent.add(g)
  const height = 3.35 + code % 5 * .13
  const part = new T.Mesh(body(code), enamel)
  part.position.y = height
  g.add(part)
  const pads: [number, number][] = []
  for (const s of [-1, 1]) {
    const at = (along: number, up: number) => new T.Vector3(s * along, up, 0)
    const bend = new T.CatmullRomCurve3([at(6.63, height), at(11.9, height), at(13.4, height - .39),
      at(reach, height - 1.6), at(reach, 1.3), at(reach, .95)])
    g.add(new T.Mesh(new T.TubeGeometry(bend, 12, .36, 8), tin))
    const joint = (profile: number[][]) => {
      const bead = new T.Mesh(new T.LatheGeometry(profile.map(p => new T.Vector2(...p)), 12), tin)
      bead.position.x = s * reach
      g.add(bead)
    }
    joint([[1.31, .04], [1.19, .21], [.68, .43], [.43, .81], [.36, .91]])
    joint([[0, -3.18], [.36, -3.18], [.36, -2.65], [.6, -2.21], [1.28, -1.8], [1.33, -1.64]])
    pads.push([x + s * reach * .001 * Math.cos(yaw), z + s * reach * .001 * Math.sin(yaw)])
  }
  return pads
}
