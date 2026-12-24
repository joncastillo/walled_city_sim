// A bare bulb on the sagging supply: porcelain holder, brass collar, clear pear glass and its filament.
import * as T from 'three'
import { glow } from '../../../../engine/objects'

export function bareBulb(g: T.Object3D, x: number, top: number, z: number) {
  const brass = new T.MeshStandardMaterial({ color: '#a1813f', roughness: .35, metalness: .75 })
  const china = new T.MeshStandardMaterial({ color: '#d9d3c0', roughness: .3 })
  const glass = new T.MeshStandardMaterial({ color: '#fff3d6', roughness: .06, transparent: true, opacity: .32, depthWrite: false,
    emissive: '#ffcf7a', emissiveIntensity: .5 })
  const add = (geometry: T.BufferGeometry, finish: T.Material, down: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, top - down, z)
    mesh.userData.excludeFromBake = true
    g.add(mesh)
    return mesh
  }
  const turned = (profile: [number, number][]) => new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 20)
  add(turned([[0, .07], [.008, .07], [.014, .062], [.021, .04], [.022, .012], [.018, 0]]), china, .07)
  add(new T.CylinderGeometry(.0155, .0155, .03, 16), brass, .085)
  for (const d of [.079, .088, .097]) add(new T.TorusGeometry(.0158, .0014, 6, 18).rotateX(Math.PI / 2), brass, d)
  add(turned([[.002, 0], [.02, .006], [.032, .022], [.033, .038], [.026, .056], [.015, .072], [.014, .08]]), glass, .18)
  const coil = new T.TorusGeometry(.007, .0011, 5, 12, Math.PI * 1.4)
  add(coil, glow('#ffd9a0', 3), .148)
  for (const s of [-1, 1]) {
    const lead = add(new T.CylinderGeometry(.0006, .0006, .045, 4), brass, .125)
    lead.position.x = x + s * .006
  }
}
