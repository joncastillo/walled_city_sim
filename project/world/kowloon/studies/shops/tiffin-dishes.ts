import { T, canvasMap, place, random } from './kit'

// P35 bench study. Radius is relative to the pan body, height in metres.
// One continuous outline from the underside over the rolled lip to the lid centre.
const profile = [
  [0, .002], [.68, .002], [.71, .0003], [.77, .0003], [.8, .001],
  [.84, .003], [.88, .007], [.91, .013], [.98, .036],
  [.984, .038], [.975, .039], [1.035, .0395], [1.06, .041],
  [1.07, .043], [1.06, .045], [1.035, .046], [1.02, .049],
  [.99, .051], [.95, .0515], [.68, .0515], [.64, .05], [.61, .049], [0, .049],
]

function pressedDish() {
  const shape = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 40)
  const colors = []
  for (let i = 0; i < shape.attributes.position.count; i++) {
    const row = i % profile.length
    // Recess below the lid catches dirt. Handling rubs the bead bright.
    const tone = row === 10 ? .32 : row < 6 ? .61 : row >= 12 && row <= 14 ? 1 : .82
    colors.push(tone, tone, tone)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return shape
}

function scouredAluminium() {
  const wear = canvasMap(512, 256, c => {
    const r = random(357)
    c.fillStyle = '#999'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 1600; i++) {
      const x = r() * 512, y = r() * 256, length = 3 + 65 * r() ** 3
      c.strokeStyle = r() < .5 ? '#ffffff45' : '#15151538'
      c.lineWidth = .4 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y + (r() - .5) * 4)
      c.stroke()
    }
    // The lathe assigns one UV interval per profile segment, starting at the foot.
    c.fillStyle = '#626262'
    c.fillRect(0, 256 * (1 - 14 / (profile.length - 1)), 512, 256 * 2 / (profile.length - 1))
  })
  wear.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    color: '#c5c7c2', vertexColors: true, metalness: .76, roughness: .68, roughnessMap: wear,
    bumpMap: wear, bumpScale: .00012,
  })
}

// Use the study's existing two random draws per dish so nearby props keep their positions.
export function dishStacks(r: () => number) {
  const shape = pressedDish(), alloy = scouredAluminium()
  return (parent: T.Object3D, x: number, y: number, z: number, count: number, radius: number) => {
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2, offset = r() * .004
      const dish = new T.Mesh(shape, alloy)
      dish.scale.set(radius, 1, radius)
      place(parent, dish, x + Math.cos(a) * offset, y + i * .052, z + Math.sin(a) * offset, a)
    }
  }
}
