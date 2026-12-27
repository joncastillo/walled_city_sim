import * as T from 'three'
import { Bag, inRect, type Rect, type XYZ } from './lot-9-kit'
import { HALF, SIZE, frontPx, pane, part, plainPx, rearPx, roofPx, sidePx, vanPaints, type VanPaints } from './white-van-paint'
import { cab, underside, wheel } from './white-van-parts'

// A white Toyota HiAce van of the mid 1980s (the H50 shape: flat nose, big raked windscreen, sliding door on the kerb
// side), as a Hong Kong goods van with blind rear quarters. Middle of the van at the origin on the ground, nose
// toward -x; the driver sits on the right (-z) and the sliding door is on the left (+z).
// Sizes follow the standard wheelbase van: 4.42 m long, 1.69 m wide, 1.95 m high, 2.295 m wheelbase. The firm's name,
// the plates, the load and the wear are invented.
export const HW = .845, TOPW = .775, BELT = 1.04, GUTTER = 1.84, SILL = .3, AXLES = [-1.21, 1.085], WHEEL = .325
export const hw = (y: number) => y <= BELT ? HW : HW - (y - BELT) / (GUTTER - BELT) * (HW - TOPW)
export const noseX = (y: number) => y <= BELT ? -HALF : -HALF + (y - BELT) * .6125
export const tailX = (y: number) => y <= .9 ? HALF : HALF - (y - .9) * .064
// Half the body's width at a point of its side. No pressed panel is flat: the side bows out a little along its
// length, turns under toward the sill and is slightly crowned between belt and gutter. The bow dies away at the
// corner posts and the gutter, so the ends and the roof still meet it.
const SIDE = { from: -HALF + .1, to: HALF - .08 }
export function side(x: number, y: number) {
  const along = T.MathUtils.clamp((x - (SIDE.from + SIDE.to) / 2) / ((SIDE.to - SIDE.from) / 2), -1, 1), up = T.MathUtils.clamp((y - BELT) / (GUTTER - BELT), 0, 1)
  const bow = .022 * (1 - along * along) * (1 - up), under = y < .8 ? .04 * ((.8 - y) / .5) ** 2 : 0
  return hw(y) + bow - under + .006 * Math.sin(Math.PI * up)
}
// Neither end is a flat sheet. The nose is pressed with a crown: it stands furthest forward on the centre line and
// falls back toward the corner posts, where it meets them square. The tail gate is crowned the same way, less.
// Each gives how far the panel stands out from the flat end at a point z across and y up.
export const noseCrown = (z: number, y: number) => .042 * Math.max(0, 1 - (z / (hw(y) - .1)) ** 2)
export const tailCrown = (z: number, y: number) => .024 * Math.max(0, 1 - (z / (hw(y) - .08)) ** 2)
type P2 = [number, number]

// A closed outline through the points with its corners eased.
function rounded(points: P2[], r: number) {
  const shape = new T.Shape(), n = points.length
  for (let i = 0; i < n; i++) {
    const a = new T.Vector2(...points[(i + n - 1) % n]), b = new T.Vector2(...points[i]), c = new T.Vector2(...points[(i + 1) % n])
    const from = b.clone().add(a.sub(b).setLength(r)), to = b.clone().add(c.sub(b).setLength(r))
    if (i) shape.lineTo(from.x, from.y); else shape.moveTo(from.x, from.y)
    shape.quadraticCurveTo(b.x, b.y, to.x, to.y)
  }
  shape.closePath()
  return shape
}
const grown = (points: P2[], by: number): P2[] => {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cy = points.reduce((s, p) => s + p[1], 0) / points.length
  return points.map(([x, y]) => [x + Math.sign(x - cx) * by, y + Math.sign(y - cy) * by])
}

