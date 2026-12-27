import * as T from 'three'

// Materials and small parts shared by the fan's ceiling rose and its pull.
export const brass = new T.MeshStandardMaterial({ color: '#a8884c', roughness: .34, metalness: .85 })
export const bakelite = new T.MeshStandardMaterial({ color: '#2c2118', roughness: .36 })
export const slot = new T.MeshStandardMaterial({ color: '#17120c', roughness: .9 })

export function part(g: T.Object3D, shape: T.BufferGeometry, finish: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(shape, finish)
  m.position.set(x, y, z)
  g.add(m)
  return m
}

// A solid of revolution from [radius, height] pairs, listed from the bottom up.
export const lathe = (profile: [number, number][], sides = 32) =>
  new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), sides)

// A domed, slotted screw head facing along 'out', its seat at 'at'.
export function screw(g: T.Object3D, at: T.Vector3, out: T.Vector3, radius: number, turn: number) {
  const head = new T.Group()
  head.position.copy(at)
  head.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), out)
  part(head, new T.SphereGeometry(radius, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .55, 1), brass)
  part(head, new T.BoxGeometry(radius * 1.7, radius * .22, radius * .26), slot, 0, radius * .5).rotation.y = turn
  g.add(head)
}
