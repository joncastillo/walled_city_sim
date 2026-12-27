import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, canvasMap, random } from './kit'

// Ice bars in heat-sealed film, stacked by flavour in the well of the front chest. The wrappers carry no brand or
// words; their colours and pictures are invented. Metres; a bar lies along z.
const WIDE = .042, LONG = .105, PITCH = .0165

// Ground, band, picture and its light side.
const flavours = [
  ['#d9c4b4', '#8e2f2a', '#6a2420', '#b4685a'],
  ['#dfc27a', '#c4621c', '#e08a1e', '#f4bc58'],
  ['#d8dcd6', '#34588a', '#e8e2cc', '#fffaf0'],
  ['#c4cc9a', '#3f6e44', '#d8b428', '#f0da6a'],
  ['#b89a80', '#4c2c1e', '#3a1e12', '#7a4c32'],
]

function wrapper([ground, band, fruit, lit]: string[], seed: number) {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    c.fillStyle = ground
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = band
    c.fillRect(0, 34, 128, 40)
    c.fillRect(0, 196, 128, 14)
    c.fillStyle = '#efe8d4'
    c.fillRect(0, 76, 128, 4)
    // The picture on the face: three round pieces, each with its light side.
    for (const [x, y, size] of [[52, 118, 27], [82, 146, 22], [46, 162, 18]]) {
      c.fillStyle = fruit
      c.beginPath(); c.arc(x, y, size, 0, 7); c.fill()
      c.fillStyle = lit
      c.beginPath(); c.ellipse(x - size * .3, y - size * .35, size * .38, size * .24, -.6, 0, 7); c.fill()
    }
    // Creases in the film, frost and print rubbed off where the bars slide over each other.
    for (let i = 0; i < 70; i++) {
      const x = r() * 128, y = r() * 256
      c.strokeStyle = i % 2 ? '#ffffff45' : '#2a1c1430'
      c.lineWidth = .6 + r() * 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 34, y + (r() - .5) * 26); c.stroke()
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 4 ? '#eef4f42c' : '#3a2a1a22'
      c.fillRect(r() * 128, r() * 256, 1 + r() * 3, 1 + r() * 2)
    }
    // Pressed ridges of the two end seals.
    for (const top of [0, 236]) {
      c.fillStyle = '#e6e4dcb0'
      c.fillRect(0, top, 128, 20)
      c.fillStyle = '#4a46405a'
      for (let x = 2; x < 128; x += 6) c.fillRect(x, top, 2, 20)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness: .3, metalness: .1 })
}

// Two skins that swell round the bar and close in flat, pinked seals at the ends.
function packet(r: () => number) {
  const skins = [1, -1].map(side => {
    const skin = new T.PlaneGeometry(WIDE, LONG, 10, 18).rotateX(-Math.PI / 2), at = skin.attributes.position
    for (let i = 0; i < at.count; i++) {
      const x = at.getX(i), z = at.getZ(i), u = x / WIDE * 2, v = z / LONG * 2
      const puff = Math.max(0, 1 - u ** 4) * Math.max(0, 1 - (v / .83) ** 6)
      const crease = (r() - .5) * .0011 * puff
      const tooth = Math.abs(v) > .99 ? Math.sign(v) * (Math.round((u + 1) * 5) % 2 ? .0018 : -.0006) : 0
      at.setXYZ(i, x * (1 - .07 * puff * Math.abs(v)), side * (.0004 + (side > 0 ? .0094 : .0044) * puff) + crease, z + tooth)
    }
    if (side < 0) {
      const index = skin.index!.array as Uint16Array
      for (let i = 0; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
    }
    skin.computeVertexNormals()
    return skin
  })
  return mergeGeometries(skins)!
}

// Rows of little stacks, filling the well from floor (y) without touching one another or the walls.
export function iceBars(y: number, seed = 68) {
  const g = new T.Group(), r = random(seed)
  const sorted: T.BufferGeometry[][] = flavours.map(() => [])
  for (let column = 0; column < 16; column++) {
    for (const row of [-1, 1]) {
      // Sold down unevenly: some stacks are low, a few are gone.
      const high = r() < .07 ? 0 : 1 + Math.floor(r() * 2.8), x = (column - 7.5) * .05, z = row * .058
      for (let level = 0; level < high; level++) {
        const top = level === high - 1, bar = packet(r)
        if (top) bar.rotateZ((r() - .5) * .2).rotateX((r() - .5) * .05)
        bar.rotateY((r() - .5) * .07)
        bar.translate(x + (r() - .5) * .003, y + .0055 + level * PITCH + (top && level ? .002 : 0), z + (r() - .5) * .007)
        // Flavours are kept together, with the odd one put back in the wrong place.
        sorted[r() < .08 ? Math.floor(r() * 5) : Math.floor(column * 5 / 16)].push(bar)
      }
    }
  }
  sorted.forEach((bars, i) => {
    if (!bars.length) return
    const mesh = new T.Mesh(mergeGeometries(bars)!, wrapper(flavours[i], seed * 31 + i))
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  })
  return g
}
