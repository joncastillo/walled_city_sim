import * as T from 'three'
import { tag } from '../../../../../../engine/tag'
import { box, glow, random, rod, wire } from '../../../../../../engine/objects'
import { windowPane } from '../../../../../components/architecture/window-pane'
import { wallWear } from './wall-wear'
import { weatherFace, type Sill } from './weathered-face'
import { crossbar } from './crossbar'
import { passageLamp, windowFittings } from './window-fittings'
import { faceExtras } from './passage-extras'
import { approachLots, centerAt, firstTurn, lastTurn, points } from './plan'

type Corner = { x: number, z: number }

// Cut only where the two detailed approaches take ownership.
function clip(ring: Corner[], z: number, direction: number) {
  const out: Corner[] = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const side = (a.z - z) * direction
    if (side >= 0) out.push(a)
    if (side * (b.z - z) * direction < 0)
      out.push({ x: a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z), z })
  }
  return out
}

export function tracedBlocks(shell: T.Group, paving: T.Material, plaster: T.Material, tiles: T.Material) {
  const shape = (ring: Corner[]) => new T.Shape(ring.map(p => new T.Vector2(p.x, -p.z)))
  const r = random(831)
  const dim = glow('#d6a362', .62)
  const metal = new T.MeshStandardMaterial({ color: '#63564a' })
  const dark = new T.MeshStandardMaterial({ color: '#223132' })
  for (const [index, lot] of approachLots.entries()) {
    const ring = clip(clip(lot.ring, firstTurn, -1), lastTurn, 1)
    if (ring.length < 3) continue
    const geometry = new T.ExtrudeGeometry(shape(ring), { depth: lot.height, bevelEnabled: false })
    // Extrusion UVs are in metres. Keep the render scale consistent across lots.
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3)
    geometry.rotateX(-Math.PI / 2)
    const wall = new T.Mesh(geometry, index % 3 ? plaster : tiles)
    wall.name = 'Kwong Ming Street lot ' + lot.id
    shell.add(tag(wall, 'road-passage-upper-walls'))
    // Only dress the edges facing a walker. Keep the actual parcel corners.
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i+1) % ring.length]
      const dx = b.x-a.x, dz = b.z-a.z, length = Math.hypot(dx,dz)
      const x = (a.x+b.x)/2, z = (a.z+b.z)/2
      const across = centerAt(z) - x
      if (Math.abs(dz) < .65 * length || length < 1.4 || Math.abs(across) > 2.4) continue
      const face = new T.Group()
      face.position.set(x,0,z)
      face.rotation.y = Math.atan2(-dz,dx) + (dz*across > 0 ? Math.PI : 0)
      const count = Math.ceil(length/3.65), span = length/count
      const sills: Sill[] = []
      for (let j=0; j<count; j++) {
        const u = (j+.5)*span-length/2
        const w = Math.min(span-.32, .85+r()*.72)
        if (r() < .66) {
          box(face,[u,1.06,.024],[w,2.12,.048],metal)
          box(face,[u,2.16,.072],[w+.12,.09,.15],dark)
          for (let y=.25; y<2; y+=.24) box(face,[u,y,.052],[w,.018,.016],dark)
        }
        for (let y=3.84; y<lot.height-.8; y+=2.74) {
          sills.push({ u, y: y-.66, width: w })
          const on = r() < .13
          box(face,[u,y,.025],[w,1.18,.05],on ? dim : dark)
          const pane = windowPane(w, 1.18, index * 7 + j * 3 + Math.round(y * 5) + i, on)
          pane.position.set(u,y,.0515)
          face.add(pane)
          box(face,[u,y-.63,.09],[w+.11,.08,.18],metal)
          if (y < 10) box(face,[u,y,.06],[.04,1.18,.024],metal)
          if (y < 14) {
            const fit = windowFittings(face, w, 1.18, index * 41 + i * 13 + j * 5 + Math.round(y * 3))
            fit.position.set(u, y, .03)
          }
        }
      }
      const drain = .11-length/2
      rod(face,[drain,.04,.065],[drain,lot.height,.065],.052,metal,7)
      for (const part of face.children) tag(part,'road-passage-windows')
      // Slab edges stand out at every floor, so the height of the wall can be counted.
      for (let y = 2.55; y < lot.height - .4; y += 2.74) {
        tag(box(face, [0, y, .045], [length - .02, .11, .09], '#8f887a'), 'road-passage-upper-walls')
        tag(box(face, [0, y - .065, .08], [length - .02, .022, .022], '#6f685c'), 'road-passage-upper-walls')
      }
      // Ground level: a cement plinth between the shutters and a lamp at every other bay.
      for (let j = 0; j <= count; j++) {
        const from = j ? (j - .5) * span - length / 2 + .8 : -length / 2
        const to = j < count ? (j + .5) * span - length / 2 - .8 : length / 2
        if (to - from > .1) tag(box(face, [(from + to) / 2, .15, .035], [to - from, .3, .07], '#7d776a'), 'road-passage-walls')
      }
      for (let j = 1; j < count; j += 2) {
        const lamp = passageLamp(face)
        lamp.position.set(j * span - length / 2, 2.34, .01)
        tag(lamp, 'road-passage-walls')
      }
      const age = new T.Group()
      weatherFace(age, length, lot.height, 2.74, sills, index * 50 + i)
      for (const part of [...age.children]) face.add(tag(part, 'road-passage-upper-walls'))
      const low = new T.Group()
      wallWear(low, length, [], index * 50 + i)
      for (const part of [...low.children]) face.add(tag(part, 'road-passage-walls'))
      const up = new T.Group(), foot = new T.Group()
      faceExtras(up, foot, length, lot.height, index * 50 + i)
      for (const part of [...up.children]) face.add(tag(part, 'road-passage-upper-walls'))
      for (const part of [...foot.children]) face.add(tag(part, 'road-passage-walls'))
      shell.add(face)
    }
  }
  const path = points.slice(1,-1)
  for (let i=1; i<path.length; i++) {
    const a = path[i-1], b = path[i]
    for (let k=0; k<4; k++) {
      const x = -.68 + k*.085, y = 2.75+k*.06
      tag(wire(shell, [[a.x+x,y,a.z],[(a.x+b.x)/2+x,y-.16-r()*.27,(a.z+b.z)/2],
        [b.x+x,y,b.z]], .014, dark), 'wires')
    }
    if (i<path.length-1)
      shell.add(tag(crossbar(b.z, i), 'road-passage-crossbar'))
  }
  const edge = (side: number) => path.map(({ x, z }) => ({ x: x + side * 6, z }))
  const floor = new T.ShapeGeometry(shape([...edge(-1), ...edge(1).reverse()]))
  floor.rotateX(-Math.PI / 2)
  const uv = floor.attributes.uv
  for (let i=0; i<uv.count; i++) uv.setXY(i, uv.getX(i)/3, uv.getY(i)/3)
  shell.add(tag(new T.Mesh(floor, paving), 'road-passage-floor'))
}
