import { T, canvasMap, random } from './kit'

// One sheet round the 700 x 600 mm chest. Start at the back, behind the shop counter.
function chest() {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]]
  // Half width, corner radius and height in mm. Roll the steel in under the gasket.
  const profile = [
    [340, 22, 40], [346, 28, 42], [349, 31, 46], [350, 32, 51],
    [350, 32, 808], [349, 31, 813], [345, 27, 817], [340, 22, 818],
    [311, 16, 818], [305, 10, 813], [305, 10, 749], [300, 5, 744],
  ]
  const stride = 4 * 9 + 2
  for (const [j, [w, radius, y]] of profile.entries()) {
    const ring = [[0, 50 - w]]
    for (const [k, [sx, sz]] of corners.entries()) for (let i = 0; i <= 8; i++) {
      const a = -(1 + k + i / 8) * Math.PI / 2
      ring.push([sx * (w - radius) + radius * Math.cos(a), sz * (w - 50 - radius) + radius * Math.sin(a)])
    }
    ring.push(ring[0])
    const lengths = [0]
    for (let i = 1; i < stride; i++) {
      lengths.push(lengths[i - 1] + Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1]))
    }
    for (const [i, [x, z]] of ring.entries()) {
      positions.push(x / 1000, y / 1000, z / 1000)
      uv.push(lengths[i] / lengths[stride - 1], (y - 40) / 778)
      const d = j * stride + i, b = d - stride
      if (j && i) indices.push(b - 1, b, d - 1, b, d, d - 1)
    }
  }
  // Separate rim vertices keep the bottom and well floor flat.
  for (const top of [false, true]) {
    const start = top ? (profile.length - 1) * stride : 0
    const centre = positions.length / 3
    positions.push(0, top ? .744 : .04, 0)
    uv.push(.5, .5)
    for (let i = 0; i < stride; i++) {
      const p = (start + i) * 3
      positions.push(positions[p], positions[p + 1], positions[p + 2])
      uv.push(.5 + positions[p], .5 + positions[p + 2])
      const a = centre + i
      if (i) indices.push(centre, top ? a : a + 1, top ? a + 1 : a)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function cabinet() {
  // Paint matching colour and roughness. Bare chips scatter more light than intact enamel.
  function sheet(rough: boolean) {
    const r = random(91)
    return canvasMap(1536, 512, c => {
      const shade = c.createLinearGradient(0, 0, 0, 512)
      shade.addColorStop(0, rough ? '#999' : '#8e8974')
      shade.addColorStop(.09, rough ? '#666' : '#c6c3b1')
      shade.addColorStop(.78, rough ? '#777' : '#b9b7a6')
      shade.addColorStop(1, rough ? '#ccc' : '#655641')
      c.fillStyle = shade
      c.fillRect(0, 0, 1536, 512)
      for (let i = 0; i < 3800; i++) {
        c.fillStyle = rough ? '#fff1' : i % 2 ? '#3926140c' : '#fffbea10'
        c.fillRect(r() * 1536, r() * 512, 1 + r() * 7, 1 + r() * 4)
      }
      for (let i = 0; i < 135; i++) {
        const x = r() * 1536, y = i < 23 ? 6 + r() * 9 : 508 - r() ** 3 * 460
        const size = 1 + r() ** 3 * 8
        const run = c.createLinearGradient(x, y, x, y + size * 13)
        run.addColorStop(0, rough ? '#ffffff88' : '#823d18aa')
        run.addColorStop(1, rough ? '#ffffff00' : '#823d1800')
        c.fillStyle = run
        c.fillRect(x - size * .3, y, size * .6, size * 13)
        for (const k of [1.4, 1, .55]) {
          c.fillStyle = rough ? '#ddd' : k > 1 ? '#99522770' : k === 1 ? '#80421e' : '#38271e'
          c.beginPath()
          for (let j = 0; j < 14; j++) {
            const a = j * Math.PI / 7, d = k * size * (.5 + r() * .7)
            c.lineTo(x + d * Math.cos(a), y + d * Math.sin(a) * .65)
          }
          c.fill()
        }
      }
    })
  }
  const wear = sheet(true)
  wear.colorSpace = T.NoColorSpace
  return new T.Mesh(chest(), new T.MeshStandardMaterial({
    map: sheet(false), roughnessMap: wear, bumpMap: wear, bumpScale: -.025, metalness: .08,
  }))
}
