import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { yagiAerial } from '../../../../components/electrical/yagi-aerial'
import { potPlant } from '../../../../components/household/balcony-things'
import { puddle, scrap, type Scrap } from '../../../../components/props/ground'
import { contact } from '../../../../components/props/rubbish/contact'
import { bake, block, line, mottled, stick, vec } from './roof-kit'
import { castBlock, masonry } from './roof-masonry'

// P51: a rendered roof hut with black runs, a slab roof, a lit green window, two steps and litter,
// between a low parapet with a welded cage and a tall wet wall. Stands on y = 0, faces +Z.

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

// The face of a kWh meter: the counter wheels in their slot and the turning disc under them.
function meterFace() {
  const map = canvasMap(140, 90, c => {
    c.fillStyle = '#b9b6a4'; c.fillRect(0, 0, 140, 90)
    c.fillStyle = '#1c1b18'; c.fillRect(24, 14, 92, 24)
    c.fillStyle = '#d8d4c4'; c.font = '18px monospace'; c.textAlign = 'center'
    for (const [i, digit] of [...'04827'].entries()) c.fillText(digit, 36 + i * 17, 32)
    c.fillStyle = '#8c8c86'; c.fillRect(18, 54, 104, 9)
    c.fillStyle = '#a02a20'; c.fillRect(64, 54, 8, 9)
    c.fillStyle = '#4a4840'; c.fillRect(30, 72, 80, 3); c.fillRect(46, 79, 48, 3)
    c.fillStyle = 'rgba(70,56,32,.3)'; c.fillRect(0, 0, 140, 90)
  })
  return new T.MeshStandardMaterial({ map, roughness: .25 })
}

