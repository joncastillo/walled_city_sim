import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { layout } from './layout'
import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'

function rollers(g: T.Group) {
  const x = -layout.depth + .19
  const z = .99
  const rim = [[0, .891], [.116, .891], [.13, .902], [.142, .963], [.134, .963], [.122, .909], [0, .909]]
  const tray = new T.Mesh(new T.LatheGeometry(rim.map(([r, y]) => new T.Vector2(r, y)), 24), nickel)
  tray.position.set(x, 0, z)
  g.add(tray)
  const rng = random(75)
  for (let i = 0; i < 10; i++) {
    const a = 2.4 * i
    const cx = x + .03 * Math.sqrt(i) * Math.cos(a)
    const cz = z + .03 * Math.sqrt(i) * Math.sin(a)
    const end = .98 + .035 * rng()
    const dx = .024 * Math.cos(a), dz = .024 * Math.sin(a)
    rod(g, [cx, .91, cz], [cx + dx, end, cz + dz], .019, ['#aa251a', '#c68b65', '#502822'][i % 3], 10)
    rod(g, [cx + dx, end, cz + dz], [cx + dx, end + .002, cz + dz], .013, '#37201a', 10)
  }
}

export function styling(g: T.Group) {
  rollers(g)
  styleCards(g)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = '#f5e8d3'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#58719a'
    for (const x of [9, 16, 100, 116]) c.fillRect(x, 0, x === 16 || x === 100 ? 12 : 3, 128)
    c.fillStyle = '#58433026'
    for (let y = 0; y < 128; y += 2) c.fillRect(0, y, 128, 1)
  })
  const cloth = new T.MeshLambertMaterial({ map, side: T.DoubleSide })
  const geo = new T.PlaneGeometry(1, 1, 26, 14)
  const pos = geo.getAttribute('position')
  // The striped towel folds over the padded back, clear of the headrest.
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) + .5
    const a = Math.PI * Math.max(0, Math.min(1, (v - .42) / .32))
    const drop = Math.max(0, .42 - v, v - .74) * .85
    const fold = .012 * Math.cos(21 * u + v) + .006 * Math.sin(36 * u - v)
    pos.setXYZ(i, layout.chairX + .288 - .052 * ((.146 + u * .189) / .269) ** 2 + (.093 + fold) * Math.cos(a) - .18 * drop,
      1.043 + .086 * Math.sin(a) - drop + .009 * u, layout.seats[1] + .146 + u * .189)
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
      c.translate(64 + 128 * (i % 7), i < 7 ? 64 : 192)
      c.rotate((rng() - .5) * .09)
      c.fillStyle = '#efddba'
      c.fillRect(-55, -59, 110, 118)
      c.fillStyle = ['#b28468', '#bfaba0', '#98949a'][i % 3]
      c.fillRect(-50, -54, 100, 106)
      const hair = i % 4 ? '#251b19' : '#43312b'
      oval(0, -5, 30 + rng() * 11, 36 + rng() * 13, hair)
      oval(0, 44, 38, 10, i % 2 ? '#84443b' : '#e3c3ae')
      oval(0, 7, 21, 28, '#d69776')
      for (let j = 0; j < 9; j++) {
        const a = j * Math.PI / 8
        oval(30 * Math.cos(a), -6 - 23 * Math.sin(a), 12, 9 + 14 * rng(), hair)
      }
      for (const x of [-9, 9]) oval(x, 8, 4, 2, hair)
      oval(0, 23, 6, 2, '#9b4437')
      c.restore()
    }
  })
  const cards = new T.Mesh(new T.PlaneGeometry(1.02, .29),
    new T.MeshLambertMaterial({ map, alphaTest: .5 }))
  cards.rotation.y = Math.PI / 2
  cards.position.set(-layout.depth + .006, 2.115, .85)
  g.add(cards)
}
