import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { bend, metal, soft, turned } from './fittings'

const labels = new Map<number, T.Material>()
function label(style: number) {
  if (labels.has(style)) return labels.get(style)!
  const colour = ['#9d3921', '#26454c', '#32614c'][style]
  const map = canvasMap(384, 112, c => {
    const r = random(70 + style)
    c.fillStyle = '#e1cd95'
    c.fillRect(0, 0, 384, 112)
    c.fillStyle = colour
    for (const y of [4, 11, 98, 105]) c.fillRect(0, y, 384, 3)
    for (const x of [0, 192, 384]) {
      c.fillStyle = colour
      c.beginPath()
      c.ellipse(x, 56, 59, 37, 0, 0, 2 * Math.PI)
      c.fill()
      c.fillStyle = '#efdeaf'
      c.textAlign = 'center'
      c.font = 'bold 34px serif'
      c.fillText(['\u8c49\u6cb9', '\u8336\u8449', '\u98df\u9e7d'][style], x, 68)
      c.fillStyle = colour
      for (let i = 0; i < 9; i++) c.fillRect(x + 70, 24 + 8 * i, 25 + 26 * r(), 3)
    }
    for (let i = 0; i < 400; i++) {
      c.fillStyle = i % 2 ? '#42261530' : '#fffbcd40'
      c.fillRect(r() * 384, r() * 112, r() * 5, r() * 3)
    }
  })
  const finish = new T.MeshLambertMaterial({ map })
  labels.set(style, finish)
  return finish
}

function crock(g: T.Group, x: number, y: number, z: number, style: number, height: number) {
  const radius = style ? .052 : .038
  const top = style ? .041 : .014
  const neck = style ? height - .022 : height - .067
  const colour = ['#3e2d1f', '#647c70', '#bcb79f'][style]
  turned(g, 'Glazed jar', [x, y, z], [
    [0, 0], [radius - .006, 0], [radius, .008], [radius, neck - .015],
    [top, neck], [top, height], [0, height],
  ], colour)
  turned(g, 'Printed label', [x, y + .017, z], [[radius + .0005, 0], [radius + .0005, neck - .043]], label(style))
  rod(g, [x, y + height, z], [x, y + height + .015, z], top + .004, style === 1 ? '#413729' : '#8e3622', 18)
}

export function pantry(g: T.Group, x: number, y: number, z: number, width: number, seed: number, wood: T.Material) {
  const r = random(seed)
  soft(g, 'Timber shelf', [x + width / 2, y + .0125, z + .12], [width, .025, .24], .004, wood)
  for (const dx of [.045, width - .045]) {
    box(g, [x + dx, y - .055, z + .009], [.022, .11, .018], '#524a43')
    rod(g, [x + dx, y - .106, z + .015], [x + dx, y, z + .175], .008, '#5a5047', 6)
  }
  for (let i = 0; i < Math.floor(width / .15); i++) {
    const at = x + .083 + i * .15, mid = z + .093 + r() * .066
    const kind = Math.floor(r() * 7)
    if (kind === 6 && i !== 0) continue
    if (kind < 3) crock(g, at, y + .025, mid, kind, (kind ? .117 : .19) + r() * .065)
    else if (kind === 5) {
      const cup = y + .025
      turned(g, 'Bamboo chopstick pot', [at, cup, mid], [
        [0, 0], [.045, 0], [.05, .116], [.046, .116], [.041, .009], [0, .009],
      ], '#905e3a')
      for (let j = 0; j < 8; j++) {
        const dx = (j % 4 - 1.5) * .014, dz = j < 4 ? -.012 : .012
        rod(g, [at + dx, cup + .009, mid + dz], [at + dx * 1.8, cup + .215 + .03 * r(), mid + dz * 1.9],
          .004, j % 2 ? '#5b3827' : '#c69861', 6)
      }
    } else {
      const count = 1 + Math.floor(r() * 3)
      for (let j = 0; j < count; j++) {
        const base = y + .025 + .043 * j
        turned(g, 'Rice bowl', [at, base, mid], [
          [0, 0], [.032, 0], [.032, .006], [.049, .015], [.061, .03], [.066, .042],
          [.063, .042], [.057, .031], [.045, .02], [.028, .012], [0, .012],
        ], '#e5dfc6')
        turned(g, 'Cobalt rim', [at, base, mid], [[.065, .038], [.0665, .042]], '#254b6a')
        if (j + 1 < count) {
          // A small paper separator rests across the lip under the next bowl.
          rod(g, [at, base + .042, mid], [at, base + .043, mid], .066, '#bdb397', 20)
        }
      }
    }
  }
}