export function roofHut() {
  const all = new T.Group(), built = new T.Group(), r = random(51)
  const green = mottled(513, '#2e564a', '#12241e', '#769688', { size: 128, roughness: .55 })
  const rust = mottled(518, '#5a382a', '#21130c', '#9a6444', { size: 128, roughness: .65, metalness: .4 })
  const dark = mottled(11, '#2b2a28', '#0e0d0c', '#6d5a46', { size: 128, roughness: .55, metalness: .6 })
  const concrete = mottled(512, '#77786f', '#4c4e45', '#94928a', { blots: 900, size: 512, roughness: .93 })
  const worn = mottled(531, '#8a877c', '#46443b', '#aeaa9c', { blots: 520, size: 512, roughness: .9 })
  const brick = mottled(18, '#8a5240', '#46261c', '#b47c64', { size: 64 })
  const tar = mottled(532, '#32322f', '#141412', '#62605a', { size: 256, roughness: .95 })
  const black = new T.MeshStandardMaterial({ color: '#111214', roughness: .55 })

  // The hut: one render over brick all round, broken through where damp has got behind it.
  masonry(built, 511, [-1.2, 1.2], [-1.1, .1], 2.7, { opening: { x0: -.45, x1: .75, y0: .85, y1: 2.2 } })

  // The slab roof with its tar felt and drip edge, held down with bricks and a sheet of iron.
  castBlock(built, 2, 0, 2.8, -.2, 2.75, .2, 1.3, concrete)
  block(built, 0, 2.915, -.2, 2.66, .03, 1.22, tar)
  castBlock(built, 3, 0, 2.677, .43, 2.75, .045, .05, worn)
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
  castBlock(built, 4, .15, .865, .1, 1.34, .06, .2, worn)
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
  block(built, 1.212, 1.6, -.3, .02, 1.1, .3, reveal)
  for (const y of [1.05, 1.6, 2.15]) block(built, 1.225, y, -.3, .03, .045, .34, green)
  for (const z of [-.45, -.3, -.15]) block(built, 1.225, 1.6, z, .03, 1.1, .025, green)

  // Down pipe with its brackets and the stain under its broken shoe.
  const pipe = mottled(535, '#5a625c', '#232824', '#8a948c', { size: 64, roughness: .5, metalness: .4 })
  stick(built, vec(-1.05, .2, .17), vec(-1.05, 2.72, .17), .045, pipe, 10)
  stick(built, vec(-1.05, .2, .17), vec(-1.0, .08, .3), .045, pipe, 10)
  for (const y of [.5, 1.4, 2.35]) block(built, -1.05, y, .14, .13, .035, .08, rust)
  // Meter box and the lead that runs to it: a dusty case, a lid lip and the dial behind its little window.
  castBlock(built, 5, -.78, 1.72, .142, .26, .32, .08, mottled(536, '#5c605a', '#2e1c12', '#8c9086', { size: 256, roughness: .6, metalness: .3 }))
  block(built, -.78, 1.892, .147, .29, .02, .1, rust)
  block(built, -.78, 1.76, .1845, .16, .11, .006, black)
  const dial = new T.Mesh(new T.PlaneGeometry(.14, .09), meterFace())
  dial.position.set(-.78, 1.76, .189)
  built.add(dial)
  for (const [x, y] of [[-.88, 1.59], [-.68, 1.59], [-.78, 1.66]]) stick(built, vec(x, y, .178), vec(x, y, .188), .009, dark, 8)
  line(built, vec(-.78, 1.88, .16), vec(-.5, 2.68, .14), -.03, .008, black)
  line(built, vec(-.72, 1.56, .16), vec(-.45, 2.24, .12), .12, .007, black)

  // Two cast steps under the window, their edges knocked and rubbed pale.
  castBlock(built, 6, .48, .13, .45, .8, .26, .62, concrete)
  castBlock(built, 7, .42, .36, .28, .72, .2, .36, concrete)

  // Parapet to the left under its coping, with the welded cage built out on top.
  masonry(built, 515, [-2.8, -1.2], [.24, .46], 1.1)
  castBlock(built, 8, -2.0, 1.125, .35, 1.68, .05, .3, worn)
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
  const cylinder = (radius: number, high: number, y: number, material: T.Material, open = false) => {
    const m = new T.Mesh(new T.CylinderGeometry(radius, radius, high, 20, 1, open), material)
    m.position.set(-2.55, y, .24)
    built.add(m)
  }
  const ring = (radius: number, thick: number, x: number, y: number, z: number, material: T.Material) => {
    const m = new T.Mesh(new T.TorusGeometry(radius, thick, 6, 24).rotateX(Math.PI / 2), material)
    m.position.set(x, y, z)
    built.add(m)
  }
  // Foot ring, welded seam, domed shoulder, valve and the open guard round it, and the hose to indoors.
  cylinder(.11, .04, 1.19, dark, true)
  cylinder(.13, .4, 1.41, red)
  ring(.13, .006, -2.55, 1.42, .24, red)
  for (const [y, flip] of [[1.61, 1], [1.21, -1]]) {
    const dome = new T.Mesh(new T.SphereGeometry(.13, 20, 6, 0, 7, 0, 1.57).scale(1, .5 * flip, 1), red)
    dome.position.set(-2.55, y, .24)
    // The lower end is dished in under the foot ring and never seen.
    if (flip > 0) built.add(dome)
  }
  cylinder(.022, .07, 1.7, dark)
  block(built, -2.52, 1.715, .24, .05, .025, .025, dark)
  for (const s of [-1, 1]) stick(built, vec(-2.55, 1.65, .24 + s * .07), vec(-2.55, 1.75, .24 + s * .07), .007, red, 6)
  ring(.07, .009, -2.55, 1.753, .24, red)
  line(built, vec(-2.495, 1.715, .24), vec(-1.203, 1.62, .05), .34, .009, black)
  // A round biscuit tin, its paint rubbed to the metal, with a lid that overhangs it.
  const enamel = mottled(539, '#8e8a7a', '#4c3020', '#bab8ac', { size: 128, roughness: .45, metalness: .45 })
  const body = new T.Mesh(new T.CylinderGeometry(.13, .128, .23, 24), enamel)
  body.position.set(-1.5, 1.2875, .24)
  built.add(body)
  const cap = new T.Mesh(new T.CylinderGeometry(.138, .138, .035, 24), enamel)
  cap.position.set(-1.5, 1.42, .24)
  built.add(cap)
  for (const y of [1.195, 1.405]) ring(.131, .005, -1.5, y, .24, enamel)

  // Walls to the right: a low one and two tall wet ones.
  masonry(built, 541, [1.245, 2.195], [-.3, -.1], 1.1)
  castBlock(built, 9, 1.725, 1.1225, -.2, .96, .045, .26, worn)
  masonry(built, 542, [1.3, 2.3], [-1, -.8], 2.0, { tone: [118, 120, 112] })
  castBlock(built, 10, 1.8, 2.0225, -.9, 1.04, .045, .25, worn)
  masonry(built, 543, [2.5, 2.7], [-.55, .95], 2.3, { tone: [124, 122, 114] })
  castBlock(built, 11, 2.6, 2.3225, .2, .26, .045, 1.56, worn)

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
