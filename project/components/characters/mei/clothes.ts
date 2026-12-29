import * as T from 'three'
import type { Pace } from './gait'

const { smoothstep, clamp } = T.MathUtils

// Hands, long sleeves and shoes share one atlas. Only the hands take
// the portrait tint. Their UV island ends below the start of the cuffs.
function sleeveColours(part: T.SkinnedMesh<T.BufferGeometry, T.MeshPhysicalMaterial>) {
  const { position, uv } = part.geometry.attributes
  const colour = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const hand = part.material.color.clone().multiply(new T.Color(2.05, 2.5, 2.58))
  const sleeve = new T.Color('#dfd4c7'), shoe = new T.Color('#c2bab4')
  for (let i = 0; i < position.count; i++) {
    const tone = position.getY(i) < .33 ? shoe : uv.getY(i) < .265 ? hand : sleeve
    colour.setXYZ(i, tone.r, tone.g, tone.b)
  }
  part.geometry.setAttribute('color', colour)
  part.material.color.set(0xffffff)
  part.material.vertexColors = true
}

// Fit in the bind pose so the cuffs, waistband and shoulders still follow
// their original joints. Never alter the cast mesh shared by other children.
export function outfit(model: T.Object3D) {
  const shirt = model.getObjectByName('meiTop') as T.SkinnedMesh<T.BufferGeometry, T.MeshPhysicalMaterial>
  const jeans = model.getObjectByName('meiBottom') as typeof shirt
  const sleeves = model.getObjectByName('meiLimbs') as typeof shirt
  for (const part of [shirt, jeans, sleeves]) {
    const mesh = part.geometry = part.geometry.clone()
    const p = mesh.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.abs(x)
      if (part === jeans) {
        // More room in the leg, fading into the original shoe and waistband.
        const leg = smoothstep(y, .065, .135) * (1 - smoothstep(y, .52, .69))
        const cuff = Math.exp(-(((y - .13) / .045) ** 2))
        const ease = leg * (.19 + .075 * cuff * Math.sin(y * 178 + x * 28))
        p.setX(i, x + (x - Math.sign(x) * .072) * ease)
        p.setZ(i, z * (1 + ease))
      } else if (part === shirt) {
        const body = 1 - smoothstep(r, .103, .158)
        const ease = body * (1 - smoothstep(y, .905, 1.057))
        const fold = Math.sin(x * 121 + y * 12) * .003 + Math.sin(x * 62 - y * 16) * .002
        p.setX(i, x * (1 + ease * (.055 + .09 * smoothstep(y, .745, .845))))
        p.setZ(i, z + ease * (.13 * z + Math.sign(z) * fold))
      } else {
        const arm = smoothstep(r, .14, .215) * (1 - smoothstep(r, .345, .405))
        // The arm slopes down in the bind pose. Add width across it.
        const radius = (y - (1.19 - 1.12 * r)) * arm * .065
        p.setXYZ(i, x + Math.sign(x) * radius, y + radius, z * (1 + .12 * arm))
      }
    }
    mesh.computeVertexNormals()
  }

  sleeveColours(sleeves)

  // Dye bands in rest coordinates, so the knit stretches with the shirt.
  const dye = shirt.material.color.clone()
  shirt.material.color.set(0xffffff)
  shirt.material.onBeforeCompile = shader => {
    shader.uniforms.dye = { value: dye }
    shader.vertexShader = 'varying vec3 knit;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nknit = position;')
    shader.fragmentShader = 'uniform vec3 dye; varying vec3 knit;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      float row = knit.y + .004 * sin(24. * knit.x + 9. * knit.z);
      float edge = max(.0006, fwidth(row) * .52);
      float band = abs(row - .942);
      vec3 cream = vec3(.98,.85,.62);
      vec3 trim = vec3(.028,.115,.135);
      vec3 yarn = mix(cream, dye, smoothstep(.035-edge,.035+edge,band));
      yarn = mix(trim, yarn, smoothstep(.004-edge,.004+edge,abs(band-.022)));
      yarn = mix(cream, yarn, smoothstep(.002-edge,.002+edge,abs(band-.044)));
      float rib = abs(knit.y - .709);
      yarn = mix(trim, yarn, smoothstep(.009-edge,.009+edge,rib));
      diffuseColor.rgb *= yarn;`)
  }

  // Coupled springs around the lower hem. The yoke stays pinned. The front
  // and back can lift on a stride but cannot pass through the waistband.
  const count = 16, tau = 2 * Math.PI
  const offset = new Float32Array(count), rate = new Float32Array(count)
  const p = shirt.geometry.attributes.position
  const denim = jeans.geometry.attributes.position
  const cuffs: { i: number, x: number, z: number, side: number, weight: number }[] = []
  for (let i = 0; i < denim.count; i++) {
    const y = denim.getY(i)
    const weight = smoothstep(y, .075, .12) * (1 - smoothstep(y, .12, .25))
    if (weight) cuffs.push({ i, x: denim.getX(i), z: denim.getZ(i), side: Math.sign(denim.getX(i)), weight })
  }
  let lag = 0, velocity = 0
  const loose: { i: number, x: number, y: number, z: number, weight: number, sector: number, t: number }[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const weight = 1 - smoothstep(y, .705, .91)
    if (!weight) continue
    const u = (Math.atan2(z, x) / tau + 1) * count % count
    loose.push({ i, x, y, z, weight, sector: Math.floor(u), t: u % 1 })
  }
  const air = new T.Vector3(), facing = new T.Quaternion()
  let drift = 0, sideSpeed = 0, trail = 0, backSpeed = 0
  return (dt: number, pace: Pace, wind?: [number, number, number]) => {
    // The wind is measured on the street. The folds are in the wearer's frame.
    if (wind) air.fromArray(wind).applyQuaternion(model.getWorldQuaternion(facing).invert())
    else air.set(0, 0, 0)
    const stride = Math.sin(pace.phase * tau) * pace.go
    for (let left = Math.min(dt, .1); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120)
      // Denim trails the swinging shin, then settles against the ankle.
      sideSpeed += h * (.21 * air.x - 430 * drift - 21 * sideSpeed)
      backSpeed += h * (.21 * air.z - 430 * trail - 21 * backSpeed)
      trail = clamp(trail + h * backSpeed, -.008, .008)
      drift = clamp(drift + h * sideSpeed, -.008, .008)
      velocity += h * (stride * (1.6 + 1.8 * pace.run) - 430 * lag - 21 * velocity)
      lag = clamp(lag + h * velocity, -.009, .009)
      for (let j = 0; j < count; j++) {
        const angle = j * tau / count
        const curvature = offset[(j + count - 1) % count] + offset[(j + 1) % count] - 2 * offset[j]
        const force = clamp(pace.surge, -8, 8) * Math.sin(angle) * .32
          + clamp(pace.turn * pace.speed, -6, 6) * Math.cos(angle) * .4
          + stride * Math.sin(2 * angle) * (1.2 + pace.run)
          + .34 * (Math.sin(angle) * air.z + Math.cos(angle) * air.x)
        rate[j] += h * (force + 185 * curvature - 280 * offset[j] - 13 * rate[j])
      }
      for (let j = 0; j < count; j++) offset[j] = clamp(offset[j] + h * rate[j], -.004, .016)
    }
    for (const { i, x, y, z, weight, sector, t } of loose) {
      const move = weight * T.MathUtils.lerp(offset[sector], offset[(sector + 1) % count], t)
      p.setXYZ(i, x * (1 + 8 * move), y + .5 * move, z * (1 + 10 * move))
    }
    p.needsUpdate = true
    for (const { i, x, z, side, weight } of cuffs) {
      denim.setX(i, x + drift * weight)
      denim.setZ(i, z + (side * lag + trail) * weight)
    }
    denim.needsUpdate = true
  }
}
