import * as T from 'three'
import { splitCase, frameRunoff } from './split-case'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { weathered } from '../../../materials/painted'
import { aged } from '../../../materials/oxidation'

export type Board = {
  x:number, y:number, z:number, width:number, height:number,
  lines:string[], ink?:string, paper?:string, light?:number,
  // A wide black frame that slopes in from the case to the acrylic face.
  tapered?:boolean,
  // A tall tapered board with separate acrylic sheets and folded metal returns.
  splitCase?:boolean,
  // A CSS font stack for the lettering. It must be loaded before the board is built.
  font?:string,
}

// A two-sided light box. The supplied position is the centre of the
// lettering. The wall is behind the box along positive Z.
export function projecting(board:Board, wall:number) {
  const {x,y,z,width:w,height:h,lines,ink='#281918',paper='#f3d9ae'}=board
  const portrait=h>w
  const W=portrait?(board.tapered?256:160):512, H=Math.round(W*h/w)
  // A tall painted case takes its face in two sheets; the joint falls between the third and fourth characters.
  const joint=board.tapered&&portrait&&h>1.5?.03+.94*3/Array.from(lines[0]).length:0
  const split=board.splitCase && joint>0 && joint<1
  const texture=canvasMap(W,H,c=>{
    c.fillStyle=paper
    c.fillRect(0,0,W,H)
    const falloff=c.createRadialGradient(W*.47,H*.52,0,W*.5,H*.5,Math.max(W,H)*.64)
    falloff.addColorStop(0,'#ffefd92d')
    falloff.addColorStop(1,'#5c1b0c66')
    c.fillStyle=falloff
    c.fillRect(0,0,W,H)
    c.fillStyle=ink
    c.textBaseline='middle'
    c.textAlign='center'
    const draw=(s:string,size:number,at:number)=>{
      c.font='bold '+size+'px '+(board.font??'"Kaiti TC",KaiTi,"Noto Serif CJK TC",serif')
      c.fillText(s,W/2,at,.93*W)
      // Sign painters filled these strokes heavier than the type face draws them.
      if(board.tapered){ c.strokeStyle=ink; c.lineWidth=size*.052; c.lineJoin='round'; c.strokeText(s,W/2,at,.93*W) }
    }
    if(portrait){
      const chars=Array.from(lines[0])
      const step=H*.94/chars.length
      chars.forEach((ch,i)=>draw(ch,Math.min(.85*W,step*.91),H*.03+(i+.5)*step))
    }else if(board.tapered&&lines.length===2){
      // The practice goes small along the top and the dentist's name large beneath it.
      draw(lines[0],H*.32,H*.23); draw(lines[1],H*.52,H*.67)
    }else lines.forEach((line,i)=>draw(line,H*.83/lines.length,H*(i+.5)/lines.length))
    if(board.tapered){
      // Two tubes behind the acrylic, and dirt that has settled along the lower edge.
      for(const at of [.3,.7]){
        const tube=c.createLinearGradient(W*(at-.2),0,W*(at+.2),0)
        tube.addColorStop(0,'#fffbe800'); tube.addColorStop(.5,'#fffbe838'); tube.addColorStop(1,'#fffbe800')
        c.globalCompositeOperation='lighter'; c.fillStyle=tube; c.fillRect(0,0,W,H); c.globalCompositeOperation='source-over'
      }
      const dirt=c.createLinearGradient(0,H-W*.45,0,H)
      dirt.addColorStop(0,'#4a321800'); dirt.addColorStop(1,'#4a321866')
      c.fillStyle=dirt; c.fillRect(0,H-W*.45,W,W*.45)
      const run=random(Math.round(37*(y+x)))
      if(joint){
        // The lower sheet was replaced once and has yellowed differently; grime packs along the joint.
        c.fillStyle='#b9812a1c'; c.fillRect(0,H*joint,W,H*(1-joint))
        const packed=c.createLinearGradient(0,H*joint,0,H*joint+W*.22)
        packed.addColorStop(0,'#3a280f70'); packed.addColorStop(1,'#3a280f00')
        c.fillStyle=packed; c.fillRect(0,H*joint,W,W*.22)
      }
      for(let i=0;i<(portrait?6:14);i++){
        const sx=run()*W, len=H*(.03+run()*.16)
        const streak=c.createLinearGradient(0,0,0,len)
        streak.addColorStop(0,'#5a3a1c2e'); streak.addColorStop(1,'#5a3a1c00')
        c.fillStyle=streak; c.fillRect(sx,0,1+run()*3,len)
      }
    }
    const rng=random(Math.round(100*x))
    c.fillStyle='#57281432'
    for(let i=0;i<200;i++)c.fillRect(rng()*W,rng()*H,1+rng()*2,1+rng()*5)
    if(split){
      frameRunoff(c,W,H,joint)
      return
    }
    c.strokeStyle='#5c331d88'
    c.lineWidth=4
    c.strokeRect(4,4,W-8,H-8)
    // Age: rust bleeding down from the top screws, a cracked corner taped over and dead insects in the foot.
    const age=random(Math.round(53*(x-y)))
    for(let i=0;i<(board.tapered?4:9);i++){
      const sx=W*(.04+age()*.92), len=H*(.05+age()*(portrait?.14:.4))
      const run=c.createLinearGradient(0,0,0,len)
      run.addColorStop(0,'#7a3a12b0'); run.addColorStop(1,'#7a3a1200')
      c.fillStyle=run; c.fillRect(sx,4,1+age()*3,len)
    }
    const cx=age()<.5?0:W, cy=age()<.5?0:H, reach=Math.min(W,H)*(.22+age()*.2), dx=cx?-1:1, dy=cy?-1:1
    c.strokeStyle='#3c24148c'; c.lineWidth=1.5
    for(let k=0;k<2;k++){
      let px=cx+dx*reach*(k?.2:1), py=cy+dy*reach*(k?1.1:.1)
      c.beginPath(); c.moveTo(px,py)
      for(let i=1;i<=4;i++){ px+=((cx+dx*(k?reach:.04*reach))-px)*i/5+(age()-.5)*9; py+=((cy+dy*(k?.04*reach:reach))-py)*i/5+(age()-.5)*9; c.lineTo(px,py) }
      c.stroke()
    }
    for(let i=0;i<60;i++){
      c.fillStyle='rgba(38,24,14,'+(.3+age()*.4)+')'
      c.fillRect(W*age(),H-6-age()*age()*Math.min(W,H)*.14,1+age()*3,1+age()*2)
    }
  })
  weathered(texture,'signpaint',.9)
  const g=new T.Group()
  g.position.set(x,y,z)
  const metal=aged('#533e32')
  const glow=new T.Color('#ffe2c9').multiplyScalar(board.light??.84)
  // The tapered dentist boards are cased in black paint, not bare rusting metal.
  const black=board.tapered?chippedBlack(Math.round(61*(x+y))):metal
  if(split){
    for(const side of [-1,1]) g.add(taperedFrame(w,h,side,black,true))
    splitCase(g,w,h,wall-z,joint,texture,glow,black,metal)
    return g
  }
  const face=new T.MeshBasicMaterial({map:texture,color:glow})
  box(g,[0,0,0],[.126,h+.046,w+.046],black)
  for(const side of [-1,1]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),face)
    panel.rotation.y=side*Math.PI/2
    panel.position.x=.065*side
    g.add(panel)
  }
  // Rolled angle edging round both faces, a rain hood and the screws that hold them.
  const trim=aged('#3a2a20')
  for(const side of [-1,1]){
    if(board.tapered){
      g.add(taperedFrame(w,h,side,black))
      // Screws on the flat lip, one every hand span, each with the rust it has started.
      const rows=Math.max(2,Math.round(h/.3))
      for(let k=0;k<=rows;k++)for(const f of [-1,1]){
        const u=(k/rows-.5)*(h-.04), at=f*(w/2+.008)
        rod(g,[side*.086,u,at],[side*.094,u,at],.008,screwHead,8)
        box(g,[side*.0885,u-.018,at],[.001,.022,.006],'#6a3a1e')
      }
      if(joint){
        // The cover strip over the joint of the two sheets.
        const y=h*(.5-joint)
        box(g,[side*.067,y,0],[.004,.012,w],strip)
        for(const f of [-.32,.32])rod(g,[side*.069,y,f*w],[side*.072,y,f*w],.005,screwHead,8)
      }
      continue
    }
    for(const e of [-1,1]){
      box(g,[side*.068,e*(h/2+.012),0],[.016,.024,w+.052],trim)
      box(g,[side*.068,0,e*(w/2+.012)],[.016,h,.024],trim)
      for(const f of [-1,1])rod(g,[side*.074,e*(h/2+.012),f*(w/2+.012)],[side*.081,e*(h/2+.012),f*(w/2+.012)],.007,metal,8)
    }
  }
  box(g,[0,h/2+.035,0],[.19,.012,w+.09],metal)
  // The lamp hatch on the street edge of the case, on two hinges with a turn catch.
  const lid=aged('#4a3a30'), edge=-(w/2+.023)
  box(g,[0,0,edge-.004],[.092,h*.62,.008],lid)
  for(const v of [-1,1])rod(g,[.05,v*h*.22-.035,edge-.008],[.05,v*h*.22+.035,edge-.008],.008,trim,8)
  rod(g,[-.03,0,edge-.006],[-.03,0,edge-.022],.012,metal,8)
  box(g,[-.03,0,edge-.024],[.012,.045,.006],trim)
  // A drip lip under the case with rust drops gathered along it.
  box(g,[0,-h/2-.034,0],[.15,.008,w+.06],trim)
  const drip=random(Math.round(91*(x+y)))
  for(let i=0;i<4;i++){
    const at=(drip()-.5)*w, fall=.012+drip()*.03
    rod(g,[.066,-h/2-.038,at],[.066,-h/2-.038-fall,at],.004,'#5a3a22',5)
  }
  const back=wall-z
  for(const v of [-1,1]){
    const u=v*h*.37
    box(g,[0,u,(back+w/2)/2],[.048,.049,back-w/2],metal)
    box(g,[0,u,back-.012],[.13,.17,.023],metal)
    for(const dx of [-.045,.045])for(const dy of [-.062,.062])
      rod(g,[dx,u+dy,back-.023],[dx,u+dy,back-.036],.011,trim,6)
  }
  // A knee brace under the lower arm and the supply cable sagging to the wall.
  rod(g,[0,-h*.37,w/2+(back-w/2)*.55],[0,-h*.37-Math.min(.42,back*.3),back-.02],.014,metal,6)
  wire(g,[[.02,h/2+.02,w*.25],[.03,h/2+.14,w/2+.1],[.04,h*.37+.02,(back+w/2)/2],[.05,h*.37+.09,back-.05],[.05,h*.37+.3,back-.02]],.008,'#1d1b18')
  const top=h*.37, rise=Math.min(.75,back*.38)
  for(const dx of [-.054,.054]){
    rod(g,[dx,top-.04,w*.5],[dx,top+rise,back],.016,metal,6)
    // A turnbuckle to take up the stay, and the eye bolt it is hooked to.
    const along=(t:number):[number,number,number]=>[dx,top-.04+(rise+.04)*t,w*.5+(back-w*.5)*t]
    rod(g,along(.42),along(.58),.027,trim,8)
    for(const t of [.4,.6])rod(g,along(t-.012),along(t+.012),.033,metal,6)
    box(g,[dx,top+rise,back-.012],[.06,.075,.022],trim)
  }
  // The cable is drawn over a porcelain bobbin before it enters the wall, and rust weeps below the plates.
  rod(g,[.05,h*.37+.3,back-.05],[.05,h*.37+.3,back-.008],.026,'#d9d5c6',10)
  for(const v of [-1,1])box(g,[0,v*h*.37-.16,back-.0015],[.055,.17,.002],'#5a3a22')
  return g
}

