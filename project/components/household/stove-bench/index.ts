// A workshop cooking bench: tiled concrete top on tiled cheeks, a cast iron gas ring with its flame, a steamer or a
// lidded stock pot on it, steaming, a greasy tiled splashback and the orange hose running back to the bottle. After common
// Hong Kong kitchen building; inferred. Metres, floor at y 0, front towards +Z, the wall at z = -.27.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { steamer } from '../../props/steamer'
import { basket, basketLid } from '../../props/steamer/baskets'
import { potSteam } from './steam'
import { TILE_DEPTH, tileFace } from './tiles'

type Finish = 'tile' | 'worktop' | 'spill' | 'splash' | 'grout' | 'soot' | 'bowl' | 'render' | 'crock' | 'glassDark' | 'glassOil'
  | 'iron' | 'tin' | 'brass' | 'hose' | 'black' | 'flame'
let made: Record<Finish, T.Material> | undefined
function finishes() {
  if (made) return made
  const r = random(523)
  // Four glazed tiles to the picture, with crazing and a chip or two; grease has run only down upright ones.
  const tiles = (grease: number) => canvasMap(512, 512, c => {
    c.fillStyle = '#4d4638'; c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
      const tone = 196 + Math.floor(r() * 22)
      c.fillStyle = `rgb(${tone},${tone - 3},${tone - 18})`; c.fillRect(x * 256 + 5, y * 256 + 5, 246, 246)
      for (let i = 0; i < 240; i++) { c.fillStyle = 'rgba(100,80,40,.14)'; c.fillRect(x * 256 + 6 + r() * 240, y * 256 + 6 + r() * 240, 1 + r() * 3, 1 + r() * 2) }
    }
    c.strokeStyle = 'rgba(70,55,35,.45)'; c.lineWidth = 1
    for (let i = 0; i < 9; i++) { let px = r() * 512, py = r() * 512; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 5; k++) c.lineTo(px += (r() - .5) * 46, py += (r() - .3) * 36); c.stroke() }
    c.fillStyle = '#6d5a42'
    for (let i = 0; i < 3; i++) { c.beginPath(); const px = r() < .5 ? 6 : 262, py = 6 + r() * 480; c.moveTo(px, py); c.lineTo(px + 30 * r() + 8, py + 4); c.lineTo(px, py + 24 * r() + 8); c.fill() }
    for (let i = 0; i < grease; i++) {
      const px = r() * 512, py = r() * 380, long = 30 + r() * 200
      const g = c.createLinearGradient(0, py, 0, py + long)
      g.addColorStop(0, `rgba(92,56,14,${.14 + r() * .24})`); g.addColorStop(1, 'rgba(92,56,14,0)')
      c.fillStyle = g; c.fillRect(px, py, 3 + r() * r() * 26, long)
    }
  })
  // What the pot has thrown at the wall: a brown fan of grease over the ring, specks and runs, clear at the edges.
  const soot = () => canvasMap(512, 288, c => {
    for (let i = 0; i < 46; i++) {
      const rise = r(), x = 256 + (r() - .5) * (90 + rise * 250), y = 270 - rise * 220, size = 22 + r() * 46
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, `rgba(64,38,10,${.16 * (1 - rise * .6)})`); g.addColorStop(1, 'rgba(64,38,10,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 260; i++) {
      const x = 256 + (r() - .5) * (r() * 420), y = 280 - r() * r() * 250
      c.fillStyle = `rgba(78,44,8,${.25 + r() * .45})`; c.beginPath(); c.arc(x, y, .6 + r() * r() * 3, 0, Math.PI * 2); c.fill()
      if (i % 23 === 0) c.fillRect(x - .8, y, 1.6, 8 + r() * 26)
    }
    // Black crust gathered in the angle with the top.
    const foot = c.createLinearGradient(0, 250, 0, 288)
    foot.addColorStop(0, 'rgba(34,22,8,0)'); foot.addColorStop(1, 'rgba(34,22,8,.7)')
    c.fillStyle = foot; c.fillRect(14, 250, 484, 38)
  })
  // What has boiled over round the ring: a broken brown tide mark, drips and crumbs on the worktop.
  const spill = () => canvasMap(512, 360, c => {
    for (let i = 0; i < 150; i++) {
      const turn = r() * Math.PI * 2, out = 118 + r() * r() * 80
      const x = 256 + Math.cos(turn) * out * 1.05, y = 180 + Math.sin(turn) * out * .9, size = 5 + r() * r() * 26
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, `rgba(82,50,14,${.1 + r() * .22})`); g.addColorStop(.75, 'rgba(82,50,14,.12)'); g.addColorStop(1, 'rgba(82,50,14,0)')
      c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 220; i++) {
      c.fillStyle = `rgba(52,32,10,${.3 + r() * .5})`
      c.fillRect(256 + (r() - .5) * 420 * r() + (r() - .5) * 90, 180 + (r() - .5) * 320, 1 + r() * 3, 1 + r() * 2)
    }
  })
  const std = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial(p)
  const flat = tiles(0), upright = tiles(7), back = tiles(11)
  return made = {
    tile: std({ map: upright, roughness: .28 }),
    worktop: std({ map: flat, color: '#e6dfca', roughness: .34 }),
    spill: std({ map: spill(), transparent: true, depthWrite: false, roughness: .14, polygonOffset: true, polygonOffsetFactor: -2 }),
    splash: std({ map: back, color: '#d8cfb8', roughness: .24 }),
    grout: std({ color: '#554c3b', roughness: .95 }),
    soot: std({ map: soot(), transparent: true, depthWrite: false, roughness: .3, polygonOffset: true, polygonOffsetFactor: -2 }),
    bowl: std({ color: '#d5d3c4', roughness: .18 }),
    render: std({ color: '#77725f', roughness: .92 }),
    iron: std({ color: '#26221e', roughness: .55, metalness: .5 }),
    tin: std({ color: '#8f9089', roughness: .42, metalness: .7 }),
    brass: std({ color: '#8d7038', roughness: .4, metalness: .8 }),
    hose: std({ color: '#b4591c', roughness: .55 }),
    black: std({ color: '#141312', roughness: .35 }),
    flame: new T.MeshBasicMaterial({ color: '#5f8dff', transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending }),
    crock: std({ color: '#4a2c18', roughness: .25 }),
    glassDark: std({ color: '#1c120a', roughness: .08, metalness: .25 }),
    glassOil: std({ color: '#9a7420', roughness: .08, metalness: .2 }),
  }
}

