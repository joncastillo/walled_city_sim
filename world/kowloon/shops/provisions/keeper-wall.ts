import { reclaimed } from '../../../../materials/reclaimed'
//<longjing
import { teaScoop } from './tea-scoop'
//longjing>
import { sections } from '../shared/said'
import * as T from 'three'
import { boxFan } from '../../../../components/household/box-fan'
import { cigaretteCase } from '../../../../components/retail/cigarette-case'
import { plankShelf } from '../../../../components/retail/plank-shelf'
import { jarLid } from '../../../../components/retail/jar-lid'
import { enamel } from '../../../../components/signs/enamel'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { iceChest } from './ice-chest'
//<cigarettes
import { looseSmokes } from './loose-smokes'
//cigarettes>
import { canvasMap } from '../../../../materials/canvas-map'
import { enamelMug } from '../../../../components/props/enamel-mug'
import { cableClip, wallSocket } from '../../../../components/electrical/wall-socket'

// The wall behind the keeper follows a store photographed by Greg Girard.
export function keeperWall(g: T.Group) {
  // It stops short of the side shelves in the corner.
  const shelves = plankShelf(2.1, [
    { y: 1.24, kind: 'flat', stack: 4 }, { y: 1.52, kind: 'tins', stack: 2 },
    { y: 1.83, kind: 'boxes', stack: 3 }, { y: 2.12, kind: 'paper', stack: 2 },
  ], .21, 4)
  shelves.position.set(4.63, 0, 2.438)
  shelves.rotation.y = Math.PI
  const said = sections(g)
  g.add(shelves)
  // Prices brushed on slips of card and tucked over the shelf edges, none quite straight.
  const tags=random(88), slips=['$3.5','$2','$1.2','$4.8'].map(price=>new T.MeshLambertMaterial({map:canvasMap(64,48,c=>{
    c.fillStyle='#ddd2ae'; c.fillRect(0,0,64,48)
    c.fillStyle='#8f2219'; c.font='bold 26px KaiTi,serif'; c.textAlign='center'; c.fillText(price,32,33)
    c.fillStyle='#5a4a32'; c.fillRect(6,40,52,2)
  }),side:T.DoubleSide}))
  for(const y of [1.24,1.52,1.83]) for(let x=2.75+tags()*.3;x<4.45;x+=.45+tags()*.4){
    const card=new T.Mesh(new T.PlaneGeometry(.085,.058),slips[Math.floor(tags()*4)])
    card.position.set(x,y-.055,2.214)
    card.rotation.set(.08,Math.PI,(tags()-.5)*.22)
    g.add(card)
  }
  said('shop-back-shelves')
  // An old ice chest carries the cigarettes.
  const chest = iceChest()
  chest.position.set(2.09, 0, 2.2)
  g.add(chest)
  said('shop-ice-chest')
  const cigarettes = cigaretteCase()
  cigarettes.position.set(2.09, .888, 2.434)
  cigarettes.rotation.y = Math.PI
  //<cigarettes
  looseSmokes(cigarettes)
  //cigarettes>
  g.add(cigarettes)
  said('shop-cigarettes')
  const crate = [4.23, 2.21]
  fanStand(g, crate[0], crate[1])
  const fan = boxFan()
  fan.position.set(crate[0], .52, crate[1])
  fan.rotation.y = Math.PI
  g.add(fan)
  // Red ribbons tied to the guard, to show whether it is turning. The power is off: they hang limp and twisted.
  for (const [dx, long] of [[-.07, .2], [.047, .26], [.1, .17]]) {
    const strip = new T.PlaneGeometry(.014, long, 2, 18), at = strip.attributes.position
    for (let i = 0; i < at.count; i++) {
      const down = .5 - at.getY(i) / long, x = at.getX(i), turn = down * down * (3.4 + dx * 20)
      // Twisting more toward the frayed end, and swinging a little aside.
      at.setX(i, x * Math.cos(turn) + Math.sin(down * 5 + dx * 60) * .009 * down)
      at.setY(i, at.getY(i) - (down > .99 && Math.abs(x) < .001 ? .014 : 0))
      at.setZ(i, x * Math.sin(turn) - .03 * down * down + Math.sin(down * 9 + dx * 40) * .006)
    }
    strip.computeVertexNormals()
    const ribbon = new T.Mesh(strip, new T.MeshStandardMaterial({ color: '#a3241c', roughness: .7, side: T.DoubleSide }))
    ribbon.position.set(crate[0] + dx, .83 - long / 2, crate[1] - .09)
    g.add(ribbon)
    // The knot round the wire.
    box(g, [crate[0] + dx, .831, crate[1] - .09], [.012, .006, .008], '#8f1e18')
  }
  said('shop-box-fan')
  wire(g, [[4.3, .6, 2.34], [4.44, .3, 2.4], [4.5, .02, 2.3], [4.6, .3, 2.425], [4.626, .7, 2.428], [4.626, .848, 2.414]], .0045, '#2c2822')
  const socket = wallSocket()
  socket.position.set(4.62, .9, 2.44)
  socket.rotation.y = Math.PI
  g.add(socket)
  for (const [x, y] of [[4.6, .3], [4.626, .66]]) {
    const clip = cableClip(.0045)
    clip.position.set(x, y, 2.437)
    clip.rotation.set(0, Math.PI, Math.PI / 2)
    g.add(clip)
  }
  said('shop-power-cables')
}

