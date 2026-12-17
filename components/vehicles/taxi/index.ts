import * as T from 'three'
import { box, rod } from '../../../engine/objects'

export function taxi() {
  const g = new T.Group()
  const red = new T.MeshLambertMaterial({ color: '#9f2821' })
  const silver = new T.MeshLambertMaterial({ color: '#aaa99e' })
  const glass = new T.MeshPhongMaterial({ color: '#34464a', transparent: true, opacity: 0.78 })
  const black = '#211f1a'
  box(g, [0, 0.53, 0], [2.35, 0.62, 1.04], red)
  box(g, [-0.1, 0.89, 0], [1.25, 0.48, 0.94], silver)
  box(g, [0.61, 0.88, 0], [0.56, 0.45, 0.91], red)
  box(g, [0.56, 1.02, 0], [0.48, 0.24, 0.86], glass)
  box(g, [-0.13, 1.02, 0], [0.54, 0.24, 0.86], glass)
  box(g, [-0.83, 0.73, 0], [0.07, 0.25, 0.82], silver)
  for (const x of [-0.78, 0.37]) for (const z of [-0.49, 0.49]) {
    const wheel = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.13, 20), new T.MeshLambertMaterial({ color: black }))
    wheel.rotation.x = Math.PI / 2
    wheel.position.set(x, 0.29, z)
    g.add(wheel)
    const hub = new T.Mesh(new T.CylinderGeometry(0.105, 0.105, 0.138, 12), silver)
    hub.rotation.x = Math.PI / 2
    hub.position.set(x, 0.29, z)
    g.add(hub)
  }
  box(g, [1.19, 0.47, 0], [0.12, 0.17, 0.94], black)
  box(g, [-1.19, 0.47, 0], [0.12, 0.17, 0.94], black)
  for (const z of [-0.3, 0.3]) box(g, [1.19, 0.66, z], [0.06, 0.16, 0.22], '#d6c990')
  for (const z of [-0.33, 0.33]) {
    rod(g, [0.69, 0.85, z], [0.72, 0.96, z * 1.35], 0.018, silver, 8)
    box(g, [0.72, 0.96, z * 1.35], [0.11, 0.06, 0.12], silver)
  }
  box(g, [-0.1, 1.16, 0], [0.39, 0.13, 0.24], '#d8d2b9')
  box(g, [-0.1, 1.16, 0.126], [0.3, 0.035, 0.008], '#9b2920')
  return g
}
