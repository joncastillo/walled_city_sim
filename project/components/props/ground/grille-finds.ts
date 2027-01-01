import type { Support } from './grille-folds'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { noise, wad } from './index'
import { slipper } from '../roof/slipper'
import { restOn } from './grille-fit'

// The things that can be named among the rubbish on a catching grille (P32): spread newspaper, film bags,
// broken foam packing, fruit peel and a lost sandal. Invented print, no real paper or brand.

function newsprint(seed: number) {
  return canvasMap(256, 192, c => {
    const r = random(seed)
    c.fillStyle = '#c9c3ae'; c.fillRect(0, 0, 256, 192)
    c.fillStyle = '#2a2823'; c.fillRect(10, 8, 150, 18)
    c.fillStyle = '#8e2a20'; c.fillRect(172, 8, 72, 18)
    for (let col = 0; col < 5; col++) for (let y = 34; y < 186; y += 5) { c.fillStyle = 'rgba(46,42,36,.7)'; c.fillRect(10 + col * 48, y, 30 + r() * 12, 2) }
    c.fillStyle = '#6c685e'; c.fillRect(58, 44, 92, 60)
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 192, far = 10 + r() * 40, soft = c.createRadialGradient(x, y, 0, x, y, far); soft.addColorStop(0, 'rgba(92,66,30,.45)'); soft.addColorStop(1, 'rgba(92,66,30,0)'); c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2) }
  })
}

// at(x, z) is the height of the sagging mesh; support() reserves a wire; claim() picks one
// that no other stiff thing has taken.
export function grilleFinds(area: number, seed: number, at: (x: number, z: number) => number, support: Support,
  claim: (length: number, across: number) => readonly [number, number, number] | null) {
  const g = new T.Group(), r = random(seed + 77)
  // Follow the actual strand under small pieces. Wider sheets bridge several wires.
  const put = (o: T.Object3D, radius: number, tip = 0, turn = r() * 6.3) => {
    const place = support(radius)
    if (!place) return
    const { a, b, x, z } = place
    const wire = (px: number) => a.y + (px - a.x) * (b.y - a.y) / (b.x - a.x)
    restOn(o, radius < .08 ? wire : at, x, z, turn, tip, 0, .0075)
    g.add(o)
  }
  const prints = [0, 1].map(i => new T.MeshStandardMaterial({ map: newsprint(seed + i), roughness: .85, side: T.DoubleSide, emissive: '#ffffff', emissiveMap: newsprint(seed + i), emissiveIntensity: .11 }))
  for (let i = 0; i < Math.round(area * 2); i++) {
    const w = .16 + r() * .14, geo = new T.PlaneGeometry(w, w * .72, 10, 8).rotateX(-Math.PI / 2), p = geo.attributes.position
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k)
      // Folded once and curled by the damp.
      p.setY(k, Math.abs(x) * .14 + Math.sin(x * 31 + i) * Math.sin(z * 27) * .012 + z * z * 1.4)
    }
    geo.computeVertexNormals()
    put(new T.Mesh(geo, prints[i % 2]), w * .62)
  }
  for (let i = 0; i < Math.round(area * 2); i++) {
    const clear = i % 3 !== 0
    const size = .045 + r() * .045
    put(wad(size, ['#e4e6e2', '#c24a3a', '#d9d8d0', '#5f86b0'][i % 4], seed * 3 + i, clear), size * 1.8)
  }
  // Broken foam packing, the palest thing up there.
  const foam = new T.MeshStandardMaterial({ color: '#cfccc0', roughness: .95, emissive: '#302f2b', flatShading: true })
  // Snapped pieces: a slab with its corners knocked off unevenly.
  const lumps = Array.from({ length: 4 }, (_, k) => {
    const geo = new T.BoxGeometry(2.6, .7 + k * .12, 1.7, 3, 2, 3), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .62 + .6 * noise(x * 2.3 + y * 3 + k * 7, z * 2.9 - y)
      p.setXYZ(i, x * n, y * n, z * n)
    }
    geo.computeVertexNormals()
    return geo
  })
  for (let i = 0; i < Math.round(area * 6); i++) {
    const s = .01 + r() ** 2 * .03, bit = new T.Mesh(lumps[i % 4].clone().scale(s, s, s), foam)
    put(bit, s * 2, r() - .5)
  }
  // Orange peel and rind, curled.
  const peel = new T.MeshStandardMaterial({ color: '#9c6226', roughness: .7, emissive: '#1e1004', side: T.DoubleSide })
  const rind = new T.SphereGeometry(.028, 10, 5, 0, Math.PI * 1.3, .2, 1)
  const curls: T.BufferGeometry[] = []
  for (let i = 0; i < Math.round(area * 4); i++) {
    const place = support(.03)
    if (!place) continue
    const { a, b, x, z } = place
    const curl = rind.clone().rotateX(Math.PI + r() * .4 - .2).rotateY(r() * 6)
    curl.computeBoundingBox()
    curls.push(curl.translate(x, (a.y + b.y) / 2 + .0075 - curl.boundingBox!.min.y, z))
  }
  if (curls.length) g.add(new T.Mesh(mergeGeometries(curls), peel))
  for (const [colour, side] of [['#40596a', 1], ['#6e4236', -1]] as const) {
    const place = claim(.28, .11)
    if (!place) continue
    // The sandal's length runs along its Z, a quarter turn from a claimed run.
    const sandal = slipper(colour, side), [x, z, turn] = place
    restOn(sandal, at, x, z, turn + Math.PI / 2, 0, 0, .014)
    g.add(sandal)
  }
  return g
}
