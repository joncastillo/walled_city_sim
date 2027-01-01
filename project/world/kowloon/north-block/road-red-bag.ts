import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'

// P03 records a red bag. The thin film, folds and contents are estimates.
function carrierFilm() {
  const creases = canvasMap(768, 384, c => {
    const r = random(77)
    c.fillStyle = '#b4b4b4'
    c.fillRect(0, 0, 768, 384)
    // Paired ridges and valleys, mostly running down from the handles.
    for (let i = 0; i < 1600; i++) {
      const x = r() * 768, y = r() * 384
      const dy = 4 + r() ** 3 * 85, dx = (r() - .5) * dy * (y < 150 ? .8 : 2.5)
      const bend = (r() - .5) * 10
      c.lineWidth = .4 + r() * 1.7
      for (const offset of [0, 1.5]) {
        c.strokeStyle = offset ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.18)'
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + dx * .4 + bend + offset, y + dy * .45, x + dx, y + dy)
        c.stroke()
      }
    }
  })
  creases.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map: creases, color: '#ff4031', side: T.DoubleSide, vertexColors: true,
    roughness: .5, roughnessMap: creases, bumpMap: creases, bumpScale: .018,
  })
}

// Metres below the grip, wide along Z. The two broad faces continue up into the straps.
export function redBag() {
  const g = new T.Group()
  g.name = 'red-bag'
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  function point(x: number, y: number, z: number, u: number, v: number, shade: number) {
    position.push(x, y, z)
    uv.push(u, v)
    color.push(shade, shade, shade)
    return position.length / 3 - 1
  }
  const around = 64, rows = 36
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    const load = T.MathUtils.smoothstep(t, 0, .73)
    const tuck = T.MathUtils.smoothstep(t, .86, 1)
    for (let i = 0; i < around; i++) {
      const a = i * 2 * Math.PI / around, s = Math.sin(a), c = Math.cos(a)
      const pull = Math.sin(16 * a + 3 * Math.sin(4 * a) * t + .6 * Math.sin(10 * t + a))
      const wrinkle = Math.sin(9 * a + 5 * Math.sin(2 * a + 6 * t)) * Math.sin(17 * t - 3 * a)
      const pucker = Math.sin(23 * a + 20 * t + 3 * Math.sin(8 * a - 9 * t))
      const fold = pull * (.17 - .12 * load) + .043 * wrinkle + .045 * Math.sin(5 * a - 5 * t) + .028 * pucker
      const width = (.026 + .042 * load) * (1 - .92 * tuck)
      const length = (.094 + .051 * load) * (1 - .27 * tuck)
      const x = .013 * t + Math.sign(s) * Math.abs(s) ** .72 * width * (1 + fold)
      const z = Math.sign(c) * Math.abs(c) ** .76 * length * (1 + .45 * fold) - .012 * load
      const lip = .017 * Math.cos(4 * a) + .003 * Math.sin(7 * a)
      const y = -.093 - .268 * t - lip * (1 - t) ** 3 + (.015 * c * c + .006 * c) * load
      const shade = .68 + 1.42 * fold + .13 * load - .23 * tuck - .11 * Math.cos(2 * a)
      const at = point(x, y, z, i / around, .82 * (1 - t), shade)
      if (j) {
        const next = j * around + (i + 1) % around
        index.push(at - around, at, next, at - around, next, next - around)
      }
    }
  }
  // Close the narrow bottom seam across the two faces.
  const last = rows * around
  for (let i = 0; i < around / 2; i++) {
    const left = last + (around - i) % around, right = last + around - i - 1
    if (i) index.push(left, last + i + 1, last + i)
    if (i < around / 2 - 1) index.push(left, right, last + i + 1)
  }

  for (const side of [1, -1]) {
    const rim = (i: number) => side === 1 ? i : around - i
    let previous: number[] = []
    for (let j = 0; j <= 24; j++) {
      const t = j / 24, lift = Math.sin(Math.PI * t)
      const strip: number[] = []
      for (let k = 0; k <= 8; k++) {
        const start = rim(4 + k), end = rim(28 - k)
        const span = (axis: number) => T.MathUtils.lerp(position[start * 3 + axis], position[end * 3 + axis], t)
        const x = span(0) * (1 - lift) + side * lift * (.003 + k * .00065 + .001 * Math.sin(k * 2))
        // Follow the underside of the curled fingers on the posed right hand.
        const y = span(1) * (1 - lift) + lift * (-.0215 + x * .78 - .001 * Math.cos(k * 2))
        const z = span(2) * (1 + .55 * lift)
        const at = j === 0 ? start : j === 24 ? end : point(x, y, z, .125 + k / around, .82 + .17 * lift, .56)
        strip.push(at)
        if (j && k) {
          const a = previous[k - 1], b = previous[k], d = strip[k - 1]
          if (side === 1) index.push(a, b, at, a, at, d)
          else index.push(a, at, b, a, d, at)
        }
      }
      previous = strip
    }
  }
  const sack = new T.BufferGeometry()
  sack.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  sack.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sack.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  sack.setIndex(index)
  sack.computeVertexNormals()
  g.add(new T.Mesh(sack, carrierFilm()))
  greens(g)
  return g
}

// A small bunch leaning out through the open end, away from the fingers.
function greens(g: T.Group) {
  const stem = tone('#b9c98a', .7, 1)
  const r = random(4411)
  for (let i = 1; i < 4; i++) {
    const x = (i - 2) * .005, z = -.083 - .005 * (i % 2)
    const path = new T.LineCurve3(new T.Vector3(x, -.19, z + .04), new T.Vector3(x, -.073, z))
    g.add(new T.Mesh(new T.TubeGeometry(path, 1, .0022, 6), stem))
    const blade = new T.PlaneGeometry(.03, .065 + r() * .035, 8, 12)
    const at = blade.attributes.position, colors: number[] = []
    for (let k = 0; k < at.count; k++) {
      const t = blade.attributes.uv.getY(k), u = at.getX(k) / .015
      const spread = .015 * Math.sin(Math.PI * t ** 1.6) ** .6
      const curl = spread * (.38 * Math.abs(u) + .12 * Math.sin(t * 24) * u * u)
      at.setXYZ(k, u * spread, t * blade.parameters.height, curl)
      const midrib = u === 0 ? .36 * (1 - t) : 0
      colors.push(.64 + midrib, .68 + midrib, .48 + midrib)
    }
    blade.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    blade.computeVertexNormals()
    const leaf = new T.Mesh(blade, tone(i % 2 ? '#617e32' : '#46712b', .6, 2).clone())
    leaf.material.side = T.DoubleSide
    leaf.material.vertexColors = true
    leaf.position.copy(path.v2)
    leaf.rotation.set(-.85 - .32 * (i % 2), (i - 2) * .27, (2 - i) * .32, 'ZXY')
    g.add(leaf)
  }
}
