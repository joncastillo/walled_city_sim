import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { windowMaterials, type WindowMaterials } from '../../north-block/lane-window-maps'
import { windowTypes, type Kit } from '../../north-block/lane-window-types'

// Reusable windows and walls with openings. A window is built facing +z around its own centre and knows nothing
// about the map. Set it on a solid wall (recess 0, the reveal is a rendered surround standing off the face) or
// inside an opening cut by openWall (recess is how far the glass sits behind the face).
export const windowKinds = ['barred', 'steel', 'grille', 'timber', 'shutter'] as const
export type WindowKind = typeof windowKinds[number]

// Width of the surround and its plaster colour.
const trim: Record<WindowKind, { j: number, tone: string }> = {
  barred: { j: .075, tone: '#453e33' }, steel: { j: .06, tone: '#46444a' }, grille: { j: .11, tone: '#575249' },
  timber: { j: .15, tone: '#554a45' }, shutter: { j: .11, tone: '#4e4448' },
}

export function openingOf(kind: WindowKind) {
  const { w, h } = windowTypes[windowKinds.indexOf(kind)]
  return { w, h }
}

const plasters = new Map<string, T.Material>()
// Old cement render: blotched, gritty, streaked from the head. One tile is half a metre.
function plaster(tone: string) {
  let m = plasters.get(tone)
  if (m) return m
  const map = canvasMap(256, 256, c => {
    const r = random(parseInt(tone.slice(1), 16) % 997)
    c.fillStyle = tone; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 110; i++) {
      const x = r() * 256, y = r() * 256, R = 6 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(28,22,14,.34)' : 'rgba(190,180,160,.12)'); g.addColorStop(1, 'rgba(90,80,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 3600; i++) { c.fillStyle = i % 2 ? 'rgba(20,16,10,.3)' : 'rgba(190,182,164,.14)'; c.fillRect(r() * 256, r() * 256, 1.6, 1.6) }
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(24,18,10,.18)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 20 + r() * 80) }
  })
  map.repeat.set(2, 2)
  m = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .95 })
  plasters.set(tone, m)
  return m
}

// A rectangle whose edges wander a little, as hand-laid render does.
function outline(x0: number, y0: number, x1: number, y1: number, wander: number, r: () => number) {
  const s = new T.Shape(), corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  corners.forEach(([ax, ay], k) => {
    const [bx, by] = corners[(k + 1) % 4], n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / .09))
    for (let i = 0; i < n; i++) {
      const t = i / n, d = i ? (r() - .5) * wander : 0
      s[k + i ? 'lineTo' : 'moveTo'](ax + (bx - ax) * t + (ay === by ? 0 : d), ay + (by - ay) * t + (ay === by ? d : 0))
    }
  })
  return s
}

function rect(x0: number, y0: number, x1: number, y1: number) {
  return new T.Path([new T.Vector2(x0, y0), new T.Vector2(x0, y1), new T.Vector2(x1, y1), new T.Vector2(x1, y0)])
}

// A continuous ring of render round the opening. It starts behind the wall face, so no gap can show.
function surround(o: T.Object3D, kind: WindowKind, seed: number) {
  const { w, h } = openingOf(kind), { j, tone } = trim[kind], bevel = .018, inner = bevel - .004
  const shape = outline(-w / 2 - j + bevel, -h / 2 - j + bevel, w / 2 + j - bevel, h / 2 + j - bevel, .016, random(seed))
  shape.holes.push(rect(-w / 2 - inner, -h / 2 - inner - .004, w / 2 + inner, h / 2 + inner))
  const ring = new T.ExtrudeGeometry(shape, { depth: .095, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 })
  const m = new T.Mesh(ring, plaster(tone))
  m.position.z = -.025
  o.add(m)
  // The sill oversails the surround and throws a shadow line under itself. The wire screen has its own ledge.
  if (kind === 'grille') return
  box(o, [0, -h / 2 - .04, .065], [w + j * 1.4, .055, .14], '#3f3a31')
  box(o, [0, -h / 2 - .078, .09], [w + j, .022, .045], '#1f1c17')
}

