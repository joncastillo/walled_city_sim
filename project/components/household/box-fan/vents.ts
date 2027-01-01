import * as T from 'three'

const duct = new T.MeshStandardMaterial({ color: '#34342c', roughness: .7, metalness: .25 })

// Use the bore of the pressing itself as the liner. Replace only the two
// straight flank panels, keeping the rolled corners and both bevels.
export function ventedShell(g: T.Group, geo: T.BufferGeometry, size: number, mouth: number, finish: T.Material) {
  const p = geo.attributes.position
  const shell: number[] = [], bore: number[] = []
  const panel = new T.Box3()
  for (let i = 0; i < p.count; i += 3) {
    const corners = [i, i + 1, i + 2]
    if (corners.every(k => Math.abs(Math.abs(p.getX(k)) - size / 2) < .000001 && Math.sign(p.getX(k)) === Math.sign(p.getX(i)))) {
      for (const k of corners) panel.expandByPoint(new T.Vector3().fromBufferAttribute(p, k))
    } else if (corners.every(k => Math.abs(Math.hypot(p.getX(k), p.getY(k) - size / 2) - mouth) < .000001)) {
      bore.push(...corners)
    } else shell.push(...corners)
  }
  geo.clearGroups()
  geo.setIndex(bore)
  const lining = geo.toNonIndexed()
  geo.setIndex(shell)
  g.add(new T.Mesh(geo, finish), new T.Mesh(lining, duct))
  for (const side of [-1, 1]) flank(g, panel, side, size, finish)
}

// Draw each side in the local XY plane. Press the upper edge out into a
// rain lip and fold the lower edge back into a dark, recessed throat.
function flank(g: T.Group, panel: T.Box3, side: number, size: number, finish: T.Material) {
  const { min, max } = panel
  const face = new T.Shape()
  face.moveTo(min.z, min.y)
  face.lineTo(max.z, min.y)
  face.lineTo(max.z, max.y)
  face.lineTo(min.z, max.y)
  face.closePath()
  const lips: number[] = [], backs: number[] = []
  for (let i = 0; i < 9; i++) {
    const y = size * (.3 + i * .048)
    function outline(width: number, height: number, top: number, bottom: number) {
      const points: T.Vector3[] = []
      for (const end of [1, -1]) for (let j = 0; j <= 8; j++) {
        const angle = Math.PI * (j / 8 - .5)
        const dy = end * Math.sin(angle)
        points.push(new T.Vector3(side * .004 + end * (width + height * Math.cos(angle)),
          y + height * dy, T.MathUtils.lerp(bottom, top, .5 + .5 * dy)))
      }
      return points
    }
    const outer = outline(.038, .0068, 0, 0)
    const ridge = outline(.037, .0037, .0028, -.0003)
    const edge = outline(.037, .003, .0026, -.0009)
    const inner = outline(.037, .003, -.008, -.008)
    face.holes.push(new T.Path(outer.map(v => new T.Vector2(v.x, v.y))))
    function join(a: T.Vector3[], b: T.Vector3[], target: number[]) {
      for (let k = 0; k < a.length; k++) {
        const n = (k + 1) % a.length
        for (const v of [a[k], a[n], b[n], a[k], b[n], b[k]]) target.push(v.x, v.y, v.z)
      }
    }
    join(outer, ridge, lips)
    join(ridge, edge, lips)
    join(edge, inner, backs)
    for (let k = 1; k < inner.length - 1; k++) {
      for (const v of [inner[0], inner[k], inner[k + 1]]) backs.push(v.x, v.y, v.z)
    }
  }
  function mount(shape: T.BufferGeometry, material: T.Material) {
    const p = shape.attributes.position
    const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    for (let k = 0; k < p.count; k++) uv.setXY(k, .5 - side * p.getX(k) / size, p.getY(k) / size)
    shape.setAttribute('uv', uv)
    shape.computeVertexNormals()
    shape.rotateY(side * Math.PI / 2)
    shape.translate(side * max.x, 0, 0)
    g.add(new T.Mesh(shape, material))
  }
  mount(new T.ShapeGeometry(face), finish)
  mount(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lips, 3)), finish)
  mount(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(backs, 3)), duct)
}
