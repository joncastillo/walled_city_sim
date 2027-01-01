import * as T from 'three'
import { random } from '../../../../engine/objects'

// A crushed cigarette end along +x, in metres. One skin runs from the
// filter face to the ash so the paper and filter have no internal caps.
export function cigarette(long: number, bend: number, flat: number, stain: number, ash: number, seed: number) {
  const noise = random(seed)
  const sides = 24
  const points: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const grime = new T.Color('#3d3122')
  const torn = Array.from({ length: sides }, () => noise() * .0009)
  const twist = noise() * 6.28
  let rings = 0

  // The pressed middle spreads sideways. The lower edge stays on the floor.
  function ring(x: number, radius: number, tone: string, grain: number, ragged = 0) {
    const start = points.length / 3
    const base = new T.Color(tone).lerp(grime, stain * .65)
    for (let j = 0; j < sides; j++) {
      const angle = j * 2 * Math.PI / sides
      const u = x + ragged * torn[j]
      const pinch = Math.max(0, 1 - Math.abs(u / long - .55) * 2)
      const ridge = Math.cos(angle * 5 + twist + u * 190)
      const crumple = 1 + pinch * (.13 * ridge - .1 * noise()) + grain * (noise() - .5) * .18
      const height = .0039 * flat * (1 - pinch * .48)
      const width = .0044 + .0012 * pinch
      const y = height * (1 + radius * Math.cos(angle)) * crumple
      const z = bend * Math.sin((u + .012) * 90) + width * radius * Math.sin(angle) * crumple
      points.push(u, y, z)
      uv.push(u, j / sides)
      const fleck = noise() < .12 ? 1.6 : 0
      base.clone().multiplyScalar(1 + grain * (noise() + fleck - .65) + .12 * pinch * ridge).toArray(colors, start * 3 + j * 3)
      if (rings) {
        const a = start + j, b = start + (j + 1) % sides
        indices.push(a - sides, b - sides, a, a, b - sides, b)
      }
    }
    rings++
  }

  function cap(first: boolean, tone: string) {
    const start = first ? 0 : (rings - 1) * sides
    const centre = points.length / 3
    const x = points[3 * start]
    points.push(x, .0039 * flat, bend * Math.sin((x + .012) * 90))
    uv.push(x, .5)
    new T.Color(tone).toArray(colors, centre * 3)
    for (let j = 0; j < sides; j++) {
      const a = start + j, b = start + (j + 1) % sides
      indices.push(centre, first ? b : a, first ? a : b)
    }
  }

  ring(-.012, .72, '#9c7847', .65)
  ring(-.0118, .96, '#cfb280', .45)
  for (let i = 0; i < 12; i++) ring(-.0115 + .001 * i, 1, '#ab7137', .58)
  ring(-.00025, 1, '#704524', .25)
  ring(0, 1, '#e2d5ad', .15)
  for (let i = 1; i <= 12; i++) ring((long - .003) * i / 12, 1, '#c9bfa6', .23)
  ring(long - .002, .98, '#a7885e', .3, .6)
  ring(long - .001, .94, '#623e25', .45, 1)
  ring(long, .91, '#271c15', .7, 1)
  ring(long + ash * .5, .84, '#625a50', .95, 1)
  ring(long + ash * .8, .66, '#8a8173', 1, 1)
  ring(long + ash * .8, .36, '#413933', .9, .3)
  cap(true, '#835b33')
  cap(false, '#231d18')
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}