// A flat drawing lifted onto the van: `place` turns each drawn point into a point of the body, `px` finds its texture.
// A curved panel asks for triangles no longer than `limit` on any edge, so that it can follow the curve, and
// each point is given the true normal of the surface there, so the curve shades smoothly.
function sheet(shape: T.Shape, place: (a: number, b: number) => XYZ, px: (p: XYZ) => P2, size = SIZE, limit = 9) {
  const flat = new T.ShapeGeometry(shape, 6).toNonIndexed().getAttribute('position')
  let tris: number[][] = []
  for (let i = 0; i < flat.count; i += 3) tris.push([flat.getX(i), flat.getY(i), flat.getX(i + 1), flat.getY(i + 1), flat.getX(i + 2), flat.getY(i + 2)])
  // Halve the longest edge of any triangle that is too long. A shared edge is halved at the same point from both
  // sides, so when no long edge is left the pieces still fit.
  for (let pass = 0, again = true; again && pass < 24; pass++) {
    again = false
    const next: number[][] = []
    for (const t of tris) {
      let far = 0, long = 0
      for (let k = 0; k < 3; k++) { const j = (k + 1) % 3, d = Math.hypot(t[j * 2] - t[k * 2], t[j * 2 + 1] - t[k * 2 + 1]); if (d > long) { long = d; far = k } }
      if (long <= limit) { next.push(t); continue }
      const a = far, c = (far + 1) % 3, o = (far + 2) % 3, mx = (t[a * 2] + t[c * 2]) / 2, my = (t[a * 2 + 1] + t[c * 2 + 1]) / 2
      next.push([t[a * 2], t[a * 2 + 1], mx, my, t[o * 2], t[o * 2 + 1]], [mx, my, t[c * 2], t[c * 2 + 1], t[o * 2], t[o * 2 + 1]])
      again = true
    }
    tris = next
  }
  const at: number[] = [], uv: number[] = [], normal: number[] = [], e = 1e-3
  const A = new T.Vector3(), B = new T.Vector3(), P = new T.Vector3()
  for (const t of tris) for (let k = 0; k < 3; k++) {
    const a = t[k * 2], c = t[k * 2 + 1], p = place(a, c), [u, v] = px(p)
    P.set(...p); A.set(...place(a + e, c)).sub(P); B.set(...place(a, c + e)).sub(P); A.cross(B).normalize()
    at.push(...p); uv.push(u / size, 1 - v / size); normal.push(A.x, A.y, A.z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.userData.smooth = true
  return geo
}
// A curved patch from a formula over a grid.
function patch(nu: number, nv: number, place: (u: number, v: number) => XYZ, px: (p: XYZ) => P2) {
  const geo = new T.PlaneGeometry(1, 1, nu, nv), at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) {
    const p = place(at.getX(i) + .5, at.getY(i) + .5), [u, v] = px(p)
    at.setXYZ(i, ...p); uv.setXY(i, u / SIZE, 1 - v / SIZE)
  }
  geo.computeVertexNormals()
  return geo
}

// Turn every triangle of a panel to face away from the middle of the van, whichever way it was drawn.
function outward(shape: T.BufferGeometry) {
  const geo = shape.index ? shape.toNonIndexed() : shape, at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()], n = new T.Vector3(), mid = new T.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    p.forEach((v, k) => v.fromBufferAttribute(at, i + k))
    n.crossVectors(p[1].clone().sub(p[0]), p[2].clone().sub(p[0]))
    mid.copy(p[0]).add(p[1]).add(p[2]).divideScalar(3)
    if (n.dot(mid.clone().sub(new T.Vector3(T.MathUtils.clamp(mid.x, -1.6, 1.6), 1, 0))) >= 0) continue
    const [x, y, z, u, v] = [at.getX(i + 1), at.getY(i + 1), at.getZ(i + 1), uv.getX(i + 1), uv.getY(i + 1)]
    at.setXYZ(i + 1, at.getX(i + 2), at.getY(i + 2), at.getZ(i + 2)); uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2))
    at.setXYZ(i + 2, x, y, z); uv.setXY(i + 2, u, v)
    if (shape.userData.smooth) { const no = geo.getAttribute('normal'), [a, c, d] = [no.getX(i + 1), no.getY(i + 1), no.getZ(i + 1)]; no.setXYZ(i + 1, no.getX(i + 2), no.getY(i + 2), no.getZ(i + 2)); no.setXYZ(i + 2, a, c, d) }
  }
  if (!shape.userData.smooth) { geo.computeVertexNormals(); return geo }
  // A panel that came with its own normals keeps them, each turned to point away from the middle of the van.
  const no = geo.getAttribute('normal')
  for (let i = 0; i < at.count; i++) {
    mid.fromBufferAttribute(at, i); n.fromBufferAttribute(no, i)
    if (n.dot(mid.sub(new T.Vector3(T.MathUtils.clamp(mid.x, -1.6, 1.6), 1, 0))) < 0) no.setXYZ(i, -n.x, -n.y, -n.z)
  }
  return geo
}

