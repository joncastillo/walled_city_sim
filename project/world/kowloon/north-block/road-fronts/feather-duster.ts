import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tone, type Kit } from './parts'

function plumage() {
  const map = canvasMap(64, 256, c => {
    const r = random(921)
    c.fillStyle = '#ded7cb'
    c.fillRect(0, 0, 64, 256)
    for (let y = -40; y < 256; y += 2) for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(32, y)
      c.quadraticCurveTo(32 + side * 24, y + 12, 32 + side * 34, y + 36)
      c.strokeStyle = r() < .4 ? '#ffeed577' : '#27171066'
      c.lineWidth = 1 + r()
      if (r() < .065) c.globalCompositeOperation = 'destination-out'
      c.stroke()
      c.globalCompositeOperation = 'source-over'
    }
    c.fillStyle = '#fff2cd'
    c.fillRect(30, 0, 4, 222)
  })
  return new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .78, alphaTest: .45, side: T.DoubleSide })
}

// Each rank fans out from the cane in separate sectors. The vane bends
// down at its tip and folds back on either side of the quill.
function head(seed: number) {
  const r = random(seed), rows = 11, count = 16
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const shades = ['#703719', '#38251d', '#b47b40', '#90381c', '#50301e'].map(s => new T.Color(s))
  for (let row = 0; row < rows; row++) for (let i = 0; i < count; i++) {
    const a = (i + row * .43) * Math.PI * 2 / count
    const tint = shades[Math.floor(r() * shades.length)]
    const length = .119 + r() * .016
    const sweep = .054 - row * .002
    for (let step = 0; step <= 8; step++) {
      const t = step / 8, radius = .0072 + sweep * (1 - (1 - t) ** 2)
      const width = Math.min(.010, radius * .17) * (.09 + Math.sin(Math.PI * t) ** .55)
      const drop = row * .019 + length * t
      for (const side of [-1, 0, 1]) {
        const distance = radius - Math.abs(side) * width * .19
        const across = side * width
        positions.push(distance * Math.cos(a) - across * Math.sin(a), -drop, distance * Math.sin(a) + across * Math.cos(a))
        const light = (.43 + t * .72) * (side ? .84 : 1.18)
        colors.push(tint.r * light, tint.g * light, tint.b * light)
        uv.push(.5 + side * .49, 1 - t)
        const n = positions.length / 3 - 1
        if (step && side !== -1) indices.push(n - 4, n - 1, n, n - 4, n, n - 3)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function dusters(k: Kit, first: number, z: number) {
  const feathers = plumage(), cane = tone('#a8884e', .6, 2), binding = tone('#73301b')
  for (let i = 0; i < 2; i++) {
    const x = first + i * .2, y = 2.02 - i * .05
    k.tube(tone('#3b3d3a', .6), x, (2.0728 + y) / 2, z, .003, .003, 2.0728 - y, true)
    k.tube(cane, x, y - .275, z, .007, .007, .55)
    for (let j = 0; j < 6; j++)
      k.tube(binding, x, y - .329 - j * .005, z, .009, .009, .0048, true)
    k.add(head(66 + i), feathers, x, y - .36, z)
  }
}
