import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { cigaretteCase } from '../../../../components/retail/cigarette-case'
import { telephone } from '../../../../components/props/telephone'
import { sweetJar } from '../../../../components/props/sweet-jar'
import { kettle } from '../../../../components/props/kettle'
import { enamelMug } from '../../../../components/props/enamel-mug'
import { stool } from '../../../../components/props/stool'
import { foldingTable } from '../../../../components/household/folding-table'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { reclaimed } from '../../../../materials/reclaimed'
import { blind, board, floor, iron, lettered, steam, steel, tone, type Kit } from './parts'

// A tea room's front with its cigarette counter and telephone (blue3, March 1989) and a Coca-Cola board (U04).
// The name, prices and layout are invented.

const lathe = (points: number[][], sides = 24) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)

// A thick white cup of milk tea on its saucer, ringed in green.
function cup(k: Kit, x: number, y: number, z: number, turn: number) {
  const china = new T.MeshStandardMaterial({ color: '#dedbcc', roughness: .2, side: T.DoubleSide }), band = tone('#2f6a52', .3)
  k.add(lathe([[0, 0], [.035, 0], [.062, .01], [.064, .013], [.055, .012]]), china, x, y, z)
  k.add(lathe([[0, .012], [.025, .012], [.032, .02], [.037, .074], [.033, .073], [.029, .022], [0, .02]]), china, x, y, z)
  k.add(new T.TorusGeometry(.0362, .0022, 6, 24).rotateX(Math.PI / 2), band, x, y + .06, z)
  k.add(new T.CircleGeometry(.033, 24).rotateX(-Math.PI / 2), tone('#9a6238', .1), x, y + .066, z)
  const ear = k.add(new T.TorusGeometry(.018, .005, 8, 16, Math.PI * 1.3), china, x + Math.cos(turn) * .042, y + .046, z - Math.sin(turn) * .042)
  ear.rotation.set(0, turn, -Math.PI * .65, 'YXZ')
}

// An open bottle crate with hand slots, its bottles waisted and capped. `full` bottles still have their drink.
function bottleCrate(k: Kit, x: number, y: number, z: number, turn: number, full: boolean, seed: number) {
  const g = new T.Group(), r = random(seed)
  g.position.set(x, y, z)
  g.rotation.y = turn
  k.group.add(g)
  const part = (m: T.Material | T.Material[], px: number, py: number, pz: number, w: number, h: number, d: number) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    mesh.position.set(px, py, pz)
    g.add(mesh)
  }
  const red = tone('#a8241c', .5), face = lettered(512, 96, '#a8241c', '#f2ede0', [['Coca-Cola', 62, 256, 50]], seed, undefined, .75)
  part(red, 0, .012, 0, .44, .024, .3)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(red, sx * .208, .11, sz * .138, .024, .22, .024)
  for (const s of [-1, 1]) {
    part([red, red, red, red, face, face], 0, .07, s * .144, .44, .1, .012)
    part(red, 0, .206, s * .144, .44, .028, .012)
    part(red, s * .214, .07, 0, .012, .1, .3)
    part(red, s * .214, .206, 0, .012, .028, .3)
  }
  const glass = new T.MeshStandardMaterial({ color: '#7fa894', roughness: .08, metalness: .15, transparent: true, opacity: .55 })
  const bottle = lathe([[0, 0], [.028, 0], [.031, .012], [.028, .06], [.024, .1], [.03, .15], [.027, .175], [.012, .215], [.0115, .245], [.0135, .25], [0, .25]], 14)
  const cola = lathe([[0, .004], [.025, .006], [.027, .014], [.024, .06], [.021, .1], [.026, .148], [.022, .175], [.009, .212], [0, .212]], 12)
  const drink = tone('#2a120a', .25), cap = tone('#b42a20', .3)
  for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) {
    if (r() < (full ? .06 : .2)) continue
    const at = [-.175 + a * .07, .026, -.102 + b * .068] as const
    for (const [geo, m, show] of [[bottle, glass, true], [cola, drink, full]] as const) {
      if (!show) continue
      const mesh = new T.Mesh(geo, m)
      mesh.position.set(...at)
      g.add(mesh)
    }
    if (full) { const top = new T.Mesh(new T.CylinderGeometry(.0145, .0155, .008, 14), cap); top.position.set(at[0], .278, at[2]); g.add(top) }
  }
}

