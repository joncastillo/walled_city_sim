import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

function dial() {
  const map = canvasMap(256, 150, c => {
    c.fillStyle = '#c5b48e'
    c.fillRect(0, 0, 256, 150)
    c.fillStyle = '#241f19'
    c.fillRect(35, 20, 186, 47)
    c.fillStyle = '#ded7b3'
    c.font = 'bold 39px monospace'
    c.fillText('0 3 8 6', 43, 57)
    c.fillStyle = '#503e31'
    c.font = 'bold 24px serif'
    c.fillText('kWh', 98, 99)
    for (let i = 0; i < 39; i++) c.fillRect(32+i*5, 115, 2, i%5 ? 6 : 15)
  })
  return new T.MeshPhongMaterial({ map, specular: 0x777569, shininess: 48 })
}

export function electrical(g: T.Group, side: number, z: number) {
  const unit = new T.Group()
  unit.position.set(side * 1.29, 1.75, z)
  unit.rotation.y = -side * Math.PI/2
  g.add(unit)
  const casePaint = aged('#717a70')
  const steel = aged('#756454')
  const seal = '#252422'
  box(unit, [0,0,-.013], [.29,.4,.172], casePaint)
  box(unit, [0,0,.077], [.282,.392,.01], seal)
  const lid = new T.Mesh(new RoundedBoxGeometry(.295,.404,.036,2,.009), casePaint)
  lid.position.z = .1
  unit.add(lid)
  box(unit, [0,.083,.127], [.19,.137,.024], seal)
  box(unit, [0,.083,.14], [.164,.108,.008], steel)
  const window = new T.Mesh(new T.PlaneGeometry(.146,.087), dial())
  window.position.set(0,.083,.145)
  unit.add(window)
  for (const x of [-.12,.12]) {
    for (const y of [-.17,.17]) {
      rod(unit,[x,y,.118],[x,y,.126],.009,steel,12)
      box(unit,[x,y,.1265],[.013,.002,.0015],seal).rotation.z = x*6+y
    }
    rod(unit,[x*.68,.201,0],[x*.68,.235,0],.022,steel,12)
    wire(unit,[[x*.68,.235,0],[x*.68,.29,0],[x*.24,.38,.016],[0,.48,.014]],.012,seal)
  }
  for (const h of [-.133,-.107,-.081,-.055,-.029]) {
    box(unit,[0,h,.119],[.168,.012,.003],seal)
    box(unit,[0,h+.007,.125],[.172,.007,.019],casePaint).rotation.x = .42
  }
  for (const y of [-.119,.119])
    rod(unit,[-.147,y-.033,.086],[-.147,y+.033,.086],.012,steel,12)
  box(unit,[.139,-.022,.106],[.027,.071,.048],steel)
}
