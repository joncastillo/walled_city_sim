import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { bikeRubber, bikeSaddle, bikeSteel } from '../../../materials/shop-metal'
import { mudguard } from './mudguard'
import { drivetrain } from './drivetrain'
import { chrome, ENAMEL_RUN, frameEnamel, tyre } from './finish'
import { enamelArc, lug, tube } from './frame'

// Gold lining and the head badge.
const gilt = new T.MeshStandardMaterial({ color: '#b8964a', roughness: .38, metalness: .7 })

export function bicycle(color: string, stepThrough: boolean) {
  const g = new T.Group(), rubber = bikeRubber(), steel = bikeSteel(), saddle = bikeSaddle(), frame = frameEnamel(color)
  for (const x of [-.52, .52]) {
    // The tyre and rim share the same bead edges and angular samples.
    const bead = Math.PI * 5 / 6
    const section = Array.from({ length: 17 }, (_, i) => {
      const angle = bead * (i / 8 - 1)
      return new T.Vector2(.3195 + .02 * Math.cos(angle), .02 * Math.sin(angle))
    })
    const casing = new T.LatheGeometry(section, 112).rotateX(Math.PI / 2)
    const uv = casing.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) - .5) * bead / Math.PI)
    const wheel = new T.Mesh(casing, tyre())
    wheel.position.set(x, .34, 0)
    g.add(wheel)
    // Rolled rim with flat braking tracks and a recessed bed for the spokes.
    const profile = [[.301, .012], [.291, .012], [.289, .01], [.287, .005],
      [.287, -.005], [.289, -.01], [.291, -.012], [.301, -.012]]
    const track = [section[16], ...profile.map(([r, z]) => new T.Vector2(r, z)), section[0]]
    const rim = new T.LatheGeometry(track, 112).rotateX(Math.PI / 2)
    const hoop = new T.Mesh(rim, chrome())
    hoop.position.copy(wheel.position)
    g.add(hoop)
    mudguard(g, x, frame)
    // Spokes leave the two hub flanges at a tangent and cross on their way to the rim.
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI / 14, side = i % 2 ? .034 : -.034, lead = a + (i % 4 < 2 ? .9 : -.9)
      const hole: XYZ = [x + .287 * Math.cos(a), .34 + .287 * Math.sin(a), side * .12]
      rod(g, [x + .024 * Math.cos(lead), .34 + .024 * Math.sin(lead), side], hole, .0016, steel, 3)
    }
    for (const z of [-.034, .034]) rod(g, [x, .34, z - .004], [x, .34, z + .004], .032, steel, 14)
    rod(g, [x, .34, -.055], [x, .34, .055], .022, steel)
    rod(g, [x, .34, -.068], [x, .34, .068], .008, steel, 8) // Axle ends and their nuts.
    for (const s of [-1, 1]) rod(g, [x, .34, s * .057], [x, .34, s * .066], .013, steel, 6)
    // The tyre valve stands in from the rim. Its mesh sits on the axle, so it goes round with the wheel.
    const valve = new T.Mesh(new T.CylinderGeometry(.004, .004, .03, 8).translate(0, -.272, 0).rotateZ(Math.PI / 28), chrome())
    valve.position.set(x, .34, 0)
    g.add(valve)
  }
  // Head tube B to H, raked back; the top and down tubes meet it, and the fork turns inside it.
  const crank: XYZ = [-.08, .29, 0], seat: XYZ = [-.223, .812, 0]
  const headLow: XYZ = [.368, .715, 0], headHigh: XYZ = [.326, .845, 0]
  const downEnd: XYZ = [.362, .733, 0], topEnd: XYZ = [.3356, .815, 0]
  const topStart: XYZ = stepThrough ? [-.128, .462, 0] : seat
  tube(g, headLow, headHigh, .023, frame)
  tube(g, crank, downEnd, .021, frame)
  tube(g, crank, seat, .019, frame)
  tube(g, topStart, topEnd, .016, frame)
  lug(g, downEnd, crank, .021, .055, frame, gilt)
  lug(g, topEnd, topStart, .016, .045, frame, gilt)
  lug(g, topStart, topEnd, .016, .045, frame, gilt)
  lug(g, crank, downEnd, .021, .065, frame, gilt)
  lug(g, crank, seat, .019, .06, frame, gilt)
  lug(g, seat, crank, .019, .045, frame, gilt)
  // Headset cups, then the bottom bracket shell and the axle through it.
  for (const [a, b] of [[headLow, [.3705, .7074, 0]], [headHigh, [.3235, .8526, 0]]] as [XYZ, XYZ][]) rod(g, a, b, .027, chrome(), 16)
  for (const [from, to, radius, finish] of [[-.047, .047, .028, frame], [-.095, .095, .009, steel]] as const)
    rod(g, [-.08, .29, from], [-.08, .29, to], radius, finish, 16).userData.fixed = true
  // Fork: a flat crown under the head tube and two blades curving forward to the axle.
  rod(g, [.372, .701, -.056], [.372, .701, .056], .013, chrome(), 12)
  rod(g, [.372, .701, 0], headLow, .016, steel, 10)
  for (const s of [-1, 1]) {
    enamelArc(wire(g, [[.372, .701, s * .048], [.406, .612, s * .05], [.456, .49, s * .05], [.52, .34, s * .05]], .0115, frame).geometry, .39, s * .27)
    // Stays step outward round the tyre before closing on the seat lug and the bottom bracket.
    const chain: XYZ = [-.166, .3, s * .039], upper: XYZ = [-.312, .67, s * .046]
    tube(g, [-.52, .34, s * .046], chain, .011, frame)
    tube(g, chain, [-.08, .29, s * .022], .011, frame)
    tube(g, [-.52, .34, s * .052], upper, .01, frame)
    tube(g, upper, [-.223, .806, s * .012], .01, frame)
    rod(g, [-.52, .34, s * .052], [-.694, .726, s * .05], .007, steel)
    rod(g, [-.335, .726, s * .024], [-.281, .72, s * .033], .006, steel, 6)
  }
  for (const z of [-.072, -.024, .024, .072]) rod(g, [-.73, .726, z], [-.335, .726, z], .006, steel, 5)
  for (const x of [-.73, -.53, -.335]) rod(g, [x, .726, -.078], [x, .726, .078], .007, steel, 5)
  rod(g, seat, [-.25, .91, 0], .015, steel)
  // A sprung leather saddle: a broad rounded seat drawing in to a narrow nose.
  const shape = new T.Shape()
  shape.moveTo(-.34, 0)
  shape.bezierCurveTo(-.35, .075, -.285, .095, -.235, .07)
  shape.bezierCurveTo(-.19, .032, -.13, .024, -.085, .018)
  shape.quadraticCurveTo(-.06, 0, -.085, -.018)
  shape.bezierCurveTo(-.13, -.024, -.19, -.032, -.235, -.07)
  shape.bezierCurveTo(-.285, -.095, -.35, -.075, -.34, 0)
  const seatTop = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .018, bevelSize: .009, bevelThickness: .012, bevelSegments: 2, curveSegments: 6 }).rotateX(-Math.PI / 2).translate(0, .91, 0), saddle)
  g.add(seatTop)
  for (const z of [-.04, .04]) rod(g, [-.3, .91, z], [-.25, .875, z * .4], .006, steel, 5)
  const bell = new T.Mesh(new T.SphereGeometry(.028, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel)
  bell.position.set(.345, .999, .11)
  g.add(bell)
  // Quill stem up out of the head tube, its neck reaching forward to the bar clamp.
  wire(g, [[.3235, .8526, 0], [.302, .921, 0], [.303, .937, 0], [.34, .976, 0]], .012, chrome())
  rod(g, [.35, .986, -.022], [.35, .986, .022], .017, chrome(), 12)
  wire(g, [[.23, 1, -.25], [.35, .986, -.14], [.35, .986, .14], [.23, 1, .25]], .013, steel)
  for (const s of [-1, 1]) {
    rod(g, [.23, 1, s * .25], [.31, .992, s * .18], .02, rubber)
    rod(g, [-.08, .29, s * .09], [-.08, .29 + s * .148, s * .09], .01, chrome())
    rod(g, [-.08, .29 + s * .148, s * .09], [-.08, .29 + s * .148, s * .185], .006, steel, 6)
    // A rattrap pedal: two rubber blocks in a thin steel cage.
    for (const k of [-.026, .026]) box(g, [-.08 + k, .29 + s * .148, s * .142], [.018, .022, .09], rubber)
    for (const k of [-.046, .046]) box(g, [-.08, .29 + s * .148, s * .142 + k], [.08, .01, .006], chrome())
  }
  drivetrain(g, chrome(), steel)
  // Mount on the left stay, clear of the tyre and the chain.
  wire(g, [[-.166, .29, -.039], [-.19, .244, -.044], [-.23, .19, -.055],
    [-.29, .012, -.16]], .009, steel).name = 'side-stand'
  const foot = new T.Mesh(new T.SphereGeometry(.012, 12, 8), rubber)
  foot.name = 'side-stand'
  foot.position.set(-.29, .009, -.16)
  foot.scale.set(1.4, .7, 1)
  g.add(foot)
  // Rod brakes: a lever under each grip, a linkage down the frame and blocks at both rims.
  for (const s of [-1, 1]) wire(g, [[.24, .975, s * .235], [.3, .965, s * .2], [.36, .965, s * .12]], .005, steel)
  wire(g, [[.36, .965, .12], [.38, .86, .05], [.4, .73, .04]], .004, steel)
  rod(g, [.4, .73, .04], [.49, .62, .04], .004, steel, 5)
  rod(g, [.49, .62, .04], [.465, .645, .035], .004, steel, 5)
  rod(g, [.352, .94, -.03], [.02, .34, -.03], .004, steel, 5)
  for (const [x, y] of [[.465, .645], [-.455, .645]]) for (const z of [-.028, .028]) box(g, [x, y, z], [.05, .016, .012], rubber).rotation.z = x > 0 ? -.75 : .75
  // A sheet guard over the chain, a lamp on the head tube and a red reflector on the rear guard.
  const cover = new T.Shape()
  cover.absarc(-.08, .29, .112, 0, Math.PI / 2, false)
  cover.lineTo(-.52, .394)
  cover.lineTo(-.52, .358)
  cover.lineTo(-.08, .345)
  cover.absarc(-.08, .29, .066, Math.PI / 2, 0, true)
  const guardPlate = new T.Mesh(new T.ExtrudeGeometry(cover, { depth: .006, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 8 }), frame)
  guardPlate.position.z = .069
  // An extruded shape's UVs are in metres: fit them round the enamel map.
  const flat = guardPlate.geometry.attributes.uv
  for (let i = 0; i < flat.count; i++) flat.setXY(i, flat.getX(i) * 8, flat.getY(i) / ENAMEL_RUN)
  g.add(guardPlate)
  rod(g, [.38, .8, 0], [.447, .8, 0], .032, chrome(), 16)
  rod(g, [.447, .8, 0], [.454, .8, 0], .027, '#e8e2c4', 16)
  rod(g, [.341, .8, 0], [.385, .8, 0], .006, steel, 6)
  // The things an owner adds: a ring lock round the rear rim and a cleaning rag knotted to the carrier.
  const lock = new T.Mesh(new T.TorusGeometry(.055, .008, 6, 16, Math.PI * 1.6), steel)
  lock.position.set(-.43, .625, 0)
  lock.rotation.set(0, Math.PI / 2, 2.2)
  g.add(lock)
  box(g, [-.425, .66, .05], [.035, .06, .025], rubber)
  const rag = new T.Mesh(new T.PlaneGeometry(.085, .17, 3, 5), new T.MeshLambertMaterial({ color: '#8d7f6c', side: T.DoubleSide }))
  const cloth = rag.geometry.attributes.position
  for (let i = 0; i < cloth.count; i++) cloth.setZ(i, Math.sin(cloth.getX(i) * 90) * .012 * (.085 - cloth.getY(i)) / .17)
  rag.geometry.computeVertexNormals()
  rag.position.set(-.69, .63, .082)
  g.add(rag)
  rod(g, [-.69, .726, .078], [-.69, .705, .082], .012, '#8d7f6c', 6)
  roadKit(g)
  return g
}

