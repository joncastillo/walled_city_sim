import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { canvasMap } from '../../../../../materials/canvas-map'
import { approachLots, centerAt } from './plan'

// Where the traced walls stand either side of the walk at one depth, at most 2.5 m from its middle.
function wallsAt(z: number) {
  const middle = centerAt(z)
  let west = middle - 2.5, east = middle + 2.5
  for (const { ring } of approachLots) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    if ((a.z > z) === (b.z > z)) continue
    const x = a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)
    if (x < middle) west = Math.max(west, x)
    else east = Math.min(east, x)
  }
  return [west, east]
}

// A torn strip thrown over the angle: a short tail behind, over the top flange and down the front,
// gathering into folds as it falls, with a frayed hem. Origin on the bar's axis.
function drapedRag(wide: number, drop: number, seed: number) {
  const back = .07, over = .058, long = back + over + drop
  const cloth = new T.PlaneGeometry(1, 1, 10, 24), at = cloth.attributes.position
  for (let v = 0; v < at.count; v++) {
    const across = at.getX(v), s = (.5 - at.getY(v)) * long, front = s - back - over
    const fall = Math.max(0, front) / drop
    let y = .011, depth = -.031 + (s - back)
    if (s < back) { y = .011 - (back - s); depth = -.031 }
    if (front > 0) { y = .011 - front; depth = .027 + .006 * fall }
    const fold = (.003 + .011 * fall) * Math.sin(across * 17 + seed + fall * 2)
    const fray = at.getY(v) < -.49 ? .016 * Math.sin(across * 41 + seed) * Math.sin(across * 13) : 0
    at.setXYZ(v, across * wide * (1 - .22 * Math.sin(Math.min(1, fall) * 2.4)), y + fray, depth + (front > 0 ? fold : 0))
  }
  cloth.computeVertexNormals()
  return cloth
}

const cloths: T.Material[] = []
function ragCloth(n: number) {
  return cloths[n] ??= (() => {
    const r = random(83 + n)
    const map = canvasMap(128, 256, c => {
      c.fillStyle = ['#8b8578', '#8d5546', '#5b6a78'][n]
      c.fillRect(0, 0, 128, 256)
      // Weave, then grime soaked up from the hem.
      for (let x = 0; x < 128; x += 3) { c.fillStyle = x % 2 ? '#00000022' : '#ffffff18'; c.fillRect(x, 0, 1, 256) }
      for (let y = 0; y < 256; y += 3) { c.fillStyle = y % 2 ? '#00000022' : '#ffffff14'; c.fillRect(0, y, 128, 1) }
      for (let i = 0; i < 90; i++) {
        c.fillStyle = 'rgba(35,28,18,' + r() * .22 + ')'
        c.beginPath()
        c.ellipse(r() * 128, 256 - r() * r() * 256, 3 + r() * 18, 3 + r() * 26, 0, 0, 6.3)
        c.fill()
      }
    })
    return new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  })()
}

// A steel angle strutting the two sides apart, on bolted plates, with the odd lashing and rag.
export function crossbar(z: number, seed: number) {
  const g = new T.Group(), r = random(4111 + seed * 17)
  const [west, east] = wallsAt(z), span = east - west, mid = (west + east) / 2
  const steel = aged('#6a5846'), rust = aged('#7c4a30'), y = 2.73
  box(g, [mid, y, z], [span, .008, .05], steel)
  box(g, [mid, y - .021, z + .0205], [span - .004, .046, .008], steel)
  for (const [x, inward] of [[west, 1], [east, -1]]) {
    box(g, [x + inward * .006, y - .015, z], [.012, .14, .13], rust)
    for (const dy of [-.062, .032]) for (const dz of [-.043, .043])
      rod(g, [x + inward * .012, y + dy, z + dz], [x + inward * .024, y + dy, z + dz], .009, steel, 6)
    rod(g, [x + inward * .012, y - .08, z], [x + inward * .2, y - .024, z], .009, steel, 6)
  }
  for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
    const x = mid + (r() - .5) * span * .7
    for (let k = 0; k < 4; k++) wire(g, [[x + k * .007, y + .012, z - .027], [x + k * .007 + .004, y + .014, z + .029], [x + k * .007, y - .05, z + .028]], .0028, '#3b332a')
    const drop = .1 + r() * .24, wide = .05 + r() * .09
    const rag = new T.Mesh(drapedRag(wide, drop, seed + i), ragCloth(Math.floor(r() * 3)))
    rag.position.set(x, y, z)
    g.add(rag)
  }
  return g
}
