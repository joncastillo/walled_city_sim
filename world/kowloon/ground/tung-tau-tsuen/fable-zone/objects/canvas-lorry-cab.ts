import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { cellUV, faceOut, roundedOutline, sheet, type Parts, type V3 } from './canvas-lorry-kit'
import { cabBox, cell, skins } from './canvas-lorry-skins'

// The forward-control cab: a thin steel shell with real window openings, doors cut out of the sides with an open
// shut gap round each, glass set in rubber, and a cab you can see into. Nose toward -x, the cab from x -2.80 to -1.36. Hong Kong drives on the left, so the wheel is on the
// right of the lorry, which is its -z side. The shape is a generic Japanese 2 tonne cab of the early 1980s.
const HALF = .86, EDGE = .06, PILLAR = .1
// How thick a door and a pillar are, outer skin to inner trim.
const THICK = .045

// The cab narrows a little above the waist.
const taper = (y: number) => 1 - .07 * T.MathUtils.smoothstep(y, 1.3, 2.12)

// Side outline, counter clockwise seen from +z: along the sill past the wheel arch, up the back, over the roof,
// down the windscreen and the nose.
function outline() {
  const arch: [number, number, number][] = []
  for (let k = 0; k <= 10; k++) { const a = Math.PI - .455 - k / 10 * (Math.PI - .91); arch.push([-1.9 + .5 * Math.cos(a), .4 + .5 * Math.sin(a), 0]) }
  const points = roundedOutline([[-2.78, .62, .05], ...arch, [-1.36, .62, .03], [-1.36, 2.06, .07], [-1.9, 2.135, .5], [-2.44, 2.1, .12], [-2.8, 1.36, .05]])
  // The windscreen is the one long straight run on the slope. Add a point near each end for the opening's frame.
  let k = 0
  for (let i = 0; i < points.length; i++) { const a = points[i], b = points[(i + 1) % points.length]; if (a.distanceTo(b) > .5 && Math.abs(b.x - a.x) > .2 && b.y < a.y) k = i }
  const top = points[k], foot = points[k + 1], along = foot.clone().sub(top).normalize()
  points.splice(k + 1, 0, top.clone().addScaledVector(along, .05), foot.clone().addScaledVector(along, -.05))
  return { points, screen: k + 1 }
}

// The door window, with a sloping front edge that follows the windscreen pillar.
const windowCorners: [number, number, number][] = [[-2.66, 1.36, .04], [-1.6, 1.36, .04], [-1.6, 1.97, .05], [-2.37, 1.97, .05]]

// The door's shut line: front and back edges, top, the height where the front edge starts to follow the
// windscreen pillar and that pillar's lean, the width of the gap and how deep it is cut.
const DOOR = { front: -2.7, back: -1.5, top: 1.995, knee: 1.3, lean: Math.atan2(.36, .74), gap: .008, deep: .012 }

// Cut the flat side (its outline already set in from the rolled edge) into the door and the frame round it, with
// the gap between them left open. The door reaches down to the sill and the wheel arch, so its lower edge is the
// side's own. Also gives the two edges of the gap, bottom front to bottom back, for the walls of the reveal.
function doorCut(side: T.Vector2[]) {
  const n = side.length, sin = Math.sin(DOOR.lean), cos = Math.cos(DOOR.lean)
  // Where the lower edge of the side passes x.
  const cross = (x: number) => {
    for (let i = 0; i < n - 1; i++) { const a = side[i], b = side[i + 1]; if (a.y < 1 && b.y < 1 && a.x <= x && b.x > x) return { i, p: a.clone().lerp(b, (x - a.x) / (b.x - a.x)) } }
    throw Error('The door does not meet the sill')
  }
  // The upper corners of the shut line pushed out by g: top back, top front, and the knee of the front edge.
  const corners = (g: number) => {
    const topFront = DOOR.front + (DOOR.top - DOOR.knee) * sin / cos
    return [new T.Vector2(DOOR.back + g, DOOR.top + g), new T.Vector2(topFront - g * (cos - sin * (1 - sin) / cos), DOOR.top + g), new T.Vector2(DOOR.front - g, DOOR.knee + g * (sin - cos * (1 - cos) / sin))]
  }
  const a = cross(DOOR.front), b = cross(DOOR.back), a2 = cross(DOOR.front - DOOR.gap), b2 = cross(DOOR.back + DOOR.gap)
  const inner = corners(0), outer = corners(DOOR.gap)
  return {
    door: [a.p, ...side.slice(a.i + 1, b.i + 1), b.p, ...inner],
    frame: [b2.p, ...side.slice(b2.i + 1), ...side.slice(0, a2.i + 1), a2.p, ...[...outer].reverse()],
    doorEdge: [a.p, ...[...inner].reverse(), b.p], frameEdge: [a2.p, ...[...outer].reverse(), b2.p],
  }
}

