import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Wheel centres and radii in metres, from wheel() in model.py.
const axleOffset = (x: number) => x - (x > 0 ? 1.96 : -1.27)
const centre = .377

// The rolled lip was turned inside out on export. The disc ends at .206 m.
// Check the crest normal so a corrected model will keep its own winding.
function faceLipOut(geometry: T.BufferGeometry, radii: number[]) {
  const index = geometry.index
  if (!index) return
  const { position, normal } = geometry.attributes
  const crest = radii.findIndex(r => Math.abs(r - .226) < .0001)
  if (crest < 0 || normal.getZ(crest) * position.getZ(crest) >= 0) return
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    if (Math.max(radii[a], radii[b], radii[c]) <= .207) continue
    index.setX(i, b)
    index.setX(i + 1, a)
  }
  geometry.computeVertexNormals()
}

function wheelMap(rim: boolean) {
  return canvasMap(512, 512, c => {
    const rand = random(rim ? 302 : 303)
    // Work in millimetres on the face of the wheel.
    c.translate(256, 256)
    c.scale(.64, .64)
    const base = c.createRadialGradient(0, 0, 0, 0, 0, 400)
    const stops: [number, string][] = rim ? [
      [48, '#4e4335'], [90, '#ac9c77'], [118, '#c3b68e'], [168, '#b3a580'],
      [201, '#746347'], [211, '#887655'], [224, '#cabc96'], [238, '#978566'],
    ] : [
      [231, '#191816'], [250, '#37332e'], [281, '#433e37'], [293, '#302e2a'],
      [318, '#393633'], [340, '#302e2b'], [359, '#49443c'], [375, '#272624'],
    ]
    for (const [radius, colour] of stops) base.addColorStop(radius / 400, colour)
    c.fillStyle = base
    c.fillRect(-400, -400, 800, 800)

    if (rim) {
      // Brake dust caught around the six nuts and the edges of the hand holes.
      for (let i = 0; i < 12; i++) {
        const hole = i % 2 === 1, x = hole ? 132 : 78, radius = hole ? 27 : 10
        const dirt = c.createRadialGradient(x, 0, radius - 2, x, 0, radius + 14)
        dirt.addColorStop(0, '#392412dc')
        dirt.addColorStop(.4, '#63381349')
        dirt.addColorStop(1, '#63411a00')
        c.fillStyle = dirt
        c.fillRect(x - 50, -50, 100, 100)
        c.rotate(Math.PI / 6)
      }
    } else {
      // Fine mould ribs between the two raised bands on the sidewall.
      for (let i = 0; i < 240; i++) {
        c.rotate(Math.PI / 120)
        c.fillStyle = '#17161366'
        c.fillRect(300, 0, 29, 2)
      }
    }
    // Broken kerb scuffs along the high points, with small chips on the steel.
    for (let i = 0; i < 85; i++) {
      const a = rand() * Math.PI * 2
      c.strokeStyle = rim ? '#53331999' : '#a2927338'
      c.lineWidth = .6 + rand() * 3
      c.beginPath()
      c.arc(0, 0, (rim ? 219 : 336) + rand() * 15, a, a + rand() ** 3 * .24)
      c.stroke()
    }
    const pixels = c.getImageData(0, 0, 512, 512)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = (rand() - .5) * (rim ? 17 : 12)
      for (let j = 0; j < 3; j++) pixels.data[i + j] += grain
    }
    c.putImageData(pixels, 0, 0)
  })
}

// Prepare each shared mesh once, before any bus instances use it.
export function dressWheel(geometry: T.BufferGeometry, material: T.MeshStandardMaterial, rim: boolean) {
  const p = geometry.attributes.position
  const uv = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
  const radii = []
  for (let i = 0; i < p.count; i++) {
    const x = axleOffset(p.getX(i)), y = p.getY(i) - centre
    uv.setXY(i, .5 + x / .8, .5 + y / .8)
    radii.push(Math.hypot(x, y))
  }
  geometry.setAttribute('uv', uv)
  if (rim) faceLipOut(geometry, radii)
  const finish = material.clone()
  finish.color.set(0xffffff)
  finish.map = wheelMap(rim)
  return finish
}
