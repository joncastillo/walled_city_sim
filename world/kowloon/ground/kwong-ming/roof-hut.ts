import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, smooth } from '../../../../materials/lattice-noise'
import { yagiAerial } from '../../../../components/electrical/yagi-aerial'
import { potPlant } from '../../../../components/household/balcony-things'
import { puddle, scrap, type Scrap } from '../../../../components/props/ground'
import { contact } from '../../../../components/props/rubbish/contact'
import { bake, block, line, mottled, stick, vec } from './roof-kit'

// P51: a rendered roof hut with black runs, a slab roof, a lit green window, two steps and litter,
// between a low parapet with a welded cage and a tall wet wall. Stands on y = 0, faces +Z.

// Cement render painted for one wall of w by h metres: rain runs from the top, black mould rising from the
// deck, later patches, places where it has dropped off the brick, and cracks.
function render(seed: number, w: number, h: number, tone = [128, 130, 122]) {
  const per = 160, wide = Math.round(w * per), tall = Math.round(h * per)
  const map = canvasMap(wide, tall, c => {
    const r = random(seed), image = c.createImageData(wide, tall)
    for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) {
      const u = x / per, v = (tall - y) / per
      const soot = smooth(.42, .72, fbm(u / 4, v / 4, 9, 9, seed, 4))
      const rise = smooth(.75, .05, v + (fbm(u / 4, v / 4, 17, 17, seed + 1, 3) - .5) * 1.1)
      const run = smooth(.5, .72, fbm(u / 4, v / 16, 44, 6, seed + 2, 3)) * smooth(h * .1, h, v)
      const grit = fbm(u / 2, v / 2, 90, 90, seed + 3, 2) - .5
      const dirt = Math.min(1, soot * .55 + rise * .8 + run * .75)
      const green = rise * .6
      const at = (y * wide + x) * 4
      image.data[at] = tone[0] * (1 - dirt * .78) + grit * 46 - green * 10
      image.data[at + 1] = tone[1] * (1 - dirt * .76) + grit * 46
      image.data[at + 2] = tone[2] * (1 - dirt * .76) + grit * 44 - green * 8
      image.data[at + 3] = 255
    }
    c.putImageData(image, 0, 0)
    // Patches of newer mortar over old breaks, feathered at their edges.
    c.filter = 'blur(3px)'
    for (let i = 0; i < w * h * .7; i++) {
      c.fillStyle = 'rgba(172,168,154,' + (.16 + r() * .22) + ')'
      const x = r() * wide, y = r() * tall, s = (.07 + r() * .2) * per
      c.beginPath()
      for (let k = 0; k < 17; k++) c.lineTo(x + Math.cos(k * .37) * s * (.7 + r() * .6), y + Math.sin(k * .37) * s * (.5 + r() * .5))
      c.fill()
    }
    c.filter = 'none'
    // Render fallen away, showing the brick courses under it.
    for (let i = 0; i < Math.ceil(w * h * .45); i++) {
      const x = r() * wide, y = tall * (.25 + r() * .75), s = (.08 + r() * .16) * per
      c.save()
      c.beginPath()
      for (let k = 0; k < 11; k++) c.lineTo(x + Math.cos(k * .571) * s * (.6 + r() * .7), y + Math.sin(k * .571) * s * (.4 + r() * .6))
      c.closePath(); c.save(); c.clip()
      c.fillStyle = '#6c675e'; c.fillRect(x - s * 2, y - s * 2, s * 4, s * 4)
      const course = .068 * per, long = .21 * per
      for (let row = -6; row < 6; row++) for (let col = -5; col < 5; col++) {
        c.fillStyle = ['#7a3e2c', '#8c4a32', '#5e3226', '#94603e'][Math.floor(r() * 4)]
        c.fillRect(x + col * long + (row & 1) * long / 2, y + row * course, long - 2.5, course - 2.5)
      }
      // Grime has settled on the brick, and the lip of the render shades its top edge.
      c.fillStyle = 'rgba(30,30,24,.35)'; c.fillRect(x - s * 2, y - s * 2, s * 4, s * 4)
      c.restore()
      c.strokeStyle = 'rgba(20,18,14,.5)'; c.lineWidth = 1.5; c.stroke()
      c.restore()
    }
    c.strokeStyle = 'rgba(16,16,14,.75)'
    for (let i = 0; i < w * h * 2.4; i++) {
      let x = r() * wide, y = r() * tall
      c.lineWidth = .5 + r() * .9
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 7; k++) c.lineTo(x += (r() - .5) * 20, y += r() * 17)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .9 })
}

