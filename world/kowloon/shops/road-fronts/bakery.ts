import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { basket, basketLid } from '../../../../components/props/steamer/baskets'
import { priceCard } from '../../../../components/retail/price-card'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { weather } from '../../north-block/road-grime'
import { blind, board, floor, iron, lettered, steam, steel, tone, wood, type Kit } from './parts'

// A cake shop's front (photo guide U22: oil drum stoves with bamboo steamers out on the pavement). The name, the case
// and what is in it are invented.

function drumPaint(seed: number) {
  return new T.MeshStandardMaterial({ roughness: .62, metalness: .35, map: canvasMap(512, 256, c => {
    const r = random(seed)
    c.fillStyle = seed % 2 ? '#41453f' : '#4a433b'; c.fillRect(0, 0, 512, 256)
    // Scale and soot climbing from the fire mouth, rust at both chimes.
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() < .5 ? r() * 40 : 190 + r() * 66, s = 8 + r() * 34, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 3 ? 'rgba(128,66,28,.6)' : 'rgba(150,120,90,.3)'); g.addColorStop(1, 'rgba(128,66,28,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    const soot = c.createRadialGradient(256, 235, 10, 256, 215, 120)
    soot.addColorStop(0, 'rgba(8,7,6,.92)'); soot.addColorStop(1, 'rgba(8,7,6,0)')
    c.fillStyle = soot; c.fillRect(0, 0, 512, 256)
    weather(c, 512, 256, seed, .7)
  }) })
}

// An oil drum cut down to a stove, a wide aluminium boiler on top and baskets stacked over the steam.
function stove(k: Kit, x: number, z: number, baskets: number, seed: number) {
  const skin = drumPaint(seed), y = floor, tin = tone('#a9aba4', .38)
  // The open lathe seam faces the wall; the soot in the middle of the skin faces the street.
  const body = k.tube(skin, x, y + .34, z, .29, .29, .68, true)
  body.rotation.y = Math.PI
  for (const [h, t] of [[.012, .014], [.23, .011], [.46, .011], [.668, .016]]) k.add(new T.TorusGeometry(.292, t, 6, 36).rotateX(Math.PI / 2), skin, x, y + h, z)
  // Fire mouth: a hole with a ragged cut lip, embers inside and ash spilled below.
  const mouth = k.add(new T.CylinderGeometry(.2925, .2925, .17, 14, 1, true, -.36, .72), tone('#0c0907', 1), x, y + .14, z)
  mouth.renderOrder = 1
  const glow = new T.MeshBasicMaterial({ color: '#ff7a24' }), ash = tone('#8d8880', 1, 3), coal = tone('#1d1a17', .9)
  const r = random(seed * 9)
  for (let i = 0; i < 16; i++) k.add(new T.IcosahedronGeometry(.008 + r() * .014, 0), i % 3 ? glow : coal, x + (r() - .5) * .15, y + .072 + r() * .022, z + .287)
  k.box(iron(), x, y + .232, z + .29, .23, .014, .014)
  for (const s of [-1, 1]) k.box(iron(), x + s * .11, y + .14, z + .29, .012, .19, .012)
  for (let i = 0; i < 26; i++) k.add(new T.IcosahedronGeometry(.006 + r() * .016, 0).scale(1, .4, 1), i % 4 ? ash : coal, x + (r() - .5) * .28, y + .006, z + .31 + r() * r() * .12)
  // Boiler with a rolled rim.
  k.tube(tin, x, y + .72, z, .325, .29, .08, true)
  k.add(new T.TorusGeometry(.323, .012, 6, 36).rotateX(Math.PI / 2), tin, x, y + .762, z)
  let top = y + .765
  for (let i = 0; i < baskets; i++) {
    const b = basket(.3, .105, seed + i * 1.7)
    b.position.set(x + (r() - .5) * .014, top, z + (r() - .5) * .014)
    k.add(new T.CylinderGeometry(.296, .296, .004, 36), tone('#2a1c0c', 1), x, top + .006, z)
    k.group.add(b)
    top += .106
  }
  const lid = basketLid(.308)
  lid.position.set(x, top - .004, z)
  lid.rotation.y = seed
  k.group.add(lid)
  steam(k, x + .1, top - .02, z + .2, .2, seed)
  steam(k, x - .2, y + .78 + (seed % 2) * .2, z + .24, .14, seed * 2)
  const shade = contactShadow(.9, .8, floor + .003)
  shade.position.x = x; shade.position.z = z
  k.group.add(shade)
}

