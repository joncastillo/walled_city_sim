// The north wall of the 1 / F passage, round the stair door: old paint over plaster with the wear its own fittings
// leave, and a green timber architrave on the passage face of the doorway. The dado, conduit and cables that cross
// it are in passage-finish.ts. No photograph shows this wall: all of it is inferred, the green joinery after P38.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFace } from './flat-shell'
import { stairDoor } from './plan'

// The stair door's head above the floor, as build.ts cuts it.
const head = 2.05

// Rust from the conduit saddles, dust behind the cables, and a switch drop that was taken out and filled in.
// u is metres from the west corner, up is metres above the floor.
function fittingWear(c: CanvasRenderingContext2D, ppm: number, long: number, tall: number) {
  const r = random(5209), X = (u: number) => u * ppm, Y = (up: number) => (tall - up) * ppm
  const fade = (x: number, top: number, wide: number, deep: number, colour: string) => {
    const g = c.createLinearGradient(0, top, 0, top + deep)
    g.addColorStop(0, `rgba(${colour},.55)`)
    g.addColorStop(1, `rgba(${colour},0)`)
    c.fillStyle = g
    c.fillRect(x, top, wide, deep)
  }
  // The cables have shaded a band of dust and soot along the top.
  const dust = c.createLinearGradient(0, Y(tall - .08), 0, Y(tall - .36))
  dust.addColorStop(0, 'rgba(38,28,16,0)')
  dust.addColorStop(.45, 'rgba(38,28,16,.3)')
  dust.addColorStop(1, 'rgba(38,28,16,0)')
  c.fillStyle = dust
  c.fillRect(0, Y(tall - .08), X(long), .28 * ppm)
  // Weeps under each saddle, spaced as passage-finish.ts fixes them, no two the same length.
  for (let u = .25; u < long; u += .55) {
    for (let i = 0; i < 4; i++) fade(X(u + (r() - .5) * .03), Y(tall - .12), 2 + r() * 5, (.05 + r() * r() * .34) * ppm, '104,54,18')
  }
  // Each junction box has left a dirty outline and a longer run.
  for (const u of [.59, 1.89]) {
    c.strokeStyle = 'rgba(40,28,14,.45)'
    c.lineWidth = 7
    c.strokeRect(X(u - .066), Y(tall - .02), .132 * ppm, .17 * ppm)
    fade(X(u - .03), Y(tall - .17), 9, .42 * ppm, '82,46,18')
  }
  // The chase under the western box, filled with cement by someone who did not paint it, and the old switch's patch.
  const ragged = (u: number, low: number, top: number, wide: number) => {
    const n = 16, side = (s: number) => Array.from({ length: n + 1 }, (_, i) => {
      const up = s > 0 ? top - (top - low) * i / n : low + (top - low) * i / n
      return [X(u + s * wide / 2 + (r() - .5) * .016), Y(up)]
    })
    c.beginPath()
    for (const [x, y] of [...side(1), ...side(-1)]) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = '#8c877a'
    c.fill()
    c.strokeStyle = 'rgba(30,22,14,.6)'
    c.lineWidth = 2
    c.stroke()
  }
  ragged(.6, .86, tall - .17, .042)
  ragged(.615, 1.27, 1.42, .12)
  for (let i = 0; i < 500; i++) {
    c.fillStyle = r() < .5 ? 'rgba(50,44,34,.45)' : 'rgba(200,194,176,.4)'
    const patch = r() < .25
    c.fillRect(X(patch ? .56 + r() * .11 : .583 + r() * .034), Y(patch ? 1.28 + r() * .13 : .88 + r() * (tall - 1.08)), 1 + r() * 2, 1 + r() * 2)
  }
}

