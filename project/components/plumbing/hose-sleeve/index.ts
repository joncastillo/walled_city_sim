import * as T from 'three'
import { aged } from '../../../materials/oxidation'
import { rod, wire } from '../../../../engine/objects'

// The sleeve where a bundle of hoses goes up through a slab, in metres. The origin is on the slab's underside;
// the pipe, its flange, split clamp and packing hang 0.35 m below.
export function hoseSleeve(o: T.Object3D, at: [number, number, number], { radius = .071 } = {}) {
  const g = new T.Group()
  g.position.set(...at)
  o.add(g)
  const paint = aged('#5b6b5a'), iron = aged('#9a927c'), rust = aged('#7a4a2c')
  const rubber = new T.MeshStandardMaterial({ color: '#1c1a18', roughness: .7 })
  const turned = (profile: [number, number][], material: T.Material, sides = 36) => {
    const m = new T.Mesh(new T.LatheGeometry([...profile].reverse().map(([r, y]) => new T.Vector2(r, y)), sides), material)
    g.add(m)
    return m
  }
  const R = radius
  // Cement fillet, then the bolted flange against the slab.
  turned([[R * 2.05, 0], [R * 1.8, -.014], [R * 1.5, -.018]], new T.MeshStandardMaterial({ color: '#837d6e', roughness: .95, side: T.DoubleSide }))
  turned([[R * 1.56, -.012], [R * 1.56, -.027], [R * 1.48, -.032], [R, -.032]], iron)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + .2, x = Math.cos(a) * R * 1.3, z = Math.sin(a) * R * 1.3
    rod(g, [x, -.046, z], [x, -.032, z], .009, rust, 6)
    rod(g, [x, -.056, z], [x, -.046, z], .0045, iron, 8)
  }
  // The pipe itself, hollow, with a rolled lip at the mouth.
  turned([[R, -.03], [R, -.33], [R * 1.1, -.338], [R * 1.12, -.35], [R * 1.02, -.358], [R * .84, -.352], [R * .84, -.03]], paint)
  // A two piece clamp with its ears and bolts.
  turned([[R, -.19], [R * 1.14, -.193], [R * 1.14, -.237], [R, -.24]], iron)
  for (const side of [-1, 1]) {
    for (const e of [-.009, .009]) rod(g, [side * R * 1.08, -.215, e], [side * R * 1.45, -.215, e], .006, iron, 6)
    rod(g, [side * R * 1.3, -.215, -.028], [side * R * 1.3, -.215, .028], .005, rust, 8)
    for (const z of [-.024, .024]) rod(g, [side * R * 1.3, -.215, z - .005], [side * R * 1.3, -.215, z + .005], .01, rust, 6)
  }
  // Rag and rubber packed into the mouth, with the cut tails of spare hoses.
  const pack = new T.Mesh(new T.TorusGeometry(R * .6, R * .28, 10, 28), rubber)
  pack.rotation.x = Math.PI / 2; pack.position.y = -.335; g.add(pack)
  for (const [x, z, drop, tone] of [[-.02, .012, .07, '#3a5048'], [.024, -.006, .045, '#7c3a30'], [.002, -.026, .1, '#1d1b19']] as const)
    wire(g, [[x, -.3, z], [x * 1.1, -.345, z * 1.1], [x * 1.7, -.345 - drop, z * 1.6]], .014, tone)
}