// Body panels are painted outside and bare, dull metal inside, where the glass lets one look in.
function skin(b: Bag, p: VanPaints, shape: T.BufferGeometry) {
  const geo = outward(shape), inner = geo.clone()
  b.put(p.body, geo)
  b.put(p.lining, inner, { tint: '#a9a79c', fixedUV: true })
}

// An opening in a panel: its rubber, and glass set back in it. `place` takes an extra push outward.
function glazed(b: Bag, p: VanPaints, points: P2[], place: (a: number, b: number, out: number) => XYZ, region: Rect, drawn: (q: XYZ) => P2 = q => [q[0], q[1]]) {
  const rubber = rounded(grown(points, .022), .06); rubber.holes.push(rounded(points, .045))
  b.put(p.trim, outward(sheet(rubber, (x, y) => place(x, y, .003), () => [0, 0], SIZE, .2)), { tint: '#1b1b1c', fixedUV: true })
  const xs = points.map(q => q[0]), ys = points.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  // The glass follows the panel's curve: it is cut fine and placed point by point, like the panel round it.
  // `drawn` turns a point of the body back into the flat drawing, to find its place in the picture of the pane.
  const geo = outward(sheet(rounded(points, .045), (x, y) => place(x, y, -.012), q => { const [a, c] = drawn(q); return [region[0] + (a - x0) / (x1 - x0) * region[2], region[1] + (y1 - c) / (y1 - y0) * region[3]] }, 512, .22))
  b.put(p.glass, geo, { fixedUV: true })
}

