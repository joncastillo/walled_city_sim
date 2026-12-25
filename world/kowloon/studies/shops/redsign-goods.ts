import { T, box, rod, wire, plaster, canvasMap, random, place, label, crinkled, glassCase } from './kit'
import { cartons, wares, board } from './wares'
import { glossy } from '../../../../materials/shop-reflection'

// The smaller stock of the P28 corner store and the sliver of the next front, after
// public/references/study-1.jpg. The placed shop is at half width, so round goods hang in holders twice as wide.

const round = (g: T.Object3D, x: number, y: number, z: number) => {
  const holder = place(g, new T.Group(), x, y, z)
  holder.scale.x = 2
  return holder
}

// A clear bag of sweets: a crumpled, gathered sack, pale enough to read through its film.
const films = new Map<string, T.MeshStandardMaterial>()
function sweetBag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, colour: string, seed: number) {
  if (!films.has(colour)) films.set(colour, new T.MeshStandardMaterial({ color: colour, map: crinkled(), roughness: .3, emissive: colour, emissiveIntensity: .12 }))
  const geometry = new T.IcosahedronGeometry(radius, 2), at = geometry.attributes.position, r = random(seed)
  const turn = r() * 6
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), up = py / radius
    // The same corner must move the same way in every face that shares it.
    const fold = (1 + .16 * Math.sin(px * 160 + turn) * Math.cos(pz * 190 + py * 90)) * (up > 0 ? 1 - up * up * .7 : 1)
    at.setXYZ(i, px * fold, py * height / radius / 2, pz * fold)
  }
  geometry.computeVertexNormals()
  place(g, new T.Mesh(geometry, films.get(colour)!), x, y + height / 2, z, turn)
  rod(g, [x, y + height - .004, z], [x + (r() - .5) * .012, y + height + .018, z], .004, films.get(colour)!, 6)
}

export function storeGoods(g: T.Object3D) {
  const r = random(2880)
  const white = new T.MeshStandardMaterial({ color: '#e6e4da', roughness: .35 })
  const tin = new T.MeshStandardMaterial({ color: '#15161a', roughness: .3, metalness: .4 })
  // One more shelf above the stock: white jars and pots, a bag among them and a carton of 新奇 oranges at the end.
  board(g, 1.3, 2.95, 2.02, -.95, .2, '#d6dac8')
  for (let i = 0; i < 12; i++) {
    const tall = .055 + r() * .04, radius = .02 + r() * .007, jar = round(g, 1.38 + i * .1, 2.024, -.93 + (i % 2) * .03)
    if (i === 3) continue
    rod(jar, [0, 0, 0], [0, tall, 0], radius, white, 14)
    rod(jar, [0, tall, 0], [0, tall + .014, 0], radius * .72, i % 4 ? white : '#a8322a', 12)
    rod(jar, [0, tall * .3, 0], [0, tall * .66, 0], radius + .0008, ['#c8d0c8', '#b9402e', '#2c5590'][i % 3], 14)
  }
  sweetBag(round(g, 1.68, 0, 0), 0, 2.024, -.92, .035, .09, '#c8d4e0', 2881)
  box(g, [2.62, 2.08, -.93], [.16, .112, .085], '#e4ded0')
  place(g, label('新奇', .13, .1, '#ece6d4', '#b02a1c', 2882), 2.62, 2.08, -.8855)

  // A card header of printed pink-orange over the hanging snacks, and the pegs that hold them.
  place(g, label('糖果餅乾涼果蜜餞', .5, .065, '#e08a62', '#7a1c14', 2883), 2.34, 1.71, -.255)
  rod(g, [1.33, 1.93, -.4], [2.9, 1.93, -.4], .007, tin, 8)
  for (let i = 0; i < 12; i++) {
    const x = 2.16 + i * .06, z = -.3 + (i % 3) * .03
    box(g, [x, 1.655, z + .006], [.016, .036, .012], '#17181a')
    wire(g, [[x, 1.672, z], [x, 1.69, z - .006]], .002, '#8a887c')
  }
  // The great bunch of clear bags of sweets tied up at the right.
  const bunch = round(g, 2.68, 0, -.16)
  for (let i = 0; i < 15; i++) {
    const x = (r() - .5) * .13, y = 1.16 + r() * .24, z = (r() - .5) * .09
    sweetBag(bunch, x, y, z, .034 + r() * .012, .09 + r() * .04, ['#e8eef0', '#d89890', '#e4e8ec', '#b8c8e0', '#e8dcb8'][i % 5], 2890 + i)
    wire(bunch, [[x, y + .1, z], [0, 1.53, 0]], .0022, '#c8c4b4')
  }
  wire(bunch, [[0, 1.53, 0], [0, 1.66, -.12]], .004, '#8a887c')
  for (let i = 0; i < 4; i++) sweetBag(round(g, 2.42 + i * .07, 0, 0), 0, 1.36 + r() * .05, -.34, .035, .1, '#eef0ec', 2920 + i)
  // A chrome strip up the right end of the shelves.
  box(g, [2.9, 1.3, -.26], [.008, 1.1, .008], glossy({ color: '#b8c0c4' }, .7))
  // A second, narrow case with a white frame left of the counter.
  place(g, glassCase(.2, .8, .18, '#e4e6da'), 1.43, 0, -.32)
  for (const [i, y] of [.02, .41, .62].entries()) cartons(g, [wares.gum, wares.soap, wares.candy][i], 1.38, y, -.32, 2, 2, [.07, .045, .07], 2930 + i)

  // On the glass top: a tray of small things, red packets, a flat box, a dish, stacked tins and price cards.
  box(g, [2.18, .806, -.2], [.18, .012, .16], '#b8bcb4')
  for (let i = 0; i < 10; i++) box(g, [2.12 + (i % 5) * .03, .824, -.23 + (i > 4 ? .06 : 0)], [.022, .024 + r() * .01, .04], ['#dfe2dc', '#a9aca6', '#c8392c'][i % 3])
  for (let i = 0; i < 8; i++) {
    const x = 2.3 + (i % 4) * .032, y = .801 + (i > 3 ? .06 : 0)
    box(g, [x, y + .029, -.24], [.028, .058, .03], '#e8e4da')
    box(g, [x, y + .043, -.2245], [.0285, .018, .001], '#b02a1c')
  }
  box(g, [2.33, .823, -.11], [.12, .045, .09], '#6a7a3a')
  const dish = round(g, 2.45, .8, -.1)
  rod(dish, [0, 0, 0], [0, .018, 0], .026, '#d8cc8a', 18)
  for (let i = 0; i < 9; i++) {
    const t = round(g, 2.42 + (i % 3) * .035, .801 + Math.floor(i / 3) * .03, -.26)
    rod(t, [0, 0, 0], [0, .028, 0], .008, tin, 12)
    rod(t, [0, .008, 0], [0, .02, 0], .0086, white, 12)
  }
  place(g, label('每包二元', .16, .045, '#e8ddb8', '#7a1c14', 2884), 2.3, .66, -.016).rotation.z = .02
  place(g, label('特價', .075, .065, '#e6e2d2', '#1c1a18', 2885), 2.45, .4, -.016)
  // A brass knob on the counter frame that catches the tube.
  rod(g, [2.55, .42, -.02], [2.55, .42, -.004], .012, glossy({ color: '#d8b060' }, .8), 10)

  // The studded mat at the mouth and the aluminium nosing that crosses the floor before it.
  const studs = glossy({ color: '#5a7a9a' }, .35)
  for (let i = 0; i < 26; i++) for (let k = 0; k < 7; k++) box(g, [1.43 + i * .042 + (k % 2) * .021, .0138, .03 + k * .042], [.024, .005, .022], studs)
  const nosing = place(g, new T.Group(), 1.96, 0, .356)
  nosing.rotation.y = .05
  box(nosing, [0, .012, 0], [1.14, .02, .026], glossy({ color: '#b8bcbc' }, .6))
  for (let i = 0; i < 9; i++) rod(nosing, [-.5 + i * .125, .021, 0], [-.5 + i * .125, .0245, 0], .006, '#6a6c6a', 8)
}

