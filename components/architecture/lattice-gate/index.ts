import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Old paint on forged bar: scale, rust blooms that eat through it and a few edges rubbed bright. The bar's own
// colour tints it.
export function barRust(seed = 5) {
  return canvasMap(64, 512, c => {
    const q = random(seed)
    c.fillStyle = '#d6d2ca'; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 70; i++) { const x = q() * 64, y = q() * 512, R = 4 + q() * q() * 34, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(196,96,40,.85)' : 'rgba(30,24,20,.6)'); g.addColorStop(1, 'rgba(150,100,60,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 900; i++) { c.fillStyle = ['rgba(40,20,8,.65)', 'rgba(255,255,250,.6)', 'rgba(168,84,34,.6)'][i % 3]; c.fillRect(q() * 64, q() * 512, 1 + q() * 3, 1 + q() * q() * 9) }
  })
}

// A leaf of a folding lattice gate: uprights set in pairs, pinched by small crossed ties, under a flat iron
// frame (P40). It faces +z, stands on y = 0 with its left edge at x = 0. `lashes` adds repairs of twisted wire,
// wound round the uprights themselves at uneven heights.
export type LatticeLeaf = { width?: number, height?: number, rise?: number, pairs?: number, frame?: boolean, seed?: number, lashes?: number }

export function latticeLeaf(o: T.Object3D, { width = 1, height = 1.5, rise = 0, pairs = 7, frame = true, seed = 5, lashes = 0 }: LatticeLeaf = {}) {
  const r = random(seed)
  const scale = barRust(seed)
  const metal = (color: string, rough = .45) => new T.MeshStandardMaterial({ color, map: scale, bumpMap: scale, bumpScale: 1.4, roughness: rough, metalness: .15 })
  const iron = [metal('#4a4944'), metal('#6a685f'), metal('#8a867c', .38)], tie = metal('#8a867b', .35), dark = metal('#35332f', .6)
  const bar = (a: [number, number, number], b: [number, number, number], thick: number, finish: T.Material, deep = thick) => {
    const d = new T.Vector3(...b).sub(new T.Vector3(...a))
    const m = new T.Mesh(new T.BoxGeometry(thick, d.length(), deep), finish)
    m.position.set(...a).addScaledVector(d, .5)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    o.add(m)
  }
  const top = (x: number) => height + rise * x / width, pitch = width / pairs
  // Where each upright runs, as its bends from the foot up.
  const uprights: [number, number][][] = []
  for (let i = 0; i < pairs; i++) {
    const x = (i + .5) * pitch, gap = pitch * .2
    // A plain rod stands between the pairs.
    if (i) bar([x - pitch / 2, 0, -.008], [x - pitch / 2, top(x - pitch / 2), -.008], .014, iron[0])
    // Each pair bows in at the ties and out between them.
    for (const s of [-1, 1]) {
      let y = 0, at = x + s * gap, k = 0
      const bends: [number, number][] = [[at, 0]]
      uprights.push(bends)
      while (y < top(x) - .02) {
        const next = Math.min(top(x), y + .17), to = x + s * gap * (k % 2 ? 1.08 : .82) + (r() - .5) * .006
        bar([at, y, 0], [to, next, 0], .017, iron[(i + (s > 0 ? 1 : 0)) % 3], .022)
        // the worn front edge catches the light in places
        if (r() < .4) bar([at - s * .004, y, .012], [to - s * .004, next, .012], .0035, tie)
        y = next; at = to; k++
        bends.push([at, y])
      }
    }
    for (let level = .17 + (i % 2) * .17; level < top(x) - .1; level += .34) {
      // Years of dragging have walked the ties out of line, and here and there one has lost an arm.
      const y = level + (r() - .5) * .05, lean = (r() - .5) * .012, lost = r() < .14 ? (r() < .5 ? -1 : 1) : 0
      for (const s of [-1, 1]) {
        if (s === lost) continue
        // The second strap lies on top of the first.
        const z = .016 + (s > 0 ? .0075 : 0)
        bar([x - gap * 1.25, y - .032 * s + lean, z], [x + gap * 1.25, y + .032 * s + lean, z], .012, r() < .45 ? tie : iron[1], .007)
      }
      const rivet = new T.Mesh(new T.SphereGeometry(.009, 8, 6), tie)
      rivet.position.set(x, y + lean, .027)
      o.add(rivet)
    }
  }
  if (lashes) lash(o, uprights, lashes, seed)
  if (!frame) return
  for (const x of [0, width]) bar([x, 0, .01], [x, top(x), .01], .045, dark, .04)
  bar([-.03, top(0), .03], [width + .03, top(width), .03], .085, dark, .05)
  bar([-.03, top(0) + .03, .058], [width + .03, top(width) + .03, .058], .012, iron[1], .008)
  bar([0, .05, .02], [width, .05, .02], .05, dark, .03)
}

// Repairs in soft iron wire: a few uneven turns round one upright, or both of a pair drawn together, the ends
// twisted and left sticking out.
function lash(o: T.Object3D, uprights: [number, number][][], count: number, seed: number) {
  const r = random(seed * 53 + 1), skin = barRust(seed + 2)
  const wires = ['#8d877b', '#76543c', '#55514a'].map(color => new T.MeshStandardMaterial({ color, map: skin, roughness: .42, metalness: .55 }))
  const across = (bends: [number, number][], y: number) => {
    const i = Math.max(1, bends.findIndex(b => b[1] >= y)), [ax, ay] = bends[i - 1], [bx, by] = bends[i] ?? bends[i - 1]
    return by === ay ? ax : ax + (bx - ax) * (y - ay) / (by - ay)
  }
  const run = (points: T.Vector3[], radius: number, finish: T.Material) =>
    o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 2, radius, 5), finish))
  for (let n = 0; n < count; n++) {
    // Spread over the leaf without falling into rows.
    const i = Math.floor(r() * uprights.length), both = r() < .4, first = both ? i - i % 2 : i
    const bends = uprights[first], top = bends[bends.length - 1][1]
    let y = .1 + (((n * .618 + r() * .25) % 1) * (top - .25))
    // Clear of the crossed ties, which stand every .34 and half a step apart from pair to pair.
    const off = ((y - .17 - (Math.floor(first / 2) % 2) * .17) % .34 + .34) % .34
    if (off < .07) y += .07 - off
    else if (off > .27) y -= off - .27
    const turns = 2 + Math.floor(r() * 3), finish = wires[Math.floor(r() * 3)], tilt = (r() - .5) * .03
    const left = across(bends, y), right = both ? across(uprights[first + 1], y) : left
    const mid = (left + right) / 2, wide = (right - left) / 2 + .0112
    const points = Array.from({ length: turns * 10 + 1 }, (_, k) => {
      const a = k / 10 * Math.PI * 2
      // A flattened loop that hugs the flats of the bar.
      const c = Math.cos(a), s = Math.sin(a)
      return new T.Vector3(mid + wide * Math.sign(c) * Math.abs(c) ** .5, y + k * .0007 + tilt * c, .0155 * Math.sign(s) * Math.abs(s) ** .5)
    })
    run(points, .0019, finish)
    const end = points[points.length - 1], out = r() < .5 ? -1 : 1
    const tail = new T.Vector3(end.x, end.y, .0175)
    run([end, tail, tail.clone().add(new T.Vector3(out * .008, -.012 - r() * .012, .006)), tail.clone().add(new T.Vector3(out * (.012 + r() * .018), -.028 - r() * .022, .002 + r() * .01))], .0016, finish)
  }
}
