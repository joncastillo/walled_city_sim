import { checkWing } from '../../../../tools-project/check-wing'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { box } from '../../../../engine/objects'
import trace from '../../survey/trace.json'
import { register } from '../../buildings/kwong-wing/site'

// Neighbours on the resident plan, in the same frame as lot 3-1. Leave the
// latrine low, the passage open and both playable roofs to their own modules.
// Storey counts are estimates from the sections and include the ground floor.
const neighbours = new Set(['12', '8-6 to 2', '5B', '7-5', '6-14', '3B-east',
  '4-east', '14-16', '3', 'east-north', '2D-side'])
const base = 3.47, storey = 2.74
const blocks = trace.lots.filter(l => neighbours.has(l.id)).map(l => ({
  id: l.id, ring: l.at.map(register), floors: l.floors,
}))

function within(ring: { x: number, z: number }[], x: number, z: number) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j]
    if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)) inside = !inside
  }
  return inside
}

export function massing(g: T.Group, wall: T.Material, roots: ReadonlyMap<string, T.Group>) {
  const glass = new T.MeshLambertMaterial({ color: '#1d272c' }), lit = new T.MeshBasicMaterial({ color: '#6d6650' })
  for (const [index, { id, ring, floors }] of blocks.entries()) {
    const height = (floors - 1) * storey
    const shape = new T.Shape(ring.map(p => new T.Vector2(p.x, -p.z)))
    const geometry = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3)
    geometry.rotateX(-Math.PI / 2).translate(0, base, 0)
    const block = tag(new T.Mesh(geometry, wall), 'lane-upper-block')
    block.name = id
    g.add(block)
    // The trace winds clockwise on the page. Local -z faces out.
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z
      const length = Math.hypot(dx, dz)
      if (length < .5) continue
      const edge = new T.Group()
      edge.position.set(a.x, base, a.z)
      edge.rotation.y = Math.atan2(-dz, dx)
      g.add(edge)
      tag(box(edge, [length / 2, height + .21, .07], [length, .42, .14], wall), 'lane-upper-wall')
      // Only dress elevations facing the playable street and its two roofs.
      if ((-3 - a.x) * dz + (a.z + 5) * dx <= 0 || length < 1.6) continue
      const bays = Math.floor(length / 1.6)
      for (let k = 0; k < bays; k++) {
        const x = (k + .5) * length / bays
        for (let level = 0; level < floors - 1; level++) {
          const y = level * storey + 1.4
          // A wall shared with a taller neighbour has no window: only its bars would show, through the far side.
          const against = [-.55, 0, .55].some(off => {
            const at = (x + off) / length, px = a.x + dx * at + dz / length * .12, pz = a.z + dz * at - dx / length * .12
            return blocks.some((other, o) => o !== index && y - .6 < (other.floors - 1) * storey && within(other.ring, px, pz))
          })
          if (against) continue
          const lamp = (level * 5 + k * 3 + index) % 13 === 0
          tag(box(edge, [x, y, -.018], [1.03, 1.15, .036], lamp ? lit : glass),
            lamp ? 'lane-lit-window' : 'lane-upper-window')
          tag(box(edge, [x, y - .615, -.078], [1.17, .08, .156], '#777667'), 'lane-upper-sill')
          if (Math.abs(a.x + dx * x / length) > 2) continue
          for (const offset of [-.25, 0, .25])
            tag(box(edge, [x + offset, y, -.055], [.028, 1.15, .034], '#413c35'), 'lane-upper-grating')
          for (const offset of [-.2, .2])
            tag(box(edge, [x, y + offset, -.073], [1.05, .03, .027], '#413c35'), 'lane-upper-grating')
        }
      }
    }
  }
  const wing = roots.get('kwong-wing')
  if (wing && import.meta.env.DEV && new URLSearchParams(location.search).has('checkWing')) {
    try {
      checkWing(wing, g)
      document.documentElement.dataset.wingChecked = 'true'
    } catch (error) {
      document.documentElement.dataset.wingChecked = String(error)
    }
  }
}