let shared: WindowMaterials | undefined
// The same sheets as the north block, with the steel window's glass cooled from lilac towards the grey-teal of P24.
function materials() {
  const m = windowMaterials()
  ;(m.steelSheet as T.MeshLambertMaterial).emissive.set('#8fa6ac')
  return m
}
export type WindowOptions = { seed: number, y?: number, recess?: number }

// y is the height of the window centre above the floor, so things that stand on the floor can reach it.
export function windowUnit(o: T.Object3D, kind: WindowKind, { seed, y = 1.55, recess = 0 }: WindowOptions) {
  const m = shared ??= materials(), r = random(seed), { w, h } = openingOf(kind)
  // Parts within the opening move back with the glass; pipes and ledges outside it stay on the face.
  const setBack = (u: number, v: number, out: number) =>
    out < .1 && Math.abs(u) < w / 2 + .05 && Math.abs(v) < h / 2 + .05 ? recess : 0
  const add = (g: T.BufferGeometry, name: keyof WindowMaterials) => o.add(new T.Mesh(g, m[name]))
  const k: Kit = {
    r, yaw: 0, at: (u, out) => [u, out],
    soup: { box(color, x, v, z, sx, sy, sz, yaw = 0) {
      // The surround or the cut wall is the reveal, so the flat reveal strips are not needed.
      if (color === '#2c2721') return
      box(o, [x, v, z - setBack(x, v, z)], [sx, sy, sz], color).rotation.y = yaw
    } },
    pane(name, u, v, out, pw, ph, tile, turn = 0, roll = 0) {
      // The old ragged render sheets are what read as stickers.
      if (name in trim && pw > w && ph > h) return
      const g = new T.PlaneGeometry(pw, ph)
      if (tile) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * pw / tile, uv.getY(i) * ph / tile) }
      add(g.rotateZ(roll).rotateY(turn).translate(u, v, out - setBack(u, v, out)), name)
    },
    drum(u, radius, high) {
      const half = (g: T.BufferGeometry, name: keyof WindowMaterials, at: number) =>
        add(g.scale(1, 1, .55).translate(u, at - y, recess ? .02 : .09), name)
      half(new T.CylinderGeometry(radius, radius, high, 16, 1, false, -Math.PI / 2, Math.PI), 'ribbed', high / 2)
      for (const v of [.06, .5, .96]) half(new T.CylinderGeometry(radius + .008, radius + .008, .025, 16, 1, false, -Math.PI / 2, Math.PI), 'rust', high * v)
      add(new T.CircleGeometry(radius, 16, 0, Math.PI).rotateX(-Math.PI / 2).scale(1, 1, .55).translate(u, high - y, recess ? .02 : .09), 'rust')
    },
  }
  windowTypes[windowKinds.indexOf(kind)].draw(k, 0)
  if (!recess) surround(o, kind, seed)
}

export type Opening = { u: number, y: number, w: number, h: number }

// A wall in one piece with openings cut through it. Its face is z = 0, its foot y = 0, u runs from the middle.
// Every opening is closed behind by a dark board, so no sky or gap shows through. Openings must not overlap
// and must stay inside the wall.
export function openWall(o: T.Object3D, width: number, height: number, thickness: number, openings: Opening[], material: T.Material) {
  const shape = new T.Shape([new T.Vector2(-width / 2, 0), new T.Vector2(width / 2, 0), new T.Vector2(width / 2, height), new T.Vector2(-width / 2, height)])
  for (const { u, y, w, h } of openings) shape.holes.push(rect(u - w / 2, y - h / 2, u + w / 2, y + h / 2))
  const g = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3)
  const wall = new T.Mesh(g.translate(0, 0, -thickness), material)
  o.add(wall)
  for (const { u, y, w, h } of openings) box(o, [u, y, -thickness - .006], [w + .04, h + .04, .012], '#0c0b0a')
  return wall
}
