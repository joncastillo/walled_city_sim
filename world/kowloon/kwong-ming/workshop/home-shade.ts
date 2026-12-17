import * as T from 'three'
import { back, front, furnishings, gap, homeSide, homeWall, joined, partition } from './home-plan'

// Bake contact and pendant occlusion together for a single texture lookup.
export function homeShade(...receivers: T.MeshStandardMaterial[]) {
  const scale = 16, w = 4 * scale, h = 50, d = Math.ceil((back - front) * scale)
  const values = new Uint8Array(w * h * d).fill(255)
  function shade(l: number, r: number, low: number, high: number, near: number, far: number,
    reach: number, strength: number) {
    for (let k = 0; k < d; k++) {
      const z = front + (k + .5) / scale
      const dz = Math.max(0, near - z, z - far)
      if (dz >= reach) continue
      for (let j = 0; j < h; j++) {
        const y = (j + .5) / scale
        const dy = Math.max(0, low - y, y - high)
        if (dy >= reach) continue
        for (let i = 0; i < w; i++) {
          const x = (i + .5) / scale - 2
          const dx = Math.max(0, l - x, x - r)
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz)
          if (dist < reach) values[(k*h+j)*w+i] *= 1 - strength * (1 - dist / reach) ** 2
        }
      }
    }
  }
  for (const [left,right,c,e] of furnishings) {
    const table = left > .9
    shade(left+.04,right-.04,0,table ? .77 : .53,c+.04,e-.04,table ? .52 : .34,table ? .31 : .78)
  }
  const [left,right,,head] = furnishings[0]
  shade(left,left+.82,1.91,2.47,head-.71,head-.06,.42,.68)
  const wall = -homeSide + homeWall / 2
  shade(wall,wall,0,3.1,partition-.07,partition+.07,.54,.48)
  shade(wall,wall,0,3.1,front,front+.07,.46,.42)
  shade(wall,wall,3.09,3.09,front,partition,.43,.43)

  // Trace back toward the pendant through the drape and hanging bags in home-bed.
  const center = (left + right) / 2, rack = head - .39
  const lampZ = front + 1.4, lampY = 2.18
  const bags = [-.21,.032,.239].map((offset, i) => ({
    x: center + (i === 1 ? .318 : .237),
    y: 1.51 + i * .094,
    z: rack + offset,
  }))
  for (let i = 0; i < w; i++) {
    const x = (i + .5) / scale - homeSide
    if (x > wall + .08) break
    const t = (center + .35) / x
    const blur = .137 * (1 - t)
    for (let k = 0; k < d; k++) {
      const dz = front + (k + .5) / scale - lampZ
      if (lampZ + dz > partition) break
      const across = lampZ + dz * t - rack
      const hem = 1.915 + .018 * Math.sin(42 * across + 1.8)
      for (let j = 0; j < h; j++) {
        const dy = (j + .5) / scale - lampY
        const height = lampY + dy * t
        const edge = Math.max(Math.abs(across) - .31, hem - height, height - 2.39)
        let blocked = .74 * (1 - T.MathUtils.smoothstep(edge, -blur, blur))
        for (const bag of bags) {
          const depth = bag.x / x
          const v = (lampY + dy * depth - bag.y) / .244
          const u = (lampZ + dz * depth - bag.z) / .11
          const radius = 1 - .36 * T.MathUtils.clamp(v, -1, 1)
          const distance = Math.sqrt(u*u / (radius*radius) + v*v) - 1
          blocked = Math.max(blocked, .62 * (1 - T.MathUtils.smoothstep(distance, -.62, .62)))
        }
        values[(k*h+j)*w+i] *= 1 - blocked
      }
    }
  }
  shade(-.24,.08,1.86,2.19,partition-.21,partition-.09,.27,.58)
  for (const x of [-1.94,1.94]) shade(x,x,0,.02,front,back,.34,.52)
  for (const [a,b] of joined ? [[-2,gap.left],[gap.right,2]] : [[-2,2]])
    shade(a,b,0,.02,partition-.07,partition+.07,.28,.5)

  const field = new T.Data3DTexture(values,w,h,d)
  field.format = T.RedFormat
  field.minFilter = field.magFilter = T.LinearFilter
  field.needsUpdate = true
  for (const mat of receivers) {
    const compile = mat.onBeforeCompile
    mat.customProgramCacheKey = () => 'home-contact-v1'
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat, shader, renderer)
      shader.uniforms.contactField = { value: field }
      shader.uniforms.fieldOrigin = { value: new T.Vector3(-2,0,front) }
      shader.fragmentShader = 'uniform highp sampler3D contactField; uniform vec3 fieldOrigin;\n' +
        shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          vec3 coord = (wallPosition - fieldOrigin) * ${scale}. / vec3(textureSize(contactField, 0));
          if (all(greaterThanEqual(coord,vec3(0.))) && all(lessThanEqual(coord,vec3(1.))))
            diffuseColor.rgb *= texture(contactField, coord).r;
        `)
    }
  }
}