function sides(b: Bag, p: VanPaints) {
  for (const s of [1, -1]) {
    const left = s > 0, px = (q: XYZ) => sidePx(q[0], q[1], left), x0 = -HALF + .1, x1 = HALF - .08
    // Lower panel, cut away over the wheels.
    const low = new T.Shape(); low.moveTo(x0, SILL)
    for (const ax of AXLES) { low.lineTo(ax - .399, SILL); low.absarc(ax, .33, .4, Math.PI + .075, -.075, true) }
    low.lineTo(x1, SILL); low.lineTo(x1, BELT); low.lineTo(x0, BELT); low.closePath()
    skin(b, p, sheet(low, (x, y) => [x, y, s * side(x, y)], px, SIZE, .26))
    // The lip turned in round each arch.
    for (const ax of AXLES) b.put(p.archLip, patch(14, 1, (u, v) => { const x = ax + Math.cos(Math.PI * (1 - u) * 1.05 - .08) * .4, y = .33 + Math.sin(Math.PI * (1 - u) * 1.05 - .08) * .4; return [x, y, s * (side(x, y) - v * .05)] }, q => sidePx(q[0], q[1], left)), { tint: '#8a7a68', fixedUV: true })
    // Upper panel, leaning in to the gutter, with its windows.
    const front: P2[] = [[-1.92, 1.1], [-1.08, 1.1], [-1.08, 1.75], [-1.56, 1.75]], second: P2[] = [[-.84, 1.1], [.2, 1.1], [.2, 1.75], [-.84, 1.75]]
    const top = new T.Shape([[noseX(BELT) + .06, BELT], [x1, BELT], [tailX(GUTTER) - .08, GUTTER], [noseX(GUTTER) + .06, GUTTER]].map(([x, y]) => new T.Vector2(x, y)))
    top.holes.push(rounded(front, .045), rounded(second, .045))
    skin(b, p, sheet(top, (x, y) => [x, y, s * side(x, y)], px, SIZE, .26))
    for (const win of [front, second]) glazed(b, p, win, (x, y, out) => [x, y, s * (side(x, y) + out)], pane.side)
    // Corner posts front and back, the pillar beside the windscreen, and the rain gutter.
    const plain = (q: XYZ) => plainPx(q[1])
    // Each post starts where the side panel ends, however far that is turned under, and ends square with the nose or tail.
    skin(b, p, patch(6, 5, (u, v) => { const y = .42 + v * (BELT - .42); return [-HALF + .1 - Math.sin(u * Math.PI / 2) * .1, y, s * (HW - .1 + Math.cos(u * Math.PI / 2) * (side(SIDE.from, y) - HW + .1))] }, plain))
    skin(b, p, patch(6, 1, (u, v) => { const y = BELT + v * (GUTTER - BELT); return [noseX(y) + .06 - Math.sin(u * Math.PI / 2) * .06, y, s * (hw(y) - .06 + Math.cos(u * Math.PI / 2) * (side(noseX(y) + .06, y) - hw(y) + .06))] }, plain))
    skin(b, p, patch(6, 10, (u, v) => { const y = .42 + v * (GUTTER - .42); return [tailX(y) - .08 + Math.sin(u * Math.PI / 2) * .08, y, s * (hw(y) - .08 + Math.cos(u * Math.PI / 2) * (side(SIDE.to, y) - hw(y) + .08))] }, plain))
    b.rod(p.body, [noseX(GUTTER) + .02, GUTTER + .004, s * (TOPW + .006)], [tailX(GUTTER) - .03, GUTTER + .004, s * (TOPW + .006)], .011, '#d2d0c6', 6)
    // Door handles, the mirror on its arm, and on the kerb side the sliding door's rail.
    for (const x of left ? [-1.12, -.82] : [-1.12]) { b.box(p.trim, x, .93, s * (side(x, .93) + .008), .13, .04, .014, '#1b1b1c'); b.box(p.bright, x, .93, s * (side(x, .93) + .017), .09, .022, .008, '#c9cbc6') }
    b.rod(p.trim, [-1.98, 1.1, s * (HW - .01)], [-2.06, 1.2, s * (HW + .17)], .012, '#1b1b1c', 6)
    b.box(p.trim, -2.07, 1.27, s * (HW + .18), .04, .19, .125, '#1b1b1c'); b.box(p.bright, -2.048, 1.27, s * (HW + .18), .004, .16, .1, '#9fb0b4')
    if (left) { b.box(p.trim, 1.2, 1.0, side(1.2, 1) + .004, 1.72, .03, .012, '#2a2a28'); b.box(p.body, 1.2, 1.022, side(1.2, 1) + .009, 1.74, .012, .022, '#d2d0c6'); b.box(p.trim, .4, .36, side(.4, .36) + .006, 1.3, .028, .008, '#2a2a28') }
    else b.put(p.trim, new T.CylinderGeometry(.045, .045, .012, 12).rotateX(Math.PI / 2), { at: [1.62, .98, -side(1.62, .98) - .004], tint: '#d6d4ca' })
    // Side repeaters and the reflector low on the rear quarter.
    b.box(p.lens, -1.95, .86, s * (side(-1.95, .86) + .006), .07, .035, .012, '#d98a1e'); b.box(p.lens, 2.02, .62, s * (side(2.02, .62) + .005), .08, .035, .01, '#a3201a')
  }
}