// A wall standing on y0, its own skin painted to its size.
function wall(p: T.Object3D, seed: number, x: number, y0: number, z: number, w: number, h: number, d: number) {
  return block(p, x, y0 + h / 2, z, w, h, d, render(seed, Math.max(w, d), h))
}

// The room seen through the window: green distemper over a darker dado, a tube lamp, a calendar, a shelf of
// bottles and a shirt on a hanger.
function roomPicture() {
  return canvasMap(256, 384, c => {
    const r = random(519)
    c.fillStyle = '#5c9c8c'; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#2f5e52'; c.fillRect(0, 262, 256, 122)
    c.fillStyle = '#c8c0a0'; c.fillRect(0, 258, 256, 5)
    const glow = c.createRadialGradient(105, 40, 5, 105, 40, 260)
    glow.addColorStop(0, 'rgba(236,255,240,.85)'); glow.addColorStop(.35, 'rgba(190,240,214,.3)'); glow.addColorStop(1, 'rgba(10,30,26,.55)')
    c.fillStyle = glow; c.fillRect(0, 0, 256, 384)
    c.fillStyle = '#f8fff6'; c.fillRect(48, 32, 116, 9)
    c.fillStyle = '#6a7a72'; c.fillRect(40, 31, 8, 11); c.fillRect(164, 31, 8, 11)
    // Calendar.
    c.fillStyle = '#e8e0c8'; c.fillRect(34, 86, 62, 92)
    c.fillStyle = '#b02c24'; c.fillRect(34, 86, 62, 36)
    c.fillStyle = '#e8c050'; c.beginPath(); c.arc(65, 104, 11, 0, 7); c.fill()
    c.fillStyle = '#3c3830'
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) c.fillRect(40 + i * 9, 128 + j * 9, 4, 4)
    // Shelf of bottles and tins.
    c.fillStyle = '#4a3222'; c.fillRect(120, 188, 136, 8)
    for (let x = 126; x < 244; x += 17) {
      const h = 16 + r() * 32
      c.fillStyle = ['#7a3a20', '#d8d4c0', '#2c5a40', '#a89038', '#8a2a24'][Math.floor(r() * 5)]
      c.fillRect(x, 188 - h, 12, h)
      if (h > 30) c.fillRect(x + 3, 182 - h, 5, 7)
    }
    // A shirt on its hanger.
    c.strokeStyle = '#3a3a38'; c.lineWidth = 2; c.beginPath(); c.moveTo(182, 62); c.lineTo(182, 76); c.stroke()
    c.fillStyle = '#d4d8cc'; c.beginPath()
    for (const [x, y] of [[170, 76], [196, 76], [220, 92], [212, 108], [202, 100], [205, 162], [160, 162], [163, 100], [152, 108], [146, 92]]) c.lineTo(x, y)
    c.fill()
    // The foot of a bunk.
    c.fillStyle = '#6a4a34'; c.fillRect(0, 300, 150, 12); c.fillRect(138, 270, 9, 114)
    c.fillStyle = '#b86a5a'; c.fillRect(0, 286, 136, 15)
  })
}