// A flat four-cornered patch.
function patch(corners: V3[], uv: [number, number][]) {
  return sheet(2, 2, (i, j) => { const at = i ? (j ? 2 : 3) : (j ? 1 : 0); return [corners[at], uv[at], null] })
}

export function cab(k: Parts) {
  const s = skins(), { points, screen } = outline(), n = points.length
  // Outward normal and distance along the outline at each point. The paint strip is measured back from the nose.
  const normal = points.map((p, i) => {
    const before = points[(i + n - 1) % n], after = points[(i + 1) % n]
    const a = p.clone().sub(before).normalize(), b = after.clone().sub(p).normalize()
    return new T.Vector2(a.y + b.y, -a.x - b.x).normalize()
  })
  const run = [0]
  for (let i = 1; i <= n; i++) run.push(run[i - 1] + points[i % n].distanceTo(points[i - 1]))
  const strip = (i: number) => (run[n] - run[i]) / cabBox.strip

  // The strip over nose, roof and back: flat across, rolled over at both edges to meet the sides.
  const across: [number, number][] = [] // [z before the taper, angle of the rolled edge]
  for (let a = 4; a >= 0; a--) across.push([-(HALF - EDGE) - EDGE * Math.sin(a / 4 * Math.PI / 2), -a / 4 * Math.PI / 2])
  across.push([-(HALF - PILLAR), 0], [0, 0], [HALF - PILLAR, 0])
  for (let a = 0; a <= 4; a++) across.push([HALF - EDGE + EDGE * Math.sin(a / 4 * Math.PI / 2), a / 4 * Math.PI / 2])
  const shell = sheet(n + 1, across.length, (i, j) => {
    const p = points[i % n], m = normal[i % n], [z, a] = across[j], out = EDGE * (Math.cos(a) - 1)
    const x = p.x + m.x * out, y = p.y + m.y * out
    return [[x, y, z * taper(y)], [strip(i), .5 - (z / (2 * HALF) + .5) * .5], [m.x * Math.cos(a), m.y * Math.cos(a), Math.sin(a)]]
  }, (i, j) => i === screen && j >= 5 && j <= 6)
  k.put(s.cab, faceOut(shell))

  // The two sides, each a flat sheet with the window cut out, and the glass, half wound down on the kerb side.
  const inset = points.map((p, i) => p.clone().addScaledVector(normal[i], -EDGE))
  const hole = roundedOutline(windowCorners, 4)
  const cut = doorCut(inset), door = new T.Shape(cut.door)
  door.holes.push(new T.Path(hole))
  for (const side of [1, -1]) {
    // Where a point of the side is in the paint picture, and where it stands (sunk by deep into the cab).
    const paint = (x: number, y: number): [number, number] => { const u = (x - cabBox.x0) / (cabBox.x1 - cabBox.x0) * .5; return [side > 0 ? u : 1 - u, .5 + (y - cabBox.y0) / (cabBox.y1 - cabBox.y0) * .5] }
    const stand = (v: T.Vector2, deep = 0): V3 => [v.x, v.y, side * (HALF * taper(v.y) - deep)]
    for (const piece of [new T.Shape(cut.frame), door]) {
      const panel = new T.ShapeGeometry(piece), p = panel.attributes.position, uv = panel.attributes.uv, nor = panel.attributes.normal
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i)
        uv.setXY(i, ...paint(x, y))
        p.setZ(i, side * HALF * taper(y)); nor.setXYZ(i, 0, 0, side)
      }
      k.put(s.cab, faceOut(panel))
    }
    // The reveal: the door's edge and the frame's edge turned in, and the dark of the shut gap between them.
    for (let i = 0; i < cut.doorEdge.length - 1; i++) {
      const d0 = cut.doorEdge[i], d1 = cut.doorEdge[i + 1], f0 = cut.frameEdge[i], f1 = cut.frameEdge[i + 1]
      for (const [e0, e1] of [[d0, d1], [f0, f1]]) k.put(s.cab, patch([stand(e0), stand(e1), stand(e1, DOOR.deep), stand(e0, DOOR.deep)], [paint(e0.x, e0.y), paint(e1.x, e1.y), paint(e1.x, e1.y), paint(e0.x, e0.y)]))
      k.put(s.chassis, patch([stand(d0, DOOR.deep), stand(d1, DOOR.deep), stand(f1, DOOR.deep), stand(f0, DOOR.deep)], [[0, 0], [1, 0], [1, .05], [0, .05]]))
    }
    // Two hinges on the door's front edge.
    for (const y of [.84, 1.2]) k.rod(s.steel, [DOOR.front - DOOR.gap / 2, y - .04, side * (HALF + .005)], [DOOR.front - DOOR.gap / 2, y + .04, side * (HALF + .005)], .009, 8)
    const drop = side > 0 ? .3 : 0, pane = new T.ShapeGeometry(new T.Shape(hole.map(v => new T.Vector2(v.x, Math.min(v.y, 1.97 - drop))))), g = pane.attributes
    for (let i = 0; i < g.position.count; i++) {
      const x = g.position.getX(i), y = g.position.getY(i)
      g.uv.setXY(i, .52 + (x + 2.66) / 1.06 * .46, .02 + (y - 1.36) / .61 * .96)
      g.position.setZ(i, side * (HALF - .014) * taper(y))
    }
    k.put(s.glass, pane)
    // Rubber seal round the opening, the quarter light's bar, the gutter over the door and the door handle.
    k.pipe(s.chassis, hole.map(v => [v.x, v.y, side * (HALF + .001) * taper(v.y)] as V3), .011, 5, .1, .5, true, .05)
    k.rod(s.chassis, [-2.33, 1.37, side * HALF * taper(1.37)], [-2.3, 1.96, side * HALF * taper(1.96)], .011, 6)
    k.pipe(s.steel, [[-2.44, 2.02, side * (HALF * taper(2.02) + .004)], [-2.36, 2.062, side * (HALF * taper(2.06) + .002)], [-1.9, 2.085, side * (HALF * taper(2.085) + .002)], [-1.42, 2.04, side * (HALF * taper(2.04) + .004)]], .009, 6)
    k.box(s.chassis, -1.6, 1.21, side * (HALF + .003), .15, .05, .006)
    k.put(s.fittings, cellUV(new T.BoxGeometry(.11, .022, .018), cell('chrome')), [-1.6, 1.215, side * (HALF + .016)])
    k.put(s.fittings, cellUV(new T.CylinderGeometry(.011, .011, .004, 10).rotateX(Math.PI / 2), cell('chrome')), [-1.6, 1.165, side * (HALF + .003)])
    // The side has thickness: the window opening's edge is returned THICK into the cab all round, painted like
    // the body, and the inner face of the door and pillars is a dark trim panel with the same opening in it.
    for (let i = 0; i < hole.length; i++) {
      const h0 = hole[i], h1 = hole[(i + 1) % hole.length]
      k.put(s.cab, patch([stand(h0), stand(h1), stand(h1, THICK), stand(h0, THICK)], [paint(-1.45, 1.7), paint(-1.44, 1.7), paint(-1.44, 1.72), paint(-1.45, 1.72)]))
    }
    const lining = new T.Shape(inset)
    lining.holes.push(new T.Path(hole))
    const trimPanel = new T.ShapeGeometry(lining), tp = trimPanel.attributes.position, tuv = trimPanel.attributes.uv, tn = trimPanel.attributes.normal, trim = cell('dash')
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), y = tp.getY(i)
      tuv.setXY(i, trim[0] + (x + 2.8) / 1.5 * (trim[2] - trim[0]), trim[1] + (y - .4) / 1.8 * (trim[3] - trim[1]))
      tp.setZ(i, side * (HALF * taper(y) - THICK)); tn.setXYZ(i, 0, 0, -side)
    }
    k.put(s.fittings, faceOut(trimPanel))
    // An arm rest and the window winder on the trim.
    k.put(s.fittings, cellUV(new RoundedBoxGeometry(.34, .04, .05, 2, .015), cell('dash')), [-1.95, 1.26, side * (HALF - THICK - .025)])
    k.rod(s.steel, [-2.2, 1.17, side * (HALF - THICK)], [-2.2, 1.17, side * (HALF - THICK - .025)], .012, 8)
    k.rod(s.steel, [-2.2, 1.17, side * (HALF - THICK - .022)], [-2.14, 1.12, side * (HALF - THICK - .022)], .006, 6)
    k.put(s.chassis, new T.SphereGeometry(.013, 8, 6), [-2.14, 1.12, side * (HALF - THICK - .03)])
    mirror(k, side)
  }
  screenGlass(k, points[screen], points[screen + 1], normal[screen])
  nose(k)
  inside(k)
}

