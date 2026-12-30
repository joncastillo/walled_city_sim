import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { wallFinish, withRelief } from '../../../../../materials/wall-finish'

// Study-5, wc-wall-lower. Keep the pink-beige render and the bracket's position.
// The worn corners and water paths are inferred. Dimensions in metres.
const width = .73, height = 2.38
const back = .012 // Beyond the bay's 7 mm skin and its 3 mm stand-off for streaks.
export const wallFace = .075
export const wallX = 14.5 + width / 2
export const wallY = 4.7
export const bracketX = 14.86, bracketY = 5.35
export const armSpacing = .11

export function study5Wall() {
  const depth = wallFace - back
  const shape = new T.BoxGeometry(width, height, depth, 38, 42)
  const p = shape.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const r = random(41)
  const runs = Array.from({ length: 19 }, () => ({
    x: (r() - .5) * width, length: .18 + r() ** 2 * 1.65, spread: .009 + r() * .034,
  }))
  const fall = (distance: number, scale: number) => Math.exp(-((distance / scale) ** 2))
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const top = height / 2 - y, foot = height / 2 + y
    const edge = Math.min(width / 2 - Math.abs(x), top, foot)
    // Cut back the exposed edges. Use the same profile on the returns so the corners stay closed.
    const grain = Math.sin(63 * y + 19 * x) * Math.cos(37 * y - 81 * x)
    const chip = fall(edge, .013) * (.006 + .004 * grain)
    if (p.getZ(i) > 0) p.setZ(i, depth / 2 - chip)

    let dirt = .29 * fall(foot, .13 + .04 * grain) + .12 * fall(top, .09)
    for (const run of runs) {
      dirt += .145 * fall(x - run.x + .005 * grain, run.spread) * fall(top, run.length)
    }
    // Iron stains start under the two feet of the rag bracket, in photo coordinates.
    const drop = bracketY - wallY - y
    const offset = Math.abs(x - (wallX - bracketX)) - armSpacing
    const rust = fall(offset + .004 * grain, .021 + .012 * Math.max(0, drop)) * fall(drop, drop < 0 ? .035 : .62)
    const tone = 1 - Math.min(.52, dirt) - 14 * chip
    colors.setXYZ(i, tone * (1 - .18 * rust), tone * (1 - .42 * rust), tone * (1 - .56 * rust))
  }
  shape.setAttribute('color', colors)
  const finish = withRelief(wallFinish('exterior', 41, '#b39a8a'))
  finish.vertexColors = true
  finish.flatShading = true
  const wall = new T.Group()
  const skin = new T.Mesh(shape, finish)
  skin.position.z = back + depth / 2
  wall.add(skin)
  return wall
}
