import { liveUniform } from '../../../../engine/ready-made/live-uniforms'
import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { poolGain } from '../../../engine/lighting/look'
import { canvasMap } from '../../../materials/canvas-map'
import { once, steel } from './finishes'
import { lantern } from './lantern'
import { refractor, prisms } from './bowl'
import { mast } from './mast'

// 0 by day, 1 at night. The weather sets it; lamp heads and light pools follow it.
export const lampLevel = liveUniform('lamp-level', 0)
// Real lights, only so nearby walls and cars take the glow. The weather sets their strength.
export const lampLights: T.PointLight[] = []

// For the pool of light on the road, which only shows after dark.
function follow(material: T.MeshBasicMaterial, dayColor: number) {
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.uniforms.poolGain = poolGain
    shader.fragmentShader = 'uniform float lamp; uniform float poolGain;\n' + shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb * float(' + dayColor + '), diffuseColor.rgb, lamp);\n' + (material.transparent ? ' diffuseColor.a *= lamp * poolGain;\n' : ''))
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

// The bowl glass: it takes the light of the street by day and glows from within after dark.
const bowlGlass = once(() => {
  const map = refractor()
  const material = new T.MeshStandardMaterial({
    color: '#d5d4c8', map, emissive: '#ffb863', emissiveMap: map, roughness: .22,
    bumpMap: prisms(), bumpScale: .00065,
  })
  material.onBeforeCompile = shader => {
    shader.uniforms.lamp = lampLevel
    shader.fragmentShader = 'uniform float lamp;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= lamp * 2.0;')
  }
  material.customProgramCacheKey = () => 'lamp-post-bowl'
  return material
})

// A 1980s curved-arm road lamp: the pole stands at the origin and the head hangs `reach` metres toward +Z.
// The pool of light on the road is a decal, so lamps cost no dynamic light.
export function lampPost(reach = 1.5, height = 7.2) {
  const g = new T.Group()
  mast(g, height)
  // The arm leaves the column upright and comes into the lantern all but level.
  const arm = new T.CubicBezierCurve3(new T.Vector3(0, height - .1, 0), new T.Vector3(0, height + .2, 0),
    new T.Vector3(0, height + .135, reach * .45), new T.Vector3(0, height + .17, reach - .34))
  g.add(new T.Mesh(new T.TubeGeometry(arm, 32, .042, 12), steel()))
  // A brace under the bend, clamped to the column at one end and the arm at the other.
  const meet = arm.getPointAt(.55), along = arm.getTangentAt(.55).multiplyScalar(.035)
  rod(g, [0, height - .55, .03], meet.toArray(), .016, steel(), 8)
  rod(g, meet.clone().sub(along).toArray(), meet.clone().add(along).toArray(), .05, steel(), 12)
  rod(g, [0, height - .59, 0], [0, height - .51, 0], .06, steel(), 16)
  const head = lantern(bowlGlass())
  head.position.set(0, height + .15, reach)
  // Tipped a little up at the nose, as these lanterns are set.
  head.rotation.x = -.09
  g.add(head)
  const pool = new T.Mesh(new T.PlaneGeometry(11, 11), follow(new T.MeshBasicMaterial({
    map: poolMap(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
  }), 0))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(0, .012, reach + .6)
  pool.renderOrder = 3
  g.add(pool)
  const bulb = new T.PointLight('#ffc88c', 0, 16, 1.7)
  bulb.position.set(0, height - .4, reach)
  bulb.userData.roadLamp = true
  lampLights.push(bulb)
  g.add(bulb)
  return g
}
