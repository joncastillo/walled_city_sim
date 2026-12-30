import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { wallFinish } from '../../../materials/wall-finish'
import { casement } from './index'

type Window = { x: number, width: number, bars: boolean, open?: boolean }
const edge = .055

// Cross-section in metres, looking along the sill. The fall carries water out past a
// chamfered nose. A groove underneath breaks its path back towards the render.
function sillProfile(width: number) {
  const profile = new T.Shape()
  profile.moveTo(-.024, 0)
  profile.lineTo(-.136, -.012)
  profile.lineTo(-.141, -.018)
  profile.lineTo(-.141, -.048)
  profile.lineTo(-.137, -.052)
  profile.lineTo(-.121, -.052)
  profile.lineTo(-.117, -.045)
  profile.lineTo(-.111, -.045)
  profile.lineTo(-.107, -.052)
  profile.lineTo(-.024, -.052)
  profile.closePath()
  const shape = new T.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false })
  return shape.rotateY(Math.PI / 2).translate(-width / 2, 0, 0)
}

// A diffuse wet edge and finer runs at the ends of each sill, in the same coordinates as the openings.
function runoff(width: number, height: number, windows: Window[], drop: number, seed: number) {
  const map = canvasMap(512, 384, ctx => {
    const r = random(seed)
    ctx.scale(512 / width, 384 / height)
    ctx.translate(width / 2, 0)
    function stain(x: number, y: number, spread: number, length: number) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(spread, length)
      const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
      wash.addColorStop(0, 'rgba(68,47,29,.32)')
      wash.addColorStop(1, 'rgba(81,59,34,0)')
      ctx.fillStyle = wash
      ctx.fillRect(-1, 0, 2, 1)
      ctx.restore()
    }
    for (const w of windows) {
      stain(w.x, drop, w.width * .85, .21)
      for (const side of [-1, 1]) {
        const end = w.x + side * (w.width / 2 + edge - .012)
        stain(end, drop, .079, .25 + r() * .33)
        for (let i = 0; i < 7; i++) stain(end + (r() - .5) * .075, drop, .005 + r() * .014, .09 + r() * .64)
      }
    }
    for (let i = 0; i < 65; i++) stain((r() - .5) * width, 0, .008 + r() ** 2 * .09, .05 + r() ** 2 * .48)
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false })
}

/** Render around a row of steel windows. Metres, +z out, x centred on the structural wall. */
export function windowWall(width: number, bottom: number, top: number, windows: Window[], base: number, height: number, seed: number) {
  const group = new T.Group()
  const panel = new T.Shape()
  panel.moveTo(-width / 2, bottom)
  panel.lineTo(width / 2, bottom)
  panel.lineTo(width / 2, top)
  panel.lineTo(-width / 2, top)
  panel.closePath()
  const stone = wallFinish('exterior', 319, '#c4b094')
  windows.forEach((w, i) => {
    // The steel frame extends 35 mm past the glass. Leave another 2 mm for the joint.
    const half = w.width / 2 + .037, foot = base - .037, head = base + height + .037
    const opening = new T.Path()
    opening.moveTo(w.x - half, foot)
    opening.lineTo(w.x - half, head)
    opening.lineTo(w.x + half, head)
    opening.lineTo(w.x + half, foot)
    opening.closePath()
    panel.holes.push(opening)
    const frame = casement(w.width, height, 61 + i, { bars: w.bars, open: w.open, sill: false })
    frame.position.set(w.x, base, .002)
    const sill = new T.Mesh(sillProfile(w.width + 2 * edge), stone)
    sill.position.set(w.x, foot, 0)
    group.add(frame, sill)
  })
  const render = new T.ExtrudeGeometry(panel, { depth: .02, bevelEnabled: false })
  render.translate(0, 0, .002)
  group.add(new T.Mesh(render, wallFinish('exterior', 311, '#d2b490')))
  const film = new T.ShapeGeometry(panel)
  const { position, uv } = film.attributes
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i) / width, (position.getY(i) - bottom) / (top - bottom))
  }
  const dirt = new T.Mesh(film, runoff(width, top - bottom, windows, top - base + .037, seed))
  dirt.position.z = .023
  group.add(dirt)
  return group
}
