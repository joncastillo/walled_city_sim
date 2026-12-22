// The three rooms added on the old roof. The bare cement uses the reference
// for the north-west tenement. The patched walls and room plans are inferred.
import * as T from 'three'
import { box, glow, rod, wire } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { reclaimed } from '../../../../materials/reclaimed'
import { aged } from '../../../../materials/oxidation'
import { stand, type Piece } from '../../interiors/furnishing'
import { rearWall, streetWindow, top, bays, corridor, doorZ, lot, stair, type Kind } from './plan'
import { solids } from './walk'
import { finishFurniture } from './apartment/layouts/finish'
import { windowFrame } from './window'
import { chest, tune } from './apartment/rooms/living/chest'
import { linen } from './apartment/rooms/living/linen'

export function patchedFront(g: T.Group, low: number, high: number, cement: T.Material) {
  const x = lot.east, depth = .144
  const panel = (a: number, b: number, bottom: number, top: number, material = cement) =>
    box(g, [x + depth / 2, (bottom + top) / 2, (a + b) / 2], [depth, top - bottom, b - a], material)
  let at = lot.north
  for (const i of bays.keys()) {
    // The patched parapet retains three salvaged frames of different sizes.
    const {mid, width, sill, head} = streetWindow(top-1,i)
    const a = mid - width / 2, b = mid + width / 2
    panel(at, a, low, high)
    panel(a, b, low, sill)
    panel(a, b, head, high, reclaimed(i))
    const frame = windowFrame(width, head - sill, i + 2)
    frame.position.set(x, sill, mid)
    g.add(frame)
    box(g, [x + .182, sill - .03, mid], [.076, .06, width + .12], cement)
    at = b
  }
  panel(at, lot.south, low, high)
}

// The two flights have the same rise as the lower concrete stair. Cut
// each stringer to the landing edge, keeping its ends vertical.
export function stringers(g: T.Group, y: number, h: number, iron: T.Material) {
  const run = stair.turn - stair.landing
  for (const returning of [false, true]) {
    // A notched steel cheek seats each tread on its last 60 mm.
    const side = new T.Shape()
    side.moveTo(0, -.165)
    side.lineTo(run, h / 2 - .165)
    for (let i = 8; i > 0; i--) {
      const step = i * stair.tread, height = i * h / 16 - .055
      side.lineTo(step, height)
      side.lineTo(step - .06, height)
      side.lineTo(step - .06, height - .06 * h / (2 * run))
    }
    side.lineTo(0, -.055)
    side.closePath()
    for (const edge of [stair.inner + .15, stair.divide - .14]) {
      const beam = new T.Mesh(new T.ExtrudeGeometry(side, { depth: .064, bevelEnabled: false }), iron)
      if (returning) {
        beam.rotation.y = Math.PI
        beam.position.set(stair.turn, y + h / 2, edge + 1.134)
      } else beam.position.set(stair.landing, y, edge - .032)
      g.add(beam)
    }
  }
}

export function patchedHall(g: T.Group, y: number, ceiling: number) {
  const iron = aged('#725342'), timber = reclaimed(3)
  const wall = corridor - .05
  // Old formwork left as studs beside the doors, nailed battens and
  // surface wiring. Keep the full width of the original openings.
  for (const b of bays.keys()) {
    const centre = doorZ(b), from = bays[b][0] + .1, end = centre - .52
    for (const z of [from, end, centre + .52]) {
      box(g, [wall - .034, (y + ceiling) / 2, z], [.068, ceiling - y, .066], timber)
      for (const height of [.24, 1.31, 2.15])
        rod(g, [wall - .068, y + height, z], [wall - .076, y + height, z], .008, iron)
    }
    for (const height of [.32, 1.75])
      box(g, [wall - .02, y + height, (from + end) / 2], [.04, .064, end - from - .066], timber)
    const width = end - from - .066
    for (let j = 0; j < 5; j++) {
      const z = from + .033 + width * (j + .5) / 5
      box(g, [wall - .01, y + 1.035, z], [.02, 1.366, width / 5 - .005], reclaimed(j + b))
    }
    box(g, [wall - .045, y + 2.095, centre], [.09, .09, .974], reclaimed(b))
    const z = centre - .71
    box(g, [wall - .053, y + 1.36, z], [.066, .27, .19], iron)
    rod(g, [wall - .086, y + 1.39, z], [wall - .107, y + 1.39, z], .069, '#252523', 16)
    rod(g, [wall - .107, y + 1.39, z], [wall - .11, y + 1.39, z], .053, '#c0b798', 16)
    wire(g, [[wall - .067, y + 1.495, z], [wall - .09, y + 1.8, z + .02],
      [wall - .105, ceiling - .19, z]], .011, '#282722')
  }
  for (const z of [-17.56, -14.45, -11.37, -8.85]) {
    const rear = rearWall(z)
    box(g, [(rear - 7.58) / 2, ceiling - .064, z], [-7.58 - rear, .128, .08], timber)
    rod(g, [wall - .105, ceiling - .128, z], [wall - .105, ceiling - .19, z], .009, iron)
  }
  rod(g, [wall - .105, ceiling - .19, lot.north], [wall - .105, ceiling - .19, stair.inner - .05], .014, iron)
  // A run of cable looped between the exposed joists.
  wire(g, [[-8.3, ceiling - .128, -17.56], [-8.32, ceiling - .31, -16.1],
    [-8.3, ceiling - .128, -14.45], [-8.24, ceiling - .25, -13.3],
    [-8.3, ceiling - .128, -11.37], [-8.31, ceiling - .33, -10.1],
    [-8.3, ceiling - .128, -8.85]], .012, '#30291e')
}

