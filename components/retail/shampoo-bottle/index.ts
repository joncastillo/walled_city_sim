import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'

// An oval plastic shampoo bottle: waisted shoulders, ribbed screw cap, a label from its own picture wrapped on the
// front, dust on top. About .07 wide, .05 deep and .2 high. Base at the origin, label toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export const shampooKinds = ['egg', 'herbal', 'rose'] as const
export type ShampooKind = typeof shampooKinds[number]

const looks: Record<ShampooKind, { plastic: string, cap: string }> = {
  egg: { plastic: '#d9b654', cap: '#a02a1c' },
  herbal: { plastic: '#4f7a5a', cap: '#d8c894' },
  rose: { plastic: '#c9807c', cap: '#e4dccb' },
}
const DEPTH = .72

const points = (list: [number, number][]) => list.map(([x, y]) => new T.Vector2(x, y))
let shell: T.BufferGeometry | undefined, wrap: T.BufferGeometry | undefined, screw: T.BufferGeometry | undefined
const made = new Map<string, T.Material>()

function finish(key: string, make: () => T.Material) {
  let material = made.get(key)
  if (!material) made.set(key, material = make())
  return material
}

function body() {
  if (shell) return shell
  shell = new T.LatheGeometry(points([[0, .006], [.026, .002], [.031, 0], [.0338, .005], [.0345, .016], [.033, .045], [.0322, .07],
    [.033, .1], [.0345, .128], [.0338, .142], [.03, .154], [.022, .162], [.0145, .167], [.0132, .17], [.0132, .18], [0, .18]]), tier === 'low' ? 16 : 32)
  const at = shell.attributes.position, shade = new Float32Array(at.count * 3)
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    // Grime where thumbs meet the foot, dust on the shoulders.
    const tone = 1 - .2 * Math.max(0, 1 - y / .02) - .28 * Math.max(0, 1 - Math.abs(y - .158) / .014)
    shade.set([tone, tone, tone * .98], i * 3)
  }
  shell.setAttribute('color', new T.BufferAttribute(shade, 3))
  return shell
}

export function shampooBottle(kind: ShampooKind, seed = 1) {
  const g = new T.Group(), r = random(seed * 191 + 7), { plastic, cap } = looks[kind]
  const flask = new T.Mesh(body(), finish(kind, () => new T.MeshPhongMaterial({ color: plastic, vertexColors: true, shininess: 48, specular: '#3c382f' })))
  flask.scale.z = DEPTH
  wrap ??= new T.CylinderGeometry(.0353, .0353, .074, 24, 1, true, -1.15, 2.3)
  const label = new T.Mesh(wrap, finish('label' + kind, () => new T.MeshLambertMaterial({ map: bakedMap(maps, kind, true) })))
  label.scale.z = DEPTH
  label.position.y = .083 + (r() - .5) * .006
  label.rotation.z = (r() - .5) * .03
  if (!screw) {
    screw = new T.CylinderGeometry(.0168, .0178, .027, 40, 1)
    // Ribs for wet fingers: every other edge of the wall stands proud.
    const at = screw.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), step = Math.round(Math.atan2(x, z) / (Math.PI * 2) * 40)
      if (step % 2) at.setXYZ(i, x * .93, at.getY(i), z * .93)
    }
    screw.computeVertexNormals()
  }
  const lid = new T.Mesh(screw, finish('cap' + kind, () => new T.MeshPhongMaterial({ color: cap, flatShading: true, shininess: 30 })))
  lid.position.y = .192
  lid.rotation.y = r() * 6.3
  g.add(flask, label, lid)
  return g
}
