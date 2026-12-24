// Enamel wash basins nested in tall stacks on two battens, as a dumpling works keeps them: the top one full of folded
// dumplings under a floured gauze. All of it is inferred. Metres, floor at y 0, the stacks side by side along x.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { glossEnamel } from '../../../materials/enamel'
import { canvasMap } from '../../../materials/canvas-map'
import { dumplingShape } from './dumpling'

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
  return made = {
    dough: new T.MeshStandardMaterial({ map: speckle('#d3c5a0', ['rgba(255,250,232,.5)', 'rgba(150,128,82,.18)'], 2600), roughness: .7, userData: { fresh: true } }),
    gauze: new T.MeshStandardMaterial({ map: weave, roughness: 1, side: T.DoubleSide }),
    timber: new T.MeshStandardMaterial({ map: speckle('#5d442c', ['rgba(30,20,10,.45)', 'rgba(190,160,110,.2)'], 2200), roughness: .85 }),
    flour: new T.MeshStandardMaterial({ map: speckle('#d8d2c0', ['rgba(255,255,248,.6)', 'rgba(130,118,90,.25)'], 3000), roughness: 1 }),
  }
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
  for (const s of [-1, 1]) add(new T.BoxGeometry(wide + .02, .034, .055), m.timber, 0, .017, s * .1)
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
    // The heap in the top one: a bed of flour, a ring of dumplings and a few more on top.
    add(new T.CircleGeometry(radius * .86, 40).rotateX(-Math.PI / 2), m.flour, x, y + .058, z)
    const lay: T.BufferGeometry[] = []
    for (const [count, out, up] of [[11, .132, .06], [6, .065, .064], [1, 0, .07]]) for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + out * 9 + n
      lay.push(parcel.clone().applyMatrix4(new T.Matrix4().compose(
        new T.Vector3(x + Math.cos(a) * out + (r() - .5) * .008, y + up, z + Math.sin(a) * out + (r() - .5) * .008),
        new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .25, -a + Math.PI / 2 + (r() - .5) * .3, (r() - .5) * .2)),
        new T.Vector3(1, 1, 1))))
    }
    add(mergeGeometries(lay), m.dough, 0, 0, 0)
    if (n !== heights.length - 1) continue
    // A gauze drawn half off the tallest stack, hanging over its lip in folds.
    const cloth = new T.PlaneGeometry(.3, .4, 20, 28), p = cloth.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + .2
      // v runs from the middle of the basin (0) out over the lip at .2 and down.
      const over = Math.max(0, v - .2), flat = Math.min(v, .2), fold = Math.sin(u * 60 + v * 7) * .008 + Math.sin(u * 137) * .002
      const lift = y + .118 - .022 * Math.min(1, flat * 9) * (1 - flat * 5) + Math.sin(u * 40 + v * 50) * .004
      // Skewed, its sides drawn in as it falls and its hem uneven.
      const hem = over * (1 + 1.4 * u + .12 * Math.sin(u * 47))
      p.setXYZ(i, x + u * (1 - 1.9 * over) + v * .09 - .02 + Math.sin(v * 38) * .006, v < .2 ? Math.max(y + .1, lift) : y + .115 - hem * .93 + Math.abs(fold) * .3,
        z + .012 + flat + Math.min(over * 2, .022) + fold * 1.8 * Math.min(1, over * 9))
    }
    cloth.computeVertexNormals()
    add(cloth, m.gauze, 0, 0, 0)
  }
  return g
}
