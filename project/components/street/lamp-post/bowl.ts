import * as T from 'three'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { once } from './finishes'
import { loft, type Section } from './shapes'

// The pressed bowl sits under the steel frame. Fade the ribs into the rounded ends.
// Each ridge has a long slope and a short return, so the highlights move with the walker.
export const bowl = once(() => {
  const sections: Section[] = []
  const lip = -.0243
  function section(t: number, ridge = 0) {
    const z = -.17 + t * .48
    const fullness = Math.sqrt(1 - Math.abs(2 * t - 1) ** 3)
    const width = .009 + (.131 + ridge) * fullness
    const depth = .004 + (.099 + ridge) * fullness
    sections.push([z, width, lip - depth, lip - depth * .13, lip])
  }
  section(0)
  section(.006)
  const rings = lightGraphics ? 10 : 20
  for (let i = 0; i < rings; i++) {
    section(.03 + .94 * i / rings)
    section(.03 + .94 * (i + .72) / rings, .0024)
    if (!lightGraphics) section(.03 + .94 * (i + .8) / rings, .0022)
  }
  section(.97)
  section(.994)
  section(1)
  const body = loft(sections, lightGraphics ? 20 : 32, .35, .83)
  // Map by distance so the pitch stays constant around the ends and across detail levels.
  const { position, uv } = body.attributes
  for (let i = 0; i < position.count; i++) uv.setY(i, (position.getZ(i) + .17) / .48)
  return body
})

// Fine longitudinal flutes catch light across the larger transverse ribs.
export const prisms = once(() => {
  const map = canvasMap(256, 8, c => {
    for (let x = 0; x < 256; x++) {
      const value = 128 - 122 * Math.cos(x * Math.PI / 4)
      c.fillStyle = 'rgb(' + value + ',' + value + ',' + value + ')'
      c.fillRect(x, 0, 1, 8)
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
})

// The low point is at u = .75. The frame shades the rim and dirt settles in the trough.
export const refractor = once(() => {
  const map = canvasMap(256, 256, c => {
    const edge = c.createLinearGradient(0, 0, 256, 0)
    edge.addColorStop(0, '#847f70')
    edge.addColorStop(.5, '#847f70')
    edge.addColorStop(.58, '#d3d1c5')
    edge.addColorStop(.75, '#fff9df')
    edge.addColorStop(.92, '#d3d1c5')
    edge.addColorStop(1, '#847f70')
    c.fillStyle = edge
    c.fillRect(0, 0, 256, 256)
    const ends = c.createLinearGradient(0, 0, 0, 256)
    ends.addColorStop(0, '#57493499')
    ends.addColorStop(.22, '#57493400')
    ends.addColorStop(.78, '#57493400')
    ends.addColorStop(1, '#57493499')
    c.fillStyle = ends
    c.fillRect(0, 0, 256, 256)
    const r = random(53)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? '#5a513c60' : '#241f16a0'
      c.beginPath()
      c.ellipse(192 + (r() - r()) * 42, (1 - r() * r()) * 256, .3 + r(), .4 + r() * 2, r() * Math.PI, 0, 7)
      c.fill()
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  return map
})
