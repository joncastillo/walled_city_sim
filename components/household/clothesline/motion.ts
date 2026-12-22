import * as T from 'three'

// A hanging piece bends below the support. Panels share a reference frame
// so a cuff and the shoulder it joins respond to the same contact.
type Fabric = { width: number, drop: number, pinned: number, breeze: number }
export function suspend(root: T.Object3D, width: number, drop: number, pinned = .035, breeze = .035) {
  root.userData.fabric = { width, drop, pinned, breeze } satisfies Fabric
  root.userData.live = true
  root.traverse(child => {
    if (child instanceof T.Mesh) child.geometry.userData.live = true
  })
}

function bind(root: T.Object3D, { width, drop, pinned, breeze }: Fabric) {
  const origin = root.getWorldPosition(new T.Vector3())
  const inverse = root.matrixWorld.clone().invert()
  const phase = origin.x * 2.2 + origin.z * 1.7
  const panels: (() => void)[] = []
  let push = 0, speed = 0, gust = 0, wave = 0
  const local = new T.Vector3()
  root.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return
    // Cloned props can share the original geometry.
    const geometry = mesh.geometry = mesh.geometry.clone()
    geometry.userData.live = true
    const p = geometry.getAttribute('position') as T.BufferAttribute
    p.setUsage(T.DynamicDrawUsage)
    const rest = p.array.slice()
    const frame = inverse.clone().multiply(mesh.matrixWorld)
    const back = frame.clone().invert()
    const vertical = new T.Vector3(0,1,0).applyMatrix3(new T.Matrix3().setFromMatrix4(back))
    const normal = new T.Vector3(0,0,1).applyMatrix3(new T.Matrix3().setFromMatrix4(back))
    const weights = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      local.fromBufferAttribute(p, i).applyMatrix4(frame)
      const d = T.MathUtils.clamp((-local.y - pinned) / (drop - pinned), 0, 1)
      weights[i*2] = d * d
      weights[i*2+1] = Math.sin(local.x * 12 + phase - d * 4)
    }
    geometry.computeBoundingSphere()
    geometry.boundingSphere!.radius += .3
    panels.push(() => {
      for (let i = 0; i < p.count; i++) {
        const bend = weights[i*2] * (push + gust + wave * weights[i*2+1])
        const lift = bend * bend / (2 * drop)
        p.setXYZ(i, rest[i*3] + normal.x*bend + vertical.x*lift,
          rest[i*3+1] + normal.y*bend + vertical.y*lift,
          rest[i*3+2] + normal.z*bend + vertical.z*lift)
      }
      p.needsUpdate = true
      geometry.computeVertexNormals()
    })
  })
  let last = -1, side = 0
  return (time: number, viewer: T.Vector3, actors: T.Vector3[], low: boolean) => {
    if (origin.distanceToSquared(viewer) > (low ? 16 : 81)) return
    const elapsed = time - last
    if (elapsed >= 0 && elapsed < 1 / (low ? 15 : 30)) return
    last = time
    let target = 0
    for (const actor of actors) {
      local.copy(actor).applyMatrix4(inverse)
      if (local.y > -pinned || local.y + 1.55 < -drop || Math.abs(local.x) > width/2 + .19) continue
      const reach = .28 - Math.abs(local.z)
      if (reach <= 0) continue
      // Keep pushing in the entry direction while the body crosses the plane.
      side ||= local.z > 0 ? -1 : 1
      target = side * Math.min(.4 * drop, reach)
      break
    }
    if (!target) side = 0
    const dt = Math.min(.08, Math.max(0, elapsed))
    for (let i = 0; i < 5; i++) {
      speed += ((target - push) * 135 - 14 * speed) * dt / 5
      push += speed * dt / 5
    }
    gust = breeze * (.68 * Math.sin(time * 1.9 + phase) + .32 * Math.sin(time * 3.4 + origin.x))
    wave = breeze * .32 * Math.sin(time * 4.3 + phase)
    for (const update of panels) update()
  }
}

// Bind after the scene's static batching. Only nearby cloth needs CPU work.
export function fabricMotion(scene: T.Scene, player: T.Object3D, low: boolean) {
  const updates: ReturnType<typeof bind>[] = []
  const people = [player]
  scene.traverse(node => {
    if (node.userData.fabric) updates.push(bind(node, node.userData.fabric))
    if (node !== player && node.userData.entity?.kind === 'person') people.push(node)
  })
  const actors = people.map(() => new T.Vector3())
  return (time: number) => {
    people.forEach((person, i) => person.getWorldPosition(actors[i]))
    for (const update of updates) update(time, actors[0], actors, low)
  }
}