function roof(b: Bag, p: VanPaints) {
  const x0 = noseX(GUTTER), x1 = tailX(GUTTER)
  skin(b, p, patch(18, 12, (u, v) => {
    const z = (v - .5) * 2 * TOPW, from = x0 - noseCrown(z, GUTTER), x = from + u * (x1 + tailCrown(z, GUTTER) - from), ease = Math.min(1, Math.min(u, 1 - u) * 12)
    return [x, GUTTER + .09 * (1 - Math.abs(z / TOPW) ** 3) * Math.sqrt(Math.sin(ease * Math.PI / 2)), z]
  }, q => roofPx(q[0], q[2])))
}

function nose(b: Bag, p: VanPaints) {
  const px = (q: XYZ) => frontPx(q[2], q[1])
  skin(b, p, sheet(rounded([[-.745, .42], [.745, .42], [.745, BELT], [-.745, BELT]], .002), (z, y) => [-HALF - noseCrown(z, y), y, z], px, SIZE, .2))
  // Windscreen panel: the scuttle below the glass, the header above, the glass in its rubber.
  const frame = new T.Shape([[-(HW - .06), BELT], [HW - .06, BELT], [TOPW - .06, GUTTER], [-(TOPW - .06), GUTTER]].map(([z, y]) => new T.Vector2(z, y)))
  const screen: P2[] = [[-.715, 1.1], [.715, 1.1], [.655, 1.78], [-.655, 1.78]]
  frame.holes.push(rounded(screen, .045))
  skin(b, p, sheet(frame, (z, y) => [noseX(y) - noseCrown(z, y), y, z], px, SIZE, .2))
  glazed(b, p, screen, (z, y, out) => [noseX(y) - noseCrown(z, y) - out, y, z], pane.screen, q => [q[2], q[1]])
  // Lamps in the dark band: a rectangular sealed beam each side in a bright rim, side lamp and indicator under it.
  for (const s of [-1, 1]) {
    // Each fitting stands on the crowned panel where it is, turned a little to lie on it.
    const lampX = -HALF - noseCrown(.6, .885), lean: XYZ = [0, s * .07, 0]
    b.box(p.bright, lampX - .012, .885, s * .6, .03, .16, .23, '#c9cbc6', lean)
    b.put(p.body, inRect(new T.BoxGeometry(.012, .13, .2), part.lamp, SIZE), { at: [lampX - .024, .885, s * .6], turn: lean, fixedUV: true })
    b.box(p.lens, -HALF - noseCrown(.62, .7) - .006, .7, s * .62, .02, .055, .17, '#e9e6da', lean); b.box(p.lens, -HALF - .008, .7, s * .755, .021, .054, .09, '#d98a1e')
  }
  // Wipers parked across the foot of the glass.
  for (const z of [-.5, .1]) {
    // Arm and blade in three short lengths, so that they lie along the curved glass.
    for (let k = 0; k < 3; k++) { const z0 = z + k * .5 / 3, z1 = z0 + .5 / 3, y0 = 1.07 + k * .02, y1 = y0 + .02; b.rod(p.trim, [noseX(y0) - noseCrown(z0, y0) - .013, y0, z0], [noseX(y1) - noseCrown(z1, y1) - .013, y1, z1], .007, '#1b1b1c', 5); b.rod(p.trim, [noseX(y0 + .012) - noseCrown(z0, y0) - .008, y0 + .012, z0], [noseX(y1 + .012) - noseCrown(z1, y1) - .008, y1 + .012, z1], .0045, '#101010', 4) }
  }
  b.put(p.body, inRect(new T.BoxGeometry(.008, .12, .5), part.plateFront, SIZE), { at: [-HALF - .086, .47, 0], fixedUV: true })
}

