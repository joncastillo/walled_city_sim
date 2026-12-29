import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, smooth } from '../../../../materials/lattice-noise'
import { block, mottled, stick, vec } from './roof-kit'
import { fittings } from './distant-fittings'
import { ridgeHigh, ridgeHills, ridgeWide } from './lion-ridge'


// What lies round the City, studied from the aerial and outskirts photographs: estate towers, the hills and
// an airliner on the Kai Tak approach. Built at full size; the placing code shrinks and brings them near.

// A housing block face: floor bands, window bays with their own tones, and here and there washing.
// Blocks of one size and colour share one painted face.
const faces = new Map<string, T.MeshStandardMaterial>()
function facade(seed: number, bays: number, floors: number, wall: string, shade: string, { glass = .5, strips = false, weathered = false } = {}) {
  const cw = 24, ch = 24, key = [bays, floors, wall, shade, glass, strips, weathered].join()
  const made = faces.get(key)
  if (made) return made
  const map = canvasMap(bays * cw, floors * ch, c => {
    const r = random(seed)
    c.fillStyle = wall; c.fillRect(0, 0, bays * cw, floors * ch)
    for (let j = 0; j < floors; j++) {
      for (let i = 0; i < bays; i++) {
        const x = i * cw, y = j * ch
        c.fillStyle = shade
        if (strips) { if (i % 3 === 1) c.fillRect(x, y, cw, ch) }
        c.fillStyle = ['#2c3236', '#3d464c', '#56606a', '#22262a'][Math.floor(r() * 4)]
        c.fillRect(x + cw * (1 - glass) / 2, y + 7, cw * glass, ch - 11)
        if (r() < .12) { c.fillStyle = ['#c8c4bc', '#a85a48', '#5a7a9a', '#d8d0a8'][Math.floor(r() * 4)]; c.fillRect(x + 5 + r() * 8, y + 13, 7, 8) }
        c.fillStyle = shade; c.fillRect(x + cw * (1 - glass) / 2 - 1, y + ch - 5, cw * glass + 2, 2)
      }
      c.fillStyle = shade + '90'; c.fillRect(0, j * ch, bays * cw, 2)
    }
    // Years of rain: a shadow under each window head, frames, and grey runs from the sills.
    if (weathered) for (let j = 0; j < floors; j++) for (let i = 0; i < bays; i++) {
      const x = i * cw + cw * (1 - glass) / 2, y = j * ch
      c.fillStyle = '#10141888'; c.fillRect(x, y + 7, cw * glass, 3)
      c.fillStyle = '#e8e6de'; c.fillRect(x + cw * glass / 2 - .5, y + 7, 1, ch - 11)
      for (const at of [x, x + cw * glass - 2]) if (r() < .55) {
        const long = 5 + r() * 26, run = c.createLinearGradient(0, y + ch - 3, 0, y + ch - 3 + long)
        run.addColorStop(0, '#4a463c66'); run.addColorStop(1, '#4a463c00')
        c.fillStyle = run; c.fillRect(at, y + ch - 3, 2, long)
      }
    }
    for (let i = 0; i < bays * floors; i++) { c.fillStyle = i % 2 ? '#00000012' : '#ffffff14'; c.fillRect(r() * bays * cw, r() * floors * ch, 6 + r() * 20, 3 + r() * 30) }
  })
  const material = new T.MeshStandardMaterial({ map, roughness: .85 })
  faces.set(key, material)
  return material
}

// A slab with windows on all four faces, a roof and a parapet.
function slab(p: T.Object3D, seed: number, x: number, z: number, w: number, h: number, d: number, wall: string, shade: string,
  roof: T.Material, opts: { glass?: number, strips?: boolean, fine?: number, weathered?: boolean, tank?: boolean } = {}, y = 0) {
  const floors = Math.max(2, Math.round(h / 2.8))
  const face = (wide: number, s: number) => facade(seed + s, Math.max(2, Math.round(wide / (opts.strips ? (opts.fine ?? 1.5) : 2.2))), floors, wall, shade, opts)
  const front = face(w, 0), side = face(d, 1)
  // Separate skins for the four walls, so the scene's batching keeps each one.
  // The core sits a little inside its faces, so a nudged box never swallows its own windows.
  const core = block(p, x, y + h / 2, z, w - .2, h, d - .2, roof)
  for (const [map, wide, dx, dz, yaw] of [[front, w, 0, d / 2 + .02, 0], [front, w, 0, -d / 2 - .02, Math.PI], [side, d, w / 2 + .02, 0, Math.PI / 2], [side, d, -w / 2 - .02, 0, -Math.PI / 2]] as const) {
    const face = new T.Mesh(new T.PlaneGeometry(wide, h), map)
    face.position.set(x + dx, y + h / 2, z + dz)
    face.rotation.y = yaw
    p.add(face)
  }
  const gap = opts.tank ? .004 : 0
  const deck = block(p, x, y + h + .35 + gap / 2, z, w + .2, .7 - gap, d + .2, roof)
  if (opts.tank) core.userData.fixedRoof = deck.userData.fixedRoof = true
}

