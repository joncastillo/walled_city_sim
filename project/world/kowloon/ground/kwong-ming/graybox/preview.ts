import * as T from 'three'
import { local, type Pixel } from '../../../survey/map'
import trace from '../../../survey/trace.json'

// Plain blocks over the resident plan, to agree the shape before dressing it. Open with ?preview=plan.
// WASD to walk, drag to look, T for the view from above.
export function preview(scene: T.Scene, camera: T.PerspectiveCamera, canvas: HTMLElement) {
  const at = (p: number[]) => local(p as Pixel)
  scene.background = new T.Color('#bcd0dc')
  const sun = new T.DirectionalLight('#fff4e0', 1.4)
  sun.position.set(-20, 60, 25)
  scene.add(sun, new T.HemisphereLight('#e8eef5', '#6b645a', 2))

  const map = new T.TextureLoader().load('/references/study-3.png')
  map.colorSpace = T.SRGBColorSpace
  const corners: Pixel[] = [[540, 12], [810, 12], [810, 500], [540, 500]]
  const ground = new T.BufferGeometry()
  ground.setAttribute('position', new T.Float32BufferAttribute(corners.flatMap(p => [local(p).x, 0, local(p).z]), 3))
  ground.setAttribute('uv', new T.Float32BufferAttribute(corners.flatMap(([x, y]) => [x / 850, 1 - y / 672]), 2))
  ground.setIndex([0, 3, 1, 1, 3, 2])
  scene.add(new T.Mesh(ground, new T.MeshBasicMaterial({ map, side: T.DoubleSide })))

  for (const [i, lot] of trace.lots.entries()) {
    const shape = new T.Shape(lot.at.map(p => new T.Vector2(at(p).x, -at(p).z)))
    const geometry = new T.ExtrudeGeometry(shape, { depth: lot.floors * 2.74, bevelEnabled: false })
    geometry.rotateX(-Math.PI / 2)
    const colour = new T.Color().setHSL(.09, .12, .5 + (i % 4) * .06)
    const block = new T.Mesh(geometry, new T.MeshLambertMaterial({ color: colour, transparent: true }))
    block.add(new T.LineSegments(new T.EdgesGeometry(geometry), new T.LineBasicMaterial({ color: '#333' })))
    scene.add(block)
  }
  const blocks = scene.children.filter(o => o instanceof T.Mesh && o.geometry instanceof T.ExtrudeGeometry)
  for (const door of trace.doors) {
    const mark = new T.Mesh(new T.BoxGeometry(.3, .05, .3), new T.MeshLambertMaterial({ color: '#b3271e' }))
    mark.position.set(at(door.at).x, .03, at(door.at).z)
    scene.add(mark)
  }

  const inside = (ring: number[][], x: number, z: number) => {
    let hit = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = at(ring[i]), b = at(ring[j])
      if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) hit = !hit
    }
    return hit
  }
  const open = (x: number, z: number) => [[-.2, 0], [.2, 0], [0, -.2], [0, .2]].every(([dx, dz]) =>
    (inside(trace.keep, x + dx, z + dz) || inside(trace.street, x + dx, z + dz)) && !trace.lots.some(lot => inside(lot.at, x + dx, z + dz)))

  const spot = at(trace.start), ahead = at(trace.end)
  let x = spot.x, z = spot.z, yaw = Math.atan2(spot.x - ahead.x, spot.z - ahead.z), pitch = 0
  let top = new URLSearchParams(location.search).get('view') === 'top'
  const held = new Set<string>()
  addEventListener('keydown', e => { held.add(e.code); if (e.code === 'KeyT') top = !top })
  addEventListener('keyup', e => held.delete(e.code))
  canvas.addEventListener('pointermove', e => {
    if (!e.buttons) return
    yaw -= e.movementX * .004
    pitch = Math.max(-1.4, Math.min(1.4, pitch - e.movementY * .004))
  })
  camera.far = 600
  camera.updateProjectionMatrix()
  camera.rotation.order = 'YXZ'

  return (_time: number, step: number) => {
    const forward = +(held.has('KeyW') || held.has('ArrowUp')) - +(held.has('KeyS') || held.has('ArrowDown'))
    const side = +(held.has('KeyD') || held.has('ArrowRight')) - +(held.has('KeyA') || held.has('ArrowLeft'))
    const dx = (side * Math.cos(yaw) - forward * Math.sin(yaw)) * step * 3
    const dz = (-side * Math.sin(yaw) - forward * Math.cos(yaw)) * step * 3
    if (open(x + dx, z)) x += dx
    if (open(x, z + dz)) z += dz
    // Seen from above the blocks lie flat, so their outlines sit exactly on the plan.
    for (const block of blocks as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>[]) {
      block.scale.y = top ? .003 : 1
      block.material.opacity = top ? .55 : 1
    }
    if (top) {
      const mid = at([668, 245])
      camera.position.set(mid.x, 185, mid.z)
      camera.rotation.set(-Math.PI / 2, 0, 0)
    } else {
      camera.position.set(x, 1.55, z)
      camera.rotation.set(pitch, yaw, 0)
    }
  }
}
