import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { rod, random } from '../../../../../engine/objects'
import { layout } from './layout'
import cardsUrl from './style-cards.webp?url'
import { nickel } from './chair'
import { canvasMap } from '../../../../materials/canvas-map'
import { hairCurler } from '../../../../components/props/hair-curler'

function rollers(g: T.Group) {
  // Far enough out that the tray's rim clears the mirror frame.
  const x = -layout.depth + .215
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
    const y = upper ? .952 : .915
    const curler = hairCurler(['#aa251a', '#c68b65', '#8a4a3c'][i % 3], .072, upper ? .017 : .019)
    curler.position.set(cx, y, cz)
    curler.rotation.set(0, Math.PI / 2 - skew + Math.PI / 2, (rng() - .5) * (upper ? .16 : .05))
    g.add(curler)
  }
}

export function styling(g: T.Group, seat = layout.seats[0]) {
  const said = sections(g)
  rollers(g)
  said('shop-curlers')
  styleCards(g)
  said('shop-style-cards')
  // Estimated 460 x 920 mm towel. Fade the dye towards the bound ends.
  const map = canvasMap(256, 512, c => {
    c.scale(256 / 460, 512 / 920)
    c.fillStyle = '#fff9ea'
    c.fillRect(0, 0, 460, 920)
    const blue = c.createLinearGradient(0, 0, 0, 920)
    blue.addColorStop(0, '#a6adc9')
    blue.addColorStop(.21, '#657ebc')
    blue.addColorStop(.64, '#586fa6')
    blue.addColorStop(1, '#969fc2')
    c.fillStyle = blue
    const rng = random(42)
    for (let y = 0; y < 920; y += 2) {
      const drift = 2 * Math.sin(y / 67) + Math.sin(y / 18)
      for (const [x, width] of [[46, 12], [82, 164], [363, 21]])
        c.fillRect(x + drift + rng(), y, width + 3 * rng(), 2.2)
    }
    // Uneven dye and short tufts, baked once at roughly 2 mm per texel.
    for (let i = 0; i < 2900; i++) {
      c.fillStyle = i % 3 ? '#fff4dc13' : '#65516612'
      c.beginPath()
      c.ellipse(rng() * 460, rng() * 920, 3 + rng() * 8, 5 + rng() * 14, rng() - .5, 0, 2 * Math.PI)
      c.fill()
    }
    for (let i = 0; i < 32000; i++) {
      c.fillStyle = i % 3 ? '#fff5df52' : '#44382c40'
      c.fillRect(rng() * 460, rng() * 920, 1 + rng() * 3, 1.6)
    }
    for (const y of [0, 883]) {
      c.fillStyle = '#c9898180'
      c.fillRect(0, y, 460, 37)
      c.fillStyle = '#fff2d888'
      c.fillRect(0, y + 5, 460, 2)
      c.fillRect(0, y + 31, 460, 2)
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  // Terry loops stand up all over, in short rows, and the cloth catches the light on each.
  const nap = canvasMap(256, 512, c => {
    const rng = random(77)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 512)
    for (let y = 1; y < 512; y += 4) for (let x = (y % 8) / 2; x < 256; x += 4) {
      const t = rng() * 90 | 0
      c.fillStyle = `rgb(${150 + t},${150 + t},${150 + t})`; c.beginPath(); c.arc(x + rng(), y + rng(), 1.5, 0, 7); c.fill()
    }
  })
  nap.colorSpace = T.NoColorSpace
  const cloth = new T.MeshStandardMaterial({
    map, roughness: .96, bumpMap: nap, bumpScale: 2.2,
    vertexColors: true, side: T.DoubleSide,
  })
  const geo = new T.PlaneGeometry(1, 1, 40, 32)
  const pos = geo.getAttribute('position')
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  geo.setAttribute('color', colors)
  // Inferred drape. Gather under the headrest and fan out towards the free corners.
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) + .5
    const a = Math.PI * Math.max(0, Math.min(1, (v - .42) / .32))
    const back = Math.max(0, (.42 - v) / .42)
    const front = Math.max(0, (v - .74) / .26)
    const fall = back + front
    const drop = back * (.36 - .18 * u) + front * (.251 + .18 * u)
    // A doubled fold opens diagonally from the headrest as the cloth falls.
    const tuck = u - .08 + .22 * back - .06 * front
    const crease = Math.exp(-(tuck ** 2) / .0018)
    const ridge = Math.exp(-((tuck + .075) ** 2) / .004)
    const pleat = Math.exp(-((u - .32 + .08 * fall) ** 2) / .003)
    const curl = T.MathUtils.smoothstep(-u, .4, .5)
    const edge = T.MathUtils.smoothstep(u, .43, .5)
    const wave = Math.sin(16 * u + 3.7 * back - front + .9 * Math.sin(8 * u))
    const offset = .07 + u * (.412 + .04 * fall) - .154 * back + .012 * front
      + .037 * ridge + .029 * curl - .016 * edge
    const fold = (.009 + .009 * fall) * wave + (.02 + .019 * fall) * ridge
      - .006 * crease + .022 * pleat + .026 * back ** 3
      + (.018 + .014 * fall) * curl + .012 * edge + .003 * Math.cos(39 * u - 7 * v)
    const hem = fall ** 4 * (.014 * Math.sin(13 * u + .8) + .023 * crease + .026 * curl + .009 * pleat)
    const side = Math.min(1, (offset / .269) ** 2)
    const crown = Math.sin(a)
    const x = .284 - .05 * side + (.097 + fold) * Math.cos(a) - .197 * drop
    const y = 1.043 + (.067 + .012 * side + .004 * wave + .01 * pleat + .012 * ridge) * crown
      - drop - .022 * side + hem
    pos.setXYZ(i, layout.chairX + x, y, seat + offset)

    const contact = crown * T.MathUtils.smoothstep(.17 - Math.abs(offset), 0, .09)
    const shade = .98 + .08 * wave + .06 * ridge - .53 * crease - .38 * contact
      - .22 * Math.exp(-((u - .26 + .08 * fall) ** 2) / .0015) - .14 * curl
    colors.setXYZ(i, shade + .075 * fall, shade, shade - .038 * fall)
  }
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, cloth))
  // A doubled, stitched binding round all four edges gives the towel its thickness, and the ends are fringed.
  const binding = new T.MeshStandardMaterial({ color: '#c79a90', roughness: .95, bumpMap: nap, bumpScale: 2 })
  const thread = new T.MeshStandardMaterial({ color: '#e6dcc6', roughness: 1 })
  const at = (ix: number, iy: number) => new T.Vector3().fromBufferAttribute(pos, iy * 41 + ix)
  for (const edge of [
    Array.from({ length: 41 }, (_, i) => at(i, 0)), Array.from({ length: 41 }, (_, i) => at(i, 32)),
    Array.from({ length: 33 }, (_, i) => at(0, i)), Array.from({ length: 33 }, (_, i) => at(40, i))])
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge), edge.length * 2, .0046, 6), binding))
  const rng = random(78)
  for (const [iy, inner] of [[0, 1], [32, 31]]) for (let ix = 0; ix < 40; ix++) for (const k of [.25, .75]) {
    const a = at(ix, iy).lerp(at(ix + 1, iy), k)
    const out = a.clone().sub(at(ix, inner).lerp(at(ix + 1, inner), k)).normalize().multiplyScalar(.018 + rng() * .012)
    const tip = a.clone().add(out).add(new T.Vector3((rng() - .5) * .008, -.006, (rng() - .5) * .008))
    rod(g, a.toArray(), tip.toArray(), .0014, thread, 4)
  }
}

