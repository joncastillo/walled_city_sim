import * as T from 'three'
import { suspend } from '../../../../../../../engine/cloth'
import { random } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'

// One repeating 12 cm swatch for the whole rail. The lighter loops catch
// the light across the ribs, with a few uneven threads from washing.
let cotton: T.MeshStandardMaterial | undefined
function jersey() {
  if (cotton) return cotton
  const r = random(806)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#f5f3ed'
    c.fillRect(0, 0, 256, 256)
    for (let x = 0; x < 256; x += 3) {
      c.fillStyle = 'rgba(67,56,44,' + (.06 + .08 * r()) + ')'
      c.fillRect(x, 0, 1, 256)
      for (let y = 0; y < 256; y += 2) {
        c.fillStyle = 'rgba(84,69,53,' + (.15 * r()) + ')'
        c.fillRect(x + 1, y, 2, 1 + 2 * r())
      }
    }
  })
  cotton = new T.MeshStandardMaterial({
    map, bumpMap: map, bumpScale: .00032, vertexColors: true, roughness: .94, side: T.DoubleSide,
  })
  return cotton
}

// Local X follows the cane. The hook's inside crown sits 17.3 mm above
// the origin, matching the taper allowance in laundryPole.shirtHeight.
function hanger(g: T.Group) {
  const steel = new T.MeshStandardMaterial({ color: '#827970', metalness: .44, roughness: .53 })
  function bend(points: T.Vector3[]) {
    const path = new T.CatmullRomCurve3(points)
    const tube = new T.TubeGeometry(path, 48, .0017, 8)
    // The wire has no UV seam. Close each ring on its first vertex.
    const index = tube.getIndex()!
    for (let i = 0; i < index.count; i++) {
      const vertex = index.getX(i)
      if (vertex % 9 === 8) index.setX(i, vertex - 8)
    }
    g.add(new T.Mesh(tube, steel))
  }
  const hook = [new T.Vector3(0, -.083, 0), new T.Vector3(0, -.047, 0), new T.Vector3(0, -.026, -.019)]
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * i / 14
    hook.push(new T.Vector3(0, .021 * Math.sin(a) - .002, -.021 * Math.cos(a)))
  }
  hook.push(new T.Vector3(0, -.014, .021))
  bend(hook)
  bend([-.146, -.08, 0, .08, .146].map(x => new T.Vector3(x, -.085 - .397 * Math.abs(x), 0)))
}

