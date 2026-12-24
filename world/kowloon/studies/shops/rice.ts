import { T, box, rod, plaster, tube, place, label, glassCase, random, glow, light, wire, drum, type Shop } from './kit'
import { sections } from '../../shops/shared/said'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { concreteFloor } from '../../../../materials/concrete'
import { floorContact } from './contact'
import { wares, tinStack, cartons, jar, bottle, board, print } from './wares'
import { art, artMaterial } from './art'
import { bag } from './crumple'
import { grimy } from './flour-wear'
import { loadRubbish } from '../../../../components/props/rubbish'
import { sack } from '../../../../components/props/sack'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { shopFinish } from '../../../../materials/shop-finish'
import { reclaimed } from '../../../../materials/reclaimed'

// The soft bloom round a bare lamp.
let halo: T.Texture | undefined
function glare(g: T.Object3D, x: number, y: number, z: number, size: number, strength = .8) {
  halo ??= canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    fade.addColorStop(0, '#fff6e0ff')
    fade.addColorStop(.2, '#ffecc466')
    fade.addColorStop(1, '#ffecc400')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  })
  const bloom = new T.Sprite(new T.SpriteMaterial({ map: halo, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, opacity: strength }))
  bloom.scale.setScalar(size)
  return place(g, bloom, x, y, z)
}

// Everything that has collected overhead: flex, pipes, hooks, loose rag and cloudy film bags on strings.
function overhead(g: T.Group) {
  const r = random(3107), dark = ['#17140f', '#2b261e', '#453d2e', '#5c5444']
  for (let i = 0; i < 46; i++) {
    const x = -1.6 + r() * 3.2, z = -.15 - r() * 1.7, y = 2.34 + r() * .24
    wire(g, [[x, 2.6, z], [x + (r() - .5) * .5, y - r() * .2, z + (r() - .5) * .3], [x + (r() - .5) * .8, y + .1, z + (r() - .5) * .5]], .002 + r() * .006, dark[i % 4])
  }
  for (let i = 0; i < 12; i++) {
    const z = -.2 - r() * 1.7, y = 2.3 + r() * .27
    rod(g, [-1.64, y, z], [-.1 + r() * 1.7, y - r() * .2, z + (r() - .5) * .6], .006 + r() * .016, dark[1 + i % 3], 6)
  }
  const film = new T.MeshPhysicalMaterial({ color: '#e4e6dc', transparent: true, opacity: .34, roughness: .12, depthWrite: false })
  for (let i = 0; i < 18; i++) {
    const x = .9 + r() * .72, z = -.75 - r() * .85, y = 1.5 + r() * .48, size = .03 + r() * .045
    const geo = new T.IcosahedronGeometry(size, 3), at = geo.attributes.position
    for (let j = 0; j < at.count; j++) {
      const px = at.getX(j), py = at.getY(j), pz = at.getZ(j), fold = 1 + .2 * Math.sin(px * 130 + i) * Math.sin(py * 90) + .12 * Math.sin(pz * 160 + i)
      const up = py / size, pinch = up > .2 ? 1 - .75 * (up - .2) : 1
      at.setXYZ(j, px * fold * pinch, py * (1.6 + r() * .02), pz * fold * pinch)
    }
    geo.computeVertexNormals()
    place(g, new T.Mesh(geo, film), x, y, z, r() * 3)
    if (i % 2) bag(g, x, y - size * 1.1, z, size * .6, size * 1.3, ['#8a6a44', '#a5a294', '#6a4630', '#b9b4a2'][i % 4], 500 + i)
    rod(g, [x, y + size, z], [x + (r() - .5) * .06, 2.6, z], .0016, '#4a4438', 3)
  }
}

// Floor, side walls, ceiling and a back wall with the passage mouth left open.
function room(g: T.Group, back: number) {
  const wall = grimy('#605c52', 6, { dirt: 1.4, flour: 0, smooth: true }), floor = concreteFloor()
  floor.color.set('#36322c')
  floor.roughness = .4
  box(g, [0, -.04, back / 2], [3.3, .08, -back], floor)
  // The left wall is limewash, much paler than the rest.
  const pale = grimy('#aaa79a', 7, { dirt: 1.3, flour: 0, smooth: true })
  box(g, [-1.71, 1.3, back / 2], [.12, 2.6, -back], pale)
  box(g, [1.71, 1.3, back / 2], [.12, 2.6, -back], wall)
  box(g, [-1.36, 1.3, back - .06], [.82, 2.6, .12], pale)
  box(g, [.86, 1.3, back - .06], [1.82, 2.6, .12], wall)
  box(g, [-.5, 2.35, back - .06], [.9, .5, .12], wall)
  box(g, [0, 2.66, (back - .12) / 2], [3.54, .12, -back + .12], plaster('#4a4338', 9))
}

