import * as T from 'three'
import { lightGraphics } from '../../../../engine/quality'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { laidMosaic, mosaicBed } from './laid-mosaic'

// Shallow doorway version of stairLanding. Metres from the street edge towards +X.
// The rounded nose, three ribs (P22) and mortar are one skin above the paving.
export function lowLanding(wide: number, deep: number, seed: number) {
  const front = .06, height = .009
  const plan = { wide, deep, seed, front, back: .033 }
  const w = Math.round(deep * 960), h = Math.round(wide * 960)
  const map = canvasMap(w, h, c => mosaicBed(c, w, h, plan))
  const bed = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .81, bumpMap: map, bumpScale: .16 })
  const group = new T.Group()
  const tiles = laidMosaic(plan)
  tiles.position.set(deep / 2, height, 0)
  group.add(tiles)

  // Sample the profile closely only across the moulding. Turn the perimeter
  // down to meet the floor, leaving a fraction of a millimetre clear.
  const sections = lightGraphics ? 30 : 60
  const rows = Math.ceil(wide / (lightGraphics ? .01 : .004))
  const skin = new T.PlaneGeometry(deep, wide, sections + 2, rows + 2)
  const { position, uv } = skin.attributes
  const r = random(seed), colours = []
  for (let j = 0; j <= rows + 2; j++) {
    const side = j === 0 || j === rows + 2
    const z = side ? Math.sign(j - 1) * wide / 2 : ((j - 1) / rows - .5) * (wide - .001)
    const wear = Math.max(0, 1 - Math.abs(z / wide - .05) / .34)
    for (let i = 0; i <= sections + 2; i++) {
      const x = i <= sections ? front * i / sections : i === sections + 1 ? deep - .0005 : deep
      const edge = side || i === 0 || i === sections + 2
      let y = height, tone = 1
      if (x < front) {
        const rounded = Math.sqrt(1 - Math.max(0, 1 - x / .01) ** 2)
        const chip = Math.max(0, Math.sin(z * 63 + seed) * Math.sin(z * 117 + x * 190) - .46)
        const distance = Math.min(Math.abs(x - .027), Math.abs(x - .0404), Math.abs(x - .0535))
        const crown = Math.sqrt(Math.max(0, 1 - (distance / .0045) ** 2))
        const relief = crown + .58 * Math.max(0, 1 - Math.abs(x - .01) / .008)
        y = .002 + .007 * rounded + relief * .004 * (1 - .45 * wear ** 2 - chip)
        y += (r() - .5) * .00045 - chip * .002
        tone = (.68 + .22 * wear + .23 * relief - .45 * chip) * (.82 + r() * .36)
      }
      const index = j * (sections + 3) + i
      position.setXYZ(index, x, edge ? .0003 : y, z)
      uv.setXY(index, x / deep, .5 - z / wide)
      const value = edge ? .22 : tone
      colours.push(value, value, value)
    }
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  skin.computeVertexNormals()
  const base = new T.Mesh(skin, bed)
  base.receiveShadow = true
  group.add(base)
  return group
}
