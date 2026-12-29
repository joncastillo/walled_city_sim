import * as T from 'three'

// Metres from the rail centre. The branch faces -z and meets the bib tail 44 mm out.
type Profile = [number, number][]

function casting(profile: Profile, start = 0) {
  return new T.LatheGeometry(profile.map(([r, length]) => new T.Vector2(r, length)), 24, start)
}

// Leave six facets open on the front. The branch starts on those exact edges.
function barrel() {
  const lip: Profile = [[.028, -.05], [.0345, -.049], [.037, -.045], [.037, -.038], [.0315, -.033]]
  const profile: Profile = [...lip]
  for (let i = -3; i <= 3; i++) profile.push([.0305, i * .0072])
  for (const [r, x] of lip.reverse()) profile.push([r, -x])
  const run = casting(profile).rotateZ(-Math.PI / 2)
  const faces = []
  const vertex = (angle: number, row: number) => angle * profile.length + row
  for (let angle = 0; angle < 24; angle++) {
    for (let row = 0; row < profile.length - 1; row++) {
      if (angle >= 9 && angle < 15 && row >= lip.length && row < lip.length + 6) continue
      const a = vertex(angle, row), b = vertex(angle + 1, row)
      faces.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  run.setIndex(faces)
  const rim = []
  for (let i = 0; i < 6; i++) rim.push(vertex(15, 5 + i))
  for (let i = 0; i < 6; i++) rim.push(vertex(15 - i, 11))
  for (let i = 0; i < 6; i++) rim.push(vertex(9, 11 - i))
  for (let i = 0; i < 6; i++) rim.push(vertex(9 + i, 5))
  return { run, rim }
}

function outlet(run: T.BufferGeometry, rim: number[]) {
  const profile: Profile = [
    [.024, .02], [.023, .031], [.023, .032], [.0265, .0335], [.0265, .037],
    [.023, .0385], [.018, .0385], [.016, .039],
  ]
  const socket = casting(profile, -Math.PI / 4).rotateX(-Math.PI / 2)
  const p = socket.attributes.position, source = run.attributes.position
  for (let i = 0; i <= 24; i++) {
    const first = i * profile.length, edge = rim[i % 24]
    p.setXYZ(first, source.getX(edge), source.getY(edge), source.getZ(edge))
    // Six wrench flats, with a narrow bevel left on each corner.
    const angle = (i % 4 - 2) * Math.PI / 12
    const scale = i % 4 ? Math.cos(Math.PI / 6) / Math.cos(angle) : .975
    for (const j of [first + 3, first + 4]) p.setXYZ(j, p.getX(j) * scale, p.getY(j) * scale, p.getZ(j))
  }
  socket.computeVertexNormals()
  for (let i = 0; i <= 24; i++) {
    const n = run.attributes.normal, edge = rim[i % 24]
    socket.attributes.normal.setXYZ(i * profile.length, n.getX(edge), n.getY(edge), n.getZ(edge))
  }
  return socket
}

// Advance the crest by one pitch per revolution. Both ends finish on a plain land.
function tail() {
  const pitch = .0016
  const profile: Profile = [[.016, .039]]
  for (let i = 0; i < 2; i++) {
    const z = .0391 + i * pitch
    profile.push([.016, z], [.0172, z + .0007], [.0172, z + .0009])
  }
  profile.push([.016, .0391 + 2 * pitch], [.016, .04395], [.017, .044])
  const thread = casting(profile).rotateX(-Math.PI / 2)
  const p = thread.attributes.position
  for (let i = 0; i <= 24; i++) {
    for (let j = 1; j < profile.length - 2; j++) {
      const k = i * profile.length + j
      const z = profile[j][1] + pitch * i / 24
      // Fade out the incomplete turns at the two ends of the helix.
      const fade = j <= 3 ? Math.min(i / 5, 1) : Math.min((24 - i) / 5, 1)
      const radius = T.MathUtils.lerp(.016, profile[j][0], fade)
      const angle = i * Math.PI / 12
      p.setXYZ(k, radius * Math.sin(angle), radius * Math.cos(angle), -z)
    }
  }
  thread.computeVertexNormals()
  return thread
}

export function standpipeTee(g: T.Group, x: number, zinc: T.Material, thread: T.Material) {
  const { run, rim } = barrel()
  for (const [shape, material] of [[run, zinc], [outlet(run, rim), zinc], [tail(), thread]] as const) {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, .765, -.26)
    g.add(mesh)
  }
}