export function annex(g: T.Group, n: number, bay: number, kind: Kind, y: number, ceiling: number) {
  const x = corridor + .05, z = bays[bay][0] + .05, south = bays[bay][1] - .05
  const wood = reclaimed(1), iron = aged('#655143')
  const seed = 72 + bay
  // A sheet partition screens the sleeping nook from the shared entrance.
  const split = x + 3.51, edge = z + [1.82, 1.72, 1.93][bay]
  for (const at of [edge + .03, south - .03])
    box(g, [split, (y + ceiling) / 2, at], [.07, ceiling - y, .06], wood)
  for (const h of [.085, 1.96]) box(g, [split, y + h, (edge + south) / 2], [.07, .08, south - edge - .12], wood)
  const length = south - edge - .12
  const sheet = aged(['#8f7663', '#72817d', '#8e8478'][bay])
  box(g, [split, y + 1.0225, (edge + south) / 2], [.012, 1.795, length], sheet)
  for (let at = edge + .095; at < south - .08; at += .074)
    box(g, [split - .013, y + 1.0225, at], [.014, 1.795, .023], sheet)
  solids[n].push([split - .035, split + .035, edge, south])

  const items: Piece[] = [
    ['tubebunk', x + 4.6, z + 2.56, 's', 1.85, .82],
    ['boxes', x + 3.18, z + 2.78, 's', .38, .36],
    ['bags', x + 2.56, south - .03, 's', 0, 0, .22],
    ['loft', x + 2.31, z + .14, 'n', 0, 0],
  ]
  if (kind === 'washer') {
    items.push(['washer', x + 1.8, z + .36, 'n', .6, .56],
      ['drawers', x + 2.7, z + .24, 'n', .83, .44],
      ['radio', x + 2.7, z + .24, 'n', 0, 0, .755],
      ['table', x + 2.31, z + 2.57, 's', .63, .64, .007],
      ['stool', x + 2.86, z + 2.39, 's', .3, .26, .006],
      ['washing', x + 2.64, z + .92, 'n', 0, 0, .375])
  } else if (kind === 'sewing') {
    items.push(['machine', x + 2.31, z + 2.59, 's', .82, .5, .006],
      ['stool', x + 2.98, z + 2.32, 's', .3, .26, .006],
      ['bolts', x + 2.4, z + .26, 'n', .55, .45])
  } else {
    items.push(['tub', x + 2.44, z + .48, 'n', .72, .72],
      ['drawers', x + 2.37, z + 2.74, 's', .83, .44],
      ['radio', x + 2.37, z + 2.74, 's', 0, 0, .755])
  }
  stand(g, y, items)
  const placed = g.children.slice(-items.length)
  finishFurniture(g, items, seed)
  for (const [i, [name, px, pz, , w, d]] of items.entries()) {
    if (w) solids[n].push([px - w / 2, px + w / 2, pz - d / 2, pz + d / 2])
    if (name === 'drawers') chest(placed[i])
    if (name === 'radio') tune(placed[i])
    if (name === 'washing') {
      linen(placed[i], name, seed)
      for (const end of [px - .78, px + .78])
        rod(g, [end, y + 2.425, pz], [end, ceiling, pz], .006, iron)
    }
  }
  for (const at of [x + 1.58, x + 3.82, x + 5.45])
    box(g, [at, ceiling - .062, (z + south) / 2], [.078, .124, south - z], wood)
  const at = x + 3.82, mid = z + 1.28
  rod(g, [at, ceiling - .124, mid], [at, ceiling - .355, mid], .009, '#272829')
  rod(g, [at, ceiling - .355, mid], [at, ceiling - .41, mid], .037, iron)
  about(g, 'wing-lamp', () => {
    const bulb = new T.Mesh(new T.SphereGeometry(.06, 14, 10), glow('#ffddb1', 1.8))
    bulb.position.set(at, ceiling - .46, mid)
    g.add(bulb)
  })
}
