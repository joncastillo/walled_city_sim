import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { clothWear } from '../../../../../../../components/household/utensil-rail/wear'

const base = { steel: '#a6a49a', bamboo: '#bc894b', lacquer: '#753829', black: '#393634' }
const finishes = new Map<string, T.Material>()

export function railFinish(kind: keyof typeof base) {
  if (!finishes.has(kind)) {
    const steel = kind === 'steel'
    const r = random(122 + kind.length)
    const map = canvasMap(256, 256, c => {
      c.fillStyle = base[kind]
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 1700; i++) {
        const length = 1 + r() ** 3 * 36
        c.fillStyle = i % 3 ? '#32150819' : '#fff1c825'
        c.fillRect(r() * 256, r() * 256, steel ? length : .9, steel ? .7 : length)
      }
      for (let i = 0; i < 380; i++) {
        const x = r() * 256, y = i % 2 ? r() ** 3 * 128 : 256 - r() ** 3 * 128
        const size = 1 + r() ** 4 * 16
        const stain = c.createRadialGradient(x, y, 0, x, y, size)
        stain.addColorStop(0, '#4b260d72')
        stain.addColorStop(1, '#60350f00')
        c.fillStyle = stain
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      if (kind === 'lacquer') {
        c.fillStyle = '#d6a76899'
        for (let i = 0; i < 86; i++) c.fillRect(r() * 256, 60 + r() * 132, r() * 3, r() * 11)
      }
    })
    finishes.set(kind, new T.MeshPhongMaterial({
      map, shininess: steel ? 42 : 13, specular: steel ? '#95918a' : '#393129',
    }))
  }
  return finishes.get(kind)!
}

export function railCloth(g: T.Group, x: number, y: number, z: number) {
  const map = canvasMap(192, 512, c => {
    c.fillStyle = '#d5c7ab'
    c.fillRect(0, 0, 192, 512)
    for (let i = 0; i < 512; i++) {
      c.fillStyle = i % 2 ? '#fffcdd35' : '#57473624'
      c.fillRect(0, i, 192, 1)
      c.fillRect(i, 0, 1, 512)
      if (i % 32 < 3 || i % 32 === 6) {
        c.fillStyle = '#29497696'
        c.fillRect(0, i, 192, 1)
        c.fillRect(i, 0, 1, 512)
      }
    }
    c.globalAlpha = .28
    clothWear(c, 'dirty')
    c.globalAlpha = 1
    c.strokeStyle = '#6a553f'
    c.setLineDash([2, 2])
    c.strokeRect(4, 4, 184, 504)
  })
  const sheet = new T.PlaneGeometry(.206, 1, 40, 32)
  const { position, uv } = sheet.attributes
  // Eight chords around the bar, twelve rows down each unequal tail.
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / 41)
    const u = position.getX(i)
    const angle = T.MathUtils.clamp((row - 16) / 4, -1, 1) * Math.PI / 2
    const t = Math.max(0, Math.abs(row - 16) - 4) / 12
    const fold = Math.sin(109 * u + t) + .45 * Math.sin(173 * u)
    const drop = t * ((row > 16 ? .285 : .213) + .19 * u + .003 * fold)
    position.setXYZ(i, u + .007 * t, .0095 * Math.cos(angle) - drop,
      .0095 * Math.sin(angle) + t * (.009 * fold + .008))
    uv.setY(i, .43 + (.0095 * angle + Math.sign(angle) * drop) / .55)
  }
  sheet.computeVertexNormals()
  const towel = new T.Mesh(sheet, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  towel.name = 'Checked tea towel'
  towel.position.set(x, y, z)
  g.add(towel)
}
