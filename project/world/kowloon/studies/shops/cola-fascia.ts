import * as T from 'three'

// P03 study, metres. The two red panels share a vertical arris at the origin.
export const cornerAngle = .54
const slope = Math.tan(cornerAngle / 2)
export const fixingColumns = [.035, .5, .965]
export const fixingRows = [.07, .93]

// Fold the case back from the face. At the turn, cut both rear edges on the
// angle bisector, leaving a millimetre either side for the joint.
export function fasciaPanel(
  parent: T.Object3D, width: number, height: number, depth: number,
  paint: T.Material, metal: T.Material, joint: 'left' | 'right' | 'none',
) {
  const half = width / 2, top = height / 2
  const positions: number[] = [], uv: number[] = []
  function ring(inset: number, z: number) {
    const trim = Math.max(0, -z) * slope
    const left = -half + inset + (joint === 'left' ? trim : 0)
    const right = half - inset - (joint === 'right' ? trim : 0)
    const y = top - inset
    return [[left, -y, z], [right, -y, z], [right, y, z], [left, y, z]]
  }
  function quad(a: number[], b: number[], c: number[], d: number[]) {
    for (const p of [a, b, c, a, c, d]) {
      positions.push(...p)
      uv.push(.5 + p[0] / width + p[2], .5 + p[1] / height + p[2])
    }
  }
  let prev = ring(0, -depth)
  quad(prev[3], prev[2], prev[1], prev[0])
  // Rounded outer fold, retaining lip and dark rebate around the print.
  for (const [inset, z] of [[0, 0], [.002, .005], [.005, .007], [.021, .007], [.024, .004], [.024, 0]]) {
    const next = ring(inset, z)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(prev[i], prev[j], next[j], next[i])
    }
    prev = next
  }
  const shell = new T.BufferGeometry()
  shell.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shell.computeVertexNormals()
  parent.add(new T.Mesh(shell, metal))

  const w = width - .048, h = height - .048
  parent.add(new T.Mesh(new T.PlaneGeometry(w, h), paint))
  // Shallow screw heads centred on the existing rust trails.
  const head = new T.SphereGeometry(.006, 10, 6)
  const steel = new T.MeshStandardMaterial({ color: '#837463', metalness: .62, roughness: .48 })
  for (const u of fixingColumns) for (const v of fixingRows) {
    const screw = new T.Mesh(head, steel)
    screw.scale.z = .38
    screw.position.set((u - .5) * w, (.5 - v) * h, .0025)
    parent.add(screw)
  }
}
