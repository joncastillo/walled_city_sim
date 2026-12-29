import * as T from 'three'

// A folded ridge and uneven edges catch light on the scraps caught by the feet.
function scrap(leaf: boolean, r: () => number) {
  const points: number[] = [], uv: number[] = [], faces: number[] = []
  const length = .026 + .024 * r(), width = .009 + .013 * r()
  for (let i = 0; i <= 4; i++) {
    const t = i / 4, curl = (t - .5) ** 2 * (.01 + .022 * r())
    const span = width * (leaf ? .06 + .94 * Math.sin(t * Math.PI) : .85 + .15 * r())
    for (let j = -1; j <= 1; j++) {
      points.push(length * (t - .5) + .003 * r(), curl + (j ? .001 * r() : .003), j * span / 2 + .002 * t)
      uv.push(t, (j + 1) / 2)
      const k = i * 3 + j + 1
      if (i && j > -1) faces.push(k - 4, k - 3, k, k - 4, k, k - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

export function litter(g: T.Group, x: number, ground: number, z: number, palette: T.Material[], r: () => number) {
  // Separate pockets outside the grout, leaving some feet swept clear.
  for (const side of [-1, 1]) for (const row of [-1, 1]) {
    if (r() < .45) continue
    const end = r() < .25, tone = Math.floor(r() * 4)
    const shape = end ? new T.CylinderGeometry(.004, .004, .019 + r() * .014, 8).rotateZ(Math.PI / 2)
      : scrap(tone === 1 || tone === 3, r)
    const mesh = new T.Mesh(shape, palette[end ? 4 : tone])
    mesh.position.set(x + side * (.13 + .045 * r()), ground + (end ? .0045 : .0005), z + row * (.035 + r() * .012))
    mesh.rotation.y = r() * Math.PI
    g.add(mesh)
  }
}
