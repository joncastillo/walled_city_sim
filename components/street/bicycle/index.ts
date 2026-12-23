import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { bikePaint, bikeRubber, bikeSaddle, bikeSteel } from '../../../materials/shop-metal'


export function bicycle(color: string, stepThrough: boolean) {
  const g = new T.Group(), rubber = bikeRubber(), steel = bikeSteel(), saddle = bikeSaddle(), frame = bikePaint(color)
  for (const x of [-.52, .52]) {
    for (const [radius, thickness, finish] of [[.321, .019, rubber], [.299, .009, steel]] as const) {
      const wheel = new T.Mesh(new T.TorusGeometry(radius, thickness, 6, 36), finish)
      wheel.position.set(x, .34, 0)
      g.add(wheel)
    }
    // Spokes leave the two hub flanges at a tangent and cross on their way to the rim.
    for (let i = 0; i < 28; i++) {
      const a = i * Math.PI / 14, side = i % 2 ? .034 : -.034, lead = a + (i % 4 < 2 ? .9 : -.9)
      rod(g, [x + .024 * Math.cos(lead), .34 + .024 * Math.sin(lead), side], [x + .296 * Math.cos(a), .34 + .296 * Math.sin(a), side * .12], .0016, steel, 3)
    }
    for (const z of [-.034, .034]) rod(g, [x, .34, z - .004], [x, .34, z + .004], .032, steel, 14)
    rod(g, [x, .315, 0], [x, .29, 0], .004, steel, 5)
    rod(g, [x, .34, -.055], [x, .34, .055], .022, steel)
  }
  const crank: XYZ = [-.08, .29, 0], stem: XYZ = [.356, .817, 0]
  const seat: XYZ = [-.223, .812, 0]
  rod(g, crank, stem, .022, frame)
  rod(g, crank, seat, .019, frame)
  rod(g, stepThrough ? [-.128, .462, 0] : seat, stem, .017, frame)
  for (const z of [-.046, .046]) {
    rod(g, [.52, .34, z], stem, .015, frame)
    rod(g, [-.52, .34, z], seat, .011, frame)
    rod(g, [-.52, .34, z], crank, .011, frame)
    rod(g, [-.52, .34, z], [-.694, .726, z], .007, steel)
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
  // Mudguards over both wheels and a bell by the grip.
  for (const [x, from, sweep] of [[-.52, .15, 2.55], [.52, .5, 1.9]] as const) {
    const guard = new T.Mesh(new T.TorusGeometry(.352, .014, 4, 24, sweep), frame)
    guard.position.set(x, .34, 0)
    guard.rotation.z = from
    guard.scale.z = 2.2
    g.add(guard)
  }
  const bell = new T.Mesh(new T.SphereGeometry(.028, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel)
  bell.position.set(.33, 1.012, .11)
  g.add(bell)
  rod(g, stem, [.355, .986, 0], .017, steel)
  wire(g, [[.23, 1, -.25], [.35, .986, -.14], [.35, .986, .14], [.23, 1, .25]], .013, steel)
  for (const s of [-1, 1]) {
    rod(g, [.23, 1, s * .25], [.31, .992, s * .18], .02, rubber)
    rod(g, [-.08, .29, s * .056], [-.08, .29 + s * .148, s * .056], .012, steel)
    // A rattrap pedal: two rubber blocks in a thin steel cage.
    for (const k of [-.026, .026]) box(g, [-.08 + k, .29 + s * .148, s * .105], [.018, .022, .09], rubber)
    for (const k of [-.046, .046]) box(g, [-.08, .29 + s * .148, s * .105 + k], [.08, .01, .006], steel)
  }
  rod(g, [-.08, .29, .04], [-.08, .29, .055], .09, steel, 18)
  for (const s of [-1, 1])
    rod(g, [-.52, .34 + s * .026, .05], [-.08, .29 + s * .085, .05], .006, rubber)
  rod(g, [-.19, .306, 0], [-.29, 0, .16], .01, steel)
  // Rod brakes: a lever under each grip, a linkage down the frame and blocks at both rims.
  for (const s of [-1, 1]) wire(g, [[.24, .975, s * .235], [.3, .965, s * .2], [.36, .965, s * .12]], .005, steel)
  wire(g, [[.36, .965, .12], [.38, .86, .05], [.4, .73, .03]], .004, steel)
  rod(g, [.4, .73, .03], [.49, .62, .03], .004, steel, 5)
  rod(g, [.352, .94, -.03], [.02, .34, -.03], .004, steel, 5)
  for (const [x, y] of [[.465, .645], [-.455, .645]]) for (const z of [-.028, .028]) box(g, [x, y, z], [.05, .016, .012], rubber).rotation.z = x > 0 ? -.75 : .75
  // A sheet guard over the chain, a lamp on the head tube and a red reflector on the rear guard.
  const cover = new T.Shape()
  cover.absarc(-.08, .29, .112, -Math.PI / 2, Math.PI / 2, false)
  cover.lineTo(-.52, .388)
  cover.absarc(-.52, .34, .048, Math.PI / 2, Math.PI * 1.5, false)
  cover.lineTo(-.08, .178)
  const guardPlate = new T.Mesh(new T.ExtrudeGeometry(cover, { depth: .006, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 8 }), frame)
  guardPlate.position.z = .064
  g.add(guardPlate)
  rod(g, [.38, .84, 0], [.45, .84, 0], .034, steel, 14)
  rod(g, [.45, .84, 0], [.458, .84, 0], .029, '#e8e2c4', 14)
  rod(g, [.356, .817, 0], [.385, .84, 0], .007, steel, 6)
  rod(g, [-.862, .43, 0], [-.878, .428, 0], .024, '#9a2a20', 10)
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
  return g
}

// Fittings for a working bicycle, in the bicycle's own frame: a prop stand down on the near side, a chain run, and
// either a slatted box on the rear carrier with a wire front basket, or a gas cylinder strapped on behind.
export function bicycleLoad(g: T.Group, load: 'box' | 'cylinder' | 'none') {
  const steel = bikeSteel(), rubber = bikeRubber()
  for (const s of [-1, 1]) rod(g, [-.3, .31, s * .02], [-.37, .012, s * .2], .011, steel, 6)
  for (const s of [-1, 1]) box(g, [-.37, .008, s * .2], [.05, .016, .035], rubber)
  for (const y of [.085, -.085]) rod(g, [-.52, .34 + y * .55, .048], [-.08, .29 + y, .048], .004, rubber, 4)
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
    rod(g, [.58, .8, 0], [.52, .34, 0], .006, steel, 5)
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
  roadKit(g, crank, seat, stem)
  return g
}

// What years on the street add: gilt lining at the lugs, chrome stays, a white tail on the rear guard,
// saddle springs, a tool roll, a bottle dynamo with its wire, tyre valves and a cable lock.
function roadKit(g: T.Group, crank: XYZ, seat: XYZ, stem: XYZ) {
  const steel = bikeSteel(), rubber = bikeRubber()
  const gilt = new T.MeshStandardMaterial({ color: '#c8a452', roughness: .3, metalness: .75 })
  const chrome = new T.MeshStandardMaterial({ color: '#d6d9da', roughness: .18, metalness: .85 })
  const white = new T.MeshStandardMaterial({ color: '#dcd8c8', roughness: .5 })
  const canvas = new T.MeshStandardMaterial({ color: '#5e5236', roughness: .9 })
  const band = (a: XYZ, b: XYZ, at: number, radius: number) => {
    const p = (t: number) => a.map((v, i) => v + (b[i] - v) * t) as XYZ
    rod(g, p(at - .018), p(at + .018), radius, gilt, 10)
  }
  for (const at of [.1, .88]) { band(crank, stem, at, .0235); band(crank, seat, at, .0205); band(seat, stem, at, .0185) }
  // Head badge.
  rod(g, [.366, .855, -.014], [.366, .855, .026], .014, gilt, 12)
  const tail = new T.Mesh(new T.TorusGeometry(.3525, .0148, 4, 10, .48), white)
  tail.position.set(-.52, .34, 0)
  tail.rotation.z = 2.22
  tail.scale.z = 2.25
  g.add(tail)
  for (const x of [-.52, .52]) for (const s of [-1, 1]) {
    const toward = x < 0 ? -1 : 1
    rod(g, [x, .34, s * .05], [x + toward * .25, .59, s * .03], .0035, chrome, 5)
    rod(g, [x, .42, 0], [x, .365, 0], .0045, chrome, 6)
  }
  for (const s of [-1, 1]) {
    const spring = new T.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => {
      const a = i / 8 * Math.PI * 2
      return new T.Vector3(-.318 + .018 * Math.cos(a), .852 + i * .0011, s * .045 + .018 * Math.sin(a))
    }))
    g.add(new T.Mesh(new T.TubeGeometry(spring, 90, .0038, 5), chrome))
  }
  const roll = new T.Mesh(new T.CapsuleGeometry(.027, .08, 4, 10), canvas)
  roll.rotation.x = Math.PI / 2
  roll.position.set(-.345, .862, 0)
  g.add(roll)
  for (const z of [-.035, .035]) rod(g, [-.345, .822, z], [-.345, .902, z], .007, rubber, 6)
  rod(g, [.475, .56, .055], [.455, .63, .055], .021, chrome, 12)
  rod(g, [.455, .63, .055], [.45, .65, .055], .014, rubber, 10)
  wire(g, [[.478, .555, .055], [.41, .74, .04], [.42, .835, .02]], .0028, rubber)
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
