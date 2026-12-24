import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// Small lived-in details added to furniture pieces in their own frame (back to -Z, floor at y = 0), placed from each
// piece's own bounds. All of it is inferred. Every geometry is new, because the bake moves each one into place.
type Add = (geo: T.BufferGeometry, color: string, x: number, y: number, z: number, roughness?: number) => T.Mesh
type Kit = { add: Add, rod: (points: number[][], r: number, color: string) => void, stain: (x: number, y: number, z: number, w: number, d: number, color: string, upright?: boolean) => void, box: T.Box3, size: T.Vector3, mid: T.Vector3 }
const made = new Map<string, T.Material>()
const finish = (color: string, roughness: number) => {
  const key = color + roughness
  if (!made.has(key)) made.set(key, new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide }))
  return made.get(key)!
}
// A soft, ragged patch: contact shade, a spill or a stain.
const soft = (color: string) => {
  if (!made.has('soft' + color)) made.set('soft' + color, new T.MeshLambertMaterial({ color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, map: canvasMap(64, 64, c => {
    for (let i = 0; i < 26; i++) {
      const x = 32 + Math.sin(i * 2.4) * (i % 9) * 1.6, y = 32 + Math.cos(i * 2.4) * (i % 7) * 1.9, r = 8 + i % 5 * 2
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2)
    }
  }) }))
  return made.get('soft' + color)!
}

