import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../engine/objects'
import { canvasMap } from './canvas-map'

// Flat iron bar stock left out for years: old black paint, rust breaking through along both arrises, pits and
// orange blooms. The sheet is long and narrow, like the rails that carry it. Inferred weathering.
let made: T.MeshStandardMaterial | undefined
export function rustedFlat() {
  if (made) return made
  let bumpMap!: T.CanvasTexture
  const map = canvasMap(1024, 64, c => {
    bumpMap = canvasMap(1024, 64, b => {
      const r = random(6311)
      c.fillStyle = '#43302a'; c.fillRect(0, 0, 1024, 64)
      b.fillStyle = '#808080'; b.fillRect(0, 0, 1024, 64)
      const patch = (x: number, y: number, long: number, tall: number, tone: string, lift: string) => {
        const rim = Array.from({ length: 11 }, () => .55 + r() * .6)
        for (const [g, fill] of [[c, tone], [b, lift]] as const) {
          g.fillStyle = fill; g.beginPath()
          rim.forEach((far, k) => {
            const a = k / rim.length * Math.PI * 2
            g.lineTo(x + Math.cos(a) * long * far, y + Math.sin(a) * tall * far)
          })
          g.fill()
        }
      }
      // What is left of the paint, then the rust that has lifted it.
      for (let i = 0; i < 60; i++) patch(r() * 1024, 14 + r() * 36, 8 + r() ** 2 * 46, 4 + r() * 14, '#332e29', '#a0a0a0')
      for (let i = 0; i < 150; i++) patch(r() * 1024, r() < .7 ? (i % 2 ? 4 : 60) + (r() - .5) * 12 : r() * 64,
        3 + r() ** 2 * 22, 2 + r() * 7, ['#69402a', '#7d5035', '#533022'][i % 3], '#b4b4b4')
      for (let i = 0; i < 2600; i++) {
        const x = r() * 1024, y = r() * 64, size = .8 + r() ** 3 * 2.6, pit = r() < .6
        c.fillStyle = pit ? 'rgba(20,10,6,.55)' : 'rgba(164,112,76,.4)'; c.fillRect(x, y, size, size)
        b.fillStyle = pit ? '#303030' : '#d0d0d0'; b.fillRect(x, y, size, size)
      }
    })
  })
  bumpMap.colorSpace = T.NoColorSpace
  made = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.2, roughness: .82, metalness: .3 })
  return made
}

// Domed rivet heads in one geometry, facing +z from the plane z = 0, at the given [x, y] places.
export function rivetHeads(places: [number, number][]) {
  return mergeGeometries(places.map(([x, y]) => {
    const head = new T.SphereGeometry(.0058, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .55, 1).rotateX(Math.PI / 2)
    // Each head takes a small patch of the sheet; wrapped whole, it would pinch to a star at the crown.
    const uv = head.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, x * 1.3 + head.attributes.position.getX(i) * 2, .5 + head.attributes.position.getY(i) * 30)
    return head.translate(x, y, 0)
  }))!
}
