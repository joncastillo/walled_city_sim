import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A standing street pigeon about 0.3 m from beak to tail, as one mesh. Origin between its feet; it faces +z.
const plumage = [
  { body: '#737b86', wing: '#8d949c', head: '#4a525c' },
  { body: '#5d626b', wing: '#656a72', head: '#3c4249' },
  { body: '#d5d2c8', wing: '#dedbd2', head: '#cfccc2' },
  { body: '#7c6252', wing: '#94795f', head: '#5e4a40' },
  { body: '#6b737d', wing: '#878e97', head: '#39434c' },
]

function tinted(geometry: T.BufferGeometry, colour: (x: number, y: number, z: number) => string) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const at = flat.attributes.position, colours = new Float32Array(at.count * 3), c = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const speckle = .93 + .14 * Math.abs(Math.sin(x * 911 + y * 733 + z * 577))
    c.set(colour(x, y, z)).multiplyScalar(speckle).toArray(colours, i * 3)
  }
  flat.setAttribute('color', new T.BufferAttribute(colours, 3))
  flat.deleteAttribute('uv')
  return flat
}

// A body of revolution from tail to breast, lifted toward the front.
function body() {
  const outline = [[0, -.09], [.022, -.078], [.04, -.045], [.052, 0], [.054, .03], [.045, .058], [.028, .074], [0, .08]]
  const geometry = new T.LatheGeometry(outline.map(([r, y]) => new T.Vector2(r, y)), 14)
  geometry.rotateX(Math.PI / 2)
  geometry.scale(.92, 1, 1)
  geometry.rotateX(-.32)
  return geometry.translate(0, .092, 0)
}

function build(kind: number) {
  const { body: coat, wing, head } = plumage[kind]
  const pale = kind === 2
  const parts: T.BufferGeometry[] = [tinted(body(), (_, y) => y < .075 ? (pale ? coat : '#8f949a') : coat)]
  const add = (geometry: T.BufferGeometry, colour: string) => parts.push(tinted(geometry, () => colour))
  // The neck, with the green and purple sheen of a town bird, and the head.
  const neck = new T.CylinderGeometry(.02, .036, .07, 12, 4, true).rotateX(.42).translate(0, .143, .056)
  parts.push(tinted(neck, (_, y) => pale ? coat : y > .15 ? '#3f6a5a' : y > .128 ? '#60506e' : coat))
  add(new T.SphereGeometry(.024, 12, 9).scale(.92, .95, 1.1).translate(0, .18, .076), head)
  add(new T.ConeGeometry(.0065, .026, 6).rotateX(Math.PI / 2 + .25).translate(0, .176, .112), '#35302c')
  add(new T.SphereGeometry(.0058, 6, 5).scale(1.3, .8, 1).translate(0, .184, .102), '#d8d4ca')
  for (const s of [-1, 1]) {
    add(new T.SphereGeometry(.0055, 6, 5).translate(s * .0195, .185, .086), '#c8641f')
    add(new T.SphereGeometry(.0028, 5, 4).translate(s * .0238, .1852, .0878), '#141210')
    // The folded wing lies over the flank and crosses the other at the rump.
    const folded = new T.SphereGeometry(.05, 14, 8).scale(.2, .6, 1.55).rotateY(s * .11).rotateX(-.3).translate(s * .045, .1, -.022)
    parts.push(tinted(folded, (_, y, z) => !pale && z < -.04 && Math.abs(((z - y * .6) * 1000 % 30 + 30) % 30 - 15) < 6 ? '#2b2e33'
      : z < -.085 ? '#3b3e44' : wing))
    add(new T.CylinderGeometry(.0045, .0038, .046, 5).translate(s * .019, .025, .004), '#a4514a')
    for (const [turn, lean] of [[0, 0], [.6, 0], [-.6, 0], [Math.PI, 0]])
      add(new T.CylinderGeometry(.0026, .0012, .024, 4).rotateX(Math.PI / 2 + lean).translate(0, 0, .012)
        .rotateY(turn).translate(s * .019, .0032, .004), '#a4514a')
  }
  const tail = new T.CylinderGeometry(.018, .033, .095, 10, 3).scale(1, 1, .26).rotateX(-Math.PI / 2 - .2).translate(0, .061, -.11)
  parts.push(tinted(tail, (_, _y, z) => z < -.135 ? '#26282c' : coat))
  const whole = mergeGeometries(parts)!
  parts.forEach(part => part.dispose())
  return whole
}

const cache = new Map<number, T.BufferGeometry>()
let finish: T.MeshStandardMaterial | undefined

export function pigeon(kind: number) {
  const key = kind % plumage.length
  if (!cache.has(key)) cache.set(key, build(key))
  finish ??= new T.MeshStandardMaterial({ vertexColors: true, roughness: .72 })
  return new T.Mesh(cache.get(key)!, finish)
}