// Fittings for a working bicycle, in the bicycle's own frame: a prop stand down on the near side, a chain run, and
// either a slatted box on the rear carrier with a wire front basket, or a gas cylinder strapped on behind.
export function bicycleLoad(g: T.Group, load: 'box' | 'cylinder' | 'none') {
  const steel = bikeSteel(), rubber = bikeRubber()
  // The prop stand takes over from the side stand.
  for (const part of g.children.filter(o => o.name === 'side-stand')) g.remove(part)
  for (const s of [-1, 1]) {
    const padTop = .017
    const leg = wire(g, [[-.3, .305, s * .042], [-.33, .19, s * .046],
      [-.368, .055, s * .19], [-.37, .035, s * .2], [-.37, padTop, s * .2]], .011, steel)
    leg.userData.fixed = true
    box(g, [-.37, padTop - .008, s * .2], [.05, .016, .035], rubber)
  }
  if (load === 'box') {
    const wood = new T.MeshStandardMaterial({ color: '#8b6a42', roughness: .92 })
    for (let k = 0; k < 4; k++) {
      const y = .755 + k * .075
      for (const s of [-1, 1]) {
        box(g, [-.55, y, s * .19], [.44, .056, .016], wood)
        box(g, [-.55 + s * .212, y, 0], [.016, .056, .37], wood)
      }
    }
    box(g, [-.55, .729, 0], [.44, .012, .39], wood)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [-.55 + sx * .2, .868, sz * .17], [.028, .29, .028], wood)
    for (const x of [-.66, -.45]) wire(g, [[x, .74, -.21], [x, 1.04, -.2], [x + .02, 1.045, .2], [x, .74, .21]], .008, rubber)
    // The front basket hangs off the bars on two stays.
    for (const y of [.8, .88, .96]) {
      const half = .12 + (y - .8) * .25
      wire(g, [[.47, y, -half], [.69, y, -half], [.69, y, half], [.47, y, half], [.47, y, -half]], .005, steel)
    }
    for (let k = 0; k <= 4; k++) for (const s of [-1, 1]) {
      rod(g, [.47 + k * .055, .8, s * .12], [.47 + k * .055, .96, s * .16], .003, steel, 4)
      rod(g, [s > 0 ? .69 : .47, .8, -.12 + k * .06], [s > 0 ? .69 : .47, .96, -.16 + k * .08], .003, steel, 4)
    }
    for (let k = 0; k <= 4; k++) rod(g, [.47, .8, -.12 + k * .06], [.69, .8, -.12 + k * .06], .003, steel, 4)
    for (const s of [-1, 1]) rod(g, [.58, .795, s * .12], [.52, .353, s * .064], .005, steel, 6)
  }
  if (load === 'cylinder') {
    const shell = new T.MeshStandardMaterial({ color: '#7f8a86', roughness: .55, metalness: .45 })
    rod(g, [-.55, .733, 0], [-.55, 1.15, 0], .15, shell, 20)
    const dome = new T.Mesh(new T.SphereGeometry(.15, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), shell)
    dome.position.set(-.55, 1.15, 0)
    dome.scale.y = .5
    g.add(dome)
    const collar = new T.Mesh(new T.TorusGeometry(.07, .012, 6, 20), shell)
    collar.position.set(-.55, 1.26, 0)
    collar.rotation.x = Math.PI / 2
    g.add(collar)
    rod(g, [-.55, 1.21, 0], [-.55, 1.27, 0], .022, steel, 8)
    for (const s of [-1, 1]) rod(g, [-.55 + s * .06, 1.19, 0], [-.55 + s * .07, 1.265, 0], .008, shell, 5)
    for (const y of [.84, 1.06]) {
      const strap = new T.Mesh(new T.TorusGeometry(.153, .009, 4, 24), rubber)
      strap.position.set(-.55, y, 0)
      strap.rotation.x = Math.PI / 2
      g.add(strap)
    }
  }
  return g
}

