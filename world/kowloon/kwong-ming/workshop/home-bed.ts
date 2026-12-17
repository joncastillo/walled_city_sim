import * as T from 'three'
import { batch, box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { furnishings } from './home-plan'

function cotton(base: string, ink: string, floral = false) {
  const rand = random(37)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = ink
    if (!floral) {
      c.globalAlpha = .55
      for (const offset of [0, 68, 74]) {
        const width = offset ? 2 : 59
        c.fillRect(offset, 0, width, 128)
        c.fillRect(0, offset, 128, width)
      }
    }
    c.globalAlpha = .74
    for (const [x, y] of [[32, 96], [96, 32]]) {
      c.save()
      c.translate(x, y)
      if (floral) {
        c.strokeStyle = ink
        c.lineWidth = 2
        c.beginPath()
        c.moveTo(-32, 32)
        c.bezierCurveTo(-29, 11, 29, -11, 32, -32)
        c.stroke()
        for (const side of [-1, 1]) {
          c.beginPath()
          c.ellipse(25 * side, -8 * side, 7, 3, .45, 0, 2 * Math.PI)
          c.fill()
        }
        c.rotate(x * .03)
      }
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3)
        c.beginPath()
        c.ellipse(0, 12, 4, 10, .35, 0, 2 * Math.PI)
        c.fill()
      }
      c.restore()
    }
    c.globalAlpha = .12
    for (let i = 0; i < 4700; i++) {
      c.fillStyle = rand() < .5 ? '#392516' : '#fffce4'
      c.fillRect(rand() * 128, rand() * 128, 1, 3)
    }
  })
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide })
}

function foldedBlanket() {
  const fabric = cotton('#c35932', '#ffcf8d', true)
  const across = 22
  const surface = new T.PlaneGeometry(1, 1, across, 34)
  const { position, uv } = surface.attributes
  // Distance along the bed and rise above the lower layer, in metres.
  const turn = [
    [0, .016], [.025, .048], [.018, .092], [-.026, .123],
    [-.09, .132], [-.16, .103], [-.23, .079], [-.29, .067],
    [-.33, .047], [-.34, .024], [-.315, .006],
  ]
  for (let col = 0; col <= across; col++) {
    const u = col / across
    const bend = 1.46 - .19 * u + .043 * Math.sin(8 * u)
    let distance = 0
    for (let row = 0; row <= 34; row++) {
      const i = row * (across + 1) + col
      const [offset, rise] = row < 24 ? [(bend - .12) * (row / 24 - 1), 0] : turn[row - 24]
      const z = bend + offset + .017 * Math.sin(14 * u + offset * 3)
      const x = -.46 + u * (.79 + .054 * Math.sin(7 * z)) + .019 * Math.sin(13 * z + u)
      const ridge = (at: number, width: number) => Math.exp(-(((z - at) / width) ** 2))
      const bunch = .102 * ridge(.49 + .39 * u, .105) + .053 * ridge(.39 - .16 * u, .073)
      const ripple = .014 * Math.sin(19 * x + 7 * z) + .009 * Math.sin(32 * z - 8 * x)
      const edge = Math.min(1, 9 * u, 9 * (1 - u), row * .55)
      const y = .502 + edge * (.047 + bunch + ripple) + rise * (.04 + .96 * Math.sqrt(edge))
      position.setXYZ(i, x, y, z)
      const prev = i - across - 1
      if (row) distance += Math.hypot(z - position.getZ(prev), y - position.getY(prev))
      uv.setXY(i, .79 * u / .36, distance / .36)
    }
  }
  surface.computeVertexNormals()
  return new T.Mesh(surface, fabric)
}

