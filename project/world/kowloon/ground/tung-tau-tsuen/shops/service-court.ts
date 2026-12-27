import { about } from '../../../../../../engine/tag'
import * as T from 'three'
import { artWash } from '../../../../../materials/art-wash'
import { box, rod, wire, random } from '../../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
import { riserWet, sillThings, yardThings } from './court-details'
import { road } from './plan'
import { decal } from './roadwork'
import { canvasMap } from '../../../../../materials/surfaces'

// Scenery behind the shops, in road coordinates.
export function serviceCourt(g:T.Group) {
  const r = random(650)
  const iron=aged('#635e54'), tin=aged('#79827c')
  const cement=wallFinish('exterior',39,'#aea493',.78)
  const tar=wallFinish('cement',51,'#676359')
  const west=road.west-.18
  // Own copies for the court, weathered with painted rust, cracks and runs (materials/art-wash.ts).
  const own=(source:T.Material)=>{ const made=source.clone(); made.onBeforeCompile=source.onBeforeCompile; made.customProgramCacheKey=source.customProgramCacheKey; return made }
  const yard=own(tar), sheds=own(cement), rusted=own(iron), patched=own(tin)
  artWash(yard,{name:'wcfloor',tile:3.2,mean:[.484,.484,.474],amount:1})
  artWash(sheds,{name:'courtstain',tile:[5,7],mean:[.416,.413,.377],amount:.42,grey:true})
  for(const metal of [rusted,patched]) artWash(metal,{name:'rustiron',tile:1.3,mean:[0.427, 0.169, 0.079],amount:.5,grey:true,paint:.16})
  const junk=['#8a7b58','#5c6a62','#8d5238','#a7a290'].map(color=>{ const made=new T.MeshStandardMaterial({color,roughness:.82}); artWash(made,{name:'rustiron',tile:.7,mean:[0.427, 0.169, 0.079],amount:.6,grey:true}); return made })
  about(g, 'road-court-floor', () => { box(g,[-23.4,-.072,13.19],[12.36,.111,26.38],yard)
  for (const x of [-27.86,-19.24])
    box(g,[x,.027,12.58],[1.21,.082,25.16],cement)
  courtFloor(g,iron,cement); yardThings(g) })
  about(g, 'road-court-side-windows', () => { const q=random(1409); for(const z of [1.58,4.67]) {
    rod(g,[west-.09,0,z+1.24],[west-.09,17.38,z+1.24],.066,iron)
    for(let y=.9;y<17;y+=2.72) box(g,[west-.05,y,z+1.24],[.1,.07,.2],iron)
    // The same casements as the back wall, turned to face the court.
    const face=new T.Group()
    face.position.set(west-.07,0,z)
    face.rotation.y=-Math.PI/2
    g.add(face)
    for(let j=0;j<6;j++) {
      const y=1.71+j*2.72
      box(face,[0,y,-.02],[2.15,1.48,.1],'#222624')
      backWindow(face,0,y,.035,r,q,tin,iron,cement)
    }
  } })
  about(g, 'road-court-back-windows', () => { const q=random(1131); for (let i=0;i<5;i++) {
    const x=-15.61+i*3.214, z=5.72-i*.13
    const levels=[4,5,4,4,4][i]
    for(let k=1;k<=levels;k++) {
      const y=k*2.72+1.5
      box(g,[x,y,z],[2.15,1.48,.14],'#222624')
      backWindow(g,x,y,z+.07,r,q,tin,iron,cement)
    }
    rod(g,[x-1.36,.01,z+.08],[x-1.36,levels*2.72+2.56,z+.08],.071,iron)
    for(let k=1;k<=levels;k++) box(g,[x-1.36,k*2.72,z+.05],[.22,.07,.14],iron)
  } })
  about(g, 'road-court-sheds', () => { for(const [x,z,w,d,h] of [[-28.88,7,1.49,12,3.32],[-26.85,17,4.1,7.23,6.63],
    [-17.54,12.02,6.13,9,7.14],[-16.31,21.09,9.31,8.9,11.24],[-24.2,23.85,6.22,4.15,5.57]]) {
    box(g,[x,h/2,z],[w,h,d],sheds)
    const cover=box(g,[x,h+.03,z],[w+.21,.052,d+.21],r()<.48?patched:rusted)
    cover.rotation.x=.038
    for(let j=0;j<w/.21;j++)
      box(g,[x-w/2+.08+j*.21,h+.063,z],[.027,.04,d+.18],iron).rotation.x=.038
    for(let k=0;k<Math.floor(w/2);k++)
      box(g,[x-w/2+1+k*2,h-1.32,z+d/2],[1.46,1.3,.08],'#242826')
    shedFittings(g,x,z,w,d,h,rusted,patched,sheds,junk)
  } })
  about(g, 'road-court-pipes', () => { for(const z of [3,11,18]) courtRiser(g,z,rusted,patched); for(const z of [3,11,18]) riserWet(g,z) })
}

