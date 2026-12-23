import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { rainLight } from '../../../../components/weather/rain'
import { wire, random } from '../../../../engine/objects'
import { dropGeometry, splash, waterFilm } from '../../../../components/weather/drip'
import { canvasMap } from '../../../../materials/surfaces'
import { waterRuns } from './end-runs'
import { couplingAt } from '../../../../components/plumbing/pipe'
import { dripEdge } from './wiring'

export function leaks(scene: T.Scene) {
  const r = random(730)
  const bead = dropGeometry()
  const glass = waterFilm(new T.MeshBasicMaterial({ color: '#dfdcd2', transparent: true, opacity: .39, depthWrite:false }))
  const ring = new T.RingGeometry(0.93, 1, 32)
  const stain = canvasMap(128, 128, (c) => {
    const wash = c.createRadialGradient(64, 64, 5, 64, 64, 64)
    wash.addColorStop(0, '#090d0faf')
    wash.addColorStop(0.64, '#09131468')
    wash.addColorStop(1, '#09131400')
    c.fillStyle = wash
    c.fillRect(0, 0, 128, 128)
  })
  const damp = new T.MeshBasicMaterial({ map: stain, color:0, fog:false, opacity:.38, transparent: true, depthWrite: false })
  const updates: Array<(dt: number, rain: number) => void> = []
  function source(x: number, y: number, z: number, interval: number, wall = false, heavy?: T.MeshBasicMaterial) {
    const drop = new T.Mesh(bead, heavy ?? glass)
    const ripple = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        color: '#ccc9bc',
        transparent: true,
        depthWrite: false,
      }),
    )
    const puddle = new T.Mesh(new T.PlaneGeometry(wall ? 0.25 : 0.67, 0.86), damp)
    ripple.material.color = glass.color
    ripple.rotation.x = puddle.rotation.x = -Math.PI / 2
    ripple.position.set(x, 0.01, z)
    puddle.position.set(x, 0.007, z)
    scene.add(tag(drop, 'lane-drip'), tag(ripple, 'lane-drip'))
    // Run-off shares one long patch; a patch for each drop would pile up black.
    if (heavy) drop.scale.x = drop.scale.z = .55
    else scene.add(tag(puddle, 'lane-damp-patch'))
    const crown = splash(new T.Vector3(x, .012, z), bead, heavy ?? glass, random(Math.round(z * 977 + x * 131)))
    for (const mesh of crown.meshes) scene.add(tag(mesh, 'lane-drip'))
    let age = -interval * r()
    const fall = Math.sqrt((2 * y) / 9.81)
    updates.push((dt, rain) => {
      if (wall && rain === 0) {
        drop.visible = ripple.visible = puddle.visible = false
        crown.update(-1)
        age = -interval
        return
      }
      puddle.visible = true
      age += dt
      const impact = age - fall
      if (impact > 0.38) age = (-interval * (0.46 + r())) / (wall ? 1 + rain * 3 : 1)
      drop.visible = age > (heavy ? -0.06 : -0.32) && age < fall
      drop.position.set(x, y - 4.905 * Math.max(0, age) ** 2, z)
      drop.scale.y = age < 0 ? Math.max(0.1, 1 + age * 3) : (1 + age * 1.6) * (heavy ? 1.7 : 1)
      crown.update(impact)
      ripple.visible = impact >= 0
      ripple.scale.setScalar(0.01 + Math.max(0, impact) * (wall ? 0.22 : 0.45))
      ripple.material.opacity = Math.max(0, .21 - impact * .56)
    })
  }
  // One worn coupling near the stair approach.
  const joint = waterRuns[2]
  source(joint.x, joint.y - 1.28 * joint.radius, -12 + couplingAt(7), 5)
  function seep(side: number, z: number) {
    const x = side * 1.496
    const mark = new T.Mesh(new T.PlaneGeometry(0.39, 2.62), damp)
    mark.position.set(x, 1.75, z)
    mark.rotation.y = (-side * Math.PI) / 2
    scene.add(tag(mark, 'lane-seep'))
    tag(wire(
      scene,
      [
        [x, 2.58, z],
        [x, 2.17, z + 0.035],
        [x, 1.72, z],
        [side * 1.428, 1.69, z],
      ],
      0.009,
      '#273834',
    ), 'lane-seep')
    source(side * 1.428, 1.68, z, 16, true)
  }
  seep(1, -1.32)
  // Heavy run-off along one side of the cable sheet: many quick drops, one long wet patch under them.
  const runoff = waterFilm(glass.clone())
  runoff.opacity = .34
  dripEdge.forEach(([x, y, z]) => { for (const along of [-.04, .05]) source(x, y - .015, z + along, .1 + r() * .25, false, runoff) })
  if (dripEdge.length) {
    const [first, last] = [dripEdge[0], dripEdge[dripEdge.length - 1]]
    const wet = new T.Mesh(new T.PlaneGeometry(.5, Math.abs(last[2] - first[2]) + .4), damp)
    wet.rotation.x = -Math.PI / 2
    wet.position.set((first[0] + last[0]) / 2, .008, (first[2] + last[2]) / 2)
    scene.add(tag(wet, 'lane-damp-patch'))
  }
  const tint = glass.color.clone()
  return (dt: number, rain: number) => {
    glass.color.copy(tint).multiplyScalar(Math.min(.25, .06 + rainLight.value))
    runoff.color.copy(tint).multiplyScalar(Math.min(.4, .14 + rainLight.value))
    updates.forEach((update) => update(dt, rain))
  }
}
