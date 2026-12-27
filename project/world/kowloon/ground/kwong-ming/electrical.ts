import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { boardFace, castBack, dial, leadSeal, mounting } from './meter-fittings'

// For each pattern, the z in the meter's own frame of the board face its cast back lies on.
const seats = [-.081, -.042, -.027]

// The dial's glass, bowed, in front of whichever body carries it.
function glazing(id:number, wide:number, high:number) {
  const glass = new T.PlaneGeometry(wide,high,8,1)
  const vertices = glass.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i) / (wide/2)
    vertices.setZ(i,.009 * (1-x*x))
  }
  glass.computeVertexNormals()
  return new T.Mesh(glass, dial(id))
}

// The two cables that come off a meter's head, each gland and run a little different.
// head is the z at which both cables come together above the meter.
function tails(unit: T.Group, id:number, top:number, spread:number, steel:T.Material, seal:string, head:number) {
  for (const side of [-1,1]) {
    const x = side*spread
    rod(unit,[x,top,0],[x,top+.034,0],.022,steel,12)
    wire(unit,[[x,top+.034,0],[x+.03*Math.sin(id*3+side),top+.09,0],[x*.35+.03*Math.sin(id),.38,head+.002],[0,.48,head]],.012,seal)
  }
}

// The older round meter: a drum on a cast back with its terminals boxed below.
function drumMeter(unit: T.Group, id:number, head:number) {
  const shell = aged(['#2b2723','#55524a','#3a2c22'][id%3]), rim = aged('#8d7a58'), steel = aged('#756454'), seal = '#252422'
  box(unit,[0,0,-.03],[.25,.36,.06],shell)
  castBack(unit,.133,.188,.014,seats[1],shell)
  rod(unit,[0,.055,0],[0,.055,.105],.122,shell,28)
  const ring = new T.Mesh(new T.TorusGeometry(.104,.014,8,28), rim)
  ring.position.set(0,.055,.108)
  unit.add(ring)
  rod(unit,[0,.055,.1],[0,.055,.107],.094,aged('#1e1c19'),24)
  const window = glazing(id,.15,.09)
  window.position.set(0,.07,.109)
  leadSeal(unit,.065,-.123,.072)
  unit.add(window)
  // The edge of the turning disc, seen through its slot.
  box(unit,[0,0,.11],[.09,.014,.004],steel)
  box(unit,[.012*Math.sin(id*5),0,.1125],[.007,.011,.002],new T.MeshLambertMaterial({color:'#8a2a1c'}))
  const lid = new T.Mesh(new RoundedBoxGeometry(.19,.11,.07,2,.014), aged('#34302a'))
  lid.position.set(0,-.123,.03)
  unit.add(lid)
  for (const x of [-.065,.065]) rod(unit,[x,-.123,.064],[x,-.123,.073],.008,rim,8)
  for (const x of [-.105,.105]) for (const y of [-.16,.16]) rod(unit,[x,y,0],[x,y,.008],.008,steel,8)
  tails(unit,id,.18,.058,steel,seal,head)
}

// A tall moulded case with a small window, a rounded head and a screwed terminal flap.
function mouldedMeter(unit: T.Group, id:number, head:number) {
  const shell = aged(['#3b2a20','#232220','#4a3b2a'][id%3]), brass = aged('#9a8050'), steel = aged('#756454'), seal = '#252422'
  const body = new T.Mesh(new RoundedBoxGeometry(.228,.43,.11,3,.045), shell)
  body.position.z = .01
  unit.add(body)
  castBack(unit,.121,.217,.045,seats[2],shell)
  box(unit,[0,.075,.068],[.18,.13,.008],brass)
  box(unit,[0,.075,.074],[.162,.112,.006],new T.MeshLambertMaterial({color:'#17150f'}))
  const window = glazing(id,.15,.098)
  window.position.set(0,.075,.078)
  unit.add(window)
  const flap = new T.Mesh(new RoundedBoxGeometry(.2,.14,.03,2,.01), aged('#2e241c'))
  flap.position.set(0,-.115,.07)
  unit.add(flap)
  for (const x of [-.072,.072]) rod(unit,[x,-.155,.084],[x,-.155,.092],.01,brass,10)
  rod(unit,[0,-.012,.064],[0,-.012,.076],.017,aged('#6e2f22'),14)
  leadSeal(unit,.072,-.155,.091)
  tails(unit,id,.213,.055,steel,seal,head)
}

