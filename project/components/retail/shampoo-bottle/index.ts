import * as T from 'three'
import { bakedMap } from '../../../materials/pbr/maps'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { bottleShell } from './shell'

// An oval plastic shampoo bottle: flat front and back, waisted wall, sloped shoulders, a neck collar and a ribbed
// screw cap. The label from its own picture is part of the bottle's surface, not a second skin around it.
// About .07 wide, .05 deep and .21 high. Base at the origin, label toward +Z.

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export const shampooKinds = ['egg', 'herbal', 'rose'] as const
export type ShampooKind = typeof shampooKinds[number]

const looks: Record<ShampooKind, { plastic: string, cap: string }> = {
  egg: { plastic: '#e8dab0', cap: '#dca72c' },
  herbal: { plastic: '#4f7a5a', cap: '#d8c894' },
  rose: { plastic: '#c9807c', cap: '#e4dccb' },
}

const shells = new Map<ShampooKind, ReturnType<typeof bottleShell>>()
const made = new Map<string, T.Material>()
let screw: T.BufferGeometry | undefined, wear: T.Texture | undefined

function finish(key: string, make: () => T.Material) {
  let material = made.get(key)
  if (!material) made.set(key, material = make())
  return material
}

// Handled plastic: faint mottling, upright scuffs from the carton and specks of dust. It tints the body colour.
function scuffs() {
  return wear ??= canvasMap(512, 256, c => {
    const r = random(8821)
    c.fillStyle = '#f6f4f0'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = `rgba(110,92,66,${.015 + r() * .025})`
      c.beginPath()
      c.ellipse(r() * 512, r() * 256, 3 + r() * 14, 3 + r() * 20, 0, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 130; i++) {
      c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.8)' : 'rgba(90,76,54,.22)'
      c.lineWidth = .5 + r()
      const x = r() * 512, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 8, y + 4 + r() * 22)
      c.stroke()
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(80,68,48,${.1 + r() * .3})`
      c.fillRect(r() * 512, r() * 256, 1, 1)
    }
  })
}

function cap() {
  if (screw) return screw
  // A skirt ring, a ledge, the gripping wall and a dished top. It starts just clear of the neck.
  const profile = [[0, .1789], [.0164, .1789], [.0178, .1802], [.0177, .1836], [.0166, .1844], [.0170, .1854],
    [.0164, .2028], [.0154, .2048], [.0128, .2056], [.0112, .2047], [0, .2047]].map(([x, y]) => new T.Vector2(x, y))
  screw = new T.LatheGeometry(profile, tier === 'low' ? 40 : 80)
  // Ribs for wet fingers: every other upright of the gripping wall stands proud.
  const at = screw.attributes.position, round = tier === 'low' ? 40 : 80
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i)
    if (y > .185 && y < .203 && Math.floor(i / profile.length) % 2 && Math.floor(i / profile.length) < round)
      at.setXYZ(i, at.getX(i) * .945, y, at.getZ(i) * .945)
  }
  return screw
}

export function shampooBottle(kind: ShampooKind, seed = 1) {
  const g = new T.Group(), r = random(seed * 191 + 7), look = looks[kind]
  let shell = shells.get(kind)
  if (!shell) shells.set(kind, shell = bottleShell(look.plastic, tier === 'low'))
  const flask = new T.Mesh(shell.body, finish('plastic', () =>
    new T.MeshPhongMaterial({ map: scuffs(), vertexColors: true, shininess: 48, specular: '#3c382f' })))
  // Some labels have yellowed on the shelf.
  const faded = r() < .35
  const label = new T.Mesh(shell.label, finish('label' + kind + faded, () =>
    new T.MeshLambertMaterial({ map: bakedMap(maps, kind, true), color: faded ? '#dccaa2' : '#ffffff' })))
  const lid = new T.Mesh(cap(), finish('cap' + kind, () => new T.MeshPhongMaterial({
    color: look.cap, map: scuffs(), flatShading: true, shininess: 30,
  })))
  lid.rotation.y = r() * 6.3
  g.add(flask, label, lid)
  return g
}