/** `steam` sets bamboo steamers on the ring; otherwise a lidded stock pot and a ladle. */
export function stoveBench(steam: boolean, seed = 1) {
  const m = finishes(), g = new T.Group(), r = random(seed + 9)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const slab = (w: number, h: number, d: number, material: T.Material, x: number, y: number, z: number) =>
    add(new T.BoxGeometry(w, h, d), material, x, y, z)
  // A tiled face with its finished surface at the point given, turned to look along +Z, +X, -X or up.
  type Look = 'z' | 'x' | '-x' | 'up'
  const tiled = (w: number, h: number, x: number, y: number, z: number, look: Look, finish = m.tile, lost?: string[]) => {
    const face = tileFace(w, h, seed * 31 + g.children.length, lost)
    face.translate(0, 0, -TILE_DEPTH)
    if (look === 'up') face.rotateX(-Math.PI / 2)
    else if (look !== 'z') face.rotateY(look === 'x' ? Math.PI / 2 : -Math.PI / 2)
    add(face, finish, x, y, z)
  }
  const tube = (points: number[][], radius: number, material: T.Material) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', .2), points.length * 14, radius, 8), material, 0, 0, 0)

  const wide = .68, back = -.27, front = .21, mid = (back + front) / 2, deep = front - back, top = .7
  // The concrete is cast a tile's depth inside the finished faces, so it shows only as grout in the joints.
  const t = TILE_DEPTH, under = top - .075, wall = back + .015
  slab(wide - 2 * t, .075 - t, deep - t, m.grout, 0, under + (.075 - t) / 2, mid - t / 2)
  tiled(wide, front - wall, 0, top, (wall + front) / 2, 'up', m.worktop)
  add(new T.PlaneGeometry(wide - .02, front - wall - .012).rotateX(-Math.PI / 2), m.spill, 0, top + .0009, (wall + front) / 2)
    .userData.excludeFromBake = true
  tiled(wide, .075, 0, under + .0375, front, 'z')
  for (const s of [-1, 1]) tiled(deep, .075, s * wide / 2, under + .0375, mid, s > 0 ? 'x' : '-x')
  const cheek = .075, cheekFront = front - .03, cheekDeep = cheekFront - back
  for (const s of [-1, 1]) {
    const x = s * (wide / 2 - .045)
    slab(cheek - 2 * t, under, cheekDeep - t, m.grout, x, under / 2, back + (cheekDeep - t) / 2)
    // One tile by the floor has been kicked off the right cheek and never put back.
    tiled(cheek, under, x, under / 2, cheekFront, 'z', m.tile, s > 0 ? ['0,3'] : [])
    for (const out of [-1, 1]) tiled(cheekDeep, under, x + out * cheek / 2, under / 2, back + cheekDeep / 2, out > 0 ? 'x' : '-x')
  }
  slab(wide - .165, .03, deep - .06, m.render, 0, .2, mid - .03)
  slab(wide, .38, .01, m.grout, 0, top + .19, back + .005)
  tiled(wide, .38, 0, top + .19, wall, 'z', m.splash)
  add(new T.PlaneGeometry(wide, .38), m.soot, 0, top + .19, wall + .0008).userData.excludeFromBake = true

  // The ring: an iron body with its knob on the front edge, four pot bearers and a crown of blue flame.
  const z = -.045
  add(new T.CylinderGeometry(.13, .15, .045, 28), m.iron, 0, top + .022, z)
  add(new T.TorusGeometry(.075, .012, 8, 28).rotateX(Math.PI / 2), m.black, 0, top + .048, z)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4
    add(new T.BoxGeometry(.11, .045, .016), m.iron, Math.cos(a) * .14, top + .06, z + Math.sin(a) * .14).rotation.y = -a
  }
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, flame = add(new T.ConeGeometry(.0065, .026 + r() * .012, 6), m.flame, Math.cos(a) * .088, top + .066, z + Math.sin(a) * .088)
    flame.rotation.set(Math.sin(a) * .55, 0, -Math.cos(a) * .55)
  }
  tube([[0, top + .025, z + .14], [0, top - .03, front - .01], [0, top - .038, front + .012]], .012, m.brass)
  add(new T.CylinderGeometry(.026, .03, .022, 14).rotateX(Math.PI / 2), m.black, 0, top - .038, front + .02)
  add(new T.BoxGeometry(.008, .04, .006), m.tin, 0, top - .038, front + .033).rotation.z = .5
  // Down behind the cheek and along the foot of the wall to the bottle.
  tube([[0, top + .02, z - .14], [-.08, top + .03, back + .05], [-.2, top - .09, back + .03], [-.25, .3, back + .05], [-.32, .05, back + .08], [-.42, .02, back + .12]], .011, m.hose)

  // What stands on the ring.
  const on = top + .085
  if (steam) {
    const pan = steamer(0, seed, false)
    pan.position.set(0, on - .355, z)
    g.add(pan)
    // Three woven baskets on the pan's rim, none quite square on the one below, and their lid.
    const rim = on + .271, tall = .076, high = .088
    for (let i = 0; i <= 3; i++) {
      const piece = i < 3 ? basket(.185, high, r() * Math.PI * 2) : basketLid(.185)
      piece.position.set((r() - .5) * .012, rim + i * tall + (i < 3 ? 0 : .006), z + (r() - .5) * .012)
      g.add(piece)
    }
    const crown = rim + 3 * tall + .006
    // Off the lid's crown, round its rim and out of one joint between the baskets.
    g.add(potSteam([
      [0, crown + .1, z, 9], [-.17, crown + .035, z + .06, 5], [.12, crown + .045, z + .13, 5], [.17, rim + tall, z + .08, 3],
    ], seed))
  } else {
    const pot = [[0, 0], [.15, 0], [.162, .012], [.165, .24], [.175, .248], [.166, .255], [.157, .248], [.154, .03], [0, .02]]
    add(new T.LatheGeometry(pot.map(([x, y]) => new T.Vector2(x, y)), 36), m.tin, 0, on, z)
    // The lid sits askew so the steam gets out.
    const lid = add(new T.LatheGeometry([[.172, 0], [.15, .018], [.07, .032], [0, .034]].map(([x, y]) => new T.Vector2(x, y)), 36), m.tin, .022, on + .262, z + .012)
    lid.rotation.z = -.09
    add(new T.SphereGeometry(.022, 12, 8), m.black, .025, on + .302, z + .012)
    // Out through the gap on the raised side of the lid.
    g.add(potSteam([[-.145, on + .285, z + .03, 10], [-.1, on + .285, z + .12, 6]], seed))
    for (const s of [-1, 1]) tube([[s * .163, on + .19, z - .045], [s * .208, on + .19, z - .03], [s * .208, on + .19, z + .03], [s * .163, on + .19, z + .045]], .0085, m.iron)
    // A ladle laid on the tiles.
    add(new T.SphereGeometry(.045, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.tin, .25, top + .045, front - .09)
    tube([[.268, top + .042, front - .125], [.285, top + .02, back + .18], [.29, top + .014, back + .09]], .007, m.tin)
    // A shelf for the seasonings on two iron brackets: oil and soy bottles, a salt jar.
    add(new T.BoxGeometry(.6, .022, .15), m.crock, 0, 1.36, back + .075)
    for (const s of [-1, 1]) tube([[s * .25, 1.35, back + .13], [s * .25, 1.24, back + .008], [s * .25, 1.35, back + .008]], .006, m.iron)
    const bottle = new T.LatheGeometry([[0, 0], [.032, 0], [.035, .01], [.035, .13], [.013, .18], [.013, .215], [0, .216]].map(([x, y]) => new T.Vector2(x, y)), 20)
    const jar = new T.LatheGeometry([[0, 0], [.045, 0], [.052, .02], [.052, .09], [.035, .11], [.038, .122], [0, .124]].map(([x, y]) => new T.Vector2(x, y)), 22)
    for (const [x, finish, shape, tall] of [[-.23, m.glassDark, bottle, 1], [-.14, m.glassOil, bottle, .92], [-.04, m.crock, jar, 1.1], [.09, m.tin, jar, .85], [.2, m.glassDark, bottle, 1.08]] as const) {
      add(shape, finish, x, 1.371, back + .07 + (r() - .5) * .02).scale.y = tall
      add(new T.CylinderGeometry(.015, .015, .016, 12), m.brass, x, 1.371 + (shape === bottle ? .22 : .128) * tall, back + .07)
    }
  }
  // On the shelf: a glazed crock and a few bowls.
  const crock = [[0, 0], [.07, 0], [.1, .05], [.098, .12], [.06, .17], [.066, .185], [0, .19]].map(([x, y]) => new T.Vector2(x, y))
  add(new T.LatheGeometry(crock, 24), m.crock, -.11, .215, mid - .06)
  const bowl = new T.LatheGeometry([[0, .008], [.035, .008], [.036, 0], [.044, 0], [.075, .045], [.069, .047], [.04, .016], [0, .016]].map(([x, y]) => new T.Vector2(x, y)), 24)
  for (let i = 0; i < 4; i++) add(bowl, m.bowl, .13 + r() * .01, .215 + i * .018, mid - .02 + r() * .01)
  return g
}
