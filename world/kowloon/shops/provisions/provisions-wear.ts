import { sections } from '../shared/said'
import * as T from 'three'
import { flyStrip } from './fly-strip'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { stain as place, type StainKind, type Facing } from '../../../../materials/stains'
import { cableClip, wallSocket } from '../../../../components/electrical/wall-socket'
// Dark brown stains vanish on brown plaster, so these run stronger than they would on pale walls.
const stain = (p: T.Object3D, k: StainKind, at: [number, number, number], s: [number, number], f: Facing, tint?: string, op = .5, spin?: number) => place(p, k, at, s, f, tint, Math.min(.92, op * 1.8), spin)

// Damp, soot and the odd hung thing for the provisions shop. Placed on the walls and ceiling only, clear of the aisles.
export function provisionsWear(g: T.Group) {
  const room = new T.Group(), r = random(515)
  room.userData.excludeFromBake = true
  g.add(room)
  const said = sections(room)
  const north = .006, south = 2.434, top = 2.624
  const damp = '#3b2f1b', oil = '#2a2118', soot = '#17130f', yellow = '#7a5a1c'
  for (const [x, len, op] of [[1.95, .9, .5], [3.3, .8, .4], [4.7, 1.0, .55]])
    stain(room, 'run', [x, top - len / 2, north], [.46 + r() * .12, len], 'z+', damp, op)
  for (const [x, len, op] of [[1.85, 1.0, .5], [2.95, .7, .35], [4.2, .95, .5], [4.95, .8, .4]])
    stain(room, 'run', [x, top - len / 2, south], [.44 + r() * .14, len], 'z-', damp, op, (r() - .5) * .06)
  stain(room, 'run', [6.734, top - .5, .9], [.5, 1.0], 'x-', damp, .5)
  stain(room, 'smudge', [2.6, 1.3, south], [.5, .45], 'z-', oil, .3)
  stain(room, 'smudge', [4.4, 1.1, south], [.42, .5], 'z-', oil, .28, .4)
  stain(room, 'scuff', [3.3, .22, south], [1.4, .3], 'z-', oil, .4)
  stain(room, 'scuff', [4.6, .2, south], [1.1, .26], 'z-', oil, .36, .02)
  stain(room, 'smudge', [3.7, top, .6], [1.6, 1.0], 'y-', yellow, .4, .3)
  stain(room, 'smudge', [2.4, top, 1.3], [.7, 1.5], 'y-', soot, .35)
  stain(room, 'smudge', [5.9, top, .9], [1.2, 1.0], 'y-', yellow, .4)
  stain(room, 'soot', [1.512, top, 2.43], [.9, .9], 'y-', soot, .5)
  stain(room, 'smudge', [2.3, .004, 1.2], [1.2, 1.0], 'y+', '#2b2418', .26)
  stain(room, 'splash', [4.1, .004, 1.7], [.9, .8], 'y+', '#1f1a12', .3)

  said('shop-damp')
  // A calendar from a supplier, a little crooked, and a bundle of red bags on a nail.
  // The supplier's name is invented. October 1989 began on a Sunday.
  const calendar = canvasMap(512, 768, c => {
    c.fillStyle = '#d9cfb4'
    c.fillRect(0, 0, 512, 768)
    c.fillStyle = '#a42a22'
    c.fillRect(0, 0, 512, 210)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#e8c36a'
    c.font = 'bold 76px "Kaiti TC",KaiTi,serif'
    c.fillText('永利糧油行', 256, 76, 480)
    c.font = 'bold 48px "Kaiti TC",KaiTi,serif'
    c.fillText('敬贈', 256, 156)
    c.fillStyle = '#1e1a16'
    c.font = 'bold 84px serif'
    c.fillText('1989', 160, 280)
    c.fillStyle = '#a42a22'
    c.font = 'bold 92px "Kaiti TC",KaiTi,serif'
    c.fillText('十月', 376, 280)
    const column = (i: number) => 46 + i * 70
    c.font = 'bold 34px "Kaiti TC",KaiTi,serif'
    Array.from('日一二三四五六').forEach((day, i) => { c.fillStyle = i ? '#4b4339' : '#a42a22'; c.fillText(day, column(i), 372) })
    c.font = 'bold 44px serif'
    for (let day = 0; day < 31; day++) {
      c.fillStyle = day % 7 ? '#2a2620' : '#a42a22'
      c.fillText(String(day + 1), column(day % 7), 440 + Math.floor(day / 7) * 66)
    }
    c.fillStyle = '#00000022'
    c.fillRect(0, 744, 512, 24)
  })
  const sheet = new T.Mesh(new T.PlaneGeometry(.24, .36), new T.MeshStandardMaterial({ map: calendar, roughness: .85 }))
  // On the bare wall under the bottom shelf, clear of the stock.
  sheet.position.set(3.05, .84, south - .004)
  sheet.rotation.set(0, Math.PI, .07)
  room.add(sheet)
  box(room, [3.05, 1.03, south - .012], [.018, .018, .012], '#2a2723')
  said('shop-provisions-calendar')
  // They hang under the tin shelves, on bare wall beside the cigarette case.
  const bags = new T.Group()
  bags.position.set(.45, -.4, 0)
  room.add(bags)
  // The bags are tied by their handles into one knot, and the knot hangs from a bent nail.
  rod(bags, [2.2, 1.56, south - .004], [2.2, 1.56, south - .03], .005, '#3a342c', 8)
  rod(bags, [2.2, 1.56, south - .03], [2.2, 1.556, south - .045], .009, '#4a443a', 8)
  wire(bags, [[2.2, 1.562, south - .04], [2.2, 1.545, south - .046], [2.2, 1.5, south - .05]], .003, '#a42a22')
  box(bags, [2.2, 1.495, south - .052], [.03, .02, .025], '#a42a22')
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * .02 + (r() - .5) * .01
    const bag = new T.Mesh(new T.SphereGeometry(.045 + r() * .02, 10, 8), new T.MeshStandardMaterial({ color: ['#a42a22', '#b83a2e', '#8f2820'][i % 3], roughness: .5, transparent: true, opacity: .92 }))
    bag.scale.set(1, 1.4 + r() * .4, .7)
    bag.position.set(2.2 + dx * 2.2, 1.4 - r() * .04, south - .075 - r() * .03)
    bags.add(bag)
    wire(bags, [[2.2, 1.49, south - .052], [2.2 + dx, 1.46, south - .06], [bag.position.x, bag.position.y + .06, bag.position.z]], .0025, '#a42a22')
  }
  said('shop-red-bags')
  // A cord looped along the wall to a socket, and a sticky fly strip hanging from the ceiling.
  wire(room, [[2.9, 2.5, south - .01], [3.05, 2.38, south - .01], [3.15, 2.46, south - .01], [3.3, 2.2, south - .01], [3.35, 1.6, south - .01], [3.406, 1.3, south - .02], [3.406, 1.248, south - .026]], .005, '#2a2723')
  const socket = wallSocket()
  socket.position.set(3.4, 1.3 - .0, south)
  socket.rotation.y = Math.PI
  room.add(socket)
  for (const [x, y] of [[3.0, 2.41], [3.22, 2.34], [3.31, 2.0], [3.35, 1.6]]) {
    const clip = cableClip(.005)
    clip.position.set(x, y, south - .004)
    clip.rotation.set(0, Math.PI, x > 3.25 ? Math.PI / 2 : 0)
    room.add(clip)
  }
  said('shop-power-cables')
  room.add(flyStrip(3.05, top, 1.9))
  said('shop-fly-strip')
}
