import * as T from 'three'
import { box, rod, wire } from '../../../../engine/objects'

// Small things people buy by the piece: eggs, boiled sweets, and snack packets clipped on a hooked rail.
export function snacks(room: T.Group, top: number) {
  const pulp = new T.MeshStandardMaterial({ color: '#b6a07a', roughness: .95 })
  const egg = (tone: string) => new T.MeshStandardMaterial({ color: tone, roughness: .55 })
  // A 5 by 6 pulp tray of eggs, a few brown, one cracked and tilted.
  const makeTray = () => {
  const tray = new T.Group()
  box(tray, [0, .012, 0], [.3, .024, .25], pulp)
  const tones = ['#e8dcc0', '#e2d3b2', '#c99a6a', '#d6b78a']
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    const k = i * 5 + j
    if (k === 7 || k === 21) continue
    const m = new T.Mesh(new T.SphereGeometry(.024, 10, 8), egg(tones[(k * 7) % 4]))
    m.scale.set(.82, 1.15, .82)
    m.position.set(-.125 + i * .05, .04, -.1 + j * .05)
    m.rotation.z = ((k * 13) % 5 - 2) * .04
    tray.add(m)
  }
  return tray
  }
  // Trays are stacked three high in a plastic crate on the floor, as they arrive from the farm.
  const crate = new T.Group()
  box(crate, [0, .11, 0], [.4, .22, .34], new T.MeshStandardMaterial({ color: '#2f6b9a', roughness: .5 }))
  crate.position.set(2.45, 0, .98)
  crate.rotation.y = .2
  room.add(crate)
  for (let n = 0; n < 2; n++) {
    const t = makeTray()
    t.position.set(2.45, .22 + n * .025, .98)
    t.rotation.y = .2 + n * .1
    room.add(t)
  }

  // A lidded glass jar of boiled sweets in red, yellow, green and white, with a scoop.
  const sweets = new T.Group()
  const colours = ['#c8281e', '#e0b020', '#3a9a48', '#e9e4d6']
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, r = Math.sqrt((i * 37 % 90) / 90) * .06, y = .01 + Math.floor(i / 22) * .033
    const s = new T.Mesh(new T.SphereGeometry(.014, 8, 6), new T.MeshStandardMaterial({ color: colours[i % 4], roughness: .25 }))
    s.scale.y = .7
    s.position.set(Math.cos(a) * r, y + .02, Math.sin(a) * r)
    sweets.add(s)
  }
  rod(sweets, [0, 0, 0], [0, .17, 0], .075, new T.MeshPhongMaterial({ color: '#d8e0d6', transparent: true, opacity: .22, depthWrite: false, shininess: 80 }), 24)
  rod(sweets, [0, .17, 0], [0, .195, 0], .07, new T.MeshStandardMaterial({ color: '#b3261f', roughness: .45 }), 24)
  sweets.position.set(3.33, top, 1.6)
  room.add(sweets)

  // Snack packets clipped to a rail on S hooks, hung high on the north wall.
  const rail = new T.Group()
  rod(rail, [-.4, 0, 0], [.4, 0, 0], .006, '#6a6a64', 8)
  for (const x of [-.4, .4]) rod(rail, [x, 0, 0], [x, 0, .06], .005, '#6a6a64', 6)
  const art = ['#d9372b', '#e0a520', '#2f7d4a', '#2d5fa8', '#d9372b', '#e4d9b4', '#e0a520']
  art.forEach((c, i) => {
    const x = -.34 + i * .115
    wire(rail, [[x, 0, 0], [x + .012, -.012, 0], [x, -.026, .003], [x - .008, -.018, .006]], .0022, '#6a6a64')
    box(rail, [x, -.035, 0], [.03, .014, .012], '#2a2723')
    const pack = box(rail, [x, -.13, 0], [.085, .19, .022], new T.MeshStandardMaterial({ color: c, roughness: .45, metalness: .25 }))
    pack.rotation.z = ((i * 5) % 3 - 1) * .03
    box(rail, [x, -.225, 0], [.088, .008, .016], '#c9c4b4')
  })
  rail.position.set(3.0, 1.95, .05)
  room.add(rail)
}
