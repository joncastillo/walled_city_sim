import { liveUniform } from '../../../../engine/ready-made/live-uniforms'
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { wetPatch } from './wet-patch'

// Drops only refract the light around them. Weather sets this level each frame.
export const rainLight = liveUniform('rain-light', 1)
const clearRain = new T.Color('#dce4ea')

type Bounds = { west: number, east: number, north: number, south: number }

// A storm pours far more water and its wind swings round every second or two.
const most = 3.4
const splashTime = .075

export function rainfall(scene: T.Object3D, count: number, area: Bounds, sheltered = false, ground?: (x: number, z: number) => number, overlay=true) {
  const rand = random(5489 + count)
  const height = sheltered ? 3.18 : 10
  const width = area.east - area.west, depth = area.south - area.north
  const wet = overlay ? wetPatch(scene, (area.west+area.east)/2, (area.north+area.south)/2,
    width, depth, sheltered) : null
  const positions = new T.BufferAttribute(new Float32Array(Math.ceil(count * most) * 12), 3)
  positions.setUsage(T.DynamicDrawUsage)
  const geometry = new T.BufferGeometry()
  const colours = new T.BufferAttribute(new Float32Array(positions.array.length), 3)
  colours.setUsage(T.DynamicDrawUsage)
  const material = new T.LineBasicMaterial({vertexColors: true, transparent: true, depthWrite: false})
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colours)
  const drops = new T.LineSegments(geometry, material)
  drops.userData.chunkRain = { ...area, count, sheltered, height }
  drops.frustumCulled = false
  const paths = Array.from({length: Math.ceil(count * most)}, () => ({
    x: area.west + width * rand(), z: area.north + depth * rand(),
    speed: 6.7 + rand() * 3.1, offset: rand(), angle: rand() * Math.PI * 2,
    runoff: sheltered, streak: .004 + rand() * .008, glint: .4 + rand() * .6,
  }))
  scene.add(drops)
  let last = 0
  return (time: number, amount: number) => {
    const dt = Math.min(.1, Math.max(0, time-last))
    last = time
    wet?.(dt, amount)
    drops.visible = amount > 0
    if (!drops.visible) return
    material.color.copy(clearRain).multiplyScalar(rainLight.value)
    material.opacity = (sheltered ? .27 : .22) + .18 * amount
    const gale = T.MathUtils.smoothstep(amount, .38, .62)
    material.opacity += .2 * gale
    const n = Math.min(paths.length, Math.ceil(count * amount * (1 + 3.6 * gale)))
    let vertex = 0
    for (let i=0; i<n; i++) {
      const p = paths[i]
      const fall = p.runoff ? Math.sqrt(2 * height / 9.81) : height/(p.speed * (1 + .35*gale))
      const period = fall + splashTime + (p.runoff ? .5 : 0)
      const age = (time + p.offset * period) % period
      if (age >= fall + splashTime) continue
      // Sample the gust at release so the hit stays fixed during the splash.
      const t = time - age
      const gust = .5 + .5*Math.sin(t*2.7 + 1.9*Math.sin(t*1.13))
      const wind = (.65 + amount*2.3) * (.83 + .31*Math.sin(t*1.91)) * (1 + 1.1*gale*gust + 1.3*gale)
      const bearing = .74*Math.sin(t*.57) + gale*(2.1*Math.sin(t*1.7) + 1.2*Math.sin(t*3.9+.8))
      const vx = wind * Math.cos(bearing) * (sheltered ? .045 : 1)
      // The storm also has a set direction, so the whole sheet of rain slants one way and swings about it.
      const vz = wind * (Math.sin(t*.81)*(1-gale) + (.8 + .5*Math.sin(bearing))*gale) * (sheltered ? .055 : .53 + .3*gale)
      const veer = p.runoff ? 0 : gale * .34 * Math.sin(t*4.3 + p.offset*2)
      const x0 = p.runoff ? area.west + width*.24 : p.x
      const z0 = p.runoff ? area.south-.003 : p.z
      const dx = vx * fall * Math.min(1, (vx > 0 ? area.east-x0 : x0-area.west) / (Math.abs(vx)*fall + .14))
      const dz = vz * fall * Math.min(1, (vz > 0 ? area.south-z0 : z0-area.north) / (Math.abs(vz)*fall + .06))
      const floor = ground?.(x0+dx, z0+dz) ?? 0
      if (age < fall) {
        const tail = Math.max(0, age - p.streak * (p.runoff ? .85 : 1 + 1.2*gale))
        for (const a of [age, tail]) {
          const glint = p.glint * (a === age ? 1 : .12)
          colours.setXYZ(vertex, glint, glint, glint)
          const u = a/fall
          // Squalls bend a drop on its way down.
          const bend = veer * Math.sin(Math.PI*u) * Math.sin(u*5)
          positions.setXYZ(vertex++, T.MathUtils.clamp(x0+dx*u+bend, area.west, area.east),
            p.runoff ? height*(1-u*u) : height*(1-u) + floor*u, z0+dz*u)
        }
      } else {
        for (const side of [-1,1]) {
          for (const a of [age-fall, Math.max(0,age-fall-.009)]) {
            const glint = p.glint * .45 * Math.max(0, 1 - (age-fall)/splashTime)
            colours.setXYZ(vertex, glint, glint, glint)
            const r = a * side * .42
            positions.setXYZ(vertex++, x0+dx+r*Math.cos(p.angle),
              floor + .003 + Math.max(0, a*(.35-4.905*a)), z0+dz+r*Math.sin(p.angle))
          }
        }
      }
    }
    geometry.setDrawRange(0,vertex)
    positions.needsUpdate = true
    colours.needsUpdate = true
  }
}
