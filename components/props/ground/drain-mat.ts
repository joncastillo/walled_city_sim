import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lampSmears, puddle } from './index'

// A stamped drain mat (P26): a pale plate pierced by rows of slots with pressed-up lips, a stud between
// each pair, worn unevenly. Water shows black in the holes. Metres, centred, floor at y = 0.

const THICK = .009

function grime(seed: number) {
  return canvasMap(768, 480, c => {
    const r = random(seed)
    c.fillStyle = '#c3bfae'; c.fillRect(0, 0, 768, 480)
    const blot = (x: number, y: number, far: number, tone: string, a: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${tone},${a})`); soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 60; i++) blot(r() * 768, r() * 480, 20 + r() * 80, i % 3 ? '70,60,38' : '222,220,206', .2 + r() * .35)
    // Rust creeps in from the cut edges and out of some holes; damp lies along one side.
    for (let i = 0; i < 90; i++) {
      const t = r(), edge = i % 4
      blot(edge < 2 ? t * 768 : edge === 2 ? 0 : 768, edge < 2 ? edge * 480 : t * 480, 8 + r() * 40, '116,62,24', .4 + r() * .5)
    }
    for (let i = 0; i < 50; i++) blot(r() * 768, r() * 480, 4 + r() * 16, '122,70,28', .5)
    for (let i = 0; i < 16; i++) blot(r() * 300, 300 + r() * 180, 40 + r() * 70, '24,24,18', .4)
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 4 ? `rgba(40,30,16,${.15 + r() * .4})` : 'rgba(240,238,225,.5)'; c.fillRect(r() * 768, r() * 480, 1 + r() ** 3 * 6, 1 + r() ** 3 * 4) }
    c.strokeStyle = 'rgba(230,228,215,.45)'
    for (let i = 0; i < 70; i++) { const x = r() * 768, y = r() * 480; c.lineWidth = .8 + r(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 30); c.stroke() }
  })
}

export function drainMat(wide = .9, long = .55, seed = 61) {
  const g = new T.Group(), r = random(seed)
  const cols = Math.round(wide / .068), rows = Math.round(long / .05)
  const cw = (wide - .04) / cols, ch = (long - .036) / rows
  const rounded = (path: T.Path, x: number, y: number, w: number, h: number, c: number) => {
    path.moveTo(x + c, y); path.lineTo(x + w - c, y); path.quadraticCurveTo(x + w, y, x + w, y + c)
    path.lineTo(x + w, y + h - c); path.quadraticCurveTo(x + w, y + h, x + w - c, y + h)
    path.lineTo(x + c, y + h); path.quadraticCurveTo(x, y + h, x, y + h - c)
    path.lineTo(x, y + c); path.quadraticCurveTo(x, y, x + c, y)
    return path
  }
  const plate = rounded(new T.Shape(), -wide / 2, -long / 2, wide, long, .03) as T.Shape
  const lips: T.BufferGeometry[] = [], studs: T.BufferGeometry[] = []
  const slot = [cw * .34, ch * .56]
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = -wide / 2 + .02 + i * cw + cw * .12, z = -long / 2 + .018 + j * ch + (ch - slot[1]) / 2
    // Trodden most toward the middle; a silted slot here and there shows no hole.
    const trod = Math.max(0, 1 - Math.hypot((x + .08) / wide, z / long) * 2.4)
    const silted = r() < .07
    if (!silted) plate.holes.push(rounded(new T.Path(), x, z, slot[0], slot[1], .004))
    const lip = rounded(new T.Shape(), x - .0045, z - .0045, slot[0] + .009, slot[1] + .009, .007) as T.Shape
    lip.holes.push(rounded(new T.Path(), x, z, slot[0], slot[1], .004))
    const high = .0045 * (1 - trod * .75) * (.6 + r() * .6)
    const raised = new T.ExtrudeGeometry(lip, { depth: high, bevelEnabled: true, bevelSize: .0014, bevelThickness: .0014, bevelOffset: -.0014, bevelSegments: 1, curveSegments: 3 })
    lips.push(raised.translate(0, 0, -THICK - high))
    if (r() < .1) continue
    const size = cw * (.14 + r() * .08), up = .004 + r() * .007 * (1 - trod * .7)
    const stud = new T.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(size, up, size * (1 + r() * .45))
    studs.push(stud.rotateY((r() - .5) * .5).translate(x + slot[0] + (cw - slot[0]) * .52 + (r() - .5) * .006, THICK, -(z + slot[1] / 2 + (r() - .5) * .008)).toNonIndexed())
  }
  const face = new T.ExtrudeGeometry(plate, { depth: THICK, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, -THICK)
  // Shapes are drawn in X and floor Z; turning by +90 degrees lays them down with the extrusion upward.
  const flat = mergeGeometries([face, ...lips]).rotateX(Math.PI / 2)
  const heads = mergeGeometries(studs)
  heads.scale(1, 1, 1)
  const all = mergeGeometries([flat, heads])
  const p = all.attributes.position, uv = all.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    uv.setXY(i, x / wide + .5, .5 - z / long)
    // Bowed by use, one corner kicked up.
    const lift = Math.max(0, x / wide + z / long - .62) ** 2 * .12 + Math.sin(x * 9 + 1) * Math.sin(z * 11) * .0015
    p.setY(i, p.getY(i) + lift + .003)
  }
  all.computeVertexNormals()
  const skin = grime(seed)
  const mat = new T.Mesh(all, new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.5, roughness: .36, metalness: .35, envMap: lampSmears(), envMapIntensity: .3 }))
  mat.castShadow = mat.receiveShadow = true
  g.add(mat)
  // The sodden gap under it.
  const under = new T.Mesh(new T.PlaneGeometry(wide - .012, long - .012).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#0b0a07', roughness: .1, metalness: .3 }))
  under.position.y = .0028
  g.add(under)
  for (const [x, z, w, d] of [[-.34, .5, .3, .18], [.2, .52, .36, .16], [-.52, -.1, .14, .3]]) {
    const pool = puddle(w * wide, d * long * 2, seed + Math.round(x * 90), .5)
    pool.position.set(x * wide, -.002, z * long)
    g.add(pool)
  }
  return g
}
