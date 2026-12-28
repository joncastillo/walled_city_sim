import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { turned } from '../../../../../../../components/household/fittings'
import { canvasMap } from '../../../../../../../materials/canvas-map'

// 1C, under the sink. Keep the colours of the earlier pair. The pressed
// foot and worn lip are inferred, as is the depth of each bowl.
const well = .008
const profile: [number, number][] = [
  [0, .005], [.093, .005], [.098, .004], [.101, 0], [.109, 0],
  [.117, .004], [.125, .014], [.13, .026], [.157, .134],
  [.161, .141], [.168, .143], [.17, .146], [.17, .15], [.167, .153],
  [.162, .153], [.156, .149], [.153, .14], [.126, .028],
  [.121, .017], [.112, .01], [.105, well], [0, well],
]

function enamel(base: string, edge: string, seed: number) {
  const map = canvasMap(512, 256, c => {
    const r = random(seed)
    // Lathe UVs advance one row per profile point, from bottom to inside.
    const row = (i: number) => 256 * (1 - i / (profile.length - 1))
    c.fillStyle = base
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = edge
    c.fillRect(0, row(15), 512, row(10) - row(15))
    const stain = c.createLinearGradient(0, row(8), 0, row(4))
    stain.addColorStop(0, '#52381e00')
    stain.addColorStop(.7, '#52381e20')
    stain.addColorStop(1, '#37251c55')
    c.fillStyle = stain
    c.fillRect(0, row(8), 512, 256 - row(8))

    // Fine cleaning marks and a few small chips along the exposed roll.
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#fff7de24' : '#54392415'
      c.fillRect(r() * 512, r() * 256, 1 + 12 * r() ** 5, .6)
    }
    for (let i = 0; i < 13; i++) {
      const x = 6 + r() * 500, y = row(11 + r() * 3)
      for (let j = 0; j < 10; j++) {
        c.fillStyle = j < 5 ? '#a16840' : '#3c3229'
        c.fillRect(x + r() * 3, y + r() * 6, 1, 2)
      }
    }
  })
  return new T.MeshPhongMaterial({ map, shininess: 48, specular: '#635c50' })
}

export function washingBowls(g: T.Group, x: number, floor: number, z: number) {
  const y = floor + .0005
  turned(g, 'Enamel washing bowl', [x, y, z], profile, enamel('#537561', '#253e38', 31), 40)
  const inner = turned(g, 'Nested washing bowl', [x, y + well + .0005, z],
    profile, enamel('#e0ceb2', '#3b5857', 72), 40)
  inner.geometry.scale(.91, 1.13, .91)
}
