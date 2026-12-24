import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../engine/objects'
import { nut } from '../../../../components/plumbing/bib-tap'
import { canvasMap } from '../../../../materials/surfaces'

// Where the basin meets the lane: waste trap, bolted angle stand, mortar seal and the wet below.
function stain(seed: number, rgb: string, streaks: boolean) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    for (let i = 0; i < (streaks ? 80 : 420); i++) {
      const x = 128 + (r() - .5) * (streaks ? 210 : 190 * r()), y = streaks ? r() * 36 : 128 + (r() - .5) * 190 * r()
      if (streaks) {
        const long = 40 + r() ** 2 * 200, fade = c.createLinearGradient(0, y, 0, y + long)
        fade.addColorStop(0, `rgba(${rgb},.42)`)
        fade.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = fade
        c.fillRect(x, y, 2 + r() * 8, long)
      } else {
        const radius = 6 + r() * 22, pool = c.createRadialGradient(x, y, 0, x, y, radius)
        pool.addColorStop(0, `rgba(${rgb},.34)`)
        pool.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = pool
        c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
      }
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: streaks ? .9 : .06,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
}

export function washstandFittings(g: T.Group, wall: number, iron: T.Material) {
  const lead = new T.MeshStandardMaterial({ color: '#6d6e68', roughness: .5, metalness: .55 })
  const mortar = new T.MeshStandardMaterial({ color: '#77736a', roughness: 1 })
  // Unions on the bottle trap and its rose where the waste enters the wall.
  nut(g, [1.24, .5, 3.52], .032, .024).material = lead
  nut(g, [1.24, .39, 3.52], .031, .02).material = lead
  rod(g, [1.24, .29, 3.52], [1.24, .34, 3.52], .032, lead, 14)
  rod(g, [wall - .016, .411, 3.52], [wall, .411, 3.52], .052, lead, 20)
  for (const z of [3.21, 3.83]) {
    // Foot plates on the paving, one screw each side, and a knee brace to the arm.
    box(g, [1.045, .006, z], [.085, .012, .085], iron)
    for (const dx of [-.028, .028]) rod(g, [1.045 + dx, .012, z], [1.045 + dx, .02, z], .007, lead, 8)
    rod(g, [1.068, .42, z], [1.21, .566, z], .009, iron, 8)
    for (const y of [.06, .56]) rod(g, [1.04, y, z], [1.085, y + .004, z], .006, lead, 6)
    box(g, [wall - .006, .54, z], [.012, .14, .05], iron)
    for (const y of [.5, .58]) rod(g, [wall - .02, y, z], [wall - .01, y, z], .008, lead, 8)
  }
  rod(g, [1.052, .19, 3.21], [1.052, .19, 3.83], .012, iron)
  // A rough cement bead closes the joint between rim and tiles.
  wire(g, [3.14, 3.3, 3.46, 3.62, 3.78, 3.9].map((z, i) => [wall - .007, .8 - (i % 2) * .004, z] as [number, number, number]), .009, mortar)
  const damp = new T.Mesh(new T.PlaneGeometry(.78, .5), stain(23, '34,30,18', true))
  damp.rotation.y = -Math.PI / 2
  damp.position.set(wall - .002, .55, 3.52)
  g.add(damp)
  const pool = new T.Mesh(new T.PlaneGeometry(.55, .62), stain(31, '30,32,26', false))
  pool.rotation.x = -Math.PI / 2
  pool.position.set(1.21, .004, 3.56)
  g.add(pool)
  // A stiff scrubbing brush left on the front corner of the rim.
  const back = new T.Mesh(new RoundedBoxGeometry(.048, .022, .13, 3, .01), new T.MeshStandardMaterial({ color: '#7a4a24', roughness: .55 }))
  back.position.set(1.012, .857, 3.33)
  back.rotation.y = .25
  g.add(back)
  const r = random(7), bristle = new T.MeshStandardMaterial({ color: '#c9b283', roughness: .9 })
  for (let i = 0; i < 70; i++) {
    const along = (r() - .5) * .116, across = (r() - .5) * .036
    const x = 1.012 + across * Math.cos(.25) + along * Math.sin(.25), z = 3.33 + along * Math.cos(.25) - across * Math.sin(.25)
    rod(g, [x, .848, z], [x + (r() - .5) * .012, .829, z + (r() - .5) * .012], .0017, bristle, 4)
  }
}
