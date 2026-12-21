import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { poolGain } from '../../../engine-project/lighting/look'
import { canvasMap } from '../../../materials/canvas-map'

// 0 by day, 1 at night. The weather sets it; lamp heads and light pools follow it.
export const lampLevel = { value: 0 }
// Real lights, only so nearby walls and cars take the glow. The weather sets their strength.
export const lampLights: T.PointLight[] = []

function follow(material: T.MeshBasicMaterial, dayColor: number) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.uniforms.poolGain = poolGain
    shader.fragmentShader = 'uniform float lamp; uniform float poolGain;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(vec3(' + dayColor + '), diffuseColor.rgb, lamp);\n' + (material.transparent ? ' diffuseColor.a *= lamp * poolGain;\n' : ''))
  }
  return material
}

const poolMap = () => canvasMap(128, 128, c => {
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 62)
  g.addColorStop(0, '#ffc47ac8')
  g.addColorStop(.45, '#ff9d4a70')
  g.addColorStop(1, '#ff8a3a00')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})

// A 1980s curved-arm road lamp: the pole stands at the origin and the head hangs `reach` metres toward +Z.
// The pool of light on the road is a decal, so lamps cost no dynamic light.
export function lampPost(reach = 1.5, height = 7.2) {
  const g = new T.Group(), steel = aged('#5c5f5a')
  rod(g, [0, 0, 0], [0, height, 0], .07, steel, 10)
  rod(g, [0, 0, 0], [0, .35, 0], .12, steel, 10)
  const arm = [[0, height - .1, 0], [.0, height + .35, reach * .35], [0, height + .3, reach * .8], [0, height + .12, reach]] as [number, number, number][]
  for (let i = 0; i < arm.length - 1; i++) rod(g, arm[i], arm[i + 1], .045, steel, 8)
  box(g, [0, height + .08, reach], [.36, .1, .75], steel)
  const glass = follow(new T.MeshBasicMaterial({ color: '#ffd9a0' }), .55)
  box(g, [0, height + .02, reach], [.3, .035, .66], glass)
  const pool = new T.Mesh(new T.PlaneGeometry(11, 11), follow(new T.MeshBasicMaterial({
    map: poolMap(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
  }), 0))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, .012, reach + .6)
  pool.renderOrder = 3
  g.add(pool)
  const bulb = new T.PointLight('#ffc88c', 0, 16, 1.7)
  bulb.position.set(0, height - .4, reach)
  lampLights.push(bulb)
  g.add(bulb)
  return g
}
