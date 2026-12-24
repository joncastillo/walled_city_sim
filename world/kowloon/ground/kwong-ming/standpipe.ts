import { bibCock, crossHead } from '../../../../components/plumbing/bib-tap'
import { shadeLift } from '../../../../components/architecture/self-light'
import { dampStone } from './stone-damp'
import { tag } from '../../../../engine/tag'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { hoseSleeve } from '../../../../components/plumbing/hose-sleeve'
import { standpipeWear } from './wall-wear'
import { runningWater } from './running-water'
import { waterCan } from '../../../../components/household/water-can'
import * as T from 'three'
import { standpipePost } from './standpipe-post'
import { rubble } from '../../../../components/props/worn-stone'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

function warning() {
  const canvas = document.createElement('canvas')
  canvas.width = 560
  canvas.height = 860
  const c = canvas.getContext('2d')!
  c.fillStyle = '#741208'
  c.strokeStyle = '#741208'
  c.lineWidth = 3
  const brush = random(272)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  // Read from the right: the warning, then the department that signs it.
  const columns = [['此井水', 470, 130, 118], ['不適宜', 335, 130, 118], ['飲用', 200, 130, 118], ['市政總署', 70, 300, 82]] as const
  for (const [text, x, top, size] of columns) {
    c.font = size + 'px "KaiTi", "DFKai-SB", "Noto Serif TC", serif'
    // Painted by hand: each character a little off its column, swollen where the brush was loaded.
    for (const [i, char] of [...text].entries()) {
      const at = x + (brush() - .5) * 14, down = top + i * size * 1.12 + (brush() - .5) * 12
      c.globalAlpha = .7 + brush() * .3
      c.strokeText(char, at, down)
      c.fillText(char, at + (brush() - .5) * 4, down + (brush() - .5) * 4)
    }
  }
  c.globalAlpha = 1
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 2600; i++) c.fillRect(brush() * 560, brush() * 860, 1 + brush() * 3, 1 + brush() * 7)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

function ochre() {
  return canvasMap(256, 600, c => {
    const r = random(271)
    for (let i = 0; i < 420; i++) {
      const x = 128 + (r() - .5) * 190, y = 300 + (r() - .5) * 500, s = 14 + r() * 46, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 4 ? 'rgba(154,98,30,.3)' : 'rgba(74,44,16,.24)'); g.addColorStop(1, 'rgba(150,104,40,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 3 ? 'rgba(52,30,10,.3)' : 'rgba(220,180,100,.25)'; c.fillRect(30 + r() * 196, 30 + r() * 540, 1 + r() * 3, 1 + r() * r() * 12) }
  })
}

function raggedPatch(width: number, height: number, seed: number) {
  const r = random(seed), points: T.Vector2[] = []
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (let side = 0; side < 4; side++) {
    const [ax, ay] = corners[side], [bx, by] = corners[(side + 1) % 4]
    const steps = side % 2 ? 22 : 11
    for (let i = 0; i < steps; i++) {
      const t = i / steps, inset = .016 * r() + (r() > .93 ? .025 : 0)
      points.push(new T.Vector2((ax + (bx - ax) * t) * (width / 2 - inset), (ay + (by - ay) * t) * (height / 2 - inset)))
    }
  }
  return new T.ExtrudeGeometry(new T.Shape(points), { depth: .005, bevelEnabled: true,
    bevelThickness: .0025, bevelSize: .004, bevelOffset: -.004, bevelSegments: 2 })
}

// Scuffed blue plastic, pale where it has been knocked and dirty round the foot.
function blueEnamel() {
  return canvasMap(256, 128, c => {
    const r = random(262)
    c.fillStyle = '#3d7398'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 3 ? 'rgba(14,22,28,.22)' : 'rgba(196,214,220,.2)'; c.fillRect(r() * 256, r() * 128, 1 + r() * 5, 1 + r() * r() * 22) }
    const low = c.createLinearGradient(0, 70, 0, 128); low.addColorStop(0, 'rgba(40,30,18,0)'); low.addColorStop(1, 'rgba(40,30,18,.7)')
    c.fillStyle = low; c.fillRect(0, 70, 256, 58)
  })
}