const concrete = (seed: number, tone = '#a4a6a4') => mottled(seed, tone, '#565a5c', '#d0d0cc', { size: 128 })
// The slate grey of the estate roofs.
const slate = (seed: number) => concrete(seed, '#8a9098')

// The dark wooded hill that stands behind the eastern estates.
function wooded(p: T.Object3D) {
  const geo = new T.SphereGeometry(1, 96, 32, 0, Math.PI * 2, 0, 1.6).scale(110, 70, 24), at = geo.attributes.position
  // Spurs and tree clumps break the skyline.
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    at.setY(i, y * (1 + .14 * Math.sin(x * .07) + .07 * Math.sin(x * .23 + 1) + .03 * Math.sin(x * .9 + y * .7)))
  }
  geo.computeVertexNormals()
  const hill = new T.Mesh(geo, mottled(205, '#2e3a28', '#121a12', '#5a6440', { blots: 900 }))
  hill.position.set(-6, -4, -50)
  p.add(hill)
  // A paler further spur behind, as the haze lays one hill on another.
  const far = hill.clone()
  far.position.set(60, -12, -110)
  far.material = hill.material.clone()
  ;(far.material as T.MeshStandardMaterial).color.set('#c8d4e0')
  ;(far.material as T.MeshStandardMaterial).emissive.set('#303a48')
  p.add(far)
}

// P20: a row of tall cream towers with dark recesses and red tank rooms on top.
export function redCapTowers({ hill = true } = {}) {
  const all = new T.Group(), roof = concrete(201, '#b4a89a'), extra = fittings(all, 20), weathered = true
  for (const [i, x] of [-38, -18, 2, 22, 40].entries()) {
    const h = 56 + (i % 3) * 3, z = (i % 2) * -5
    block(all, x + 3.6, h - 2 + 1.6, z - 2, 4, 3, 5, roof)
    slab(all, 280 + i, x + 1.8, z + 1, 2.6, h - 6 - (i % 4) * 4, 13, '#e8d4bc', '#8c6c58', roof, { glass: .4, weathered }, 0)
    block(all, x - 7.4, (h - 14) / 2, z - 6, 2.6, h - 14, 6, mottled(240 + i, '#d8d0c4', '#8a8078', '#f0ece4', { size: 64 }))
    const cream = ['#d8b898', '#e4ccb0', '#c8a488', '#dcc0a4', '#ccac94'][i]
    slab(all, 210 + i * 7, x - 3.6, z, 6.5, h, 11, cream, '#8c6c58', roof, { glass: .45, strips: true, weathered, tank: i < 4 })
    slab(all, 214 + i * 7, x + 3.6, z - 2, 6.5, h - 2, 9, '#c4a488', '#7a5c4a', roof, { glass: .55, weathered })
    for (const s of [-6.7, -3.6, -.9, 1.2, 5.9]) block(all, x + s, h * .46, z + 5.6, .35, h * .92, .35, concrete(250, '#e8d4bc'))
    block(all, x, h * .47, z + 1.5, 1.7, h * .94, 8, mottled(230 + i, '#38302e', '#141010', '#5a4c44', { size: 64 }))
    // The red tank rooms that name the row; the last tower's has the usual plant instead.
    if (i < 4) {
      extra.tankRoom(x - 3.6, h + .7, z, 5, 4.4, 6)
      extra.parapet(x - 3.6, h + .7, z, 6.5, 11, roof)
    } else extra.roof(x - 3.6, h + .7, z, 6.5, 11)
    extra.roof(x + 3.6, h - 2 + .7, z - 2, 6.5, 9)
    extra.lived(x - 3.6, 6.5, h, z + 5.5)
    extra.lived(x + 3.6, 6.5, h - 2, z + 2.5)
    if (i === 0 && hill) wooded(all)
    slab(all, 260 + i, x + 9, z + 7, 8, 14 + (i % 3) * 7, 7, '#c8b8a0', '#7c6c5c', roof)
    slab(all, 270 + i, x + 10, z - 20, 7, h - 9, 8, '#c0b0a0', '#6c5c50', roof, { strips: true, weathered })
    extra.roof(x + 10, h - 9 + .7, z - 20, 7, 8)
  }
  extra.done()
  return all
}

