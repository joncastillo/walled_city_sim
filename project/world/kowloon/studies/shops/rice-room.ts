// The shell of the rice store, after P39: worn floor, limewashed walls, ceiling and the back wall with
// the passage mouth left open. The wear and fittings are inferred from shops of the period.
import { T, box, rod, plaster, place, random, canvasMap, wire } from './kit'
import { brokenArris } from '../../../../components/architecture/wall-decay/arris'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { concreteFloor } from '../../../../materials/concrete'
import { glossy } from '../../../../materials/shop-reflection'

import { roomWash } from './rice-wash'
export { limewash } from './rice-wash'

// Grime gathered where a surface meets another: dark along the lower edge of the strip, fading out.
function crease(length: number) {
  const map = canvasMap(256, 32, c => {
    const r = random(Math.round(length * 100))
    const fade = c.createLinearGradient(0, 0, 0, 32)
    fade.addColorStop(0, '#0c090500')
    fade.addColorStop(1, '#0c0905e0')
    c.fillStyle = fade
    c.fillRect(0, 0, 256, 32)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 5 ? '#14100a90' : '#8a7c5a80'
      c.fillRect(r() * 256, 32 - r() ** 3 * 14, 1 + r() * 3, 1 + r() * 2)
    }
  })
  const strip = new T.Mesh(new T.PlaneGeometry(length, .09), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  strip.raycast = () => {}
  return strip
}

function wornEdge(wall: T.Mesh, side: '+x' | '-x', seed: number, height: number) {
  brokenArris(wall, [side, '+z'], { from: -1.29, to: height - 1.3, seed, deepest: .019 })
  // Sample a wall-thickness strip on the return instead of squeezing a whole wall onto it.
  const { width, depth } = (wall.geometry as T.BoxGeometry).parameters
  const { normal, uv } = wall.geometry.attributes
  const axis = width < depth ? 2 : 0
  const scale = Math.min(width, depth) / Math.max(width, depth)
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(normal.getComponent(i, axis)) > .5) uv.setX(i, .5 + (uv.getX(i) - .5) * scale)
  }
}

export function room(g: T.Group, back: number) {
  const floor = concreteFloor()
  floor.color.set('#857c6c')
  floor.roughness = .55
  box(g, [0, -.04, back / 2], [3.3, .08, -back], floor)
  // The left wall is limewash, much paler than the rest.
  const depth = -back
  const left = box(g, [-1.71, 1.3, back / 2], [.12, 2.6, depth], roomWash(depth, '#b2ad9d', 7, 'damp'))
  const right = box(g, [1.71, 1.3, back / 2], [.12, 2.6, depth], roomWash(depth, '#6e695c', 8))
  const west = box(g, [-1.36, 1.3, back - .06], [.82, 2.6, .12], roomWash(.82, '#a9a494', 9))
  const east = box(g, [.86, 1.3, back - .06], [1.82, 2.6, .12], roomWash(1.82, '#69655a', 11))
  // Cut into the plaster at the two entrances. Stop below the lintel at the passage.
  wornEdge(left, '+x', 391, 2.4)
  wornEdge(right, '-x', 392, 2.4)
  wornEdge(west, '+x', 393, 2.08)
  wornEdge(east, '-x', 394, 2.08)
  box(g, [-.5, 2.35, back - .06], [.9, .5, .12], roomWash(.9, '#605c52', 13, 'lintel'))
  box(g, [0, 2.66, (back - .12) / 2], [3.54, .12, -back + .12], plaster('#4a4338', 9))

  // Leave the chipped corners clear. The floor strips start beyond the 14 mm cement face.
  const end = depth / 2 - .025
  plinth(left, '+x', -end, end, -1.299, .09, 391, '#756e60')
  plinth(right, '-x', -end, end, -1.299, .09, 392, '#655e52')
  for (const [length, x, z, yaw] of [
    [depth - .13, -1.634, back / 2 + .04, Math.PI / 2], [depth - .13, 1.634, back / 2 + .04, -Math.PI / 2],
    [.65, -1.3, back + .002, 0], [1.6, .86, back + .002, 0],
  ]) {
    if (!yaw) place(g, crease(length), x, .046, z, 0)
    const flat = place(g, new T.Group(), x, .0035, z, yaw)
    const laid = crease(length)
    laid.rotation.x = -Math.PI / 2
    laid.position.z = .045
    flat.add(laid)
  }

  // Trodden scraps, grit and rice spilt across the floor, and the dark stains by the passage mouth.
  const q = random(777), at = new T.Object3D(), tone = new T.Color()
  const bits = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: .9 }), 520)
  for (let i = 0; i < 520; i++) {
    const rice = i < 340, scrap = i >= 480
    at.position.set(rice ? .05 - q() ** 2 * 1.2 : -1.6 + q() * 1.7, .0015, rice ? -.75 - q() ** 2 * .8 : -.05 - q() * depth * .95)
    if (rice) at.scale.set(.008, .003, .0035)
    else if (scrap) at.scale.set(.012 + q() * .035, .0015, .01 + q() * .025)
    else at.scale.set(.004 + q() * .012, .003, .004 + q() * .01)
    at.rotation.y = q() * 6.3
    at.updateMatrix()
    bits.setMatrixAt(i, at.matrix)
    bits.setColorAt(i, tone.set(rice ? '#cfc8ae' : scrap ? ['#b9b19a', '#8a4a30', '#7a6a48'][i % 3] : ['#2a261e', '#6a604c', '#17140f'][i % 3]))
  }
  bits.raycast = () => {}
  g.add(bits)
  const stain = canvasMap(256, 256, c => {
    const s = random(778)
    for (let i = 0; i < 70; i++) {
      const x = 40 + s() * 176, y = 40 + s() * 176, reach = 6 + s() ** 2 * 34
      const spot = c.createRadialGradient(x, y, 0, x, y, reach)
      spot.addColorStop(0, '#0a080488')
      spot.addColorStop(.7, '#0a080430')
      spot.addColorStop(1, '#0a080400')
      c.fillStyle = spot
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  })
  const marks = new T.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: .35 })
  for (const [x, z, size] of [[-.55, -1.75, 1], [-.75, -.55, .8], [-.25, -1, .65]]) {
    const mark = place(g, new T.Mesh(new T.PlaneGeometry(size, size), marks), x, .002, z, x * 7)
    mark.rotation.set(-Math.PI / 2, 0, x * 7)
  }

  // Old electrics on the pale wall: a porcelain switch, its conduit and saddles, and sagging flex.
  const brown = glossy({ color: '#2c1c12' }, .25), pipe = glossy({ color: '#5c594c' }, .25)
  box(g, [-1.642, 1.32, -.16], [.016, .13, .09], '#4a3020')
  rod(g, [-1.64, 1.32, -.16], [-1.61, 1.32, -.16], .026, brown, 16)
  rod(g, [-1.61, 1.32, -.16], [-1.59, 1.335, -.16], .006, brown, 8)
  rod(g, [-1.638, 1.385, -.16], [-1.638, 2.48, -.16], .009, pipe, 10)
  rod(g, [-1.638, 2.48, -.16], [-1.638, 2.5, back + .05], .009, pipe, 10)
  for (const y of [1.5, 1.95, 2.4]) box(g, [-1.64, y, -.16], [.01, .012, .036], '#7a7668')
  wire(g, [[-1.638, 2.48, -.16], [-1.6, 2.2, -.42], [-1.63, 2.36, -.8], [-1.6, 2.3, -1.1], [-1.64, 2.5, -1.45]], .0045, '#15120e')
}
