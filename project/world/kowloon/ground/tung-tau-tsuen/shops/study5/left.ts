// The strip of the next tenement at the photo's left edge (study-5.jpg x 0 to .03, "left edge block"): bay 9's east
// end, against the passage divider. Ids in the comments are the list's. The photo shows only a sliver of each thing,
// so widths are inferred from what the thing is. From the second floor up study5-front.ts builds these cells.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { panel, sash, type Finishes } from './kit'

// Front face of bay 9's lower floors (frontage.ts).
const low = .32

// ll-red-frame: the red rail and slatted floor. The round cap, bearers and wall fixings are inferred.
function redBalcony(o: T.Group, f: Finishes) {
  const front = -.06, posts = [16.02, 16.51, 17], halfPost = .017
  const foot = 7.62, cap = 8.3, capRadius = .02
  const lower = 7.66, upper = 8.12, halfRail = .016
  for (const x of posts) {
    const top = cap - capRadius - .0005
    box(o, [x, (foot + top) / 2, front], [2 * halfPost, top - foot, 2 * halfPost], f.red)
  }
  rod(o, [16, cap, front], [17.02, cap, front], capRadius, f.red, 12)

  // Fit the rails between posts and the pickets between rails, leaving a fine joint at each weld.
  for (let i = 1; i < posts.length; i++) {
    const start = posts[i - 1] + halfPost, span = posts[i] - halfPost - start
    for (const y of [lower, upper]) box(o, [start + span / 2, y, front], [span - .001, 2 * halfRail, .022], f.red)
    for (let j = 1; j <= 4; j++) {
      const x = start + span * j / 5
      rod(o, [x, lower + halfRail + .0005, front], [x, upper - halfRail - .0005, front], .008, f.red, 8)
    }
  }

  // The render and its rain streaks project 10 mm from the wall (study5-upper.ts).
  const plate = low - .02, start = front + halfPost + .0005, end = plate - .0005
  const deck = 7.655
  for (const x of [posts[0], posts[2]]) {
    box(o, [x, deck - .017, (start + end) / 2], [.03, .034, end - start], f.dark)
    rod(o, [x, 8.24, start], [x, 8.24, end], .013, f.red, 8)
    for (const y of [deck - .017, 8.24]) {
      box(o, [x, y, plate + .004], [.058, .11, .008], f.dark)
      for (const dy of [-.036, .036]) rod(o, [x, y + dy, plate - .007], [x, y + dy, end], .008, f.greyTin, 6)
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = start + (i + .5) * (end - start) / 5
    box(o, [16.51, deck + .0065, z], [1.01, .012, .054], f.dark)
  }
}

export function leftEdge(o: T.Group, f: Finishes) {
  redBalcony(o, f)

  finishRedFrame(o, f.red)

  // left-shop-windows: dark windows above the red boards, pale bars over them, on two storeys' lines.
  for (const [y0, y1] of [[5.12, 5.92], [6.18, 6.52]]) {
    panel(o, 16.0, 17.0, y0, y1, low, .012, f.black)
    for (let i = 0; i < 3; i++) {
      const light = sash(.31, y1 - y0 - .04, 2, 2, f.dark, f.glass)
      light.position.set(16.17 + i * .325, (y0 + y1) / 2, low - .032)
      o.add(light)
    }
    for (let x = 16.08; x < 16.98; x += .12) rod(o, [x, y0, .235], [x, y1, .235], .007, f.white, 6)
    for (const y of [y0 + .02, y1 - .02]) rod(o, [16.01, y, .22], [16.99, y, .22], .008, f.white, 6)
    for (const x of [16.03, 16.97]) for (const y of [y0 + .02, y1 - .02]) rod(o, [x, y, .22], [x, y, low], .007, f.white, 6)
  }

  // bl-white-pipes: three cream pipes down the front, strapped, their ends turned into the wall.
  for (const [i, x] of [16.845, 16.905, 16.965].entries()) {
    const z = .12 - i * .006, y0 = 4.42 + i * .07, y1 = 5.95 - i * .05
    rod(o, [x, y0, z], [x, y1, z], .024, f.cream, 10)
    for (const y of [y0, y1]) {
      wire(o, [[x, y - .004 * (y === y0 ? -1 : 1), z], [x, y + .03 * (y === y0 ? -1 : 1), z + .05], [x, y + .04 * (y === y0 ? -1 : 1), low + .02]], .024, f.cream)
      rod(o, [x, y - .02, z], [x, y + .02, z], .03, f.cream, 10)
    }
  }
  for (const y of [4.62, 5.7]) {
    box(o, [16.905, y, .082], [.17, .028, .012], f.dark)
    for (const x of [16.83, 16.98]) rod(o, [x, y, .08], [x, y, low], .006, f.dark, 5)
  }
}

// Inferred paint wear. Keep the frame's outside dimensions and let side light catch a 2 mm rolled edge.
function finishRedFrame(group: T.Group, paint: T.MeshStandardMaterial) {
  const tile = paint.userData.grain
  for (const part of group.children) {
    if (!(part instanceof T.Mesh) || part.material !== paint) continue
    const { x, y, z } = part.position
    // Equal lengths get identical rod UVs from the builder. Sample a different strip of steel on each bar.
    const shift = Math.abs(Math.sin(17 * x + 31 * y + 13 * z))
    if (part.geometry instanceof T.CylinderGeometry) {
      const { uv } = part.geometry.attributes
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + shift, uv.getY(i) + 3 * shift)
    } else if (part.geometry.type === 'BoxGeometry') {
      const { width, height, depth } = part.geometry.parameters
      const steel = new RoundedBoxGeometry(width, height, depth, 1, .002)
      const { uv } = steel.attributes
      // The six faces come in X, Y, Z pairs. Restore metre scale on each, including the narrow returns.
      for (let i = 0; i < uv.count; i++) {
        const axis = Math.floor(3 * i / uv.count)
        const u = uv.getX(i) * (axis === 0 ? depth : width)
        const v = uv.getY(i) * (axis === 1 ? depth : height)
        uv.setXY(i, u / tile + shift, v / tile + 3 * shift)
      }
      part.geometry = steel
    }
  }
}
