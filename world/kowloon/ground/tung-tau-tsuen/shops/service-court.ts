import { about } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod, wire, random } from '../../../../../engine/objects'
import { wallFinish } from '../../../../../materials/wall-finish'
import { aged } from '../../../../../materials/oxidation'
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
  about(g, 'road-court-floor', () => { box(g,[-23.4,-.072,13.19],[12.36,.111,26.38],tar)
  for (const x of [-27.86,-19.24])
    box(g,[x,.027,12.58],[1.21,.082,25.16],cement)
  courtFloor(g,iron,cement) })
  about(g, 'road-court-side-windows', () => { for(const z of [1.58,4.67]) {
    rod(g,[west-.09,0,z+1.24],[west-.09,17.38,z+1.24],.066,iron)
    for(let j=0;j<6;j++) {
      const y=1.71+j*2.72
      box(g,[west-.036,y,z],[.095,1.53,1.94],'#252825')
      for (let k=0;k<3;k++)
        box(g,[west-.096,y,z+(k-1)*.6],[.038,1.39,.55],r()<.18?'#977651':'#414943')
      box(g,[west-.111,y-.78,z],[.34,.099,2.06],cement)
      if (r()<.42) box(g,[west-.2,y+.79,z],[.72,.055,2.1],tin).rotation.z=.11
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
    box(g,[x,h/2,z],[w,h,d],cement)
    const cover=box(g,[x,h+.03,z],[w+.21,.052,d+.21],r()<.48?tin:iron)
    cover.rotation.x=.038
    for(let j=0;j<w/.21;j++)
      box(g,[x-w/2+.08+j*.21,h+.063,z],[.027,.04,d+.18],iron).rotation.x=.038
    for(let k=0;k<Math.floor(w/2);k++)
      box(g,[x-w/2+1+k*2,h-1.32,z+d/2],[1.46,1.3,.08],'#242826')
  } })
  about(g, 'road-court-pipes', () => { for(const z of [3,11,18]) courtRiser(g,z,iron,tin) })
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