function hangingBag(x: number, y: number, z: number, index: number) {
  // Depth below the shelf as a fraction of the drop, then half-width in metres.
  const profile = [
    [0, 0], [.025, .014], [.15, .03], [.32, .058], [.47, .083],
    [.59, .102], [.67, .112], [.72, .101], [.77, .119], [.86, .124],
    [.93, .112], [.966, .119], [.985, .077], [1, 0],
  ]
  const sides = 24
  const bag = new T.SphereGeometry(1, sides, profile.length - 1)
  const points = bag.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(points.count * 3), 3)
  const phase = index * 2.37
  const lean = [.032, -.018, .021][index]
  const width = [1.12, .88, .97][index]
  const drop = 2.045 - y + .244
  for (const [row, [t, radius]] of profile.entries()) {
    for (let col = 0; col <= sides; col++) {
      const j = row * (sides + 1) + col
      const a = Math.PI * 2 * (col % sides) / sides
      const twist = a + phase + .48 * t + .13 * Math.sin(8 * t + phase)
      const pleat = Math.sin(5 * twist) + .64 * Math.cos(8 * twist + 3 * t)
      const gather = Math.max(0, 1 - t ** 3)
      const tuck = (row === 7 ? .15 : row === 10 ? .09 : 0) * Math.sin(2 * a + phase)
      const r = radius * (1 + .21 * gather * pleat + .074 * Math.cos(4 * a + phase) - tuck)
      const sag = radius * (.18 * Math.sin(a + phase) + .09 * Math.cos(3 * a - 5 * t))
      points.setXYZ(j,
        x - r * Math.cos(a) * .94,
        2.045 - drop * t + sag,
        z + lean * (t - .25) + r * width * Math.sin(a))
      const shade = radius ? 1 + .24 * gather * Math.min(0, pleat) : 1
      const crease = (row === 7 ? .78 : row === 10 ? .87 : 1) - tuck
      colors.setXYZ(j, shade * crease, shade * crease, shade * crease)
    }
  }
  bag.setAttribute('color', colors)
  bag.computeVertexNormals()
  const plastic = new T.MeshStandardMaterial({
    color: ['#edbb58', '#483737', '#c35359'][index],
    roughness: [.39, .48, .31][index],
    vertexColors: true,
  })
  return new T.Mesh(bag, plastic)
}

