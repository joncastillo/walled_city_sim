import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Years over the roasting smoke: soot under the hood, grease runs, rust from the studs and paint lifted at the foot.
export function boardGrime(g: T.Group, x: number, y: number, z: number, out: number, w: number, h: number) {
  const r = random(1989)
  const map = canvasMap(1024, 248, c => {
    const soot = c.createLinearGradient(0, 0, 0, 248)
    soot.addColorStop(0, 'rgba(14,9,5,.85)'); soot.addColorStop(.34, 'rgba(14,9,5,.22)')
    soot.addColorStop(.72, 'rgba(30,20,10,.1)'); soot.addColorStop(1, 'rgba(34,22,10,.62)')
    c.fillStyle = soot; c.fillRect(0, 0, 1024, 248)
    for (let i = 0; i < 60; i++) {
      const px = r() * 1024, py = r() * 248, s = 20 + r() * 70, cloud = c.createRadialGradient(px, py, 0, px, py, s)
      cloud.addColorStop(0, 'rgba(34,20,8,' + (.1 + r() * .22) + ')'); cloud.addColorStop(1, 'rgba(34,20,8,0)')
      c.fillStyle = cloud; c.fillRect(px - s, py - s, s * 2, s * 2)
    }
    // Rain and grease running down from the hood.
    for (let i = 0; i < 46; i++) {
      const px = r() * 1024, len = 30 + r() ** 2 * 190
      const run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(24,14,6,' + (.2 + r() * .3) + ')'); run.addColorStop(1, 'rgba(24,14,6,0)')
      c.fillStyle = run; c.fillRect(px, 0, 1.5 + r() * 4, len)
    }
    // Rust bleeding from the four studs and the hanger straps.
    for (const px of [8, 80, 944, 1016]) for (let i = 0; i < 7; i++) {
      const len = 40 + r() * 150, run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(122,62,20,.6)'); run.addColorStop(1, 'rgba(122,62,20,0)')
      c.fillStyle = run; c.fillRect(px + (r() - .5) * 18, 0, 1 + r() * 3, len)
    }
    // Lacquer flaked to bare wood along the bottom and at the ends.
    for (let i = 0; i < 170; i++) {
      const end = i % 5 === 0
      const px = end ? (r() < .5 ? r() * 26 : 1024 - r() * 26) : r() * 1024, py = end ? r() * 248 : 248 - r() ** 3 * 22
      const s = 1 + r() ** 2 * 5
      c.fillStyle = r() < .7 ? 'rgba(92,64,42,.9)' : 'rgba(196,170,128,.75)'
      c.beginPath()
      for (let k = 0; k < 6; k++) c.lineTo(px + Math.cos(k) * s * (.5 + r()), py + Math.sin(k) * s * (.3 + r() * .6))
      c.fill()
    }
    // Fly specks and dust.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() < .8 ? 'rgba(12,8,4,.5)' : 'rgba(220,205,170,.25)'
      c.fillRect(r() * 1024, r() * 248, 1 + r(), 1 + r())
    }
  })
  const shape = new T.PlaneGeometry(w, h), skin = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7 })
  // The street face and the shop face, each the other's mirror.
  for (const s of [-1, 1]) {
    const film = new T.Mesh(shape, skin)
    film.position.set(x, y, z + s * out)
    film.rotation.y = s < 0 ? Math.PI : 0
    g.add(film)
  }
}

// A sheet-tin rain hood pitched both ways, straps over the cantilever bars and a stay from each back to the wall.
export function ironwork(g: T.Group, x: number, y: number, z: number, w: number, h: number) {
  const top = y + h / 2 + .037, r = random(57)
  const tin = new T.MeshStandardMaterial({ color: '#656b64', roughness: .55, metalness: .55 })
  const rust = new T.MeshStandardMaterial({ color: '#6b3b1e', roughness: .85, metalness: .2 })
  for (const s of [-1, 1]) {
    const slope = box(g, [x, top + .022, z + s * .042], [w + .18, .007, .1], tin)
    slope.rotation.x = s * .3
    // Lapped joints in the sheet and rust along its drip edge.
    for (let i = 0; i < 4; i++) box(g, [x - .72 + i * .48, top + .0265, z + s * .042], [.014, .008, .102], tin).rotation.x = s * .3
    for (let i = 0; i < 16; i++) box(g, [x + (r() - .5) * (w + .1), top + .009, z + s * .09], [.015 + r() * .07, .008, .008], rust)
  }
  rod(g, [x - w / 2 - .09, top + .038, z], [x + w / 2 + .09, top + .038, z], .008, tin, 8)
  const iron = new T.MeshStandardMaterial({ color: '#332b25', roughness: .6, metalness: .6 })
  // The bars run at 3.05 from the shop front, .98 behind the board.
  const bar = 3.05, wall = z + .97
  for (const s of [-1, 1]) {
    const at = x + s * .8
    for (const t of [-1, 1]) box(g, [at, (y + h / 2 + bar) / 2, z + t * .05], [.035, bar - y - h / 2 + .04, .006], iron)
    box(g, [at, bar + .018, z], [.035, .006, .106], iron)
    rod(g, [at, bar + .014, z + .07], [at, bar + .42, wall], .008, iron, 8)
    box(g, [at, bar + .42, wall], [.07, .11, .015], rust)
    box(g, [at, bar, wall], [.07, .09, .015], rust)
  }
}

// Two enamel shades on bent conduit, held high enough that a walker still reads the whole board.
export function goosenecks(g: T.Group, x: number, top: number, z: number, bulb: T.Material) {
  const enamel = new T.MeshStandardMaterial({ color: '#24483a', roughness: .3, metalness: .4, side: T.BackSide })
  const inside = new T.MeshStandardMaterial({ color: '#d8d2bc', roughness: .4, emissive: '#6a5530' })
  const profile = [[.018, .052], [.03, .044], [.05, .022], [.085, 0]].map(([a, b]) => new T.Vector2(a, b))
  const shade = new T.LatheGeometry(profile, 24)
  for (const s of [-1, 1]) {
    const at = x + s * .5, rim = top + .17
    wire(g, [[at, top + .05, z], [at, top + .28, z - .03], [at, top + .37, z - .15], [at, top + .34, z - .28], [at, rim + .079, z - .322]], .009, '#2c2924')
    const hood = new T.Group()
    hood.position.set(at, rim, z - .29)
    hood.rotation.x = -.38
    g.add(hood)
    for (const material of [enamel, inside]) hood.add(new T.Mesh(shade, material))
    const lip = new T.Mesh(new T.TorusGeometry(.085, .0045, 6, 28), new T.MeshStandardMaterial({ color: '#1b332a', roughness: .4, metalness: .4 }))
    lip.rotation.x = Math.PI / 2
    hood.add(lip)
    rod(hood, [0, .05, 0], [0, .085, 0], .02, '#2c2924', 12)
    const glass = new T.Mesh(new T.SphereGeometry(.026, 14, 10), bulb)
    glass.position.y = .008
    hood.add(glass)
  }
  // The flex runs along the hood from lamp to lamp and back to the shop front, sagging between clips.
  wire(g, [[x - .5, top + .07, z], [x, top + .045, z + .03], [x + .5, top + .07, z], [x + .78, top + .08, z + .08], [x + .82, 3.02, z + .5], [x + .8, 3.09, z + .97]], .0045, '#1b1916')
}
