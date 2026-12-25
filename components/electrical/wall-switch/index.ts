import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const bakelite = new T.MeshStandardMaterial({ color: '#cfc4a2', roughness: .32 })
const grubby = new T.MeshStandardMaterial({ color: '#a8966f', roughness: .42 })
const timber = new T.MeshStandardMaterial({ color: '#4d3522', roughness: .55 })
const brass = new T.MeshStandardMaterial({ color: '#8d7440', roughness: .4, metalness: .8 })

/**
 * A surface-mounted rocker switch on its wooden block, facing +z with its back on z = 0.
 * The block is .1 square. Wiring enters at the top, (0, .05, .006).
 */
export function wallSwitch(gangs = 2) {
  const g = new T.Group()
  const part = (shape: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  part(new RoundedBoxGeometry(.1, .1, .016, 2, .005), timber, 0, 0, .008)
  part(new RoundedBoxGeometry(.082, .082, .011, 2, .004), bakelite, 0, 0, .0215)
  for (let i = 0; i < gangs; i++) {
    const x = (i - (gangs - 1) / 2) * .024
    part(new T.BoxGeometry(.019, .034, .002), grubby, x, 0, .0275)
    // Rockers left either way. The one most used has yellowed where thumbs land.
    part(new RoundedBoxGeometry(.015, .029, .007, 2, .002), i ? bakelite : grubby, x, 0, .03).rotation.x = i % 2 ? .22 : -.22
  }
  for (const x of [-.032, .032]) {
    part(new T.CylinderGeometry(.0035, .0035, .002, 10).rotateX(Math.PI / 2), brass, x, 0, .0275)
    part(new T.BoxGeometry(.006, .0008, .0006), timber, x, 0, .0287).rotation.z = x > 0 ? .7 : -.3
  }
  return g
}