// Two leaves in an angle-iron frame: a meeting stile, hinges, rivets, a drawn bolt and a padlock.
function gateFittings(g: T.Group, gate: T.Material) {
  const frame = aged('#4a3b2a'), stud = aged('#8a7a62'), brass = aged('#a8863c')
  for (const x of [-1.11, .09, .16, 1.35]) box(g,[x,1.243,.67],[.05,2.102,.036],frame)
  for (const y of [.2,.86,1.62,2.285]) for (const [a,b] of [[-1.11,.09],[.16,1.35]]) {
    box(g,[(a+b)/2,y,.664],[b-a,.062,.022],frame)
    for (let x=a+.06;x<b-.02;x+=.13) rod(g,[x,y,.654],[x,y,.641],.011,stud,8)
  }
  for (const x of [-1.115,1.355]) for (const y of [.42,1.24,2.06]) {
    rod(g,[x,y-.07,.645],[x,y+.07,.645],.019,frame,10)
    box(g,[x+(x<0?.07:-.07),y,.648],[.13,.05,.008],stud)
  }
  rod(g,[-.16,1.2,.63],[.36,1.2,.63],.013,stud,10)
  for (const x of [-.1,.06,.3]) box(g,[x,1.2,.64],[.032,.06,.035],frame)
  rod(g,[.3,1.2,.63],[.3,1.265,.62],.009,stud,8)
  const shackle = new T.Mesh(new T.TorusGeometry(.028,.007,6,14,Math.PI),stud)
  shackle.position.set(.37,1.172,.625)
  g.add(shackle)
  box(g,[.37,1.132,.625],[.082,.074,.03],brass)
  rod(g,[.37,1.122,.608],[.37,1.122,.613],.008,gate,8)
}