const screwHead=new T.MeshStandardMaterial({color:'#8a7560',roughness:.45,metalness:.7})
const strip=new T.MeshStandardMaterial({color:'#a39c8c',roughness:.45,metalness:.45})

// Black gloss on sheet iron after years outdoors: chalked and streaked, chipped through to rust along the edges.
function chippedBlack(seed:number) {
  const map=canvasMap(256,256,c=>{
    const r=random(seed)
    c.fillStyle='#1b1815'; c.fillRect(0,0,256,256)
    for(let i=0;i<50;i++){
      c.fillStyle=r()<.6?'#8a847814':'#00000030'
      c.fillRect(r()*256,r()*256,2+r()*7,20+r()*90)
    }
    for(let i=0;i<900;i++){
      // Chips crowd the edges, where the sheet is folded and gets knocked.
      const near=r()<.7, edge=r()*r()*22, side=Math.floor(r()*4)
      const px=!near?r()*256:side<2?(side?256-edge:edge):r()*256
      const py=!near?r()*256:side>1?(side>2?256-edge:edge):r()*256
      c.fillStyle=['#6e3c1ec0','#8a5228b0','#3c2416','#9a9284a0'][Math.floor(r()*(near?4:2))]
      c.beginPath(); c.ellipse(px,py,.6+r()*r()*(near?5:2),.6+r()*r()*(near?7:3),r()*3,0,7); c.fill()
    }
  })
  return new T.MeshStandardMaterial({map,roughness:.5,metalness:.35,side:T.DoubleSide})
}

