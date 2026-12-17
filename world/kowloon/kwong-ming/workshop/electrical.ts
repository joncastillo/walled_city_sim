import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

function dial() {
  const map = canvasMap(256, 150, c => {
    const glass = c.createLinearGradient(0, 0, 256, 150)
    glass.addColorStop(0, '#9b9d82')
    glass.addColorStop(.27, '#cdc7a4')
    glass.addColorStop(.52, '#aaa283')
    glass.addColorStop(1, '#655d46')
    c.fillStyle = glass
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
  box(unit, [0,0,-.035], [.29,.4,.128], casePaint)
  box(unit, [0,0,.031], [.282,.392,.006], seal)
  const lid = new T.Mesh(new RoundedBoxGeometry(.295,.404,.028,2,.012), casePaint)
  lid.position.z = .047
  unit.add(lid)

  const hood = new T.Shape()
  hood.moveTo(-.109,-.059)
  hood.lineTo(-.111,.035)
  hood.quadraticCurveTo(-.109,.071,-.071,.076)
  hood.quadraticCurveTo(0,.086,.072,.075)
  hood.quadraticCurveTo(.109,.07,.111,.035)
  hood.lineTo(.107,-.06)
  hood.quadraticCurveTo(0,-.071,-.109,-.059)
  const cover = new T.Mesh(new T.ExtrudeGeometry(hood, {
    depth: .054, bevelThickness: .009, bevelSize: .008, bevelSegments: 2, curveSegments: 5,
  }), aged('#36352e'))
  cover.position.set(0,.084,.061)
  unit.add(cover)

  box(unit, [0,.085,.125], [.175,.114,.011], seal)
  const glass = new T.PlaneGeometry(.154,.094,8,1)
  const vertices = glass.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) / .077
    vertices.setZ(i,.009 * (1-x*x))
  }
  glass.computeVertexNormals()
  const window = new T.Mesh(glass, dial())
  window.position.set(0,.085,.131)
  unit.add(window)
  for (const x of [-.12,.12]) {
    for (const y of [-.17,.17]) {
      rod(unit,[x,y,.061],[x,y,.067],.007,steel,8)
      box(unit,[x,y,.0675],[.01,.002,.0015],seal).rotation.z = x*6+y
    }
    rod(unit,[x*.68,.201,0],[x*.68,.235,0],.022,steel,12)
    wire(unit,[[x*.68,.235,0],[x*.68,.29,0],[x*.24,.38,.016],[0,.48,.014]],.012,seal)
  }
  for (const h of [-.133,-.107,-.081,-.055,-.029]) {
    box(unit,[0,h,.062],[.168,.012,.003],seal)
    box(unit,[0,h+.006,.067],[.172,.005,.014],casePaint).rotation.x = .42
  }
  for (const y of [-.119,.119])
    rod(unit,[-.147,y-.033,.042],[-.147,y+.033,.042],.01,steel,8)
  box(unit,[.139,-.022,.051],[.027,.071,.031],steel)
  return unit
}

export function meterBank(g: T.Group, y: number) {
  const board = aged('#66584a')
  box(g,[-10.42,y+1.41,-2.066],[2.25,1.43,.058],board)
  for (let col=0;col<6;col++) {
    const x=-11.34+col*.367
    for (const h of [1.02,1.74]) {
      const unit = electrical(g,1,col)
      unit.position.set(x,y+h,-1.937)
      unit.rotation.y=0
    }
    rod(g,[x,y+2.217,-1.923],[x,y+2.32,-1.923],.017,board)
  }
  box(g,[-10.42,y+2.31,-1.925],[2.32,.065,.068],board)
}
