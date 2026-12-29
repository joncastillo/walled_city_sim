import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { rod, type XYZ } from '../../../../engine/objects'
import { contactShadow } from '../../vehicles/contact-shadow'
import { floorMark, joined, oldConcrete, oldTimber, paintedSteel } from './finish'

const tilt = .022, seatY = .45, bore = .201, top = 1.55

// Round the exposed edges and bevel the mouths of both holes. Grain follows the length of the plank.
function plank() {
  const outline = new T.Shape()
  outline.moveTo(-.215, -.091)
  outline.lineTo(.215, -.091)
  outline.quadraticCurveTo(.226, -.091, .226, -.08)
  outline.lineTo(.226, .08)
  outline.quadraticCurveTo(.226, .091, .215, .091)
  outline.lineTo(-.215, .091)
  outline.quadraticCurveTo(-.226, .091, -.226, .08)
  outline.lineTo(-.226, -.08)
  outline.quadraticCurveTo(-.226, -.091, -.215, -.091)
  for (const x of [-bore, bore]) {
    const hole = new T.Path()
    hole.absarc(x, 0, .019, 0, Math.PI * 2, true)
    outline.holes.push(hole)
  }
  const geo = new T.ExtrudeGeometry(outline, {
    depth: .024, bevelSize: .004, bevelThickness: .004, bevelSegments: 3, curveSegments: 10,
  })
  geo.translate(0, 0, -.012).rotateX(-Math.PI / 2)
  const { position, uv, normal } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i)
    const face = Math.abs(normal.getY(i)) > .7
    uv.setXY(i, .5 + (Math.abs(normal.getX(i)) > .7 ? z : x) / .46, .5 + (face ? z : y) / .19)
  }
  return new T.Mesh(geo, oldTimber('#8a6a46'))
}

// Wind three ridges into one rope skin, including the length inside the bore.
function hangingLine(x: number, seatHeight: number, hemp: T.Material) {
  const bottom = seatHeight - .102
  const height = top - .157 - bottom
  const geo = new T.CylinderGeometry(1, 1, height, 15, 144)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i) + height / 2
    const u = Math.atan2(position.getX(i), position.getZ(i)) / (Math.PI * 2), v = y / height
    const turn = u - v * height / .13
    const tail = Math.max(0, 1 - y / .029) ** 2
    const rise = Math.max(0, (y - .12) / (height - .12))
    const radius = .0108 + .0015 * Math.cos(6 * Math.PI * turn) - .002 * tail
    position.setXYZ(i, position.getX(i) * radius + x + Math.sign(x) * (.013 * tail - .011 * rise),
      y + bottom, position.getZ(i) * radius + .012 * (1 - rise) + .016 * tail)
    uv.setXY(i, v * 5, turn)
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, hemp)
}