function tail(b: Bag, p: VanPaints) {
  const px = (q: XYZ) => rearPx(q[2], q[1])
  const outline = new T.Shape([[-.765, .42], [.765, .42], [.765, BELT], [TOPW - .08, GUTTER], [-(TOPW - .08), GUTTER], [-.765, BELT]].map(([z, y]) => new T.Vector2(z, y)))
  const window: P2[] = [[-.58, 1.14], [.58, 1.14], [.55, 1.7], [-.55, 1.7]]
  outline.holes.push(rounded(window, .045))
  skin(b, p, sheet(outline, (z, y) => [tailX(y) + tailCrown(z, y), y, z], px, SIZE, .2))
  glazed(b, p, window, (z, y, out) => [tailX(y) + tailCrown(z, y) + out, y, z], pane.rear, q => [q[2], q[1]])
  // Tall lamp clusters at the corners: amber over red over white, in a dark surround.
  for (const s of [-1, 1]) {
    b.box(p.trim, HALF + .004, .86, s * .69, .02, .36, .13, '#1b1b1c')
    for (const [y, h, tint] of [[.98, .1, '#d98a1e'], [.86, .12, '#a3201a'], [.745, .09, '#e3e0d4']] as const) b.box(p.lens, HALF + .012, y, s * .69, .02, h - .008, .11, tint)
  }
  const mid = HALF + tailCrown(0, .7)
  b.box(p.trim, mid + .01, .72, 0, .03, .035, .2, '#1b1b1c'); b.box(p.bright, mid + .028, .72, 0, .012, .018, .12, '#c9cbc6')
  b.put(p.body, inRect(new T.BoxGeometry(.008, .12, .5), part.plateRear, SIZE), { at: [mid + .008, .58, 0], turn: [0, Math.PI, 0], fixedUV: true })
  b.box(p.lens, mid + .012, .665, 0, .02, .025, .1, '#e3e0d4')
}

// A bumper bar that wraps the corners, about the van's end at x.
function bumper(b: Bag, p: VanPaints, end: number) {
  const bar = new T.Shape(), half = HW + .015, r = .14
  bar.moveTo(-half, -.3); bar.lineTo(-half, -r); bar.quadraticCurveTo(-half, 0, -half + r, 0); bar.lineTo(half - r, 0); bar.quadraticCurveTo(half, 0, half, -r); bar.lineTo(half, -.3)
  bar.lineTo(half - .04, -.3); bar.lineTo(half - .04, -r); bar.quadraticCurveTo(half - .04, -.04, half - r, -.04); bar.lineTo(-half + r, -.04); bar.quadraticCurveTo(-half + .04, -.04, -half + .04, -r); bar.lineTo(-half + .04, -.3); bar.closePath()
  const geo = new T.ExtrudeGeometry(bar, { depth: .13, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 1, curveSegments: 6 })
  // Drawn in (across, outward): turn it to lie flat and face the right way.
  geo.rotateX(-Math.PI / 2).rotateY(end < 0 ? Math.PI / 2 : -Math.PI / 2)
  b.put(p.bright, geo, { at: [end < 0 ? -HALF - .075 : HALF + .06, .4, 0], tint: '#8f928e' })
  // A black rubber cap moulded round each corner of the bar, 12 mm proud of it.
  for (const s of [-1, 1]) {
    const from = end < 0 ? (s > 0 ? -Math.PI / 2 : Math.PI) : (s > 0 ? 0 : Math.PI / 2)
    b.put(p.trim, new T.CylinderGeometry(r + .012, r + .012, .112, 10, 1, false, from, Math.PI / 2), { at: [end < 0 ? -HALF - .075 + r : HALF + .06 - r, .465, s * (half - r)], tint: '#1b1b1c' })
  }
}

export function build(): T.Object3D {
  const b = new Bag(), p = vanPaints(AXLES)
  sides(b, p); roof(b, p); nose(b, p); tail(b, p)
  bumper(b, p, -1); bumper(b, p, 1)
  underside(b, p); cab(b, p)
  for (const ax of AXLES) for (const s of [-1, 1]) wheel(b, p, ax, s)
  const g = b.finish()
  g.name = 'white-van'
  return g
}
