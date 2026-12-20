import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { person } from '../../../../components/characters/people'
import { random } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'

// Extras for the clinic studies: the washer at the standpipe (cutout clinic-2) and more jaw casts in the left window
// (clinic-3). Positions are in street metres.

// One horseshoe cast: a gum ridge with its teeth, on a trimmed plaster base.
function castShape() {
  const parts: T.BufferGeometry[] = []
  const ridge = new T.TorusGeometry(.042, .017, 7, 18, Math.PI).rotateX(-Math.PI / 2).scale(1, 1, 1.38)
  parts.push(ridge.translate(0, .026, 0))
  for (let i = 0; i < 12; i++) {
    const a = i / 11 * Math.PI
    const tooth = new RoundedBoxGeometry(.011, .02, .012, 1, .004)
    parts.push(tooth.rotateY(-a).translate(Math.cos(a) * .042, .053, -Math.sin(a) * .057))
  }
  parts.push(new T.CylinderGeometry(.052, .062, .022, 7).scale(1, 1, 1.15).translate(0, .004, -.026))
  return mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p))
}

function casts() {
  const r = random(19), g = new T.Group(), shape = castShape()
  const tones = ['#577f70', '#6b8a78', '#4c7268', '#8a8f7c', '#63806c'].map(color => new T.MeshStandardMaterial({ color, roughness: .92, flatShading: true }))
  for (let i = 0; i < 40; i++) {
    const layer = i < 18 ? 0 : i < 32 ? 1 : 2, m = new T.Mesh(shape, tones[i % 5])
    m.position.set(12.74 + r() * .76 - layer * .01, .955 + layer * .045 + r() * .025, 4.6 + r() * (.19 - layer * .04))
    m.rotation.set((r() - .3) * .9, Math.PI + (r() - .5) * 2.4, (r() - .5) * .9)
    m.scale.setScalar(.7 + r() * .3)
    m.castShadow = m.receiveShadow = true
    g.add(m)
  }
  return g
}

function washer() {
  const { model, bones } = person('mum', { top: '#3f6f9f', bottom: '#35363d', rolled: true })
  // The rig faces -z and bends forward with positive arm angles; turn it to face the street.
  bones.torso.rotation.x = -.22
  for (const side of ['L', 'R'] as const) {
    bones[`arm${side}`].rotation.x = .75
    bones[`elbow${side}`].rotation.x = .7
  }
  bones.head.rotation.x = -.2
  model.position.set(16.28, 0, 5.5)
  model.rotation.y = Math.PI
  return model
}

export function laneClinic() {
  const g = new T.Group()
  g.add(tag(casts(), 'shop-dentist-casts'), tag(washer(), 'shop-washer-woman'))
  return g
}
