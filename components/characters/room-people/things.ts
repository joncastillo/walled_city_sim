// Small things the people in the rooms hold.
import * as T from 'three'

export const wood = new T.MeshStandardMaterial({ color: '#7a4a2a', roughness: .8 })
export const dough = new T.MeshStandardMaterial({ color: '#e6dcc0', roughness: .9 })
export const fibre = new T.MeshStandardMaterial({ color: '#c9a35c', roughness: .95 })
export const steel = new T.MeshStandardMaterial({ color: '#c9ccc6', metalness: .6, roughness: .3 })

// A wooden back with tufts of pale fibre standing out of it.
export function brushHead() {
  const g = new T.Group()
  g.add(new T.Mesh(new T.BoxGeometry(.17, .035, .065), wood))
  for (let i = 0; i < 14; i++) {
    const tuft = new T.Mesh(new T.CylinderGeometry(.014, .006, .075, 5), fibre)
    tuft.position.set(-.07 + (i % 7) * .023, .05, i < 7 ? -.016 : .016)
    tuft.rotation.set((i < 7 ? -.2 : .2), 0, (i % 7 - 3) * -.08)
    g.add(tuft)
  }
  return g
}