// The passage runs on behind the store: wet floor, two doors, a lamp and a lit wall at the far end.
function passage(g: T.Group, back: number) {
  const end = back - 1.7, wall = grimy('#4c4a42', 23, { dirt: 1.4, flour: 0, rust: true, smooth: true }), floor = concreteFloor(), frame = '#5a574a', r = random(23)
  floor.color.set('#1c1b17')
  floor.roughness = .04
  box(g, [-.5, -.04, (back + end) / 2], [.9, .08, back - end], floor)
  for (const x of [-1.01, .01]) box(g, [x, 1.05, (back + end) / 2 - .06], [.12, 2.1, back - end - .12], wall)
  box(g, [-.5, 2.16, (back + end) / 2 - .06], [1.14, .12, back - end - .12], plaster('#24221c', 24, 2))
  box(g, [-.5, 1.05, end - .06], [1.14, 2.1, .12], plaster('#5f5d53', 25, 2.8))
  for (const [i, z] of [back - .45, back - 1.15].entries()) {
    box(g, [-.062, .9, z], [.024, 1.8, .46], i ? '#6a685c' : '#3c3a30')
    for (const e of [-.25, .25]) box(g, [-.07, .93, z + e], [.04, 1.86, .035], frame)
    box(g, [-.07, 1.86, z], [.04, .05, .54], frame)
  }
  // Two doors face down the passage, the nearer one standing proud of the far wall, with a lit lintel.
  for (const [x, z, h, tone] of [[-.74, end + .3, 1.72, '#55524a'], [-.3, end + .02, 1.62, '#22201b']] as const) {
    box(g, [x, h / 2, z], [.34, h, .03], tone)
    for (const e of [-.19, .19]) box(g, [x + e, (h + .06) / 2, z + .02], [.04, h + .06, .05], frame)
    box(g, [x, h + .06, z + .02], [.42, .05, .05], frame)
    box(g, [x + .1, h * .52, z + .025], [.025, .09, .012], '#8d8a7c')
  }
  box(g, [-.74, 1.97, end + .36], [.4, .045, .045], glow('#eef0e0', 2.2))
  light(g, [-.7, 1.82, end + .55], '#dce4cc', 2.8, 2.6)
  light(g, [-.5, 1.55, back - .15], '#cdd8c8', .9, 1.8)
  // A tube along the right wall lights the doors down the passage, and the wet floor throws it back.
  box(g, [-.1, 1.9, back - .8], [.03, .035, 1.1], glow('#eef0e0', 2))
  light(g, [-.35, 1.7, back - .75], '#e4ead8', 1.8, 2.2)
  const sheen = canvasMap(128, 512, c => {
    const s = random(61)
    // Long soft smears running away from the eye, as a wet floor draws out a lamp.
    for (let i = 0; i < 70; i++) {
      const x = 64 + (s() - .5) * s() * 110, y = s() * 512, w = 2 + s() * 9, long = 24 + s() * 90
      const smear = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      smear.addColorStop(0, `rgba(214,224,214,${.06 + s() ** 2 * .22})`)
      smear.addColorStop(1, 'rgba(214,224,214,0)')
      c.save()
      c.translate(x, y)
      c.scale(w, long)
      c.fillStyle = smear
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  const wet = place(g, new T.Mesh(new T.PlaneGeometry(.82, back - end + .1), new T.MeshBasicMaterial({ map: sheen, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .5 })), -.5, .006, (back + end) / 2)
  wet.rotation.x = -Math.PI / 2
  box(g, [-.74, 1.83, end + .325], [.3, .1, .008], '#d0cbb6')
  for (let i = 0; i < 11; i++) box(g, [-.86 + i * .024, 1.83 + r() * .02, end + .331], [.012, .03 + r() * .03, .002], '#25201a')
  for (let i = 0; i < 60; i++) {
    const x = -.9 + r() * .8, z = back + .1 - r() * 1.75, w = .02 + r() * .07
    place(g, new T.Mesh(new T.DodecahedronGeometry(w * .35), new T.MeshStandardMaterial({ color: ['#3a362c', '#5a5446', '#8a826c'][i % 3], roughness: .35 })), x, .004, z, r() * 3).scale.y = .25
  }
  const scrawl = (seed: number) => new T.MeshStandardMaterial({ roughness: .9, map: canvasMap(128, 256, c => {
    const s = random(seed)
    c.fillStyle = '#a9a18a'
    c.fillRect(0, 0, 128, 256)
    c.fillStyle = '#2a241c'
    c.font = '34px "DFKai-SB", "KaiTi", serif'
    for (let i = 0; i < 6; i++) c.fillText('貨真價實公道'[i], 30 + (i % 2) * 40, 50 + Math.floor(i / 2) * 52)
    for (let i = 0; i < 900; i++) { c.fillStyle = s() < .5 ? '#3a2e1e22' : '#e8e0c81c'; c.fillRect(s() * 128, s() * 256, 2 + s() * 9, 2 + s() * 6) }
  }) })
  for (const [z, y, seed] of [[back - .2, 1.36, 41], [back - .86, 1.2, 43], [back - 1.3, 1.42, 47]]) tag(place(g, new T.Mesh(new T.PlaneGeometry(.14, .28), scrawl(seed)), -.045, y, z, -Math.PI / 2), 'shop-rice-sign')
  // Wooden hanging rods at head and foot of each scroll, on a nail and twine.
  for (const [z, y] of [[back - .2, 1.36], [back - .86, 1.2], [back - 1.3, 1.42]]) {
    for (const e of [-1, 1]) rod(g, [-.04, y + e * .146, z - .085], [-.04, y + e * .146, z + .085], .009, '#4a3320', 8)
    for (const s of [-1, 1]) wire(g, [[-.042, y + .15, z + s * .075], [-.048, y + .2, z]], .0018, '#8a7a58')
    rod(g, [-.06, y + .2, z], [-.035, y + .2, z], .004, '#35302a', 6)
  }
  for (const [y, z] of [[.55, -.3], [.3, -.9]]) rod(g, [-.93, y, back + z], [-.93, y + .9, back + z - .5], .022, '#2a271f', 8)
  for (let i = 0; i < 4; i++) rod(g, [-.93, 1.2 + i * .06, back], [-.93, 1.5 + i * .07, end], .008, '#24221c', 5)
  // Paint lost in patches, a sleeve of pipes, a meter box and water lying on the floor.
  for (let i = 0; i < 26; i++) box(g, [-.944, .15 + r() * 1.8, back - .1 - r() * 1.5], [.004, .03 + r() * .22, .03 + r() * .12], ['#2e2c25', '#6c685a', '#54503f'][i % 3]).rotation.x = (r() - .5) * .8
  for (let i = 0; i < 3; i++) rod(g, [-.92, 2.04 - i * .05, back], [-.92, 2.0 - i * .05, end], .016 - i * .003, '#3a352a', 7)
  box(g, [-.91, 1.45, back - .55], [.07, .24, .18], '#565240')
  wire(g, [[-.9, 1.57, back - .55], [-.91, 1.85, back - .7], [-.92, 2.04, back - .9]], .006, '#15130f')
  for (let i = 0; i < 16; i++) place(g, new T.Mesh(new T.CircleGeometry(.03 + r() * .1, 14), new T.MeshStandardMaterial({ color: '#0d0d0b', roughness: .02, metalness: .4 })), -.82 + r() * .62, .002 + i * .0001, back - r() * 1.6).rotation.x = -Math.PI / 2
}

// A printed rice bag: white sacking, a red panel and rows of small print that cannot be read in the photo.
function riceBag(seed: number) {
  const map = canvasMap(256, 160, c => {
    const r = random(seed * 71 + 3)
    c.fillStyle = '#d9d5c6'
    c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#a5281e'
    c.fillRect(18 + seed % 3 * 14, 22, 62, 74)
    // The photo shows print but its words cannot be read, so these are the usual wording of a rice sack.
    const mark = ['\u{91d1}\u{8c61}', '\u{5bcc}\u{8cb4}', '\u{5927}\u{7c73}'][seed % 3]
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#efe6c8'
    c.font = '900 30px "Microsoft JhengHei", "PingFang TC", sans-serif'
    Array.from(mark).forEach((ch, i) => c.fillText(ch, 49 + seed % 3 * 14, 42 + i * 34))
    c.fillStyle = '#1c1812'
    c.font = '900 34px "Microsoft JhengHei", "PingFang TC", serif'
    c.fillText('\u{6cf0}\u{570b}\u{9999}\u{7c73}', 172, 46, 140)
    c.font = 'bold 20px "Microsoft JhengHei", "PingFang TC", serif'
    c.fillText('\u{9802}\u{4e0a}\u{7d72}\u{82d7}', 172, 82, 140)
    c.font = 'bold 17px Georgia, serif'
    c.fillText('THAI FRAGRANT RICE', 128, 118, 214)
    c.fillStyle = '#a5281e'
    c.fillText('\u{6de8}\u{91cd} 8 \u{516c}\u{65a4}  NET 8 KG', 128, 140, 214)
    // Scuffs and creases in the woven sacking.
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? '#4a3a2222' : '#fffaf033'
      c.fillRect(r() * 256, r() * 160, 1 + r() * 7, 1)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .6 })
}

// Paper roll wrappers with a dark printed band; the words cannot be read in the photo.
let wrap: T.MeshStandardMaterial | undefined
function wrapper() {
  return wrap ??= new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(256, 128, c => {
    const r = random(512)
    c.fillStyle = '#d6d2c2'
    c.fillRect(0, 0, 256, 128)
    // Toilet paper wrappers, twice round each roll. The lettering is inferred.
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let x = 64; x < 256; x += 128) {
      c.fillStyle = '#2a241c'
      c.font = '900 38px "Microsoft JhengHei", "PingFang TC", serif'
      c.fillText('\u{885b}\u{751f}\u{7d19}', x, 50, 118)
      c.font = 'bold 19px Georgia, serif'
      c.fillText('TOILET ROLL', x, 85, 112)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? '#4a3a221c' : '#fffaf040'
      c.fillRect(r() * 256, r() * 128, 1 + r() * 8, 1)
    }
    c.fillStyle = '#8a3428'
    c.fillRect(0, 12, 256, 6)
    c.fillRect(0, 108, 256, 6)
  }) })
}

