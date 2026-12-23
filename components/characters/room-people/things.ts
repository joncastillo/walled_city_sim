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

// Soft puffs that rise off something hot, spread and thin out.
export function steam(count = 90) {
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: '#eceae4', transparent: true, opacity: .07, depthWrite: false }), count)
  mesh.frustumCulled = false
  // Rewritten every frame, so the batcher must leave it alone.
  mesh.userData.live = true
  const at = new T.Matrix4(), place = new T.Vector3(), size = new T.Vector3(), none = new T.Quaternion()
  // from: the middle of the hot surface. strength: 0 is none.
  function rise(time: number, from: T.Vector3, strength: number) {
    for (let i = 0; i < count; i++) {
      const life = (time * .55 + i * .618) % 1, out = .09 * Math.sqrt((i * .371) % 1), turn = i * 2.4
      place.set(from.x + out * Math.cos(turn) + .05 * life * Math.sin(time * 1.3 + i), from.y + .42 * life, from.z + out * Math.sin(turn) + .04 * life * Math.cos(time + i * 3))
      const r = (.012 + .035 * life) * strength * Math.min(1, life * 6) * (1 - life * life)
      mesh.setMatrixAt(i, at.compose(place, none, size.setScalar(r)))
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, rise }
}
