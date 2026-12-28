import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// 1C, under the sink. The colours and overall sizes follow the existing
// pair. The pressed foot, curl of the lip and wear are inferred.
const well = .008
// Radius and height in metres, then texture row. Reserve extra space for
// the roll without stretching small scratches over the full side wall.
const section = [
  [0, .005, 512], [.091, .005, 465], [.096, .004, 460],
  [.1, .001, 455], [.102, 0, 453], [.106, 0, 449], [.109, .001, 446],
  [.116, .004, 439], [.122, .009, 431], [.127, .016, 422],
  [.132, .027, 410], [.137, .043, 394], [.144, .073, 363],
  [.15, .106, 329], [.156, .136, 298], [.1575, .141, 293],
  [.16, .144, 289], [.163, .145, 285],
  // The sheet flares out, folds under itself and rolls over into the well.
  [.164, .1435, 281], [.166, .143, 277], [.1685, .144, 271],
  [.17, .1465, 265], [.17, .149, 259], [.169, .151, 254],
  [.167, .1525, 248], [.1645, .153, 242], [.161, .152, 234],
  [.158, .15, 227], [.1555, .146, 220], [.154, .14, 214],
  [.147, .106, 179], [.141, .073, 145], [.134, .043, 114],
  [.129, .028, 98], [.124, .018, 87], [.118, .012, 78],
  [.112, .009, 71], [.105, well, 64], [0, well, 0],
]
const profile = section.map(([r, h]): [number, number] => [r, h])

function enamel(base: string, edge: string, seed: number) {
  const r = random(seed)
  const chips = Array.from({ length: 11 }, () => ({
    x: 12 + r() * 1000, y: 238 + r() * 31, size: 1 + r() ** 2 * 4,
  }))

  // Use the same broken edges in the colour and surface relief.
  function wear(c: CanvasRenderingContext2D, relief: boolean) {
    const fleck = random(seed + 1)
    for (const { x, y, size } of chips) {
      for (let i = 0; i < 14; i++) {
        const dx = size * (fleck() * 2 - 1)
        const dy = size * (fleck() - .5)
        const radius = .5 + size * fleck() * .48
        c.fillStyle = relief ? '#292929' : i < 6 ? '#995831' : '#332e29'
        c.beginPath()
        c.ellipse(x + dx, y + dy, radius, radius * 1.7, 0, 0, Math.PI * 2)
        c.fill()
      }
    }
  }

  const map = canvasMap(1024, 512, c => {
    c.fillStyle = base
    c.fillRect(0, 0, 1024, 512)
    c.fillStyle = edge
    c.fillRect(0, 227, 1024, 58)
    const stain = c.createLinearGradient(0, 0, 0, 512)
    for (const [row, colour] of [
      [0, '#64401e08'], [65, '#64401e25'], [92, '#64401e00'],
      [218, '#64401e00'], [285, '#301f1738'], [306, '#301f1700'],
      [390, '#52381e00'], [448, '#37251c66'], [470, '#37251c20'],
    ] as const) stain.addColorStop(row / 512, colour)
    c.fillStyle = stain
    c.fillRect(0, 0, 1024, 512)

    // Soft patches left by wiping the glaze and drips below the lip.
    for (let i = 0; i < 1500; i++) {
      const x = r() * 1024, y = 60 + r() * 395
      const drip = i < 110
      const radius = drip ? 1 + r() * 3 : 2 + r() ** 2 * 25
      const height = drip ? 8 + r() * 28 : radius * .7
      c.save()
      c.translate(x, drip ? 308 + r() * 80 : y)
      c.scale(radius, height)
      const patch = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      patch.addColorStop(0, i % 2 ? '#fff2cc0b' : '#442c2209')
      patch.addColorStop(1, i % 2 ? '#fff2cc00' : '#442c2200')
      c.fillStyle = patch
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }

    // Broken mineral deposits just inside the bowl and around the foot.
    for (let i = 0; i < 850; i++) {
      const x = r() * 1024
      const y = (i % 2 ? 118 : 436) + 2 * Math.sin(x * Math.PI / 256) + r() ** 3 * 7
      c.fillStyle = i % 3 ? '#efe4ca18' : '#63402214'
      c.fillRect(x, y, 1 + r() * 9, .5 + r())
    }
    wear(c, false)
  })

  // Scouring takes the shine off the glaze. Keep the exposed metal dull.
  const finish = canvasMap(1024, 512, c => {
    c.fillStyle = '#e2e2e2'
    c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 2400; i++) {
      const x = r() * 1024, y = 32 + r() * 425
      const length = 2 + r() ** 3 * 32
      c.strokeStyle = '#30292258'
      c.lineWidth = .3 + r() * .7
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + length / 2, y + r() * 4, x + length, y + r() * 6 - 3)
      c.stroke()
    }
    wear(c, true)
  })
  finish.colorSpace = T.NoColorSpace
  map.wrapT = finish.wrapT = T.ClampToEdgeWrapping
  return new T.MeshPhongMaterial({
    map, specularMap: finish, bumpMap: finish, bumpScale: .00024, shininess: 82, specular: '#807c73',
  })
}

export function washingBowls(g: T.Group, x: number, floor: number, z: number) {
  const y = floor + .0005
  const outer = turned(g, 'Enamel washing bowl', [x, y, z], profile, enamel('#537561', '#253e38', 31), 80)
  // Leave the smaller foot entirely on the flat 105 mm centre of the well.
  const inner = turned(g, 'Nested washing bowl', [x + .003, y + well + .0005, z],
    profile, enamel('#e0ceb2', '#3b5857', 72), 80)
  inner.geometry.scale(.91, 1.13, .91)
  for (const bowl of [outer, inner]) {
    const uv = bowl.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - section[i % section.length][2] / 512)
  }
}
