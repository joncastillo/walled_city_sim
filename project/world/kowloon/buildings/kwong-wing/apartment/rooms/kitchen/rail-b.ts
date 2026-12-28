import * as T from 'three'
import { metal, turned } from '../../../../../../../components/household/fittings'
import { markCondition } from '../../../../../../../materials/condition'
import { railCloth, railFinish } from './rail-surfaces'

// Metres from the left return, 70 mm below the pantry shelf in 1B.
export function kitchenRailB(g: T.Group, x: number, y: number, z: number) {
  const first = g.children.length
  const steel = railFinish('steel')
  const worn = metal('#827464')
  const width = 1.33
  const path = new T.CurvePath<T.Vector3>()
  const point = (u: number, v: number) => new T.Vector3(x + u, y + v, z)
  path.add(new T.LineCurve3(point(0, .063), point(0, .024)))
  path.add(new T.QuadraticBezierCurve3(point(0, .024), point(0, 0), point(.024, 0)))
  path.add(new T.LineCurve3(point(.024, 0), point(width - .024, 0)))
  path.add(new T.QuadraticBezierCurve3(point(width - .024, 0), point(width, 0), point(width, .024)))
  path.add(new T.LineCurve3(point(width, .024), point(width, .063)))
  // Sample each bend independently of the long straight run.
  const spine = new T.CatmullRomCurve3(path.getPoints(8))
  spine.getPointAt = t => spine.getPoint(t)
  spine.getTangentAt = t => spine.getTangent(t)
  const bar = new T.Mesh(new T.TubeGeometry(spine, spine.points.length - 1, .009, 16), steel)
  bar.name = 'Utensil rail'
  g.add(bar)
  for (const u of [x, x + width]) {
    turned(g, 'Shelf socket', [u, y + .0631, z], [
      [0, 0], [.01, 0], [.012, .003], [.021, .004], [.022, .005], [.022, .0067], [0, .0067],
    ], worn, 24)
    for (const side of [-1, 1]) {
      turned(g, 'Socket screw', [u, y + .0646, z + side * .0165], [
        [0, 0], [.002, .0004], [.003, .0015], [0, .0015],
      ], steel, 10)
    }
  }

  // Preserve the six tools and blue check from the original seed 22.
  const tools = ['Wire skimmer', 'Ladle', 'Rice paddle', 'Spatula blade', 'Small pan', 'Wok scoop']
  tools.forEach((name, i) => {
    const u = x + [.084, .227, .37, .52, .706, .902][i]
    const v = y - [.204, .185, .169, .214, .18, .222][i]
    const depth = z + .022
    hanger(g, u, y, z, worn)
    const bamboo = i === 2
    const grip = railFinish(bamboo ? 'bamboo' : i === 1 || i === 4 ? 'black' : 'lacquer')
    const end = y - (i === 4 ? .151 : .135)
    const handle = turned(g, 'Worn grip', [u, end, depth], [
      [0, 0], [.01, 0], [.011, .004], [.01, .012], [.009, .035],
      [.012, .067], [.012, y - end - .052], [.01, y - end - .048], [.005, y - end - .047], [0, y - end - .047],
    ], grip)
    if (i === 4) handle.scale.x = 1.32
    turned(g, 'Handle socket', [u, v + .0001, depth], [
      [0, 0], [.007, 0], [.005, .009], [.005, end - v - .009], [.01, end - v - .007],
      [.0105, end - v - .002], [.01, end - v - .0003], [0, end - v - .0003],
    ], bamboo ? grip : steel)
    if (i === 0) skimmer(g, u, v, depth, steel)
    else if (bamboo || i === 3) {
      const head = turned(g, name, [u, v, depth], bamboo ? [
        [0, -.108], [.018, -.104], [.034, -.09], [.041, -.068], [.038, -.046],
        [.029, -.029], [.012, -.01], [.007, 0], [0, 0],
      ] : [
        [0, -.092], [.043, -.09], [.049, -.087], [.05, -.083], [.047, -.036],
        [.042, -.03], [.014, -.013], [.007, 0], [0, 0],
      ], bamboo ? grip : steel, 32)
      head.scale.z = bamboo ? .15 : .065
    } else {
      const r = i === 1 ? .041 : i === 4 ? .065 : .053
      const d = i === 1 ? .032 : .024
      const bowl = turned(g, name, [u, v - r, depth], [
        [0, -d], [r * .44, -d], [r * .66, -d * .88], [r * .84, -d * .6], [r - .003, -.003],
        [r, -.001], [r, .001], [r - .0015, .002], [r - .003, .001], [r - .004, -.003],
        [r * .81, -d * .56], [r * .64, -d * .8], [r * .43, .0016 - d], [0, .0016 - d],
      ], i === 4 ? railFinish('black') : steel, 36)
      // Project across the dish so scratches do not converge at its centre.
      const { position, uv } = bowl.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        uv.setXY(j, .5 + position.getX(j) / (2 * r), .5 + position.getZ(j) / (2 * r))
      }
      bowl.rotation.x = Math.PI / 2
      if (i === 5) bowl.scale.x = 1.18
    }
  })
  railCloth(g, x + 1.14, y, z)
  for (const part of g.children.slice(first)) markCondition(part, 'dirty')
}

function hanger(g: T.Group, x: number, y: number, z: number, finish: T.Material) {
  const points: T.Vector3[] = []
  for (const sign of [1, -1]) {
    const radius = sign > 0 ? .0115 : .0105
    for (let i = 0; i <= 12; i++) {
      const angle = Math.PI * i / 12
      points.push(new T.Vector3(x, y + (sign > 0 ? 0 : -.023) + sign * radius * Math.sin(angle),
        z + (sign > 0 ? 0 : .022) - radius * Math.cos(angle)))
    }
  }
  const curve = new T.CatmullRomCurve3(points)
  const hook = new T.Mesh(new T.TubeGeometry(curve, 40, .0022, 8), finish)
  hook.name = 'S hook'
  g.add(hook)
  const eye = new T.Mesh(new T.TorusGeometry(.008, .001, 8, 24), finish)
  eye.position.set(x, y - .0379, z + .022)
  eye.name = 'Hanging eye'
  g.add(eye)
}

function skimmer(g: T.Group, x: number, y: number, z: number, finish: T.Material) {
  const rim = new T.Mesh(new T.TorusGeometry(.059, .002, 8, 40), finish)
  rim.position.set(x, y - .061, z)
  rim.name = 'Wire skimmer'
  g.add(rim)
  // Two layers of wire behind the lip. Shorten each chord to the rim.
  for (const horizontal of [false, true]) {
    for (let i = -7; i <= 7; i++) {
      const offset = i * .008
      const length = 2 * Math.sqrt(.059 ** 2 - offset ** 2)
      const wire = new T.Mesh(new T.CylinderGeometry(.0006, .0006, length, 6), finish)
      wire.position.set(x + (horizontal ? 0 : offset), y - .061 + (horizontal ? offset : 0), z - (horizontal ? .004 : .0027))
      if (horizontal) wire.rotation.z = Math.PI / 2
      g.add(wire)
    }
  }
}
