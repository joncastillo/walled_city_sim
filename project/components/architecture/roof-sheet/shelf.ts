import * as T from 'three'
import { box, rod, wire, type XYZ } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Twelve ridges of weathered zinc. The shade is painted in, so the corrugation still reads from below in a dim lane.
const finishes: T.Material[] = []
function zinc(kind: number) {
  return finishes[kind] ??= (() => {
    const r = random(131 + kind)
    const map = canvasMap(512, 512, c => {
      c.fillStyle = ['#8d938f', '#7f7a70', '#96a09c', '#8a7462'][kind]; c.fillRect(0, 0, 512, 512)
      // Spangle of the galvanising, then rust creeping from the laps and nail holes.
      for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(225,232,228,.14)' : 'rgba(30,34,32,.14)'; c.beginPath(); c.arc(r() * 512, r() * 512, 2 + r() * 8, 0, 6); c.fill() }
      for (let i = 0; i < 46; i++) {
        const x = r() * 512, y = i % 3 ? r() * 512 : (r() < .5 ? r() * 40 : 512 - r() * 40), R = 6 + r() * r() * 70
        const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(132,62,24,.95)'); g.addColorStop(.6, 'rgba(146,80,34,.55)'); g.addColorStop(1, 'rgba(150,90,40,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 1100; i++) { c.fillStyle = i % 4 ? 'rgba(70,32,12,.6)' : 'rgba(190,120,60,.5)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 4) }
      for (let k = 0; k < 12; k++) {
        const g = c.createLinearGradient(k * 512 / 12, 0, (k + 1) * 512 / 12, 0)
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.25, 'rgba(255,255,255,.2)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(.75, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        c.fillStyle = g; c.fillRect(k * 512 / 12, 0, 512 / 12 + 1, 512)
      }
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.x = .9 / .912
    return new T.MeshStandardMaterial({ map, bumpMap: map, roughness: .55, metalness: .25, side: T.DoubleSide,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
  })()
}

// A rag, sacking or a strip of torn film that has slid half off the sheet and hangs over its edge.
function draped(sheet: T.Mesh, at: T.Vector3Tuple, side: number, wide: number, drop: number, tone: string) {
  const geometry = new T.PlaneGeometry(.09 + drop, wide, 12, 6).rotateX(-Math.PI / 2)
  const p = geometry.attributes.position, over = (.09 + drop) / 2 - .06
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) + over, z = p.getZ(i), fold = Math.sin(z / wide * 14 + s * 9)
    const out = Math.min(s, 0) + Math.min(Math.max(s, 0), .02), down = Math.max(s - .02, 0)
    p.setXYZ(i, side * (out + .012 * fold * Math.min(1, down * 9)), .018 - down + .006 * fold, z * (1 - down * .9))
  }
  geometry.computeVertexNormals()
  const made = new T.Mesh(geometry, new T.MeshStandardMaterial({ color: tone, roughness: .92, side: T.DoubleSide, emissive: tone, emissiveIntensity: .05 }))
  made.position.set(...at)
  sheet.add(made)
}

// What holds a scrap sheet used as a cable shelf: two angle irons under it, fixed through the ridges, and the
// sheet's own long edges hemmed. Parts are children of the sheet, so they sag and tilt with it.
export function carry(sheet: T.Mesh, width: number, length: number) {
  const at = sheet.geometry.attributes.position, uv = sheet.geometry.attributes.uv
  const iron = aged('#6b5b4a'), head = aged('#8d877a')
  const pick = random(Math.round(length * 977))
  sheet.material = zinc(Math.floor(pick() * 4))
  for (const end of [-1, 1]) {
    const z = end * length * .34
    let low = 0
    for (let i = 0; i < at.count; i++) if (Math.abs(at.getZ(i) - z) < length / 20 && Math.abs(at.getX(i)) < width * .42) low = Math.min(low, at.getY(i))
    box(sheet, [0, low - .006, z], [width + .09, .006, .038], iron)
    box(sheet, [0, low - .022, z + end * .016], [width + .09, .032, .006], iron)
    for (const x of [-.36, -.12, .12, .36]) {
      rod(sheet, [x * width, low - .018, z - end * .004], [x * width, low - .008, z - end * .004], .0055, head, 6)
      rod(sheet, [x * width, low - .011, z - end * .004], [x * width, low - .009, z - end * .004], .012, iron, 10)
    }
  }
  for (const side of [-1, 1]) {
    const edge: XYZ[] = []
    for (let i = 0; i < at.count; i++) if (Math.abs(uv.getX(i) - side * width / 1.8) < 1e-4) edge.push([at.getX(i), at.getY(i), at.getZ(i)])
    edge.sort((a, b) => a[2] - b[2])
    if (edge.length > 2) wire(sheet, edge.filter((_, i) => i % 2 === 0 || i === edge.length - 1), .0065, iron)
    if (edge.length > 2 && pick() < .8) {
      const on = edge[2 + Math.floor(pick() * (edge.length - 4))]
      draped(sheet, on, side, .1 + pick() * .16, .09 + pick() * .2, ['#8a4a3a', '#4d6a86', '#9a9274', '#5f6b52', '#b4ab98'][Math.floor(pick() * 5)])
    }
  }
}
