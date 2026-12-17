import * as T from 'three'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'
import { paper } from '../../../../components/signs/notice'
import { box,glow,light,random,rod,wire } from '../../../../engine/objects'

function cabinetFinish(width:number,height:number,seed:number) {
  const pixelsPerMetre=256
  const columns=Math.round(width*pixelsPerMetre)
  const rows=Math.round(height*pixelsPerMetre)
  const grain=random(seed)
  const map=canvasMap(columns,rows,(c)=>{
    const paint=c.createImageData(columns,rows)
    for(let row=0;row<rows;row++) {
      const bottom=(rows-1-row)/pixelsPerMetre
      for(let col=0;col<columns;col++) {
        const x=col/pixelsPerMetre
        const edge=Math.min(x,(columns-1-col)/pixelsPerMetre)
        const broad=Math.sin(19*x+seed)*Math.sin(14*bottom+8*x)
        const mottling=Math.sin(84*x+22*bottom)*Math.sin(71*bottom-16*x)
        const grit=grain()-.5
        const rustHeight=.045+.08*(.5+.5*Math.sin(17*x+seed))**2
          +.024*mottling+.035*broad
        const corrosion=Math.max(rustHeight-bottom,.018-edge+.016*broad)
        const oxide=Math.max(0,Math.min(1,corrosion*47+grit*.48))
        const variation=7*broad+4*mottling+13*grit
        const offset=(row*columns+col)*4
        paint.data[offset]=73+variation+oxide*(22+10*mottling)
        paint.data[offset+1]=88+variation-oxide*37
        paint.data[offset+2]=98+variation-oxide*65
        paint.data[offset+3]=255
      }
    }
    c.putImageData(paint,0,0)
  })
  return new T.MeshPhongMaterial({
    map,bumpMap:map,bumpScale:.0007,specular:0x303438,shininess:24,
  })
}

export function servicePassage(g:T.Group,scene:T.Scene) {
  const r=random(748)
  const wall=wallFinish('exterior',68,'#aca28f',.89)
  const dark=wallFinish('exterior',29,'#777467',1.04)
  const rust=aged('#73583d'), steel=aged('#58615c')
  for(const [side,depth,a,b,door] of [[-1,.63,-10.65,-7.08,-8.65],[1,.54,-10.66,-7.1,-9.68]]) {
    const x=side*(1.5-depth/2)
    for(const [l,h] of [[a,door-.46],[door+.46,b]])
      box(g,[x,1.62,(l+h)/2],[depth,3.25,h-l],side<0?wall:dark)
    box(g,[x,2.77,door],[depth,.95,.92],wall)
    box(g,[side*1.19,1.26,door],[.071,2.11,.91],aged(side<0?'#4c4a3d':'#3a4642'))
    for (const offset of [-.43,.43])
      box(g,[side*1.08,1.27,door+offset],[.25,2.08,.054],rust)
    box(g,[side*1.055,.212,door],[.71,.419,.908],dark)
    box(g,[side*1.138,1.26,door+.29],[.046,.123,.066],steel)
    for(let i=0;i<8;i++)
      box(g,[side*1.15,1.22,door-.35+.1*i],[.012,1.55,.016],rust)
  }
  // A distribution cabinet on legs projects past the return wall.
  box(g,[.764,1.38,-7.63],[.42,1.46,.71],cabinetFinish(.71,1.46,42))
  for(const x of [.61,.91]) {
    rod(g,[x,.06,-7.39],[x,.72,-7.39],.029,steel)
    wire(g,[[x,2.05,-7.6],[x,2.28,-7.61],[1.24,2.68,-7.69]],.023)
  }
  box(g,[.767,1.39,-7.259],[.39,1.41,.024],cabinetFinish(.39,1.41,19))
  for (const warning of [true,false]) {
    const sheet=paper(warning)
    sheet.position.set(.764,warning?1.78:1.27,-7.243)
    sheet.rotation.z=warning?.038:-.09
    sheet.scale.setScalar(warning?.76:.89)
    g.add(sheet)
  }
  for (const z of [-7.18,-8.05,-9.34,-10.53]) {
    box(g,[-.66,2.285,z],[.47,.038,.052],rust)
    rod(g,[-.88,2.1,z],[-.45,2.285,z],.018,rust)
  }
  for(let i=0;i<5;i++){
    const x=-.8+i*.076, y=2.343+(i%2)*.085
    rod(g,[x,y,-10.69],[x,y,-6.98],.032,i%2?rust:steel)
    for(const z of [-9.85+r()*.42,-7.55+r()*.31])
      rod(g,[x,y,z],[x,y,z+.066],.047,rust)
    for(const z of [-10.69,-6.98])
      rod(g,[x,y,z],[-1.27+(i%3)*.227,2.85+.16*((i%3)%2),z],.032,steel)
  }
  for(let i=0;i<9;i++){
    const y=2.47+r()*.097, x=-.8+r()*.36
    wire(g,[[-1.25,2.64,-6.95],[x,y,-7.29],[x+.08,y-r()*.27,-8.51],
      [x,y,-9.34],[x+.04,y-r()*.12,-10.1],[-1.25,2.64,-10.86]],.009+r()*.01)
  }
  wire(g,[[-.69,2.51,-10.41],[-.32,2.53,-10.55],[-.28,2.37,-10.56]],.009)
  rod(g,[-.28,2.39,-10.56],[-.28,2.3,-10.56],.037,rust)
  const bulb=new T.Mesh(new T.SphereGeometry(.049,10,8),glow('#ffcc81',4))
  bulb.position.set(-.28,2.28,-10.56)
  g.add(bulb)
  light(scene,[-.28,2.2,-10.56],'#ffad63',2.45,3.6)
}