// The windscreen in its rubber, two parked wipers and the licence disc behind the glass.
function screenGlass(k: Parts, top: T.Vector2, foot: T.Vector2, m: T.Vector2) {
  const s = skins(), up = top.clone().sub(foot), wide = HALF - PILLAR
  // A point on the screen: t up the slope from the foot, z across, lifted off the glass by proud.
  const on = (t: number, z: number, proud = 0): V3 => { const y = foot.y + up.y * t; return [foot.x + up.x * t + m.x * proud, y + m.y * proud, z * taper(y)] }
  const pane = sheet(2, 2, (i, j) => [on(i, j ? wide : -wide, -.008), [.01 + i * .48, j ? .02 : .98], [m.x, m.y, 0]])
  k.put(s.glass, pane)
  k.pipe(s.chassis, [on(0, -wide, .002), on(1, -wide, .002), on(1, wide, .002), on(0, wide, .002)], .014, 5, .04, .5, true, .06)
  for (const z of [-.36, .28]) {
    k.put(s.steel, new T.CylinderGeometry(.014, .017, .03, 10), on(-.045, z, .012))
    k.pipe(s.chassis, [on(-.045, z, .03), on(.05, z + .2, .028), on(.07, z + .4, .02)], .006, 5)
    k.pipe(s.tyre, [on(.035, z + .16, .008), on(.075, z + .42, .008), on(.1, z + .62, .008)], .009, 5, .2)
  }
  k.put(s.fittings, cellUV(new T.PlaneGeometry(.12, .12).rotateY(-Math.PI / 2), cell('sticker')), on(.14, .58, -.02), [0, 0, -Math.atan2(up.x, up.y)])
}