// Glazed, crusted tops: one painted skin to each kind.
function crust(base: string, dark: string, light: string, crack: boolean) {
  return new T.MeshStandardMaterial({ roughness: .48, map: canvasMap(128, 128, c => {
    const r = random(base.charCodeAt(1) + base.charCodeAt(2))
    c.fillStyle = base; c.fillRect(0, 0, 128, 128)
    // The crown browns most; the sides stay pale where the buns touched.
    const bake = c.createLinearGradient(0, 0, 0, 128)
    bake.addColorStop(0, dark); bake.addColorStop(.5, 'rgba(0,0,0,0)'); bake.addColorStop(1, light)
    c.fillStyle = bake; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? dark : light; c.beginPath(); c.arc(r() * 128, r() * 128, .6 + r() * 2.4, 0, 7); c.fill() }
    if (!crack) return
    // The sugar crust of a pineapple bun splits into squares.
    c.strokeStyle = 'rgba(232,198,128,.8)'; c.lineWidth = 2.6
    for (let i = -2; i < 12; i++) for (const way of [-1, 1]) {
      c.beginPath()
      for (let y = 0; y <= 64; y += 8) c.lineTo(i * 16 + way * y * .5 + (r() - .5) * 11 + (way < 0 ? 32 : 0), y)
      c.stroke()
    }
  }) })
}

function place(k: Kit, geo: T.BufferGeometry, m: T.Material, at: [number, number, number][], seed: number) {
  const mesh = new T.InstancedMesh(geo, m, at.length), d = new T.Object3D(), r = random(seed)
  at.forEach(([x, y, z], i) => {
    d.position.set(x + (r() - .5) * .008, y, z + (r() - .5) * .008)
    d.rotation.y = r() * 6.3
    const s = .92 + r() * .14
    d.scale.set(s, s * (.92 + r() * .16), s)
    d.updateMatrix()
    mesh.setMatrixAt(i, d.matrix)
    mesh.setColorAt(i, new T.Color().setScalar(.84 + r() * .2))
  })
  k.group.add(mesh)
}

const lathe = (points: [number, number][], sides = 20) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)

