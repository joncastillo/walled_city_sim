import * as T from 'three'
import { box } from '../../../../../../engine/objects'
import { aged } from '../../../../../../materials/oxidation'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { wallFinish } from '../../../../../../materials/wall-finish'

// P38, viewed from the stair turn. The opening and paper share the
// narrower left leaf. The enclosure behind the screen is inferred.
// Metres above the landing, with the backing wall at local z = 0.
export function landingScreen(clearance: number, notice: T.Material) {
  const g = new T.Group()
  g.rotation.y = -Math.PI / 2
  const sheet = aged('#627a64'), steel = aged('#697861')
  const sill = .105, head = clearance - .064, height = head - sill
  const half = .418, split = -.026
  const mid = sill + height * .5, transom = sill + height * .754
  const upright = .022, rail = .018

  // The sheet sits behind the lips of the frame. Butt the cross rails
  // into each upright and leave the ledge in contact with the wall.
  const stone = wallFinish('stairs', 38, '#b4ad99')
  box(g, [0, sill - .021, .038], [2 * half + .048, .042, .076], stone)
  for (const x of [-half, split, half])
    box(g, [x, sill + height / 2, .027], [upright, height, .054], steel)

  const grid = canvasMap(256, 256, c => {
    c.fillStyle = '#473a2c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#d9b383'
    for (let x = 0; x < 256; x += 8) for (let y = 0; y < 256; y += 8)
      c.fillRect(x + 1, y + 1, 6, 6)
  })
  const mesh = new T.MeshStandardMaterial({ map: grid, emissiveMap: grid, emissive: '#ffe7aa', emissiveIntensity: .72 })
  for (const [start, end] of [[-half, split], [split, half]]) {
    const x = (start + end) / 2, width = end - start - upright
    const top = start < split ? mid : transom
    box(g, [x, (sill + top) / 2, .012], [width, top - sill, .024], sheet)
    box(g, [x, (head + top) / 2, .008], [width, head - top, .016], mesh)
    for (const y of [sill + rail / 2, sill + height * .25, mid, transom, head - rail / 2])
      box(g, [x, y, .037], [width, rail, .026], steel)
  }
  box(g, [-.198, mid - .124, .025], [.27, .212, .002], notice).rotation.z = .034
  return g
}