// One kitchen or bedroom window on the court: timber casements, then whatever the household added.
function backWindow(g:T.Group,x:number,y:number,z:number,r:()=>number,q:()=>number,tin:T.Material,iron:T.Material,cement:T.Material) {
  const frame=['#7d8a74','#9a8a6a','#5f7470','#8c6a50'][Math.floor(q()*4)]
  const curtain=['#8a5a4a','#6d7a86','#a89870','#77806a']
  for(let j=-1;j<2;j++) {
    const xx=x+.69*j, pane=r()<.23?'#795e42':'#39403b'
    // One casement in five stands open on the dark room behind.
    const open=q()<.2
    const leaf=new T.Group()
    leaf.position.set(xx-.325,y,z+.025)
    leaf.rotation.y=open?-.75:0
    g.add(leaf)
    box(leaf,[.325,0,0],[.6,1.34,.012],pane)
    for(const sx of [.025,.625]) box(leaf,[sx,0,.012],[.05,1.414,.035],frame)
    for(const sy of [-.675,-.22,.23,.675]) box(leaf,[.325,sy,.012],[.63,.05,.029],frame)
    box(leaf,[.325,0,.009],[.028,1.32,.017],frame)
    if(!open && q()<.4) box(g,[xx+(q()-.5)*.2,y+.1,z+.033],[.22+q()*.2,.95,.006],curtain[Math.floor(q()*4)])
  }
  box(g,[x,y+.755,z+.045],[2.27,.075,.13],cement)
  for(const s of [-1,1]) box(g,[x+s*1.105,y,z+.035],[.07,1.5,.1],cement)
  box(g,[x,y-.77,z+.04],[2.29,.083,.38],cement)
  sillThings(g,x,y,z)
  // Damp streaks fall from both ends of the sill.
  for(const s of [-1,1]) box(g,[x+s*(.95+q()*.1),y-1.05-q()*.2,z-.066],[.06+q()*.07,.55+q()*.4,.004],'#34352e')
  const pick=q()
  if(pick<.3) {
    for(let bar=-1.05;bar<=1.06;bar+=.15) rod(g,[x+bar,y-.73,z+.2],[x+bar,y+.62,z+.2],.009,iron,6)
    for(const sy of [-.73,-.1,.62]) {
      rod(g,[x-1.07,y+sy,z+.2],[x+1.07,y+sy,z+.2],.014,iron,6)
      for(const s of [-1,1]) rod(g,[x+s*1.07,y+sy,z],[x+s*1.07,y+sy,z+.2],.012,iron,6)
    }
  } else if(pick<.55) {
    const at=x+(q()<.5?-.62:.62)
    box(g,[at,y-.5,z+.21],[.66,.41,.34],'#9d9b8c')
    for(let n=0;n<6;n++) box(g,[at-.08,y-.64+n*.056,z+.383],[.42,.018,.008],'#3f413a')
    for(const s of [-1,1]) rod(g,[at+s*.27,y-.72,z+.02],[at+s*.27,y-.72,z+.36],.012,iron,6)
  } else if(pick<.8) {
    rod(g,[x-1,y-.42,z+.34],[x+1,y-.42,z+.34],.012,'#a89466',6)
    for(const s of [-1,1]) rod(g,[x+s*.96,y-.42,z],[x+s*.96,y-.42,z+.34],.012,iron,6)
    for(let n=0;n<4;n++) {
      const h=.3+q()*.38
      const cloth=box(g,[x-.7+n*.46+q()*.1,y-.43-h/2,z+.34],[.22+q()*.14,h,.012],['#d9d5c4','#a8392c','#35507a','#c9a54a','#6f8a80'][Math.floor(q()*5)])
      cloth.rotation.z=(q()-.5)*.12
    }
  }
  if(q()<.35) box(g,[x,y+.86,z+.2],[2.36,.035,.5],tin).rotation.x=.3
}

