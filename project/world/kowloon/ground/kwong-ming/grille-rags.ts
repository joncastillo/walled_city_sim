import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Rags and torn wrappings knotted along a head rail and left to rot.

// Coarse woven cloth, pale so that each material can tint it. What is not drawn is cut away: frayed sides, a torn
// foot with loose threads and a few holes. The top of the sheet is the knotted end.
function ragSheet(seed: number) {
  return canvasMap(128, 512, c => {
    const r = random(seed)
    const edge = Array.from({ length: 17 }, () => r())
    // The torn foot: each narrow column stops at its own length, in a few broad bites.
    for (let x = 6; x < 122; x += 2) {
      const at = x / 128 * 16, k = Math.floor(at), bite = edge[k] + (edge[k + 1] - edge[k]) * (at - k)
      c.fillStyle = '#c9c4bd'
      c.fillRect(x + (r() - .5) * 2, 0, 2.6, 300 + bite * 180 + r() * 9)
      if (r() < .09) c.fillRect(x, 280, 1.2, 130 + r() * 100)
    }
    // Stains, weft and warp only where there is cloth.
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 46; i++) {
      const x = r() * 128, y = r() * 512, R = 6 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(58,42,30,.5)' : 'rgba(244,238,226,.3)'); g.addColorStop(1, 'rgba(90,70,56,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let y = 0; y < 512; y += 4) { c.fillStyle = 'rgba(34,26,22,' + (.14 + r() * .22) + ')'; c.fillRect(0, y, 128, 1.6) }
    for (let x = 0; x < 128; x += 4) { c.fillStyle = 'rgba(34,26,22,' + (.1 + r() * .2) + ')'; c.fillRect(x, 0, 1.4, 512) }
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 7; i++) {
      const x = 16 + r() * 96, y = 120 + r() * 300
      c.beginPath(); c.ellipse(x, y, 1.5 + r() * r() * 9, 3 + r() * r() * 22, r() - .5, 0, Math.PI * 2); c.fill()
    }
  })
}

// Hangs from its top edge at the origin: pinched at the knot, opening into two or three soft folds. It only ever
// swells forward of z = 0, by no more than `deep`.
function hanging(wide: number, long: number, deep: number, r: () => number) {
  const g = new T.PlaneGeometry(wide, long, 12, 20), p = g.attributes.position
  const phase = r() * 6, folds = 1.5 + r() * 1.5, swing = (r() - .5) * .012
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / wide, v = .5 - p.getY(i) / long
    const open = .3 + .7 * T.MathUtils.smoothstep(v, 0, .4) - .12 * v * v
    const fold = .5 + .5 * Math.sin((u * folds + v * .35) * Math.PI * 2 + phase)
    p.setXYZ(i, p.getX(i) * open + swing * v * v + Math.sin(v * 7 + phase) * wide * .05 * v, -v * long, fold * deep * (.35 + .65 * Math.sin(Math.min(1, v * 1.5) * Math.PI / 2)))
  }
  g.computeVertexNormals()
  return g
}

/** `from` and `to` bound the ties along the rail, `top` is their height and `back` the nearest the cloth may come. */
export function grilleRags(o: T.Object3D, seed: number, from: number, to: number, top: number, back: number) {
  const r = random(seed), sheets = [ragSheet(seed + 1), ragSheet(seed + 2), ragSheet(seed + 3)]
  const cloths = ['#b8b0a8', '#6c465e', '#9c9490', '#4a4052', '#8a766a'].map((color, i) => new T.MeshStandardMaterial({
    map: sheets[i % 3], color, roughness: 1, side: T.DoubleSide, alphaTest: .5, emissive: color, emissiveMap: sheets[i % 3], emissiveIntensity: .07 }))
  const knots = cloths.map(cloth => { const knot = cloth.clone(); knot.alphaTest = 0; knot.map = knot.emissiveMap = null; knot.color.multiplyScalar(.6); knot.emissive.copy(knot.color); return knot })
  const count = 13, pitch = (to - from) / (count - 1)
  for (let i = 0; i < count; i++) {
    // Three layers, each deeper than a fold, so neighbours overlap without crossing.
    const z = back + (i % 3) * .0058, x = from + i * pitch + (r() - .5) * .024, y = top - r() * .028
    const rag = new T.Mesh(hanging(.028 + r() * .028, .07 + r() * r() * .24, .0052, r), cloths[i % 5])
    rag.position.set(x, y, z)
    o.add(rag)
    // The knot: a short length twisted over on itself, its two loose ends showing above.
    // No two are tied alike: fatter or flatter, turned over twice or three times.
    const size = .008 + r() * .006
    const knot = new T.Mesh(new T.TorusKnotGeometry(size * .5, size * .46, 40, 7, 2, i % 2 ? 3 : 1), knots[i % 5])
    knot.position.set(x, y, z); knot.scale.set(1 + r() * .4, .65 + r() * .35, .55); knot.rotation.z = (r() - .5) * 2.4
    o.add(knot)
    for (const s of [-1, 1]) {
      if (r() < .4) continue
      const end = new T.Mesh(hanging(.012 + r() * .008, .024 + r() * .022, .002, r), cloths[i % 5])
      end.position.set(x + s * size * .6, y, z + .0006)
      end.rotation.z = s * (1.9 + r() * .7)
      o.add(end)
    }
  }
}
