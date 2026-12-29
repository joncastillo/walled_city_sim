import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import type { Kit } from './parts'

// Split fish, measured down from the tie. Each section gives drop, half width
// and half thickness in mm. The two loins thin out into a folded tail.
const sections = [
  [0, 3, 2], [9, 12, 6], [26, 21, 10], [45, 26, 12], [53, 25, 10],
  [62, 35, 10], [90, 46, 12], [125, 52, 11], [156, 50, 10],
  [192, 42, 8], [225, 30, 7], [251, 15, 5], [268, 9, 4],
  [276, 12, 2], [291, 27, 1.4], [319, 42, .8],
]

function driedBody(seed: number) {
  const r = random(seed), phase = r() * 6.28
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const sides = 48, half = sides / 2, stride = sides + 1
  // Start on the left edge and run around the cut face, then the skin.
  for (const [row, [drop, width, depth]] of sections.entries()) {
    const bend = 6 * Math.sin(drop / 64 + phase) * drop / 319
    const curl = 10 * Math.sin(drop / 55 + phase) * drop / 319
    for (let j = 0; j <= sides; j++) {
      const a = (j - half) * Math.PI / half, u = Math.cos(a), edge = Math.abs(u)
      const tail = drop >= 276
      const fork = drop === 319 ? 20 * (1 - edge) + Math.sin(37 * u) * 2 : 0
      const ridge = !tail && drop > 53 && j < half ? 1 - .45 * Math.exp(-55 * u * u) : 1
      const fold = tail ? 1.7 * Math.cos(u * 24) : u * bend * .6
      const x = bend + width * u * (1 + .045 * Math.sin(phase + drop / 27) * u)
      const y = -drop + fork + (drop ? Math.sin(phase + row + u * 17) * edge : 0)
      const z = curl + fold - depth * Math.sin(a) * ridge
      positions.push(x / 1000, y / 1000, z / 1000)
      // The back runs around the other half of the texture.
      const across = j <= half ? .25 + u * .245 : .75 - u * .245
      uv.push(across, 1 - (.5 + drop) / 320)
      if (!row || j === sides) continue
      const here = row * stride + j, next = here + 1
      indices.push(here - stride, here, next, here - stride, next, next - stride)
    }
  }
  // Bridge across the cut ends, following the notch between the tail lobes.
  const last = (sections.length - 1) * stride
  for (let j = 0; j < half; j++) {
    const back = sides - j, next = sides - j - 1
    if (j) indices.push(j, j + 1, back, last + j, last + back, last + j + 1)
    if (j < half - 1) indices.push(j + 1, next, back, last + j + 1, last + back, last + next)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function curedSkin() {
  const map = canvasMap(512, 640, c => {
    const r = random(47)
    const flesh = c.createLinearGradient(0, 0, 256, 0)
    for (const [i, shade] of ['#684627', '#cda367', '#a4673d', '#d9b47b', '#684627'].entries())
      flesh.addColorStop(i / 4, shade)
    c.fillStyle = flesh
    c.fillRect(0, 0, 256, 640)
    c.fillStyle = '#755439'
    c.fillRect(0, 548, 256, 92)
    for (let x = 0; x < 256; x += 4) {
      c.strokeStyle = r() < .5 ? '#392b1a88' : '#ecce9580'
      c.beginPath()
      c.moveTo(x, 547)
      c.lineTo(x + r() * 4, 640)
      c.stroke()
    }
    for (let y = 110; y < 506; y += 14 + r() * 6) {
      for (const sign of [-1, 1]) {
        const end = 128 + sign * (78 + r() * 47)
        c.beginPath()
        c.moveTo(128, y)
        c.quadraticCurveTo(128 + sign * 40, y + 4, end, y + 23 + r() * 14)
        c.strokeStyle = '#74341c66'
        c.lineWidth = 6
        c.stroke()
        c.strokeStyle = '#fff0bcaa'
        c.lineWidth = 2
        c.stroke()
      }
      c.fillStyle = '#f2dcac'
      c.fillRect(121 + r() * 3, y, 11, 14)
    }
    for (const x of [65, 191]) {
      c.fillStyle = '#d4b773'
      c.beginPath()
      c.ellipse(x, 54, 16, 9, 0, 0, 7)
      c.fill()
      c.fillStyle = '#443324'
      c.beginPath()
      c.ellipse(x, 54, 11, 6, 0, 0, 7)
      c.fill()
    }
    const skin = c.createLinearGradient(256, 0, 512, 0)
    skin.addColorStop(0, '#60462e')
    skin.addColorStop(.45, '#aba081')
    skin.addColorStop(1, '#534835')
    c.fillStyle = skin
    c.fillRect(256, 0, 256, 640)
    for (let y = 76; y < 545; y += 8) for (let x = 262 + y % 16; x < 510; x += 16) {
      c.beginPath()
      c.arc(x, y, 8, .4, 2.74)
      c.strokeStyle = r() < .5 ? '#fff5d744' : '#33271655'
      c.stroke()
    }
    for (let i = 0; i < 17500; i++) {
      c.fillStyle = r() < .55 ? '#fff6db77' : '#49261155'
      c.fillRect(r() * 512, r() * 640, 1 + r() * 2, 1 + r() * 4)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00065, roughness: .76 })
}

// The drop starts at the rail centre. Keep the twine clear of its underside.
export function saltedFish(k: Kit, x: number, y: number, z: number, straw: T.Material) {
  const skin = curedSkin(), r = random(171)
  for (let i = 0; i < 4; i++) {
    const at = x + i * .12, drop = .052 + r() * .034
    const start = .0122
    k.tube(straw, at, y - (drop + start) / 2, z, .0016, .0016, drop - start, true)
    const fish = k.add(driedBody(83 + i * 97), skin, at, y - drop, z)
    fish.rotation.y = [.48, -.18, -.55, .12][i]
    fish.scale.set(.87 + r() * .12, .89 + r() * .14, 1)
  }
}
