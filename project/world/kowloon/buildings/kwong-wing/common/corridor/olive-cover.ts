import * as T from 'three'
import { canopy, girth, strapAt } from '../../../../../../components/household/umbrella/canopy'

const tau = Math.PI * 2
const { lerp, smoothstep } = T.MathUtils

// Keep each panel's worn stripe on its ridge as the cloth winds around the stick.
// The panel edges take up different amounts of slack near the tie.
function pleat(u: number, t: number, drop: number, beltRadius: number) {
  const a = u * tau
  const phase = (u * 8 - .3125) * tau
  const ridge = (.5 + .5 * Math.cos(phase + .47 * (1 - Math.cos(phase)))) ** 1.5
  const twist = 1.28 * t + .11 * Math.sin(7 * t + a * 2) + .04 * Math.sin(18 * t - a * 3)
  const angle = a + twist
  const slack = .09 * Math.sin(3 * a + 14 * t) + .055 * Math.sin(5 * a - 19 * t)
  const distance = Math.abs(t - strapAt) * drop
  const bound = 1 - smoothstep(distance, .012, .054)
  const gather = smoothstep(t, .91, 1)
  const scallop = (.006 + .003 * Math.sin(3 * a)) * (.5 - .5 * Math.cos(phase))
  const dip = scallop * (1 - smoothstep(t, 0, .08))
  const hem = .00085 * Math.exp(-(((t * drop - .003) / .002) ** 2))
  const wrinkle = .0016 * Math.sin(97 * t + 5 * a) * Math.exp(-distance * 16)
  const loose = girth(t) * (.77 + .38 * ridge + slack * (1 - t)) + wrinkle + hem
  const tied = beltRadius - .00045 - .0018 * (1 - ridge)
  const radius = lerp(lerp(loose, tied, bound), .0076, gather)
  const shade = (.68 + .63 * ridge) * (1 - .22 * bound)
  return { x: Math.sin(angle) * radius, z: Math.cos(angle) * radius, y: -t * drop - dip, shade }
}

export function oliveCover(g: T.Group, top: number, drop: number, beltRadius: number, steel: T.Material, rubber: T.Material) {
  const { mesh } = canopy('#6e6648', drop, 4)
  // Extra rings roll the scalloped hem and keep both edges of the tie clear.
  const rows = [0, .0015 / drop, .003 / drop, .005 / drop, .007 / drop]
  for (let i = 1; i <= 50; i++) rows.push(i / 50)
  const around = 128
  const cloth = new T.CylinderGeometry(1, 1, drop, around, rows.length - 1, true)
  const { position, uv } = cloth.attributes
  const shades = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const u = (i % (around + 1)) / around
    const t = rows[Math.floor(i / (around + 1))]
    const p = pleat(u, t, drop, beltRadius)
    position.setXYZ(i, p.x, p.y, p.z)
    uv.setXY(i, u, 1 - t)
    shades.fill(p.shade, i * 3, i * 3 + 3)
  }
  cloth.setAttribute('color', new T.BufferAttribute(shades, 3))
  cloth.computeVertexNormals()
  mesh.geometry.dispose()
  mesh.geometry = cloth
  mesh.position.y = top
  g.add(mesh)

  // Only the exposed part of each rib projects above its pocket.
  const pin = new T.CylinderGeometry(.0013, .0016, .007, 10, 1, true)
  const cap = new T.LatheGeometry([
    new T.Vector2(.0013, 0), new T.Vector2(.0027, .0007), new T.Vector2(.003, .0025),
    new T.Vector2(.0026, .0048), new T.Vector2(.0015, .006), new T.Vector2(0, .0064),
  ], 12)
  for (let i = 0; i < 8; i++) {
    const { x, z } = pleat((i + .3125) / 8, 0, drop, beltRadius)
    const rib = new T.Mesh(pin, steel)
    const bead = new T.Mesh(cap, rubber)
    rib.position.set(x, top + .0035, z)
    bead.position.set(x, top + .007, z)
    g.add(rib, bead)
  }
}