// The fan stands on an upended market box: gapped boards on corner posts, nailed, its top ringed by old tins.
function fanStand(g: T.Group, x: number, z: number) {
  const wood = [reclaimed(5), reclaimed(2), reclaimed(7)], r = random(5209)
  box(g, [x, .25, z + .005], [.46, .48, .3], '#140e09')
  for (const [face, wide, turn] of [[.178, .5, 0], [.248, .36, Math.PI / 2], [-.248, .36, Math.PI / 2]] as const)
    for (let i = 0; i < 4; i++) {
      const y = .062 + i * .132, off = turn ? [x + face, y, z] : [x, y, z - face]
      const slat = box(g, off as [number, number, number], [wide - r() * .008, .108 + r() * .012, .014], wood[(i + (turn ? 1 : 0)) % 3])
      slat.rotation.set(0, turn, (r() - .5) * .02, 'YXZ')
      for (const end of [-1, 1]) {
        const u = end * (wide / 2 - .022), out = face + Math.sign(face) * .008
        const nail: [number, number, number] = turn ? [x + out, y, z + u] : [x + u, y, z - out]
        box(g, nail, turn ? [.003, .008, .008] : [.008, .008, .003], '#3b2a20')
      }
    }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [x + sx * .228, .26, z + sz * .158], [.036, .52, .036], wood[1])
  for (let i = 0; i < 4; i++) box(g, [x, .512, z - .138 + i * .092], [.5 - r() * .006, .016, .086], wood[i % 3])
}

// Jars and tins crowd the counter, as in the photograph.
export function counterClutter(g: T.Group) {
  const r = random(41), top = .888
  const clear = new T.MeshPhongMaterial({ color: '#d8d6c4', transparent: true, opacity: .24, depthWrite: false, shininess: 70 })
  const said = sections(g)
  for (const [x, z, tone] of [[2.8, 1.35, '#7b4a26'], [3.72, 1.6, '#9a6a35']] as const) {
    rod(g, [x, top + .004, z], [x, top + .13, z], .062, tone, 20)
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * .05
      box(g, [x + Math.cos(a) * d, top + .128 + r() * .012, z + Math.sin(a) * d], [.018, .012, .03], tone).rotation.set(r(), r() * 6, r())
    }
    rod(g, [x, top, z], [x, top + .185, z], .07, clear, 24)
    const lid = jarLid(.064)
    lid.position.set(x, top + .183, z)
    g.add(lid)
  }
  said('shop-dried-jars')
  const tea = enamel('\u{9f8d}\u{4e95}', .13, .17, '#3f5a2c', '#e6cf8d', 0)
  box(g, [2.83, top + .105, 1.58], [.14, .21, .14], aged('#5d7438'))
  tea.position.set(2.83, top + .1, 1.508)
  tea.rotation.y = Math.PI
  g.add(tea)
  //<longjing
  teaScoop(g, top)
  //longjing>
  said('shop-longjing')
  const mug = enamelMug()
  mug.position.set(3.19, top, 1.6)
  mug.rotation.y = -2.5
  g.add(mug)
  said('shop-enamel-mug')
}