// P21: stepped cream slab blocks with grey roofs and lift rooms, ground shops along the foot.
export function estateSlabs() {
  const all = new T.Group(), roof = slate(211), extra = fittings(all, 21)
  for (const [i, [x, z, w, h, d]] of [[-24, 0, 23, 40, 13], [-4, 5, 19, 35, 12], [17, -1, 26, 40, 13], [17, 29, 13, 20, 14]].entries()) {
    slab(all, 300 + i * 5, x, z, w, h, d, i === 3 ? '#e4d8c4' : '#f0e4cc', '#b49c84', roof, { glass: .46, strips: true, fine: 1.2, weathered: true })
    block(all, x, h + 1.4, z, w * .42, 1.5, d * .7, concrete(212 + i, '#d8ccb8'))
    block(all, x + w * .04, h + 3.4, z - 1, w * .2, 2.6, d * .45, concrete(224 + i, '#c8bca8'))
    for (const s of [-1, 1]) block(all, x, h + 1.05, z + s * d * .24, w - .4, .18, d * .52, slate(228 + i)).rotation.x = s * .2
    block(all, x, 4.5, z + d / 2 + .8, w + .2, 9, .12, new T.MeshStandardMaterial({ color: '#66727c', transparent: true, opacity: .45, depthWrite: false }))
    block(all, x, 1.5, z + d / 2 + .2, w * .92, 2.6, .3, mottled(218, '#3a3c40', '#14161a', '#787c80', { size: 64 }))
    for (const s of [-.37, .05, .41]) block(all, x + w * s, h / 2, z + d / 2 + .75, .22, h, .22, concrete(221, '#6c6660'))
    for (const s of [-.17, .24]) block(all, x + w * s, h / 2, z + d / 2 + .3, 1.3, h, .3, mottled(223, '#8a7866', '#4a3e34', '#b4a490', { size: 64 }))
    block(all, x, h + .9, z + d / 2, w + .3, .5, .4, concrete(222, '#e8e0d0'))
    // Household clutter on the open front, plant on both ends of the roof, and the lift rooms' own openings.
    extra.lived(x - w * .14, w * .66, h, z + d / 2 + .75)
    for (const s of [-1, 1]) extra.roof(x + s * w * .36, h + .7, z, w * .24, d - 1)
    extra.windows(x, h + 1.4, z + d * .35 + .03, w * .42, 4)
    extra.windows(x + w * .04, h + 3.6, z - 1 + d * .225 + .03, w * .2, 2)
    extra.aerial(x + w * .04, h + 4.7, z - 1, 2.6)
    for (let y = 3.5; y < h; y += 2.8) block(all, x, y, z + d / 2 + .35, w, .18, .7, concrete(217, '#e4d8c0'))
    for (let k = 1; k < w / 5; k++) block(all, x - w / 2 + k * 5, h / 2, z + d / 2 + .25, .5, h, .5, concrete(216, '#d8ccb4'))
    block(all, x, 2, z + d / 2 + 1.2, w + 1, .5, 2.4, roof)
    if (i < 3) slab(all, 330 + i, x + w * .36, z + d / 2 + 2, w * .24, h - 1.5, 4, '#f4e8d0', '#a89078', roof, { glass: .42, strips: true, fine: 1.2 })
  }
  block(all, 4, -.3, 4, 90, .6, 44, mottled(219, '#7c8288', '#3c4248', '#b0b4b4', { size: 256 }))
  const car = mottled(220, '#c8a040', '#6a5018', '#e8d890', { size: 32 })
  for (const [x, z] of [[-18, 18], [-2, 20], [9, 16]]) block(all, x, .8, z, 4, 1.4, 2, car)
  extra.done()
  return all
}

