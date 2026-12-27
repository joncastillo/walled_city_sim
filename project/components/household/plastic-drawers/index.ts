import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { memo, plain, printed, worn } from '../cloth/print'
import { random } from '../../../../engine/objects'

// A tower of stacked plastic drawers, the kind sold in Hong Kong hardware shops for clothes and small goods.
// Origin on the floor at the centre of the base, drawers facing +z. The frame is cream plastic gone yellow.
const tones = ['#7fa6c9', '#d98fa3', '#e3d27a', '#8fbf9a', '#c9c3b4', '#b79ad1']

// Moulded polypropylene: yellowed, scratched and grubby where hands and a mop reach it.
const moulded = () => printed('drawer-frame', 256, 256, (c, r) => {
  c.fillStyle = '#d6cdb0'; c.fillRect(0, 0, 256, 256)
  worn(c, r, 256, 256, 1.6)
  for (let i = 0; i < 90; i++) {
    const x = r() * 256, y = r() * 256
    c.strokeStyle = i % 3 ? 'rgba(90,72,44,.3)' : 'rgba(255,252,236,.5)'; c.lineWidth = .6
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 26 - 13, y + r() * 8 - 4); c.stroke()
  }
}, .38)

// The same plastic on the side walls, where mop water splashes the foot and grey dust settles in streaks.
const flank = () => memo('drawer-flank', () => {
  const side = moulded().clone()
  side.map = printed('drawer-flank-print', 128, 512, (c, r) => {
    c.drawImage(moulded().map!.image as CanvasImageSource, 0, 0, 128, 512)
    const splash = c.createLinearGradient(0, 512, 0, 390)
    splash.addColorStop(0, 'rgba(70,52,30,.55)'); splash.addColorStop(1, 'rgba(70,52,30,0)')
    c.fillStyle = splash; c.fillRect(0, 390, 128, 122)
    for (let i = 0; i < 70; i++) {
      c.fillStyle = 'rgba(64,48,28,' + (.12 + r() * .3) + ')'
      c.beginPath(); c.arc(r() * 128, 512 - r() * r() * 110, .6 + r() * 2, 0, 7); c.fill()
    }
    for (let i = 0; i < 9; i++) { c.fillStyle = 'rgba(92,78,54,.12)'; c.fillRect(r() * 128, r() * 300, 1 + r() * 3, 40 + r() * 160) }
  }, .38).map
  return side
})

// Tinted fronts are never one even colour: cloudy from the mould, scratched by rings and keys, greasy at the pull.
// Painted near white, so the tint of each tower multiplies it.
const clouded = () => printed('drawer-cloud', 256, 160, (c, r) => {
  c.fillStyle = '#eeeae0'; c.fillRect(0, 0, 256, 160)
  worn(c, r, 256, 160, 1.4)
  for (let i = 0; i < 70; i++) {
    const x = r() * 256, y = r() * 160
    c.strokeStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(96,84,66,.28)'; c.lineWidth = .5 + r() * .5
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 30 - 15, y + r() * 10 - 5); c.stroke()
  }
  for (let i = 0; i < 14; i++) {
    c.fillStyle = 'rgba(110,84,50,.13)'
    c.beginPath(); c.ellipse(128 + (r() - .5) * 90, 40 + r() * 24, 4 + r() * 7, 6 + r() * 8, r() * 3, 0, 7); c.fill()
  }
}).map!