// A long-armed mirror on a loop of tube sprung from the door.
function mirror(k: Parts, side: number) {
  const s = skins(), z = (v: number) => side * v
  k.pipe(s.chassis, [[-2.69, 1.4, z(.855)], [-2.77, 1.5, z(1.0)], [-2.79, 1.62, z(1.07)], [-2.79, 1.97, z(1.07)], [-2.7, 2.03, z(1.0)], [-2.46, 2.0, z(.81)]], .009, 6, .5)
  k.box(s.chassis, -2.79, 1.8, z(1.085), .028, .24, .13)
  k.put(s.fittings, cellUV(new T.PlaneGeometry(.11, .22).rotateY(Math.PI / 2), cell('mirror')), [-2.775, 1.8, z(1.085)])
}

// What is bolted to the nose: lamps in dark bezels, the grille and maker's bar, turn lamps, bumper and plate.
function nose(k: Parts) {
  const s = skins(), face = (y: number) => -2.78 - .02 * (y - .62) / .74
  // A pale pressed panel carries the grille and lamps, and two louvres under the windscreen feed the heater.
  k.put(s.fittings, cellUV(new T.BoxGeometry(.008, .3, 1.66), cell('bumper')), [face(.96) - .001, .96, 0])
  for (const z of [-.42, .42]) k.put(s.fittings, cellUV(new T.BoxGeometry(.006, .05, .34), cell('grille')), [face(1.28) - .002, 1.28, z])
  k.put(s.fittings, cellUV(new T.BoxGeometry(.012, .2, .84), cell('grille')), [face(.96) - .006, .96, 0])
  k.put(s.fittings, cellUV(new T.BoxGeometry(.016, .07, .62), cell('badge')), [face(1.15) - .006, 1.15, 0])
  for (const side of [1, -1]) {
    k.box(s.chassis, face(.96) - .012, .96, side * .6, .03, .22, .3)
    const lamp = new T.SphereGeometry(.088, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(Math.PI / 2).scale(.3, 1, 1), uv = lamp.attributes.uv, p = lamp.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + p.getZ(i) / .18, .5 + p.getY(i) / .18)
    k.put(s.fittings, cellUV(lamp, cell('headlamp')), [face(.96) - .026, .96, side * .6])
    k.put(s.fittings, cellUV(new T.TorusGeometry(.092, .01, 6, 24).rotateY(Math.PI / 2), cell('chrome')), [face(.96) - .028, .96, side * .6])
    k.put(s.fittings, cellUV(new T.BoxGeometry(.028, .085, .1), cell('amber')), [face(.96) - .012, .97, side * .795])
    k.put(s.fittings, cellUV(new T.BoxGeometry(.028, .04, .1), cell('white')), [face(.96) - .012, .9, side * .795])
    // Bumper ends turn back round the corners.
    k.put(s.fittings, cellUV(new T.BoxGeometry(.2, .15, .03), cell('bumper')), [-2.76, .53, side * .875], [0, side * .12, 0])
    k.box(s.chassis, -2.7, .58, side * .4, .16, .1, .05)
    // A step under each door, ahead of the wheel, on two strap hangers.
    k.put(s.fittings, cellUV(new T.BoxGeometry(.24, .018, .13), cell('bumper')), [-2.56, .47, side * .79])
    for (const dx of [-.1, .1]) k.box(s.chassis, -2.56 + dx, .55, side * .73, .025, .16, .008, [0, 0, 0], .5)
  }
  k.put(s.fittings, cellUV(new T.BoxGeometry(.05, .16, 1.76), cell('bumper')), [-2.855, .53, 0])
  k.put(s.fittings, cellUV(new T.BoxGeometry(.03, .03, 1.76), cell('bumper')), [-2.845, .625, 0])
  k.put(s.fittings, cellUV(new T.PlaneGeometry(.46, .115).rotateY(-Math.PI / 2), cell('frontPlate')), [-2.883, .53, .0])
  k.pipe(s.steel, [[-2.88, .47, -.5], [-2.93, .47, -.5], [-2.93, .47, -.44], [-2.88, .47, -.44]], .011, 6, .1)
}

