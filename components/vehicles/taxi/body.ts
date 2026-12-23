import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The sedan's pressed shell and cabin. Metres, road level at y = 0, nose along +X.
export const axles = [-1.42, 1.39]

// drape() leaves parts with a drawn map alone. A flat swatch keeps glass and trim out of the body paintings.
export function swatch(color: string) {
  return canvasMap(4, 4, c => { c.fillStyle = color; c.fillRect(0, 0, 4, 4) })
}

// The side outline, with the wheel arches cut out of it, pressed across the width with rounded edges.
export function shell(finish: T.Material) {
  const s = new T.Shape(), bevel = .065, depth = 1.67 - bevel * 2
  s.moveTo(-2.17, .34)
  for (const x of axles) {
    s.lineTo(x - .43, .27)
    s.absarc(x, .31, .415, Math.PI - .1, .1, true)
    s.lineTo(x + .43, .27)
  }
  s.lineTo(2.17, .33)
  for (const [x, y] of [[2.23, .46], [2.21, .76], [2.14, .815], [1.6, .868], [1.0, .9], [.9, .885], [-1.28, .885], [-1.36, .93], [-2.12, .918], [-2.21, .84], [-2.23, .45]])
    s.lineTo(x, y)
  s.closePath()
  const geometry = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 18 })
  geometry.translate(0, 0, -depth / 2)
  // Split the long triangles first, or the lean of the flanks shows as creases across the doors.
  const fine = new TessellateModifier(.11, 12).modify(geometry)
  const at = fine.attributes.position
  for (let i = 0; i < at.count; i++) {
    // The flanks lean in toward the windows and the corners draw in at the ends.
    const x = at.getX(i), y = at.getY(i)
    const lean = 1 - T.MathUtils.smoothstep(y, .72, .95) * .045
    const ends = 1 - T.MathUtils.smoothstep(Math.abs(x), 1.75, 2.25) * .05
    at.setZ(i, at.getZ(i) * lean * ends)
  }
  return new T.Mesh(toCreasedNormals(fine, Math.PI / 5), finish)
}

// A flat bar between two points of the cabin side, `wide` along the car.
function pillar(g: T.Group, from: XYZ, to: XYZ, wide: number, finish: T.Material) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to)
  const bar = new T.Mesh(new RoundedBoxGeometry(wide, a.distanceTo(b) + .02, .04, 2, .014), finish)
  bar.position.copy(a).lerp(b, .5)
  const along = b.clone().sub(a)
  bar.rotation.order = 'ZXY'
  bar.rotation.z = -Math.atan2(along.x, along.y)
  bar.rotation.x = Math.atan2(along.z, Math.hypot(along.x, along.y))
  g.add(bar)
}

// Glazing, pillars, roof rails and what shows through the windows.
export function cabin(g: T.Group, frame: T.Material, envMap: T.Texture, driven = true) {
  const glass = new T.MeshStandardMaterial({ map: swatch('#8fa4a4'), color: '#54696a', roughness: .04, metalness: .2, envMap, envMapIntensity: .5,
    transparent: true, opacity: .22, depthWrite: false, side: T.DoubleSide })
  const belt = .885, roof = 1.385
  // Each pane as its four corners: screen, rear light and the two sides.
  const front: XYZ[] = [[1.0, belt, -.735], [1.0, belt, .735], [.55, roof, .63], [.55, roof, -.63]]
  const back: XYZ[] = [[-1.42, .915, .72], [-1.42, .915, -.72], [-1.04, roof, -.63], [-1.04, roof, .63]]
  const panes = [front, back, ...[-1, 1].map(s => [[-1.42, belt, s * .755], [1.0, belt, s * .755], [.55, roof, s * .645], [-1.04, roof, s * .645]] as XYZ[])]
  for (const [a, b, c, d] of panes) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
    geometry.computeVertexNormals()
    g.add(new T.Mesh(geometry, glass))
  }
  for (const s of [-1, 1]) {
    pillar(g, [1.01, belt, s * .755], [.55, roof, s * .645], .07, frame)
    pillar(g, [-.23, belt, s * .756], [-.23, roof, s * .647], .075, frame)
    pillar(g, [-1.36, belt, s * .75], [-1.0, roof, s * .642], .17, frame)
    pillar(g, [.55, roof, s * .643], [-1.04, roof, s * .643], .05, frame)
  }
  const inside = (color: string, roughness = .8) => new T.MeshStandardMaterial({ map: swatch(color), roughness })
  const vinyl = inside('#2b2624', .55), dash = inside('#1b1a18', .6), cloth = inside('#c9c3b4')
  const solid = (at: XYZ, size: XYZ, finish: T.Material, tilt = 0, radius = .05) => {
    const part = new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), finish)
    part.position.set(...at); part.rotation.z = tilt
    g.add(part)
  }
  // The shell is closed across the top, so the floor and footwells are drawn dark on it.
  solid([-.2, .888, 0], [2.3, .006, 1.48], dash, 0, .002)
  solid([.93, .9, 0], [.3, .08, 1.44], dash, 0, .03)
  solid([-1.3, .91, 0], [.26, .03, 1.38], dash, 0, .012)
  for (const z of [-.37, .37]) {
    solid([-.06, 1.03, z], [.13, .4, .52], vinyl, .14)
    solid([-.12, 1.27, z], [.09, .13, .24], vinyl, .1, .035)
    // The white seat cover taxis fitted over the top of each back.
    solid([-.078, 1.16, z], [.145, .11, .46], cloth, .14, .02)
  }
  solid([-1.02, 1.02, 0], [.16, .38, 1.36], vinyl, .2)
  // Right-hand drive.
  const wheel = new T.Mesh(new T.TorusGeometry(.17, .017, 8, 28), dash)
  wheel.position.set(.7, 1.0, .37); wheel.rotation.y = Math.PI / 2; wheel.rotation.x = -.4
  g.add(wheel)
  solid([.77, .95, .37], [.19, .03, .03], dash, -.45, .01)
  if (!driven) return
  // The driver: shoulders, head and arms to the wheel.
  const shirt = inside('#b9c2c8'), skin = inside('#a9785a', .6), hair = inside('#17120f', .5)
  solid([.13, 1.06, .37], [.2, .34, .4], shirt, -.08, .09)
  const head = new T.Mesh(new T.SphereGeometry(.1, 18, 14), skin)
  head.position.set(.17, 1.29, .37); head.scale.set(1, 1.15, .9)
  const top = new T.Mesh(new T.SphereGeometry(.106, 18, 10, 0, Math.PI * 2, 0, Math.PI * .52), hair)
  top.position.set(.16, 1.302, .37); top.scale.set(1, 1.15, .92); top.rotation.z = .35
  g.add(head, top)
  for (const z of [.21, .53]) solid([.4, 1.02, z], [.46, .065, .075], shirt, -.12, .03)
}
