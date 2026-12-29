import * as T from 'three'
import { shelfCat } from './shelf'
import { ginger } from './coat'
import { describe } from '../../../../engine/entities'

// Three cats: a black, the tabby and a ginger. The first is the tabby's picture under a tint.
const tints = ['#3c3a40', '#ffffff', ginger]

// A cat on a ledge at the origin, its head to +X and turned towards +Z. It rests with its paws tucked under, or
// sits upright at the edge with its tail hanging over. 'own' keeps the pictured tabby whatever the coat number.
export function cat(coat = 0, turn = .9, sit = false, own = false) {
  const g = new T.Group()
  const body = shelfCat(g, turn, sit, own ? '#ffffff' : tints[coat % tints.length])
  if (!own && !sit) breathe(body, coat)
  describe(g, 'animal', 'cat', ['P61', 'P62', 'P63', 'P64', 'P65', 'P66'])
  return g
}

// The resting cats inhale through the upper ribs. The body strip of the atlas
// includes its guard hairs, but excludes the curled tail, feet and head.
function breathe(mesh: T.Mesh, coat: number) {
  const geometry = mesh.geometry
  const { position, uv } = geometry.attributes
  const lift = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let i = 0; i < position.count; i++) {
    const v = uv.getY(i)
    if (v < .2 || v > .6) continue
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const ribs = Math.exp(-(((x - .008) / .075) ** 2)) * T.MathUtils.smoothstep(y, .045, .115)
    lift.setXYZ(i, 0, .0035 * ribs, .032 * z * ribs)
  }
  geometry.morphTargetsRelative = true
  geometry.morphAttributes.position = [lift]
  mesh.updateMorphTargets()
  mesh.userData.live = true
  mesh.onBeforeRender = () => {
    const time = performance.now() / 1000
    const phase = time * (2.05 + .12 * coat) + coat * 2 + .16 * Math.sin(time * .73)
    const breath = .5 - .5 * Math.cos(phase)
    mesh.morphTargetInfluences![0] = breath * breath
  }
}
