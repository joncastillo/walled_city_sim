import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What has been fixed to the sheet door's broad jamb: a tacked-on scrap of tin, torn red paper and a clipped flex.
// Everything sits just clear of the jamb face, which stands .06 proud.

type Point = (u: number, v: number) => [number, number, number]
type Jamb = {
  o: T.Object3D, height: number, seed: number, tin: T.Material, rust: T.Material
  grid: (cols: number, rows: number, point: Point) => T.BufferGeometry
  mesh: (geometry: T.BufferGeometry, material: T.Material) => T.Mesh
  block: (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material) => T.Mesh
  nail: (x: number, y: number, z: number, size?: number) => void
}

export function dressJamb({ o, height, seed, tin, rust, grid, mesh, block, nail }: Jamb) {
  // Where the broad jamb's face lies at a height, following the wander its post was sawn with.
  const wander = (y: number) => Math.sin(y * 4.1 + seed + 11) * .0012 + Math.sin(y * 11.3 + (seed + 11) * 2) * .0006
  // A scrap of sheet tacked over rot in the jamb, its edges beaten down unevenly.
  const repair = grid(8, 20, (u, v) => {
    const y = .34 + v * .27 + (u - .5) * .012 + Math.sin(u * 23) * .003 * (v > .5 ? 1 : -1) * Math.abs(v - .5) * 2
    const x = -.207 + u * .069 + Math.sin(v * 11) * .0016 + wander(y)
    return [x, y, .0608 + wander(y) * .7 + Math.sin(u * 9 + v * 7) * .0003 + Math.sin(Math.PI * u) * .0005]
  })
  mesh(repair, tin)
  for (const [u, y] of [[-.2, .355], [-.147, .362], [-.199, .48], [-.146, .47], [-.198, .594], [-.149, .603]]) nail(u + wander(y), y, .0612 + wander(y) * .7, .0038)
  // What is left of a red paper strip pasted up at some New Year: faded, torn away and blank.
  const red = canvasMap(64, 256, c => {
    const q = random(seed + 40)
    c.fillStyle = '#77544a'; c.fillRect(0, 0, 64, 256)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = ['rgba(176,150,128,.28)', 'rgba(44,28,20,.26)', 'rgba(134,62,46,.24)'][i % 3]
      c.beginPath(); c.arc(q() * 64, q() * 256, .5 + q() * q() * q() * 6, 0, 7); c.fill()
    }
    // Damp has crept down it and left brown edges.
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(52,34,18,.3)'; c.fillRect(q() * 64, q() * 120, 1 + q() * 5, 40 + q() * 130) }
  })
  const paper = new T.MeshStandardMaterial({ map: red, roughness: .95 })
  for (const [x0, x1, y0, y1, s] of [[-.19, -.142, 1.775, 2.0, 1], [-.186, -.156, 1.63, 1.69, 2]]) {
    const q = random(seed + 41 + s), cols = 14
    // Torn edges wander from the last nick to the next, with a few long tongues left hanging.
    const torn = (most: number) => {
      let at = q() * most
      return Array.from({ length: cols + 1 }, () => at = Math.min(most, Math.max(0, at + (q() - .5) * most * .7)))
    }
    const foot = torn((y1 - y0) * .45), head = torn((y1 - y0) * .14), sides = torn(.007)
    const scrap = grid(cols, 16, (u, v) => {
      const k = Math.round(u * cols), y = y0 + foot[k] + (y1 - head[k] - y0 - foot[k]) * v
      const edge = k === 0 ? sides[Math.round(v * cols)] : k === cols ? -sides[cols - Math.round(v * cols)] : 0
      // The paste has let go along the torn foot.
      return [x0 + (x1 - x0) * u + edge + wander(y), y, .0609 + wander(y) * .7 + .004 * Math.max(0, 1 - v * 5) * u]
    })
    // The picture stays put on the paper however its edges were torn.
    const at = scrap.attributes.position
    for (let i = 0; i < at.count; i++) scrap.attributes.uv.setXY(i, (at.getX(i) - x0) / .05, (at.getY(i) - y0) / .23)
    mesh(scrap, paper)
  }
  // A bell or lamp flex run up beside the stile, held by bent-over clips and sagging between them.
  const flex = new T.MeshStandardMaterial({ color: '#4e4a40', roughness: .55 })
  const clips = [.09, .43, .81, 1.24, 1.58, 1.9, height - .075]
  const flexRun: [number, number, number][] = [[-.1215, .065, .0636]]
  clips.forEach((y, i) => {
    flexRun.push([-.127 + wander(y), y, .0638])
    const next = clips[i + 1]
    if (next) flexRun.push([-.127 - (i % 2 ? .004 : .008) + wander((y + next) / 2), (y + next) / 2, .0646])
    block(.014, .006, .003, -.127 + wander(y), y, .0676, rust)
  })
  wire(o, flexRun, .0022, flex)
}
