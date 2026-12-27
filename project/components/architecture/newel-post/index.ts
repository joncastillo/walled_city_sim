// A square steel newel at the turn of a stair: foot plate with four bolt heads, a welded collar, ties out to the
// uprights either side and a pressed cap. Stands on the origin; the handrail passes over the cap.
import * as T from 'three'

export function newelPost(finish: T.Material, height: number, side = .034) {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => add(new T.BoxGeometry(w, h, d), x, y, z)
  box(side, height - .012, side, 0, .009 + (height - .012) / 2, 0)
  box(side * 2.7, .009, side * 2.7, 0, .0045, 0)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    add(new T.CylinderGeometry(.0065, .0075, .008, 6), x * side * .95, .013, z * side * .95)
    add(new T.SphereGeometry(.0042, 6, 4), x * side * .95, .018, z * side * .95)
  }
  add(new T.TorusGeometry(side * .7, .0055, 6, 4), 0, .014, 0).rotation.set(Math.PI / 2, 0, Math.PI / 4)
  box(side * 1.35, .012, side * 1.35, 0, height + .003, 0)
  // Two flat ties reach to the uprights of the flights.
  for (const y of [height * .2, height * .78]) box(.007, .018, .09, -.012, y, 0)
  return g
}