// Seen through the glass: floor and engine cover, a bench seat in cracked vinyl, the dash, wheel and gear stick.
function inside(k: Parts) {
  const s = skins(), dash = cell('dash'), vinyl = cell('vinyl')
  k.put(s.fittings, cellUV(new T.BoxGeometry(1.34, .04, 1.6), dash), [-2.06, .9, 0])
  k.put(s.fittings, cellUV(new T.BoxGeometry(.5, .2, .5), dash), [-1.75, .98, .06])
  // The seats: the driver's own on the off side and a double bench for the mates, each a stuffed cushion and a
  // low squab with soft edges, standing on a steel box.
  for (const [z, wide] of [[-.44, .56], [.3, .86]]) {
    k.put(s.fittings, cellUV(new RoundedBoxGeometry(.5, .13, wide, 3, .045), vinyl), [-1.72, 1.125, z], [0, 0, .04])
    k.put(s.fittings, cellUV(new RoundedBoxGeometry(.12, .5, wide, 3, .05), vinyl), [-1.475, 1.4, z], [0, 0, -.12])
    k.put(s.fittings, cellUV(new T.BoxGeometry(.44, .14, wide - .08), dash), [-1.72, .99, z])
  }
  k.put(s.fittings, cellUV(new T.BoxGeometry(.3, .2, 1.56), dash), [-2.6, 1.25, 0], [0, 0, -.2])
  k.put(s.fittings, cellUV(new T.BoxGeometry(.012, 1.3, 1.6), dash), [-1.385, 1.38, 0])
  // The wheel lies nearly flat, as in every forward-control cab, on a column up through the floor.
  k.put(s.chassis, new T.TorusGeometry(.2, .015, 8, 28).rotateX(Math.PI / 2), [-2.33, 1.4, -.42], [0, 0, -.42])
  for (const a of [0, 2.1, 4.2]) k.rod(s.chassis, [-2.33, 1.39, -.42], [-2.33 + Math.cos(a) * .19 * .91, 1.4 - Math.cos(a) * .19 * .41, -.42 + Math.sin(a) * .19], .009, 5)
  k.rod(s.chassis, [-2.33, 1.4, -.42], [-2.52, .92, -.42], .022, 8)
  k.rod(s.steel, [-2.0, .92, -.08], [-2.1, 1.3, -.1], .008, 6)
  k.put(s.chassis, new T.SphereGeometry(.024, 10, 8), [-2.1, 1.31, -.1])
  // What hides the road under the floor: the engine and gearbox as a dark mass between the front wheels.
  k.box(s.chassis, -2.0, .68, 0, 1.3, .42, 1.0, [0, 0, 0], .5)
}