// What years on the street add: a head badge, saddle springs,
// a tool roll, a bottle dynamo with its wire and a cable lock.
function roadKit(g: T.Group) {
  const steel = bikeSteel(), rubber = bikeRubber(), bright = chrome()
  const canvas = new T.MeshStandardMaterial({ color: '#5e5236', roughness: .9 })
  // Head badge, a thin plate on the front of the head tube.
  rod(g, [.3755, .761, 0], [.3785, .762, 0], .012, gilt, 16)
  for (const s of [-1, 1]) {
    const spring = new T.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => {
      const a = i / 8 * Math.PI * 2
      return new T.Vector3(-.318 + .018 * Math.cos(a), .852 + i * .0011, s * .045 + .018 * Math.sin(a))
    }))
    g.add(new T.Mesh(new T.TubeGeometry(spring, 90, .0038, 5), bright))
  }
  const roll = new T.Mesh(new T.CapsuleGeometry(.027, .08, 4, 10), canvas)
  roll.rotation.x = Math.PI / 2
  roll.position.set(-.345, .862, 0)
  g.add(roll)
  for (const z of [-.035, .035]) rod(g, [-.345, .822, z], [-.345, .902, z], .007, rubber, 6)
  rod(g, [.43, .56, .082], [.41, .625, .082], .021, bright, 12)
  rod(g, [.41, .625, .082], [.405, .643, .082], .014, rubber, 10)
  rod(g, [.423, .585, .055], [.422, .585, .065], .009, steel, 6)
  wire(g, [[.433, .555, .082], [.44, .68, .06], [.41, .79, .028]], .0028, rubber)
  // The cable lock is looped round the seat tube and carrier stay.
  wire(g, [[-.19, .72, .03], [-.29, .62, .075], [-.24, .5, .075], [-.14, .55, .04], [-.19, .72, -.02]], .01, '#8a2c22')
  rod(g, [-.25, .5, .075], [-.21, .505, .072], .019, steel, 10)
}

/** The soft shade under a standing bicycle. Add it to the bicycle where its wheels rest on a floor. */
let shade: T.Material | undefined
export function bicycleShade() {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(256, 64, c => {
    c.scale(1, .25)
    for (const [x, size, alpha] of [[58, 40, .9], [198, 40, .9], [128, 118, .5]]) {
      const f = c.createRadialGradient(x, 128, 2, x, 128, size)
      f.addColorStop(0, `rgba(8,6,4,${alpha})`); f.addColorStop(1, 'rgba(8,6,4,0)')
      c.fillStyle = f; c.fillRect(0, 0, 256, 256)
    }
  }) })
  const m = new T.Mesh(new T.PlaneGeometry(1.9, .42), shade)
  m.rotation.x = -Math.PI / 2
  m.position.y = .004
  return m
}
