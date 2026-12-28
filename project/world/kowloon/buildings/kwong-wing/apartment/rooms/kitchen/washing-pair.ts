import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// 1B. The Grand panoramas 1 and 5 note supports storage under counters.
// Keep the previous colours and sizes. The pressed section and wear are inferred.
const well = .008
const section: [number, number][] = [
  [0, .005], [.092, .005], [.099, .004], [.103, .001], [.105, 0], [.11, 0],
  [.114, .001], [.119, .004], [.124, .01], [.128, .019], [.131, .029],
  [.154, .124], [.158, .137], [.161, .142],
  // Turn the lip back under itself, then follow the inside down to the well.
  [.165, .144], [.168, .1445], [.17, .147], [.17, .15], [.1685, .153],
  [.166, .155], [.163, .1555], [.16, .1545], [.157, .152], [.155, .148],
  [.151, .134], [.127, .032], [.124, .022], [.12, .015], [.115, .011],
  [.109, .009], [.102, well], [0, well],
]

// Give the long walls more texture space than the tight bends of the roll.
const distance = [0]
for (let i = 1; i < section.length; i++) {
  const [r, h] = section[i], [lastR, lastH] = section[i - 1]
  distance.push(distance[i - 1] + Math.hypot(r - lastR, h - lastH))
}
const v = distance.map(length => length / distance[distance.length - 1])
const width = 1024, height = 512
const row = (i: number) => height * (1 - v[i])

function enamel(body: string, trim: string, seed: number) {
  // Repeat the same wear in the roughness map. Scoured patches scatter the highlight.
  const paint = (rough: boolean) => canvasMap(width, height, c => {
    const rand = random(seed)
    c.fillStyle = rough ? '#666666' : body
    c.fillRect(0, 0, width, height)
    c.fillStyle = rough ? '#515151' : trim
    c.fillRect(0, row(23), width, row(14) - row(23))

    const stain = c.createLinearGradient(0, row(10), 0, row(4))
    stain.addColorStop(0, 'transparent')
    stain.addColorStop(1, rough ? '#ffffff77' : '#40291078')
    c.fillStyle = stain
    c.fillRect(0, row(10), width, height - row(10))

    for (let i = 0; i < 2700; i++) {
      const x = rand() * width, y = rand() * height
      c.fillStyle = rough ? '#ffffff43' : i % 3 ? '#fbe8c321' : '#35231529'
      c.fillRect(x, y, 1 + 14 * rand() ** 6, .35 + rand() * .65)
    }
    // Small losses of glaze expose a dark core with a narrow oxidised edge.
    for (let i = 0; i < 15; i++) {
      const x = 10 + rand() * (width - 20)
      const y = row(15) - rand() * (row(15) - row(21))
      const size = .7 + 3 * rand() ** 2
      c.beginPath()
      for (let j = 0; j < 15; j++) {
        const angle = j * 2 * Math.PI / 15
        const radius = size * (.45 + rand() * .8)
        c.lineTo(x + 1.6 * radius * Math.cos(angle), y + .65 * radius * Math.sin(angle))
      }
      c.closePath()
      c.lineJoin = 'round'
      c.strokeStyle = rough ? '#bbbbbb' : '#955a32'
      c.fillStyle = rough ? '#dddddd' : '#392d27'
      c.stroke()
      c.fill()
    }
  })
  const roughnessMap = paint(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: paint(false), roughnessMap, roughness: 1 })
}

// Centre of the stack at finished floor level, in metres.
export function washingPair(g: T.Group, x: number, floor: number, z: number) {
  const base = floor + .0004
  const outer = turned(g, 'Enamel washing bowl', [x, base, z], section, enamel('#537561', '#253e38', 31), 56)
  const inner = turned(g, 'Nested washing bowl', [x, base + well + .0004, z], section, enamel('#a6543c', '#3b5857', 72), 56)
  // Keep the smaller foot within the 102 mm flat and its roll above the outer lip.
  inner.geometry.scale(.92, 1.12, .92)
  for (const bowl of [outer, inner]) {
    const uv = bowl.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, v[i % section.length])
  }
}
