import { T, random, place, wire, canvasMap } from '../kit'

// Thin carrier film: cloudy, creased and a little shiny along the folds. The same crease map serves every colour.
let creases: T.Texture | undefined
function creaseMap() {
  return creases ??= canvasMap(256, 256, c => {
    const r = random(517)
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 256, 256)
    // Each crease is a light ridge with its shadow beside it.
    for (let i = 0; i < 150; i++) {
      const x = r() * 256, y = r() * 256, a = r() * Math.PI, long = 8 + r() * r() * 70, bend = (r() - .5) * 14
      for (const [shift, tone] of [[0, '#d8d8d870'], [2.5, '#30303070']] as const) {
        c.strokeStyle = tone
        c.lineWidth = .8 + r() * 2.2
        c.beginPath()
        c.moveTo(x, y + shift)
        c.quadraticCurveTo(x + Math.cos(a) * long / 2 + bend, y + Math.sin(a) * long / 2 + shift, x + Math.cos(a) * long, y + Math.sin(a) * long + shift)
        c.stroke()
      }
    }
  })
}

const film = (color: string, roughness: number) =>
  new T.MeshStandardMaterial({ color, roughness, metalness: 0, bumpMap: creaseMap(), bumpScale: 2.2, side: T.DoubleSide })

// Smooth noise from a hashed grid, so the folds never fall into a pattern.
const hash = (x: number, y: number) => (v => v - Math.floor(v))(Math.sin(x * 127.1 + y * 311.7) * 43758.5453)
function noise(x: number, y: number) {
  const a = Math.floor(x), b = Math.floor(y), ease = (t: number) => t * t * (3 - 2 * t), u = ease(x - a), v = ease(y - b)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(a, b), hash(a + 1, b), u), T.MathUtils.lerp(hash(a, b + 1), hash(a + 1, b + 1), u), v)
}
// A broad slump with sharp folds across it where the noise turns over, a few millimetres deep.
const crease = (x: number, y: number, side: number) =>
  .024 * (noise(x * 9 + side * 7, y * 9) - .5) + .014 * (1 - Math.abs(noise(x * 17 - y * 9, y * 24 + side * 3) * 2 - 1)) - .007

// The full yellow bag on the carton: two skins drawn up from a flat foot to the given top outline (x, y pairs,
// left to right), bellied out and creased, with its cane handle. It stands at depth z.
export function yellowBag(g: T.Object3D, outline: readonly (readonly [number, number])[], foot: number, z: number) {
  const top = new T.SplineCurve(outline.map(([x, y]) => new T.Vector2(x, y))).getPoints(56)
  const yellow = film('#c29e14', .4), shape = new T.Group()
  g.add(shape)
  for (const side of [1, -1]) {
    const skin = new T.PlaneGeometry(1, 1, top.length - 1, 18), at = skin.attributes.position, uv = skin.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const column = i % top.length, v = 1 - uv.getY(i), up = 1 - v, rim = top[column], u = column / (top.length - 1)
      const x = rim.x, y = foot + (rim.y - foot) * up
      // Closed at both ends and along the top, fullest low down where the load sits.
      const belly = Math.max(0, Math.sin(Math.PI * u)) ** .55 * (1 - up ** 3) * (1 - .25 * (1 - up) ** 4)
      at.setXYZ(i, x + crease(y * 1.7, x, side) * .5 * Math.sin(Math.PI * u), y + crease(x, y * 2, side) * up * (1 - up) * 2,
        z + side * (.004 + .085 * belly + crease(x, y, side) * belly ** .5))
      uv.setXY(i, u * 1.6, up)
    }
    if (side < 0) skin.index!.array.reverse()
    skin.computeVertexNormals()
    shape.add(new T.Mesh(skin, yellow))
  }
  // A turned hem round the mouth, then the handle bent from split cane and lashed at each foot.
  wire(g, top.filter((_, i) => i % 4 === 0).map(p => [p.x, p.y + .002, z] as [number, number, number]), .0055, '#c9a81c')
  const cane = new T.MeshStandardMaterial({ color: '#8c6a30', roughness: .45 })
  const handle = place(g, new T.Mesh(new T.TorusGeometry(.105, .008, 8, 40, Math.PI), cane), 1.7, 1.2, z + .11, -.05)
  handle.rotation.x = -.12
  for (const x of [-.105, .105]) place(handle, new T.Mesh(new T.TorusGeometry(.011, .0035, 6, 12), cane), x, .006, 0).rotation.x = Math.PI / 2
}

// A tall green bag standing crumpled: pinched at the neck, flaring into two loose ears.
export function greenBag(g: T.Object3D, x: number, y: number, z: number) {
  const profile = new T.SplineCurve([[.002, 0], [.07, .012], [.082, .08], [.058, .15], [.034, .21], [.048, .26], [.064, .31]].map(([u, v]) => new T.Vector2(u, v))).getPoints(30)
  const shape = new T.LatheGeometry(profile, 40), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), turn = Math.atan2(pz, px)
    const k = 1 + (.34 * (1 - Math.abs(Math.sin(turn * 3 + py * 23))) - .17 + .12 * Math.sin(turn * 7 - py * 41)) * Math.min(1, py * 12)
    // The two handles stand up where the mouth opens, the rest of the rim sags.
    const ear = Math.max(0, py - .2) / .11 * (Math.abs(Math.cos(turn)) ** 6 * .055 - .025)
    at.setXYZ(i, px * k + .02 * Math.sin(py * 13), py + ear, pz * k * .7)
  }
  shape.computeVertexNormals()
  place(g, new T.Mesh(shape, film('#1d7c38', .34)), x, y, z).rotation.z = -.12
}
