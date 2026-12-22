import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

export type Board = {
  x:number, y:number, z:number, width:number, height:number,
  lines:string[], ink?:string, paper?:string, light?:number,
}

// A two-sided light box. The supplied position is the centre of the
// lettering. The wall is behind the box along positive Z.
export function projecting(board:Board, wall:number) {
  const {x,y,z,width:w,height:h,lines,ink='#281918',paper='#f3d9ae'}=board
  const portrait=h>w
  const W=portrait?160:512, H=Math.round(W*h/w)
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
      c.font='bold '+size+'px "Kaiti TC",KaiTi,"Noto Serif CJK TC",serif'
      c.fillText(s,W/2,at,.93*W)
    }
    if(portrait){
      const chars=Array.from(lines[0])
      const step=H*.94/chars.length
      chars.forEach((ch,i)=>draw(ch,Math.min(.85*W,step*.91),H*.03+(i+.5)*step))
    }else lines.forEach((line,i)=>draw(line,H*.83/lines.length,H*(i+.5)/lines.length))
    const rng=random(Math.round(100*x))
    c.fillStyle='#57281432'
    for(let i=0;i<200;i++)c.fillRect(rng()*W,rng()*H,1+rng()*2,1+rng()*5)
    c.strokeStyle='#5c331d88'
    c.lineWidth=4
    c.strokeRect(4,4,W-8,H-8)
  })
  const g=new T.Group()
  g.position.set(x,y,z)
  const metal=aged('#533e32')
  const face=new T.MeshBasicMaterial({map:texture,color:new T.Color('#ffe2c9').multiplyScalar(board.light??.84)})
  box(g,[0,0,0],[.126,h+.046,w+.046],metal)
  for(const side of [-1,1]){
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),face)
    panel.rotation.y=side*Math.PI/2
    panel.position.x=.065*side
    g.add(panel)
  }
  const back=wall-z
  for(const v of [-1,1]){
    const u=v*h*.37
    box(g,[0,u,(back+w/2)/2],[.048,.049,back-w/2],metal)
    box(g,[0,u,back-.012],[.13,.17,.023],metal)
  }
  const top=h*.37
  for(const dx of [-.054,.054])
    rod(g,[dx,top-.04,w*.5],[dx,top+Math.min(.75,back*.38),back],.016,metal,6)
  return g
}