// A glass case on a cupboard: pineapple buns, egg tarts and paper-cup sponges on trays, each with its price.
function cabinet(k: Kit, cx: number, z: number) {
  const y = floor, alu = tone('#b4b7b2', .3), paint = tone('#2c4a5e', .55, 2)
  k.box(tone('#1f2a30', .8), cx, y + .035, z, 1.16, .07, .48)
  k.box(paint, cx, y + .44, z, 1.2, .74, .52)
  // Cupboard doors with proud frames, knobs and a cigarette poster pasted across each.
  const poster = lettered(256, 256, '#22364f', '#e9e6da', [['MILD SEVEN', 34, 128, 88], ['\u{8f15}\u{67d4}\u{6e05}\u{6de1}', 34, 128, 176]], 13, c => { c.fillStyle = '#b7bfc4'; c.fillRect(20, 122, 216, 5) }, .6)
  for (const s of [-1, 1]) {
    k.box(paint, cx + s * .295, y + .44, z + .266, .56, .66, .014)
    k.box(poster, cx + s * .295, y + .45, z + .275, .44, .5, .003)
    k.add(new T.SphereGeometry(.016, 10, 8), alu, cx + s * .055, y + .44, z + .285)
    for (const dy of [-.22, .22]) k.box(iron(), cx + s * .565, y + .44 + dy, z + .276, .02, .07, .006)
  }
  k.box(alu, cx, y + .815, z, 1.24, .03, .56)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.box(alu, cx + sx * .59, y + 1.2, z + sz * .24, .022, .78, .022)
  for (const sz of [-1, 1]) k.box(alu, cx, y + 1.578, z + sz * .24, 1.2, .03, .028)
  for (const sx of [-1, 1]) k.box(alu, cx + sx * .59, y + 1.578, z, .028, .03, .5)
  const glass = new T.MeshStandardMaterial({ color: '#c4d4cf', roughness: .05, metalness: .1, transparent: true, opacity: .1, depthWrite: false })
  k.box(glass, cx, y + 1.2, z + .248, 1.16, .73, .004)
  for (const sx of [-1, 1]) k.box(glass, cx + sx * .592, y + 1.2, z, .004, .73, .46)
  k.box(glass, cx, y + 1.592, z, 1.18, .006, .49)
  const paper = lettered(256, 96, '#e9e0c8', '#b7ab8c', [], 71, c => { c.fillStyle = 'rgba(150,110,50,.25)'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc((i * 89) % 256, (i * 41) % 96, 3 + i % 7, 0, 7); c.fill() } }, .15)
  const tray = tone('#8f918c', .32)
  for (const h of [.84, 1.09, 1.34]) {
    k.box(tray, cx, y + h, z, 1.15, .008, .44)
    k.box(tray, cx, y + h + .01, z + .218, 1.15, .022, .006)
    k.box(paper, cx, y + h + .006, z, 1.1, .003, .41)
  }
  const rows = (h: number, step: number, deep: number[]) => {
    const at: [number, number, number][] = []
    for (let i = 0; i < Math.floor(1.08 / step); i++) for (const dz of deep) at.push([cx - .54 + step * (i + .5), y + h, z + dz])
    return at
  }
  // Pineapple buns below, egg tarts at eye level, sponge cakes on top.
  place(k, lathe([[0, 0], [.048, 0], [.059, .012], [.057, .032], [.043, .05], [.022, .059], [0, .062]]), crust('#c8862f', 'rgba(116,56,12,.55)', 'rgba(244,214,150,.5)', true), rows(.848, .126, [-.125, .005, .132]), 3)
  const tarts = rows(1.098, .09, [-.13, -.035, .06, .15])
  place(k, lathe([[0, 0], [.028, 0], [.039, .026], [.042, .03], [.033, .028], [.031, .022]], 22), crust('#cf9a4c', 'rgba(130,74,22,.4)', 'rgba(246,220,160,.5)', false), tarts, 5)
  place(k, lathe([[.034, .026], [.018, .031], [0, .032]], 22), new T.MeshStandardMaterial({ color: '#eeb022', roughness: .18 }), tarts, 5)
  const cakes = rows(1.348, .11, [-.1, .06])
  place(k, lathe([[0, 0], [.032, 0], [.044, .05], [.047, .058], [.04, .052]], 14), tone('#d9d0b4', .9, 2), cakes, 7)
  place(k, lathe([[.042, .048], [.046, .064], [.034, .082], [.014, .092], [0, .09]], 18), crust('#d99b3c', 'rgba(132,68,18,.55)', 'rgba(250,220,140,.55)', false), cakes, 7)
  for (const [i, [name, price, h]] of ([['\u{83e0}\u{863f}\u{5305}', '8\u{6beb}', .84], ['\u{86cb}\u{64bb}', '$1', 1.09], ['\u{96de}\u{86cb}\u{7cd5}', '7\u{6beb}', 1.34]] as const).entries()) {
    const card = priceCard(name, price, .12, .05)
    card.position.set(cx - .34 + i * .34, y + h - .005, z + .226)
    k.group.add(card)
  }
  // On top: a glass jar of almond biscuits and a wad of paper bags threaded on a wire.
  const biscuit = crust('#c59a55', 'rgba(110,70,26,.5)', 'rgba(240,214,160,.5)', false)
  const inside: [number, number, number][] = []
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) inside.push([cx - .42 + Math.cos(i * 1.6 + j) * .045, y + 1.6 + j * .026, z + Math.sin(i * 1.6 + j) * .045])
  place(k, new T.CylinderGeometry(.038, .04, .018, 12), biscuit, inside, 9)
  k.add(lathe([[.088, 0], [.096, .02], [.096, .17], [.07, .2], [.07, .215]], 24), glass, cx - .42, y + 1.595, z)
  k.tube(tone('#a4382a', .45), cx - .42, y + 1.822, z, .078, .078, .03)
  for (let i = 0; i < 9; i++) k.box(tone(i % 3 ? '#c8ab7c' : '#d8c094', .95, 2), cx + .34, y + 1.599 + i * .0045, z, .19 - (i % 2) * .008, .004, .14).rotation.y = (i % 4) * .025
  const shade = contactShadow(1.45, .82, floor + .003)
  shade.position.x = cx; shade.position.z = z
  k.group.add(shade)
}

export function bakery(k: Kit, w: number) {
  board(k, w, '#1c1b19', '#e8c25a', '\u{5408}\u{8a18}\u{9905}\u{5bb6}', 'HOP KEE CAKE SHOP', 11)
  blind(k, w, '#d9d0b6', '#d3c8ac', '\u{65b0}\u{9bae}\u{9eb5}\u{5305}\u{9905}\u{98df}')
  stove(k, -w / 2 + .42, .52, 4, 1)
  stove(k, -w / 2 + 1.12, .46, 2, 2)
  // A spare lid leans against the far drum, out of the way of the fire.
  const lid = basketLid(.27)
  lid.position.set(-w / 2 + .14, floor + .263, .87)
  lid.rotation.set(1.3, -.55, 0, 'YXZ')
  k.group.add(lid)
  cabinet(k, w / 2 - 1.14, .5)
  // A low stool with a tin tray and the tongs used to lift the baskets.
  const x = -w / 2 + 1.67, z = .9
  k.tube(wood(), x, floor + .3, z, .11, .11, .03)
  for (const a of [.6, 2.2, 3.7, 5.3]) { const leg = k.tube(wood(), x + Math.cos(a) * .082, floor + .145, z + Math.sin(a) * .082, .013, .016, .3); leg.rotation.set(Math.sin(a) * .12, 0, -Math.cos(a) * .12) }
  k.tube(steel(), x, floor + .322, z, .095, .085, .014)
  for (const s of [-1, 1]) k.box(steel(), x + .005, floor + .336, z + s * .012, .17, .007, .009).rotation.y = .5 + s * .07
}