// One mitred ring round a face: a flat lip beside the acrylic, a slope out to
// the case edge and a short return onto the case.
function taperedFrame(w:number,h:number,side:number,material:T.Material,folded=false) {
  // [distance outward from the face edge, distance from the box centre]
  const profile=folded
    ? [[-.004,.066],[-.004,.085],[-.001,.088],[.016,.088],[.021,.087],[.057,.066],[.06,.062],[.06,.05]]
    : [[-.004,.066],[-.004,.088],[.018,.088],[.06,.064],[.06,.05]]
  const corner=(out:number,depth:number,k:number)=>{
    const [u,v]=[[-1,-1],[1,-1],[1,1],[-1,1]][k%4]
    return [side*depth,v*(h/2+out),-side*u*(w/2+out)]
  }
  const points:number[]=[], uvs:number[]=[]
  for(let i=0;i+1<profile.length;i++)for(let k=0;k<4;k++){
    const quad=[corner(profile[i][0],profile[i][1],k),corner(profile[i][0],profile[i][1],k+1),
      corner(profile[i+1][0],profile[i+1][1],k+1),corner(profile[i+1][0],profile[i+1][1],k)]
    for(const n of [0,2,1,0,3,2]){ points.push(...quad[n]); uvs.push(quad[n][2],quad[n][1]) }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  // One picture of the paint over the whole ring.
  for(let i=0;i<uvs.length;i+=2){ uvs[i]=uvs[i]/(w+.12)+.5; uvs[i+1]=uvs[i+1]/(h+.12)+.5 }
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geometry.computeVertexNormals()
  return new T.Mesh(geometry,material)
}
