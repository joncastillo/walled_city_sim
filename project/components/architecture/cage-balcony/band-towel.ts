import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The open casement in glazedBand. Scale only the width. The origin is the
// centre of the 12 mm rail and the longer end hangs toward the street (-z).
export function foldedTowel(low: boolean): [T.BufferGeometry, T.Material] {
  const sheet = new T.PlaneGeometry(1, 1, low ? 1 : 24, low ? 1 : 26)
  // Low detail has no open sash or washing inside it.
  if (low) return [sheet, new T.MeshStandardMaterial()]

  const p = sheet.attributes.position, uv = sheet.attributes.uv
  const radius = .0075, back = .245, front = .315
  const length = back + Math.PI * radius + front
  // Follow the yarn from the short hem, over the bar and down to the long hem.
  // Both leaves ripple together, opening slightly towards their free edges.
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 25), x = p.getX(i)
    const angle = Math.PI * T.MathUtils.clamp((row - 10) / 6, 0, 1)
    const fall = Math.max(10 - row, row - 16, 0) / 10
    const drop = row < 10 ? back : front
    const fold = Math.sin(19 * x + .8 * fall) + .42 * Math.sin(33 * x - fall)
    const ripple = fall * (.012 * fold + .005 * x)
    const skew = fall * fall * (.016 * x + .004 * fold)
    const y = radius * Math.sin(angle) - fall * drop + skew
    const z = (radius + .011 * fall) * Math.cos(angle) + ripple
    p.setXYZ(i, x * (1 - .045 * Math.sin(fall * Math.PI)), y, z)
    const run = back + radius * angle - Math.cos(angle) * fall * drop
    uv.setY(i, 1 - run / length)
  }
  sheet.computeVertexNormals()

  const map = canvasMap(128, 320, c => {
    const r = random(512)
    c.fillStyle = '#efeade'
    c.fillRect(0, 0, 128, 320)
    for (const end of [0, 320]) {
      const direction = end ? -1 : 1
      c.fillStyle = '#8e8981'
      for (const [offset, width] of [[2, 1], [15, 2], [19, 5], [26, 1]]) {
        c.fillRect(0, end + direction * offset, 128, direction * width)
      }
      c.fillStyle = '#fff9ea'
      for (let x = 0; x < 128; x += 3) c.fillRect(x, end + direction * 3, 2, direction)
    }
    // Faded loops and darker threads along the bound edges.
    for (let i = 0; i < 8400; i++) {
      c.fillStyle = i % 3 ? 'rgba(255,255,245,.36)' : 'rgba(83,66,48,.18)'
      c.fillRect(Math.floor(r() * 128), Math.floor(r() * 320), 1, 1 + r())
    }
    c.fillStyle = 'rgba(91,76,61,.28)'
    for (const x of [1, 126]) c.fillRect(x, 0, 1, 320)
  })
  return [sheet, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .12, roughness: .96, side: T.DoubleSide })]
}