export function plasticDrawers(rows: number, tone = 0, width = .42, depth = .38) {
  const g = new T.Group(), h = .24, r = random(rows * 31 + tone), top = rows * h + .04
  const frame = moulded(), face = tones[tone % tones.length]
  const rounded = (size: number[], at: number[], material: T.Material, round = .42) => {
    const m = new T.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 3, Math.min(...size) * round), material)
    m.position.set(at[0], at[1], at[2])
    g.add(m)
    return m
  }
  for (const sx of [-1, 1]) {
    rounded([.028, top - .028, depth - .004], [sx * (width / 2 - .014), top / 2 + .008, 0], flank())
    // The stiffening ribs moulded down each side.
    for (const z of [-.11, 0, .11]) rounded([.008, top - .08, .014], [sx * (width / 2 + .001), top / 2 + .008, z], frame)
    for (const z of [-1, 1]) rounded([.05, .022, .05], [sx * (width / 2 - .032), .011, z * (depth / 2 - .032)], frame, .3)
  }
  rounded([width + .006, .03, depth + .006], [0, .033, 0], frame)
  rounded([width + .012, .026, depth + .012], [0, top - .008, 0], frame)
  // A raised lip keeps small things from rolling off the top.
  for (const [w, d, x, z] of [[width, .012, 0, -depth / 2], [width, .012, 0, depth / 2], [.012, depth, -width / 2, 0], [.012, depth, width / 2, 0]])
    rounded([w, .012, d], [x, top + .009, z], frame)
  rounded([width - .06, rows * h, .012], [0, rows * h / 2 + .03, -depth / 2 + .01], frame, .3)

  // Cloudy tinted fronts, so the folded clothes inside show through.
  const tinted = (part: string, look: T.MeshStandardMaterialParameters) =>
    memo('drawer-' + part + face, () => new T.MeshStandardMaterial({ color: face, map: clouded(), ...look }))
  const front = tinted('front', { roughness: .2, transparent: true, opacity: .56, depthWrite: false })
  const rim = tinted('rim', { roughness: .26 })
  // Folded cotton, with its weave and a little soil.
  const clothes = ['#8d3f3a', '#3f5576', '#c8bfa8', '#5b6b4a', '#b98a4b', '#6d5a78', '#d5d0c2', '#3a3a40'].map(color => plain(color, .14))
  for (let i = 0; i < rows; i++) {
    const y = .048 + i * h + h / 2, open = i === rows - 2 ? .034 : i % 3 === 2 ? .012 : 0, z = depth / 2 + open
    // Three uneven stacks of folded things, each layer's rounded fold showing.
    for (let k = 0; k < 3; k++) {
      let low = y - h / 2 + .018
      const layers = 3 + Math.floor(r() * 3)
      for (let n = 0; n < layers; n++) {
        const thick = .022 + r() * .018
        if (low + thick > y + h / 2 - .045) break
        rounded([(width - .085) / 3, thick, depth - .1], [(k - 1) * (width - .072) / 3 + (r() - .5) * .006, low + thick / 2, open - .006 + (r() - .5) * .016],
          clothes[Math.floor(r() * clothes.length)], .48).rotation.y = (r() - .5) * .05
        low += thick
      }
    }
    // The tray: floor, sides and the clear front with its solid rim and finger pull.
    rounded([width - .062, .008, depth - .04], [0, y - h / 2 + .014, open], rim)
    for (const sx of [-1, 1]) rounded([.006, h - .075, depth - .045], [sx * (width / 2 - .036), y - .022, open], front, .2)
    rounded([width - .054, h - .03, .014], [0, y - .004, z - .008], front)
    rounded([width - .05, .018, .026], [0, y + h / 2 - .026, z - .008], rim)
    rounded([width - .05, .01, .02], [0, y - h / 2 + .016, z - .008], rim)
    for (const sx of [-1, 1]) rounded([.012, h - .04, .02], [sx * (width / 2 - .032), y - .004, z - .008], rim)
    // A raised panel below the pull, its soft edge catching the light.
    rounded([width - .13, h - .15, .007], [0, y - .036, z], front)
    // The bowed pull moulded in cream, over the shaded hollow that takes the fingers.
    rounded([.112, .03, .004], [0, y + .033, z], rim)
    const bow = [[-.068, -.003], [-.052, .015], [0, .019], [.052, .015], [.068, -.003]]
      .map(([x, out]) => new T.Vector3(x, 0, out))
    const pull = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(bow), 24, .0065, 10), frame)
    pull.geometry.scale(1, 1.5, 1)
    pull.position.set(0, y + .038, z)
    g.add(pull)
    rounded([width - .054, .012, .03], [0, y + h / 2 - .006, depth / 2 - .02], frame)
  }
  // A sleeve caught over the edge of the drawer left open.
  if (rows > 1) {
    const y = .048 + (rows - 1) * h - .012, z = depth / 2 + .036
    const path = new T.CatmullRomCurve3([[.05, y - .03, z - .05], [.075, y, z - .006], [.082, y - .008, z + .012], [.092, y - .07, z + .016], [.089, y - .12, z + .018]].map(p => new T.Vector3(...p)))
    const sleeve = new T.Mesh(new T.TubeGeometry(path, 20, .024, 10), clothes[(tone + 1) % clothes.length])
    sleeve.geometry.translate(0, 0, -z).scale(1, 1, .34).translate(0, 0, z)
    sleeve.geometry.computeVertexNormals()
    g.add(sleeve)
    rounded([.05, .02, .016], [.089, y - .128, z + .006], clothes[(tone + 6) % clothes.length])
  }
  return g
}
