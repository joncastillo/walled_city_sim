import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Fine scratches scatter the highlights, especially where fingers turn the rim.
let finish: T.Texture | undefined
function scuffs() {
  return finish ??= canvasMap(512, 512, c => {
    const r = random(830)
    c.fillStyle = '#696969'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    for (let i = 0; i < 1300; i++) {
      c.rotate(r() * Math.PI * 2)
      const radius = i % 3 ? 148 + r() * 94 : r() * 150
      const length = 2 + r() ** 3 * 40
      c.strokeStyle = r() < .25 ? '#27272755' : '#eeeeee55'
      c.lineWidth = .5 + r() ** 3 * 2
      c.beginPath()
      c.moveTo(radius, 0)
      c.lineTo(radius + (r() - .5) * length, length)
      c.stroke()
    }
  })
}

// Metres from the bottom of the skirt. Unroll the skirt into the outer
// part of the texture disc so scratches continue over the rolled edge.
export function jarLid(half: number, seed: number) {
  const radius = half * .84
  const ribs = half < .06 ? 40 : 56
  const steps = ribs * 4
  // Radius, height, texture radius, grip relief and edge wear.
  const profile = [
    [half * .79, .003, .49, 0, 0],
    [half * .79, .0006, .486, 0, 0],
    [radius, 0, .48, 0, .2],
    [radius + .0018, .0007, .475, 0, .5],
    [radius + .002, .002, .47, 0, .6],
    [radius, .0035, .46, 0, 0],
    [radius, .0045, .455, 1, .1],
    [radius, .024, .36, 1, .25],
    [radius, .0255, .354, 0, .1],
    [radius - .0005, .029, .34, 0, .35],
    [radius * .96, .032, .325, 0, .85],
    [radius * .91, .033, .31, 0, 1],
    [radius * .87, .0325, .298, 0, .45],
    [radius * .83, .03, .284, 0, 0],
    [radius * .79, .0295, .27, 0, 0],
  ]
  const positions: number[] = [], colours: number[] = [], uv: number[] = [], indices: number[] = []
  const r = random(seed)
  const red = new T.Color('#a3170f').multiplyScalar(.92 + r() * .16)
  const worn = new T.Color('#db8160')
  const phase = r() * Math.PI * 2
  for (let i = 0; i < steps; i++) {
    const a = i * Math.PI * 2 / steps
    const x = Math.sin(a), z = Math.cos(a)
    const grip = i % 4 === 0 ? 1 : i % 2 ? .12 : 0
    const rub = Math.max(0, .45 + .35 * Math.sin(a * 3 + phase) + .2 * Math.cos(a * 7))
    profile.forEach(([base, y, scale, relief, wear], j) => {
      const reach = base + relief * grip * .0016
      positions.push(x * reach, y, z * reach)
      uv.push(.5 + x * scale, .5 + z * scale)
      const fade = rub * (wear + relief * grip * .45) * (.12 + r() * .36)
      colours.push(...red.clone().lerp(worn, fade).toArray())
      const p = i * profile.length + j, q = ((i + 1) % steps) * profile.length + j
      if (j + 1 < profile.length) indices.push(p, q, p + 1, q, q + 1, p + 1)
      else indices.push(p, q, steps * profile.length)
    })
  }
  positions.push(0, .031, 0)
  colours.push(...red.toArray())
  uv.push(.5, .5)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const map = scuffs()
  const lid = new T.Mesh(geo, new T.MeshStandardMaterial({
    vertexColors: true, roughness: .82, roughnessMap: map, bumpMap: map, bumpScale: .00008,
  }))
  lid.castShadow = lid.receiveShadow = true
  return lid
}
