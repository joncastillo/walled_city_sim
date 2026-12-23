import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { washerWoman } from '../../../../components/characters/people/washer'
import { random } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { washOut } from './plan'
import { wallFinish } from '../../../../materials/wall-finish'
import { wearMap } from '../../../../components/props/workshop-goods'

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
  const tones = ['#577f70', '#6b8a78', '#4c7268', '#8a8f7c', '#63806c'].map(color => new T.MeshStandardMaterial({ color, map: wearMap(), roughness: .92, flatShading: true }))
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
  const woman = washerWoman()
  woman.model.position.set(16.28, 0, 5.5 + washOut)
  woman.model.rotation.y = Math.PI
  woman.model.userData.live = true
  return woman
}

// The pavement and the sunk washing trough, after P05: cracked raised concrete running out from the clinic's step,
// the trough set into it with a kerb round a rusty wet floor.
function pavement() {
  const g = new T.Group()
  const concrete = wallFinish('cement', 47, '#e4ddcc', 1.1), kerb = wallFinish('cement', 91, '#c4bdab', 1.4)
  const rust = wallFinish('cement', 12, '#c98a52', .8)
  const slab = (x0: number, x1: number, z0: number, z1: number, top: number, finish: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(x1 - x0, top + .02, z1 - z0), finish)
    m.position.set((x0 + x1) / 2, (top - .02) / 2, (z0 + z1) / 2)
    m.receiveShadow = true
    g.add(m)
  }
  const west = 14.82, east = 17.18, north = 5.28 + washOut, south = 6.62 + washOut, end = south + .55
  slab(12.1, west, 5.16, end, .1, concrete)
  slab(east, 18.2, 5.16, end, .1, concrete)
  slab(west, east, 5.16, north, .1, concrete)
  slab(west, east, south, end, .1, concrete)
  slab(12.1, 18.2, end, end + .22, .05, concrete)
  slab(west, east, north, north + .16, .17, kerb)
  slab(west, east, south - .16, south, .17, kerb)
  slab(west, west + .16, north + .16, south - .16, .17, kerb)
  slab(east - .16, east, north + .16, south - .16, .17, kerb)
  slab(west + .16, east - .16, north + .16, south - .16, .006, rust)
  return g
}

export function laneClinic() {
  const g = new T.Group()
  g.add(tag(pavement(), 'shop-dentist-doorstep'))
  const woman = washer(), at = new T.Vector3()
  g.add(tag(casts(), 'shop-dentist-casts'), tag(woman.model, 'shop-washer-woman'))
  g.userData.tickers = [(time: number, dt: number, eye: T.Vector3) => {
    if (woman.model.getWorldPosition(at).distanceToSquared(eye) < 100) woman.update(time, dt, eye)
  }]
  // Posed once before anyone is near, so she is never seen standing to attention.
  woman.update(0, .5, at.set(0, -100, 0))
  return g
}
