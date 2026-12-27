import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lump, stone } from './index'
import { stoneNosing } from './nosing'
import { laidMosaic, mosaicBed } from './laid-mosaic'

// The foot of a stair in a doorway, not part of the road (P22): a raised mosaic landing with a grooved
// stone nosing toward the lane, a dark sill, and the next mosaic tread behind. Origin on the floor at the
// middle of the front edge; the stair climbs toward +X and its width runs along Z.
// Pass full = false for the landing alone, without the sill and the tread above it.
// 'laid' sets the tiles one by one in relief, worn, cracked and mended (laid-mosaic.ts).
export function stairLanding(wide = 1.05, deep = .34, rise = .09, full = true, laid = false) {
  const g = new T.Group()
  const mosaic = (cols: number, rows: number, nosing: number, seed: number) => {
    const w = nosing + cols * 24, h = rows * 24
    return canvasMap(w, h, c => {
      const r = random(seed), tones = ['#b9b4a0', '#a3a595', '#c4bca4', '#86918d', '#9d886c', '#66788c', '#4a2420', '#2b3236']
      c.fillStyle = '#57523f'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        c.fillStyle = tones[Math.floor(r() * (r() < .84 ? 5 : 8))]
        c.fillRect(nosing + x * 24 + 2 + r(), y * 24 + 2 + r(), 20, 20)
      }
      if (nosing) {
        c.fillStyle = '#98958a'; c.fillRect(0, 0, nosing, h)
        for (const x of [8, 24, 40]) { c.fillStyle = '#2a2924'; c.fillRect(x, 0, 6, h); c.fillStyle = '#c6c3b6'; c.fillRect(x + 6, 0, 2, h) }
      }
      for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, far = 14 + r() * 46, soft = c.createRadialGradient(x, y, 0, x, y, far); soft.addColorStop(0, 'rgba(22,18,10,.55)'); soft.addColorStop(1, 'rgba(22,18,10,0)'); c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2) }
      for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(30,24,12,${.1 + r() * .35})`; c.beginPath(); c.arc(r() * w, r() * h, .5 + r() * r() * 9, 0, 7); c.fill() }
    })
  }
  const tiled = (face: T.Texture) => new T.MeshStandardMaterial({ map: face, color: '#e6e4d8', bumpMap: face, bumpScale: 1.5, roughness: .24, metalness: .08 })
  const body = stone('#55503f', .34, 31), rows = Math.round(wide / .032)
  // The laid landing keeps the same two meshes, which the floor's light bake counts; its top shows the mortar bed.
  const bed = (d: number, seed: number) => ({ deep: d, wide, seed, front: .06, back: .033 })
  const tread = (x: number, y: number, d: number, nosing: number, seed: number) => {
    box(g, [x + d / 2, y / 2 - .005, 0], [d, y, wide], body)
    const cols = Math.round((d - (nosing ? .06 : 0)) / .032)
    const face = laid && nosing ? canvasMap(nosing + cols * 24, rows * 24, c => mosaicBed(c, nosing + cols * 24, rows * 24, bed(d, seed))) : mosaic(cols, rows, nosing, seed)
    const material = tiled(face)
    if (laid && nosing) material.roughness = .7
    const top = new T.Mesh(new T.PlaneGeometry(d, wide), material)
    top.rotation.x = -Math.PI / 2; top.position.set(x + d / 2, y + .001, 0)
    g.add(top)
    if (!laid || !nosing) return
    const tiles = laidMosaic(bed(d, seed))
    tiles.position.set(x + d / 2, y + .001, 0)
    g.add(tiles)
  }
  tread(0, rise, deep, 56, 211)
  // The nosing faces the lane, -X.
  // Feet grind the ribs down where they also dull the tiles.
  const edge = stoneNosing(wide, 57, undefined, laid ? wide * .05 : undefined)
  edge.rotation.y = -Math.PI / 2
  edge.position.set(.002, rise + .002, 0)
  // Old stone at a street door, greyed by wet shoes.
  if (laid) edge.traverse(o => { if (o instanceof T.Mesh) o.material.color.set('#b7b09e') })
  g.add(edge)
  if (laid) {
    // Grit and crumbs swept into the back and the two ends.
    const r = random(83), crumbs: T.BufferGeometry[] = [], dirt = new T.MeshStandardMaterial({ color: '#4a4334', roughness: .75 })
    for (let i = 0; i < 220; i++) {
      const s = .0015 + r() ** 3 * .008, end = i % 3, bit = lump(s, s * .7, s, 900 + i % 40, dirt)
      // Kept a grain's width off the walls at the two ends.
      bit.position.set(end ? .07 + r() * (deep - .11) : deep - .038 - r() ** 2 * .06, rise + .0035, end ? (end === 1 ? 1 : -1) * (wide / 2 - .012 - r() ** 2 * .08) : (r() - .5) * (wide - .025))
      bit.updateMatrix()
      crumbs.push(bit.geometry.applyMatrix4(bit.matrix))
    }
    const grit = new T.Mesh(mergeGeometries(crumbs), dirt)
    grit.userData.excludeFromBake = true
    g.add(grit)
  }
  if (!full) return g
  // The sill, worn round, and the tread above it.
  box(g, [deep + .06, rise + .035, 0], [.12, .08, wide + .06], stone('#4c4738', .3, 33))
  rod(g, [deep + .004, rise + .07, wide / 2], [deep + .004, rise + .07, -wide / 2], .016, body, 8)
  tread(deep + .12, rise + .17, .24, 0, 97)
  return g
}