// Girard family photograph. Heights and the occluded foot are estimates.
export function homeBed(g: T.Group) {
  const [left, right, foot, head] = furnishings[0]
  const bed = new T.Group()
  const half = (right - left) / 2, length = head - foot
  const edge = half - .023, end = length - .024
  const red = new T.MeshStandardMaterial({ color: '#852e24', roughness: .43, metalness: .24 })
  const iron = '#493831', tin = '#93866c', paper = '#dfbd80'
  const sheet = cotton('#f2e5c9', '#54749a')
  const blue = cotton('#fff1d3', '#173979')
  const plaid = cotton('#edc97e', '#722f23')

  for (const [z, h] of [[.024, .61], [end, 1.01]]) {
    for (const x of [-edge, edge]) {
      rod(bed, [x, 0, z], [x, h - .12, z], .021, red)
      rod(bed, [x, 0, z], [x, .04, z], .023, iron)
    }
    wire(bed, [[-edge, h - .12, z], [-edge + .034, h - .034, z], [-edge + .12, h, z],
      [0, h, z], [edge - .12, h, z], [edge - .034, h - .034, z], [edge, h - .12, z]], .021, red)
    for (const x of [-.32, .32]) rod(bed, [x, .37, z], [x, h, z], .009, red, 6)
  }
  box(bed, [0, .796, end], [.151, .424, .016], red)
  box(bed, [0, .8, end - .01], [.128, .385, .005], iron)
  for (const y of [.778, .89]) {
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * .4
      const x = .029 * Math.cos(angle), dy = .029 * Math.sin(angle)
      rod(bed, [0, y, end - .017], [x, y + dy, end - .017], .011, red, 6)
    }
    rod(bed, [0, y, end - .018], [0, y, end - .03], .009, paper, 6)
  }
  box(bed, [0, .385, length / 2], [2 * edge, .027, length - .08], iron)
  for (const x of [-edge, edge]) {
    box(bed, [x, .357, length / 2], [.036, .07, length - .048], red)
    for (const z of [.1, .78, 1.42, end - .08])
      rod(bed, [x + .017, .36, z], [x + .022, .36, z], .009, tin, 6)
  }

  function linen(pos: XYZ, size: XYZ, mat: T.Material, loft: number, turn = 0) {
    const [w, h, d] = size
    const geo = new T.BoxGeometry(w, h, d, 18, 4, Math.ceil(d * 15))
    const { position: p, uv, normal } = geo.attributes
    const radius = h * .46
    const core = new T.Vector3(w / 2 - radius, h / 2 - radius, d / 2 - radius)
    const low = core.clone().negate()
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i)
      const { x, y, z } = v
      const nearest = v.clone().clamp(low, core)
      v.sub(nearest).setLength(radius).add(nearest)
      const fullness = (1 - (2 * x / w) ** 2) * (1 - (2 * z / d) ** 2)
      const wave = Math.sin(24 * x + 4 * z + Math.sin(9 * z))
      v.y += loft * (.57 * fullness * (1 + 2 * y / h) + .27 * wave + .13 * Math.sin(34 * z - 8 * x))
      v.x += loft * .22 * Math.sin(17 * z + 9 * x)
      p.setXYZ(i, v.x, v.y, v.z)
      uv.setXY(i, uv.getX(i) * (normal.getX(i) ? d : w) * 4, uv.getY(i) * (normal.getY(i) ? d : h) * 4)
    }
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.rotation.y = turn
    bed.add(mesh)
  }
  linen([0, .45, length / 2], [1, .104, length - .1], sheet, .009)
  bed.add(foldedBlanket())
  linen([-.14, .55, length - .264], [.64, .095, .39], sheet, .037, -.06)
  linen([.106, .623, length - .3], [.67, .112, .406], new T.MeshLambertMaterial({ color: paper }), .061, .097)
  const cover = new T.PlaneGeometry(.46, .438, 14, 14)
  const cloth = cover.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const x = cloth.getX(i), z = -cloth.getY(i)
    const fullness = (1 - (x / .335) ** 2) * (1 - (z / .203) ** 2)
    const wave = Math.sin(24 * x + 4 * z + Math.sin(9 * z))
    const fold = .27 * wave + .13 * Math.sin(34 * z - 8 * x)
    const drop = Math.max(0, Math.abs(z) - .151)
    cloth.setXYZ(i, x + .0134 * Math.sin(17 * z + 9 * x), .69 + .061 * (1.14 * fullness + fold) - 9 * drop ** 2, z)
  }
  cover.computeVertexNormals()
  const towel = new T.Mesh(cover, plaid)
  towel.position.set(.106, 0, length - .3)
  towel.rotation.y = .097
  bed.add(towel)

  for (const z of [.43, 1.04, 1.65]) {
    box(bed, [-.092, .142, z], [.68, .284, .53], '#725233')
    box(bed, [-.092, .288, z], [.7, .032, .55], '#916d43')
    box(bed, [.25, .17, z], [.006, .065, .16], paper)
  }
  for (const z of [1.28, 1.55, 1.74, 1.91]) {
    const r = z < 1.4 ? .12 : .068
    rod(bed, [.381, 0, z], [.381, .265, z], r, tin, 12)
    if (r < .1) rod(bed, [.381, .026, z], [.381, .225, z], r + .002, red)
    rod(bed, [.381, .265, z], [.381, .28, z], r + .003, iron)
  }

  const rack = length - .39
  for (const z of [rack - .32, rack + .32]) {
    box(bed, [-.51, 2, z], [.04, 1.06, .035], iron)
    rod(bed, [-.5, 1.49, z], [.23, 2.04, z], .014, iron, 6)
  }
  box(bed, [-.09, 2.055, rack], [.88, .046, .69], iron)
  linen([-.116, 2.166, rack], [.78, .17, .61], blue, .05)
  linen([-.094, 2.314, rack], [.75, .12, .56], blue, .048, -.05)
  linen([-.18, 2.44, rack], [.52, .1, .4], sheet, .032, .17)
  const drape = new T.PlaneGeometry(.6, .45, 22, 8)
  const p = drape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const z = p.getX(i), t = .225 - p.getY(i)
    const ripple = Math.sin(42 * z + 4 * t) + .4 * Math.sin(79 * z)
    p.setXYZ(i, .233 + .12 * Math.min(1, t * 6) + .023 * ripple, 2.365 - t + .018 * ripple, rack + z)
  }
  drape.computeVertexNormals()
  bed.add(new T.Mesh(drape, blue))

  for (const [i, dz] of [-.21, .032, .239].entries()) {
    const z = rack + dz, x = i === 1 ? .318 : .237
    const y = 1.51 + i * .094
    bed.add(hangingBag(x, y, z, i))
  }
  batch(bed)
  bed.position.set(left + half, 0, foot)
  g.add(bed)
}