// lone: on its own board on a wall, with the fuses it feeds. The meters of a bank share one board.
export function electrical(g: T.Group, side: number, z: number, id = Math.round((z+12)*100), kind = 0, lone = true, head = .014) {
  const unit = new T.Group()
  unit.position.set(side * 1.29, 1.75, z)
  unit.rotation.y = -side * Math.PI/2
  g.add(unit)
  // The mounting's boards are 18 mm thick, and their face is the seat.
  if (lone) mounting(unit, id, seats[kind] - .018)
  if (kind === 1) { drumMeter(unit,id,head); return unit }
  if (kind === 2) { mouldedMeter(unit,id,head); return unit }
  const casePaint = aged(['#717a70','#837a67','#536661','#747677','#57605a'][id%5])
  const steel = aged('#756454')
  const seal = '#252422'
  box(unit, [0,0,-.035], [.29,.4,.128], casePaint)
  castBack(unit,.1505,.207,.012,seats[0],casePaint)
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
  const window = new T.Mesh(glass, dial(id))
  window.position.set(0,.085,.131)
  unit.add(window)
  for (const x of [-.12,.12]) {
    for (const y of [-.17,.17]) {
      rod(unit,[x,y,.061],[x,y,.067],.007,steel,8)
      box(unit,[x,y,.0675],[.01,.002,.0015],seal).rotation.z = x*6+y+id*1.9
    }
    rod(unit,[x*.68,.201,0],[x*.68,.235,0],.022,steel,12)
    wire(unit,[[x*.68,.235,0],[x*.68,.29,0],[x*.24+.018*Math.sin(id),.38,head+.002],[0,.48,head]],.012,seal)
  }
  for (const h of [-.133,-.107,-.081,-.055,-.029]) {
    box(unit,[0,h,.062],[.168,.012,.003],seal)
    box(unit,[0,h+.006,.067],[.172,.005,.014],casePaint).rotation.x = .42
  }
  for (const y of [-.119,.119])
    rod(unit,[-.147,y-.033,.042],[-.147,y+.033,.042],.01,steel,8)
  box(unit,[.139,-.022,.051],[.027,.071,.031],steel)
  leadSeal(unit,.12,-.17,.07)
  return unit
}

// One meter to a unit, six to a row, the rows added downwards.
export function meterBank(parent:T.Group, units:string[]) {
  const rows = Math.ceil(units.length/6), height = rows*.55+.09
  const g = new T.Group()
  g.position.set(-1.478,0,-3.01)
  g.rotation.y = Math.PI/2
  parent.add(g)
  const board = aged('#7a7262')
  box(g,[0,1.993-height/2,0],[1.61,height,.052],board)
  // The painted face lies 1 mm proud of the board, and the meters' cast backs 1 mm proud of that.
  const places: [number, number][] = units.map((_, id) => [(id%6-2.5)*.257, height/2-.363-Math.floor(id/6)*.55])
  const face = new T.Mesh(new T.PlaneGeometry(1.59,height-.02), boardFace(1.59,height-.02,places,units.length*31+7))
  face.position.set(0,1.993-height/2,.027)
  g.add(face)
  // The cables lie along the board, this far out from its middle.
  const run = .045
  for(let col=0;col<6;col++){
    const x=(col-2.5)*.257
    for(let row=0;row<rows;row++){
      const y = 1.63-row*.55, id = row*6+col
      if(id>=units.length) continue
      // Meters fitted over thirty years: three patterns and sizes, none quite level with the next.
      const kind = [0,1,0,2,0,0,1,2,0,1,0,2,1,0,0,2,1,0][id%18]
      // Neighbours stand a hair apart in depth, so that no two cast backs ever share a plane.
      const size = .76*(1+.09*Math.sin(id*11+2)), out = .027+(col%2)*.0008-seats[kind]*size
      const unit = electrical(g,1,col,id,kind,false,(run-out)/size)
      unit.position.set(x+.014*Math.sin(id*13),y+.028*Math.sin(id*5+1),out)
      unit.scale.setScalar(size)
      unit.rotation.set(0,0,(id===7||id===13 ? .11 : .036)*Math.sin(id*7))
      if(row) rod(g,[x,y+.355,run],[x,y+.378,run],.012,board)
      if(id!==4 && id!==8){
        const label=canvasMap(96,40,c=>{
          c.fillStyle=['#b5ae8e','#ae8459','#adaba0'][id%3]
          c.fillRect(0,0,96,40)
          c.font='bold 32px monospace'
          c.fillStyle='#373127'
          c.textAlign='center'
          c.fillText(units[id],48,32)
        })
        const tag=new T.Mesh(new T.PlaneGeometry(.10,.042),new T.MeshLambertMaterial({map:label}))
        // The moulded pattern's terminal flap stands further out than the others' fronts.
        tag.position.set(-.055,-.083,kind===2 ? .087 : .077)
        tag.rotation.z=.13*Math.cos(id*5)
        unit.add(tag)
      }
    }
    rod(g,[x,1.986,run],[x,2.11,run],.013,board)
  }
  // The trunking reaches back to the wall, just clear of it.
  box(g,[0,2.091,.019],[1.626,.057,.086],board)
  for(const x of [-.68,.68])
    wire(g,[[x,2.12,.03],[x,2.49,.04],[x,2.61,.1],[x,2.70,.158]],.021,board)
}
