import * as T from 'three'
import { light, random } from '../../engine/objects'
import { gate } from './tung-tau-tsuen/approach/plan'
import { road } from './tung-tau-tsuen/shops/plan'
import { street } from './south/walk/plan'

function rainfall(scene: T.Scene, count: number, bounds: typeof street) {
  const r = random(5489)
  const positions = new T.BufferAttribute(new Float32Array(count * 6), 3)
  const geometry = new T.BufferGeometry()
  const material = new T.LineBasicMaterial({
    color: '#deefff', transparent: true, depthWrite: false,
  })
  geometry.setAttribute('position', positions)
  const drops = new T.LineSegments(geometry, material)
  drops.frustumCulled = false
  const paths = Array.from({ length: count }, () => ({
    x: bounds.west + 0.12 + r() * (bounds.east - bounds.west - 0.24),
    z: bounds.north + 1.42 + r() * (bounds.south - bounds.north - 2.84),
    speed: 7 + r() * 3, offset: r() * 10,
  }))
  scene.add(drops)
  return (time: number, amount: number) => {
    drops.visible = amount > 0
    if (!drops.visible) return
    material.opacity = 0.13 + 0.24 * amount
    const n = Math.ceil(count * amount)
    geometry.setDrawRange(0, 2 * n)
    for (let i = 0; i < n; i++) {
      const { x, z, speed, offset } = paths[i]
      const y = 10 - ((time * speed + offset) % 10)
      positions.setXYZ(2 * i, x, y, z)
      positions.setXYZ(2 * i + 1, x + 0.015, y + speed * 0.025, z)
    }
    positions.needsUpdate = true
  }
}

export function daylight(scene: T.Scene, low: boolean) {
  const rain = rainfall(scene, low ? 580 : 1800, street)
  const roadside = rainfall(scene, low ? 920 : 3200, {
    west: gate.x + road.west, east: gate.x + road.east,
    north: gate.z + road.farWalk, south: gate.z - 0.6,
  })
  let north = false
  const sun = new T.DirectionalLight('#ffe3bf', 0)
  sun.target.position.set(16, 1, 8)
  sun.position.set(24, 25, 14)
  sun.castShadow = !low
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, far: 54 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.normalBias = 0.025
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target)
  light(scene, [street.west, 2.5, 8], '#d6eaff', 8, 6)
  light(scene, [gate.x, 2.5, gate.z - 0.85], '#d2ecff', 22, 9)
  const sky = scene.background as T.Color
  const interior = new T.Color('#101415')
  const fog = scene.fog as T.FogExp2
  return (time: number, pos: T.Vector3, wet: number, summer: number, mist: number) => {
    const atRoad = pos.z < gate.z + 12
    if (north !== atRoad) {
      north = atRoad
      sun.target.position.set(north ? gate.x : 16, 1, north ? gate.z - 6 : 8)
      sun.position.copy(sun.target.position).add(new T.Vector3(8, 24, north ? -10 : 6))
      sun.shadow.needsUpdate = true
    }
    const approach = north ? 1 - T.MathUtils.smoothstep(pos.z, gate.z, gate.z + 11)
      : T.MathUtils.smoothstep(pos.x, 5.6, street.west + 0.5)
    const open = approach * (1 - T.MathUtils.smoothstep(pos.z, street.south, street.south + 1.7))
    sky.set(summer ? '#a8d5f4' : wet > 0.5 ? '#7f93a2' : '#d5dfe2')
    sky.lerp(interior, 1 - approach)
    sun.intensity = open * (summer ? 2 + summer : 1.23 - wet)
    fog.color.lerp(sky, approach * 0.83)
    fog.density = T.MathUtils.lerp(fog.density, 0.014 + wet * 0.032 + mist * 0.14, approach)
    rain(time, approach && !north ? wet : 0)
    roadside(time, approach && north ? wet : 0)
    return open
  }
}
