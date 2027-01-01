import * as T from 'three'
import { suspend } from '../../../../../engine/cloth'
import { random } from '../../../../../engine/objects'
import { cottonFace, type Line } from '../../../../components/household/rooftop-washing'
import { canvasMap } from '../../../../materials/canvas-map'

// The pink top in the left arch. The cut and wear are inferred.
function washedCotton() {
  return cottonFace(canvasMap(384, 512, c => {
    const r = random(4321)
    c.fillStyle = '#c99084'
    c.fillRect(0, 0, 384, 512)
    for (let i = 0; i < 65; i++) {
      const x = r() * 384, y = r() * 512, radius = 12 + r() * 75
      const fade = c.createRadialGradient(x, y, 0, x, y, radius)
      fade.addColorStop(0, i % 4 ? '#ffe5cd24' : '#723d3229')
      fade.addColorStop(1, '#ffe5cd00')
      c.fillStyle = fade
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    for (let i = 0; i < 512; i++) {
      c.fillStyle = i % 2 ? '#fff3d815' : '#481c1812'
      c.fillRect(0, i, 384, 1)
      c.fillRect(r() * 384, r() * 512, 1, 8 + r() * 28)
    }
    c.setLineDash([2, 2])
    c.strokeStyle = '#602c2866'
    for (const y of [497, 500]) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(384, y)
      c.stroke()
    }
  }))
}

const smooth = T.MathUtils.smoothstep
const mix = T.MathUtils.lerp

// Metres relative to the pole. Join the two panels at the shoulders and side
// seams only, leaving a lowered front neck, open cuffs and a hollow hem.
export function cageShirt(o: T.Object3D, line: Line, centre: number, pole: number) {
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], indices: number[] = []
  const cols = 40, stride = cols + 1
  const rows = [0, .004, .012, .016, .03, .05, .07, .09, .11, .13, .15, .16,
    .17, .18, .19, .20, .21, .22, ...Array.from({ length: 19 }, (_, i) => .24 + .02 * i), .604, .609, .617, .62]

  for (const face of [1, -1]) {
    const start = positions.length / 3
    rows.forEach((down, j) => {
      for (let i = 0; i <= cols; i++) {
        const u = 2 * i / cols - 1, a = Math.abs(u), v = down / .62
        const sleeve = 1 - smooth(down, .16, .22)
        const cuff = smooth(a, .55, 1)
        const neck = Math.sqrt(Math.max(0, 1 - (u / .35) ** 2))
        const shoulder = .075 * cuff + .01 * smooth(a, .4, .7)
        const collar = neck * (face === 1 ? .077 : .026)
        const top = shoulder + collar + .004
        const width = .134 + .009 * v + .005 * Math.sin(10 * v + u)
        const px = mix(width * u, .225 * u, sleeve) + .013 * v * v
        const dip = .016 * u + .009 * Math.sin(7 * u + 1) + .014 * a ** 5
        const depth = down + top * (1 - smooth(down, 0, .16)) + .023 * cuff * sleeve + dip * v ** 3
        const free = smooth(depth, .048, .24)
        // Tension fans out below each peg. The folds wander together on both faces.
        const pull = (a - .4) * (16 - 6 * v) + v * 3
        const fold = .013 * Math.cos(pull) + .008 * Math.sin(u * 11 + Math.sin(v * 5) + v)
          + .004 * Math.sin(u * 21 - v * 6) + .003 * Math.sin(35 * v + 5 * u)
        const spread = Math.sqrt(1 - a * a * (1 - sleeve))
        const open = smooth(down, 0, .10)
        const loft = spread * (.002 * neck + open * (.002 + free * (.019 + .005 * Math.sin(u * 8 + 8 * v))))
        const trim = down <= .012 && a <= .35
        const roll = (trim || down >= .604 || (a >= .95 && down <= .16)) ? .0016 * open : 0
        const z = pole + .015 + free * (.009 + fold) + face * (loft + spread * roll)
        positions.push(centre + px, line(centre + px) - depth, z)
        uv.push(.5 + .49 * u, 1 - v)
        const shade = (.74 + .16 * free + face * fold * free * 7) * (trim ? .53 : roll ? .84 : 1)
        colours.push(shade, shade, shade)
        if (!i || !j) continue
        const k = start + j * stride + i
        const left = k - 1, above = k - stride
        if (face === 1) indices.push(above - 1, left, above, above, left, k)
        else indices.push(above - 1, above, left, above, k, left)
      }
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const shirt = new T.Group()
  shirt.add(new T.Mesh(geometry, washedCotton()))
  suspend(shirt, .45, .62, .045, .009)
  o.add(shirt)
}
