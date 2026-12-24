import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { billWall } from '../../../../components/signs/bill-wall'
import { floorY, inner, stack, stair, toilets } from './plan'

// Small lived-in details on the 6 / F dumpling works' stair, washrooms and shell, and the 7 / F floor, in world metres.
// All of it is inferred. Added after the floors were baked, so lit live.
type Hole = { from: number, to: number, sill: number, head: number }
type Windows = { north: Hole[], south: Hole[], east: Hole[] }
type Kit = {
  add: (geo: T.BufferGeometry, color: string, x: number, y: number, z: number, roughness?: number) => T.Mesh
  rod: (points: number[][], r: number, color: string) => void
  // A soft patch. face turns it from the floor to look along +x, -x, +z or -z.
  stain: (x: number, y: number, z: number, w: number, d: number, color: string, face?: 'x' | '-x' | 'z' | '-z') => void
  // Stands a ready-made piece, turned about its upright.
  place: (piece: T.Object3D, x: number, y: number, z: number, yaw: number) => void
  floor: number, windows: Windows
}
const made = new Map<string, T.Material>()
const finish = (color: string, roughness: number) => {
  const key = color + roughness
  if (!made.has(key)) made.set(key, new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide }))
  return made.get(key)!
}
const soft = (color: string) => {
  if (!made.has('soft' + color)) made.set('soft' + color, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(64, 64, c => {
    for (let i = 0; i < 26; i++) {
      const x = 32 + Math.sin(i * 2.4) * (i % 9) * 1.6, y = 32 + Math.cos(i * 2.4) * (i % 7) * 1.9, r = 8 + i % 5 * 2
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }) }))
  return made.get('soft' + color)!
}

