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
  const cells=32
  const noise=Float32Array.from({length:cells*cells},()=>grain())
  const sample=(x:number,y:number)=>{
    const i=Math.floor(x), j=Math.floor(y)
    const u=x-i, v=y-j
    const a=u*u*(3-2*u), b=v*v*(3-2*v)
    const at=(col:number,row:number)=>noise[(row%cells)*cells+col%cells]
    const lower=T.MathUtils.lerp(at(i,j),at(i+1,j),a)
    const upper=T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),a)
    return T.MathUtils.lerp(lower,upper,b)
  }
  const response=new Uint8ClampedArray(columns*rows*4)
  const map=canvasMap(columns,rows,(c)=>{
    const paint=c.createImageData(columns,rows)
    for(let row=0;row<rows;row++) {
      const bottom=(rows-1-row)/pixelsPerMetre
      for(let col=0;col<columns;col++) {
        const x=col/pixelsPerMetre
        const edge=Math.min(x,(columns-1-col)/pixelsPerMetre)
        const clouds=sample(6*x,5*bottom)
        const streak=sample(34*x,2.5*bottom)
        const chips=sample(118*x,105*bottom)
        const grit=grain()-.5
        const rustHeight=.045+.29*sample(9*x,12)**2+.15*streak**3
        const corrosion=Math.max((rustHeight-bottom)*4,.09-edge*8)
        const oxide=T.MathUtils.smoothstep(corrosion+.85*(clouds-.5)+.7*(chips-.5),.14,.58)
        const seam=13*Math.exp(-Math.min(edge,bottom)/.016)
        const variation=21*(clouds-.5)+12*(streak-.5)+5*grit-seam
        const offset=(row*columns+col)*4
        paint.data[offset]=80+variation+oxide*(34+35*(chips-.5))
        paint.data[offset+1]=98+variation-oxide*40
        paint.data[offset+2]=112+variation-oxide*72
        paint.data[offset+3]=255
        const sheen=(151+72*clouds+24*streak)*(1-.83*oxide)+oxide*(chips-.5)*44
        response[offset]=sheen
        response[offset+1]=sheen
        response[offset+2]=sheen
        response[offset+3]=255
      }
    }
    c.putImageData(paint,0,0)
  })
  const relief=canvasMap(columns,rows,(c)=>{
    const pixels=c.createImageData(columns,rows)
    pixels.data.set(response)
    c.putImageData(pixels,0,0)
  })
  relief.colorSpace=T.NoColorSpace
  for(const texture of [map,relief]) texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping
  return new T.MeshPhongMaterial({
    map,bumpMap:relief,bumpScale:.002,specularMap:relief,specular:0x505050,shininess:30,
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
      rod(g,[x,y,z],[-.814+(i%3)*.197,2.85+.16*((i%3)%2),z],.032,steel)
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