// Green gloss on timber, h metres tall: chipped to the wood, blackened at the foot and rubbed where hands take hold.
function joineryMap(seed: number) {
  return canvasMap(64, 1024, c => {
    const r = random(seed)
    c.fillStyle = '#57705a'
    c.fillRect(0, 0, 64, 1024)
    // Brush lines along the grain.
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? `rgba(160,185,150,${r() * .14})` : `rgba(14,26,16,${r() * .2})`
      c.fillRect(r() * 64, r() * 1024, 1, 30 + r() * 160)
    }
    // Chips through the undercoat to the wood, most of them low down and on the edges.
    for (let i = 0; i < 90; i++) {
      const x = r() < .65 ? (r() < .5 ? r() * 8 : 64 - r() * 8) : r() * 64, y = 1024 - r() ** 2 * 1024
      const rx = 1 + r() * r() * 9, ry = rx * (.8 + r() * 2.2)
      for (const [grow, colour] of [[2, '#8d9a84'], [0, r() < .6 ? '#7a5a3a' : '#3f2c1c']] as const) {
        c.fillStyle = colour
        c.beginPath()
        c.ellipse(x, y, rx + grow, ry + grow, (r() - .5) * .4, 0, 7)
        c.fill()
      }
    }
    for (const [at, deep, strength] of [[1024, 190, .85], [1024 - 1024 * .54, 130, .45], [0, 110, .4]]) {
      const g = c.createLinearGradient(0, at - deep, 0, at + deep)
      g.addColorStop(0, 'rgba(22,15,8,0)')
      g.addColorStop(.5, `rgba(22,15,8,${strength})`)
      g.addColorStop(1, 'rgba(22,15,8,0)')
      c.fillStyle = g
      c.fillRect(0, at - deep, 64, deep * 2)
    }
  })
}

export function passageNorthWall(parent: T.Object3D, floor: number, ceiling: number,
  { west, east, north }: { west: number, east: number, north: number }) {
  const long = east - west, tall = ceiling - floor, door = { from: stairDoor.from - west, to: stairDoor.to - west }

  // The painted face. It lies 2 mm off the plaster, behind the dado's own sheet.
  const paint = new T.Group()
  paint.position.set(0, floor, -.002)
  wallFace(paint, {
    from: [west, north], to: [east, north], seed: 1403,
    holes: [{ u: [door.from, door.to], h: [0, head] }],
    marks: [
      // Where people steady themselves going through, and shoulders brush along the narrow way.
      { kind: 'hands', u: door.from - .13, h: 1.18, w: .2, t: .5 },
      { kind: 'hands', u: door.to + .08, h: 1.24, w: .12, t: .4 },
      { kind: 'rub', u: 1.35, h: 1.08, w: 1.7, t: .24 },
      // Damp working in from the west corner and down from the slab.
      { kind: 'damp', u: .14, h: 1.3, w: .5, t: .85 },
      { kind: 'damp', u: 1.5, h: 2.42, w: .7, t: .3 },
    ],
    over: (c, ppm) => fittingWear(c, ppm, long, tall),
  }, { upper: '#bcb7a5', dado: '#53685a', rail: .88, old: '#8fa096', render: '#8a8272' })
  parent.add(tag(paint, 'home-walls'))

  // The architrave: a flat board with a bead on its outer edge, on a plinth block each side, and a head across.
  const frame = tag(new T.Group(), 'home-doorframe')
  const wide = .06, plinth = .16
  const gloss = (seed: number) => new T.MeshStandardMaterial({ map: joineryMap(seed), roughness: .5 })
  const iron = new T.MeshStandardMaterial({ color: '#3b342a', roughness: .65, metalness: .55 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, floor + y, north + z)
    mesh.userData.excludeFromBake = true
    mesh.castShadow = mesh.receiveShadow = true
    frame.add(mesh)
    return mesh
  }
  for (const [at, out, seed] of [[stairDoor.from, -1, 31], [stairDoor.to, 1, 47]]) {
    const finish = gloss(seed), x = at + out * wide / 2, high = head - plinth
    add(new T.BoxGeometry(wide, high, .016), finish, x, plinth + high / 2, .008)
    add(new T.CylinderGeometry(.008, .008, high + wide, 10), finish, at + out * (wide - .008), plinth + (high + wide) / 2, .016)
    add(new T.BoxGeometry(wide + .008, plinth, .028), finish, x, plinth / 2, .014)
    // Painted-over nail heads.
    for (const y of [.42, 1.12, 1.83]) add(new T.SphereGeometry(.0045, 8, 6), iron, x - out * .006, y, .016)
  }
  const over = gloss(59), span = stairDoor.to - stairDoor.from + wide * 2, mid = (stairDoor.from + stairDoor.to) / 2
  // The head takes a clean stretch of the paint: no boot marks or hand grime up there.
  over.map!.repeat.y = .3
  over.map!.offset.y = .62
  add(new T.BoxGeometry(wide, span, .019).rotateZ(Math.PI / 2), over, mid, head + wide / 2, .0095)
  add(new T.CylinderGeometry(.008, .008, span + .012, 10).rotateZ(Math.PI / 2), over, mid, head + wide - .004, .019)
  parent.add(frame)
}
