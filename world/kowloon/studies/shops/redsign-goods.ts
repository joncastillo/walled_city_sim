import { T, box, rod, plaster, canvasMap, random, place, label, crinkled } from './kit'
import { board } from './wares'
import { glossy } from '../../../../materials/shop-reflection'

// What stands round the counters of the P28 corner store (redsign-store.ts) and the sliver of the next front,
// after public/references/study-1.jpg. The placed shop is at half width, so round goods hang in holders twice as
// wide.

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

export function storeExtras(g: T.Object3D) {
  const r = random(2880)
  const white = new T.MeshStandardMaterial({ color: '#e6e4da', roughness: .35 })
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

  // The studded mat at the mouth and the aluminium nosing that crosses the floor before it.
  const studs = glossy({ color: '#5a7a9a' }, .35)
  // The studs start clear of the cola chest.
  for (let i = 5; i < 26; i++) for (let k = 0; k < 7; k++) box(g, [1.43 + i * .042 + (k % 2) * .021, .0138, .03 + k * .042], [.024, .005, .022], studs)
  const nosing = place(g, new T.Group(), 1.96, 0, .356)
  nosing.rotation.y = .05
  box(nosing, [0, .012, 0], [1.14, .02, .026], glossy({ color: '#b8bcbc' }, .6))
  for (let i = 0; i < 9; i++) rod(nosing, [-.5 + i * .125, .021, 0], [-.5 + i * .125, .0245, 0], .006, '#6a6c6a', 8)
}

// The door post on the far side of the store and the little that shows of the next front.
export function nextFront(into: T.Object3D) {
  // Set against the lane's end wall, whose face is z = 0: the backs sit just inside it.
  const g = place(into, new T.Group(), 0, 0, -.012)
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
