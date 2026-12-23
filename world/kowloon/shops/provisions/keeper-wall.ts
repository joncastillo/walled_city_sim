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
  box(g, [crate[0], .26, crate[1]], [.5, .52, .36], '#6f4a2a')
  for (const y of [.1, .26, .42]) box(g, [crate[0], y, crate[1] - .187], [.508, .12, .012], '#8a6036')
  const fan = boxFan()
  fan.position.set(crate[0], .52, crate[1])
  fan.rotation.y = Math.PI
  g.add(fan)
  // Red ribbons tied to the guard, to show whether it is turning.
  for (const [dx, long] of [[-.07, .2], [.02, .26], [.09, .17]]) {
    const strip = new T.PlaneGeometry(.016, long, 1, 10), at = strip.attributes.position
    for (let i = 0; i < at.count; i++) { const down = .5 - at.getY(i) / long; at.setZ(i, -.035 * down * down + Math.sin(down * 9 + dx * 40) * .008) }
    strip.computeVertexNormals()
    const ribbon = new T.Mesh(strip, new T.MeshStandardMaterial({ color: '#a3241c', roughness: .7, side: T.DoubleSide }))
    ribbon.position.set(crate[0] + dx, .83 - long / 2, crate[1] - .09)
    g.add(ribbon)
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