// The hanging bags are the shared rubbish pieces, so load those first.
export const riceFigures = () => loadRubbish()

// Rice and bottle store beside a passage, after P39.
export function riceStore(): Shop {
  const g = new T.Group(), wood = reclaimed(3), r = random(915), back = -2.15, end = back - 1.7
  const said = sections(tag(g, 'lane-rice-store'))
  room(g, back)
  said('lane-rice-store')
  passage(g, back)
  // The stair over the passage, seen from underneath: it climbs from the store post up to the left, with its
  // two strings, the backs of the steps and the pipes that follow it up.
  const foot = [.02, 1.66] as const, head = [-1.5, 2.72] as const
  const up = (t: number, drop = 0): [number, number] => [foot[0] + (head[0] - foot[0]) * t, foot[1] + (head[1] - foot[1]) * t - drop]
  for (let i = 0; i < 9; i++) {
    const [x, y] = up((i + .5) / 9)
    box(g, [x, y + .05, back + .36], [.2, .035, .6], plaster('#4a453a', 40 + i % 4, 2.4))
    box(g, [x + .09, y, back + .36], [.025, .1, .6], '#2a2620')
    // A rusted angle iron bolted along each nosing, its ends bent down on to the string.
    box(g, [x + .103, y + .066, back + .36], [.012, .012, .62], aged('#6a4228'))
    for (const d of [.1, .62]) rod(g, [x + .104, y - .02, back + d], [x + .112, y - .02, back + d], .012, aged('#7a5030'), 8)
  }
  // The handrail: a greasy pipe on flat stays up the open side of the stair.
  const [rx, ry] = up(0, -.62), [tx, ty] = up(.92, -.62)
  rod(g, [rx, ry, back + .68], [tx, ty, back + .68], .022, glossy({ color: '#6a5a44' }, .35), 12)
  for (const t of [.08, .48, .88]) rod(g, [...up(t, .02), back + .66], [...up(t, -.62), back + .68], .009, aged('#4a3a2c'), 6)
  for (const z of [back + .08, back + .64]) rod(g, [...up(0, .03), z], [...up(1, .03), z], .035, '#2e2a22', 8)
  for (const [i, drop] of [.11, .17, .25, .36, .41].entries()) rod(g, [...up(0, drop), back + .1 + i * .07], [...up(1, drop), back + .14 + i * .09], .011 + (i % 3) * .007, ['#1c1a15', '#4c463a', '#2a2620'][i % 3], 8)
  for (const y of [1.56, 1.66]) rod(g, [-1.0, y + .12, back + .1], [.0, y, back + .2], .014, '#3b362c', 7)
  for (let i = 0; i < 7; i++) {
    const [x, y] = up(.1 + r() * .7, .12)
    wire(g, [[x, y, back + .3 + r() * .3], [x + (r() - .5) * .16, y - .28 - r() * .2, back + .2], [x + .1 + r() * .2, y - .1, back + .14]], .005, '#15130f')
  }
  said('lane-rice-passage')
  // A small barred window high on the left wall.
  box(g, [-1.642, 2.02, -1.12], [.016, .62, .44], '#14130f')
  for (const [y, z, h, w] of [[2.34, -1.12, .04, .5], [1.7, -1.12, .04, .5], [2.02, -.88, .68, .035], [2.02, -1.36, .68, .035], [2.02, -1.12, .62, .022]] as const) box(g, [-1.63, y, z], [.024, h, w], '#6a675a')
  for (let i = 0; i < 5; i++) wire(g, [[-1.6, 1.54, -.45 - i * .21], [-1.585, 1.45, -.45 - i * .21], [-1.57, 1.49, -.44 - i * .21]], .003, '#3a352c')
  // Left wall: hanging packs of paper rolls on a cord, a narrow glass cabinet and low display cases.
  const left = -1.65
  rod(g, [left + .05, 1.56, -.3], [left + .05, 1.5, -1.6], .004, '#3a352c', 4)
  for (let s = 0; s < 2; s++) {
    for (let i = 0; i < 4; i++) {
      const pack = new T.Mesh(new T.CylinderGeometry(.062, .062, .2, 14), wrapper())
      pack.rotation.x = Math.PI / 2 + (r() - .5) * .2
      place(g, pack, left + .24 + s * .02, 1.38 - i * .12, -.72 - s * .2 + (r() - .5) * .03)
      // Twisted, tied ends to each pack.
      for (const e of [-1, 1]) {
        place(pack, new T.Mesh(new T.ConeGeometry(.045, .03, 14, 1, true), glossy({ color: '#d8d2c2' }, .2)), 0, e * .114, 0).rotation.x = e < 0 ? Math.PI : 0
        place(pack, new T.Mesh(new T.TorusGeometry(.012, .004, 5, 12), aged('#8a2a1e')), 0, e * .128, 0).rotation.x = Math.PI / 2
      }
    }
    rod(g, [left + .24, 1.54, -.72 - s * .2], [left + .24, .96, -.72 - s * .2], .003, '#cfc8b4', 4)
    bag(g, left + .24, .92, -.72 - s * .2, .06, .1, '#cfd0c4', s + 3)
  }
  const cabinet = place(g, new T.Group(), left + .14, 0, -1.55, Math.PI / 2)
  for (const x of [-.2, .2]) box(cabinet, [x, .72, 0], [.025, 1.44, .2], '#a9a89c')
  box(cabinet, [0, .72, -.096], [.375, 1.44, .006], '#4a473c')
  for (const y of [.18, .5, .8, 1.1, 1.43]) {
    board(cabinet, -.188, .188, y, 0, .19, '#8d8a7c')
    if (y < 1.4) cartons(cabinet, [wares.snack, wares.candy, wares.milk, wares.soap][Math.floor(y * 3) % 4], -.17, y, 0, 3, 2, [.105, .08, .12], y * 10)
  }
  for (const [i, z] of [-.32, -.94].entries()) {
    box(g, [left + .38, .24, z], [.44, .48, .58], wood)
    place(g, glassCase(.44, .26, .58), left + .38, .48, z)
    for (let j = 0; j < 7; j++) bag(g, left + .29 + r() * .18, .48, z - .2 + r() * .4, .045 + r() * .03, .05 + r() * .06, ['#b9b4a2', '#9a9486', '#d4cfbe'][j % 3], j + i * 11)
  }

  // The shopkeeper's abacus and a spike of old chits on the front case.
  const abacus = place(g, new T.Group(), left + .38, .755, -.3, 1.35), dark = '#3a2416'
  for (const e of [-1, 1]) {
    box(abacus, [0, 0, e * .07], [.34, .022, .016], dark)
    box(abacus, [e * .17, 0, 0], [.016, .022, .156], dark)
  }
  box(abacus, [0, .002, -.028], [.34, .016, .008], dark)
  const bead = new T.SphereGeometry(.0095, 10, 8), horn = glossy({ color: '#8a5a2c' }, .4)
  for (let i = 0; i < 13; i++) {
    const x = -.15 + i * .025
    rod(abacus, [x, 0, -.066], [x, 0, .066], .0018, '#b8a070', 5)
    for (const z of [-.056, -.042, -.012, .004, .02, .046, .06]) place(abacus, new T.Mesh(bead, horn), x, 0, z + (r() - .5) * .003).scale.z = .65
  }
  const chits = place(g, new T.Group(), left + .46, .745, -.12)
  rod(chits, [0, 0, 0], [0, .012, 0], .035, '#5a4a32', 14)
  rod(chits, [0, .012, 0], [0, .13, 0], .0025, '#8a8a80', 6)
  for (let i = 0; i < 9; i++) box(chits, [0, .018 + i * .006, 0], [.07, .0015, .05], ['#e2ddc8', '#d8c8a0', '#cfcabb'][i % 3]).rotation.y = r() * 1.2
  said('lane-rice-rolls')
  // Black damp patches climbing the left wall and lost paint under the window.
  const damp = canvasMap(256, 256, c => {
    const s = random(77)
    for (let i = 0; i < 1400; i++) {
      const x = s() * 256, y = 256 - s() * s() * 250
      c.fillStyle = i % 9 ? '#15130f1c' : '#b7b0a022'
      c.beginPath()
      c.ellipse(x, y, 2 + s() * 12, 2 + s() * 20, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(2.1, 2.55), new T.MeshStandardMaterial({ map: damp, transparent: true, depthWrite: false, roughness: .9 })), -1.646, 1.28, -1.07, Math.PI / 2)
  // Sheets of film and a cloth heaped under the printed bags and along the left cases.
  for (let i = 0; i < 9; i++) bag(g, .72 + r() * .7, .02, -.5 - r() * .2, .13 + r() * .06, .2 + r() * .14, ['#6e685a', '#4a453a', '#8f897a'][i % 3], 300 + i)

  // Coils of rope, stacked tins and stained cartons along the foot of the counter and passage mouth.
  for (let i = 0; i < 4; i++) place(g, new T.Mesh(new T.TorusGeometry(.07 - i * .006, .012, 6, 24), grimy('#8a744c', 204, { dirt: 1 })), -1.44, .04 + i * .022, -.2).rotation.x = Math.PI / 2
  for (const [x, y, z, w, h] of [[-1.5, 1.45, -1.56, .26, .16], [1.5, .0, -.05, .24, .22]] as const) box(g, [x, y + h / 2, z], [w, h, .24], grimy('#97774c', Math.round(w * 700), { carton: true, dirt: 1 })).rotation.y = (r() - .5) * .3

  said('lane-rice-store')
  // Post between the passage and the store front.
  box(g, [-.07, 1.3, -.95], [.07, 2.6, .07], '#2a241c')

  // Bottle shelving under a soft drink board.
  const shelfZ = -1.72
  for (const x of [.02, .66]) box(g, [x, 1.18, shelfZ], [.03, 2.36, .26], wood)
  box(g, [.34, 1.18, shelfZ - .12], [.61, 2.36, .012], '#c2bda8')
  const fizz = ['#5a2a10', '#d99a2a', '#c8d4c0', '#2e5a2c', '#e6e2d2']
  for (const [row, y] of [.72, 1.02, 1.36, 1.66, 1.98].entries()) {
    board(g, .035, .645, y, shelfZ, .26, '#a8a492')
    for (let i = 0; i < 8; i++) {
      const tall = row === 4 ? .2 : row === 2 ? .17 : .26
      bottle(g, .075 + i * .076, y, shelfZ + .04, tall + r() * .012, fizz[(row * 2 + Math.floor(i / 3)) % 5], [wares.soda, wares.soda, wares.sauce][(row + Math.floor(i / 4)) % 3])
      bottle(g, .11 + i * .072, y, shelfZ - .06, tall, fizz[(row + i) % 5], wares.soda)
    }
  }
  place(g, art('coke', .68, .26), .34, 2.33, shelfZ + .15)
  // Saxo salt bags hung by the post.
  for (let i = 0; i < 2; i++) {
    const salt = new T.Mesh(new T.BoxGeometry(.11, .24, .05), [0, 1, 2, 3, 4, 5].map(side => side === 4 ? artMaterial('saxo') : glossy({ color: '#e4e2d8' }, .1)))
    place(g, salt, -.02 + i * .13, 1.36 - i * .03, -.9, -.1 + i * .25)
    rod(g, [-.02 + i * .13, 1.48 - i * .03, -.9], [-.02 + i * .13, 1.8, -.92], .002, '#3a352c', 3)
  }
  tube(g, .34, 2.14, shelfZ + .28, .5, 1.5)

  said('lane-rice-bottles')
  // Right wall of goods: tins, cartons and packets up to the ceiling.
  for (const [row, y] of [.9, 1.28, 1.64, 1.98].entries()) {
    board(g, .7, 1.64, y, back + .14, .28)
    if (row === 3) for (let i = 0; i < 12; i++) bottle(g, .75 + i * .072, y, back + .18, .25, '#241208', wares.sauce, '#b3281c')
    else {
      cartons(g, [wares.milk, wares.sunkist, wares.soap][row], .72, y, back + .17, 3, 2, [.11, .1, .14], 70 + row)
      tinStack(g, [wares.maling, wares.sardine, wares.ovaltine][row], 1.12, y, back + .18, 6, 2, .04, .085, 74 + row)
    }
  }
  // Open cartons jutting out on the right.
  for (const [i, [x, y, w]] of ([[1.34, 1.02, .42], [1.5, 1.26, .34], [1.22, 1.3, .2]] as const).entries()) {
    const card = place(g, new T.Group(), x, y, -1.2 - i * .1, -.2 + i * .15)
    box(card, [0, .11, 0], [w, .22, .26], '#a8855a')
    if (i < 2) place(card, art(['shekwan', 'lucozade'][i], w * .92, [.19, .12][i]), 0, .11, .132)
    // The flaps are folded back and the packets show inside the dark mouth.
    box(card, [0, .221, 0], [w - .02, .002, .24], '#3a2c1a')
    for (const e of [-1, 1]) box(card, [e * (w / 2 + .034), .222, 0], [.085, .006, .26], '#b4925f').rotation.z = -e * .62
    box(card, [0, .246, -.158], [w, .085, .006], '#96764a').rotation.x = -.35
    cartons(card, [wares.soap, wares.milk, wares.candy][i], -w / 2 + .02, .2, 0, Math.floor((w - .03) / .068), 1, [.06, .07, .2], 60 + i)
  }
  box(g, [1.42, .5, -1.25], [.42, 1.0, .4], wood)

  said('lane-rice-goods')
  // Sloped rice trays with heaps and upright price slats.
  box(g, [.62, .34, -1.18], [1.02, .68, .44], wood)
  const grain = new T.MeshStandardMaterial({ roughness: 1, map: canvasMap(256, 256, c => {
    const s = random(61)
    c.fillStyle = '#b3ab93'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = ['#d8d1ba', '#8f8771', '#cfc7ad', '#6f6858'][i % 4]
      c.fillRect(s() * 256, s() * 256, 1 + s() * 3, 1)
    }
  }) })
  for (let i = 0; i < 6; i++) {
    const x = .24 + (i % 3) * .36, row = Math.floor(i / 3), z = -.99 - row * .24, y = .68 + row * .1
    // A plank tray tipped towards the buyer, filled nearly level, the heap piled at its back.
    const tray = place(g, new T.Group(), x, y + .045, z)
    tray.rotation.x = .34
    tray.scale.set(1.12, 1.25, 1.15)
    box(tray, [0, -.02, 0], [.32, .03, .23], '#4a3a26')
    for (const e of [-1, 1]) box(tray, [e * .155, .012, 0], [.014, .05, .23], '#57432c')
    for (const e of [-1, 1]) box(tray, [0, .012, e * .11], [.32, .05, .014], '#57432c')
    place(tray, new T.Mesh(new T.PlaneGeometry(.3, .21), grain), 0, .02, 0).rotation.x = -Math.PI / 2
    const heap = new T.SphereGeometry(.125, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), at = heap.attributes.position
    for (let j = 0; j < at.count; j++) {
      const px = at.getX(j), pz = at.getZ(j)
      at.setY(j, at.getY(j) * (1 + .3 * Math.sin(px * 48 + i * 2) * Math.sin(pz * 57 + i) + .14 * Math.sin(px * 140 + i) * Math.sin(pz * 170)))
    }
    heap.computeVertexNormals()
    heap.scale(1.2, .46, .84)
    place(tray, new T.Mesh(heap, grain), 0, .016, -.012, r())
    if (i < 4) {
      const slat = place(g, new T.Group(), x + .09, y + .2, z - .03, -.1)
      slat.rotation.z = (r() - .5) * .14
      box(slat, [0, 0, -.004], [.056, .26, .006], '#d9d0b4')
      place(slat, art('tag-' + (i + 1), .05, .27), 0, 0, 0)
    }
  }
  for (let i = 0; i < 260; i++) box(g, [.14 + r() * 1.02, .692, -.93 - r() * .02], [.004 + r() * .008, .004, .004], '#cfc7ad')
  // A turned-handle tin scoop left in the front tray, and rice spilt along the frame.
  const tin = glossy({ color: '#9a9c94' }, .5)
  const scoop = place(g, new T.Group(), .34, .775, -.95, .7)
  scoop.rotation.z = .2
  place(scoop, new T.Mesh(new T.CylinderGeometry(.038, .034, .1, 16, 1, true, Math.PI, Math.PI), tin), 0, 0, 0).rotation.z = Math.PI / 2
  place(scoop, new T.Mesh(new T.CircleGeometry(.036, 16, Math.PI, Math.PI), tin), -.05, 0, 0, -Math.PI / 2)
  rod(scoop, [-.05, -.008, 0], [-.14, .012, 0], .011, '#6b4a2a', 10)
  rod(scoop, [-.14, .012, 0], [-.152, .015, 0], .015, '#6b4a2a', 10)
  const corn = new T.InstancedMesh(new T.SphereGeometry(.004, 5, 4), new T.MeshStandardMaterial({ color: '#e2dcc4', roughness: .8 }), 420), spot = new T.Object3D(), q = random(622)
  for (let i = 0; i < 420; i++) {
    spot.position.set(.12 + q() * 1.04, .683 + q() * .003, -.955 + q() * q() * .05)
    spot.scale.set(1.5, .7, .8)
    spot.rotation.y = q() * 6.3
    spot.updateMatrix()
    corn.setMatrixAt(i, spot.matrix)
  }
  g.add(corn)
  said('lane-rice-trays')
  // Big glass jars of dried goods behind the trays.
  for (const [i, x] of [.72, .92, 1.1].entries()) jar(g, x, .86, -1.5, .085, .2, ['#8a5a28', '#b0843c', '#6a3a20'][i], '#8d8c84', 10 + i)
  box(g, [.92, .43, -1.5], [.66, .86, .2], wood)

  // Stepped glass cases full of cartons at the front corner.
  for (const [x, y, z, w, h] of [[.02, 0, -.95, .3, .72], [.24, 0, -.62, .42, .4], [.24, .4, -.62, .42, .26]] as const) {
    place(g, glassCase(w, h, .28), x, y, z)
    cartons(g, wares.cigarette, x - w / 2 + .03, y + .01, z, Math.floor((w - .05) / .07), 3, [.062, h * .14, .09], Math.round(x * 90 + y * 50))
    cartons(g, wares.candy, x - w / 2 + .04, y + h * .49, z, Math.floor((w - .06) / .09), 2, [.08, h * .14, .1], Math.round(x * 40 + 7))
  }
  said('lane-rice-goods')
  // Stacked rice sacks.
  for (const [i, [x, y, z]] of ([[.84, .12, -.78], [1.2, .11, -.82], [1.0, .34, -.8], [.86, .55, -.86], [1.22, .52, -.84]] as const).entries())
    sack(g, [x, y + .02, z], [.15, .22, .12], [Math.PI / 2, 0, Math.PI / 2 + (r() - .5) * .25], i + 1)
  // Printed rice bags piled on the sacks.
  for (const [i, [x, y, z]] of ([[.82, .34, -.56], [1.1, .34, -.58], [1.38, .36, -.6], [.94, .45, -.64], [1.24, .46, -.66], [1.1, .56, -.72]] as const).entries()) {
    const sacking = riceBag(i), filled = new T.BoxGeometry(.34, .1, .22, 8, 3, 6), at = filled.attributes.position
    for (let j = 0; j < at.count; j++) at.setY(j, at.getY(j) * (1 - .6 * (Math.abs(at.getX(j) / .135) ** 4 + Math.abs(at.getZ(j) / .095) ** 4) / 2) + .014 * Math.sin(at.getX(j) * 70 + i) * Math.sin(at.getZ(j) * 90 + i * 2))
    filled.computeVertexNormals()
    const sackful = place(g, new T.Mesh(filled, sacking), x, y + .09, z + .02, (i % 3 - 1) * .16)
    sackful.rotation.x = .3
    // Each mouth is turned over and sewn shut, with the twine's tail left loose.
    for (const e of [-1, 1]) {
      box(sackful, [e * .172, .004, 0], [.022, .012, .19], '#d6d0bc')
      for (let k = 0; k < 9; k++) rod(sackful, [e * .166, .012, -.084 + k * .021], [e * .18, .012, -.074 + k * .021], .0022, '#7a2a1e', 4)
    }
    wire(sackful, [[.174, .012, .09], [.19, .002, .112], [.182, -.03, .12]], .0022, '#7a2a1e')
  }
  said('lane-rice-sacks')
  // Chest freezers across the front right.
  const bright = glossy({ color: '#b8bab2' }, .4), panel = new T.MeshStandardMaterial({ roughness: .4, map: canvasMap(256, 160, c => {
    const s = random(52)
    c.fillStyle = '#b32a20'
    c.fillRect(0, 0, 256, 160)
    c.strokeStyle = '#e8e2cc'
    c.lineWidth = 6
    c.strokeRect(10, 10, 236, 140)
    c.fillStyle = '#f0ead6'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 64px "Microsoft JhengHei", "PingFang TC", serif'
    c.fillText('\u{96ea}\u{7cd5}', 128, 62)
    c.font = 'bold 27px Arial'
    c.fillText('ICE CREAM', 128, 122)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 3 ? '#4a2a1830' : '#f4ead850'
      c.fillRect(s() * 256, s() * 160, 1 + s() * 14, 1)
    }
  }) })
  for (const [x, z, yaw] of [[.86, -.2, .1], [1.38, -.42, -.34]]) {
    const chest = place(g, new T.Group(), x, .045, z + .08, yaw)
    chest.scale.set(1.18, 1, 1.3)
    box(chest, [0, .25, 0], [.5, .5, .4], shopFinish('wornenamel', .35, .15, '#d4d2c2', .3))
    // A maker's panel on both ends. The wording is inferred.
    for (const e of [-1, 1]) place(chest, new T.Mesh(new T.PlaneGeometry(.32, .2), panel), e * .2512, .29, 0, e * Math.PI / 2)
    for (const e of [-1, 1]) {
      box(chest, [e * .25, .52, 0], [.024, .04, .42], bright)
      box(chest, [0, .52, e * .2], [.48, .04, .024], bright)
    }
    place(chest, glassCase(.48, .045, .38), 0, .5, 0)
    cartons(chest, wares.milk, -.2, .44, 0, 4, 1, [.085, .06, .3], 110)
    // Sliding lid pulls, a dark door seal, the motor grille, rust where the enamel has chipped and four feet.
    for (const e of [-.12, .12]) rod(chest, [e - .05, .553, .14], [e + .05, .553, .14], .008, '#3b3c38', 8)
    box(chest, [0, .492, .201], [.5, .012, .004], '#4a4a44')
    box(chest, [-.11, .12, .202], [.2, .14, .004], '#55564e')
    for (let k = 0; k < 6; k++) box(chest, [-.11, .065 + k * .022, .205], [.18, .009, .004], '#1d1e1a')
    box(chest, [.17, .38, .202], [.07, .035, .004], bright)
    rod(chest, [.135, .38, .206], [.135, .38, .21], .006, '#8a2a1a', 8)
    const rust = aged('#7a4a28'), q = random(Math.round(x * 100))
    for (let k = 0; k < 16; k++) {
      const chip = place(chest, new T.Mesh(new T.CircleGeometry(.005 + q() * .011, 7), rust), (q() - .5) * .48, .008 + q() ** 3 * .14, .2015)
      chip.scale.y = .5 + q() * 1.4
    }
    for (const e of [-.21, .21]) for (const d of [-.16, .16]) rod(chest, [e, -.03, d], [e, .005, d], .018, '#2c2b27', 8)
  }
  said('lane-rice-freezer')
  // Goods hanging from a frame over the counter.
  const iron = aged('#3a342a')
  for (const z of [-.75, -1.25]) rod(g, [.1, 2.02, z], [1.6, 2.02, z], .012, iron)
  for (const x of [.1, .85, 1.6]) rod(g, [x, 2.02, -.75], [x, 2.6, -.75], .006, iron, 4)
  for (let i = 0; i < 22; i++) {
    const x = .72 + r() * .86, z = -.75 - (i % 3) * .2, drop = .06 + r() * .3
    rod(g, [x, 2.02, z], [x, 2.02 - drop, z], .002, iron, 3)
    if (i % 3 === 0) for (let j = 0; j < 4; j++) box(g, [x + (j % 2) * .016, 2.0 - drop - j * .07, z], [.075, .085, .014], print([wares.soap, wares.soda, wares.milk, wares.snack][i % 4])).rotation.z = (r() - .5) * .5
    else for (let j = 0; j < 2; j++) bag(g, x + (r() - .5) * .04, 1.9 - drop - j * .09, z, .04 + r() * .025, .09 + r() * .06, ['#d8d4c4', '#c6c1ae', '#a89c7c', '#8a6a48'][i % 4], i * 3 + j + 20).scale.multiplyScalar(.8)
  }
  const clear = new T.MeshPhysicalMaterial({ color: '#dfe4dc', transparent: true, opacity: .22, roughness: .2, depthWrite: false })
  for (const [i, [x, y, z]] of ([[.82, 1.36, -.7], [1.02, 1.28, -.78], [1.5, 1.45, -.55], [1.38, 1.5, -.98]] as const).entries()) {
    bag(g, x, y + .03, z, .065, .24, ['#8a6a44', '#b6a884', '#6a4630', '#c8c0a8'][i], i + 200)
    const ball = new T.SphereGeometry(.11, 26, 20), at = ball.attributes.position, v = new T.Vector3()
    for (let j = 0; j < at.count; j++) {
      v.fromBufferAttribute(at, j)
      const y = v.y / .11, pinch = y > .3 ? 1 - .7 * ((y - .3) / .7) : 1 + .25 * Math.max(0, -y - .2)
      v.x *= pinch * (1 + .12 * Math.sin(v.y * 90 + i) * Math.sin(v.z * 70))
      v.z *= pinch * (1 + .12 * Math.sin(v.y * 70) * Math.sin(v.x * 80 + i))
      at.setXYZ(j, v.x, v.y, v.z)
    }
    ball.computeVertexNormals()
    const skin = new T.Mesh(ball, clear)
    skin.scale.set(1, 1.6, .8)
    place(g, skin, x, y + .17, z, r())
    rod(g, [x, y + .36, z], [x, 2.02, z], .0025, '#3a352c', 3)
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) {
    const x = 1.34 + (i % 2) * .2
    box(g, [x, 1.56 + row * .2, -1.5 - Math.floor(i / 2) * .22], [.19, .17, .2], [grimy('#a8855a', 201, { carton: true }), grimy('#8d6f4a', 202, { carton: true }), grimy('#c2bfae', 203, { carton: true })][(row + i) % 3])
  }
  // Sacking bags hung at the right edge, a set on the shelf and the dial scale on the trays.
  for (const [i, [x, y, z]] of ([[1.5, 1.35, -.28], [1.52, 1.75, -.45], [1.4, 1.78, -.3]] as const).entries()) {
    bag(g, x, y, z, .11, .36, ['#8f897a', '#a9a596', '#6e6658'][i], 260 + i)
    rod(g, [x, y + .34, z], [x, 2.6, z], .003, '#3a352c', 3)
  }
  box(g, [.56, 1.462, -1.6], [.26, .2, .18], '#a8a494')
  for (let i = 0; i < 4; i++) box(g, [.56, 1.405 + i * .038, -1.507], [.22, .008, .004], '#4a4a42')
  said('lane-rice-hanging')
  // A dark lantern box with a pale label hangs low in the middle of the goods.
  box(g, [.78, 1.62, -.46], [.14, .18, .1], '#5a5446')
  box(g, [.78, 1.63, -.408], [.11, .12, .004], '#2a261e')
  box(g, [.78, 1.56, -.405], [.09, .03, .002], '#b8b098')
  rod(g, [.78, 1.71, -.46], [.82, 2.02, -.75], .002, iron, 3)
  drum(g, 1.12, .93, -1.3, .07, .03, glossy({ color: '#d8d6cc' }, .2), glossy({ color: '#d8d6cc' }, .2))
  place(g, new T.Mesh(new T.CircleGeometry(.075, 24), glossy({ color: '#e8e4d4' }, .2)), 1.12, 1.03, -1.28)
  place(g, new T.Mesh(new T.TorusGeometry(.077, .008, 6, 28), aged('#55514a')), 1.12, 1.03, -1.278)
  rod(g, [1.12, 1.03, -1.274], [1.16, 1.08, -1.274], .003, '#7a1c14', 4)
  // Rows of bottles climbing the right wall.
  for (const [row, y] of [1.14, 1.5, 1.86, 2.2].entries()) {
    board(g, 1.3, 1.65, y, -.95 - row * .05, .2)
    for (let i = 0; i < 6; i++) bottle(g, 1.33 + i * .056, y, -.95 - row * .05, .2 + r() * .04, ['#241208', '#2e5a2c', '#c8d4c0'][(row + i) % 3], wares.soda)
  }
  // Loose cartons and tins crowding the back of the counter.
  for (let i = 0; i < 6; i++) cartons(g, [wares.soap, wares.milk, wares.candy, wares.sardine][i % 4], .7 + (i % 3) * .31, .86 + Math.floor(i / 3) * .14, -1.66, 2, 2, [.12, .065, .1], 120 + i)
  // A framed calendar card hung in front of the goods, and the rail it hangs from.
  const card = tag(place(g, new T.Group(), 1.02, 1.9, -.8, -.08), 'shop-rice-blessing')
  box(card, [0, 0, 0], [.2, .26, .014], '#1d1a14')
  place(card, new T.Mesh(new T.PlaneGeometry(.17, .23), print(wares.sardine)), 0, 0, .008).material = new T.MeshStandardMaterial({ roughness: .6, map: canvasMap(128, 176, c => {
    const s = random(2231)
    c.fillStyle = '#4a4438'
    c.fillRect(0, 0, 128, 176)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = ['#d8d0b8', '#1c1812', '#8a3a28', '#6a7478'][i % 4] + '66'
      c.fillRect(s() * 128, 24 + s() * 130, 2 + s() * 9, 2 + s() * 7)
    }
    c.fillStyle = '#e4dcc4'
    c.fillRect(8, 6, 112, 24)
    c.fillStyle = '#8a1c14'
    c.font = 'bold 20px "KaiTi",serif'
    c.textAlign = 'center'
    c.fillText('合家平安', 64, 25)
  }) })
  // A moulded brass edge, its hanging loop and a red silk knot with a tassel under the frame.
  for (const s of [-1, 1]) {
    box(card, [s * .096, 0, .009], [.009, .26, .006], '#8f7134')
    box(card, [0, s * .126, .009], [.2, .009, .006], '#8f7134')
    wire(card, [[s * .07, .13, 0], [0, .15, 0]], .0022, '#2a241c')
  }
  rod(card, [0, -.132, .004], [0, -.17, .004], .002, '#9c251a', 5)
  box(card, [0, -.18, .004], [.022, .022, .01], '#a9281c').rotation.z = Math.PI / 4
  for (let i = -2; i <= 2; i++) rod(card, [i * .002, -.194, .004], [i * .007, -.25, .004 + Math.abs(i) * .001], .0016, '#a9281c', 4)
  rod(g, [.6, 2.06, -.8], [1.6, 2.04, -.8], .006, iron, 5)
  rod(g, [1.02, 2.03, -.8], [1.02, 2.06, -.8], .002, iron, 3)
  // A hanging pan lamp.
  const shade = new T.Mesh(new T.ConeGeometry(.12, .09, 20, 1, true), new T.MeshStandardMaterial({ color: '#3f4440', side: T.DoubleSide }))
  place(g, shade, .66, 2.06, -.9)
  rod(g, [.66, 2.1, -.9], [.66, 2.6, -.9], .005, iron, 4)
  place(g, new T.Mesh(new T.SphereGeometry(.035, 10, 8), glow('#ffe8c0', 2)), .66, 2.02, -.9)
  tube(g, 1.05, 2.4, -.5, .7, 1.6, '#ffe0b0')
  light(g, [.6, 1.4, .2], '#ffc888', .8, 3)
  // The photo's shelves run to the ceiling with no gaps: a top run of tins and packets, and small goods
  // standing in front of the bottle shelving and down the right wall.
  const goods = [wares.milk, wares.maling, wares.sardine, wares.ovaltine, wares.fish]
  for (const [row, y] of [2.34, 2.5].entries()) {
    board(g, .03, 1.64, y, back + .1, .2)
    for (let i = 0; i < 21; i++) tinStack(g, goods[(i + row * 3) % 5], .07 + i * .076, y, back + .14, 1, row ? 1 : 1 + i % 2, .032, row ? .09 : .065, 300 + i + row * 30)
  }
  for (let i = 0; i < 90; i++) {
    const q = random(i + 2100), right = i % 3 === 0
    const x = right ? 1.34 + q() * .28 : .06 + q() * 1.5, y = [.9, 1.28, 1.64, 1.98][i % 4] + .002, z = back + (right ? .5 : .27)
    if (i % 2) bottle(g, x, y, z, .1 + q() * .12, ['#241208', '#2e5a2c', '#c8d4c0', '#8a6a2a'][i % 4], [wares.sauce, wares.soda][i % 2])
    else box(g, [x, y + .045, z], [.05 + q() * .06, .06 + q() * .1, .06], ['#c9c4b0', '#8a3a28', '#5a6a72', '#b09a68', '#e0dac6'][i % 5]).rotation.y = (q() - .5) * .5
  }
  // Big carrier bags of dry goods hang at the right edge and over the counter.
  for (const [i, [x, y, z]] of ([[1.56, 1.32, -.2], [1.4, 1.5, -.16], [1.2, 1.7, -.5], [1.04, 1.72, -.62], [.9, 1.4, -.55]] as const).entries()) {
    const carrier = bag(g, x, y, z, .06 + (i % 2) * .018, .26 + (i % 3) * .05, ['#cfcabb', '#8f897a', '#b9b4a2'][i % 3], 420 + i)
    carrier.traverse(o => { if (o instanceof T.Mesh) o.material = new T.MeshStandardMaterial({ color: ['#e2dfd2', '#cbc6b4', '#d8d3c2'][i % 3], roughness: .7, transparent: true, opacity: .88 }) })
    rod(g, [x, y + .3, z], [x, 2.6, z], .0025, '#3a352c', 3)
  }
  // A printed carrier by the shelving and a fat white sack of goods under the hanging box.
  const printed = new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(128, 192, c => {
    c.fillStyle = '#e4e2da'; c.fillRect(0, 0, 128, 192)
    c.fillStyle = '#1c2a6a'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.save(); c.translate(64, 96); c.rotate(-.12); c.font = 'bold 26px Arial'; c.fillText('SANYO', 0, 0); c.restore()
    c.fillStyle = '#a8281c'; c.fillRect(24, 120, 80, 10)
  }) })
  const carrierBag = place(g, new T.Mesh(new T.CylinderGeometry(.04, .064, .2, 12, 3), printed), .02, .86, -.48, -.2)
  carrierBag.scale.z = .5
  carrierBag.position.set(.3, 1.56, -.46)
  rod(g, [.3, 1.68, -.46], [.32, 2.02, -.7], .002, iron, 3)
  bag(g, .66, 1.3, -.45, .11, .3, '#dcd8c8', 640)
  said('lane-rice-goods')
  // Wet litter and seepage down the passage floor, and a drain hose along the left case.
  for (let i = 0; i < 46; i++) {
    const q = random(i + 2400)
    box(g, [-.95 + q() * .95, .008, back + .25 - q() * 1.9], [.02 + q() * .09, .004, .012 + q() * .05], ['#8a887c', '#4a4a42', '#c8c4b4'][i % 3]).rotation.y = q() * 3
  }
  wire(g, [[-1.15, .03, .1], [-.95, .03, -.6], [-.85, .03, -1.5], [-.9, .03, back - .4]], .02, '#2a2a26')
  // The photo's stair side is a thicket of pipes and drooping cable, and the passage doorway catches the lamp.
  for (let i = 0; i < 26; i++) {
    const q = random(i + 2700), x = -.95 + q() * .9, z = back + .1 + q() * .45, top = 2.6, low = 1.75 + q() * .5
    if (i % 3) rod(g, [x, top, z], [x + (q() - .5) * .12, low, z - q() * .1], .006 + q() * .022, ['#3a362c', '#57524a', '#1c1a15', '#6a6458'][i % 4], 7)
    else wire(g, [[x, top, z], [x + .15, low - .1, z + .1], [x + .42, low + .25, z]], .006, '#15130f')
  }
  for (const [x, y, w, h] of [[-.92, .95, .045, 1.8], [-.54, .95, .045, 1.8], [-.73, 1.84, .42, .05]] as const) box(g, [x, y, end + .345], [w, h, .02], '#b4b0a0')
  for (let i = 0; i < 70; i++) {
    const q = random(i + 2800)
    box(g, [-.93 + q() * .1 + (i % 2) * .34, .2 + q() * 1.55, end + .357], [.004 + q() * .03, .004 + q() * .05, .001], '#4a463c')
  }
  light(g, [-.55, 1.5, end + .75], '#f0f0e0', 2.4, 2.2)
  // The doorway's white notice and the packets tucked beside it.
  box(g, [-.86, 1.62, end + .36], [.07, .2, .006], '#d8d4c4')
  box(g, [-.6, 1.66, end + .36], [.14, .07, .006], '#c8c4b0')
  // Clear film bound round the hanging rolls, gathered at the top.
  for (let s = 0; s < 2; s++) {
    const film = new T.Mesh(new T.CylinderGeometry(.045, .1, .7, 12, 4, true), new T.MeshPhysicalMaterial({ color: '#e8ecdf', transparent: true, opacity: .2, roughness: .12, depthWrite: false, side: T.DoubleSide }))
    place(g, film, -1.41 + s * .02, 1.22, -.72 - s * .2)
    rod(g, [-1.41, 1.56, -.72 - s * .2], [-1.62, 1.82, -.8 - s * .2], .003, '#cfc8b4', 4)
  }
  // Slack washing cord strung along the left wall to the rolls, and coiled rope under the counter mouth.
  wire(g, [[-1.63, 1.86, -.1], [-1.6, 1.72, -.5], [-1.62, 1.82, -.85], [-1.6, 1.7, -1.3]], .004, '#2a261e')
  for (let i = 0; i < 5; i++) {
    const coil = place(g, new T.Mesh(new T.TorusGeometry(.09 - i * .006, .012, 6, 22), new T.MeshStandardMaterial({ color: '#6a624c', roughness: .95 })), .08 + i * .006, .03 + i * .022, -.3)
    coil.rotation.x = Math.PI / 2
  }
  // Creases in the passage doors: panels, a paper couplet and a charm over the lintel.
  for (const [x, z, h] of [[-.74, end + .3, 1.72], [-.3, end + .02, 1.62]] as const) {
    for (const py of [.3, .82, 1.3]) for (const [dx, dy, w, t] of [[0, .2, .24, .016], [0, -.2, .24, .016], [-.12, 0, .016, .4], [.12, 0, .016, .4]] as const)
      box(g, [x + dx, py + dy, z + .022], [w, t, .012], '#6e6a5c')
    for (const e of [-.235, .235]) box(g, [x + e, h * .6, z + .05], [.05, .62, .002], '#8a4030')
    box(g, [x, h + .15, z + .05], [.2, .1, .004], '#8a4030')
  }
  said('lane-rice-passage')
  overhead(g)
  glare(g, .66, 2.02, -.86, .6, .85)
  glare(g, 1.05, 2.4, -.46, 1.2, .55)
  glare(g, .34, 2.14, -1.4, .5, .4)
  glare(g, -.72, 1.95, back - 1.32, .55, .75)
  floorContact(g)
  return { group: g, footprint: { width: 3.3, depth: 3.97 }, solids: [[-1.65, -1.18, -1.8, 0], [-.1, 1.65, -2.2, -.08]] }
}