// P59: white estate towers, each a tall core with stepped wings.
export function whiteTowers({ hill = true } = {}) {
  const all = new T.Group(), roof = mottled(590, '#c4c6c6', '#9a9c9c', '#d8d8d4', { size: 128 }), white = '#dcd8d0', grey = '#96908c'
  const extra = fittings(all, 59)
  for (const [i, x] of [-30, 3, 33].entries()) {
    const h = 58 - i * 2
    slab(all, 600 + i * 9, x, 1, 7, h + 1, 8, white, '#b0b4b6', roof, { glass: .3, weathered: true })
    for (const s of [-1, 1]) {
      slab(all, 603 + i * 9 + s, x + s * 7.6, -1.5, 8.2, h - 6, 7, '#c8c2bc', '#7c6e68', roof, { glass: .5, strips: true, fine: .9, weathered: true })
      for (let y = 4; y < h - 7; y += 2.8) block(all, x + s * 7.6, y, 2.2, 8.2, .16, .5, roof)
      // The wing ends in two more steps down.
      slab(all, 605 + i * 9 + s, x + s * 12.55, -3.5, 1.7, h - 11, 7, white, grey, roof, { glass: .5, strips: true, weathered: true })
      slab(all, 607 + i * 9 + s, x + s * 14.35, -4.5, 1.9, h - 19, 6, '#d0ccc2', grey, roof, { glass: .5, weathered: true })
      extra.lived(x + s * 7.6, 8.2, h - 6, 2.3)
      extra.roof(x + s * 7.6, h - 6 + .7, -1.5, 8.2, 7)
      extra.roof(x + s * 14.35, h - 19 + .7, -4.5, 1.9, 6)
    }
    if (i === 0 && hill) {
      const back = new T.Group()
      wooded(back)
      back.children.pop() // no paler spur here: the photograph shows one dark slope
      back.position.set(8, -4, -10)
      back.scale.set(1, 1.15, 1)
      all.add(back)
    }
    extra.roof(x, h + 1.7, 1, 7, 8)
    for (const s of [-7.6, 7.6]) {
      const bay = new T.Mesh(new T.CylinderGeometry(.9, .9, h - 7, 12), mottled(690 + i, '#d4d4d0', '#8a8c90', '#f0f0ec', { size: 64 }))
      bay.position.set(x + s, (h - 7) / 2, 2.2)
      all.add(bay)
    }
    const core = new T.Mesh(new T.CylinderGeometry(2.5, 2.5, h + 1, 24), mottled(670 + i, '#e4e4e0', '#9a9ca0', '#f8f8f4', { size: 64 }))
    core.position.set(x, (h + 1) / 2, 5.8)
    block(all, x, h + 1.6, 5.8, 4.4, 1.1, 4.4, roof)
    all.add(core)
    // Curved balcony lips round the front of each core, one a floor.
    const lip = new T.TorusGeometry(2.55, .17, 6, 24, Math.PI).rotateX(Math.PI / 2)
    const shade = mottled(680, '#5a5c60', '#303236', '#8a8e94', { size: 32 })
    for (let y = 4; y < h; y += 2.8) {
      const rail = new T.Mesh(lip, roof), slot = block(all, x, y + 1.3, 8.3, 1, 1.2, .12, shade)
      rail.position.set(x, y, 5.8)
      slot.name = 'slot'
      all.add(rail)
    }
    for (const s of [-3.7, 3.7, -11.6, 11.6]) block(all, x + s, (h - (Math.abs(s) > 4 ? 12 : 6)) / 2, 2.1 - (Math.abs(s) > 4 ? 2 : 0), .7, h - (Math.abs(s) > 4 ? 12 : 6), .5, mottled(660, '#4a4c50', '#1c1e22', '#787a80', { size: 32 }))
  }
  for (const [x, w, h] of [[-31, 19, 12], [-9, 10, 9], [17, 17, 13], [40, 12, 8]]) {
    slab(all, 650 + x, x, 14, w, h, 8, '#d4d6d4', grey, roof, { weathered: true })
    extra.lived(x, w, h, 18)
    extra.roof(x, h + .7, 14, w, 8)
  }
  extra.done()
  return all
}

