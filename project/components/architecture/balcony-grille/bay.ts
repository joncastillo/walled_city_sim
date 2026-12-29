import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Finishes = {
  green: T.Material, rust: T.Material, slab: T.Material, boards: T.Material, grit: T.Texture
}

// Provisional enclosed bay in cage units. The front bars stand at z = 0, the wall at -.97.
export function enclosedBay(o: T.Object3D, { green, rust, slab, boards, grit }: Finishes) {
  const panel = (left: number, right: number, bottom: number, top: number, back: number, front: number, mat: T.Material) =>
    box(o, [(left + right) / 2, (bottom + top) / 2, (back + front) / 2], [right - left, top - bottom, front - back], mat)
  const finish = (color: string, roughness: number) => new T.MeshStandardMaterial({
    color, roughness, map: grit, roughnessMap: grit, bumpMap: grit, bumpScale: .025,
  })
  const shadow = finish('#282320', .98), paint = finish('#b4ad92', .68), glass = finish('#445451', .21)
  // Continuous deck and soffit. Leave room for the shoe plates below the front posts.
  panel(-3.46, 3.49, -.4, -.054, -.97, .1, slab)
  panel(-3.46, 3.49, 4.18, 4.42, -.97, .2, slab)
  panel(-4.35, -3.465, -.4, 4.42, -.97, -.34, finish('#c7b586', .96))
  panel(-3.46, 3.49, -.05, 4.176, -.97, -.935, shadow)

  // End rails run back to rusted wall plates. Split the rods at each rail.
  const levels = [.02, 1.21, 2.47, 3.72]
  for (const x of [-3.27, 3.37]) {
    for (const y of levels) {
      panel(x - .026, x + .026, y - .07, y + .07, -.931, -.894, rust)
      panel(x - .022, x + .022, y - .027, y + .027, -.89, -.021, green)
    }
    for (let i = 1; i < levels.length; i++) {
      for (let j = 1; j <= 6; j++) {
        const z = -.02 - j * .124
        rod(o, [x, levels[i - 1] + .03, z], [x, levels[i] - .03, z], .012, green, 8)
      }
    }
  }

  // A boarded apron below three lights. Keep one open behind the lower wire mesh.
  for (let i = 0; i < 6; i++) {
    const left = -3.24 + i * 1.09
    panel(left, left + 1.082, -.048, .456, -.93, -.7 - (i % 3) * .014, boards)
  }
  panel(-3.24, 3.3, .46, .56, -.93, -.57, paint)
  panel(-3.24, 3.3, 3.54, 3.64, -.93, -.62, paint)
  panel(-3.24, 3.3, 3.644, 4.174, -.93, -.75, boards)
  const jambs = [-3.19, -1.1, 1.1, 3.25]
  for (const x of jambs) panel(x - .05, x + .05, .564, 3.536, -.93, -.63, paint)
  for (let i = 0; i < 3; i++) {
    const left = jambs[i] + .054, right = jambs[i + 1] - .054
    panel(left, right, 2.68, 2.75, -.93, -.645, paint)
    panel(left, right, 2.754, 3.536, -.8, -.776, glass)
    if (i === 1) continue
    panel(left, right, .564, 2.676, -.8, -.776, glass)
    panel(left, right, 1.54, 1.59, -.772, -.67, paint)
    const mid = (left + right) / 2
    for (const [low, high] of [[.564, 1.536], [1.594, 2.676]]) {
      panel(mid - .023, mid + .023, low, high, -.772, -.67, paint)
    }
  }

  // Stagger the turned edges of the quilt so the folds catch separate highlights.
  const ticking = canvasMap(256, 64, c => {
    c.fillStyle = '#b59a81'
    c.fillRect(0, 0, 256, 64)
    for (let x = 0; x < 256; x += 16) {
      c.fillStyle = '#784c42'
      c.fillRect(x, 0, 3, 64)
      c.fillRect(x + 5, 0, 1, 64)
    }
    c.fillStyle = 'rgba(255,238,210,.16)'
    for (let y = 0; y < 64; y += 2) c.fillRect(0, y, 256, 1)
  })
  const cotton = new T.MeshStandardMaterial({ map: ticking, roughness: .97, bumpMap: grit, bumpScale: .04 })
  for (let i = 0; i < 3; i++) {
    const fold = new T.Mesh(new RoundedBoxGeometry(1.62 - .058 * i, .154, .31, 3, .073), cotton)
    fold.position.set(-.13 + i * .035, .641 + i * .158, -.762 + (i % 2) * .017)
    o.add(fold)
  }
}
