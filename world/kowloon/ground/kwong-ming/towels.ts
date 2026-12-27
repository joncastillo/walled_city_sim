import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../engine/tag'
import { suspend } from '../../../../engine/cloth'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// Three washing towels on the rail by the standpipe basin. The prints are inferred from common
// Hong Kong towels of the time, the "good morning" towel among them.
const rail = { x: 1.31, y: 2.18, wall: 1.5 }

// Terry pile as thousands of small lit and shaded loops, under woven borders, print and years of washing.
function terry(kind: number) {
  const r = random(93 + kind * 17)
  return canvasMap(256, 512, c => {
    c.fillStyle = ['#e4dccb', '#c98b76', '#6f8d99'][kind]
    c.fillRect(0, 0, 256, 512)
    const band = (y: number, h: number, tone: string) => { c.fillStyle = tone; c.fillRect(0, y, 256, h) }
    if (kind === 0) {
      for (const [y, h] of [[372, 9], [388, 3], [462, 3], [472, 9]]) band(y, h, '#a5342a')
      c.fillStyle = '#b0281f'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 52px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText('\u795d\u541b\u65e9\u5b89', 128, 424)
      c.font = 'bold 17px Arial,sans-serif'
      c.fillText('GOOD MORNING', 128, 451)
    } else if (kind === 1) {
      for (const [y, h] of [[380, 26], [414, 5], [426, 5]]) band(y, h, '#ecd3bd')
      // A row of woven blossoms on the border.
      for (let x = 24; x < 256; x += 52) for (let p = 0; p < 6; p++) {
        c.fillStyle = p ? '#a2483f' : '#e8c98a'
        c.beginPath(); c.arc(x + (p ? 8 * Math.cos(p * 1.256) : 0), 393 + (p ? 8 * Math.sin(p * 1.256) : 0), p ? 5 : 4, 0, 7); c.fill()
      }
    } else {
      for (let x = 14; x < 256; x += 48) { c.fillStyle = '#d9dccf80'; c.fillRect(x, 0, 9, 512); c.fillStyle = '#33505e80'; c.fillRect(x + 15, 0, 4, 512) }
      for (const [y, h] of [[392, 20], [424, 6]]) band(y, h, '#d5d6c6')
    }
    for (let i = 0; i < 9500; i++) {
      const x = r() * 256, y = r() * 512, flat = y > 370 && y < 484 && r() < .75
      if (flat) continue
      c.fillStyle = 'rgba(48,36,24,.3)'
      c.fillRect(x, y + 1.6, 2.6, 2)
      c.fillStyle = 'rgba(255,250,236,.42)'
      c.fillRect(x - .3, y, 2.2, 1.8)
    }
    for (let y = 374; y < 482; y += 3) band(y, 1, 'rgba(70,52,34,.13)')
    // Stitched side hems, grey hand marks, and a damp tide line near the bottom.
    for (const x of [7, 247]) for (let y = 0; y < 512; y += 7) { c.fillStyle = 'rgba(80,62,44,.5)'; c.fillRect(x, y, 1.6, 4) }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = 120 + r() * 250, size = 14 + r() * 42
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, 'rgba(92,74,48,.17)')
      blot.addColorStop(1, 'rgba(92,74,48,0)')
      c.fillStyle = blot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    const damp = c.createLinearGradient(0, 430, 0, 512)
    damp.addColorStop(0, 'rgba(70,56,36,0)')
    damp.addColorStop(1, 'rgba(70,56,36,.34)')
    c.fillStyle = damp
    c.fillRect(0, 430, 256, 82)
  })
}