// Inferred short sleeves in metres. Sew the front and back together at
// the shoulders and sides, leaving the neck, cuffs and lower hem open.
export function hangingShirt(color: string, seed: number) {
  const g = new T.Group(), r = random(seed)
  g.name = '1F cotton shirt and wire hanger'
  hanger(g)
  const width = .162 + .019 * r(), drop = .595 + .11 * r(), phase = r() * Math.PI * 2
  const tilt = (r() - .5) * .036, neck = .038 + .027 * r()
  const sleeve = .09 + .057 * r()
  const dye = new T.Color(color), rib = dye.clone().lerp(new T.Color('#988b72'), .32)
  const points: number[] = [], colors: number[] = [], uv: number[] = [], faces: number[] = []
  const seam = new Map<string, number>()
  const { sin, cos, sqrt, abs } = Math
  function stitch(x: number, down: number, z: number, shade: number, edge: boolean, join: boolean) {
    const key = join ? [x, down].join() : ''
    const other = seam.get(key)
    if (other !== undefined) return other
    const id = points.length / 3
    if (join) seam.set(key, id)
    points.push(x, -down, z)
    uv.push(x / .12, -down / .12)
    const tint = edge ? rib : dye
    colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    return id
  }
  function quad(a: number, b: number, c: number, d: number, side: number) {
    if (side > 0) faces.push(a, c, b, b, c, d)
    else faces.push(a, b, c, b, d, c)
  }

  const half = 32, pit = 12, rows = 40
  for (const side of [1, -1]) {
    const body: number[][] = []
    for (let j = 0; j <= rows; j++) {
      const row: number[] = []
      body.push(row)
      for (let i = 0; i <= half * 2; i++) {
        const u = i / half - 1, a = abs(u)
        const opening = sqrt(Math.max(0, 1 - (u / .375) ** 2))
        const top = .095 + opening * (side > 0 ? neck : .012) + .062 * Math.max(0, a - .375)
        const chest = j < 3 ? [0, .045, .06][j] : Math.min(1, .06 + .94 * (j - 2) / (pit - 2))
        const lower = j === rows ? 1 : j === rows - 1 ? .977 : .97 * Math.max(0, (j - pit) / (rows - pit - 2))
        const hem = drop + .014 * sin(5 * u + phase) + tilt * u + .003 * sin(19 * u)
        const down = top + (.29 - top) * chest + (hem - .29) * lower
        const v = (down - .095) / (drop - .095)
        const w = width - .017 * chest + .015 * lower + .005 * sin(8 * v + phase)
        const x = w * u + tilt * v * v
        const join = (j === 0 && a >= .375) || (i % (2 * half) === 0 && j >= pit)
        const fullness = sqrt(1 - u * u * (1 - .68 * sin(Math.PI * chest)))
        const loft = Math.min(1, 6 * chest + opening)
        const wave = 10 * u + phase + 2 * v + .8 * sin(6 * v + u)
        const fold = sin(wave) + .43 * sin(2.3 * wave - 4 * v) + .22 * sin(36 * u + 8 * v)
        const pull = sin(21 * v - 8 * a + phase) * Math.exp(-8 * abs(v - .33)) * a
        const band = j <= 1 && a <= .375 || j >= rows - 1
        const depth = (.024 + .009 * sin(3 * v) + .005 * fold + .006 * pull) * fullness
        const seamRoll = band ? .0018 : j === rows - 2 || (j === 2 && a <= .375) ? -.001 : 0
        const z = loft * ((.002 + .011 * v) * fold + side * (depth + seamRoll * fullness))
        const shade = .91 + .053 * fold * side + .065 * pull - .09 * a ** 8 - (band ? .09 : 0)
        row.push(stitch(x, down, z, shade, band, join))
        if (i && j) quad(body[j - 1][i - 1], body[j - 1][i], row[i - 1], row[i], side)
      }
    }

    // Grow each sleeve from the existing armhole vertices. The cuff
    // slopes down towards the armpit and rolls out at the last row.
    for (const hand of [-1, 1]) {
      const root = body.slice(0, pit + 1).map(row => row[hand < 0 ? 0 : 2 * half])
      let previous = root
      for (let i = 1; i <= 12; i++) {
        const t = i / 12, row: number[] = []
        for (let j = 0; j <= pit; j++) {
          const p = 3 * root[j], shoulder = points[3 * root[0] + 1]
          const k = (shoulder - points[p + 1]) / (shoulder + .29)
          const x = points[p] + hand * t * (.094 - .058 * k + .005 * sin(5 * t + phase))
          const down = -points[p + 1] + t * (sleeve - .075 * k + hand * tilt * .65)
          const fold = sin(11 * k + phase + t) + .35 * sin(22 * k - 3 * t)
          const depth = (.023 + .008 * fold + (i === 12 ? .003 : 0)) * sqrt(Math.max(0, sin(Math.PI * k)))
          const z = points[p + 2] * (1 - t) + t * (side * depth + .009 * fold)
          row.push(stitch(x, down, z, .86 + .085 * fold - .16 * k, i === 12, j === 0 || j === pit))
          if (j) quad(previous[j - 1], row[j - 1], previous[j], row[j], side * hand)
        }
        previous = row
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  const shirt = new T.Mesh(geometry, jersey())
  suspend(shirt, 2 * width + .2, drop, .11)
  g.add(shirt)
  return g
}
