import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../../materials/oxidation'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { wallFinish } from '../../../../../../materials/wall-finish'
import { door, floorY, lot, stair } from '../../plan'
import { landingScreen } from './landing-screen'

// P38. A scissor gate parked at the street jamb. Keep the stacked leaves
// inside the depth of the entrance and the floor track below the sill.
export function entranceGate() {
  const g = new T.Group()
  const iron = aged('#343833'), rubbed = aged('#77583d')
  const x = lot.east+.085, start = door.from+.064, stop = door.to-.064
  const end = door.clearFrom-.012
  for (const y of [.012,2.116]) {
    box(g,[x,y,(start+stop)/2],[.063,y<1?.018:.042,stop-start],iron)
    box(g,[x+.033,y,(start+stop)/2],[.006,.009,stop-start-.012],rubbed)
  }
  for (let i=0;i<=6;i++) {
    const z=start+(end-start)*i/6
    box(g,[x,1.06,z],[.048,2.062,.011],iron)
    if (i===6) continue
    const next=start+(end-start)*(i+1)/6
    for (const y of [.16,.74,1.32]) {
      for (const sign of [-1,1]) {
        const at = x + sign*.031
        rod(g,[at,y,z],[at,y+.53,next],.0045,rubbed,5)
        rod(g,[at,y,next],[at,y+.53,z],.0045,iron,5)
        rod(g,[at,y+.265,(z+next)/2],[at+.008*sign,y+.265,(z+next)/2],.007,rubbed,6)
      }
    }
  }
  for (const z of [end,stop]) box(g,[x,1.06,z],[.062,2.065,.019],iron)
  for (const sign of [-1,1]) {
    const a=x+sign*.032,b=x+sign*.074
    wire(g,[[a,.92,end],[b,.944,end],[b,1.08,end],[a,1.104,end]],.008,rubbed)
  }
  return g
}

// A closed enclosure. The photograph shows the panels and screen but
// does not show a floor plan or the use of the space behind the grille.
function screen(g:T.Group, x:number, z:number, base:number, h:number) {
  const face = new T.Group()
  face.position.set(x,base,z)
  face.rotation.y = Math.PI/2
  g.add(face)
  const green = wallFinish('folded',38,'#596751',.78), steel=aged('#54574a')
  const top = h-.34
  for(const side of [-1,1]){
    const height = side===1 ? top*.67 : top
    box(face,[side*.226,height/2,.029],[.45,height,.042],green)
    for(const y of [.025,top*.33,top*.66,top]) box(face,[side*.226,y,.056],[.448,.021,.022],steel)
  }
  for(const u of [-.457,0,.457]) box(face,[u,h/2,.057],[.027,h,.034],steel)
  for(const y of [h-.015,top+.012]) box(face,[0,y,.056],[.94,.03,.028],steel)
  const net = canvasMap(256,256,c=>{
    c.fillStyle='#473a2c'
    c.fillRect(0,0,256,256)
    c.fillStyle='#d9b383'
    for(let i=0;i<256;i+=8) for(let j=0;j<256;j+=8) c.fillRect(i+1,j+1,6,6)
  })
  const mesh = new T.MeshStandardMaterial({map:net,emissiveMap:net,emissive:'#ffe7aa',emissiveIntensity:.72})
  box(face,[0,top+.17,.026],[.89,.31,.02],mesh)
  box(face,[.226,top*.835,.026],[.423,top*.33,.02],mesh)
  box(face,[.225,top*.505,.055],[.297,.19,.004],houseNotice()).rotation.z=.034
}

function houseNotice() {
  const paper=canvasMap(320,210,c=>{
    const r=random(38)
    c.fillStyle='#cab38c'
    c.fillRect(0,0,320,210)
    c.fillStyle='#574534'
    c.font='20px serif'
    // An inferred house notice, not a transcription.
    for(const [i,line] of ['\u901a\u544a','\u8acb\u4fdd\u6301\u6a13\u68af\u6e05\u6f54','\u52ff\u5806\u653e\u96dc\u7269','\u591a\u8b1d\u5408\u4f5c'].entries())
      c.fillText(line,32+r()*20,42+i*42)
    for(let i=0;i<2000;i++) c.fillRect(r()*320,r()*210,.65,.65)
  })
  return new T.MeshStandardMaterial({map:paper})
}

export function stairServices() {
  const g=new T.Group()
  const iron=aged('#49483d'), zinc=aged('#857d68'), pipe=aged('#aca389')
  const top=floorY(1)-.2
  // The room sits behind the existing stair cheek, clear of the street flight.
  screen(g,stair.foot,(stair.inner+stair.divide)/2,.035,2.12)
  const half=floorY(1)+(floorY(2)-floorY(1))/2
  const ceiling=floorY(2)-.2
  const pane = landingScreen(ceiling - half, houseNotice())
  pane.position.set(stair.end, half, lot.south - .55)
  g.add(pane)
  // Follow the underside of the return flight, then turn across the half landing.
  const a=stair.landing, b=stair.turn
  for (let k=0;k<7;k++) {
    const z=stair.divide+.16+k*.049, radius=k===0?.031:k===1?.022:.011
    const y=half-.29-.014*(k%2)
    const mat=[zinc,iron,pipe][k%3]
    rod(g,[a,y+1.36,z],[b,y,z],radius,mat,9)
    rod(g,[b,y,z],[stair.end,y,z],radius,mat,9)
    for (const t of [.12,.52,.89]) {
      const x=a+(b-a)*t,h=y+1.36*(1-t)
      rod(g,[x,h,z],[x+.044,h-.0285,z],radius+.005,iron,8)
    }
  }
  for (const t of [.22,.74]) {
    const x=a+(b-a)*t,h=half-.34+1.36*(1-t)
    box(g,[x,h,stair.divide+.32],[.03,.024,.47],iron)
    for(const z of [stair.divide+.1,stair.divide+.54]) rod(g,[x,h,z],[x,h+.14,z],.009,zinc)
  }
  // The exposed fluorescent fitting and its junction box above the entry.
  for (const [x,y,z] of [[-2.66,top,-7.6],[-4.76,half-.18,-6.68]]) {
    box(g,[x,y-.035,z],[.87,.07,.115],pipe)
    rod(g,[x-.39,y-.09,z],[x+.39,y-.09,z],.019,glow('#e1f6ec',2.35),12)
    for (const u of [-.4,.4]) box(g,[x+u,y-.075,z],[.03,.069,.064],zinc)
    box(g,[x-.59,y-.057,z],[.15,.114,.14],iron)
    wire(g,[[x-.59,y-.1,z],[x-.54,y-.16,z+.06],[x-.43,y-.075,z]],.008,iron)
  }
  for(let i=0;i<5;i++) {
    const x=-2.01-i*.064
    rod(g,[x,top-.095,stair.inner+.05],[x,top-.095,lot.south],i===0?.029:.016,i%2?iron:zinc)
    for(const z of [-8.1,-7.02]) rod(g,[x,top-.095,z],[x,top,z],.01,iron,6)
  }
  return g
}
