import * as T from 'three'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// A domestic adaptation of the woven border on the hanging cloth in U16.
// One continuous sheet runs up the back, around the rail and down the front.
export function towel(g: T.Group, x: number, y: number, z: number, style: number, width: number, drop: number) {
  const small = style === 2 && width < .25
  const hemmed = style !== 2 || small
  const dye = ['#9c3c31', '#357471', '#3a515e'][style]
  const map = canvasMap(256, 512, c => {
    const r = random(91 + style)
    c.fillStyle = ['#e4d9c0', '#aac3ab', '#d0b796'][style]
    c.fillRect(0, 0, 256, 512)
    c.fillStyle = dye
    for (const v of [0, 512]) {
      const sign = v ? -1 : 1
      for (const row of [8, 12, 31, 35, 58, 62])
        c.fillRect(0, v + row * sign, 256, sign * 2)
      for (let i = 0; i < 10; i++) {
        c.save()
        c.translate(13 + i * 25.6, v + 47 * sign)
        c.rotate(Math.PI / 4)
        c.fillRect(-6, -6, 12, 12)
        c.restore()
      }
    }
    // Faded side selvages and rows of small stitched blossoms, informed
    // by the narrow printed border on the draped cloth at the left in U16.
    c.globalAlpha = .62
    for (const edge of [6, 12, 242, 248]) c.fillRect(edge, 0, 2, 512)
    for (const v of [96, 416]) {
      for (let i = 0; i < 5; i++) {
        c.save()
        c.translate(36 + 46 * i, v)
        for (let j = 0; j < 6; j++) {
          c.rotate(Math.PI / 3)
          c.beginPath()
          c.ellipse(0, 7, 3, 6, 0, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }
    }
    c.globalAlpha = 1
    for (let i = 0; i < 22000; i++) {
      c.fillStyle = i % 2 ? '#47341c22' : '#fffee536'
      c.fillRect(r() * 256, r() * 512, 1, 2)
    }
    if (hemmed) {
      for (let i = 0; i < 34500; i++) {
        const a = r() * 256, b = r() * 512
        c.globalAlpha = (style === 1 ? .43 : .68) + .22 * Math.sin(a / 37 + Math.sin(b / 50)) + .10 * Math.cos(b / 13)
        c.fillStyle = i % 2 ? '#73513d1b' : '#fffce934'
        c.fillRect(a, b, 1.4, .8)
        c.fillRect(a + .35, b - .7, .65, 1.5)
      }
      c.globalAlpha = 1
      for (let i = 0; i < 512; i += 2) {
        c.fillStyle = '#77665713'
        c.fillRect(0, i, 256, 1)
      }
      for (let i = 0; i < 256; i += 3) {
        c.fillStyle = '#8e7452ae'
        c.fillRect(i, 4, 2, 1)
        c.fillRect(i, 507, 2, 1)
      }
      return
    }
    c.fillStyle = '#321e102d'
    for (let j = 1; j < 256; j += 3) c.fillRect(j, 0, 1, 512)
  })
  const cloth = new T.PlaneGeometry(1, 1, hemmed ? 48 : 26, 28)
  const pos = cloth.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), row = 14 - pos.getY(i) * 28
    const angle = Math.PI * T.MathUtils.clamp((row - 12) / 4, 0, 1)
    const v = Math.max(0, Math.abs(row - 14) - 2) / 12
    if (hemmed) {
      const crease = Math.sin(12 * u + .46 * v + (small ? 1.8 : style === 1 ? -.9 : 0)) + .34 * Math.cos(23 * u - .81 * v + (small ? 1 : 0))
      const hang = drop * (row < 14 ? .78 : 1) + (small ? -.014 : style === 1 ? -.022 : .018) * u + .003 * crease
      pos.setXYZ(i, width * u * (1 - .085 * v) + .006 * v + (small ? .006 : .004) * Math.sin(7 * v + 6 * u) * v,
        .0135 * Math.sin(angle) - hang * v,
        -.0135 * Math.cos(angle) + v * (.014 * crease + .006))
      continue
    }
    const fold = Math.sin(16 * u + style + v) + .4 * Math.cos(34 * u - 2 * v)
    const length = drop * (row < 14 ? .78 : 1) + .039 * u + .012 * fold
    pos.setXYZ(i, width * u * (1 - .08 * v) + .022 * v,
      .013 * Math.sin(angle) - length * v,
      -.013 * Math.cos(angle) + v * (.021 * fold + .012))
  }
  cloth.computeVertexNormals()
  if (hemmed) {
    const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
    for (let i = 0; i < pos.count; i++) {
      const u = i % 49 / 48 - .5
      const v = Math.abs(Math.floor(i / 49) - 14) / 14
      const fold = Math.sin(12 * u + .46 * v + (small ? 1.8 : style === 1 ? -.9 : 0)) + .34 * Math.cos(23 * u - .81 * v + (small ? 1 : 0))
      const light = .96 - .19 * (1 - v) ** 5 - Math.max(0, -fold) * ((small ? .14 : style === 1 ? .105 : .066) + .21 * v)
      colors.setXYZ(i, light, light, light)
    }
    cloth.setAttribute('color', colors)
  }
  const mesh = new T.Mesh(cloth, new T.MeshLambertMaterial({ map, side: T.DoubleSide, vertexColors: hemmed }))
  mesh.position.set(x, y, z)
  mesh.name = 'Woven face towel'
  g.add(mesh)
  if (hemmed) {
    const point = (index: number) => new T.Vector3().fromBufferAttribute(pos, index)
    const thread = new T.MeshLambertMaterial({ color: style === 1 ? '#899b82' : '#c8ba9d' })
    function hem(points: T.Vector3[], radius: number) {
      const seam = new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length + 1, radius, 6)
      const band = new T.Mesh(seam, thread)
      band.name = 'Folded hem'
      mesh.add(band)
    }
    for (const start of [0, 28 * 49])
      hem(Array.from({ length: 49 }, (_, i) => point(start + i)), .0022)
    for (const edge of [0, 48])
      hem(Array.from({ length: 29 }, (_, i) => point(edge + i * 49)), .0014)
  }
}
