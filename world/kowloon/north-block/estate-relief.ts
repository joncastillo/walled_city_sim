import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { onceLoaded, paintedMap } from '../../../materials/painted'
import { merge, slab } from './farside'

// Depth for the estate podium: piers, sills and hoods round the set-back bays, washing poles, and the gable at the
// east end. All merged, so the road bend can turn it with the painted faces behind.
const low = tier === 'low'

/** Lay the concrete picture's grain and stains over a painted face once it arrives. Metres per canvas width. */
export function concreteGrain(map: T.CanvasTexture, repeats: number) {
  onceLoaded('estateconcrete', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!, w = canvas.width / repeats
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'multiply'
    c.globalAlpha = .8
    for (let i = 0; i < repeats; i++) c.drawImage(image, i * w, 0, w, canvas.height)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    map.needsUpdate = true
  })
  return map
}

export const concrete = (color: string) => new T.MeshLambertMaterial({ map: paintedMap('estateconcrete', 'color'), color, emissive: '#ffe6c0', emissiveIntensity: .03 })

export function estateRelief(west: number, east: number, step: number, front: number) {
  const g = new T.Group(), r = random(1987)
  const pale: T.BufferGeometry[] = [], shade: T.BufferGeometry[] = [], iron: T.BufferGeometry[] = [], cloth: T.BufferGeometry[][] = [[], [], []], green: T.BufferGeometry[] = []
  // A block standing on the face: from x0 to x1, out from the wall by d.
  const out = (list: T.BufferGeometry[], x0: number, x1: number, y0: number, y1: number, d: number) => list.push(slab(x0, x1, y0, y1, front - .02, front + d, 3, 3))
  for (let x = west; x <= east + .1; x += 4) {
    out(pale, x - .2, x + .2, 0, 3.2, .17)
    out(shade, x - .24, x + .24, 0, .28, .21)
    out(pale, x - .26, x + .26, 3.3, x >= step ? 9 : 6.18, .2)
  }
  for (let x = west; x < east - 1; x += 4) {
    for (const base of x >= step ? [3.3, 6.2] : [3.3]) {
      const sill = base + 1.2, head = base + 2.56
      out(pale, x + .34, x + 3.66, sill - .09, sill, .2)
      out(shade, x + .4, x + 3.6, sill - .14, sill - .09, .1)
      out(pale, x + .3, x + 3.7, head, head + .09, .34)
      // Window posts set back inside the bay.
      for (const u of [1.3, 2.0, 2.7]) out(iron, x + u - .025, x + u + .025, sill, head - .04, .05)
      if (low) continue
      if (r() < .55) {
        // Poles pushed out from brackets, with the washing hung across them.
        const y = sill - .16 - r() * .1
        for (const u of [.94, 3]) iron.push(slab(x + u - .015, x + u + .015, y - .015, y + .015, front, front + .72, 1, 1))
        iron.push(slab(x + .8, x + 3.14, y + .01, y + .035, front + .66, front + .685, 1, 1))
        for (let u = .98; u < 2.8; u += .22 + r() * .3) {
          const w = .18 + r() * .26, h = .28 + r() * .42
          const piece = new T.PlaneGeometry(w, h, 3, 2), p = piece.attributes.position
          for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 30 + u * 9) * .025)
          piece.computeVertexNormals()
          cloth[Math.floor(r() * 3)].push(piece.translate(x + u + w / 2, y + .02 - h / 2, front + .7 + r() * .02))
          u += w
        }
      }
      // Rain has run down from the sill, and some households keep pots on it.
      for (let i = 0; i < 2; i++) { const u = .5 + ((x * 7 + base * 3 + i * 5) % 13) / 13 * 2.8; out(shade, x + u, x + u + .05 + i * .03, sill - .5 - i * .22, sill - .14, .006) }
      if ((Math.round(x / 4) + Math.round(base)) % 2) for (let i = 0; i < 3; i++) {
        const u = x + .55 + i * .24
        iron.push(new T.CylinderGeometry(.085, .065, .13, 10).translate(u, sill + .065, front + .11))
        green.push(new T.IcosahedronGeometry(.085 + i % 2 * .03, 0).translate(u, sill + .2, front + .11))
      }
      if (r() < .22) { const u = .45 + r() * 2.5; out(pale, x + u, x + u + .55, sill, sill + .36, .34); out(iron, x + u + .06, x + u + .49, sill + .05, sill + .31, .355) }
    }
    // A rainwater pipe down every fourth pier.
    if (Math.round((x - west) / 4) % 4 === 1) {
      const top = x >= step ? 9 : 6.2
      iron.push(new T.CylinderGeometry(.055, .055, top, 8).translate(x + .34, top / 2, front + .09))
      for (let y = .5; y < top; y += 1.45) out(iron, x + .24, x + .44, y, y + .05, .16)
    }
  }
  // The east gable: floor bands, a column of small louvred windows each side of the stair, and two down pipes.
  const side = (list: T.BufferGeometry[], z0: number, z1: number, y0: number, y1: number, d: number) => list.push(slab(east, east + d, y0, y1, front - z1, front - z0, 3, 3))
  for (const y of [3.2, 6.2, 9]) side(pale, 0, 9.02, y, y + .14, .2)
  side(shade, 0, 9.02, 0, .5, .09)
  for (const y of [1.3, 4.2, 7.1]) for (const z of [1.4, 4.2, 7]) {
    side(pale, z - .08, z + 1.08, y - .12, y - .04, .26)
    side(pale, z - .08, z + 1.08, y + 1.0, y + 1.08, .3)
    side(iron, z, z + 1, y - .04, y + 1, .08)
    for (let k = 0; k < 7; k++) side(shade, z + .04, z + .96, y + .03 + k * .135, y + .09 + k * .135, .12)
  }
  for (const z of [.5, 6.3]) iron.push(new T.CylinderGeometry(.06, .06, 9.4, 8).translate(east + .14, 4.7, front - z))
  const add = (list: T.BufferGeometry[], m: T.Material) => { if (list.length) g.add(new T.Mesh(merge(list), m)) }
  add(pale, concrete('#e2ddcb'))
  add(shade, concrete('#8e8a7c'))
  add(iron, new T.MeshLambertMaterial({ color: '#4a4c46' }))
  add(green, new T.MeshLambertMaterial({ color: '#3f5c33', flatShading: true }))
  const creases = paintedMap('wornenamel', 'color')
  cloth.forEach((list, i) => add(list, new T.MeshLambertMaterial({ map: creases, color: ['#e2ddd0', '#9a4a40', '#46607e'][i], side: T.DoubleSide })))
  return g
}