// The door post on the far side of the store and the little that shows of the next front.
export function nextFront(into: T.Object3D) {
  const g = place(into, new T.Group(), 0, 0, .05)
  const r = random(2895), timber = plaster('#191512', 2896, 1.4)
  box(g, [3.02, 1.07, .035], [.08, 2.14, .05], timber)
  for (const y of [.3, 1.1, 1.9]) rod(g, [3.02, y, .06], [3.02, y, .066], .007, '#5a5448', 8)
  // A dark frame of pasted bills and hung packets against the next wall.
  box(g, [3.19, 1.05, .016], [.24, 2.1, .012], timber)
  place(g, label('冰凍汽水', .2, .065, '#96261c', '#e8d8b8', 2897), 3.19, 1.55, .0235)
  const gable = new T.Shape([new T.Vector2(-.12, 0), new T.Vector2(0, .075), new T.Vector2(.12, 0)])
  place(g, new T.Mesh(new T.ExtrudeGeometry(gable, { depth: .05, bevelEnabled: false }), timber), 3.19, 1.63, .022)
  const bills = ['#cfc8b0', '#b8b09a', '#d8d4c4', '#a89c84']
  for (let i = 0; i < 9; i++) {
    const sheet = box(g, [3.14 + (i % 2) * .1, 1.42 - Math.floor(i / 2) * .16, .024 + (i % 3) * .003], [.08, .12 + r() * .025, .002], bills[i % 4])
    sheet.rotation.z = (r() - .5) * .12
  }
  for (let i = 0; i < 10; i++) box(g, [3.11 + (i % 4) * .052, .42 + Math.floor(i / 4) * .1, .034], [.045, .075, .025], ['#6a1c18', '#c8c4b4', '#1c2430'][i % 3])
  const shade = canvasMap(64, 8, c => {
    const fade = c.createLinearGradient(0, 0, 64, 0)
    fade.addColorStop(0, '#000000')
    fade.addColorStop(1, '#00000000')
    c.fillStyle = fade
    c.fillRect(0, 0, 64, 8)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(.2, 2.1), new T.MeshBasicMaterial({ color: '#000000', map: shade, transparent: true, opacity: .6, depthWrite: false })), 3.16, 1.05, .0625)
}