// A back court underfoot: a grated gutter, broken slab joints, standing water, moss at the walls and rubbish.
function courtFloor(g:T.Group,iron:T.Material,cement:T.Material) {
  const q=random(2203), top=-.0165
  const blot=(tones:string[],n:number,spread:number)=>canvasMap(256,256,c=>{
    for(let i=0;i<n;i++) {
      const a=q()*6.28, d=q()*spread, x=128+Math.cos(a)*d, y=128+Math.sin(a)*d, s=4+q()*q()*40
      const fade=c.createRadialGradient(x,y,0,x,y,s)
      const tone=tones[Math.floor(q()*tones.length)]
      fade.addColorStop(0,tone+'78')
      fade.addColorStop(.7,tone+'40')
      fade.addColorStop(1,tone+'00')
      c.fillStyle=fade
      c.fillRect(x-s,y-s,s*2,s*2)
    }
  })
  const water=blot(['#080a0b','#1b2426'],70,66), moss=blot(['#2f3d1c','#45502a','#1f2613'],120,100), dirt=blot(['#15100a','#4a3c26'],90,100)
  const gutter=-21.6
  box(g,[gutter,top+.004,13],[.34,.008,25.2],'#171712')
  for(let z=.6;z<25.6;z+=.085) box(g,[gutter,top+.012,z],[.33,.008,.028],iron)
  for(const s of [-1,1]) box(g,[gutter+s*.21,top+.012,13],[.08,.024,25.2],cement)
  for(let z=2;z<26;z+=2.4) for(const [x,w] of [[-24.6,5.3],[-20.6,1.5]])
    box(g,[x,top+.001,z+(q()-.5)*.3],[w,.002,.022],'#24221d')
  for(let i=0;i<26;i++) {
    const x=-27+q()*7, z=1+q()*24
    decal(g,i%3?dirt:water,x,top+.004+i*.00012,z,1+q()*2,.8+q()*1.6,q()*3)
  }
  for(let z=1;z<25;z+=1.7) for(const x of [-27.1,-20]) decal(g,moss,x+(q()-.5)*.2,top+.008+q()*.002,z,.7,1.6,q()*.4)
  // Broken brick, tile and paper swept into the corners.
  for(let i=0;i<150;i++) {
    const x=(i%2?-27:-20.1)+(q()-.5)*.7, z=1+q()*24
    const bit=box(g,[x,top+.02,z],[.04+q()*.15,.015+q()*.04,.03+q()*.09],['#8a4a32','#77756a','#b8b09a','#54483a'][Math.floor(q()*4)])
    bit.rotation.y=q()*3
  }
}

// A rusty water riser with its joints, clips and tap, and the cable bundle it shares a bracket with.
function courtRiser(g:T.Group,z:number,iron:T.Material,tin:T.Material) {
  const x=-27.61
  rod(g,[x,.03,z],[x,7.31,z],.072,iron,14)
  for(let y=.35;y<7.3;y+=1.72) {
    rod(g,[x,y-.075,z],[x,y+.075,z],.093,iron,14)
    for(const d of [-.064,.064]) rod(g,[x,y+d-.009,z],[x,y+d+.009,z],.102,tin,14)
  }
  for(let y=1.1;y<7;y+=1.45) {
    rod(g,[x,y-.022,z],[x,y+.022,z],.082,tin,14)
    // Each clip also holds the thin supply pipe off the riser.
    box(g,[x-.012,y,z-.095],[.028,.03,.19],iron)
  }
  // The riser stands clear of the walls on a bolted foot.
  box(g,[x,.008,z-.08],[.3,.05,.42],iron)
  // A branch with a stop tap, and a thinner supply beside the riser.
  wire(g,[[x,1.55,z],[x+.12,1.55,z+.04],[x+.16,1.55,z+.3],[x+.16,1.4,z+.62],[x+.16,.04,z+.66]],.031,iron)
  rod(g,[x+.16,1.55,z+.34],[x+.16,1.69,z+.34],.014,tin,8)
  const wheel=new T.Mesh(new T.TorusGeometry(.065,.012,6,18),iron)
  wheel.rotation.x=Math.PI/2
  wheel.position.set(x+.16,1.69,z+.34)
  g.add(wheel)
  rod(g,[x-.02,.03,z-.19],[x-.02,6.9,z-.19],.028,tin,8)
  // A crossarm with white insulators carries the cables away, each hanging at its own slack.
  box(g,[x,7.22,z],[.07,.055,.66],iron)
  for(const [n,d] of [-.26,-.11,.11,.26].entries()) {
    rod(g,[x,7.23,z+d],[x,7.33,z+d],.026,'#d8d4c4',10)
    rod(g,[x,7.27,z+d],[x,7.29,z+d],.034,'#d8d4c4',10)
    const slack=.22+n*.13+(z%5)*.04
    wire(g,[[x,7.29,z+d],[-25.3,6.6-slack*.7,z+.3+d],[-23,6.34-slack,z+.47+d],[-20,6.6-slack*.6,z+.7+d],[-16.95,7.51-n*.09,z+.92+d]],.013)
  }
}