// A thick strip folded over the rail: a short tail behind, the fold over the top and the long face in front.
// Local frame: x along the rail, +Z toward the lane, origin level with the rail's middle and .024 before it.
function draped(width: number, length: number, phase: number) {
  const across = 22, over = .0285, back = length * .48, thick = .0065
  const rows: [number, number][] = []   // part and share of that part
  for (let i = 0; i <= 8; i++) rows.push([0, i / 8])
  for (let i = 1; i <= 7; i++) rows.push([1, i / 7])
  for (let i = 1; i <= 24; i++) rows.push([2, i / 24])
  const middle = rows.map(([part, t]) => Array.from({ length: across + 1 }, (_, i) => {
    const u = i / across - .5
    if (part === 0) {
      const drop = back * (1 - t)
      return new T.Vector3(u * width * (1 - .05 * Math.sin(drop * 9)), -drop, -.024 - over - .004 * Math.sin(u * 19 + phase) * Math.min(1, drop * 9))
    }
    if (part === 1) {
      const a = Math.PI * (1 - t)
      return new T.Vector3(u * width, over * Math.sin(a), -.024 + over * Math.cos(a))
    }
    const drop = length * t, grow = T.MathUtils.smoothstep(drop, .015, .2)
    const fold = .019 * Math.sin(u * 17 + phase) + .008 * Math.sin(u * 37 + drop * 6) + .004 * Math.sin(u * 9 - drop * 15)
    // The weight draws the sides in at the waist and lets one corner hang lower.
    const narrow = 1 - .11 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (.7 + .3 * Math.sin(phase * 3))
    return new T.Vector3(u * width * narrow + .008 * Math.sin(drop * 11 + phase),
      -drop - t * t * (.022 * u * Math.sin(phase * 2 + 1) + .006 * Math.sin(u * 21)), -.024 + over + (fold + .022) * grow)
  }))
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const stride = across + 1, sheet = rows.length * stride
  const du = new T.Vector3(), dv = new T.Vector3(), n = new T.Vector3()
  for (const side of [1, -1]) for (const [j, [part, t]] of rows.entries()) for (let i = 0; i <= across; i++) {
    du.subVectors(middle[j][Math.min(across, i + 1)], middle[j][Math.max(0, i - 1)])
    dv.subVectors(middle[Math.min(rows.length - 1, j + 1)][i], middle[Math.max(0, j - 1)][i])
    n.crossVectors(dv, du).normalize()
    const p = middle[j][i].clone().addScaledVector(n, side * thick / 2)
    position.push(p.x, p.y, p.z)
    // The print runs down the front face; the tail repeats the plain upper cloth.
    uv.push(i / across, part === 2 ? 1 - .06 - .94 * t : part === 1 ? 1 - .06 * t : .5 + .44 * t)
  }
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, c, b, d)
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < across; i++) {
    const a = j * stride + i
    quad(a, a + stride, a + 1, a + stride + 1)
    quad(sheet + a + 1, sheet + a + stride + 1, sheet + a, sheet + a + stride)
  }
  // Close the rim so the towel has an edge from the side.
  const rim: number[] = []
  for (let i = 0; i < across; i++) rim.push(i)
  for (let j = 0; j < rows.length - 1; j++) rim.push(j * stride + across)
  for (let i = across; i > 0; i--) rim.push((rows.length - 1) * stride + i)
  for (let j = rows.length - 1; j > 0; j--) rim.push(j * stride)
  rim.forEach((a, k) => { const b = rim[(k + 1) % rim.length]; quad(a, b, sheet + a, sheet + b) })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return { geometry, hem: middle[rows.length - 1] }
}

export function hangTowels(scene: T.Scene) {
  const iron = aged('#706753')
  tag(rod(scene, [rail.x, rail.y, 2.42], [rail.x, rail.y, 4.12], .024, iron, 16), 'towel')
  // Two flat-iron brackets screwed to the tiles, each with the rust it has wept, and a cap on each rail end.
  for (const z of [2.57, 4.04]) {
    tag(rod(scene, [rail.wall, rail.y - .005, z], [rail.x, rail.y - .03, z], .009, iron, 8), 'towel')
    tag(rod(scene, [rail.wall, rail.y - .14, z], [rail.x + .02, rail.y - .032, z], .007, iron, 8), 'towel')
    tag(box(scene as unknown as T.Group, [rail.wall - .004, rail.y - .07, z], [.008, .19, .036], iron), 'towel')
    for (const y of [.005, -.145]) tag(rod(scene, [rail.wall - .014, rail.y + y, z], [rail.wall - .006, rail.y + y, z], .008, iron, 8), 'towel')
    const shade = contactShadow(.1, .28, 0)
    shade.rotation.set(0, -Math.PI / 2, 0)
    shade.position.set(rail.wall - .002, rail.y - .08, z)
    scene.add(tag(shade, 'towel'))
  }
  for (const z of [2.42, 4.12]) tag(rod(scene, [rail.x, rail.y, z - .008], [rail.x, rail.y, z + .008], .029, iron, 16), 'towel')
  const thread = new T.MeshStandardMaterial({ color: '#b9ae97', roughness: 1 })
  ;[2.72, 3.2, 3.7].forEach((z, i) => {
    const width = [.37, .42, .39][i], length = .66 + [0, .09, .04][i]
    const { geometry, hem } = draped(width, length, i * 2.3 + .6)
    const map = terry(i)
    const material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .9, roughness: 1, side: T.DoubleSide })
    const cloth = new T.Mesh(geometry, material)
    cloth.position.set(rail.x - .024, rail.y, z)
    cloth.rotation.y = -Math.PI / 2
    scene.add(tag(cloth, 'towel'))
    cloth.name = 'wash-towel-' + i
    // Loose threads along the worn hem move with the cloth.
    const r = random(61 + i)
    for (let k = 0; k < 34; k++) {
      const at = hem[1 + Math.floor(r() * (hem.length - 2))]
      const x = at.x + (r() - .5) * .016
      wire(cloth as unknown as T.Group, [[x, at.y, at.z], [x + (r() - .5) * .006, at.y - .007 - r() * .016, at.z + (r() - .5) * .006]], .0009, thread)
    }
    // Swings in the breeze and when brushed; a tap flicks it (engine/cloth.ts).
    suspend(cloth, width, length, .075, .014, 1.9)
  })
  // A wooden peg holds the middle towel against the draught.
  for (const s of [-1, 1]) {
    const peg = box(scene as unknown as T.Group, [rail.x - .024 + s * .0001 - .031, rail.y + .004, 3.33 + s * .008], [.009, .075, .012], new T.MeshStandardMaterial({ color: '#b48d58', roughness: .8 }))
    peg.rotation.x = s * .09
    tag(peg, 'towel')
  }
}
