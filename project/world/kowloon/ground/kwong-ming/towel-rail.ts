import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { tag } from '../../../../../engine/tag'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

export const rail = { x: 1.31, y: 2.18, wall: 1.5 }

// The brown streak that rust from a bracket's lower screw leaves on the tiles.
function weep() {
  const r = random(211)
  return new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(64, 256, c => {
      for (let i = 0; i < 9; i++) {
        const x = 24 + r() * 16, long = 60 + r() * 190
        const run = c.createLinearGradient(0, 0, 0, long)
        run.addColorStop(0, 'rgba(112,56,22,.55)')
        run.addColorStop(1, 'rgba(112,56,22,0)')
        c.fillStyle = run
        c.fillRect(x, r() * 14, 1 + r() * 4, long)
      }
      for (let i = 0; i < 140; i++) {
        c.fillStyle = 'rgba(96,44,16,.35)'
        c.fillRect(32 + (r() - .5) * r() * 40, r() * r() * 70, 1 + r() * 2, 1 + r() * 2)
      }
    }) })
}

// A flat-iron bracket: a screwed wall plate, a level arm, a curved brace and an eye that holds the rail.
function bracket(scene: T.Scene, z: number, iron: T.Material, screw: T.Material, streak: T.Material) {
  const add = <M extends T.Object3D>(part: M) => { scene.add(tag(part, 'towel')); return part }
  // The plate stands just clear of the tiles.
  const face = rail.wall - .0085
  const outline = new T.Shape()
  outline.absarc(0, .085, .016, 0, Math.PI, false)
  outline.absarc(0, -.085, .016, Math.PI, Math.PI * 2, false)
  const plate = add(new T.Mesh(new T.ExtrudeGeometry(outline, { depth: .005, bevelEnabled: false, curveSegments: 8 }), iron))
  plate.rotation.y = -Math.PI / 2
  plate.position.set(rail.wall - .0035, rail.y - .07, z)
  for (const y of [.084, -.084]) {
    const head = add(new T.Mesh(new T.SphereGeometry(.0075, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), screw))
    head.rotation.z = Math.PI / 2
    head.scale.y = .6
    head.position.set(face - .0001, rail.y - .07 + y, z)
  }
  // Cut the eye and the space under the arm out of one web. The outer arc
  // meets the arm at the right and runs round to the flat underside.
  const reach = face - rail.x - .0001
  const web = new T.Shape()
  web.absarc(0, 0, .034, 0, Math.PI * 1.5, false)
  web.lineTo(.024, -.034)
  web.bezierCurveTo(.091, -.047, reach - .047, -.135, reach, -.135)
  web.lineTo(reach, -.022)
  web.lineTo(.034, -.022)
  web.closePath()
  const opening = new T.Path()
  opening.moveTo(.05, -.032)
  opening.lineTo(reach - .009, -.032)
  opening.lineTo(reach - .009, -.123)
  opening.bezierCurveTo(.135, -.114, .105, -.057, .05, -.032)
  const eye = new T.Path()
  eye.absarc(0, 0, .0245, 0, 2 * Math.PI, true)
  web.holes.push(opening, eye)
  const support = add(new T.Mesh(new T.ExtrudeGeometry(web, { depth: .016, bevelEnabled: false, curveSegments: 16 }), iron))
  support.position.set(rail.x, rail.y, z - .008)
  const shadow = add(contactShadow(.1, .28, 0))
  shadow.rotation.set(0, -Math.PI / 2, 0)
  shadow.position.set(rail.wall - .0028, rail.y - .08, z)
  const rust = add(new T.Mesh(new T.PlaneGeometry(.07, .42), streak))
  rust.rotation.y = -Math.PI / 2
  rust.position.set(rail.wall - .0017, rail.y - .36, z)
}

// Turn the end stops and the bar as one surface. Distances along the bar start at the left stop.
export function towelRail(scene: T.Scene) {
  const end = [[0, -.008], [.025, -.008], [.029, -.005], [.029, .006], [.027, .008], [.024, .008]]
  const profile = [...end, ...end.slice().reverse().map(([radius, z]) => [radius, 1.7 - z])]
  const bar = new T.LatheGeometry(profile.map(([radius, z]) => new T.Vector2(radius, z)), 32)
  const pipe = new T.Mesh(bar, aged('#706753'))
  pipe.rotation.x = Math.PI / 2
  pipe.position.set(rail.x, rail.y, 2.42)
  scene.add(tag(pipe, 'towel'))
  const worn = aged('#968976'), screw = aged('#6e4128'), streak = weep()
  for (const z of [2.47, 4.07]) bracket(scene, z, worn, screw, streak)
}
