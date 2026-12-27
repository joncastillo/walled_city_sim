import * as T from 'three'

// One soft-cornered packet, 55 x 88 x 22 mm, shared by every packet in every case.
// The front and back carry the whole print. The sides, top and foot take a narrow strip from its margin,
// so they show the packet's own ground colour instead of a squeezed copy of the label.
const size = new T.Vector3(.055, .088, .022), bevel = .0022
export const packGeometry = softPacket()

function softPacket() {
  const g = new T.BoxGeometry(size.x, size.y, size.z, 3, 3, 3)
  const { position, normal, uv } = g.attributes
  const inner = size.clone().multiplyScalar(.5).subScalar(bevel)
  const point = new T.Vector3(), core = new T.Vector3(), out = new T.Vector3()
  // Box grid lines lie at thirds. Move the inner two out to where the rounding starts.
  const spread = (value: number, length: number) =>
    Math.abs(value) > length / 4 ? value : Math.sign(value) * (length / 2 - bevel)
  for (let i = 0; i < position.count; i++) {
    const face = [normal.getX(i), normal.getY(i), normal.getZ(i)].findIndex(v => Math.abs(v) > .5)
    point.fromBufferAttribute(position, i)
    point.set(spread(point.x, size.x), spread(point.y, size.y), spread(point.z, size.z))
    core.copy(point).clamp(inner.clone().negate(), inner)
    out.subVectors(point, core).normalize()
    point.copy(core).addScaledVector(out, bevel)
    position.setXYZ(i, point.x, point.y, point.z)
    normal.setXYZ(i, out.x, out.y, out.z)
    // Keep the print at true scale where the grid lines have moved.
    const spans = [[size.z, size.y], [size.x, size.z], [size.x, size.y]][face]
    let u = spread((uv.getX(i) - .5) * spans[0], spans[0]) / spans[0] + .5
    let v = spread((uv.getY(i) - .5) * spans[1], spans[1]) / spans[1] + .5
    if (face === 0) u = .02 + u * .05
    if (face === 1) v = .02 + v * .05
    uv.setXY(i, u, v)
  }
  return g
}

// The gilt tear strip of the cellophane wrap, just proud of the front.
const strip = new T.PlaneGeometry(size.x - bevel * 2, .0016)
let gilt: T.Material | undefined
export function packet(material: T.Material) {
  const pack = new T.Mesh(packGeometry, material)
  gilt ??= new T.MeshStandardMaterial({ color: '#c6a75a', roughness: .3, metalness: .6 })
  const tape = new T.Mesh(strip, gilt)
  tape.position.set(0, .029, size.z / 2 + .0003)
  pack.add(tape)
  return pack
}