// P58: the Lion Rock ridge to the north (lion-ridge.ts), with what stands on and before it.
export function lionRidge() {
  const all = new T.Group(), r = random(58)
  const { group, height } = ridgeHills()
  all.add(group)
  const wide = ridgeWide, high = ridgeHigh
  // A bare excavated mound, cut in benches, and the low green spur before it.
  for (const [x, w, h, tone, cut] of [[-95, 55, 24, '#80705c', 1], [-55, 80, 17, '#2c3c28', 0], [70, 120, 12, '#283624', 0]] as const) {
    const geo = new T.SphereGeometry(1, 72, 24, 0, Math.PI * 2, 0, 1.6), at = geo.attributes.position
    for (let i = 0; i < at.count; i++) {
      const vx = at.getX(i), vy = at.getY(i), vz = at.getZ(i), round = Math.atan2(vz, vx) / (Math.PI * 2) + .5
      // Uneven ground; the worked face steps up in flats and banks.
      const rough = 1 + (fbm(round, vy, 18, 5, 615 + w, 3) - .5) * (cut ? .3 : .5)
      const up = Math.max(0, vy) * 5, step = cut ? (Math.floor(up) + smooth(.55, 1, up % 1)) / 5 : vy
      // The flats and banks draw in with their own height, so none overhangs the one below.
      const draw = cut ? Math.sqrt(Math.max(0, 1 - step * step) / Math.max(.001, 1 - vy * vy)) : 1
      at.setXYZ(i, vx * rough * Math.min(1.6, draw), step * (cut ? 1 : rough), vz * rough * Math.min(1.6, draw))
    }
    geo.scale(w, h, 14).computeVertexNormals()
    const mound = new T.Mesh(geo, mottled(590 + w, tone, '#1c2418', cut ? '#a89880' : '#5c6840', { blots: 900, size: 256 }))
    mound.position.set(x, 0, 35)
    all.add(mound)
  }
  const steel = mottled(599, '#2a3038', '#101418', '#5a626c', { size: 32 })
  for (const u of [.14, .93]) {
    const x = (u - .5) * wide, base = height(u) * high - 1
    for (const s of [-1, 1]) stick(all, vec(x + s * 1.6, base, -58), vec(x + s * .25, base + 13, -58), .25, steel)
    for (const k of [6, 9.5, 12.5]) stick(all, vec(x - 2, base + k, -58), vec(x + 2, base + k, -58), .2, steel)
  }
  // Thin ragged cloud: many small wisps, thickest along the middle and torn at the ends.
  const puff = canvasMap(512, 64, c => {
    const s = random(587)
    for (let i = 0; i < 620; i++) {
      const x = 24 + s() * 464, thick = Math.sin(x / 512 * Math.PI) * (.4 + fbm(x / 512, .5, 9, 1, 616, 3))
      const rad = 2 + s() * 9 * thick, y = 32 + (s() - .5) * 26 * thick
      const g = c.createRadialGradient(x, y, 0, x, y, rad)
      g.addColorStop(0, '#f4f0f02c'); g.addColorStop(1, '#f4f0f000')
      c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
  })
  for (const [x, y, w] of [[-230, 118, 130], [-60, 132, 170], [190, 122, 150], [60, 108, 80]]) {
    const cloud = new T.Mesh(new T.PlaneGeometry(w * 1.5, w * .11), new T.MeshBasicMaterial({ map: puff, transparent: true, depthWrite: false }))
    // Each at its own depth, so two that overlap never share a plane.
    cloud.position.set(x, y, -150 - y * .1)
    all.add(cloud)
  }
  // The estates and low roofs that stand before the ridge.
  const faces = [0, 1, 2].map(i => facade(580 + i, 3, 8, ['#d8d6d4', '#c4bcb4', '#b0a8a8'][i], '#6c6a70'))
  for (let i = 0; i < 700; i++) {
    const tall = i < 40, x = tall ? -20 + r() * 270 : -300 + r() * 600, h = tall ? 10 + r() * 16 : 3 + r() * 9
    // Each foot sits at its own depth, so no two undersides share a plane.
    block(all, x, h / 2 - (i * .0171) % 4, 55 + (i * .0293) % 20 + r() * .004, 4 + r() * 5, h, 4, faces[i % 3])
  }
  return all
}