// Fictional portraits stand in for the small photographs above the mirror.
function styleCards(g: T.Group) {
  const rng = random(1989)
  const map = canvasMap(1792, 512, c => {
    const sheet = new Image()
    sheet.onload = () => {
      for (let i = 0; i < 14; i++) {
        const column = i % 7
        c.save()
        c.translate(122 + 232 * column + (column === 6 ? 152 : 0) + (rng() - .5) * 20, (i < 7 ? 128 : 382) + (rng() - .5) * 26)
        c.rotate((rng() - .5) * .16)
        c.fillStyle = '#e9dcc0'
        c.fillRect(-86, -104, 172, 208)
        c.drawImage(sheet, column * 256 + 22, i < 7 ? 0 : 256, 212, 256, -80, -98, 160, 193)
        // Sun and hairspray have yellowed the prints.
        c.fillStyle = i % 3 ? '#b98a3d2e' : '#c9a35a48'
        c.fillRect(-86, -104, 172, 208)
        c.restore()
      }
      map.needsUpdate = true
    }
    sheet.src = cardsUrl
  }, true)
  const cards = new T.Mesh(new T.PlaneGeometry(1.16, .331),
    new T.MeshStandardMaterial({ map, roughness: .5, alphaTest: .5 }))
  cards.rotation.y = Math.PI / 2
  // Centred between the two steamers.
  cards.scale.setScalar(.82)
  cards.position.set(-layout.depth + .006, 2.12, (layout.seats[0] + layout.seats[1]) / 2)
  g.add(cards)
}