export function roofHut() {
  const all = new T.Group(), built = new T.Group(), r = random(51)
  const green = mottled(513, '#2e564a', '#12241e', '#769688', { size: 128, roughness: .55 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const dark = mottled(11, '#2b2a28', '#0e0d0c', '#6d5a46', { size: 128, roughness: .55, metalness: .6 })
  const concrete = mottled(512, '#74766e', '#24261f', '#aaa89c', { blots: 420, runs: 24, size: 256 })
  const worn = mottled(531, '#9a978c', '#4a483f', '#c6c2b4', { size: 128 })
  const brick = mottled(18, '#8a5240', '#46261c', '#b47c64', { size: 64 })
  const tar = mottled(532, '#32322f', '#141412', '#62605a', { size: 256, roughness: .95 })
  const black = new T.MeshStandardMaterial({ color: '#111214', roughness: .55 })

  // Wall round the window, x -1.2..1.2; the opening is -.45..0.75 by .85..2.2.
  wall(built, 511, -.825, 0, 0, .75, 2.7, .2)
  wall(built, 521, .975, 0, 0, .45, 2.7, .2)
  wall(built, 522, .15, 0, 0, 1.2, .85, .2)
  wall(built, 523, .15, 2.2, 0, 1.2, .5, .2)
  for (const s of [-1.1, 1.1]) wall(built, 524 + s, s, 0, -.55, .2, 2.7, .9)
  wall(built, 525, 0, 0, -1.05, 2.4, 2.7, .1)

  // The slab roof with its tar felt and drip edge, held down with bricks and a sheet of iron.
  block(built, 0, 2.8, -.2, 2.75, .2, 1.3, concrete)
  block(built, 0, 2.915, -.2, 2.66, .03, 1.22, tar)
  block(built, 0, 2.69, .43, 2.75, .045, .05, worn)
  for (const [x, z] of [[-1.2, .25], [-.45, .32], [1.15, .1], [1.05, -.7]]) block(built, x, 2.965, z, .22, .07, .1, brick).rotation.y = r() * 3
  const tin = mottled(533, '#80807a', '#54301c', '#c0c0b8', { size: 128, roughness: .45, metalness: .5 })
  const sheet = new T.PlaneGeometry(.9, .7, 72, 1).rotateX(-Math.PI / 2), sp = sheet.attributes.position
  for (let i = 0; i < sp.count; i++) sp.setY(i, Math.sin(sp.getX(i) * 82) * .016)
  sheet.computeVertexNormals()
  const iron = new T.Mesh(sheet, tin.clone())
  iron.material.side = T.DoubleSide
  iron.position.set(.55, 2.955, -.25); iron.rotation.y = .12
  built.add(iron)

  // The lit room behind the window.
  const picture = roomPicture()
  const lit = new T.MeshStandardMaterial({ color: '#304840', map: picture, emissive: '#ffffff', emissiveMap: picture, emissiveIntensity: .8, roughness: .9 })
  const reveal = new T.MeshStandardMaterial({ color: '#2c5448', emissive: '#2a6a58', emissiveIntensity: .35, roughness: .9 })
  const back = new T.Mesh(new T.PlaneGeometry(1.2, 1.35), lit)
  back.position.set(.15, 1.525, -.52)
  built.add(back)
  for (const x of [-.46, .76]) block(built, x, 1.525, -.31, .02, 1.35, .42, reveal)
  block(built, .15, 2.21, -.31, 1.2, .02, .42, reveal)
  block(built, .15, .84, -.31, 1.2, .02, .42, reveal)

  // Timber frame, a sill that sheds water and two casements: one shut, one swung out.
  block(built, .15, .865, .1, 1.34, .06, .2, worn)
  for (const y of [.91, 2.17]) block(built, .15, y, .09, 1.22, .06, .07, green)
  for (const x of [-.43, .15, .73]) block(built, x, 1.54, .09, .055, 1.3, .07, green)
  block(built, -.14, 1.82, .09, .53, .035, .05, green)
  block(built, .44, 1.82, .09, .53, .035, .05, green)
  const glass = new T.MeshStandardMaterial({ color: '#a8ccc0', roughness: .08, metalness: .3, transparent: true, opacity: .22, depthWrite: false })
  block(built, -.14, 1.54, .085, .52, 1.22, .006, glass)
  const swung = new T.Group()
  for (const y of [-.6, .28, .6]) block(swung, .25, y, 0, .5, .045, .035, green)
  for (const x of [.02, .48]) block(swung, x, 0, 0, .045, 1.24, .035, green)
  block(swung, .25, 0, 0, .46, 1.18, .006, glass)
  swung.position.set(.73, 1.54, .13); swung.rotation.y = -.95
  built.add(swung)
  // A faded curtain drawn half across.
  const cloth = new T.PlaneGeometry(.3, 1.22, 24, 8), cp = cloth.attributes.position
  for (let i = 0; i < cp.count; i++) cp.setXYZ(i, cp.getX(i) * (.72 + .28 * Math.abs(cp.getY(i)) / .61), cp.getY(i), Math.sin(cp.getX(i) * 75) * .022)
  cloth.computeVertexNormals()
  const drape = new T.Mesh(cloth, mottled(534, '#b8b49a', '#5a5a44', '#e0dcc4', { size: 128, runs: 8 }).clone())
  drape.material.side = T.DoubleSide
  drape.material.emissive.set('#24382c')
  drape.position.set(.56, 1.54, -.04)
  built.add(drape)
  stick(built, vec(-.45, 2.14, -.03), vec(.75, 2.14, -.03), .006, dark, 4)
  // Rusted bars across the opening, flats let into the render.
  for (let x = -.33; x < .7; x += .145) stick(built, vec(x, .9, .16), vec(x + (r() - .5) * .012, 2.19, .16), .008, rust, 5)
  for (const y of [1.0, 1.5, 2.08]) block(built, .15, y, .165, 1.24, .022, .008, rust)

  // A barred slit in the side wall, lit from the same room.
  block(built, 1.21, 1.6, -.3, .02, 1.1, .3, reveal)
  for (const y of [1.05, 1.6, 2.15]) block(built, 1.225, y, -.3, .03, .045, .34, green)
  for (const z of [-.45, -.3, -.15]) block(built, 1.225, 1.6, z, .03, 1.1, .025, green)

  // Down pipe with its brackets and the stain under its broken shoe.
  const pipe = mottled(535, '#5a625c', '#232824', '#8a948c', { size: 64, roughness: .5, metalness: .4 })
  stick(built, vec(-1.05, .2, .17), vec(-1.05, 2.72, .17), .045, pipe, 10)
  stick(built, vec(-1.05, .2, .17), vec(-1.0, .08, .3), .045, pipe, 10)
  for (const y of [.5, 1.4, 2.35]) block(built, -1.05, y, .14, .13, .035, .08, rust)
  // Meter box and the lead that runs to it.
  block(built, -.78, 1.72, .14, .26, .32, .08, mottled(536, '#6c706a', '#3a2418', '#a4a89c', { size: 64 }))
  block(built, -.78, 1.76, .185, .15, .1, .01, black)
  line(built, vec(-.78, 1.88, .16), vec(-.5, 2.68, .14), -.03, .008, black)
  line(built, vec(-.72, 1.56, .16), vec(-.45, 2.24, .12), .12, .007, black)

  // Two steps under the window, their edges rubbed pale.
  block(built, .48, .13, .45, .8, .26, .62, concrete)
  block(built, .42, .36, .28, .72, .2, .36, concrete)
  block(built, .48, .262, .745, .82, .025, .05, worn)
  block(built, .42, .462, .45, .74, .025, .05, worn)

  // Parapet to the left under its coping, with the welded cage built out on top.
  wall(built, 515, -2.0, 0, .35, 1.6, 1.1, .22)
  block(built, -2.0, 1.125, .35, 1.68, .05, .3, worn)
  for (const x of [-2.8, -1.22]) for (const z of [.02, .5]) stick(built, vec(x, 1.1, z), vec(x, 2.08, z), .022, rust, 6)
  for (let x = -2.66; x < -1.26; x += .145) {
    stick(built, vec(x, 1.15, .5), vec(x, 2.05, .5), .009, rust, 5)
    stick(built, vec(x, 2.05, .5), vec(x, 2.08, .02), .009, rust, 4)
  }
  for (const y of [1.16, 1.55, 2.05]) {
    stick(built, vec(-2.82, y, .51), vec(-1.2, y, .51), .014, rust)
    for (const x of [-2.8, -1.22]) stick(built, vec(x, y, .02), vec(x, y, .5), .012, rust)
  }
  block(built, -2.01, 1.16, .26, 1.56, .025, .5, mottled(537, '#6a5438', '#2e2114', '#9a8260', { size: 128 }))
  // A gas cylinder and a lidded tin kept inside it.
  const red = mottled(538, '#8a3020', '#3a120a', '#b85038', { size: 64, roughness: .45 })
  const can = new T.Mesh(new T.CylinderGeometry(.13, .13, .46, 16), red)
  can.position.set(-2.55, 1.4, .24)
  const shoulder = new T.Mesh(new T.SphereGeometry(.13, 16, 6, 0, 7, 0, 1.57).scale(1, .55, 1), red)
  shoulder.position.set(-2.55, 1.63, .24)
  const collar = new T.Mesh(new T.TorusGeometry(.06, .014, 5, 14).rotateX(Math.PI / 2), dark)
  collar.position.set(-2.55, 1.73, .24)
  built.add(can, shoulder, collar)
  block(built, -1.5, 1.3, .2, .24, .26, .2, mottled(539, '#c4c0b8', '#76726a', '#ece8e0', { size: 64 }))

  // Walls to the right: a low one and two tall wet ones.
  wall(built, 541, 1.72, 0, -.2, .95, 1.1, .2)
  block(built, 1.72, 1.12, -.2, .99, .045, .26, worn)
  wall(built, 542, 1.8, 0, -.9, 1.0, 2.0, .2)
  wall(built, 543, 2.6, 0, .2, .2, 2.3, 1.5)
  block(built, 2.6, 2.32, .2, .26, .045, 1.56, worn)

  // Welded frames on the slab for aerials and washing: uneven, some bent over.
  for (let i = 0; i <= 10; i++) {
    const x = -1.3 + i * .26 + (r() - .5) * .08, mid = vec(x + (r() - .5) * .06, 3.6 + r() * .3, -.6)
    stick(built, vec(x, 2.9, -.6), mid, .016, i % 3 ? rust : dark, 5)
    stick(built, mid, vec(mid.x + (r() - .5) * .3, mid.y + .15 + r() * .5, -.6 + (r() - .5) * .15), .012, rust, 5)
  }
  for (const y of [3.2, 3.62]) stick(built, vec(-1.36, y, -.58), vec(1.36, y + (r() - .5) * .14, -.58), .012, dark, 5)

  // Cables: down to the cage, across to the tall wall, and a red line strung right over the front.
  for (let i = 0; i < 9; i++)
    line(built, vec(-1.2 + i * .28, 3.3 + r() * .5, -.57), i % 2 ? vec(-2.8 + r() * 1.4, 2.08, .5) : vec(2.55, 2.0 + r() * .3, r() - .4), .2 + r() * .45, .006, black)
  for (let i = 0; i < 4; i++) line(built, vec(-1.36, 2.82, .3 - i * .05), vec(-2.82, 2.08, .45), .12 + i * .09, .007, black)
  line(built, vec(-2.82, 2.1, .52), vec(2.55, 2.22, .55), .09, .006, red)

  // A brown glazed jar with its wooden lid.
  const jar = new T.Mesh(new T.LatheGeometry([[0, 0], [.13, 0], [.21, .1], [.23, .24], [.19, .37], [.12, .43], [.14, .47], [.11, .47]].map(([x, y]) => new T.Vector2(x, y)), 24),
    mottled(530, '#6e4c26', '#2a1808', '#c09858', { size: 128, roughness: .22 }))
  jar.position.set(2.12, 0, .6)
  const lid = new T.Mesh(new T.CylinderGeometry(.14, .14, .03, 20), mottled(544, '#7a6040', '#34261a', '#a89068', { size: 64 }))
  lid.position.set(2.12, .485, .6)
  built.add(jar, lid)
  all.add(bake(built))

  // Two aerials on the slab, pots on the sill and in the cage.
  for (const [x, height, seed] of [[-.8, 1.7, 4], [.95, 1.35, 9]]) {
    const aerial = yagiAerial(height, seed)
    aerial.position.set(x, 2.93, -.35)
    all.add(aerial)
  }
  for (const [x, y, z, kind, seed] of [[-.25, .895, .24, 'onions', 3], [-2.15, 1.175, .28, 'leafy', 7], [-1.82, 1.175, .2, 'aloe', 8], [-.55, 0, .45, 'leafy', 12]] as const) {
    const pot = potPlant(kind, seed)
    pot.position.set(x, y, z)
    all.add(pot)
  }
  // Water standing below the pipe, and the litter nobody carries down ten flights.
  const wet = puddle(1.1, .7, 51)
  wet.position.set(-.95, 0, .55)
  all.add(wet)
  for (const [x, z, w, d] of [[0, .1, 2.8, .5], [-2, .46, 1.9, .4], [2.05, .1, .8, 1.6]]) contact(all, w, d).position.set(x, .006, z)
  const kinds: Scrap[] = ['paper', 'paper', 'wrapper', 'card', 'can', 'bottle', 'stick', 'film', 'crumbs', 'crumbs']
  for (let i = 0; i < 54; i++) {
    const bit = scrap(kinds[i % kinds.length], 500 + i)
    // Thickest against the walls and in the corner by the jar.
    const corner = i % 3 === 0
    bit.position.set(corner ? 1.55 + r() * .85 : -2.7 + r() * 4.2, .004, corner ? .15 + r() * .75 : .5 + r() * r() * .55 + (i % 2) * .05)
    if (bit.position.x > 0 && bit.position.x < .95 && bit.position.z < .85) bit.position.z += .35
    bit.rotation.y = r() * 6
    all.add(bit)
  }
  return all
}