// The counter: small glazed tiles, a worn timber top with a chrome nosing and a recessed kick board.
function counter(k: Kit, cx: number) {
  const tiles = new T.MeshStandardMaterial({ roughness: .28, map: canvasMap(512, 256, c => {
    const r = random(302), s = 32
    c.fillStyle = '#6b665a'; c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) {
      const border = j === 1 || j === 6
      c.fillStyle = border ? '#2f6a52' : ['#c9cdb6', '#d3d6c2', '#bfc4ac'][Math.floor(r() * 3)]
      c.fillRect(i * s + 2, j * s + 2, s - 4, s - 4)
      c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(i * s + 4, j * s + 4, s - 12, 3)
      if (r() < .05) { c.fillStyle = 'rgba(60,50,32,.55)'; c.fillRect(i * s + 2, j * s + 2, 10 + r() * 16, 8 + r() * 12) }
    }
    const dirt = c.createLinearGradient(0, 130, 0, 256)
    dirt.addColorStop(0, 'rgba(56,42,22,0)'); dirt.addColorStop(1, 'rgba(56,42,22,.6)')
    c.fillStyle = dirt; c.fillRect(0, 130, 512, 126)
  }) })
  const timber = reclaimed(1), chrome = new T.MeshStandardMaterial({ color: '#b8bab4', roughness: .28, metalness: .75 })
  k.box(tone('#2a221a', .9), cx, floor + .04, .34, 1.46, .08, .46)
  k.box(tiles, cx, floor + .485, .36, 1.5, .81, .5)
  for (const s of [-1, 1]) k.box(chrome, cx + s * .75, floor + .485, .61, .018, .81, .018)
  k.box(timber, cx, floor + .91, .34, 1.58, .04, .62)
  k.box(chrome, cx, floor + .91, .652, 1.58, .022, .006)
}

