import * as T from 'three'
import { wallFinish } from './wall-finish'

const textures = new Map<string, T.Texture>()

export function scan(name: 'concrete_floor_worn_001' | 'plastered_wall') {
  function texture(file: string) {
    const path = '/surfaces/' + name + '/' + file + '.jpg'
    const cached = textures.get(path)
    if (cached) return cached
    const map = new T.TextureLoader().load(path)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    if (file === 'Diffuse') map.colorSpace = T.SRGBColorSpace
    textures.set(path, map)
    return map
  }
  return { map: texture('Diffuse'), normalMap: texture('nor_gl'), roughnessMap: texture('Rough') }
}

export function oldPlaster(color: string) {
  const plaster = new T.MeshStandardMaterial({
    ...scan('plastered_wall'), color, roughness: 0.95, normalScale: new T.Vector2(0.68, 0.68),
  })
  const wear = wallFinish('plaster', 116).map!
  wear.wrapS = T.MirroredRepeatWrapping
  plaster.onBeforeCompile = (shader) => {
    shader.uniforms.paint = { value: wear }
    shader.vertexShader = 'attribute vec2 paintUv; varying vec2 vPaint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = paintUv;')
    shader.fragmentShader = 'uniform sampler2D paint; varying vec2 vPaint;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        vec3 finish = texture2D(paint, vPaint).rgb;
        diffuseColor.rgb *= .48 + 2.4 * finish;
      `)
  }
  return plaster
}

// Project a two metre scan continuously across adjacent wall panels and lintels.
export function plasterUV(panel: T.Mesh, floor = 0) {
  const { uv, position, normal } = panel.geometry.attributes
  const paint = uv.clone()
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i) + panel.position.x
    const y = position.getY(i) + panel.position.y
    const z = position.getZ(i) + panel.position.z
    const nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i)
    uv.setXY(i, (nx ? -nx * z : nz ? nz * x : x) / 2, (ny ? -ny * z : y) / 2)
    paint.setXY(i, uv.getX(i) * 0.57, ny ? 0.77 : Math.min(0.98, Math.max(0.01, (y - floor) / 2.68)))
  }
  panel.geometry.setAttribute('paintUv', paint)
}
