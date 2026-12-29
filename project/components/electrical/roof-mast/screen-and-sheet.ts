import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// The pitch, mesh gauge and frame joints are provisional.
export function mastScreen(parent: T.Group) {
  const frame = new T.Group()
  frame.rotation.x = -.26
  frame.position.set(.16, .006, .78)
  parent.add(frame)
  const rail = aged('#676760'), rim = aged('#a7a598'), dark = aged('#414345')
  for (const x of [-.264, .264]) {
    box(frame, [x, .5, 0], [.026, 1, .036], rail)
    // Brace the back of each stile down to the roof.
    const shoulder = new T.Vector3(x, .52, -.031).applyEuler(frame.rotation).add(frame.position)
    rod(parent, shoulder.toArray(), [shoulder.x - x * .42, .006, x < 0 ? .49 : .55], .012, rail, 8)
    for (const y of [.536, .978]) {
      rod(frame, [x, y, .019], [x, y, .023], .007, rim, 6)
    }
  }
  for (const y of [.536, .978]) box(frame, [0, y, 0], [.5, .028, .034], y > .9 ? rim : rail)
  for (const x of [-.239, .072, .239]) box(frame, [x, .757, .002], [.02, .412, .021], dark)
  const openings = [[-.0835, .289], [.1555, .145]]
  for (const y of [.559, .955]) {
    for (const [x, width] of openings) box(frame, [x, y, .002], [width, .014, .02], rail)
  }

  const map = canvasMap(256, 256, c => {
    const r = random(56)
    for (let i = 0; i < 256; i += 16) {
      c.fillStyle = r() < .2 ? '#584e41' : '#373a3c'
      c.fillRect(i, 0, 6, 256)
      c.fillStyle = '#505252'
      c.fillRect(0, i, 256, 5)
      c.fillStyle = '#81817b'
      c.fillRect(0, i, 256, 1)
    }
  })
  map.repeat.set(5, 4)
  const gauze = new T.MeshStandardMaterial({ map, alphaTest: .33, side: T.DoubleSide, roughness: .79 })
  for (const [x, width] of openings) {
    const panel = new T.Mesh(new T.PlaneGeometry(width, .38), gauze)
    panel.position.set(x, .757, 0)
    const uv = panel.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * width / .47)
    frame.add(panel)
  }
}

function weatheredSheet(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 512, c => {
    const wash = c.createLinearGradient(0, 0, 0, 512)
    wash.addColorStop(0, '#a3aab1')
    wash.addColorStop(.76, '#868e98')
    wash.addColorStop(1, '#68655f')
    c.fillStyle = wash
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 512; i += 3) {
      c.fillStyle = '#33363120'
      c.fillRect(0, i, 256, 1)
      c.fillStyle = '#ffffff24'
      c.fillRect(i, 0, 1, 512)
    }
    for (let i = 0; i < 80; i++) {
      const x = r() * 256, y = 512 * (1 - r() ** 2), size = 3 + 34 * r()
      const stain = c.createRadialGradient(x, y, 0, x, y, size)
      stain.addColorStop(0, '#392e2145')
      stain.addColorStop(1, '#392e2100')
      c.fillStyle = stain
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 6500; i++) {
      c.fillStyle = i % 3 ? '#26242142' : '#ffffff47'
      c.fillRect(r() * 256, r() * 512, 1, 1 + r() * 3)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .38, roughness: .59, metalness: .13, side: T.DoubleSide })
}

// Each column gives width fraction, fold depth and how much hem has torn away.
// Keep separate normals across the fold ridges, smooth along their length.
export function tornSheet(parent: T.Group, seed: number, left: XYZ, right: XYZ) {
  const folds = [
    [0, .012, .12], [.085, -.024, .083], [.17, .025, .09], [.192, .031, .204],
    [.21, .026, .066], [.33, -.032, .029], [.41, -.01, .044], [.53, .049, .015],
    [.6, .018, .058], [.65, .006, .053], [.684, -.008, .23], [.7, -.013, .205],
    [.72, -.022, .107], [.79, -.041, .128], [.92, .037, .069], [1, .008, .113],
  ]
  // Distance down the sheet, left and right edges, and bend towards the viewer.
  const rows = [
    [0, .66, .93, 0], [.12, .607, .96, .014], [.37, .51, 1.02, -.022],
    [.43, .534, 1.01, -.015], [.46, .524, 1.006, -.009], [.47, .522, 1, -.006],
    [.69, .488, .971, .047], [.79, .48, .985, .038], [.8, .48, .985, .035],
    [.823, .477, .989, .03], [1.02, .46, 1.02, .015], [1.3, .49, .949, .055],
  ]
  const vertices: number[] = [], uv: number[] = [], indices: number[] = []
  const r = random(seed)
  const grid = rows.map(([down, a, b, bend]) => folds.map(([u, depth, tear]) => {
    const drop = down - (down === 1.3 ? tear : 0)
    const notch = down === .46 ? .083 * (1 - u) ** 4 : down === .8 ? -.065 * u ** 5 : 0
    const x = a + u * (b - a) + notch
    // Let the folds fan out from the ties and kink independently across the sheet.
    const twist = Math.sin(u * 9 + down * 5) * Math.min(down, 1.3 - down, .28)
    const y = 1.39 - drop - .045 * u + twist * .18
    const z = .61 + bend + depth * (.25 + down * .7) + twist * .08
      + (down ? (r() - .5) * .018 : 0)
    return { x, y, z, u, drop }
  }))
  for (let i = 1; i < folds.length; i++) {
    for (const [j, row] of grid.entries()) {
      const k = vertices.length / 3
      for (const point of [row[i - 1], row[i]]) {
        vertices.push(point.x, point.y, point.z)
        uv.push(point.u, 1 - point.drop / 1.3)
      }
      if (j) indices.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  sheet.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sheet.setIndex(indices)
  sheet.computeVertexNormals()
  parent.add(new T.Mesh(sheet, weatheredSheet(seed)))
  for (const [pole, corner, radius] of [[left, grid[0][0], .042], [right, grid[0][folds.length - 1], .038]] as const) {
    const { x, y, z } = corner
    wire(parent, [[pole[0], pole[1], pole[2] + radius + .002], [x, y + .03, z - .07], [x, y + .005, z]], .005, '#a7a293')
  }
}
