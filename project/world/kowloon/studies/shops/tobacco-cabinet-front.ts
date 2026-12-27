// The front of the Kent cabinet: two tiers of sliding panes in aluminium channels, the corner trim,
// the board behind the printed header and the price lips. Panes and channel sections are inferred.
import { canvasMap } from '../../../../materials/canvas-map'
import { T, box, rod, place, random } from './kit'

// Prices in the keeper's red pen on scraps of card, stuck to a strip along each shelf lip. The figures are inferred.
function priceLips(g: T.Group, width: number, depth: number, shelves: number, strip: T.Material) {
  const r = random(517)
  const cards = ['$7', '$6.5', '$8', '$5.5'].map((price, i) => new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(96, 48, c => {
    c.fillStyle = ['#d9cfae', '#cfc6a8'][i % 2]; c.fillRect(0, 0, 96, 48)
    c.fillStyle = '#8c2016'; c.font = 'bold 31px "Comic Sans MS",cursive'; c.textAlign = 'center'; c.fillText(price, 48, 35)
    c.fillStyle = '#8a6a3055'; c.fillRect(0, 0, 96, 8)
  }) }))
  // The lowest shelf sits behind the bottom rail and takes no ticket.
  for (let i = 1; i < shelves - 1; i++) {
    const y = .575 - i * .111 - .0065
    box(g, [0, y, depth - .0095], [width - .042, .013, .0015], strip)
    for (let k = 0; k < 2; k++) {
      const ticket = new T.Mesh(new T.PlaneGeometry(.034, .0145), cards[(i + k * 2) % 4])
      const x = -width / 2 + .08 + k * .24 + r() * .14
      place(g, ticket, x, y - .0004, depth - .0082).rotation.z = (r() - .5) * .08
    }
  }
}

// One tier of two panes. The right pane runs in the front groove and laps the left one.
function panes(g: T.Group, bottom: number, top: number, depth: number) {
  const height = top - bottom, y = (bottom + top) / 2
  const sheet = new T.MeshPhongMaterial({ color: '#bfd4ce', transparent: true, opacity: .07, depthWrite: false,
    shininess: 110, specular: 0xaaaaaa })
  // A ground glass edge shows green.
  const edge = new T.MeshStandardMaterial({ color: '#7fb4a0', transparent: true, opacity: .55, roughness: .15 })
  for (const [side, z] of [[-1, depth - .0052], [1, depth - .0016]] as const) {
    box(g, [side * .125, y, z], [.274, height, .0024], sheet)
    box(g, [side * -.012, y, z], [.0016, height, .0026], edge)
  }
}

// An aluminium channel with two grooves: a web with a lip at the back and at the front.
function channel(g: T.Group, y: number, width: number, depth: number, alu: T.Material) {
  box(g, [0, y, depth - .0032], [width - .044, .002, .0092], alu)
  for (const z of [depth - .0072, depth + .0009]) box(g, [0, y, z], [width - .044, .007, .0012], alu)
}

export function cabinetFront(g: T.Group, width: number, height: number, depth: number, shelves: number) {
  const alu = new T.MeshStandardMaterial({ color: '#a9aba4', metalness: .75, roughness: .36 })
  const slot = new T.MeshStandardMaterial({ color: '#2a2418', roughness: .8 })
  // The printed header is pasted to a board that closes the top of the case.
  box(g, [0, height - .092, depth - .004], [width - .04, .172, .009], '#cfc7ac')
  // The lip strips are rubbed, yellowed aluminium, brighter than the channels.
  const lip = new T.MeshStandardMaterial({ roughness: .42, metalness: .35, map: canvasMap(512, 16, c => {
    const r = random(29)
    c.fillStyle = '#c9c5b2'; c.fillRect(0, 0, 512, 16)
    c.fillStyle = '#ffffff90'; c.fillRect(0, 0, 512, 2)
    c.fillStyle = '#5a4a2860'; c.fillRect(0, 13, 512, 3)
    for (let i = 0; i < 110; i++) {
      c.fillStyle = i % 3 ? '#6a562c28' : '#f4f0e040'
      c.fillRect(r() * 512, 2 + r() * 11, 1 + r() * 6, 1)
    }
  }) })
  priceLips(g, width, depth, shelves, lip)

  const sill = .022, rail = .352, head = height - .188
  for (const y of [sill, rail, head]) channel(g, y, width, depth, alu)
  panes(g, sill + .001, rail - .001, depth)
  panes(g, rail + .001, head - .001, depth)
  // Finger pulls on the lower panes, one to each.
  for (const [x, z] of [[-.025, depth - .0032], [.025, depth + .0006]]) box(g, [x, .3, z], [.008, .075, .002], alu)
  // A small barrel lock through the front pane.
  const brass = new T.MeshStandardMaterial({ color: '#c2a45c', metalness: .5, roughness: .34 })
  rod(g, [.055, .06, depth - .0006], [.055, .06, depth + .006], .009, brass, 18)
  rod(g, [.055, .06, depth + .006], [.055, .06, depth + .0085], .0055, brass, 18)
  box(g, [.055, .06, depth + .0088], [.0014, .007, .0006], slot)

  // Bright aluminium angle down the front corners and over the top, held with a screw at each end.
  for (const x of [-width / 2, width / 2]) {
    rod(g, [x, .004, depth + .004], [x, height - .002, depth + .004], .0045, alu, 8)
    for (const y of [.035, height - .035]) {
      rod(g, [x * .958, y, depth + .004], [x * .958, y, depth + .0075], .0045, '#5c5648', 8)
      box(g, [x * .958, y, depth + .0077], [.0065, .0012, .0006], slot).rotation.z = y * 23 + x * 7
    }
  }
  for (const y of [.002, height - .002, height - .178]) rod(g, [-width / 2, y, depth + .005], [width / 2, y, depth + .005], .0035, alu, 8)
}
