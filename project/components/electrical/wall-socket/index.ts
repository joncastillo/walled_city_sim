import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const bakelite = new T.MeshStandardMaterial({ color: '#d9d0b4', roughness: .34 })
const rubber = new T.MeshStandardMaterial({ color: '#23211e', roughness: .55 })
const brass = new T.MeshStandardMaterial({ color: '#8d7440', roughness: .4, metalness: .8 })

function part(group: T.Group, shape: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(x, y, z)
  group.add(mesh)
  return mesh
}

/**
 * A 13 A wall socket with its switch and screws, facing +z with its back on z = 0.
 * With `plug`, a three pin plug sits in it and its flex leaves from the bottom at (0, -.052, .026).
 */
export function wallSocket(plug = true) {
  const g = new T.Group()
  part(g, new RoundedBoxGeometry(.086, .086, .012, 2, .004), bakelite, 0, 0, .006)
  part(g, new RoundedBoxGeometry(.018, .024, .007, 1, .002), bakelite, .024, .022, .0135).rotation.x = .28
  for (const x of [-.033, .033]) part(g, new T.CylinderGeometry(.0035, .0035, .002, 10), brass, x, 0, .0128).rotation.x = Math.PI / 2
  if (plug) {
    part(g, new RoundedBoxGeometry(.046, .05, .026, 3, .009), rubber, -.006, -.012, .025)
    part(g, new T.CylinderGeometry(.007, .01, .022, 10), rubber, -.006, -.045, .026)
  } else for (const [x, y, w, h] of [[-.006, .012, .005, .012], [-.018, -.012, .012, .005], [.006, -.012, .012, .005]]) {
    part(g, new T.BoxGeometry(w, h, .001), rubber, x, y, .0124)
  }
  return g
}

/** A small saddle that pins a flex to the wall. It faces +z like the socket. */
export function cableClip(radius = .005) {
  const g = new T.Group()
  part(g, new T.TorusGeometry(radius * 1.5, radius * .55, 5, 10, Math.PI), bakelite, 0, 0, 0).rotation.y = Math.PI / 2
  for (const y of [-2.1, 2.1]) part(g, new T.BoxGeometry(radius * 1.4, radius * 1.6, radius * .5), bakelite, 0, y * radius, radius * .2)
  return g
}
