// Enamel wash basins nested in tall stacks on two battens, as a dumpling works keeps them: the top one full of folded
// dumplings, a floured gauze drawn half off the last. All of it is inferred. Metres, floor at y 0, the stacks side by side along x.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { glossEnamel } from '../../../materials/enamel'
import { canvasMap } from '../../../materials/canvas-map'
import { dumplingShape } from './dumpling'
import { drapedGauze } from './gauze'

export { dumplingShape }

let made: Record<'dough' | 'gauze' | 'timber' | 'flour', T.MeshStandardMaterial> | undefined
function finishes() {
  if (made) return made
  const r = random(307)
  const speckle = (base: string, tones: string[], count: number) => canvasMap(256, 256, c => {
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < count; i++) { c.fillStyle = tones[i % tones.length]; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2) }
  })
  const weave = canvasMap(256, 256, c => {
    c.fillStyle = '#cfc8b4'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 4) { c.fillStyle = 'rgba(96,82,58,.28)'; c.fillRect(i, 0, 1.4, 256); c.fillRect(0, i, 256, 1.4) }
    for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(150,120,70,.12)'; c.beginPath(); c.arc(r() * 256, r() * 256, 6 + r() * 26, 0, 7); c.fill() }
  })
  // Long grain down the batten, worn pale where the basins are set down and lifted.
  const grain = canvasMap(512, 128, c => {
    c.fillStyle = '#5d442c'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 320; i++) {
      c.fillStyle = i % 3 ? 'rgba(30,20,10,.3)' : 'rgba(190,160,110,.18)'
      c.fillRect(r() * 560 - 48, r() * 128, 20 + r() * 150, .6 + r() * 1.8)
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(214,196,160,.12)'; c.beginPath(); c.ellipse(r() * 512, r() * 128, 4 + r() * 18, 2 + r() * 5, 0, 0, 7); c.fill() }
  })
  return made = {
    dough: new T.MeshStandardMaterial({ map: speckle('#d3c5a0', ['rgba(255,250,232,.5)', 'rgba(150,128,82,.18)'], 2600), roughness: .7, userData: { fresh: true } }),
    gauze: new T.MeshStandardMaterial({ map: weave, roughness: 1, userData: { fresh: true } }),
    timber: new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: .5, roughness: .85 }),
    flour: new T.MeshStandardMaterial({ map: speckle('#d8d2c0', ['rgba(255,255,248,.6)', 'rgba(130,118,90,.25)'], 3000), roughness: 1, userData: { fresh: true } }),
  }
}

// Loose flour, heaped a little to the middle and uneven where fingers have been through it.
function flourBed(radius: number) {
  const bed = new T.RingGeometry(0, radius, 48, 10).rotateX(-Math.PI / 2), at = bed.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), z = at.getZ(i), far = Math.hypot(x, z) / radius
    at.setY(i, (1 - far * far) * (.012 + .0018 * Math.sin(x * 130 + z * 47) * Math.sin(z * 110 - x * 31)))
  }
  bed.computeVertexNormals()
  return bed
}

/** Heights are counted in basins, one stack for each, .46 apart. */
export function basinStack(heights: number[] = [6, 8], seed = 3) {
  const m = finishes(), g = new T.Group(), r = random(seed), radius = .2
  const whites = [glossEnamel('#d9d6c6', { chips: 1.6 }), glossEnamel('#cdd1c2', { chips: 2.2 })]
  const rim = glossEnamel('#2b4470', { chips: 3, roughness: .22 })
  // Outside up from the foot, over the rolled lip and down inside.
  const basin = new T.LatheGeometry([[0, .006], [.6, .006], [.63, 0], [.7, 0], [.74, .012], [.9, .05], [.985, .09], [1.05, .098],
    [1.05, .107], [.97, .108], [.93, .094], [.84, .052], [.68, .02], [0, .016]].map(([x, y]) => new T.Vector2(x * radius, y)), 56)
  const lip = new T.TorusGeometry(radius * 1.04, .0062, 10, 64).rotateX(Math.PI / 2)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const wide = heights.length * .46
  for (const s of [-1, 1]) add(new RoundedBoxGeometry(wide + .02, .034, .055, 2, .006), m.timber, 0, .017, s * .1)
  const parcel = dumplingShape()
  for (const [n, high] of heights.entries()) {
    const at = (n - (heights.length - 1) / 2) * .46
    let x = at, z = 0, y = .034
    for (let i = 0; i < high; i++) {
      // Each nests in the one below, a little off true.
      x = at + (r() - .5) * .018
      z = (r() - .5) * .018
      y = .034 + i * .05
      const tilt = (r() - .5) * .035, turn = r() * 6
      add(basin, whites[(i + n) % 3 ? 0 : 1], x, y, z).rotation.set(tilt, turn, 0)
      add(lip, rim, x, y + .1025, z).rotation.set(tilt, turn, 0)
    }
    // The heap in the top one: a mound of flour, a ring of dumplings and a few more bedded in it.
    add(flourBed(radius * .86), m.flour, x, y + .058, z)
    const lay: T.BufferGeometry[] = [], heap: T.Vector3[] = []
    for (const [count, out, up] of [[11, .132, .06], [6, .065, .064], [1, 0, .07]]) for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + out * 9 + n
      const at = new T.Vector3(Math.cos(a) * out + (r() - .5) * .008, up, Math.sin(a) * out + (r() - .5) * .008)
      heap.push(new T.Vector3(at.x, at.y + .044, at.z))
      lay.push(parcel.clone().applyMatrix4(new T.Matrix4().compose(at.add(new T.Vector3(x, y, z)),
        new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .25, -a + Math.PI / 2 + (r() - .5) * .3, (r() - .5) * .2)),
        new T.Vector3(1, 1, 1))))
    }
    add(mergeGeometries(lay), m.dough, 0, 0, 0)
    // The gauze is on the last stack only.
    if (n === heights.length - 1) g.add(drapedGauze({ x, y, z, lip: radius * 1.04, crest: .117, heap }, m.gauze))
  }
  return g
}