const details: Record<string, (k: Kit) => void> = {
  patient: ({ add, stain, box, mid }) => {
    const x = box.max.x + .2, z = mid.z + .1
    for (const [i, dx] of [0, .11].entries()) {
      add(new T.CapsuleGeometry(.042, .14, 3, 10).rotateX(Math.PI / 2).scale(1, .62, 1), '#26242a', x + dx, .03, z + i * .04, .9).rotation.y = i * .35 - .1
      add(new T.TorusGeometry(.03, .006, 5, 14).rotateX(Math.PI / 2), '#8c3a2c', x + dx, .056, z - .035 + i * .04, .7)
    }
    stain(x + .05, .005, z, .34, .28, '#0a0806')
    for (let i = 0; i < 3; i++) add(new T.BoxGeometry(.2 - i * .012, .018, .13), i % 2 ? '#c9d2c8' : '#dcd8c8', x, .012 + i * .018, z - .34, .95)
  },
  oplamp: ({ add, rod, box, mid }) => {
    rod([[mid.x, box.max.y - .02, mid.z], [mid.x + .07, box.max.y + .06, mid.z - .05], [mid.x + .03, box.max.y + .02, box.min.z + .06], [mid.x + .05, box.max.y + .2, box.min.z + .015]], .006, '#1c1b19')
    add(new T.CylinderGeometry(.038, .045, .03, 16).rotateX(Math.PI / 2), '#d8d2bc', mid.x + .05, box.max.y + .2, box.min.z + .015, .4)
    add(new T.TorusGeometry(.04, .006, 6, 18), '#54402e', mid.x, mid.y, box.max.z + .004, .5)
  },
  nurse: ({ add, rod, stain, box, mid }) => {
    stain(mid.x, .006, mid.z, .5, .42, '#0a0806')
    const x = box.min.x - .14, z = mid.z
    rod([[x, 0, z], [x, .78, z]], .012, '#8f928a')
    for (const a of [0, 2.1, 4.2]) rod([[x, .08, z], [x + Math.cos(a) * .15, .012, z + Math.sin(a) * .15]], .009, '#8f928a')
    add(new T.CylinderGeometry(.1, .08, .035, 22, 1, true).scale(1.35, 1, .8), '#d8d6c8', x, .8, z, .3)
    add(new T.CylinderGeometry(.08, .08, .006, 22).scale(1.35, 1, .8), '#b9bcb4', x, .785, z, .3)
    for (const s of [-.02, .025]) rod([[x - .07, .796, z + s], [x + .08, .8, z + s * .4]], .004, '#b9bcb6')
  },
  medcab: ({ add, rod, stain, box, mid, size }) => {
    const z = box.max.z + .006
    add(new T.CylinderGeometry(.012, .012, .006, 12).rotateX(Math.PI / 2), '#b08d57', mid.x + .03, mid.y, z, .3)
    rod([[mid.x + .03, mid.y, z], [mid.x + .03, mid.y, z + .035]], .0035, '#b08d57')
    rod([[mid.x + .03, mid.y, z + .03], [mid.x + .05, mid.y - .08, z + .025], [mid.x + .035, mid.y - .11, z + .02]], .0022, '#a83a2c')
    add(new T.PlaneGeometry(.035, .055), '#d8cfb4', mid.x + .035, mid.y - .14, z + .018, .9)
    stain(mid.x + .05, box.min.y - .08, box.min.z + .003, size.x * 1.15, .3, '#141008', true)
  },
  ivstand: ({ add, rod, stain, box, mid }) => {
    const x = mid.x + .05, y = box.max.y - .2
    rod([[x, y, mid.z], [x + .02, y - .35, mid.z + .05], [x + .11, y - .72, mid.z + .06], [x + .02, y - .8, mid.z + .03], [mid.x + .02, y - .62, mid.z + .02]], .004, '#c9a86a')
    add(new T.CylinderGeometry(.012, .012, .07, 8), '#d8dcd4', x, y - .14, mid.z + .012, .2)
    add(new T.TorusGeometry(.022, .009, 6, 16), '#e4dcc6', mid.x, box.min.y + (box.max.y - box.min.y) * .55, mid.z + .022, .7)
    stain(mid.x, .005, mid.z, .5, .5, '#0c0a08')
  },
  hatchwin: ({ add, rod, box, mid, size }) => {
    const z = box.max.z + .02, top = box.max.y - .02, w = size.x * .5
    const cloth = new T.PlaneGeometry(w, size.y * .78, 16, 6), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) / w * 26) * .016)
    cloth.computeVertexNormals()
    add(cloth, '#7f9a8c', box.min.x + w / 2 + .02, top - size.y * .39, z, .95)
    rod([[box.min.x, top, z], [mid.x, top - .012, z], [box.max.x, top, z]], .004, '#8f928a')
  },
  gynotable: ({ add, rod, stain, box, mid, size }) => {
    const x = box.max.x - .08, z = box.max.z + .02
    add(new T.CylinderGeometry(.11, .085, .2, 20, 1, true), '#d8d6c8', x, .1, z, .3)
    add(new T.CylinderGeometry(.085, .085, .008, 20), '#8d8a80', x, .012, z, .4)
    add(new T.TorusGeometry(.11, .007, 6, 28).rotateX(Math.PI / 2), '#2f4a73', x, .2, z, .3)
    rod([[x - .11, .19, z], [x - .04, .11, z + .12], [x + .08, .14, z + .08], [x + .11, .19, z]], .004, '#6f716a')
    stain(mid.x, .005, mid.z, size.x * 1.4, size.z * 1.1, '#0c0a08')
  },
  examtable: ({ add, stain, box, mid, size }) => {
    const y = box.max.y + .004
    const sheet = new T.PlaneGeometry(size.x * .62, size.z * 1.12, 10, 8).rotateX(-Math.PI / 2), at = sheet.attributes.position
    for (let i = 0; i < at.count; i++) { const over = Math.max(0, Math.abs(at.getZ(i)) - size.z * .48); at.setY(i, Math.sin(at.getX(i) * 40 + at.getZ(i) * 23) * .004 - over * 1.6) }
    sheet.computeVertexNormals()
    add(sheet, '#ddd8c6', mid.x + size.x * .12, y + .004, mid.z, .9)
    add(new T.SphereGeometry(.09, 16, 10).scale(.9, .42, 1.3), '#b9c2bc', box.min.x + .11, y + .035, mid.z, .95)
    stain(mid.x, .005, mid.z, size.x * 1.2, size.z * 1.4, '#0c0a08')
  },
  doctor: ({ add, rod, stain, box, mid }) => {
    stain(mid.x, .006, mid.z, .5, .42, '#0a0806')
    const x = box.max.x + .12, z = mid.z - .08
    add(new T.CylinderGeometry(.085, .085, .28, 14).rotateZ(Math.PI / 2).scale(1, 1.15, .8), '#3a2a1c', x, .1, z, .45)
    rod([[x - .06, .19, z], [x - .04, .25, z], [x + .04, .25, z], [x + .06, .19, z]], .009, '#21170e')
    add(new T.BoxGeometry(.24, .012, .014), '#b08d57', x, .196, z, .3)
    stain(x, .005, z, .4, .24, '#0a0806')
  },
  cupboard: ({ add, rod, stain, box, mid, size }) => {
    const z = box.max.z + .006, y = mid.y
    for (const s of [-1, 1]) add(new T.SphereGeometry(.016, 10, 8), '#b08d57', mid.x + s * .045, y + .06, z + .008, .3)
    add(new T.BoxGeometry(.11, .022, .006), '#54402e', mid.x, y, z, .5)
    add(new T.TorusGeometry(.018, .0045, 6, 14), '#8f928a', mid.x, y - .022, z + .01, .35)
    add(new T.BoxGeometry(.042, .038, .016), '#9a7a34', mid.x, y - .052, z + .01, .35)
    stain(mid.x + .05, mid.y - .06, box.min.z + .003, size.x * 1.25, size.y * 1.15, '#171209', true)
  },
  couch: ({ add, stain, box, mid, size }) => {
    stain(mid.x, .005, mid.z, size.x * 1.15, size.z * 1.35, '#0c0a08')
    const x = box.max.x - .36, y = box.min.y + size.y * .93
    for (const [i, color] of ['#6d3a34', '#8c4a3c', '#6d3a34'].entries()) add(new T.CylinderGeometry(.028, .028, .4 - i * .03, 10).rotateX(Math.PI / 2).scale(4 - i * .4, 1, 1), color, x + i * .012, y + i * .042, mid.z, .96)
  },
  consultdesk: ({ add, rod, stain, box, mid, size }) => {
    // The desk top, not the tallest thing standing on it.
    const y = Math.min(box.max.y, .76), x = mid.x, z = mid.z + size.z * .22
    add(new T.BoxGeometry(.26, .006, .18), '#3f5a48', x - .1, y + .004, z, .9)
    add(new T.BoxGeometry(.19, .004, .13), '#e0d8c0', x - .1, y + .009, z, .9).rotation.y = .12
    rod([[x + .09, y + .012, z - .05], [x + .19, y + .012, z - .06], [x + .23, y + .012, z + .03], [x + .14, y + .012, z + .06], [x + .08, y + .012, z + .01]], .0065, '#1c1b19')
    add(new T.CylinderGeometry(.022, .022, .014, 16), '#b9bcb6', x + .08, y + .012, z + .01, .25)
    rod([[x - .17, y + .016, z + .03], [x - .04, y + .016, z - .01]], .005, '#1d3f8c')
    stain(mid.x, .005, mid.z, size.x * 1.25, size.z * 1.4, '#0c0a08')
  },
  coil: ({ add, stain, box, mid }) => {
    const y = box.min.y - .004
    add(new T.CylinderGeometry(.095, .07, .014, 24), '#d8d6c8', mid.x, y, mid.z, .3)
    add(new T.TorusGeometry(.095, .005, 6, 28).rotateX(Math.PI / 2), '#2f4a73', mid.x, y + .007, mid.z, .35)
    for (let i = 0; i < 18; i++) add(new T.TetrahedronGeometry(.003 + i % 3 * .002), '#a7a49a', mid.x + Math.sin(i * 2.4) * .06, y + .011, mid.z + Math.cos(i * 1.9) * .05, 1)
    stain(mid.x, y + .009, mid.z, .12, .1, '#2a241c')
  },
  coat: ({ add, stain, box, mid, size }) => {
    stain(mid.x + .08, mid.y - .06, box.min.z + .002, size.x * 1.4, size.y * 1.1, '#141008', true)
    for (const x of [mid.x, box.max.x + .16]) add(new T.CylinderGeometry(.011, .011, .08, 8).rotateX(Math.PI / 2), '#6e4a30', x, box.max.y - .02, box.min.z + .04, .6)
    const x = box.max.x + .16, y = box.max.y - .06, z = box.min.z + .085
    add(new T.CylinderGeometry(.12, .12, .008, 24).rotateX(Math.PI / 2 - .12), '#4a4034', x, y, z - .015, .95)
    add(new T.SphereGeometry(.07, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), '#4a4034', x, y + .004, z - .012, .95)
    add(new T.TorusGeometry(.069, .008, 5, 24), '#1f1a15', x, y, z - .004, .9)
  },
  ceilfan: ({ add, rod, box, mid }) => {
    add(new T.CylinderGeometry(.07, .085, .03, 18), '#6f716a', mid.x, box.max.y - .012, mid.z, .5)
    add(new T.TorusGeometry(.022, .006, 6, 14), '#3a342c', mid.x, box.max.y - .045, mid.z, .5)
    rod([[mid.x, box.max.y - .01, mid.z], [mid.x + .2, box.max.y - .005, mid.z + .03], [mid.x + .5, box.max.y - .005, mid.z]], .005, '#1c1b19')
  },
  bodychart: ({ add, rod, stain, box, mid, size }) => {
    const z = box.max.z + .004
    stain(mid.x + .03, mid.y - .04, box.min.z + .002, size.x * 1.2, size.y * 1.12, '#171209', true)
    for (const u of [-.43, .43]) for (const v of [-.44, .44]) add(new T.SphereGeometry(.009, 8, 6), '#b08d57', mid.x + size.x * u, mid.y + size.y * v, z, .3)
    rod([[mid.x - size.x * .43, mid.y + size.y * .44, z], [mid.x, box.max.y + .1, z - .01], [mid.x + size.x * .43, mid.y + size.y * .44, z]], .003, '#8c3a2c')
    add(new T.CylinderGeometry(.018, .018, .12, 10, 1, true, 0, 4).rotateZ(Math.PI / 2), '#d9caa2', mid.x + size.x * .2, box.min.y + .012, z + .012, .8)
  },
  blankshelf: ({ add, stain, box, mid, size }) => {
    stain(mid.x, mid.y - .05, box.min.z + .003, size.x * 1.2, size.y * 1.15, '#171209', true)
    for (let i = 0; i < 6; i++) add(new T.PlaneGeometry(.055, .035), i % 3 ? '#d8cfb4' : '#c9907c', mid.x + size.x * ((i % 3) - 1) * .3 + i * .012, box.min.y + size.y * (.22 + .28 * (i % 3)), box.max.z + .004, .9).rotation.z = Math.sin(i * 5) * .15
  },
  wallclock: ({ add, rod, stain, box, mid, size }) => {
    stain(mid.x + .045, mid.y - .06, box.min.z + .002, size.x * 1.45, size.y * 1.35, '#141008', true)
    add(new T.SphereGeometry(.012, 8, 6), '#54402e', mid.x, box.max.y + .06, box.min.z + .012, .4)
    rod([[mid.x - size.x * .2, box.max.y - .01, box.min.z + .01], [mid.x, box.max.y + .06, box.min.z + .012], [mid.x + size.x * .2, box.max.y - .01, box.min.z + .01]], .003, '#54402e')
  },
  tubstack: ({ add, stain, box, mid, size }) => {
    stain(mid.x, .005, mid.z + .04, size.x * 1.35, size.z * 1.35, '#141008')
    const cloth = new T.TorusKnotGeometry(.05, .017, 48, 6, 2, 3).rotateX(Math.PI / 2).scale(1.4, .55, 1)
    add(cloth, '#9a9584', mid.x + size.x * .12, box.max.y + .02, mid.z, .97)
  },
  tubshelf: ({ rod, box, mid, size }) => {
    const back = box.min.z + .012, y = box.min.y
    for (const u of [-.36, .36]) {
      const x = mid.x + size.x * u
      rod([[x, y, back], [x, y - .2, back]], .008, '#3a342c')
      rod([[x, y - .18, back], [x, y, back + size.z * .7]], .008, '#3a342c')
    }
  },
  tubelight: ({ add, rod, box, mid, size }) => {
    const long = size.x >= size.z
    for (const s of [-1, 1]) add(new T.BoxGeometry(long ? .035 : .07, .05, long ? .07 : .035), '#8f928a', mid.x + (long ? s * size.x / 2 : 0), mid.y, mid.z + (long ? 0 : s * size.z / 2), .5)
    const x = mid.x + (long ? size.x * .42 : 0), z = mid.z + (long ? 0 : size.z * .42)
    rod([[x, box.max.y - .01, z], [x + .07, box.max.y + .08, z + .02], [x + .02, box.max.y + .17, z + .07]], .006, '#1c1b19')
    rod([[x, box.min.y, z], [x + .004, box.min.y - .3, z], [x, box.min.y - .46, z]], .0022, '#b8b09a')
    add(new T.SphereGeometry(.013, 8, 6), '#8c3a2c', x, box.min.y - .47, z, .4)
  },
  trayrack: ({ add, stain, box, mid, size }) => {
    const cloth = new T.PlaneGeometry(.24, .34, 8, 8), at = cloth.attributes.position
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 62) * .012 * (.6 - at.getY(i) * 2))
    cloth.computeVertexNormals()
    add(cloth, '#cfc8b4', box.max.x - .17, box.max.y - .17, box.max.z + .016, .95)
    add(new T.CylinderGeometry(.012, .012, .24, 8).rotateZ(Math.PI / 2), '#cfc8b4', box.max.x - .17, box.max.y, box.max.z + .006, .95)
    stain(mid.x, .006, box.max.z, size.x, .34, '#6e695c')
  },
  tools: ({ add, rod, stain, box, mid, size }) => {
    stain(mid.x + .05, mid.y - .05, box.min.z + .003, size.x * 1.25, size.y * 1.35, '#171209', true)
    for (const u of [-.42, -.14, .14, .42]) add(new T.CylinderGeometry(.006, .006, .04, 6).rotateX(Math.PI / 2), '#54402e', mid.x + size.x * u, box.max.y + .02, box.min.z + .02, .5)
    rod([[mid.x + size.x * .42, box.max.y + .02, box.min.z + .035], [mid.x + size.x * .46, box.max.y - .12, box.min.z + .03], [mid.x + size.x * .39, box.max.y - .2, box.min.z + .03], [mid.x + size.x * .42, box.max.y + .02, box.min.z + .035]], .004, '#8a7440')
  },
  stove: ({ rod, stain, box, mid, size }) => {
    const z = box.max.z + .004
    for (const [u, long] of [[-.28, .34], [.02, .22], [.25, .42]]) stain(mid.x + size.x * u, box.max.y * .82 - long / 2, z, .07, long, '#3a2208', true)
    stain(mid.x, box.max.y + .14, box.min.z + .006, size.x * .8, .32, '#14100c', true)
    for (const s of [0, .016]) rod([[box.max.x - .16, box.max.y + .012, z - .03 - s], [box.max.x + .02, box.max.y + .018, z - .1 - s]], .004, '#b09468')
  },
  stool: ({ add, stain, box, mid, size }) => {
    stain(mid.x, .005, mid.z, size.x * 1.5, size.z * 1.5, '#0c0a08')
    stain(mid.x + .03, box.max.y + .003, mid.z, size.x * .7, size.z * .6, '#a8a294')
    for (let i = 0; i < 4; i++) add(new T.TorusGeometry(.012, .0025, 4, 10).rotateX(Math.PI / 2), '#6a5636', mid.x - size.x * .3 + i * .007, box.max.y + .004 + i * .003, mid.z + size.z * .2)
  },
  sink: ({ add, stain, box, mid, size }) => {
    const z = box.max.z
    add(new T.BoxGeometry(.11, .008, .06), '#8a8f86', box.min.x + .11, box.max.y * .9, z + .012, .95)
    const hang = new T.PlaneGeometry(.11, .19, 6, 6), at = hang.attributes.position
    for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) * 90) * .007 * (.5 - at.getY(i) * 3))
    hang.computeVertexNormals()
    add(hang, '#8a8f86', box.min.x + .11, box.max.y * .9 - .095, z + .02, .95)
    add(new T.BoxGeometry(.075, .028, .048), '#c9a23c', box.max.x - .09, box.max.y * .92, z - .05, .35)
    stain(mid.x, .006, z - .03, size.x * 1.2, .4, '#2a241c')
      },
  chest: ({ add, stain, box, mid, size }) => {
    stain(mid.x, .005, mid.z, size.x * 1.35, size.z * 1.35, '#0c0a08')
    // Iron corner straps, the lid seam, and a hasp with its padlock on the front.
    const z = box.max.z + .004, y = box.min.y + size.y * .68
    add(new T.BoxGeometry(size.x * 1.004, .012, .006), '#2a2019', mid.x, y, z, .8)
    for (const s of [-1, 1]) {
      const x = mid.x + s * (size.x / 2 - .025)
      for (const at of [box.min.y + .04, box.max.y - .04]) add(new T.BoxGeometry(.05, .075, .006), '#4a4d46', x, at, z, .45)
      for (const at of [box.min.y + .02, box.min.y + .06, box.max.y - .02, box.max.y - .06]) add(new T.SphereGeometry(.007, 8, 6), '#8f928a', x, at, z + .004, .35)
    }
    add(new T.BoxGeometry(.04, .09, .006), '#4a4d46', mid.x, y, z + .004, .45)
    add(new T.TorusGeometry(.017, .0045, 6, 14), '#8f928a', mid.x, y - .045, z + .012, .35)
    add(new T.BoxGeometry(.044, .04, .018), '#9a7a34', mid.x, y - .075, z + .012, .35)
  },
  brushwheel: ({ add, stain, box, mid, size }) => {
    // Clippings of bristle and wood dust thrown off the wheel onto the floor in front.
    const z = box.max.z + .06
    stain(mid.x, .005, mid.z, size.x * 1.3, size.z * 1.5, '#0c0a08')
    stain(mid.x, .007, z, size.x, .34, '#7a6440')
    for (let i = 0; i < 70; i++) add(new T.BoxGeometry(.035 + i % 3 * .012, .003, .004), i % 3 ? '#b08d57' : '#d9caa2', mid.x + Math.sin(i * 2.4) * size.x * .5 * (i % 7) / 6, .006 + i % 4 * .001, z + Math.cos(i * 1.7) * .15, .9).rotation.y = i * 1.3
  },
  cordcoil: ({ add, rod, stain, box, mid, size }) => {
    // The coil hangs from a nail; its cut end trails below and it shades the wall behind.
    const back = box.min.z
    stain(mid.x + .04, mid.y - .06, back + .003, size.x * 1.35, size.y * 1.3, '#141008', true)
    add(new T.CylinderGeometry(.008, .008, .08, 8).rotateX(Math.PI / 2), '#54402e', mid.x, box.max.y - .012, back + .04, .5)
    add(new T.SphereGeometry(.014, 8, 6), '#54402e', mid.x, box.max.y - .012, back + .082, .4)
    const z = box.max.z + .004
    rod([[mid.x + size.x * .18, box.min.y + .04, z], [mid.x + size.x * .26, box.min.y - .1, z - .01], [mid.x + size.x * .2, box.min.y - .24, z - .02]], .006, '#c9b896')
    add(new T.CylinderGeometry(.008, .012, .045, 8), '#d9caa2', mid.x + size.x * .2, box.min.y - .26, z - .02, .95)
  },
  sacks: ({ add, rod, stain, box, mid }) => {
    const z = box.max.z + .06
    stain(mid.x, .006, z, .55, .26, '#8a8476')
    for (let i = 0; i < 26; i++) add(new T.TetrahedronGeometry(.004 + i % 4 * .002), '#d9d3c2', mid.x + Math.sin(i * 2.4) * .2 * (i % 5) / 4, .006, z + Math.cos(i * 1.7) * .09, .95)
    add(new T.CylinderGeometry(.04, .032, .11, 12, 1, true).rotateZ(Math.PI / 2), '#9a9c96', mid.x + .2, .04, z + .03, .4)
    rod([[mid.x + .25, .04, z + .03], [mid.x + .34, .045, z + .05]], .008, '#6e4a30')
  },
}

export function dressB1(kind: string, piece: T.Object3D) {
  const build = details[kind]
  if (!build) return
  piece.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(piece)
  if (box.isEmpty()) return
  const add: Add = (geo, color, x, y, z, roughness = .8) => {
    const mesh = new T.Mesh(geo, finish(color, roughness))
    mesh.position.set(x, y, z)
    piece.add(mesh)
    return mesh
  }
  build({
    add, box, size: box.getSize(new T.Vector3()), mid: box.getCenter(new T.Vector3()),
    rod: (points, r, color) => { add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p as [number, number, number])), false, 'catmullrom', .2), points.length * 6, r, 5), color, 0, 0, 0, .55) },
    stain: (x, y, z, w, d, color, upright) => {
      const geo = new T.PlaneGeometry(w, d)
      if (!upright) geo.rotateX(-Math.PI / 2)
      const mesh = new T.Mesh(geo, soft(color))
      mesh.position.set(x, y, z)
      piece.add(mesh)
    },
  })
}
