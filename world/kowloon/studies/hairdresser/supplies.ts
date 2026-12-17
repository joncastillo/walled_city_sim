import * as T from 'three'
import { box, rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { nickel } from './chair'

export function supplies(g: T.Group, x: number) {
  const group = new T.Group()
  group.position.set(x, .891, 0)
  g.add(group)
  const shadow = canvasMap(165, 1620, c => {
    c.translate(82.5,810)
    c.scale(500,500)
    for (const [dx,z,r] of [[.062,.34,.057],[-.051,-.37,.045],[.05,-.081,.045],
      [.012,-.233,.056],[.025,.99,.124],[.038,.69,.063]]) {
      const shade = c.createRadialGradient(dx,z,r*.62,dx,z,r*1.7)
      shade.addColorStop(0,'#000000df')
      shade.addColorStop(.4,'#00000069')
      shade.addColorStop(1,'#00000000')
      c.fillStyle = shade
      c.fillRect(dx-2*r,z-2*r,4*r,4*r)
    }
  })
  const contacts = new T.Mesh(new T.PlaneGeometry(.33,3.24),
    new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }))
  contacts.rotation.x = -Math.PI/2
  contacts.position.y = .0006
  group.add(contacts)
  const plastic = (color: string) => new T.MeshPhongMaterial({ color, shininess: 27, specular: 0x493e31 })
  const green = plastic('#639249')
  const yellow = plastic('#ffc623')
  const blue = plastic('#1948ab')
  const black = plastic('#191812')

  function turn(p: T.Group, finish: T.Material, profile: number[][]) {
    const path = profile.map(([r,y]) => new T.Vector2(r,y))
    p.add(new T.Mesh(new T.LatheGeometry(path, 24), finish))
  }

  const spray = new T.Group()
  group.add(spray)
  spray.position.set(.062, 0, .34)
  spray.rotation.y = -.49
  turn(spray, green, [[0,0],[.047,0],[.055,.009],[.061,.026],[.059,.047],[.044,.086],
    [.027,.115],[.022,.136],[.022,.174],[0,.174]])
  rod(spray,[0,.174,0],[0,.216,0],.018,black,16)
  box(spray,[0,.223,.019],[.033,.025,.098],black).rotation.x = -.09
  rod(spray,[0,.226,.068],[0,.226,.083],.01,green,14)
  wire(spray,[[0,.215,.04],[0,.19,.048],[0,.163,.071]],.007,black)

  const can = new T.Group()
  can.position.set(-.051,0,-.37)
  group.add(can)
  turn(can, blue, [[0,0],[.041,0],[.041,.219],[0,.219]])
  turn(can, nickel, [[.042,.213],[.043,.22],[.039,.223],[.034,.23],[.025,.233],[0,.233]])
  rod(can,[0,.232,0],[0,.245,0],.013,'#ebe4ce',14)
  rod(can,[0,0,0],[0,.006,0],.042,nickel,24)
  const logo = new T.Mesh(new T.TorusGeometry(.027,.0018,4,24),plastic('#d2dbcd'))
  const ink = logo.geometry.attributes.position
  for (let i=0;i<ink.count;i++) {
    const angle = ink.getX(i)/.041
    const radius = .0414+ink.getZ(i)
    ink.setXYZ(i,Math.sin(angle)*radius,ink.getY(i),Math.cos(angle)*radius)
  }
  logo.scale.y = 1.37
  logo.rotation.y = Math.PI/2
  logo.position.set(0,.126,0)
  can.add(logo)
  for (const y of [.058,.065,.072,.187])
    rod(can,[0,y,0],[0,y+.003,0],.0416,'#bdc9d2',24)

  const cup = new T.Group()
  group.add(cup)
  cup.position.set(.05,0,-.081)
  turn(cup,yellow,[[0,0],[.039,0],[.047,.093],[.043,.094],[.035,.007],[0,.007]])
  wire(cup,[[0,.078,-.042],[0,.072,-.071],[0,.038,-.072],[0,.019,-.04]],.008,yellow)
  rod(group,[.012,0,-.233],[.012,.083,-.233],.054,yellow,20)
  rod(group,[.012,.014,-.233],[.012,.04,-.233],.055,'#43594a',20)
  rod(group,[.012,.083,-.233],[.012,.098,-.233],.056,'#eee9d7',20)
  box(group,[.061,.004,.112],[.043,.008,.193],yellow)
  for(let i=0;i<18;i++)
    box(group,[.034,.004,.024+i*.01],[.034,.006,.003],yellow)
  box(group,[.017,.006,-.574],[.023,.012,.186],'#963833').rotation.y=.19
}

export function magazines(g: T.Group, x: number) {
  const r = random(218)
  const map = canvasMap(384,448,c=>{
    c.fillStyle = '#d9bb99'
    c.fillRect(0,0,384,448)
    c.fillStyle = '#933628'
    c.fillRect(11,15,362,42)
    for(let col=0;col<3;col++) {
      const left=16+col*121
      c.fillStyle=['#433936','#926150','#705853'][col]
      c.fillRect(left,70,106,114+col*25)
      for(let j=0;j<16;j++)
        c.fillRect(left,195+col*25+j*11,81+25*r(),3)
    }
  })
  const cover = new T.MeshLambertMaterial({map})
  for (const [z, count] of [[-1.24,5],[-.564,4],[.32,9],[.615,7],[1.174,4]]) {
    let y = .606
    for(let i=0;i<count;i++) {
      const item = new T.Group()
      const thick = .009+r()*.008
      const width = .196+r()*.047
      item.position.set(x+.012+r()*.018,y,z+(r()-.5)*.036)
      item.rotation.y = (r()-.5)*.21
      g.add(item)
      box(item,[0,thick/2,0],[.269,thick,width],i%3 ? '#cdb496':'#b69576')
      box(item,[0,thick+.001,0],[.273,.002,width+.003],
        i === count-1 ? cover : ['#573735','#894b30','#464752'][i%3])
      y += thick+.002
    }
  }
  for (let i=0;i<4;i++) {
    const edge = new T.Mesh(new T.CapsuleGeometry(.021,.27,3,8),cloth(i))
    edge.rotation.x=Math.PI/2
    edge.position.set(x+.09,.627+.042*i,-.225)
    g.add(edge)
    box(g,[x-.022,.627+.042*i,-.225],[.22,.041,.284],edge.material)
  }
}

function cloth(i:number) {
  return new T.MeshLambertMaterial({color: i%2 ? '#ded8c4' : '#8495a7'})
}
