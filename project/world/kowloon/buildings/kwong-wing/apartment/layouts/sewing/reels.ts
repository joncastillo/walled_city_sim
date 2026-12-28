import * as T from 'three'
import { type Parts, texture } from '../../../../../../../components/props/parts'
import { bench } from '../../../../../../../components/household/sewing-machine/finishes'

// The same fine winding catches light on each colour of cotton.
function winding() {
  const map = texture(128, 256, 41, (c, random, w, h) => {
    c.fillStyle = '#efece3'
    c.fillRect(0, 0, w, h)
    for (let y = -4; y < h; y += 2) {
      c.strokeStyle = random() < .5 ? '#63544659' : '#fffdf9bb'
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(w, y + 4)
      c.stroke()
    }
  })
  return map
}

export function reels(parts: Parts) {
  const wood = bench('#c49a62'), map = winding()
  // Leave room for the pins at (.35, -.14) and the tips of the shears.
  const stock = [
    [.299, -.079, .056, .017, '#b74531'], [.384, -.072, .066, .014, '#dee0c7'],
    [.303, -.032, .071, .019, '#405e70'], [.381, -.023, .052, .011, '#916438'],
  ] as const
  for (const [x, z, h, radius, color] of stock) {
    const at: [number, number, number] = [x, .7603, z]
    // One hollow bobbin with rolled lips. Leave the bore open to the table.
    parts.turned(wood, [
      [.004, 0], [.019, 0], [.021, .001], [.021, .004], [.019, .005], [.008, .005],
      [.008, h - .005], [.019, h - .005], [.021, h - .004], [.021, h - .001],
      [.019, h], [.005, h], [.004, h - .001], [.004, 0],
    ], at)
    const cotton = new T.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: .00022, roughness: .86 })
    parts.turned(cotton, [
      [.0082, .0053], [radius - .002, .0053], [radius, .008], [radius - .0006, h * .45],
      [radius, h - .009], [radius - .002, h - .0053], [.0082, h - .0053],
    ], at)
  }
}
