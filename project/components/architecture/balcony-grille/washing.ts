import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

export type Garment = [kind: 'shirt' | 'trousers' | 'towel', x: number, top: number, z: number, width: number, drop: number, colour: string]

// Washing that reads as clothes: shirts on wire hangers, trousers pegged by the waist and towels over a pole.
// Cage units, hung from (x, top). Depth folds are deep because a location may press the cage flat.
export function washing(o: T.Object3D, list: Garment[], seed = 91) {
  const r = random(seed)
  const cloths = new Map<string, T.Material>()
  const cloth = (colour: string) => cloths.get(colour) ?? cloths.set(colour, new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide,
    emissive: colour, emissiveIntensity: .06, map: canvasMap(256, 256, c => {
      c.fillStyle = colour; c.fillRect(0, 0, 256, 256)
      for (let y = 0; y < 256; y += 3) { c.fillStyle = y % 6 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.08)'; c.fillRect(0, y, 256, 1) }
      for (let x = 0; x < 256; x += 4) { c.fillStyle = 'rgba(0,0,0,.05)'; c.fillRect(x, 0, 1, 256) }
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(70,52,30,.09)'; c.beginPath(); c.arc(r() * 256, r() * 256, 3 + r() * r() * 26, 0, 7); c.fill() }
      // Stitched seams and hems.
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.setLineDash([5, 3])
      for (const at of [9, 16, 240, 247]) { c.beginPath(); c.moveTo(0, at); c.lineTo(256, at); c.moveTo(at, 0); c.lineTo(at, 256); c.stroke() }
    }) })).get(colour)!
  // A panel between a left and a right edge, both given by how far down it is (0..1).
  const panel = (material: T.Material, z: number, from: number, drop: number, edge: (t: number) => [number, number], phase: number, waves = 2.5) => {
    const g = new T.PlaneGeometry(1, 1, 12, 16), p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i), t = 1 - uv.getY(i), [a, b] = edge(t)
      const fold = Math.sin(u * Math.PI * 2 * waves + phase + t * 1.7) * (.04 + .12 * t)
      p.setXYZ(i, a + (b - a) * u + .02 * Math.sin(t * 9 + phase), from - drop * t - .018 * Math.sin(u * 11 + phase) * t, z + fold)
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, material)
    m.name = 'washing'
    o.add(m)
  }
  const line = (a: [number, number, number], b: [number, number, number], radius: number, colour: string) => {
    const part = rod(o, a, b, radius, colour, 6)
    part.name = 'washing'
  }
  for (const [kind, x, top, z, w, h, colour] of list) {
    const material = cloth(colour), phase = r() * 6.3, half = w / 2
    if (kind === 'shirt') {
      // Wire hanger on a short pole: hook, then a shoulder bar each way.
      line([x - half - .12, top + .16, z], [x + half + .12, top + .16, z], .018, '#7a6444')
      line([x, top + .14, z], [x, top + .03, z], .008, '#8b877a')
      line([x - .04, top + .15, z], [x, top + .14, z], .008, '#8b877a')
      for (const s of [-1, 1]) line([x, top + .03, z], [x + s * half * .8, top - .08, z], .009, '#8b877a')
      panel(material, z, top, h, t => {
        const reach = half * (t < .16 ? .24 + .66 * Math.sqrt(t / .16) : t < .4 ? .9 - .9 * (t - .16) : .684 + .16 * (t - .4))
        return [x - reach, x + reach]
      }, phase)
      for (const s of [-1, 1]) panel(material, z + .03, top - .07, h * .72, t => {
        const out = x + s * (half * .78 + half * .5 * Math.min(1, t * 2.2)), wide = .17 - .08 * t
        return [out - wide / 2, out + wide / 2]
      }, phase + s, 1)
    } else if (kind === 'trousers') {
      line([x - half - .12, top + .05, z + .14], [x + half + .12, top + .05, z + .14], .018, '#7a6444')
      panel(material, z, top, h * .3, t => [x - half * (.85 + .15 * t), x + half * (.85 + .15 * t)], phase, 2)
      for (const s of [-1, 1]) panel(material, z + s * .012, top - h * .29, h * .71, t => {
        const mid = x + s * half * (.5 + .12 * t), wide = half * (.98 - .34 * t)
        return [mid - wide / 2, mid + wide / 2]
      }, phase + s * 2, 1)
      for (const s of [-1, 1]) line([x + s * half * .6, top - .05, z + .14], [x + s * half * .6, top + .09, z + .14], .022, '#b08a52')
    } else {
      line([x - half - .08, top, z], [x + half + .08, top, z], .024, '#7a6444')
      panel(material, z + .06, top + .03, h, () => [x - half, x + half], phase, 1.7)
      panel(material, z - .07, top + .03, h * .6, () => [x - half, x + half], phase + 2, 1.7)
    }
  }
}