const details: Record<string, [storey: number, build: (k: Kit) => void]> = {
  'floor': [7, ({ stain, floor }) => {
    for (const [x, z, w, d, color] of [[-4.9, .4, 1.3, .7, '#423e36'], [-4.2, -.2, .7, .5, '#423e36'], [-5.6, 1.1, .8, .9, '#423e36'], [-3.3, 1.6, .5, .4, '#2a1c10'], [-6.6, .9, .6, .5, '#2a100c'], [-2.3, 2.1, .7, .55, '#0e0b07']] as const)
      stain(x, floor + .006, z, w, d, color)
  }],
  'windows': [6, ({ add, stain, floor, windows }) => {
    for (const side of ['north', 'south', 'east'] as const) for (const { from, to, sill } of windows[side]) {
      if (sill <= 0 || sill > 1.6) continue
      const mid = (from + to) / 2, wide = to - from, y = floor + sill
      const [x, z] = side === 'east' ? [inner.east - .03, mid] : [mid, side === 'north' ? inner.north + .03 : inner.south - .03]
      add(new T.BoxGeometry(side === 'east' ? .09 : wide + .12, .045, side === 'east' ? wide + .12 : .09), '#7c776a', x, y - .022, z, .85)
      const face = side === 'east' ? '-x' : side === 'north' ? 'z' : '-z'
      const [u, v] = side === 'east' ? [inner.east - .008, mid] : [mid, side === 'north' ? inner.north + .008 : inner.south - .008]
      for (const s of [-1, 1]) stain(u + (side === 'east' ? 0 : s * wide * .4), y - .24, v + (side === 'east' ? s * wide * .4 : 0), .07, .4, '#2a1808', face)
    }
  }],
  'walls': [6, ({ rod, stain, floor }) => {
    for (let z = inner.north + .9; z < inner.south - 1; z += .4) {
      stain(inner.west + .006, floor + .14 + Math.sin(z * 9) * .02, z, 2.2, .24, '#3a342a', 'x')
      stain(inner.east - .006, floor + .14 + Math.cos(z * 7) * .02, z, 2.2, .24, '#3a342a', '-x')
    }
    const x = inner.west + .016
    rod([[x, floor + 2.38, -2], [x, floor + 2.34, -.6], [x, floor + 2.39, .8], [x, floor + 2.33, 2.2]], .007, '#1c1b19')
  }],
  'toilet-walls': [6, ({ add, rod, stain, floor }) => {
    for (const t of toilets) {
      const mid = (t.west + t.east) / 2
      // A cement skirting patched on where mop water has rotted the render.
    for (const s of [-1, 1]) add(new T.BoxGeometry(.17, .13, .012), '#5c574b', mid + s * .46, floor + .065, t.north - .006, .9)
      rod([[mid + .37, floor + 1.45, t.north - .012], [mid + .41, floor + 1.45, t.north - .02], [mid + .45, floor + 1.4, t.north - .012]], .004, '#54402e')
      add(new T.TorusGeometry(.012, .003, 5, 12), '#54402e', mid + .37, floor + 1.45, t.north - .008, .5)
      }
  }],
  'toilet-shower': [6, ({ add, rod, stain, floor }) => {
    for (const t of toilets) {
      const x = t.east - .06, z = t.south - .2
      rod([[x, floor + 1.5, z], [x - .02, floor + 1.3, z]], .0025, '#8c3a2c')
      add(new T.SphereGeometry(.036, 10, 8).scale(.7, 1.1, 1), '#c9707a', x - .028, floor + 1.27, z, .7)
      add(new T.PlaneGeometry(.12, .2).rotateY(-Math.PI / 2), '#6f93a8', x - .004, floor + 1.4, z - .15, .97)
      stain(x + .006, floor + 1.1, t.south - .42, .5, 1.3, '#4a4430', '-x')
    }
  }],
  'toilet-seated': [6, ({ add, rod, stain, floor }) => {
    for (const t of toilets) {
      const x = t.west + .07, z = t.south - .34
      rod([[x - .02, floor + .78, z - .09], [x + .045, floor + .7, z - .07], [x + .045, floor + .7, z + .07], [x - .02, floor + .78, z + .09]], .004, '#8f928a')
      add(new T.CylinderGeometry(.052, .052, .1, 18).rotateX(Math.PI / 2), '#ddd5c2', x + .045, floor + .7, z, .95)
      add(new T.PlaneGeometry(.1, .11).rotateY(Math.PI / 2), '#ddd5c2', x + .098, floor + .645, z, .95)
      stain((t.west + t.east) / 2, floor + .008, t.south - .42, .56, .52, '#2a2010')
    }
  }],
  'toilet-pan': [6, ({ add, rod, stain, floor }) => {
    for (const t of toilets) {
      const x = (t.west + t.east) / 2
      rod([[x + .17, floor + 1.22, t.south - .15], [x + .172, floor + 1.1, t.south - .15]], .003, '#b9bcb6')
      add(new T.CylinderGeometry(.016, .022, .09, 10), '#6e4a30', x + .172, floor + 1.06, t.south - .15, .6)
      stain(x, floor + .007, t.south - .36, .78, .72, '#1c160c')
    }
  }],
  'toilet-drainpipe': [6, ({ add, stain, floor }) => {
    for (const h of [.35, 1.45, 2.4]) {
      add(new T.CylinderGeometry(.082, .082, .055, 16, 1, true), '#5a3218', stack.x, floor + h, stack.z, .7)
      for (const s of [-1, 1]) add(new T.BoxGeometry(.05, .03, .09), '#4a2c18', stack.x + s * .09, floor + h, stack.z - .04, .7)
      stain(stack.x + .02, floor + h - .3, stack.z - .066, .24, .56, '#3a1c08', 'z')
    }
  }],
  'toilet-bucket': [6, ({ stain, floor }) => {
    for (const t of toilets) {
      const x = t.west + .235, z = t.south - .28
      stain(x + .03, floor + .006, z, .52, .46, '#090a08')
      // Drips from the scoop, soft wet spots that trail towards the pan.
      for (let i = 0; i < 14; i++) stain(x + .14 + (i % 5) * .055 + Math.cos(i * 2.4) * .04, floor + .007 + i * .0001, z - .14 + Math.sin(i * 2.4) * .1, .035 + i % 3 * .022, .03 + i % 4 * .014, '#0a0e0c')
    }
  }],
  'toilet-basin': [6, ({ add, stain, floor }) => {
    for (const t of toilets) {
      const z = t.north + .68, x = t.east - .065
      add(new T.BoxGeometry(.012, .012, .03), '#54402e', x, floor + 1.28, z, .5)
      const towel = new T.PlaneGeometry(.17, .34, 8, 8).rotateY(-Math.PI / 2), at = towel.attributes.position
      for (let i = 0; i < at.count; i++) { const v = .17 - at.getY(i); at.setX(i, Math.sin(at.getZ(i) * 80) * .03 * v); at.setZ(i, at.getZ(i) * (.45 + v * 1.8)) }
      towel.computeVertexNormals()
      add(towel, '#c9b8a0', x - .012, floor + 1.11, z, .97)
      add(new T.BoxGeometry(.05, .022, .075), '#c9a23c', t.east - .11, floor + .9, t.north + .16, .35)
      stain(t.east - .054, floor + .55, t.north + .36, .3, .55, '#3a2e1c', '-x')
    }
  }],
  'stair-treads': [6, ({ add, floor }) => {
    const rise = (floorY(7) - floor) / 16
    for (let i = 0; i < 8; i++) for (let k = 0; k < 9; k++) {
      const x = stair.entry - (i + .15 + (k * 37 % 10) / 14) * stair.tread, y = floor + (i + 1) * rise + .008
      const z = k % 2 ? inner.north + .06 + (k * 13 % 7) * .016 : stair.mid - .12 - (k * 11 % 5) * .03
      if (k === 1 && i % 2) add(new T.CylinderGeometry(.004, .004, .045, 6).rotateZ(Math.PI / 2), '#d8d2c0', x, y, z, .9).rotation.y = i + k
      else add(new T.IcosahedronGeometry(.0035 + k % 3 * .0015, 0).scale(1.3, .45, 1), k % 4 ? '#9a9282' : '#a8702c', x, y - .006, z, .95).rotation.y = i * 2 + k
    }
  }],
  'stair-rail': [6, ({ add, rod }) => {
    add(new T.TorusKnotGeometry(.032, .013, 48, 6, 2, 3).rotateY(Math.PI / 2), '#8c3a2c', -4.32, 17.38, -3.17, .95)
    for (const [s, long] of [[-.012, .2], [.016, .15]]) rod([[-4.32 + s, 17.36, -3.2], [-4.32 + s * 2.4, 17.29, -3.225], [-4.32 + s * 3, 17.38 - long, -3.22]], .007, '#8c3a2c')
  }],
  'stair-bills': [6, ({ add, stain, place, floor }) => {
    // The bills hang over the half landing below this floor, so what falls from them lies there.
    const landing = floor - (floorY(6) - floorY(5)) / 2
    place(billWall(5), -5.4, landing + 1.45, inner.north + .002, 0)
    place(billWall(41), stair.west + .002, landing + 1.38, -2.72, Math.PI / 2)
    for (let i = 0; i < 14; i++) add(new T.PlaneGeometry(.04 + i % 3 * .025, .03 + i % 4 * .012).rotateX(-Math.PI / 2 + Math.sin(i * 7) * .12), i % 3 ? '#cfc6a8' : '#b4584a', -5.4 + Math.sin(i * 2.4) * .34, landing + .006 + i % 3 * .001, inner.north + .06 + (i % 5) * .035, .9).rotation.y = i * 1.3
    stain(-5.4, landing + .004, inner.north + .14, .8, .28, '#0e0b07')
  }],
}

