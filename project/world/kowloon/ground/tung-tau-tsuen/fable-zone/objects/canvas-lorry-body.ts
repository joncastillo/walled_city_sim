import * as T from 'three'
import { cellUV, metreUV, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { cell, skins } from './canvas-lorry-skins'

// The goods body: a plank deck on bearers, pressed steel drop sides and tailgate, five tube hoops with rails,
// and the canvas tilt laced down to hooks under the deck edge. The deck runs from x -1.25 to 2.78.
export const deck = { front: -1.25, rear: 2.78, top: .985, half: .97, sideTop: 1.4 }
const hoopAt = [-1.2, -.22, .76, 1.74, 2.72]
// The tilt's hem has 14 eyelets a side, painted in its picture; hooks and lacing stand at the same places.
const tiltEnds = [hoopAt[0] - .03, hoopAt[4] + .03], eyelet = (i: number) => tiltEnds[0] + (i + .5) / 14 * (tiltEnds[1] - tiltEnds[0])

// A pressed steel panel with three ribs standing out of it, long along x. Built with its outer face toward +z.
function ribbed(long: number, high: number) {
  const shape = new T.Shape(), rib = high / 3
  shape.moveTo(0, 0)
  for (let i = 0; i < 3; i++) { const y = i * rib; shape.lineTo(.012, y + rib * .16); shape.lineTo(.026, y + rib * .3); shape.lineTo(.026, y + rib * .7); shape.lineTo(.012, y + rib * .84) }
  shape.lineTo(.012, high); shape.lineTo(-.006, high); shape.lineTo(-.006, 0)
  // The shape is drawn in (out, up); the extrusion runs along the panel.
  return metreUV(new T.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(long / 2, 0, 0), 1, long * .37)
}

function sides(k: Parts) {
  const s = skins(), long = deck.rear - deck.front, mid = (deck.front + deck.rear) / 2
  // Deck: longitudinal bearers on the frame, cross bearers, two widths of planking and a steel rave round the edge.
  for (const z of [-.36, .36]) k.box(s.chassis, mid, .83, z, long, .09, .08, [0, 0, 0], .5)
  for (let x = deck.front + .12; x < deck.rear; x += .42) k.box(s.body, x, .905, 0, .05, .06, 1.9)
  for (const z of [-.48, .48]) k.put(s.fittings, cellUV(new T.BoxGeometry(long - .02, .05, .955), cell('wood')), [mid, .96, z])
  for (const side of [1, -1]) {
    k.box(s.body, mid, .955, side * (deck.half - .005), long, .075, .04)
    // Two drop panels a side, hung on hinges between three posts, with a capping rail and over-centre catches.
    const half = long / 2 - .06
    for (const end of [-1, 1]) {
      const x = mid + end * (half / 2 + .03)
      k.put(s.body, ribbed(half - .04, .4), [x, 1.0, side * (deck.half + .004)], [0, side > 0 ? 0 : Math.PI, 0])
      k.box(s.body, x, 1.405, side * (deck.half + .012), half - .04, .028, .04)
      for (const dx of [-.62, 0, .62]) {
        k.box(s.steel, x + dx, 1.04, side * (deck.half + .033), .04, .11, .006)
        k.put(s.steel, new T.CylinderGeometry(.013, .013, .07, 8).rotateZ(Math.PI / 2), [x + dx, .995, side * (deck.half + .03)])
      }
    }
    for (const x of [deck.front + .03, mid, deck.rear - .03]) {
      k.box(s.body, x, 1.2, side * (deck.half + .008), .065, .46, .06)
      for (const dx of x === mid ? [-.07, .07] : x < mid ? [.07] : [-.07]) {
        k.box(s.steel, x + dx, 1.34, side * (deck.half + .042), .08, .03, .012)
        k.rod(s.steel, [x + dx - .03, 1.34, side * (deck.half + .05)], [x + dx - .03, 1.27, side * (deck.half + .056)], .006, 6)
      }
    }
    // Rope hooks under the rave, one below each eyelet of the tilt.
    for (let i = 0; i < 14; i++) k.pipe(s.steel, [[eyelet(i) + .14, .93, side * (deck.half + .012)], [eyelet(i) + .14, .9, side * (deck.half + .03)], [eyelet(i) + .14, .915, side * (deck.half + .05)]], .005, 5, .3)
  }
  // Tailgate across the back, shut, with a chain to each rear post.
  k.put(s.body, ribbed(deck.half * 2 - .12, .4), [deck.rear - .004, 1.0, 0], [0, Math.PI / 2, 0])
  k.box(s.body, deck.rear + .006, 1.405, 0, .04, .028, deck.half * 2 - .12)
  k.box(s.body, deck.rear - .01, .955, 0, .04, .075, deck.half * 2)
  for (const side of [1, -1]) {
    k.pipe(s.steel, [[deck.rear + .03, 1.38, side * .82], [deck.rear + .05, 1.25, side * .88], [deck.rear + .03, 1.3, side * .95]], .006, 5, .5)
    for (const z of [.25, .7]) k.box(s.steel, deck.rear + .028, 1.04, side * z, .006, .11, .04)
  }
  // The headboard behind the cab.
  k.box(s.body, deck.front + .015, 1.5, 0, .03, 1.0, deck.half * 2 - .1)
}

// One hoop, as [z, y] from the deck up one side, over and down the other.
const hoopLine: [number, number][] = [[-.93, 1.0], [-.93, 2.2], [-.9, 2.42], [-.74, 2.58], [-.4, 2.67], [0, 2.7], [.4, 2.67], [.74, 2.58], [.9, 2.42], [.93, 2.2], [.93, 1.0]]
// The cloth lies on the hoops, then falls outside the drop sides to a hem a hand below their top.
const clothLine: [number, number][] = [[-1.05, 1.17], [-1.052, 1.42], [-1.005, 1.62], [-.958, 2.2], [-.925, 2.44], [-.76, 2.605], [-.4, 2.695], [0, 2.725], [.4, 2.695], [.76, 2.605], [.925, 2.44], [.958, 2.2], [1.005, 1.62], [1.052, 1.42], [1.05, 1.17]]

function tilt(k: Parts) {
  const s = skins(), [x0, x1] = tiltEnds, bay = hoopAt[1] - hoopAt[0]
  for (const x of hoopAt) k.pipe(s.steel, hoopLine.map(([z, y]) => [x, y, z] as V3), .017, 6, .3, .3, false, .09)
  for (const [z, y] of [[0, 2.7], [-.74, 2.58], [.74, 2.58], [-.93, 1.85], [.93, 1.85]]) k.rod(s.steel, [hoopAt[0], y + .004, z], [hoopAt[4], y + .004, z], .011, 6, .3)
  // The cloth: slack between the hoops, held up along the rails, with long soft folds in the skirts.
  const around = 60, along = 56
  const line = new T.CatmullRomCurve3(clothLine.map(([z, y]) => new T.Vector3(0, y, z)), false, 'centripetal').getSpacedPoints(around)
  const cloth = (i: number, j: number): V3 => {
    const x = x0 + (x1 - x0) * i / along, p = line[j], before = line[Math.max(0, j - 1)], after = line[Math.min(around, j + 1)]
    const out = new T.Vector2(after.y - before.y, -(after.z - before.z)).normalize() // (z, y) of the outward normal
    const between = Math.sin(Math.PI * T.MathUtils.euclideanModulo((x - hoopAt[0]) / bay, 1)) ** 2
    const top = T.MathUtils.smoothstep(p.y, 2.4, 2.6), skirt = Math.sin(Math.PI * T.MathUtils.clamp((p.y - 1.45) / .98, 0, 1))
    // On top the cloth dips between the three rails; on the sides it draws in between the hoops.
    const sag = top * .05 * Math.abs(Math.sin(Math.PI * p.z / .74)) + (1 - top) * skirt * .04
    const fold = (1 - top) * .011 * Math.sin(x * 23 + Math.sin(j * .9) * 2) * Math.sin(p.y * 7 + x * 3) + .004 * Math.sin(x * 41 + j * 1.3)
    // The lacing draws the hem in at every eyelet and the cloth stands out in a soft fold between, dying away upward.
    const low = 1 - T.MathUtils.smoothstep(p.y, 1.17, 2.0), tie = -Math.cos(Math.PI * 2 * (x - x0) / (x1 - x0) * 14)
    const move = -sag * between + fold * (1 - low * .6) - low * .014 * (1 + tie)
    return [x, p.y + out.y * move + (j === 0 || j === around ? .016 * tie : 0), p.z + out.x * move]
  }
  k.put(s.canvas, sheet(along + 1, around + 1, (i, j) => [cloth(i, j), [i / along, j / around], null]))
  // The front of the tilt, closed behind the cab, and the hem at the open back.
  const front = new T.ShapeGeometry(new T.Shape(line.map(p => new T.Vector2(p.z, p.y)))), fp = front.attributes.position, fuv = front.attributes.uv
  for (let i = 0; i < fp.count; i++) { fuv.setXY(i, .32 + fp.getX(i) * .1, .02 + (fp.getY(i) - 1.17) * .11); }
  k.put(s.canvas, front.rotateY(-Math.PI / 2), [x0 + .004, 0, 0])
  k.pipe(s.canvas, line.map((_, j) => cloth(along, j)), .009, 5, .3, 2, false, .07)
  // The back sheet rolled up under the last hoop and tied with three cords, and a narrow flap left hanging each side.
  const roll: V3[] = [[x1 - .05, 2.5, -.78], [x1 - .03, 2.47, -.4], [x1 - .03, 2.455, 0], [x1 - .03, 2.47, .4], [x1 - .05, 2.5, .78]]
  k.pipe(s.canvas, roll, .058, 10, .4, .6, false, .09)
  for (const z of [-.5, 0, .5]) k.put(s.fittings, cellUV(new T.TorusGeometry(.061, .006, 5, 14).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), cell('rope')), [x1 - .03, z ? 2.475 : 2.457, z], [0, Math.PI / 2, 0])
  for (const side of [1, -1]) {
    // Gathered in three soft pleats, wider at the foot where it hangs free.
    const flap = sheet(12, 9, (i, j) => {
      const y = 2.44 - i * .093, free = i / 11, across = j / 8 * (.13 + .07 * free)
      const pleat = Math.sin(j / 8 * Math.PI * 3 + side) * (.012 + .022 * free)
      return [[x1 - .015 + pleat + across * .25, y - .02 * Math.sin(j * .9), side * (.945 - across + .01 * Math.sin(i * .7))], [.88 + j * .012, .06 + i * .016], null]
    })
    k.put(s.canvas, flap)
    lacing(k, side)
  }
}

// One rope down each side: through an eyelet, under a hook, on to the next. Its twist is a short picture run to and fro.
function lacing(k: Parts, side: number) {
  const s = skins(), points: V3[] = [], [u0, v0, u1, v1] = cell('rope')
  for (let i = 0; i < 14; i++) {
    const x = eyelet(i)
    points.push([x - .012, 1.2, side * 1.03], [x + .14, .915, side * (deck.half + .045)])
  }
  points.pop()
  for (let i = 0; i + 1 < points.length; i++) {
    const g = k.rod(s.fittings, points[i], points[i + 1], .0055, 5, .12), uv = g.attributes.uv
    for (let n = 0; n < uv.count; n++) uv.setXY(n, u0 + (u1 - u0) * T.MathUtils.pingpong(uv.getY(n), 1), v0 + (v1 - v0) * T.MathUtils.clamp(uv.getX(n), 0, 1))
  }
}

export function body(k: Parts) {
  sides(k)
  tilt(k)
}