export function standpipe(shell: T.Group, z: number, scene:T.Scene) {
  const g = new T.Group()
  g.position.z = z
  shell.add(g)
  const wall = wallFinish('cement', 87, '#ada693', 1.16)
  const back=box(g,[0,1.59,.99],[4.14,3.18,.2],wall)
  box(g,[0,-.063,.45],[4.14,.126,.9],wall)
  const sides=[-1,1].map(side => box(g,[side*2.008,1.59,.46],[.126,3.175,.884],wall))
  box(g,[0,3.088,.445],[3.89,.18,.89],wall)
  for (const part of g.children) tag(part, 'lane-standpipe-wall')
  standpipeWear(back,sides)
  for (const part of g.children) if (part instanceof T.Mesh) shadeLift(part, .08)
  // P26: the Urban Services warning in red on the plaster beside the taps.
  const notice = new T.Mesh(new T.PlaneGeometry(.5,.77), new T.MeshStandardMaterial({ map: warning(), transparent: true, depthWrite: true, alphaTest: .1, roughness: .9 }))
  notice.position.set(1.665,1.7,.875)
  notice.rotation.y = Math.PI
  g.add(tag(notice, 'lane-sign-well-water'))
  // P27: smoke and damp have turned the plaster round the warning ochre.
  const stain = new T.Mesh(new T.PlaneGeometry(.52,1.06), new T.MeshStandardMaterial({ map: ochre(), transparent: true, depthWrite: false, roughness: .95 }))
  stain.position.set(1.665,1.66,.876)
  stain.rotation.y = Math.PI
  g.add(tag(stain, 'lane-sign-well-water'))
  // The warning sits on a proud coat of lime render, ragged where the old coat broke away.
  const render = new T.Mesh(raggedPatch(.53, 1.14, 274), wallFinish('plaster', 89, '#c49b58', 1.25))
  render.position.set(1.668,1.66,.884)
  render.rotation.y = Math.PI
  g.add(tag(render, 'lane-sign-well-water'))
  const gateFrom = g.children.length
  const gate=aged('#544c38')
  box(g,[.12,1.176,.836],[2.47,2.352,.09],'#292820')
  for(let i=0;i<23;i++){
    const strip=box(g,[-1.06+.108*i,1.181,.751],[.115,2.349,.033],gate)
    strip.rotation.y=.41
  }
  for(const y of [.167,2.32]) box(g,[.123,y,.689],[2.54,.053,.065],gate)
  box(g,[.13,.04,.53],[2.59,.08,.325],wall)
  gateFittings(g,gate)
  for (const part of g.children.slice(gateFrom)) tag(part, 'lane-standpipe-gate')
  const iron = aged('#8e8774')
  const cement = wallFinish('cement', 91, '#b7afa0',1.4)
  // P26: a squared pale block with rounded shoulders stands between the taps.
  g.add(tag(standpipePost(-.257), 'lane-standpipe-post'))
  const taps = g.children.length
  const galv = new T.MeshStandardMaterial({ color: '#6e7068', metalness: .6, roughness: .55 })
  rod(g,[-.98,.765,-.26],[.99,.765,-.26],.028,iron,16)
  for (const x of [-.96,.98]) rod(g,[x,0,-.26],[x,.765,-.26],.024,iron)
  const rng = random(33)
  for (const [i,x] of [-.84,-.52,.35,.66,.89].entries()) {
    rod(g,[x,.765,-.26],[x,.765,-.31],.019,iron)
    bibCock(g,[x,.765,-.36])
    if (i === 1) runningWater(scene,new T.Vector3(x,.854,z-.36),new T.Vector3(x,.68,z-.43),0,true)
    else {
      // A cast cross head on the spindle, turned a different way on each tap.
      const head = new T.Group()
      head.position.set(x,.856,-.36)
      head.rotation.y = i * .7
      head.scale.setScalar(.82)
      crossHead(head)
      g.add(head)
    }
    // Galvanised collars at the tee and the socket that takes the cock.
    for (const [at, axis, radius] of [[[x-.04,.765,-.26],'x',.031],[[x+.04,.765,-.26],'x',.031],[[x,.765,-.285],'z',.026],[[x,.765,-.306],'z',.022]] as const) {
      const collar = new T.Mesh(new T.CylinderGeometry(radius+.003,radius+.003,.018,20),galv)
      collar.position.set(at[0],at[1],at[2])
      if (axis==='x') collar.rotation.z = Math.PI/2
      if (axis==='z') collar.rotation.x = Math.PI/2
      g.add(collar)
    }
    // A hose pushed on the nose is held by a screw clip.
    if (i !== 1) {
      const clip = new T.Mesh(new T.CylinderGeometry(.019,.019,.011,24,1,true),galv)
      clip.position.set(x,.69,-.43)
      g.add(clip)
      box(g,[x+.021,.69,-.43],[.009,.012,.011],galv)
    }
    if (i !== 1) for (const part of hose(g,[[x,.69,-.43],[x,.105,-.423],[x+.12,.036,-.31],
      [-1.06-i*.08,.06,-.19],[-1.22-i*.08,1.8,-.133],[-1.27,2.85,-1.13]],.015,'#4d6458',{ joint: .12 })) tag(part, 'lane-hoses')
  }
  // A rag knotted round the rail, its tail hanging.
  const rag = new T.MeshStandardMaterial({ color: '#a29a84', roughness: 1, side: T.DoubleSide })
  const knot = new T.Mesh(new T.TorusKnotGeometry(.027,.014,40,6,2,3),rag)
  knot.position.set(.5,.765,-.26)
  knot.rotation.y = Math.PI/2
  g.add(knot)
  const tail = new T.PlaneGeometry(.11,.2,8,10), at = tail.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = .1 - at.getY(i)
    at.setXYZ(i, u*(.45+v*3.4), at.getY(i)-Math.abs(u)*.3*v*4, Math.sin(u*90+v*9)*.012*v*5)
  }
  tail.computeVertexNormals()
  const hang = new T.Mesh(tail,rag)
  hang.position.set(.51,.65,-.296)
  g.add(hang)
  for (const part of g.children.slice(taps)) tag(part, 'tap')
  const sleeve = g.children.length
  // Hoses pass through their own sleeve, separate from the overhead pipes.
  hoseSleeve(g,[-1.27,3.17,-1.13])
  for (const part of g.children.slice(sleeve)) tag(part, 'lane-hose-sleeve')
  const loops = g.children.length
  const colors = ['#374b46','#925042','#a59872','#405c64','#343432']
  for (let i=0;i<15;i++) {
    const x = -.87 - rng()*.73
    const bottom = .04 + rng()**2*1.19
    const depth = -.06 - rng()*.21
    hose(g,[[x,3.18,depth],[x-.06,bottom+.21,depth],[x-.21,bottom,depth],
      [x-.34,bottom+.2,depth],[x-.23,2.18+rng()*.52,depth],
      [x*.4,2.57+rng()*.38,-.75],[-1.27,2.85,-1.13]],.009+.008*rng(),colors[i%5],{ joint: i%4===1 ? .2 : 0 })
  }
  // A batten holds the curtain of hose off the floor, each run lashed to it with wire and rag.
  rod(g,[-1.86,2.12,-.3],[-.95,2.16,-.3],.018,'#5a4632',8)
  for (let i=0;i<9;i++) {
    const x=-1.8+i*.098+(i%3)*.012
    const tie=new T.Mesh(new T.TorusGeometry(.026,.006,6,16),new T.MeshStandardMaterial({color:['#a29a84','#8a3a2a','#6a6a62'][i%3],roughness:.9}))
    tie.position.set(x,2.125+i*.004,-.295)
    tie.rotation.y=Math.PI/2
    g.add(tie)
    wire(g,[[x,2.1,-.29],[x+.012,2.04,-.285],[x-.004,1.98,-.29]],.004,'#8d8772')
  }
  for (const part of g.children.slice(loops)) tag(part, 'lane-hoses')
  // Rag and wire wound round the hose mouth at the sleeve.
  for (let k=0;k<5;k++) {
    const lash=new T.Mesh(new T.TorusGeometry(.078+(k%2)*.008,.011,6,22),new T.MeshStandardMaterial({color:k%2?'#8d8264':'#a29a84',roughness:1}))
    lash.position.set(-1.27,2.9+k*.022,-1.13)
    lash.rotation.x=Math.PI/2+(k-2)*.08
    g.add(tag(lash,'lane-hose-sleeve'))
  }
  for (const [i,id] of ['A','B','C'].entries()) {
    const can = waterCan(['#99382a','#847348','#3d736c'][i])
    can.name = 'can-'+id
    can.position.set(1.78-i*.3,0,z-.6)
    scene.add(tag(can, 'can'))
  }
  const stones = g.children.length
  for(let i=0;i<8;i++){
    const x=-1.72+rng()*.61
    const radius=.052+.08*rng(), stone=rubble(radius,i+1)
    stone.position.set(x,stone.userData.sink,rng()*.33-.18)
    stone.rotation.set((rng()-.5)*.3,rng()*6,(rng()-.5)*.3)
    g.add(stone)
    // Three have rolled clear of the hoses, out where the splash reaches them.
    if(i%3===0) stone.position.set(-1.72+i*.07,stone.userData.sink,-.34-i*.025)
    dampStone(g,stone,radius,i+1)
    // Chips broken off lie round each lump.
    for(let k=0;k<3;k++){
      const chip=rubble(.012+.014*((i+k)%3)/2,i*5+k+20)
      chip.position.set(stone.position.x+(k-1)*radius*1.1,chip.userData.sink,stone.position.z+(k%2?1:-1)*radius)
      chip.rotation.y=i+k*2
      g.add(chip)
    }
  }
  for (const part of g.children.slice(stones)) tag(part, 'lane-stones')
  // P26: a curtain of hoses and flex falls behind the taps and lies looped about the floor, with a bucket among them.
  const curtain = g.children.length
  const jackets = ['#2a2724','#35302b','#24211e','#6d5a3e','#8a7556','#7c2a26','#2f3d38','#a8233a']
  const flex = random(261)
  for (let i=0;i<46;i++) {
    const x = -.5 - flex()*.62, depth = .08 + flex()*.55, foot = -.3 - flex()*.9, sway = (flex()-.5)*.3
    const radius = .006 + flex()**2*.016, colour = jackets[Math.floor(flex()*flex()*8)]
    hose(g,[[x+(flex()-.5)*.25,3.15,depth],[x+sway,2.1+flex()*.3,depth-.04],[x-sway*.7,1.15+flex()*.3,depth-.1],
      [x+sway*.4,.42+flex()*.25,depth+foot*.25],[x+(flex()-.5)*.35,radius+.012,depth+foot*.5],[x+(flex()-.5)*.6,radius+.006,foot*.55]],radius,colour,
      { joint: i%7===3 ? .66 : 0 })
  }
  for (let i=0;i<9;i++) {
    const x = -.62 + (flex()-.5)*.5, z0 = -.12 + (flex()-.5)*.3, round = .12 + flex()*.16, lift = .012 + flex()*.05
    hose(g,[0,1,2,3,4,5,6,7,8].map(k => [x+Math.cos(k*.83+i)*round,lift+Math.sin(k*1.7)*.008,z0+Math.sin(k*.83+i)*round*.6] as [number,number,number]),.009+flex()*.008,jackets[i%5])
  }
  for (const part of g.children.slice(curtain)) tag(part, 'lane-hoses')
  for (const path of [[[.62,.5,-.24],[.5,.1,-.38],[.16,.028,-.52],[-.2,.028,-.6],[-.52,.028,-.44],[-.9,.028,-.62]],
    [[.98,.7,-.3],[1.02,.2,-.42],[.8,.028,-.6],[.4,.028,-.72],[.1,.028,-.64],[-.3,.028,-.8]],
    [[-.36,.68,-.43],[-.3,.2,-.5],[-.42,.028,-.66],[-.8,.028,-.56],[-1.2,.028,-.7]]] as [number,number,number][][])
    for (const part of hose(g,path,.022,'#26231f',{ joint: .45 })) tag(part, 'lane-hoses')
  const enamelled = new T.MeshStandardMaterial({ map: blueEnamel(), roughness: .45, side: T.DoubleSide })
  const bucket = new T.Mesh(new T.CylinderGeometry(.13,.105,.21,24,1,true), enamelled)
  bucket.position.set(-.6,.105,-.5)
  const foot = new T.Mesh(new T.CircleGeometry(.105,24), enamelled)
  foot.rotation.x = -Math.PI/2; foot.position.set(-.6,.008,-.5)
  const lip = new T.Mesh(new T.TorusGeometry(.13,.007,6,32), enamelled)
  lip.rotation.x = Math.PI/2; lip.position.set(-.6,.21,-.5)
  const water = new T.Mesh(new T.CircleGeometry(.122,24), new T.MeshStandardMaterial({ color: '#2c4448', transparent: true, opacity: .42, roughness: .03, depthWrite: false }))
  water.rotation.x = -Math.PI/2; water.position.set(-.6,.165,-.5)
  for (const part of [bucket,foot,lip,water]) g.add(tag(part, 'lane-standpipe-post'))
  const high = g.children.length
  for(let i=0;i<5;i++){
    const v=1.74+i*.17
    wire(g,[[-2.03,v,.517],[-1.5,v-.237,.38],[-.88,v-.123,.23],
      [.69,v+.12,.18],[1.88,v+.35,.19],[1.89,3.04,.24]],.011,colors[i])
  }
  for (const part of g.children.slice(high)) tag(part, 'wires')
}
