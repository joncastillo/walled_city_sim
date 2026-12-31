import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { rainLight } from '../../../../components/weather/rain'
import { wire, random } from '../../../../../engine/objects'
import { dropGeometry, splash, waterFilm, wetLip } from '../../../../components/weather/drip'
import { waterCurtain } from '../../../../components/weather/drip/curtain'
import { canvasMap } from '../../../../materials/surfaces'
import { waterRuns } from './end-runs'
import { seep } from './seep'
import { couplingAt } from '../../../../components/plumbing/pipe'
import { runoffEdge } from './wiring'
import { lightGraphics } from '../../../../../engine/quality'

type Drip = { bead: 'pipe' | 'wall' | 'runoff' | 'thread', every: number, lasting?: boolean }

export function leaks(scene: T.Scene) {
  const r = random(730)
  const bead = dropGeometry()
  const glass = waterFilm(new T.MeshBasicMaterial({ color: '#dfdcd2', transparent: true, opacity: .56, depthWrite:false }))
  const ring = new T.RingGeometry(0.93, 1, 32)
  // Water creeps unevenly into the screed: a ragged outline, a darker tide at its edge and splashes beyond.
  const stain = canvasMap(512, 512, (c) => {
    const spot = random(731)
    const blot = (x: number, y: number, size: number, fill: string, edge = '') => {
      const waves = [spot() * 6, spot() * 6, spot() * 6]
      c.beginPath()
      for (let a = 0; a <= 6.29; a += .07) {
        const reach = size * (1 + .2 * Math.sin(a * 3 + waves[0]) + .13 * Math.sin(a * 7 + waves[1]) + .06 * Math.sin(a * 17 + waves[2]))
        c.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach)
      }
      c.fillStyle = fill
      c.fill()
      if (!edge) return
      c.strokeStyle = edge
      c.lineWidth = 5
      c.stroke()
    }
    blot(256, 256, 170, '#4a544f70', '#151a1890')
    blot(236, 280, 112, '#3c464250', '#1c222040')
    blot(262, 250, 58, '#303a3860')
    for (let i = 0; i < 9; i++) blot(256 + (spot() - .5) * 300, 256 + (spot() - .5) * 300, 14 + spot() * 34, '#3c464260', '#151a1880')
    for (let i = 0; i < 240; i++) {
      const a = spot() * 6.3, out = 150 + spot() ** 2 * 104
      blot(256 + Math.cos(a) * out, 256 + Math.sin(a) * out, 1 + spot() ** 3 * 8, '#333c3988')
    }
  })
  // Glossy where it lies: the sheen reads as water even on dark paving.
  const damp = new T.MeshStandardMaterial({ map: stain, color: '#2a2a26', roughness: .08, metalness: .2, transparent: true, depthWrite: false })
  const updates: Array<(dt: number, rain: number, dry: boolean) => void> = []
  // Broken slabs and grit stand up to a few centimetres proud of the paving, so each patch is laid over them.
  let ground: T.Mesh[] | undefined
  function drape(mesh: T.Mesh, lift: number) {
    scene.updateMatrixWorld(true)
    if (!ground) {
      ground = []
      const bounds = new T.Box3()
      scene.traverse(o => {
        if (!(o as T.Mesh).isMesh || (o as T.Mesh).material === damp) return
        bounds.setFromObject(o)
        if (bounds.max.y < .12 && bounds.max.y > -.05) ground!.push(o as T.Mesh)
      })
    }
    const own = new T.Box3().setFromObject(mesh).expandByVector(new T.Vector3(0, .2, 0))
    const near = ground.filter(o => own.intersectsBox(new T.Box3().setFromObject(o)))
    const ray = new T.Raycaster(), from = new T.Vector3(), down = new T.Vector3(0, -1, 0)
    const at = mesh.geometry.attributes.position, point = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      point.fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld)
      ray.set(from.set(point.x, .2, point.z), down)
      const hit = ray.intersectObjects(near, false)[0]
      point.y = (hit ? hit.point.y : 0) + lift
      mesh.worldToLocal(point)
      at.setXYZ(i, point.x, point.y, point.z)
    }
    mesh.geometry.computeBoundingSphere()
  }
  // Export each outlet as a zero-width rain area. The actual water moves every frame.
  // 'drip' tells how it runs: which bead it lets go and the seconds between two of them.
  function outlet(x: number, y: number, z: number, count: number, drip: Drip) {
    const emitter = new T.Object3D()
    emitter.userData.chunkRain = { west: x, east: x, north: z, south: z, count, sheltered: true, height: y, drip }
    scene.add(emitter)
  }
  function movingWater(mesh: T.Mesh) {
    mesh.userData.movedInDraw = true
    return tag(mesh, 'lane-drip')
  }
  // In a dry spell only a lasting leak goes on, a drop now and then.
  function source(x: number, y: number, z: number, interval: number, wall = false, heavy?: T.MeshBasicMaterial, lasting = false) {
    // A small bead hangs by its neck from the tip of the lime, then stretches as it falls.
    const drop = new T.Mesh(wall ? dropGeometry(.003) : bead, heavy ?? glass)
    if (wall) drop.geometry.computeBoundingBox()
    const neck = wall ? drop.geometry.boundingBox!.max.y : 0
    const ripple = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({
        color: '#ccc9bc',
        transparent: true,
        depthWrite: false,
      }),
    )
    const puddle = new T.Mesh(new T.PlaneGeometry(wall ? 0.4 : 0.9, 1.1, 14, 16), damp)
    puddle.rotation.z = r() * 6.3
    ripple.material.color = glass.color
    ripple.rotation.x = puddle.rotation.x = -Math.PI / 2
    ripple.position.set(x, 0.01, z)
    puddle.position.set(x, 0.007, z)
    scene.add(movingWater(drop), movingWater(ripple))
    outlet(x, y, z, 1, { bead: wall ? 'wall' : heavy ? 'runoff' : 'pipe', every: interval, ...(lasting ? { lasting } : {}) })
    // Run-off shares one long patch; a patch for each drop would pile up black.
    if (heavy) drop.scale.x = drop.scale.z = .55
    else {
      scene.add(tag(puddle, 'lane-damp-patch'))
      drape(puddle, .004)
    }
    const crown = splash(new T.Vector3(x, .012, z), bead, heavy ?? glass, random(Math.round(z * 977 + x * 131)))
    for (const mesh of crown.meshes) scene.add(movingWater(mesh))
    let age = -interval * r()
    const fall = Math.sqrt((2 * (y - neck * 1.15)) / 9.81)
    updates.push((dt, rain, dry) => {
      if (wall && rain === 0 || dry && !lasting) {
        drop.visible = ripple.visible = puddle.visible = false
        crown.update(-1)
        age = -interval
        return
      }
      puddle.visible = true
      age += dt
      const impact = age - fall
      if (impact > 0.38) age = (-interval * (0.46 + r())) * (dry ? 6 : 1) / (wall ? 1 + rain * 3 : 1)
      drop.visible = age > (heavy ? -0.14 : -0.9) && age < fall
      drop.position.set(x, y - 4.905 * Math.max(0, age) ** 2, z)
      // It swells while it hangs. Falling, the eye draws it out into a short streak.
      const swell = Math.max(.35, 1 + Math.min(0, age) * (heavy ? 4 : .7))
      drop.scale.x = drop.scale.z = (heavy ? .6 : 1) * (age < 0 ? swell : .8)
      drop.scale.y = age < 0 ? swell * 1.15 : 1 + Math.min(4.5, age * 9)
      if (wall) {
        if (age >= 0) {
          drop.scale.y = 1.15 + Math.min(4.5, age * age * 30)
          drop.scale.x = drop.scale.z = Math.max(.8, 1 - age * 2)
        }
        drop.position.y -= neck * (age < 0 ? drop.scale.y : 1.15)
      }
      crown.update(impact)
      ripple.visible = impact >= 0
      ripple.scale.setScalar(0.01 + Math.max(0, impact) * (wall ? 0.22 : 0.45))
      ripple.material.opacity = Math.max(0, .21 - impact * .56)
    })
  }
  // One worn coupling near the stair approach.
  const joint = waterRuns[2]
  source(joint.x, joint.y - 1.28 * joint.radius, -12 + couplingAt(7), 5, false, undefined, true)
  // In the corner between the postman's recess and the barred window of the neighbours' door, the one stretch of
  // the north east wall that nothing covers. The drip falls from the broken pipe.
  const mouth = seep(scene, 1, -10.98)
  source(mouth.x, mouth.y, mouth.z, 2.4, true)
  // Heavy run-off along one side of the cable sheet: many quick drops, one long wet patch under them.
  const runoff = waterFilm(glass.clone())
  const dripEdge = runoffEdge()
  runoff.opacity = .5
  if (dripEdge.length > 1) {
    const lip = movingWater(wetLip(dripEdge, bead, runoff, random(731)))
    scene.add(lip)
    updates.push((_dt, _rain, dry) => { lip.visible = !dry })
  }
  // Where the corrugations empty fastest the water comes down as a broken thread.
  const threads = [.18, .52, .83].map(f => dripEdge[Math.floor(f * (dripEdge.length - 1))]).filter(Boolean)
  for (const [x, y, z] of threads) {
    outlet(x, y - .012, z, 6, { bead: 'thread', every: 0 })
    const fall = Math.sqrt(2 * y / 9.81)
    const count = lightGraphics ? 6 : 16
    const beads = Array.from({ length: count }, (_, i) => {
      const one = new T.Mesh(bead, runoff)
      scene.add(movingWater(one))
      return { one, phase: (i + r() * .7) / count, size: .26 + r() * .3 }
    })
    let time = 0
    updates.push((dt, _rain, dry) => {
      time += dt
      for (const b of beads) b.one.visible = !dry
      if (dry) return
      for (const b of beads) {
        const age = (time / fall + b.phase) % 1 * fall
        b.one.position.set(x + .004 * Math.sin(b.phase * 40), y - .012 - 4.905 * age * age, z)
        b.one.scale.set(b.size, b.size * (1.5 + age * 7), b.size)
      }
    })
  }
  dripEdge.forEach(([x, y, z], i) => {
    if (lightGraphics && i % 3) return
    for (const along of lightGraphics ? [0] : [-.04, .05]) source(x, y - .015, z + along, .1 + r() * .25, false, runoff)
  })
  if (dripEdge.length) {
    const [first, last] = [dripEdge[0], dripEdge[dripEdge.length - 1]]
    const wet = new T.Mesh(new T.PlaneGeometry(.5, Math.abs(last[2] - first[2]) + .4, 8, 24), damp)
    wet.rotation.x = -Math.PI / 2
    // Repeat the blot down the run, so it keeps its shape instead of stretching into streaks.
    const uv = wet.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 4)
    wet.position.set((first[0] + last[0]) / 2, .008, (first[2] + last[2]) / 2)
    scene.add(tag(wet, 'lane-damp-patch'))
    drape(wet, .005)
    updates.push((_dt, _rain, dry) => { wet.visible = !dry })
  }
  // In heavy rain the whole edge pours.
  if (dripEdge.length > 1) {
    const pour = waterCurtain(dripEdge, bead, runoff, random(732), lightGraphics ? 24 : 60, () => !!scene.userData.nativeWebGPU), emitter = new T.Object3D()
    for (const mesh of pour.meshes) {
      mesh.userData.movedInDraw = true
      scene.add(tag(mesh, 'lane-waterfall'))
    }
    emitter.userData.chunkRain = { west: 0, east: 0, north: 0, south: 0, count: 0, sheltered: true, height: 0, curtain: dripEdge }
    scene.add(emitter)
    updates.push((dt, rain) => pour.update(dt, rain, runoff.color))
  }
  const tint = glass.color.clone()
  return (dt: number, rain: number) => {
    glass.color.copy(tint).multiplyScalar(Math.min(.5, .26 + rainLight.value))
    runoff.color.copy(tint).multiplyScalar(Math.min(.58, .34 + rainLight.value))
    updates.forEach((update) => update(dt, rain, !!scene.userData.dry))
  }
}
