import * as T from 'three'
import { settle } from '../shared/settle'
import { box, glow, light, random, rod } from '../../../../../engine/objects'
import { wallCalendar } from '../../../../components/props/cycle-shop/goods'
import { canvasMap } from '../../../../materials/canvas-map'

// Fitted once for both the south passage and north-block preview.
export function cycleRoom(room: T.Group, low: boolean) {
  // The shared shop comes with its own raised shutter and flower gates. All of it goes: build.ts hangs one new shutter.
  const [shell] = room.children
  for (const front of [...room.children]) if (front !== shell && front.position.z < .25) room.remove(front)
  for (const part of [...shell.children]) if (part.position.z < .2) shell.remove(part)
  const paint = canvasMap(512, 512, c => {
    const r = random(6301), dado = 512 * (1 - 1.15 / 2.95)
    c.fillStyle = '#bdb598'; c.fillRect(0, 0, 512, dado)
    c.fillStyle = '#5f7d6c'; c.fillRect(0, dado, 512, 512 - dado)
    c.fillStyle = '#7a3a2c'; c.fillRect(0, dado - 4, 512, 8)
    // Soft hand grime low down, faint water runs from the top and a few chips down to the plaster.
    const blot = (x: number, y: number, size: number, ink: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, `rgba(${ink})`); g.addColorStop(1, 'rgba(60,48,30,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 420; i++) {
      const low = i % 3 > 0, y = low ? 512 - r() * r() * 300 : r() * dado
      blot(r() * 512, y, 5 + r() * 34, `48,38,24,${.08 + r() * .14}`)
    }
    for (let i = 0; i < 10; i++) {
      const x = r() * 512, run = c.createLinearGradient(0, 0, 0, 90 + r() * 260)
      run.addColorStop(0, 'rgba(86,64,36,.22)'); run.addColorStop(1, 'rgba(86,64,36,0)')
      c.fillStyle = run; c.fillRect(x, 0, 3 + r() * 10, 350)
    }
    for (let i = 0; i < 90; i++) { c.fillStyle = r() < .5 ? '#a59c86' : '#6e6a5e'; c.fillRect(r() * 512, 300 + r() * 210, 1 + r() * 5, 1 + r() * 3) }
  })
  // A little of its own colour stands in for bounce light, so the walls still read from the road on Low.
  const wall = new T.MeshStandardMaterial({ map: paint, emissive: '#ffffff', emissiveMap: paint, emissiveIntensity: .05, roughness: .9 })
  for (const [x, z, w, yaw] of [[0, 3.72, 3.36, Math.PI], [1.69, 1.95, 3.8, -Math.PI / 2], [-1.69, 1.95, 3.8, Math.PI / 2]] as const) {
    const m = new T.Mesh(new T.PlaneGeometry(w, 2.95), wall)
    m.position.set(x, 1.475, z)
    m.rotation.y = yaw
    room.add(m)
  }
  // Spares over the counter: two plank shelves of labelled part cartons and banded oil tins (G83).
  const r = random(6302), stock = new T.Group()
  const label = (ground: string, ink: string, words: string, small: string) => new T.MeshStandardMaterial({ roughness: .8, map: canvasMap(128, 128, c => {
    c.fillStyle = ground; c.fillRect(0, 0, 128, 128)
    c.fillStyle = ink; c.fillRect(8, 16, 112, 5); c.fillRect(8, 104, 112, 5)
    c.textAlign = 'center'; c.font = 'bold 34px sans-serif'; c.fillText(words, 64, 64)
    c.font = '18px sans-serif'; c.fillText(small, 64, 92)
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(60,44,24,${r() * .12})`; c.fillRect(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 4) }
  }) })
  const cartons = [
    label('#b99b68', '#5a3416', '\u{8ECA}\u{93C8}', 'CHAIN'), label('#d9cfae', '#8a2a1e', '\u{9234}', 'BELL'), label('#a5855a', '#203c5e', '\u{5167}\u{80CE}', 'TUBE 26'),
    label('#c7b58a', '#2e4a34', '\u{5239}\u{8ECA}', 'BRAKE'), label('#8f3426', '#eadcb4', '\u{8EF8}\u{627F}', 'BEARING'),
  ]
  const tins = [label('#35536b', '#e8e0c4', '\u{6A5F}\u{6CB9}', 'OIL'), label('#b49a4a', '#4a2410', '\u{9EC3}\u{6CB9}', 'GREASE')]
  const put = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z)
    stock.add(m)
    return m
  }
  for (const y of [1.34, 1.76]) {
    box(room, [-1.53, y, 1.9], [.3, .035, 2.5], '#5c4630')
    for (const z of [.75, 1.9, 3.05]) box(room, [-1.6, y - .08, z], [.16, .12, .025], '#3a2e22')
    for (let z = .72; z < 3.05;) {
      const w = .11 + r() * .09, h = .09 + r() * .13
      if (r() < .68) {
        const face = cartons[Math.floor(r() * cartons.length)], stack = r() < .3 && h < .15 ? 2 : 1
        for (let k = 0; k < stack; k++) put(new T.BoxGeometry(.2, h, w), face, -1.53 + r() * .03, y + .018 + h * (k + .5), z + w / 2).rotation.y = r() * .16 - .08
        z += w + .012
      } else {
        put(new T.CylinderGeometry(.05, .05, h, 12), tins[Math.floor(r() * 2)], -1.5, y + .018 + h / 2, z + .05).rotation.y = -r() * 2
        z += .115
      }
    }
  }
  // Rims and coiled tube hang from nails on the side wall; a board of spanners hangs by the calendar.
  const rubber = new T.MeshStandardMaterial({ color: '#17161a', roughness: .85 }), steel = new T.MeshStandardMaterial({ color: '#9ca0a2', roughness: .4, metalness: .7 })
  for (const z of [1.35, 2.15]) {
    put(new T.TorusGeometry(.29, .012, 6, 40), steel, 1.64, 2.0, z).rotation.y = Math.PI / 2
    put(new T.CylinderGeometry(.025, .025, .09, 10), steel, 1.63, 2.0, z).rotation.z = Math.PI / 2
    for (let k = 0; k < 9; k++) put(new T.CylinderGeometry(.0025, .0025, .57, 4), steel, 1.64, 2.0, z).rotation.x = k * Math.PI / 9
  }
  for (let k = 0; k < 4; k++) put(new T.TorusGeometry(.13 + k * .006, .014, 6, 28), rubber, 1.64 - k * .012, 1.62 - k * .008, 2.85).rotation.y = Math.PI / 2
  box(room, [.32, 1.88, 3.7], [.62, .5, .02], '#6b5234')
  for (let k = 0; k < 7; k++) {
    const x = .08 + k * .08, long = .34 - k * .025
    put(new T.BoxGeometry(.018, long, .008), steel, x, 2.06 - long / 2, 3.682)
    for (const end of [2.07, 2.05 - long]) put(new T.TorusGeometry(.022, .009, 5, 12, Math.PI * 1.5), steel, x, end, 3.682).rotation.z = end > 2 ? -Math.PI / 4 : Math.PI * .75
  }
  // A bare frame waiting for its owner hangs on the back wall, still in its red lead, and a length of chain beside it.
  const lead = new T.MeshStandardMaterial({ color: '#8a3a28', roughness: .6, metalness: .2 })
  const tube = (a: number[], b: number[], m: T.Material, thick: number) => {
    const from = new T.Vector3(a[0], a[1], 3.66), to = new T.Vector3(b[0], b[1], 3.66), way = to.clone().sub(from)
    const part = put(new T.CylinderGeometry(thick, thick, way.length(), 8), m, ...from.clone().addScaledVector(way, .5).toArray())
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())
  }
  const bracket = [-.62, 1.92], seatTop = [-.45, 2.34], head = [-1.04, 2.34], headLow = [-1.08, 2.18], axle = [-.19, 1.94]
  for (const [a, b] of [[bracket, seatTop], [seatTop, head], [headLow, bracket], [head, headLow], [bracket, axle], [seatTop, axle]]) tube(a, b, lead, .016)
  tube(head, [-1.02, 2.43], steel, .01)
  tube(headLow, [-1.17, 1.9], lead, .012)
  tube([-.75, 2.34], [-.75, 2.4], steel, .006)
  for (let k = 0; k < 16; k++) for (const x of [-.05, -.01]) {
    const link = put(new T.TorusGeometry(.012, .0032, 4, 8), steel, x, 2.36 - k * .019 - (x < -.02 ? 0 : .01), 3.685)
    link.rotation.y = k % 2 ? .9 : 0
    if (x > -.02 && k > 11) stock.remove(link)
  }
  // A switch box and socket by the spanner board, their conduit running up to the tube, and a low stool.
  const bakelite = new T.MeshStandardMaterial({ color: '#2a1d14', roughness: .35 }), cream = new T.MeshStandardMaterial({ color: '#d9d0b4', roughness: .5 })
  for (const [x, m] of [[-.02, bakelite], [-.13, cream]] as const) {
    put(new T.BoxGeometry(.085, .085, .035), m, x, 1.52, 3.695)
    put(new T.BoxGeometry(.018, .03, .016), m === cream ? bakelite : cream, x, 1.525, 3.672)
  }
  put(new T.CylinderGeometry(.008, .008, 1.3, 8), steel, -.075, 2.2, 3.7)
  put(new T.BoxGeometry(.15, .016, .016), steel, -.075, 1.57, 3.7)
  const wood = new T.MeshStandardMaterial({ color: '#6a4a2c', roughness: .7 })
  put(new T.CylinderGeometry(.15, .15, .035, 20), wood, .98, .36, 1.35)
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + .6, leg = put(new T.CylinderGeometry(.018, .022, .36, 8), wood, .98 + Math.cos(a) * .1, .175, 1.35 + Math.sin(a) * .1)
    leg.rotation.set(-Math.sin(a) * .12, 0, Math.cos(a) * .12)
  }
  settle(stock)
  room.add(stock)
  const calendar = wallCalendar()
  calendar.position.set(.95, 2.2, 3.71)
  calendar.rotation.y = Math.PI
  room.add(calendar)
  // A fascia closes the gap over the gate head, behind the name board.
  box(room, [0, 2.79, .03], [3.36, .42, .04], '#34362f')
  box(room, [0, 2.66, 1.05], [1.24, .05, .1], '#5a5c56')
  rod(room, [-.6, 2.62, 1.05], [.6, 2.62, 1.05], .024, glow('#e8f0ff', 1.1))
  for (const x of [-.45, .45]) rod(room, [x, 2.68, 1.05], [x, 3, 1.05], .006, '#2b2c29')
  if (!low) light(room, [0, 2.45, 1.0], '#eefce8', 6, 5)
}
