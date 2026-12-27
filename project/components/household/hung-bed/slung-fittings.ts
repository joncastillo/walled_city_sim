import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { chipped, plain, softBox } from '../worn-kit'

// The joinery and cover of a slung tray .76 wide and 1.76 long, laid along x with its front toward +z.
// 'base' is the height of the underside of its boards. The rails stand .1 above that, their faces at z .404
// and x .904. Sizes and hardware are inferred, like the rest of the bed.

// Cross timbers under the boards, with a nail up into each of the five planks.
export function bearers(g: T.Object3D, base: number, wood: T.Material) {
  const head = plain('#2e2a24', .5, .7), r = random(41)
  for (const x of [-.6, .02, .6]) {
    softBox(g, [x, base - .011, 0], [.052, .022, .808], wood, .003)
    for (let i = -2; i <= 2; i++) {
      const at = x + (r() - .5) * .022, z = i * .152 + (r() - .5) * .02
      rod(g, [at, base - .0245, z], [at, base - .022, z], .0065, head, 8)
    }
  }
}

// Angle irons screwed round the four corners, holding the rails together.
export function cornerStraps(g: T.Object3D, base: number) {
  const iron = chipped('#4c473d'), screw = plain('#8a826e', .42, .75)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    softBox(g, [sx * .877, base + .05, sz * .406], [.058, .066, .004], iron, .001)
    softBox(g, [sx * .906, base + .05, sz * .381], [.004, .066, .052], iron, .001)
    for (const y of [.03, .07]) {
      rod(g, [sx * .866, base + y, sz * .407], [sx * .866, base + y, sz * .4098], .0058, screw, 10)
      rod(g, [sx * .907, base + y, sz * .372], [sx * .9098, base + y, sz * .372], .0058, screw, 10)
    }
  }
}

let grime: T.MeshStandardMaterial | undefined
// The dark, faintly polished patch that years of hands leave on a timber edge. It faces +z.
export function handGrime(g: T.Object3D, position: XYZ) {
  grime ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .36, map: canvasMap(256, 128, c => {
    const r = random(613)
    for (let i = 0; i < 90; i++) {
      const x = 128 + (r() - .5) * (r() + .2) * 170, y = 40 + (r() - .5) * r() * 100, d = 6 + r() * 20
      const soft = c.createRadialGradient(x, y, 0, x, y, d)
      soft.addColorStop(0, 'rgba(34,20,10,.16)')
      soft.addColorStop(1, 'rgba(34,20,10,0)')
      c.fillStyle = soft
      c.fillRect(x - d, y - d, d * 2, d * 2)
    }
  }) })
  const patch = new T.Mesh(new T.PlaneGeometry(.19, .09), grime)
  patch.position.set(...position)
  g.add(patch)
}

// One quilt: across the mattress from the wall side, over the front rail and hanging in shallow folds, with a
// bound edge. It stops short of the ladder and stays behind the towel rail (z .425).
export function drapedQuilt(g: T.Object3D, base: number, cover: T.Material) {
  // The section across the bed as [z, height above the boards], down to where the drop starts.
  const lie = [[-.374, .146], [-.335, .164], [-.16, .171], [.04, .168], [.22, .172], [.33, .167], [.374, .159],
    [.398, .143], [.409, .122], [.411, .104]] as const
  const from = -.555, to = .5, columns = 72, drop = 8
  const rows = lie.length + drop, at: number[] = [], uv: number[] = [], index: number[] = []
  const hem = (x: number) => .06 + .015 * Math.sin(x * 6.1 + .7) + .007 * Math.sin(x * 17 + 2)
  for (let i = 0; i <= columns; i++) {
    const x = from + (to - from) * i / columns
    // Slack that gathers into folds along the front, never in toward the rail.
    const fold = .5 + .35 * Math.sin(x * 29 + 2.2 * Math.sin(x * 6)) + .15 * Math.sin(x * 67 + 1)
    let along = 0, lastZ: number = lie[0][0], lastY: number = lie[0][1]
    for (let j = 0; j < rows; j++) {
      const down = Math.max(0, j - lie.length + 1) / drop
      let z: number, y: number
      if (j < lie.length) {
        [z, y] = lie[j]
        // Stitched squares puff between their seams, with a few long creases over them.
        if (j > 0 && j < 6) y += .007 * Math.abs(Math.sin(x * 15) * Math.sin(z * 15)) + .003 * Math.sin(x * 23 + z * 41)
      } else {
        const [, lip] = lie[lie.length - 1]
        y = lip + (hem(x) - lip) * down
        z = .411 + .013 * fold * down
      }
      along += Math.hypot(z - lastZ, y - lastY)
      lastZ = z
      lastY = y
      at.push(x + .006 * down * Math.sin(x * 11), base + y, z)
      uv.push(along / .45, x / .9)
      if (i < columns && j < rows - 1) {
        const a = i * rows + j, b = a + rows
        index.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, cover))

  // The binding round the hem and both ends gives the cloth its thickness.
  const binding = plain('#6f2b27', .92)
  const point = (i: number, j: number) => new T.Vector3().fromArray(at, (i * rows + j) * 3)
  const run = (points: T.Vector3[]) => g.add(new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(points, false, 'centripetal'), points.length * 2, .0048, 6), binding))
  run(Array.from({ length: columns + 1 }, (_, i) => point(i, rows - 1)))
  for (const i of [0, columns]) run(Array.from({ length: rows }, (_, j) => point(i, j)))
}

// Cord wound where a rail along x crosses an upright rod, with a short tail.
export function lashing(g: T.Object3D, [x, y, z]: XYZ) {
  const cord = plain('#a08a5e', .95)
  for (let k = -2; k <= 2; k++) {
    const turn = new T.Mesh(new T.TorusGeometry(.0125, .0032, 6, 14), cord)
    turn.position.set(x + k * .0055, y, z)
    turn.rotation.y = Math.PI / 2
    g.add(turn)
  }
  for (const s of [-1, 1]) rod(g, [x - .014, y - s * .016, z + .011], [x + .014, y + s * .016, z + .011], .003, cord, 6)
  rod(g, [x + .006, y - .01, z + .012], [x + .017, y - .085, z + .016], .0026, cord, 5)
}
