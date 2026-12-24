import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Hammer-finish paint worn to the steel at the edges. Each face of a rounded box takes the whole picture.
const skins = new Map<string, T.MeshStandardMaterial>()
function paintwork(color: string) {
  let made = skins.get(color)
  if (made) return made
  const draw = (rough: boolean) => canvasMap(512, 256, c => {
    const r = random(6011)
    c.fillStyle = rough ? '#7a7a7a' : color
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 5200; i++) {
      // The dimpled speckle of hammer paint.
      c.fillStyle = rough ? (i % 2 ? '#8a8a8a' : '#646464') : i % 2 ? 'rgba(220,232,214,.09)' : 'rgba(10,16,10,.14)'
      c.beginPath(); c.arc(r() * 512, r() * 256, .8 + r() * 2, 0, 7); c.fill()
    }
    // Hands rub the middle pale and greasy.
    const rub = c.createRadialGradient(256, 150, 10, 256, 150, 150)
    rub.addColorStop(0, rough ? 'rgba(40,40,40,.8)' : 'rgba(190,188,160,.24)')
    rub.addColorStop(1, 'rgba(120,120,110,0)')
    c.fillStyle = rub
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 190; i++) {
      const along = r(), inset = r() ** 3 * 22, side = i % 4
      const x = side < 2 ? along * 512 : side === 2 ? inset : 512 - inset
      const y = side > 1 ? along * 256 : side === 0 ? inset : 256 - inset
      const size = 1 + r() ** 3 * 9
      c.fillStyle = rough ? '#505050' : i % 4 === 0 ? '#6e4526' : i % 4 === 1 ? '#3b2a1c' : '#9a9a90'
      c.beginPath(); c.ellipse(x, y, size, size * (.3 + r() * .5), side > 1 ? 1.57 : 0, 0, 7); c.fill()
    }
    for (let i = 0; i < 110; i++) {
      const x = r() * 512, y = r() * 256, long = 8 + r() * 50, lean = (r() - .5) * 14
      c.strokeStyle = rough ? '#444444' : i % 3 ? 'rgba(200,204,188,.45)' : 'rgba(14,16,12,.5)'
      c.lineWidth = .5 + r() * .8
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + long, y + lean); c.stroke()
    }
  })
  const map = draw(false), shine = draw(true)
  shine.colorSpace = T.NoColorSpace
  skins.set(color, made = new T.MeshStandardMaterial({ map, roughnessMap: shine, roughness: .9, metalness: .3 }))
  return made
}

// A shopkeeper's steel cash box, shut, with its key left in the lock. Base at the origin, lock faces +Z.
export function cashBox(color = '#4f604c') {
  const g = new T.Group(), skin = paintwork(color), w = .27, d = .19
  const steel = new T.MeshStandardMaterial({ color: '#b4b2a6', roughness: .3, metalness: .85 })
  const brass = new T.MeshStandardMaterial({ color: '#b08c42', roughness: .34, metalness: .8 })
  const part = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geo, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  part(new RoundedBoxGeometry(w, .066, d, 3, .007), skin, 0, .035, 0)
  box(g, [0, .069, 0], [w - .008, .006, d - .008], '#14160f')
  part(new RoundedBoxGeometry(w + .004, .028, d + .004, 3, .009), skin, 0, .085, 0)
  // The pressed panel on the lid, and the folding handle lying a little askew in it.
  part(new RoundedBoxGeometry(w - .052, .006, d - .052, 2, .0028), skin, 0, .0995, 0)
  const grip = new T.Group()
  grip.position.set(0, .1035, 0)
  grip.rotation.y = .03
  wire(grip, [[-.045, 0, -.004], [-.045, .002, .016], [-.036, .002, .023], [.036, .002, .023], [.045, .002, .016], [.045, 0, -.004]], .0036, steel)
  for (const x of [-.045, .045]) box(grip, [x, -.0005, -.005], [.018, .005, .013], steel)
  g.add(grip)
  // Two hinge barrels behind.
  for (const x of [-w * .3, w * .3]) {
    rod(g, [x - .02, .07, -d / 2 - .002], [x + .02, .07, -d / 2 - .002], .0045, steel, 10)
    box(g, [x, .06, -d / 2 - .001], [.038, .016, .002], steel)
  }
  // Round lock, the key turned in it, and a card tag on a loop of string.
  rod(g, [0, .046, d / 2 - .002], [0, .046, d / 2 + .004], .011, steel, 20)
  rod(g, [0, .046, d / 2 + .004], [0, .046, d / 2 + .016], .0022, brass, 8)
  const bow = part(new T.TorusGeometry(.0075, .0022, 6, 16), brass, 0, .046, d / 2 + .023)
  bow.rotation.y = Math.PI / 2
  wire(g, [[0, .041, d / 2 + .026], [.008, .028, d / 2 + .022], [.015, .019, d / 2 + .009]], .0007, '#d8ccaa')
  const tag = part(new T.PlaneGeometry(.022, .03), new T.MeshStandardMaterial({ color: '#d9c795', roughness: .9, side: T.DoubleSide }), .016, .016, d / 2 + .006)
  tag.rotation.set(-.12, .2, -.45)
  for (const x of [-.11, .11]) for (const z of [-.07, .07]) box(g, [x, .002, z], [.018, .004, .018], '#14140f')
  return g
}

// Loose change and a folded note left on the counter. Origin on the counter top.
export function looseChange(seed = 1) {
  const g = new T.Group(), r = random(seed * 331)
  const metals = ['#a9a89c', '#a9823c', '#8c6a34'].map(color => new T.MeshStandardMaterial({ color, roughness: .38, metalness: .85 }))
  for (let i = 0; i < 9; i++) {
    const coin = new T.Mesh(new T.CylinderGeometry(.0105 + (i % 3) * .0012, .0105 + (i % 3) * .0012, .0021, 20), metals[i % 3])
    // Three are stacked; the rest lie where they were dropped.
    coin.position.set(i < 3 ? 0 : (r() - .5) * .085, i < 3 ? .0012 + i * .0022 : .0012, i < 3 ? 0 : (r() - .5) * .07)
    coin.rotation.y = r() * 6
    g.add(coin)
  }
  return g
}