export function cafe(k: Kit, w: number) {
  board(k, w, '#b3261e', '#f2ede0', 'Coca-Cola', '\u{5fe0}\u{767c}\u{51b0}\u{5ba4}   CHUNG FAT CAFE', 31)
  blind(k, w, '#a8332a', '#d9d2bc', '\u{5fe0}\u{767c}\u{51b0}\u{5ba4}')
  const cx = -w / 2 + .84, top = floor + .93
  counter(k, cx)
  for (const [i, s] of [-1, 1].entries()) {
    const stock = cigaretteCase(.64, .92, 88 + i * 7)
    stock.position.set(cx + s * .33, top, .05)
    k.group.add(stock)
  }
  telephone(k.group, cx - .58, top, .47)
  const jar = sweetJar(9)
  jar.position.set(cx - .3, top, .45)
  k.group.add(jar)
  for (let i = 0; i < 3; i++) cup(k, cx - .04 + i * .14, top, .52 - (i % 2) * .07, i * 2.1 - .6)
  // The tea urn on its spirit ring, with the cloth strainer's pot beside it.
  const urn = tone('#b4b6ae', .25)
  k.tube(iron(), cx + .47, top + .025, .45, .1, .11, .05)
  k.add(lathe([[0, .05], [.095, .05], [.105, .07], [.105, .27], [.09, .3], [.03, .31], [.025, .33], [0, .332]]), urn, cx + .47, top, .45)
  k.tube(urn, cx + .47, top + .11, .575, .009, .009, .05).rotation.x = Math.PI / 2
  k.tube(tone('#1c1a18', .4), cx + .47, top + .125, .6, .008, .008, .03)
  for (const s of [-1, 1]) k.add(new T.TorusGeometry(.022, .006, 6, 14, Math.PI), tone('#1c1a18', .4), cx + .47 + s * .11, top + .22, .45).rotation.z = -s * Math.PI / 2
  steam(k, cx + .47, top + .32, .45, .1, 4)
  const pot = kettle()
  pot.scale.setScalar(.72)
  pot.position.set(cx + .66, top, .46)
  pot.rotation.y = -1.9
  k.group.add(pot)

  // Today's prices brushed on a lacquered board, and the day's leaf of a tear-off calendar.
  const menu = ([['\u{5976}\u{8336}', '$2'], ['\u{5496}\u{5561}', '$2'], ['\u{9d1b}\u{9d26}', '$2.5'], ['\u{83e0}\u{863f}\u{6cb9}', '$2.5'], ['\u{86cb}\u{64bb}', '$1']] as const)
  k.box(tone('#4a2a18', .5, 2), .22, floor + 1.66, .075, .46, .72, .02)
  k.box(lettered(256, 416, '#1f4030', '#efe6c8', [['\u{9910}\u{724c}', 56, 128, 44], ...menu.flatMap(([name, price], i) => [[name, 40, 84, 126 + i * 62], [price, 32, 204, 126 + i * 62]] as [string, number, number, number][])], 34, c => { c.fillStyle = '#d9b860'; c.fillRect(20, 82, 216, 4) }, .25), .22, floor + 1.66, .088, .41, .66, .006)
  const leaf = lettered(128, 224, '#f0ead8', '#1f6b3c', [['1989\u{5e74}3\u{6708}', 18, 64, 48], ['10', 96, 64, 118], ['FRIDAY', 18, 64, 186], ['\u{661f}\u{671f}\u{4e94}', 16, 64, 210]], 33, c => { c.fillStyle = '#b3261e'; c.fillRect(0, 0, 128, 30) }, .2)
  k.box(tone('#c8b48a', .9), .62, floor + 1.72, .066, .2, .38, .008)
  k.box(leaf, .62, floor + 1.69, .074, .17, .28, .01)
  k.tube(iron(), .62, floor + 1.89, .078, .006, .006, .012).rotation.x = Math.PI / 2

  // Full crates waiting to be sold, the empties on top waiting for the lorry.
  for (let i = 0; i < 3; i++) bottleCrate(k, .2 + (i === 1 ? .012 : -.008), floor + i * .222, .3, (i - 1) * .05, i < 2, 35 + i)

  const table = foldingTable('#8a3524', false)
  table.position.set(.56, floor, .78)
  table.rotation.y = .3
  k.group.add(table)
  cup(k, .42, floor + .68, .84, .4)
  cup(k, .7, floor + .68, .72, 2.6)
  k.add(lathe([[0, 0], [.06, 0], [.085, .014], [.08, .016], [.055, .008], [0, .008]]), tone('#d8d6c8', .25), .6, floor + .68, .92)
  k.add(new T.SphereGeometry(.048, 20, 10, 0, 7, 0, 1.7).scale(1, .75, 1), lettered(128, 64, '#c8862f', '#ecc880', [['##########', 30, 64, 14]], 37, undefined, 0), .6, floor + .695, .92)
  const mug = enamelMug(.5)
  mug.position.set(.55, floor + .68, .64)
  k.group.add(mug)
  for (const [x, z] of [[.13, .93], [.98, .82]] as const) {
    const seat = stool(reclaimed(2), .46, .14)
    seat.position.set(x, floor, z)
    k.group.add(seat)
  }
  // A tin spittoon of cigarette ends and matchsticks dropped under the table.
  const r = random(58)
  for (let i = 0; i < 40; i++) k.box(i % 4 ? tone('#d8d0bc', .9) : tone('#c58a3a', .9), .55 + (r() - .5) * .9, floor + .004, .82 + r() * .3, .028, .006, .006).rotation.y = r() * 3
  k.tube(steel(), cx + .92, floor + .06, .82, .085, .06, .12, true)
  for (const [x, z, a, b] of [[cx, .42, 1.85, .95], [.2, .32, .65, .5], [.56, .8, .85, .75]] as const) {
    const shade = contactShadow(a, b, floor + .003)
    shade.position.x = x; shade.position.z = z
    k.group.add(shade)
  }
}
