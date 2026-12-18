import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { pbrFinish } from '../../../materials/pbr/maps'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Poly Haven concrete scan under drifts of flour. The map spans 3 m, so boxes map it at true scale.
export function flourFloor() {
  const floor = pbrFinish(maps, 'prop-flour-floor', { envMapIntensity: .2 })
  floor.userData.grain = 3
  return floor
}

let print: T.Material | undefined

// Full paper flour bags lying in a stack, sagging over each other. Origin at the base centre, ends face +Z.
export function flourStack(levels: number, seed = 1, width = .56, depth = .34) {
  const g = new T.Group(), r = random(seed * 73 + 9), paper = pbrFinish(maps, 'prop-flour-bag', { color: '#f2ece0', envMapIntensity: .2 })
  print ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 64, c => {
    c.fillStyle = '#8c2a20d0'
    c.textAlign = 'center'
    c.font = 'bold 40px "Microsoft JhengHei",sans-serif'
    c.fillText('\u{9eb5}\u{7c89} 50 LB', 128, 47)
  }) })
  for (let i = 0; i < levels; i++) {
    const h = .135, bag = new T.Group(), shape = new RoundedBoxGeometry(width, h + .012, depth, 4, .05)
    const at = shape.attributes.position, uv = shape.attributes.uv
    for (let k = 0; k < at.count; k++) {
      const x = at.getX(k), y = at.getY(k), z = at.getZ(k)
      const belly = 1 - .35 * (2 * x / width) ** 2
      at.setY(k, y * (.78 + .28 * belly) + .006 * Math.sin(x * 23 + i) + .005 * Math.sin(z * 31 + i * 2))
      at.setZ(k, z * (1 + .05 * belly))
      uv.setXY(k, (x + i * .37) / .9, (Math.abs(z) > depth * .42 ? y : z) / .9 + i * .21)
    }
    shape.computeVertexNormals()
    bag.add(new T.Mesh(shape, paper))
    const label = new T.Mesh(new T.PlaneGeometry(.3, .075), print)
    label.position.set((r() - .5) * .08, 0, depth * .53)
    bag.add(label)
    bag.position.set((r() - .5) * .045, h * (i + .5), (r() - .5) * .02)
    bag.rotation.set(0, (r() - .5) * .1, (r() - .5) * .03)
    g.add(bag)
  }
  return g
}
