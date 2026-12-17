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
  const map = canvasMap(768,640,c=>{
    c.fillStyle = '#c8ad8e'
    c.fillRect(0,0,768,640)
    for (let k=0;k<6;k++) {
      c.save()
      c.translate(k%3*256,Math.floor(k/3)*288)
      c.fillStyle = ['#ab9073','#dbc3a6','#ae927e','#c4a189','#d8c2a0','#947966'][k]
      c.fillRect(0,0,256,288)
      c.fillStyle = ['#443735','#8d3829','#665049'][k%3]
      c.fillRect(14,16,110+r()*115,8+r()*32)
      const columns = 2+k%4
      for (let j=0;j<columns;j++) {
        const left = 14+j*228/columns
        const h = r()**2*157
        c.fillStyle = ['#49403b','#956352','#635450'][Math.floor(r()*3)]
        c.fillRect(left,56,218/columns-4,h)
        for(let y=64+h;y<275;y+=7) c.fillRect(left,y,(154+r()*62)/columns,2)
      }
      c.restore()
    }
    for(let y=576;y<640;y+=4) {
      c.fillStyle = y===576 ? '#733f32' : r()<.24 ? '#c59c78' : '#ebcfaa'
      c.fillRect(0,y,768,4)
      c.fillStyle = '#65402a88'
      c.fillRect(0,y+3,768,1)
    }
  })
  const paper = new T.MeshLambertMaterial({map,vertexColors:true})
  const stacks = [[-1.24,5],[-.564,4],[.32,9],[.615,7],[1.174,4]]
  stacks.forEach(([z,count],k)=>{
    let y = .606
    for(let i=0;i<count;i++) {
      const thick = .005+r()*.006
      const width = .2+r()*.037
      const geo = new T.BoxGeometry(.269,thick,width,5,2,10)
      const {position:p,normal,uv} = geo.attributes
      const colors = []
      const lift = (i/(count-1))**2
      const tone = .71+r()*.29
      for(let j=0;j<p.count;j++) {
        const u = p.getZ(j)/width+.5, v = p.getX(j)/.269+.5
        const t = p.getY(j)/thick+.5
        const corner = k%2 ? u : 1-u
        const curl = (.014+.005*k)*corner**4 + .006*Math.sin(u*8+k)
        const fan = .004*Math.sin(13*u+i)+.006*t*corner-.003*Math.sin(Math.PI*t)
        p.setY(j,p.getY(j)+lift*v*v*(curl+.006))
        p.setX(j,p.getX(j)+v**4*fan)
        if(normal.getY(j)>.5) uv.setXY(j,(k%3+.02+.96*u)/3,
          1-(Math.floor(k/3)*288+6+v*276)/640)
        else uv.setXY(j,.01+.98*(normal.getX(j) ? u : v),(.005+.092*t))
        const shade = tone*(.38+.62*v)*(.45+.55*Math.min(1,t*2))
        colors.push(shade,shade,shade)
      }
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.computeVertexNormals()
      const item = new T.Mesh(geo,paper)
      item.position.set(x-.014+r()*.035,y+thick/2,z+(r()-.5)*.051)
      item.rotation.y = (r()-.5)*.19
      g.add(item)
      y += thick
    }
  })
  foldedTowels(g,x)
}

function foldedTowels(g:T.Group,x:number) {
  const r = random(754)
  const map = canvasMap(384,128,c=>{
    c.fillStyle = '#e3d6bc'
    c.fillRect(0,0,384,128)
    c.fillStyle = '#72859c'
    for(const [start,w] of [[32,7],[46,69],[121,4],[284,59],[350,8]])
      c.fillRect(start,0,w,128)
    for(let i=0;i<18000;i++) {
      c.fillStyle = r()<.5 ? '#fff5ed40' : '#37241833'
      c.fillRect(r()*384,r()*128,1,2)
    }
  })
  const cloth = new T.MeshPhongMaterial({map,vertexColors:true,shininess:5,specular:0x100e0c})
  let base = .606
  for(let i=0;i<4;i++) {
    const height = [.029,.035,.026,.043][i]
    const width = [.284,.263,.276,.242][i]
    const offset = .012*Math.sin(i*4)
    const angle = .07*Math.cos(i*3)
    const geo = new T.BoxGeometry(.252,height,width,6,12,22)
    const {position:p,uv} = geo.attributes
    const colors = []
    for(let j=0;j<p.count;j++) {
      const a=p.getX(j), b=p.getY(j), z=p.getZ(j)
      const front = Math.max(0,a/.126)
      const roll = 2*b/height
      const wave = Math.sin(57*z+i)+.45*Math.sin(133*z-i)
      const edge = (2*z/width)**6
      const split = i===1 || i===3
      const arc = split ? 2*Math.abs(roll)-1 : roll
      const fold = height*(split ? .25 : .5)*(Math.sqrt(Math.max(0,1-arc*arc))-1)
      const level = i+.5+.5*roll
      const side = z+.004*Math.sin(a*48+i)
      const across = offset+side*Math.cos(angle)-a*Math.sin(angle)
      const sag = level*(.002*Math.cos(39*across)-.003*(across/.15)**4)
      const tuck = split ? .005*roll : 0
      p.setXYZ(j,a+front*(fold+tuck+.007*wave)-.008*edge*front,
        b+sag+.002*front*Math.sin(57*across)*Math.min(1,level),side)
      uv.setXY(j,.5+z/.34+.087*Math.sin(i*4)+.013*wave,(a+b)/.096)
      const shade = (.54+.46*front)*(1-.62*front**4*arc**4)*(.96+.04*wave)
      colors.push(shade,shade,shade)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const towel = new T.Mesh(geo,cloth)
    towel.position.set(x+.008-.006*i,base+height/2,-.225+offset)
    base += height
    towel.rotation.y=angle
    g.add(towel)
  }
}