export function upperFloorDetails(parent: T.Object3D, windows: Windows) {
  for (const [name, [storey, build]] of Object.entries(details)) {
    const g = new T.Group()
    g.name = 'detail-' + name
    g.userData.storey = storey
    g.userData.excludeFromBake = true
    const put = (mesh: T.Mesh, x: number, y: number, z: number) => {
      mesh.position.set(x, y, z)
      mesh.userData.excludeFromBake = true
      g.add(mesh)
      return mesh
    }
    build({
      floor: floorY(storey), windows,
      place: (piece, x, y, z, yaw) => {
        piece.position.set(x, y, z)
        piece.rotation.y = yaw
        piece.traverse(o => { o.userData.excludeFromBake = true })
        g.add(piece)
      },
      add: (geo, color, x, y, z, roughness = .8) => put(new T.Mesh(geo, finish(color, roughness)), x, y, z),
      rod: (points, r, color) => { put(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p as [number, number, number])), false, 'catmullrom', .2), points.length * 6, r, 5), finish(color, .55)), 0, 0, 0) },
      stain: (x, y, z, w, d, color, face) => {
        const geo = new T.PlaneGeometry(w, d)
        if (!face) geo.rotateX(-Math.PI / 2)
        else geo.rotateY({ z: 0, '-z': Math.PI, x: Math.PI / 2, '-x': -Math.PI / 2 }[face])
        put(new T.Mesh(geo, soft(color)), x, y, z)
      },
    })
    parent.add(g)
  }
}
