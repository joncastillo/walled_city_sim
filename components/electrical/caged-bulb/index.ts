import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A lit pear bulb under a small enamel shade, inside a wire guard. Origin at the middle of the glass.
// `reach` is the length of the bracket back to the wall along +x.
const turned = (profile: number[][], segments = 40) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), segments)

// Green enamel, chipped to rust at the rim and furred with dust on the crown.
let enamel: T.Texture | undefined
function chipped() {
  return enamel ??= canvasMap(512, 128, c => {
    const r = random(3391)
    c.fillStyle = '#3e5a4c'; c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .5 ? 'rgba(20,26,20,.18)' : 'rgba(170,160,130,.16)'
      c.beginPath(); c.arc(r() * 512, r() * 128, 1 + r() ** 2 * 12, 0, 7); c.fill()
    }
    // The first row of the sheet is the rim of the shade.
    for (let i = 0; i < 46; i++) {
      const x = r() * 512, y = 128 - r() ** 3 * 22, s = 1 + r() ** 3 * 7
      c.fillStyle = '#c9c3ac'; c.beginPath(); c.ellipse(x, y, s + 1.5, s * .7 + 1.5, 0, 0, 7); c.fill()
      c.fillStyle = r() < .6 ? '#6a3416' : '#241610'; c.beginPath(); c.ellipse(x, y, s, s * .7, 0, 0, 7); c.fill()
    }
  })
}

// The bloom round a lit filament.
let bloom: T.SpriteMaterial | undefined
function halo() {
  return bloom ??= new T.SpriteMaterial({ blending: T.AdditiveBlending, depthWrite: false, transparent: true, map: canvasMap(128, 128, c => {
    const s = c.createRadialGradient(64, 64, 4, 64, 64, 64)
    s.addColorStop(0, 'rgba(255,214,140,.42)'); s.addColorStop(.3, 'rgba(255,184,96,.14)'); s.addColorStop(1, 'rgba(255,170,80,0)')
    c.fillStyle = s; c.fillRect(0, 0, 128, 128)
  }) })
}

export function cagedBulb(reach = .2) {
  const g = new T.Group(), radius = .105
  const iron = new T.MeshStandardMaterial({ color: '#35302a', roughness: .55, metalness: .7 })
  const brass = new T.MeshStandardMaterial({ color: '#a8874a', roughness: .34, metalness: .85, emissive: '#3a2608' })
  const add = (geometry: T.BufferGeometry, material: T.Material, y = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.y = y
    g.add(mesh)
    return mesh
  }
  // Clear pear glass, warm at the neck, with the hot filament seen inside on its two leads.
  const glass = turned([[0, -.062], [.016, -.06], [.031, -.053], [.042, -.042], [.048, -.028], [.0495, -.014], [.047, -.002], [.04, .01], [.031, .022], [.025, .032], [.022, .042]])
  add(glass, new T.MeshBasicMaterial({ color: '#ffd38a', transparent: true, opacity: .72, depthWrite: false })).renderOrder = 1
  const hot = new T.MeshBasicMaterial({ color: '#fffbe8' })
  wire(g, Array.from({ length: 13 }, (_, i) => [(i - 6) * .0034, -.022 + (i % 2) * .008, 0] as [number, number, number]), .0022, hot)
  for (const x of [-.0204, .0204]) wire(g, [[x, -.022, 0], [x * .45, .01, 0], [x * .3, .04, 0]], .0009, hot)
  add(new T.SphereGeometry(.017, 16, 10), hot, -.018).scale.set(1.3, .55, .55)
  const glow = new T.Sprite(halo())
  glow.scale.setScalar(.46)
  glow.position.y = -.015
  g.add(glow)
  // Threaded brass cap, porcelain holder and the cord grip above it.
  add(new T.CylinderGeometry(.023, .023, .02, 24), brass, .05)
  for (const y of [.045, .052, .059]) add(new T.TorusGeometry(.0232, .0022, 6, 28).rotateX(Math.PI / 2), brass, y)
  add(turned([[.03, .058], [.031, .082], [.022, .096], [.012, .104], [0, .106]], 28), new T.MeshStandardMaterial({ color: '#d8cfb4', roughness: .28 }))
  // The shade: a shallow dish with a rolled rim, green outside and white inside.
  const dish = turned([[.134, .04], [.128, .048], [.105, .062], [.075, .078], [.048, .086], [.03, .088]])
  add(dish, new T.MeshStandardMaterial({ map: chipped(), roughness: .32, metalness: .3 }))
  add(dish, new T.MeshStandardMaterial({ color: '#e6dfc6', roughness: .35, side: T.BackSide, emissive: '#8a6a30', emissiveIntensity: .8 }), -.0015)
  add(new T.TorusGeometry(.134, .0036, 8, 48).rotateX(Math.PI / 2), iron, .04)
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    wire(g, [[c * radius, .057, s * radius], [c * radius * 1.01, .012, s * radius * 1.01], [c * radius * .93, -.038, s * radius * .93], [c * radius * .64, -.083, s * radius * .64], [c * .018, -.104, s * .018]], .003, iron)
  }
  for (const [y, r] of [[.038, radius * 1.01], [-.03, radius * .95], [-.083, radius * .64], [-.104, .019]] as const)
    add(new T.TorusGeometry(r, .0035, 8, 40).rotateX(Math.PI / 2), iron, y)
  // The guard's clamp screw.
  rod(g, [radius, .038, 0], [radius + .022, .038, 0], .0045, brass, 10)
  // Conduit arm with its gland, the back plate on two screws.
  wire(g, [[0, .102, 0], [0, .15, 0], [.022, .168, 0], [.07, .17, 0], [reach, .17, 0]], .0105, iron)
  rod(g, [reach - .05, .17, 0], [reach - .012, .17, 0], .018, iron, 14)
  box(g, [reach, .15, 0], [.018, .12, .085], '#6a5a44')
  for (const y of [.11, .19]) rod(g, [reach - .008, y, .026], [reach - .015, y, .026], .007, brass, 10)
  // Cobweb slung between the arm and the shade, and moths that settled on the shade and stayed.
  for (let i = 0; i < 6; i++) wire(g, [[.02 + i * .012, .165, 0], [.045 + i * .009, .11 - i * .004, (i % 2 ? .02 : -.02)], [radius * .9, .064, (i - 3) * .016]], .0005, '#8f8a7c')
  for (const [a, r] of [[.6, .085], [2.4, .1], [4.1, .07]]) box(g, [Math.cos(a) * r, .0815 - (r - .075) * .53, Math.sin(a) * r], [.017, .003, .009], '#7a6a50').rotation.y = a * 2
  return g
}
