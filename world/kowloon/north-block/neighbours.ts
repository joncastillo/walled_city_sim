import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { facadeTile, merge, slab } from './farside'

// The rest of the city around the twelve traced lots (Q12). The walled city was one solid mass of towers (panorama,
// blue0), so plain tenements close the road frontage either side of the block and stand behind it. Footprints are
// inferred, not traced, and nothing here can be entered. Rects are [x0, x1, z0, z1] in metres; alley B ends at z 48.
const frontage: [number, number, number, number][] = [[-70, -29.5, 1.3, 13], [12, 70, 1.3, 13]]
const mass: [number, number, number, number][] = [[-70, -30, 13.6, 48], [30.5, 70, 13.6, 48], [-70, 70, 50, 66]]
const walls = ['#8f8a7c', '#7f7d72', '#948578', '#787a6c']

// One closed shop bay, 3.2 m square: a ribbed steel shutter with grime, a painted name board above and a plinth below.
function shutterTile(seed: number) {
  const r = random(seed)
  return canvasMap(256, 256, c => {
    c.fillStyle = '#4a4843'; c.fillRect(0, 0, 256, 256)
    const base = ['#6d726c', '#5f6b6e', '#77705f'][Math.floor(r() * 3)]
    c.fillStyle = base; c.fillRect(14, 62, 228, 176)
    for (let y = 62; y < 238; y += 9) { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(14, y, 228, 2); c.fillStyle = 'rgba(0,0,0,.32)'; c.fillRect(14, y + 6, 228, 3) }
    c.fillStyle = ['#7a2a22', '#d8d0b4', '#1f4a3a'][Math.floor(r() * 3)]; c.fillRect(22, 14, 212, 36)
    c.fillStyle = '#c9b886'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'
    c.fillText(['\u{5bb6}\u{5ead}\u{96dc}\u{8ca8}', '\u{4e94}\u{91d1}\u{884c}', '\u{8fa6}\u{9928}', '\u{6d17}\u{8863}'][Math.floor(r() * 4)], 128, 41)
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(35,26,18,' + (.05 + r() * .16) + ')'; c.fillRect(14 + r() * 224, 62 + r() * 150, 2 + r() * 6, 8 + r() * 40) }
    c.fillStyle = '#35332e'; c.fillRect(0, 238, 256, 18)
  })
}

export function neighbours(scene: T.Scene) {
  const root = new T.Group(), r = random(1947)
  root.name = 'neighbours'
  const facade: T.BufferGeometry[][] = [[], [], [], []], fronts: T.BufferGeometry[][] = [[], [], []], roofs: T.BufferGeometry[] = []
  let n = 0
  const tower = (x0: number, x1: number, z0: number, z1: number, shops: boolean) => {
    const floors = 8 + Math.floor(r() * 7), base = shops ? 3.2 : 0, top = floors * 3
    facade[n % 4].push(slab(x0, x1, base, top, z0, z1, 6.4, 6))
    if (shops) {
      // The front faces -z, so u is mirrored or the lettering reads backwards from the road.
      const front = slab(x0, x1, 0, base, z0 + .02, z1, 3.2, 3.2), uv = front.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, -uv.getX(i))
      fronts[n % 3].push(front)
    }
    // Stair head and water tank so the roofline is not a flat row of boxes.
    if (r() < .7) roofs.push(slab(x0 + 1, Math.min(x1 - .5, x0 + 3.5), top, top + 1.4 + r() * 1.8, z0 + 1, z0 + 3.5, 6.4, 6))
    n++
  }
  for (const [list, shops] of [[frontage, true], [mass, false]] as const) for (const [a, b, c, d] of list) {
    for (let x = a; x < b - 1;) {
      const x1 = Math.min(b, x + 5 + r() * 6), end = b - x1 < 3 ? b : x1
      // Uneven building lines, set back from the frontage by up to half a metre.
      tower(x, end, c + r() * .5, d, shops)
      x = end
    }
  }
  const mats = walls.map((w, k) => new T.MeshLambertMaterial({ map: facadeTile(500 + k, w), color: '#c4c2bc' }))
  facade.forEach((list, k) => root.add(new T.Mesh(merge(list), mats[k])))
  fronts.forEach((list, k) => { if (list.length) root.add(new T.Mesh(merge(list), new T.MeshLambertMaterial({ map: shutterTile(131 + k * 7) }))) })
  root.add(new T.Mesh(merge(roofs), new T.MeshLambertMaterial({ color: '#55534d' })))
  scene.add(root)
  return root
}
