import * as T from 'three'
import { rod, box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The iron rack outside the cage: a welded frame on knee braces, two planks to stand pots on, a guard rail
// lashed on with wire. left..right along x, its floor at y, reaching to z = depth. Parts are named 'shelf'.
export function shelf(o: T.Object3D, left: number, right: number, y: number, depth: number) {
  const r = random(83)
  const iron = new T.MeshStandardMaterial({ roughness: .6, metalness: .45, map: canvasMap(64, 256, c => {
    c.fillStyle = '#2d2723'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 150; i++) { c.fillStyle = i % 3 ? 'rgba(128,66,30,.5)' : 'rgba(10,8,6,.5)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 9, 1 + r() * 14) }
  }) })
  const wood = new T.MeshStandardMaterial({ roughness: .85, map: canvasMap(512, 64, c => {
    c.fillStyle = '#806a4e'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(46,30,16,.4)' : 'rgba(196,176,140,.3)'; c.fillRect(r() * 512, r() * 64, 14 + r() * 80, 1 + r() * 2) }
  }) })
  const named = (part: T.Object3D) => { part.name = 'shelf'; return part }
  const bar = (a: [number, number, number], b: [number, number, number], radius = .013, finish: T.Material = iron) => named(rod(o, a, b, radius, finish, 8))
  for (const [dy, z] of [[0, .08], [0, depth], [-.04, depth * .55], [.2, depth], [-.2, depth]]) bar([left, y + dy, z], [right, y + dy, z], .016)
  for (let x = left; x <= right + .01; x += (right - left) / 8) {
    bar([x, y - .22, depth], [x, y + .21, depth], .01)
    bar([x, y - .02, 0], [x, y - .02, depth], .012)
  }
  for (const x of [left, (left + right) / 2, right]) {
    bar([x, y - .5, .03], [x, y - .04, depth - .05], .017)
    bar([x, y - .56, .03], [x, y + .04, .03], .015)
    for (const up of [-.02, -.48]) named(box(o, [x, y + up, .02], [.09, .07, .035], iron))
  }
  for (const [z, tilt] of [[depth * .34, .004], [depth * .72, -.006]]) {
    const plank = named(box(o, [(left + right) / 2, y - .008, z], [right - left - .05, .026, depth * .34], wood))
    plank.rotation.z = tilt
  }
  const lash = new T.MeshStandardMaterial({ color: '#8b877a', roughness: .4, metalness: .7 })
  for (const x of [left + .02, left + 1.3, right - .02]) for (const dy of [0, .2]) {
    const turn = named(new T.Mesh(new T.TorusGeometry(.024, .006, 5, 12), lash))
    turn.position.set(x, y + dy, depth)
    turn.rotation.y = Math.PI / 2 + r() * .4
    o.add(turn)
  }
}
