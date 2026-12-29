import { canvasMap, random, T } from './kit'
import { ngJambFace } from './ng-signs'

// P14. Keep the brushwork flat. Only the exposed timber and the moulding
// turn back towards the wall. The section and wear are estimates in metres.
const width = .27
const faceZ = .0455

// One continuous section around the face, with mitres at the corners.
// Each row gives the outset from the lettering, depth and paint tint.
const section = [
  [0, faceZ, .52],
  [.0015, .051, .68],
  [.004, .054, .95],
  [.008, .055, 1],
  [.011, .053, .84],
  [.012, .047, .58],
  [.015, .043, .9],
  [.015, .004, .72],
  [.012, .001, .45],
]

function surround(height: number) {
  const points: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (let side = 0; side < 4; side++) {
    const vertical = side % 2 === 1
    let across = 0
    for (let i = 0; i < section.length; i++) {
      const [out, z, tint] = section[i]
      if (i) across += Math.hypot(out - section[i - 1][0], z - section[i - 1][1])
      const start = points.length / 3
      for (const corner of [side, (side + 1) % 4]) {
        const [sx, sy] = corners[corner]
        const x = sx * (width / 2 + out), y = sy * (height / 2 + out)
        points.push(x, y, z)
        uv.push(across / .08, .5 + (vertical ? y : x) / (height + .04))
        const shade = tint * (vertical || sy > 0 ? 1 : .64)
        colors.push(shade, shade, shade)
      }
      if (i) indices.push(start - 2, start, start + 1, start - 2, start + 1, start - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function edgePaint() {
  const r = random(79)
  const map = canvasMap(64, 1024, c => {
    c.fillStyle = '#61594b'
    c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 2 ? '#251c1540' : '#c6ac832b'
      c.fillRect(r() * 64, r() * 1024, .5 + r(), 4 + r() ** 3 * 110)
    }
    // Paint breaks first on the projecting bead and at the wet foot.
    for (let i = 0; i < 220; i++) {
      const x = 10 + (r() - .5) * 15, y = 1024 * (1 - r() ** 2)
      c.fillStyle = r() < .6 ? '#b29168' : '#392a21'
      c.beginPath()
      c.ellipse(x, y, .4 + r() * 1.5, 1 + r() ** 3 * 8, .3 * r(), 0, 2 * Math.PI)
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .73, bumpMap: map, bumpScale: .18 })
}

export function jambBoard(height: number) {
  const board = new T.Group()
  const screws: [number, number][] = []
  for (const x of [-.108, .108]) {
    for (const row of [1, .34, -.34, -1]) screws.push([x, row * (height / 2 - .032)])
  }
  const map = ngJambFace(width, height, screws)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const paint = new T.MeshStandardMaterial({ map, roughness: .77 })
  const face = new T.Mesh(new T.PlaneGeometry(width, height), paint)
  face.position.z = faceZ
  board.add(face, new T.Mesh(surround(height), edgePaint()))

  // Screw heads sit just proud of the paint. Cut the slot between
  // two halves of the crown, leaving the darker iron underneath visible.
  const base = new T.CylinderGeometry(.0058, .0064, .0016, 20).rotateX(Math.PI / 2)
  const iron = new T.MeshStandardMaterial({ color: '#33251d', roughness: .75 })
  const cap = new T.Shape()
  cap.absarc(0, 0, .0057, .14, Math.PI - .14, false)
  cap.closePath()
  const crown = new T.ExtrudeGeometry(cap, { depth: .001, bevelSize: .0004, bevelThickness: .0005, bevelSegments: 2 })
  const worn = new T.MeshStandardMaterial({ color: '#91755a', metalness: .65, roughness: .46 })
  const r = random(80)
  for (const [x, y] of screws) {
    const head = new T.Mesh(base, iron)
    head.position.set(x, y, faceZ + .0009)
    board.add(head)
    const angle = r() * Math.PI
    for (const turn of [0, Math.PI]) {
      const half = new T.Mesh(crown, worn)
      half.position.set(x, y, faceZ + .0023)
      half.rotation.z = angle + turn
      board.add(half)
    }
  }
  return board
}