// P61 rooftop swing. Base at the origin in metres, seat facing +Z.
export function roofSwing() {
  const g = new T.Group(), half = .55
  const paint = paintedSteel('#7f918c'), bare = paintedSteel('#6a5445', 2.5, 12), foot = oldConcrete('#a49f90')
  const hemp = oldTimber('#8d7752', 21)
  const tube = (from: XYZ, to: XYZ, r: number, m: T.Material = paint) => rod(g, from, to, r, m, 18)
  const ring = (at: XYZ, r: number, gauge: number, turn: XYZ, m: T.Material = bare) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, gauge, 8, 24), m)
    mesh.position.set(...at)
    mesh.rotation.set(...turn)
    g.add(mesh)
  }
  const block = (at: XYZ, size: XYZ, m: T.Material, round = .012) => {
    const mesh = new T.Mesh(new RoundedBoxGeometry(...size, 2, round), m)
    mesh.position.set(...at)
    g.add(mesh)
    return mesh
  }
  const footing = (x: number, w: number, d: number) => {
    block([x, .035, 0], [w, .07, d], foot, .014)
    block([x, .075, 0], [w * .6, .009, d * .52], bare, .002)
    for (const s of [-1, 1]) {
      const a = x + s * w * .2, z = s * d * .16
      tube([a, .080, z], [a, .083, z], .013, bare)
      rod(g, [a, .0835, z], [a, .094, z], .009, bare, 6)
      tube([a, .0945, z], [a, .098, z], .005, bare)
    }
    const stain = floorMark(w * 1.7, d * 1.7, '96,56,26', .42, 7)
    stain.position.set(x, -.0007, 0)
    const shade = contactShadow(w * 1.45, d * 1.45, -.0003)
    shade.position.x = x
    g.add(stain, shade)
  }
  const seat = new T.Group()
  seat.position.set(0, seatY, .012)
  seat.rotation.z = tilt
  seat.add(plank())
  g.add(seat)
  const across: XYZ = [0, Math.PI / 2, 0]
  for (const s of [-1, 1]) {
    const x = s * half, out = s * (half + .6)
    footing(x, .26, .3)
    tube([x, .080, 0], [x, .105, 0], .046, bare)
    tube([x, .1055, 0], [x, .20, 0], .035, bare)
    tube([x, .2005, 0], [x, 1.301, 0], .034)
    tube([x, 1.3015, 0], [x, 1.36, 0], .043, bare)
    tube([x, 1.3605, 0], [x, top - .066, 0], .034)
    tube([x, top - .0655, 0], [x, top - .0455, 0], .048, bare)
    const bend = new T.Mesh(new T.TorusGeometry(.045, .042, 16, 12, Math.PI / 2), paint)
    bend.position.set(x - s * .045, top - .045, 0)
    bend.rotation.y = s > 0 ? 0 : Math.PI
    g.add(bend)
    tube([x - s * .0455, top, 0], [x - s * .0655, top, 0], .048, bare)

    // Shear the stay along X so both ends land flat on the steel.
    footing(out, .15, .17)
    block([x + s * .069, 1.331, 0], [.051, .058, .052], bare, .005)
    const stay = tube([out, .080, 0], [out, 1.3015, 0], .018)
    const shift = s * (.069 - .6)
    stay.geometry.applyMatrix4(new T.Matrix4().makeShear(0, 0, shift / 1.2215, 0, 0, 0))
    stay.position.x += shift / 2

    // Each link turns through the open centre of the preceding one.
    const at = s * .19
    ring([at, top - .013, 0], .056, .009, across)
    ring([at, top - .076, 0], .034, .006, [0, 0, 0])
    const loop = new T.CatmullRomCurve3([
      [-.1565, -.009], [-.148, -.009], [-.113, -.021], [-.094, 0],
      [-.113, .021], [-.148, .009], [-.1565, .009],
    ].map(([dy, z]) => new T.Vector3(at, top + dy, z)))
    g.add(new T.Mesh(new T.TubeGeometry(loop, 32, .008, 10), hemp))
    for (let i = 0; i < 6; i++) ring([at, top - .161 - i * .005, 0], .015, .0024, [Math.PI / 2, 0, 0], hemp)
    const y = seatY + s * bore * Math.sin(tilt)
    g.add(hangingLine(s * bore, y, hemp))
    // Two turns around the standing end, tight against the underside.
    const turns = Array.from({ length: 41 }, (_, i) => {
      const a = i * Math.PI / 10
      return new T.Vector3(s * (bore + .022 * Math.cos(a)), y - .026 - .001 * i, .012 + .022 * Math.sin(a))
    })
    const knot = new T.TubeGeometry(new T.CatmullRomCurve3(turns), 56, .0088, 10)
    g.add(new T.Mesh(knot, hemp))
    for (const end of [0, 1]) {
      const cap = new T.Mesh(new T.CircleGeometry(.0088, 10), hemp)
      cap.position.copy(turns[end * 40])
      cap.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), knot.tangents[end * 56].clone().multiplyScalar(end ? 1 : -1))
      g.add(cap)
    }

    const cleat = block([s * .14, -.0255, 0], [.035, .018, .17], oldTimber('#6d5438', 31), .005)
    seat.add(cleat)
    for (const z of [-.052, .052]) rod(seat, [s * .14, .0165, z], [s * .14, .0185, z], .006, bare)
  }
  tube([-half + .066, top, 0], [half - .066, top, 0], .033)
  for (const s of [-1, 1]) {
    const scuff = floorMark(.26, .62, '74,62,46', .10, 4 + s)
    scuff.position.set(s * .118, .0005 + s * .0002, .11)
    g.add(scuff)
  }
  joined(g)
  for (const part of g.children) {
    if (part instanceof T.Mesh && !part.material.transparent) part.castShadow = part.receiveShadow = true
  }
  return g
}
