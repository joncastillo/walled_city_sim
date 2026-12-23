import { sections } from '../../shops/shared/said'
import * as T from 'three'
import { box, rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { onceLoaded } from '../../../../materials/painted'
import { nickel } from './chair'
import { comb, combFinish } from '../../../../components/props/barber-tools'
import { creamJar, hairSpray } from '../../../../components/props/toiletries'

export function supplies(g: T.Group, x: number) {
  const group = new T.Group()
  group.position.set(x, .891, 0)
  g.add(group)
  const said = sections(group)
  const shadow = canvasMap(165, 1620, c => {
    c.translate(82.5,810)
    c.scale(500,500)
    for (const [dx,z,r] of [[.062,.34,.057],[-.051,-.395,.045],[.05,-.18,.045],
      [-.02,-.292,.056],[.025,.99,.124],[.038,.69,.063]]) {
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
  const black = plastic('#191812')

  function turn(p: T.Group, finish: T.Material, profile: number[][]) {
    const path = profile.map(([r,y]) => new T.Vector2(r,y))
    p.add(new T.Mesh(new T.LatheGeometry(path, 24), finish))
  }

  said('shop-salon-counter')
  const spray = new T.Group()
  // The barber picks this one up (shops/barber/salon-day.ts).
  spray.name = 'salon-spray'
  group.add(spray)
  spray.position.set(.062, 0, .34)
  spray.rotation.y = -.49
  green.specular.setHex(0x25291d)
  turn(spray, green, [[0,0],[.046,0],[.056,.004],[.062,.014],[.063,.027],
    [.06,.044],[.052,.067],[.035,.102],[.027,.126],[.025,.145],[.025,.163],
    [.023,.167],[.019,.168],[.019,.177],[0,.177]])
  turn(spray,black,[[.021,.169],[.022,.172],[.022,.193],[.018,.196],
    [.013,.196],[.013,.218],[0,.218]])
  box(spray,[0,.225,.014],[.034,.028,.089],black).rotation.x = .07
  rod(spray,[0,.222,.056],[0,.222,.079],.014,black,12)
  wire(spray,[[0,.214,.044],[0,.194,.052],[0,.173,.069],[0,.162,.084]],.006,black)

  said('shop-spray-bottle')
  const can = hairSpray()
  can.position.set(-.051,0,-.395)
  can.rotation.y = 3.05
  group.add(can)

  said('shop-hair-spray')
  const cup = new T.Group()
  group.add(cup)
  cup.position.set(.05,0,-.18)
  cup.rotation.y = -.64
  turn(cup,yellow,[[0,0],[.036,0],[.04,.003],[.043,.016],[.051,.09],
    [.052,.094],[.051,.096],[.048,.096],[.047,.093],[.038,.014],[.034,.008],[0,.008]])
  wire(cup,[[0,.078,-.047],[0,.08,-.079],[0,.054,-.088],
    [0,.031,-.074],[0,.021,-.041]],.008,yellow)
  said('shop-yellow-cup')
  const jar = creamJar()
  jar.position.set(-.02,0,-.292)
  jar.rotation.y = 2.87
  group.add(jar)
  said('shop-cream-jar')
  // A broad amber comb and a red one, left by the jar.
  for(const [tint,x,z,yaw,length,width] of [['amber',.02,.455,.06,.193,.043],['red',.017,-.574,Math.PI/2+.19,.186,.026]] as const){
    const one=comb(combFinish(tint),length,width)
    one.position.set(x,0,z)
    one.rotation.y=yaw
    group.add(one)
  }
  said('shop-combs')
}

// Three hairstyle magazines: painted portraits under mastheads set here, so the lettering is right.
function magazineCovers() {
  const map = canvasMap(960, 416, c => {
    c.fillStyle = '#d8c2a0'
    c.fillRect(0, 0, 960, 416)
  }, true)
  onceLoaded('magcovers', image => {
    const c = (map.image as HTMLCanvasElement).getContext('2d')!
    c.drawImage(image, 0, 0, 960, 416)
    c.textBaseline = 'middle'
    const titles = [['\u9aee\u578b', '\u6700\u65b0\u71d9\u9aee', '#b3261c'], ['\u5a66\u5973', '\u79cb\u5b63\u9aee\u578b', '#1d4a8a'], ['\u6642\u88dd', '\u7f8e\u5bb9\u5c08\u96c6', '#8a1f5c']]
    titles.forEach(([title, line, ink], i) => {
      const x = i * 320
      c.textAlign = 'center'
      c.lineWidth = 7
      c.strokeStyle = '#f6ecd4'
      c.fillStyle = ink
      c.font = 'bold 88px "Noto Serif CJK TC", "KaiTi", serif'
      c.strokeText(title, x + 160, 56)
      c.fillText(title, x + 160, 56)
      c.font = 'bold 34px "Noto Sans CJK TC", sans-serif'
      c.strokeText(line, x + 160, 382)
      c.fillText(line, x + 160, 382)
      c.fillStyle = '#2a211c'
      c.font = '20px Georgia, serif'
      c.fillText('HK$6  1987', x + 262, 112)
    })
    map.needsUpdate = true
  })
  return new T.MeshLambertMaterial({ map })
}

export function magazines(g: T.Group, x: number) {
  const covers = magazineCovers()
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
      // The top one of each pile lies cover up, its head toward the wall.
      const top = i === count-1
      if (top) for(let j=0;j<p.count;j++) {
        const u = p.getZ(j)/width+.5, v = p.getX(j)/.269+.5
        if (normal.getY(j)>.5) uv.setXY(j,(k%3+1-Math.min(1,Math.max(0,u)))/3,1-Math.min(1,Math.max(0,v)))
        else uv.setXY(j,(k%3+.01)/3,.5)
      }
      const item = new T.Mesh(geo,top ? covers : paper)
      item.position.set(x-.014+r()*.035,y+thick/2,z+(r()-.5)*.051)
      item.rotation.y = (r()-.5)*.19
      g.add(item)
      y += thick
    }
  })
  const said = sections(g)
  foldedTowels(g,x)
  said('shop-folded-towels')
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
