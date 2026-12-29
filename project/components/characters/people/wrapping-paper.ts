import * as T from 'three'

const { smoothstep } = T.MathUtils

// One continuous sheet. Roll the middle over the sweet first, then
// draw in each neck and twist the free end around the length of the roll.
export function wrappingPaper() {
  const open: number[] = [], roll: number[] = [], left: number[] = [], right: number[] = []
  const colour: number[] = [], triangles: number[] = []
  const columns = 30, rows = 32
  const pale = new T.Color('#f5d6da'), ink = new T.Color('#bb4972')
  for (let row = 0; row <= rows; row++) {
    const z = (row / rows - .5) * .064, d = Math.abs(z)
    const shoulder = smoothstep(d, .011, .02), fan = smoothstep(d, .021, .032)
    const radius = .0116 - .0088 * shoulder + .007 * fan
    for (let i = 0; i <= columns; i++) {
      const a = (i / columns - .5) * 6.65, ripple = Math.cos(7 * a + 87 * z)
      const seam = .0004 * (i / columns - .5)
      const end = Math.sign(z) * fan * (.0017 * Math.sin(3 * a) + .0007 * ripple)
      const x = a * .0113, y = -.0106 + .00026 * ripple + .00048 * a * a
      open.push(x, y, z)
      const full = .0114 + .00044 * ripple + seam
      const u = Math.sin(a) * full, v = -Math.cos(a) * full
      roll.push(u - x, v - y, end)
      const r = radius * (1 + (.041 + .36 * shoulder) * ripple) + seam
      const turn = a + Math.sign(z) * 2.54 * smoothstep(d, .012, .028)
      const pinch = z < 0 ? left : right
      pinch.push(r * Math.sin(turn) - u, -r * Math.cos(turn) - v, 0)
      const still = z < 0 ? right : left
      still.push(0, 0, 0)
      const dye = d > .027 && d < .031 || d < .006 && Math.cos(a * 5 + z * 304) > .24
      const tint = (dye ? ink : pale).clone().multiplyScalar(.89 + .13 * ripple)
      colour.push(tint.r, tint.g, tint.b)
      if (!i || !row) continue
      const h = row * (columns + 1) + i, k = h - columns - 1
      triangles.push(k - 1, k, h, k - 1, h, h - 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setIndex(triangles)
  const points = new T.Float32BufferAttribute(open, 3)
  geometry.setAttribute('position', points)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geometry.computeVertexNormals()
  const rest = geometry.getAttribute('normal').clone()
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [roll, left, right].map(values => new T.Float32BufferAttribute(values, 3))
  // Fold the normals too, or the twisted paper still catches light like a flat sheet.
  const normals: T.BufferAttribute[] = []
  for (const values of [roll, left, right]) {
    const bent = open.map((p, i) => p + roll[i] + (values === roll ? 0 : values[i]))
    geometry.setAttribute('position', new T.Float32BufferAttribute(bent, 3))
    geometry.computeVertexNormals()
    const n = geometry.getAttribute('normal').clone() as T.BufferAttribute
    for (let i = 0; i < n.array.length; i++) n.array[i] -= rest.array[i] + (normals[0]?.array[i] ?? 0)
    normals.push(n)
  }
  geometry.morphAttributes.normal = normals
  geometry.setAttribute('position', points)
  geometry.setAttribute('normal', rest)
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .54, side: T.DoubleSide }))
  sheet.name = 'candy paper'
  return sheet
}

// Leave a lip under the loose sheet for the thumb. The cut edges
// catch a little light where the papers are not quite square.
export function paperStack() {
  const layers = 26, width = .072, depth = .059, height = .0008
  const stock = new T.InstancedMesh(new T.BoxGeometry(width, height, depth),
    new T.MeshStandardMaterial({ roughness: .76 }), layers)
  stock.name = 'paper stack'
  const pose = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < layers; i++) {
    pose.position.set(.0011 * Math.cos(5 * i), (i + .5) * height, .00074 * Math.sin(2 * i))
    pose.rotation.y = .021 * Math.sin(i * 1.2)
    pose.updateMatrix()
    stock.setMatrixAt(i, pose.matrix)
    stock.setColorAt(i, tint.set('#efcacc').multiplyScalar(.96 + .105 * Math.cos(2 * i)))
  }
  return stock
}

// The previous pieces roll a little further towards the open carton as
// the new one nudges them. The last one goes under the heap inside it.
export function finishedSweets(paper: T.Mesh, landing: T.Vector3) {
  const source = paper.geometry, folded = new T.BufferGeometry()
  const p = source.attributes.position.clone()
  for (const bend of source.morphAttributes.position!)
    for (let i = 0; i < p.array.length; i++) p.array[i] += bend.array[i]
  folded.setAttribute('position', p)
  folded.setAttribute('color', source.attributes.color)
  folded.setIndex(source.index)
  folded.computeVertexNormals()
  // Position relative to the landing point, then turn about the vertical.
  const loose = [
    [-.018, 0, -.067, .73], [.024, 0, -.075, 1.47], [.076, 0, -.061, .32],
    [.045, 0, .056, 1.39], [.098, 0, .049, .64], [.131, 0, .064, -.14],
  ]
  const count = 9, step = .029
  const stack = new T.InstancedMesh(folded, paper.material, count + loose.length)
  stack.name = 'wrapped sweets'
  const pose = new T.Object3D()
  for (const [i, [x, y, z, yaw]] of loose.entries()) {
    pose.position.set(x, y, z).add(landing)
    pose.rotation.set(0, yaw, .23 + i * 1.17)
    pose.updateMatrix()
    stack.setMatrixAt(count + i, pose.matrix)
  }
  let last = -1
  function roll(t: number, moving: T.Mesh) {
    // The moving piece reaches the first slot. Make it the first instance
    // there, with exactly the same position, rotation and fold.
    const phase = t < 1 ? t : 0
    if (last === 0 && phase === 0) return
    last = phase
    for (let i = 0; i <= count; i++) {
      const at = i + phase
      const rise = .009 * smoothstep(at, 5.5, 6.6)
      const skew = -.037 * smoothstep(at, 1, 8)
      pose.position.set(at * step, rise, skew).add(landing)
      pose.rotation.set(0, .12 * Math.sin(at * 1.8), .23 - at * step / .013)
      if (!i) {
        if (phase) {
          moving.position.copy(pose.position)
          moving.quaternion.copy(pose.quaternion)
        }
      } else {
        pose.updateMatrix()
        stack.setMatrixAt(i - 1, pose.matrix)
      }
    }
    stack.instanceMatrix.needsUpdate = true
  }
  roll(0, paper)
  return { stack, roll }
}
