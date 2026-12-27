import { checkWing } from '../../../../tools-project/check-wing'
import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { upperRender } from '../../../../materials/upper-render'
import { wallFinish } from '../../../../materials/wall-finish'
import { litWindow } from '../../../../components/architecture/lit-window'
import { box, rod } from '../../../../../engine/objects'
import { parapet } from './parapet'
import { sashes, sill, upperStructure, outshoots, airing } from './upper-face'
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

// A welded cage standing off the wall: a flat iron frame on stubs, round bars, two rails and a floor of slats
// where pots and washing end up. No two were made alike.
function windowCage(edge: T.Group, x: number, y: number, seed: number) {
  const from = edge.children.length, iron = seed % 3 ? '#4a423a' : '#5a3a28', frame = seed % 4 ? '#3a352f' : '#48554a'
  const deep = .14 + (seed % 3) * .045, front = -deep, w = .54, low = y - .57, high = y + .57
  for (const side of [-w, w]) {
    box(edge, [x + side, y, front], [.028, 1.17, .016], frame)
    for (const at of [low + .02, high - .02]) rod(edge, [x + side, at, -.02], [x + side, at, front], .011, frame, 5)
  }
  for (const at of [low, y - .18 + (seed % 2) * .12, high]) box(edge, [x, at, front - .004], [w * 2 + .03, .024, .012], frame)
  const bars = 6 + seed % 3
  for (let i = 1; i < bars; i++) {
    const bx = x - w + i * w * 2 / bars
    rod(edge, [bx, low, front], [bx, high, front], .0095, iron, 5)
  }
  for (let i = 0; i < 3; i++) box(edge, [x, low - .004, -.03 - i * (deep - .04) / 2], [w * 2, .008, .028], iron)
  // A lifted corner brace on some.
  if (seed % 5 < 2) rod(edge, [x - w, low, front - .012], [x + w, y - .18, front - .012], .008, iron, 5)
  // What ends up on the slats: a pot with something green, or washing tied to the lowest rail.
  if (seed % 4 === 1) for (const at of [-.3, .06]) {
    rod(edge, [x + at, low, front / 2], [x + at, low + .14, front / 2], .062, '#8a4a30', 10)
    for (let k = 0; k < 7; k++) rod(edge, [x + at, low + .13, front / 2], [x + at + Math.sin(k * 2.4 + seed) * .13, low + .24 + (k % 3) * .06, front / 2 + Math.cos(k * 2.4) * .08], .011, k % 2 ? '#3f5a2c' : '#56743a', 4)
  }
  if (seed % 5 === 3) for (let k = 0; k < 5; k++)
    box(edge, [x - .34 + k * .085, low - .2 + (k % 2) * .03, front - .012 - (k % 2) * .014], [.09, .4 - (k % 3) * .05, .006], ['#8a5a4a', '#5a6a80', '#b0a890', '#6d7d70'][seed % 4])
  for (const part of edge.children.slice(from)) tag(part, 'lane-upper-grating')
}

// The wall shader wears the edges of whatever its UVs call 0 to 1, so each face of a block has to span that once.
// Left in metres, the whole face counts as a chipped corner and the render is painted out.
function faceUVs(geometry: T.BufferGeometry, height: number) {
  const { position, normal, uv } = geometry.attributes
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  for (let i = 0; i < position.count; i += 3) {
    const flat = Math.abs(normal.getY(i)) > .5, tx = normal.getZ(i), tz = -normal.getX(i)
    const along = [0, 1, 2].map(k => flat ? position.getX(i + k) : position.getX(i + k) * tx + position.getZ(i + k) * tz)
    const from = flat ? min.x : Math.min(...along), wide = (flat ? max.x : Math.max(...along)) - from
    for (let k = 0; k < 3; k++) uv.setXY(i + k, (along[k] - from) / wide,
      flat ? (position.getZ(i + k) - min.z) / (max.z - min.z) : (position.getY(i + k) - base) / height)
  }
}

export function massing(g: T.Group, roots: ReadonlyMap<string, T.Group>) {
  const wall = upperRender(wallFinish('plaster', 45, undefined, .45), base, storey)
  const glass = new T.MeshLambertMaterial({ color: '#1d272c' })
  for (const [index, { id, ring, floors }] of blocks.entries()) {
    const height = (floors - 1) * storey
    const shape = new T.Shape(ring.map(p => new T.Vector2(p.x, -p.z)))
    const geometry = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
    geometry.rotateX(-Math.PI / 2).translate(0, base, 0)
    faceUVs(geometry, height)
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
      parapet(edge, length, height, Math.abs(a.x) <= 2 && Math.abs(b.x) <= 2, index * 7 + i)
      if (Math.abs(a.x) <= 2 && Math.abs(b.x) <= 2) airing(edge, length, height, index * 7 + i)
      // Only dress elevations facing the playable street and its two roofs.
      if ((-3 - a.x) * dz + (a.z + 5) * dx <= 0 || length < 1.6) continue
      const bays = Math.floor(length / 1.6)
      const close = Math.abs(a.x) <= 2 && Math.abs(b.x) <= 2
      upperStructure(edge, length, height, bays, storey, close, index * 7 + i)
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
          if (lamp) {
            const window = litWindow(1.03, 1.15, level + k + index)
            window.position.set(x, y, 0)
            edge.add(tag(window, 'lane-lit-window'))
          } else tag(box(edge, [x, y, -.018], [1.03, 1.15, .036], glass), 'lane-upper-window')
          sill(edge, x, y, close)
          if (close) sashes(edge, x, y, index * 97 + k * 11 + level)
          if (close && level > 0) outshoots(edge, x, y, index * 53 + k * 17 + level * 5)
          if (Math.abs(a.x + dx * x / length) > 2) continue
          windowCage(edge, x, y, level * 7 + k * 5 + index * 3)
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
