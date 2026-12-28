import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../../../../engine/objects'
import { tier } from '../../../../../../../../engine/quality'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, turned } from '../../../../../../../components/household/fittings'

// Provisional 1C fitting based on the four supports and brass ring in cooking-things.
// The origin is the centre of the burner on the stove deck, in metres.
export function rightBurner(g: T.Group, x: number, y: number, z: number) {
  const seat = new T.Group()
  seat.position.set(x, y, z)
  g.add(seat)
  const sides = tier === 'low' ? 32 : 64
  const tray = new T.LatheGeometry([
    [0, .0002], [.128, .0002], [.133, .004], [.134, .0065], [.133, .008],
    [.131, .0084], [.129, .0075], [.125, .0035], [.123, .003], [0, .003],
  ].map(([r, h]) => new T.Vector2(r, h)), sides)
  // Project across the dish so scratches continue over the rolled edge.
  const { position, uv } = tray.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / .27, .5 + position.getZ(i) / .27)
  }
  const dish = new T.Mesh(tray, pressedSteel())
  dish.name = 'Drip tray'
  seat.add(dish)

  const iron = metal('#292622')
  turned(seat, 'Burner', [0, 0, 0], [
    [0, .0032], [.061, .0032], [.062, .004], [.061, .0055], [.046, .007],
    [.046, .009], [.057, .0095], [.057, .011], [.047, .011], [.047, .0159], [0, .0159],
  ], iron, 48)
  // The channels between the teeth open out under the overhanging cap.
  const tooth = new T.BoxGeometry(.009, .0046, .0065)
  tooth.translate(.0525, .01345, 0)
  const crown = new T.Mesh(radialCopies(tooth, 36), metal('#896635'))
  crown.name = 'Slotted burner crown'
  seat.add(crown)
  turned(seat, 'Burner cap', [0, 0, 0], [
    [0, .0161], [.058, .0161], [.058, .0175], [.056, .019], [.041, .019],
    [.039, .018], [0, .018],
  ], iron, 48)

  const grate = new T.Mesh(radialCopies(support(), 4, Math.PI / 4), castIron())
  grate.name = 'Cast grate'
  seat.add(grate)
}

function radialCopies(part: T.BufferGeometry, count: number, start = 0) {
  return mergeGeometries(Array.from({ length: count }, (_, i) =>
    part.clone().rotateY(start + i * 2 * Math.PI / count)))
}

function support() {
  // The foot lands on the flat dish. The bevel stops 0.15 mm below the kettle.
  const outline = new T.Shape()
  outline.moveTo(.064, .018)
  outline.lineTo(.066, .02405)
  outline.lineTo(.089, .02405)
  outline.lineTo(.114, .020)
  outline.lineTo(.119, .015)
  outline.lineTo(.119, .004)
  outline.lineTo(.105, .004)
  outline.lineTo(.102, .011)
  outline.lineTo(.094, .015)
  outline.closePath()
  const arm = new T.ExtrudeGeometry(outline, {
    depth: .008, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 2,
  }).translate(0, 0, -.004)
  const { position, uv } = arm.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, (position.getX(i) - .06 + position.getZ(i)) / .07, position.getY(i) / .026)
  }
  return arm
}

function castIron() {
  const map = canvasMap(192, 72, c => {
    const r = random(713)
    c.fillStyle = '#34322e'
    c.fillRect(0, 0, 192, 72)
    // Kettle contact scours the top of each inside toe.
    for (let i = 0; i < 420; i++) {
      c.fillStyle = i % 3 ? '#bdb4a53a' : '#80503255'
      c.fillRect(r() * 82, 2 + 9 * r() ** 3, r() * 9, 1)
    }
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = i % 4 ? '#100d0b55' : '#b68a632f'
      c.fillRect(r() * 192, r() * 72, 1, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00025, roughness: .72, metalness: .32 })
}

function pressedSteel() {
  const map = canvasMap(384, 384, c => {
    const r = random(317)
    c.translate(192, 192)
    const tint = c.createRadialGradient(0, 0, 78, 0, 0, 192)
    for (const [i, colour] of ['#392e26', '#745b42', '#898173', '#969487', '#a09e91', '#645544', '#b5b2a5'].entries())
      tint.addColorStop(i / 6, colour)
    c.fillStyle = tint
    c.fillRect(-192, -192, 384, 384)
    for (let i = 0; i < 620; i++) {
      const a = r() * Math.PI * 2
      c.beginPath()
      c.arc(0, 0, 85 + 106 * r(), a, a + r() ** 3)
      c.strokeStyle = i % 2 ? '#fff7d924' : '#36251624'
      c.lineWidth = .45
      c.stroke()
    }
    // Cooked-on drops gather in the crease inside the rim.
    for (let i = 0; i < 1250; i++) {
      const a = r() * Math.PI * 2, d = 175 - 90 * r() ** 3
      c.beginPath()
      c.arc(d * Math.cos(a), d * Math.sin(a), .35 + 2.4 * r() ** 6, 0, Math.PI * 2)
      c.fillStyle = i % 3 ? '#43210c54' : '#9b591b65'
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00018, roughness: .44, metalness: .48 })
}
