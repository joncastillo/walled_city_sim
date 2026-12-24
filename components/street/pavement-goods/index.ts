import * as T from 'three'
import { random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { contactShadow } from '../../vehicles/contact-shadow'

// Things a shop or a household leaves on the pavement: a dented galvanised dustbin, a red plastic basin on a
// stand, a towel drying on a little frame and a round bamboo basket. Each has its origin on the floor.
function skin(base: string, seed: number, grime = .5, rough = .6, metal = 0) {
  return new T.MeshStandardMaterial({ roughness: rough, metalness: metal, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .55 ? `rgba(40,28,14,${.08 + r() * .2 * grime})` : 'rgba(255,248,230,.12)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 8) }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() * 90, long = 30 + r() * 150, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, `rgba(96,54,24,${grime})`); run.addColorStop(1, 'rgba(96,54,24,0)')
      c.fillStyle = run; c.fillRect(x, y, 1 + r() * 4, long)
    }
    const foot = c.createLinearGradient(0, 190, 0, 256)
    foot.addColorStop(0, 'rgba(30,22,12,0)'); foot.addColorStop(1, `rgba(30,22,12,${grime})`)
    c.fillStyle = foot; c.fillRect(0, 190, 256, 66)
  }) })
}
const turned = (points: [number, number][], m: T.Material, segments = 30) =>
  new T.Mesh(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), segments), m)

export function dustbin(seed = 1, lid = true) {
  const g = new T.Group(), zinc = skin('#7f8380', 300 + seed, .55, .48, .65)
  g.add(turned([[0, .012], [.15, .012], [.158, 0], [.166, .02], [.186, .46], [.196, .47], [.196, .485], [.18, .48], [.166, .04], [0, .035]], zinc))
  for (const y of [.09, .25, .41]) g.add(turned([[.168 + y * .042, y - .012], [.176 + y * .042, y], [.168 + y * .042, y + .012]], zinc))
  for (const s of [-1, 1]) wire(g, [[s * .186, .42, -.05], [s * .235, .415, -.035], [s * .235, .415, .035], [s * .186, .42, .05]], .007, zinc)
  if (lid) {
    const top = turned([[.205, .476], [.206, .5], [.17, .52], [.05, .535], [0, .536]], zinc)
    top.rotation.z = .04
    g.add(top)
    wire(g, [[-.05, .53, 0], [-.035, .575, 0], [.035, .575, 0], [.05, .53, 0]], .008, zinc)
  }
  g.add(contactShadow(.55, .55))
  return g
}

export function basinStand(seed = 2) {
  const g = new T.Group(), red = skin('#a5241b', 500 + seed, .3, .32), iron = skin('#4f5047', 40 + seed, .7, .6, .45)
  const basin = turned([[0, .012], [.17, .012], [.185, 0], [.245, .12], [.268, .128], [.268, .14], [.238, .134], [.178, .022], [0, .026]], red)
  basin.position.y = .72
  g.add(basin)
  const water = new T.Mesh(new T.CircleGeometry(.205, 30).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#9aa8a0', transparent: true, opacity: .4, roughness: .05 }))
  water.position.y = .785
  g.add(water)
  const ring = new T.Mesh(new T.TorusGeometry(.19, .011, 8, 32).rotateX(Math.PI / 2), iron)
  ring.position.y = .724
  g.add(ring)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .78, x = Math.cos(a), z = Math.sin(a)
    rod(g, [x * .19, .72, z * .19], [x * .25, 0, z * .25], .012, iron, 8)
    rod(g, [x * .229, .26, z * .229], [-x * .229, .26, -z * .229], .007, iron, 6)
  }
  g.add(contactShadow(.66, .66))
  return g
}

export function towelRack(seed = 3) {
  const g = new T.Group(), wood = skin('#8a7048', 60 + seed, .6, .8), w = .5, high = .86
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod(g, [s * w / 2, high, 0], [s * (w / 2 + .03), 0, d * .17], .014, wood, 8)
  rod(g, [-w / 2 - .05, high, 0], [w / 2 + .05, high, 0], .016, wood, 8)
  for (const d of [-1, 1]) rod(g, [-w / 2 - .02, .3, d * .11], [w / 2 + .02, .3, d * .11], .009, wood, 6)
  // Two striped towels thrown over the rail, the front one longer, in soft folds with an uneven hem.
  const cloth = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide, map: canvasMap(128, 256, c => {
    const r = random(90 + seed)
    c.fillStyle = '#d8d2c0'; c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#8b3a32'; for (const y of [196, 212]) c.fillRect(0, y, 128, 7)
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? '#5a4a3018' : '#ffffff30'; c.fillRect(r() * 128, r() * 256, 1.5, 1.5) }
    const soil = c.createLinearGradient(0, 210, 0, 256)
    soil.addColorStop(0, '#5a452400'); soil.addColorStop(1, '#5a452470')
    c.fillStyle = soil; c.fillRect(0, 210, 128, 46)
  }) })
  const sheet = new T.PlaneGeometry(.36, 1, 20, 24), at = sheet.attributes.position
  const front = .46, back = .3, total = front + back
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), s = (.5 - at.getY(i)) * total - back, d = Math.abs(s)
    const fold = Math.sin(x * 34 + 1) * .016 * Math.min(1, d * 6) + Math.sin(x * 75) * .004
    at.setXYZ(i, x * (1 - .1 * Math.min(1, d * 3)) + .02, high + .017 - Math.max(0, d - .02) - (s > front - .03 ? Math.sin(x * 19) * .014 : 0),
      Math.sign(s) * (Math.min(d, .022) + d * .09) + fold)
  }
  sheet.computeVertexNormals()
  g.add(new T.Mesh(sheet, cloth), contactShadow(.7, .45))
  return g
}

export function bambooBasket(seed = 4) {
  const g = new T.Group(), r = random(seed * 31)
  const map = canvasMap(512, 128, c => {
    c.fillStyle = '#5a3f20'; c.fillRect(0, 0, 512, 128)
    for (let y = 0; y < 128; y += 10) for (let x = (y / 10) % 2 ? -8 : 0; x < 512; x += 16) {
      c.fillStyle = ['#a8813f', '#97702f', '#b9944f', '#7c5a2a'][Math.floor(r() * 4)]
      c.fillRect(x + 1, y + 1, 13, 8)
    }
    for (let x = 0; x < 512; x += 32) { c.fillStyle = '#6a4a22'; c.fillRect(x, 0, 5, 128) }
  })
  const weave = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .8, side: T.DoubleSide })
  g.add(turned([[0, .01], [.15, .01], [.165, 0], [.21, .09], [.222, .22], [.21, .22], [.2, .1], [.15, .03], [0, .03]], weave))
  for (const [y, rad] of [[.222, .217], [.012, .165]]) {
    const rim = new T.Mesh(new T.TorusGeometry(rad, .014, 8, 36).rotateX(Math.PI / 2), weave)
    rim.position.y = y
    g.add(rim)
  }
  g.add(contactShadow(.6, .6))
  return g
}