// What a lived-in outbuilding carries: doors, barred windows, a coping, downpipes, a water tank and roof junk.
function shedFittings(g:T.Group,x:number,z:number,w:number,d:number,h:number,iron:T.Material,tin:T.Material,cement:T.Material,junk:T.Material[]) {
  const q=random(Math.round(w*71+d*13+h*7))
  const wood=['#5d6f62','#6e4c34','#4f6470','#7a3f30']
  // Work in the frame of one face at a time: u runs along it, out stands off it.
  for(const [nx,nz,span,half] of [[-1,0,d,w/2],[1,0,d,w/2],[0,-1,w,d/2]] as const) {
    const face=new T.Group()
    face.position.set(x+nx*half,0,z+nz*half)
    face.rotation.y=Math.atan2(nx,nz)
    g.add(face)
    const door=(q()-.5)*Math.max(0,span-1.6)
    box(face,[door,1.02,.012],[1.02,2.12,.024],'#262520')
    box(face,[door,1,.034],[.88,1.98,.028],wood[Math.floor(q()*4)])
    for(const v of [.45,1.45]) box(face,[door,v,.052],[.68,.72,.012],wood[Math.floor(q()*4)])
    box(face,[door+.33,1.02,.072],[.035,.15,.035],'#b39a5a')
    box(face,[door,2.14,.09],[1.3,.07,.22],cement)
    for(let y=1.55;y+.6<h;y+=2.3) for(let u=-span/2+.85;u<=span/2-.8;u+=1.85) {
      if(y<2.4 && Math.abs(u-door)<1.15) continue
      if(q()<.2) continue
      box(face,[u,y,.012],[1.02,.92,.024],'#1f2524')
      for(const s of [-1,0,1]) box(face,[u+s*.47,y,.038],[.055,.9,.026],wood[0])
      for(const s of [-1,0,1]) box(face,[u,y+s*.445,.044],[1.02,.045,.034],wood[0])
      for(let b=-.4;b<.45;b+=.13) rod(face,[u+b,y-.46,.11],[u+b,y+.46,.11],.009,iron,6)
      for(const s of [-.42,.42]) rod(face,[u-.5,y+s,.11],[u+.5,y+s,.11],.012,iron,6)
      for(const s of [-.48,.48]) for(const t of [-.42,.42]) rod(face,[u+s,y+t,0],[u+s,y+t,.11],.01,iron,6)
      box(face,[u,y-.52,.07],[1.16,.07,.14],cement)
      box(face,[u,y+.6,.19],[1.24,.028,.42],tin).rotation.x=.34
      box(face,[u+(q()-.5)*.4,y-.95,.004],[.1+q()*.14,.7,.006],'#4c4a40')
    }
    const pipe=span/2-.16
    rod(face,[pipe,.05,.075],[pipe,h,.075],.045,iron,10)
    for(let y=.6;y<h;y+=1.3) box(face,[pipe,y,.035],[.14,.045,.07],iron)
    // A painted damp course along the foot.
    for(let u=-span/2+.3;u<span/2-.3;u+=.6) {
      const high=.18+q()*.3
      if(Math.abs(u-door)>.82) box(face,[u,high/2,.006],[.57,high,.008],'#57554a')
    }
  }
  // An old tyre and a flattened carton weigh the roof down.
  const tyre=new T.Mesh(new T.TorusGeometry(.24,.07,8,20),new T.MeshLambertMaterial({color:'#1d1c1a'}))
  tyre.rotation.x=Math.PI/2
  tyre.position.set(x-w*.22,h+.15,z+d*.3)
  g.add(tyre)
  box(g,[x+w*.18,h+.1,z-d*.32],[Math.min(.9,w*.5),.04,.7],'#9a7a4c').rotation.y=.4
  // Coping bricks, a galvanised tank on bearers and a few things put up out of the way.
  for(const s of [-1,1]) {
    box(g,[x+s*(w/2-.07),h+.16,z],[.14,.2,d-.28],cement)
    box(g,[x,h+.16,z+s*(d/2-.07)],[w,.2,.14],cement)
  }
  const tx=x+(q()-.5)*(w-1.1)*.5, tz=z+(q()-.5)*d*.5, big=Math.min(.52,w*.3)
  for(const s of [-.3,.3]) box(g,[tx+s,h+.2,tz],[.1,.26,big*2],iron)
  rod(g,[tx,h+.33,tz],[tx,h+1.29,tz],big,tin,20)
  for(const y of [.45,.8,1.17]) rod(g,[tx,h+y,tz],[tx,h+y+.035,tz],big+.012,iron,20)
  rod(g,[tx,h+1.29,tz],[tx,h+1.34,tz],big*.45,iron,14)
  wire(g,[[tx+big,h+.5,tz],[tx+big+.25,h+.3,tz],[x+w/2+.08,h+.25,tz+.1],[x+w/2+.08,.1,tz+.1]],.022,iron)
  for(let i=0;i<9;i++) {
    const px=x+(q()-.5)*(w-.6), pz=z+(q()-.5)*(d-.6)
    if(Math.hypot(px-tx,pz-tz)<big+.35) continue
    const tall=.08+q()*.3
    box(g,[px,h+.08+tall/2,pz],[.15+q()*.45,tall,.12+q()*.4],junk[i%4]).rotation.y=q()*3
  }
}