export function tools(g: T.Group, x: number, y: number, z: number, seed: number) {
  const r = random(seed), steel = metal('#938e81'), black = metal('#35312c')
  rod(g, [x, y, z], [x + 1.33, y, z], .009, steel)
  for (const dx of [0, 1.33]) rod(g, [x + dx, y, z], [x + dx, y + .07, z], .008, steel)
  for (let i = 0; i < 8; i++) {
    const at = x + .075 + i * .163
    if (i === 6) {
      teaTowel(g, at + .07, y, z)
      break
    }
    const depth = .167 + r() * .054
    const bottom = y - depth
    bend(g, 'S hook', [
      [at, y - .01, z - .011], [at, y + .012, z], [at, y, z + .013], [at, y - .029, z + .012],
    ], .0035, steel)
    const mid = z + .012
    rod(g, [at, y - .029, mid], [at, bottom, mid], .006, steel)
    rod(g, [at, y - .036, mid], [at, y - .116, mid], .012, i % 3 ? '#754128' : '#363530')
    if (i % 3 === 1) {
      soft(g, 'Spatula blade', [at, bottom - .036, mid], [.079, .08, .006], .003, steel)
    } else {
      const radius = i % 3 ? .068 : .042
      const pan = turned(g, i % 3 ? 'Small pan' : 'Ladle', [at, bottom - radius + .004, mid - .022], [
        [0, 0], [radius * .56, 0], [radius * .9, .014], [radius, .03],
        [radius - .004, .03], [radius * .84, .016], [radius * .5, .004], [0, .004],
      ], i % 3 ? black : steel)
      pan.rotation.x = Math.PI / 2
    }
  }
}

let cotton: T.Material | undefined
function teaTowel(g: T.Group, x: number, y: number, z: number) {
  if (!cotton) {
    const map = canvasMap(128, 256, c => {
      c.fillStyle = '#d1c2a7'
      c.fillRect(0, 0, 128, 256)
      for (let i = 0; i < 256; i++) {
        c.fillStyle = i % 2 ? '#ddd9bc40' : '#855c2e25'
        c.fillRect(0, i, 128, 1)
        if (i % 22 < 3) {
          c.fillStyle = '#8c342a80'
          c.fillRect(i, 0, 1, 256)
          c.fillRect(0, i, 128, 1)
        }
      }
    })
    cotton = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  }
  const cloth = new T.PlaneGeometry(.198, 1, 20, 16)
  const pos = cloth.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i), u = pos.getX(i)
    const angle = T.MathUtils.clamp(t * Math.PI * 8, -Math.PI / 2, Math.PI / 2)
    const drop = Math.max(0, Math.abs(t) - .0625)
    const hem = drop * (t > 0 ? .65 : .44) * (1 + u * .74)
    pos.setY(i, Math.cos(angle) * .011 - hem)
    pos.setZ(i, Math.sin(angle) * .011 + drop * (.024 + .022 * Math.sin(u * 104)))
  }
  cloth.computeVertexNormals()
  const towel = new T.Mesh(cloth, cotton)
  towel.name = 'Checked tea towel'
  towel.position.set(x, y, z)
  g.add(towel)
}
