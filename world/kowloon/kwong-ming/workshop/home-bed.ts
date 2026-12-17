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

// Girard family photograph. Heights and the occluded foot are estimates.
export function homeBed(g: T.Group) {
  const [left, right, foot, head] = furnishings[0]
  const bed = new T.Group()
  const half = (right - left) / 2, length = head - foot
  const edge = half - .023, end = length - .024
  const red = new T.MeshStandardMaterial({ color: '#852e24', roughness: .43, metalness: .24 })
  const iron = '#493831', tin = '#93866c', paper = '#dfbd80'
  const sheet = cotton('#f2e5c9', '#54749a')
  const throwRug = cotton('#ad492b', '#efbd79', true)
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
  linen([-.095, .532, .86], [.77, .065, 1.46], throwRug, .049, -.012)
  linen([-.07, .609, 1.34], [.74, .085, .36], throwRug, .055, .08)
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
    const plastic = new T.MeshStandardMaterial({ color: ['#cc9c48', '#483737', '#ac5051'][i], roughness: .38 })
    wire(bed, [[x - .07, y + .145, z], [x, 2.045, z], [x + .078, y + .145, z]], .012, plastic)
    const bag = new T.SphereGeometry(1, 18, 10)
    const points = bag.attributes.position
    for (let j = 0; j < points.count; j++) {
      const v = new T.Vector3().fromBufferAttribute(points, j)
      const scale = 1 - .49 * v.y + .096 * Math.sin(8 * Math.atan2(v.x, v.z) + v.y)
      points.setXYZ(j, x + .124 * scale * v.x, y + .244 * v.y, z + .104 * scale * v.z)
    }
    bag.computeVertexNormals()
    bed.add(new T.Mesh(bag, plastic))
  }
  batch(bed)
  bed.position.set(left + half, 0, foot)
  g.add(bed)
}
