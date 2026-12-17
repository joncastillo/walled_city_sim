import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { layout } from './layout'
import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'

function rollers(g: T.Group) {
  const x = -layout.depth + .19
  const z = .99
  const rim = [[0, .891], [.12, .891], [.13, .896], [.134, .905], [.138, .957],
    [.142, .959], [.142, .962], [.139, .964], [.136, .962], [.132, .906], [.124, .895], [0, .895]]
  const tray = new T.Mesh(new T.LatheGeometry(rim.map(([r, y]) => new T.Vector2(r, y)), 36), nickel)
  tray.position.set(x, 0, z)
  g.add(tray)
  const rng = random(75)
  for (let i = 0; i < 10; i++) {
    const upper = i >= 6
    const a = upper ? (i - 6) * Math.PI / 2 + .35 : i * Math.PI / 3
    const radius = upper ? .077 : .085
    const cx = x + radius * Math.cos(a), cz = z + radius * Math.sin(a)
    const skew = a + .46 * (rng() - .5)
    const dx = -.035 * Math.sin(skew), dz = .035 * Math.cos(skew)
    const y = upper ? .952 : .915
    const lift = upper ? .002 + .004 * rng() : .001
    rod(g, [cx - dx, y - lift, cz - dz], [cx + dx, y + lift, cz + dz],
      .019, ['#aa251a', '#c68b65', '#502822'][i % 3], 12)
    rod(g, [cx - dx * 1.02, y - lift * 1.02, cz - dz * 1.02],
      [cx + dx * 1.02, y + lift * 1.02, cz + dz * 1.02], .013, '#37201a', 12)
  }
}

export function styling(g: T.Group) {
  rollers(g)
  styleCards(g)
  const map = canvasMap(384, 512, c => {
    c.scale(3, 4)
    c.fillStyle = '#e4dbc8'
    c.fillRect(0, 0, 128, 128)
    const blue = c.createLinearGradient(0, 0, 0, 128)
    blue.addColorStop(0, '#8b95a9')
    blue.addColorStop(.38, '#526d99')
    blue.addColorStop(1, '#7789ab')
    c.fillStyle = blue
    c.fillRect(5, 0, 40, 128)
    c.fillRect(101, 0, 19, 128)
    const rng = random(42)
    for (let i = 0; i < 28000; i++) {
      c.fillStyle = i % 3 ? '#fff5df24' : '#44382c24'
      c.fillRect(rng() * 128, rng() * 128, .4 + rng() * .65, .32)
    }
    c.fillStyle = '#b9aa94'
    for (const y of [1, 124]) c.fillRect(0, y, 128, 3)
  })
  const cloth = new T.MeshPhongMaterial({ map, bumpMap: map, bumpScale: .0005, specular: 0x090807, side: T.DoubleSide })
  const geo = new T.PlaneGeometry(1, 1, 38, 28)
  const pos = geo.getAttribute('position')
  // The striped towel folds over the padded back, clear of the headrest.
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) + .5
    const a = Math.PI * Math.max(0, Math.min(1, (v - .42) / .32))
    const back = Math.max(0, (.42 - v) / .42)
    const front = Math.max(0, (v - .74) / .26)
    const drop = back * (.425 + .085 * u) + front * .19
    const span = .245 + .064 * back + .022 * front
    const offset = .11 + u * span - .035 * back
    const pinch = Math.exp(-((u - .18 + .12 * back) ** 2) / .006)
    const fold = (.009 + .014 * back) * Math.cos(12 * u + 2 * v)
      + .017 * pinch + .004 * Math.sin(32 * u - 5 * v)
    const hem = back ** 4 * (.012 * Math.sin(13 * u + .8) + .014 * pinch)
    pos.setXYZ(i, layout.chairX + .288 - .052 * (offset / .269) ** 2 + (.093 + fold) * Math.cos(a) - .18 * drop,
      1.043 + .086 * Math.sin(a) - drop + .009 * u + hem, layout.seats[1] + offset)
  }
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, cloth))
}

function styleCards(g: T.Group) {
  const rng = random(1989)
  const map = canvasMap(896, 256, c => {
    function oval(x: number, y: number, rx: number, ry: number, color: string) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI)
      c.fill()
    }
    for (let i = 0; i < 14; i++) {
      c.save()
      const column = i % 7
      c.translate(61 + 116 * column + (column === 6 ? 76 : 0) + (rng() - .5) * 12,
        (i < 7 ? 65 : 190) + (rng() - .5) * 21)
      c.rotate((rng() - .5) * .29)
      c.scale(.72 + rng() * .18, .74 + rng() * .15)
      c.fillStyle = '#efddba'
      c.fillRect(-55, -59, 110, 118)
      c.fillStyle = ['#b28468', '#bfaba0', '#98949a'][i % 3]
      c.fillRect(-50, -54, 100, 106)
      const hair = i % 4 ? '#251b19' : '#43312b'
      const width = 24 + rng() * 15
      const length = rng() * 26
      oval(0, -4 + length / 2, width + 3, 34 + length / 2, hair)
      oval(0, 44, 38, 10, i % 2 ? '#84443b' : '#e3c3ae')
      oval(0, 7, 21, 28, '#d69776')
      for (let j = 0; j < 9; j++) {
        const a = j * Math.PI / 8
        oval(width * Math.cos(a), -6 - 23 * Math.sin(a), 10, 8 + 13 * rng(), hair)
      }
      for (const x of [-9, 9]) oval(x, 8, 4, 2, hair)
      oval(0, 23, 6, 2, '#9b4437')
      c.restore()
    }
  })
  // Keep the exposed wall between prints when salonFinishes clones the material.
  const cards = new T.Mesh(new T.PlaneGeometry(1.16, .29),
    new T.MeshStandardMaterial({ map, roughness: .62, alphaTest: .5 }))
  cards.rotation.y = Math.PI / 2
  cards.position.set(-layout.depth + .006, 2.115, .85)
  g.add(cards)
}
