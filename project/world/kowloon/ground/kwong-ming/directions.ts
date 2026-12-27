import { tag } from '../../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { box } from '../../../../../engine/objects'
import * as T from 'three'
import { pastedPaper } from '../../../../components/signs/pasted-paper'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'

// Inferred notices. Arrows follow the wall towards the actual door.
export function directions(g:T.Group,barber:boolean){
  if(barber) barberBoard(g)
  const sites = [
    [-.964,.66,1.62,'\u7406\u9aee',-1],
    [.964,1.23,-4.178,'\u9eb5\u5ee0',1],
    [1.494,1.57,4.05,'\u96dc\u8ca8',-1],
  ] as const
  for(const [i,[x,y,z,text,arrow]] of sites.entries()){
    if(!i && !barber)continue
    const r=random(236+i)
    const sheet=pastedPaper(.252,.378,236+i,['#cbb88f','#d4c5a3','#c69873'][i],c=>{
      c.fillStyle=i===1?'#1f1d1b':'#782419'
      c.font='bold 244px KaiTi,STKaiti,serif'
      c.textAlign='center'
      for(let j=0;j<2;j++)c.fillText(text[j],246+14*r(),242+j*252)
      c.translate(256,624)
      c.scale(arrow,1)
      c.strokeStyle=c.fillStyle
      // One loaded brush stroke per limb, with bristle streaks where it ran dry.
      c.fillStyle=c.strokeStyle
      for(const limb of [
        [[-188,-19],[-60,-24],[132,-21],[132,19],[-20,23],[-178,15],[-192,2]],
        [[48,-90],[84,-94],[194,-8],[188,10],[86,88],[52,82],[140,2]],
      ]){
        c.beginPath()
        for(const [px,py] of limb) c.lineTo(px+5*r(),py+5*r())
        c.fill()
      }
      for(let n=0;n<9;n++){
        c.lineWidth=2+2*r()
        c.beginPath()
        const py=-19+n*4.6
        c.moveTo(-205-18*r(),py+3*r()); c.lineTo(-165+30*r(),py)
        c.stroke()
      }
      for(let k=0;k<130;k++)c.clearRect(r()*256-128,72-11*r(),6,12)
      if(i===2)waterStains(c,r)
    })
    sheet.rotation.y=-Math.sign(x)*Math.PI/2
    sheet.rotateZ(.077*r()-.04)
    sheet.position.set(x,y,z)
    const id=['lane-sign-haircut','lane-sign-noodle-arrow','lane-sign-groceries'][i]
    if(i===2)pasteUp(sheet,.252,.378)
    notice(g,sheet,id,['Hair salon','Noodle workshop','Provisions shop'][i],.252,.378)
    g.add(tag(sheet,id))
  }
}

// Rain has run through the paper and left brown tide marks. Canvas is centred on the arrow.
function waterStains(c:CanvasRenderingContext2D,r:()=>number){
  c.globalCompositeOperation='source-atop'
  for(let k=0;k<9;k++){
    const x=r()*256-128,y=r()*384-312,size=18+r()*44
    c.strokeStyle='rgba(104,70,34,.3)';c.fillStyle='rgba(122,90,48,.13)';c.lineWidth=2+r()*3
    c.beginPath();c.ellipse(x,y,size,size*(.5+r()*.7),r()*3,0,Math.PI*2);c.fill();c.stroke()
    c.fillStyle='rgba(80,54,28,.2)';c.fillRect(x,y,2+r()*4,40+r()*110)
  }
  c.globalCompositeOperation='source-over'
}

// A paper notice stuck up with brown tape: it ripples, and the lower corner with no tape curls off the wall.
function pasteUp(sheet:T.Mesh,w:number,h:number){
  const lift=(x:number,y:number)=>.0025*(1+Math.sin(x*67+y*23))+.022*Math.max(0,x/w-y/h-.6)**1.5/.25
  const paper=new T.PlaneGeometry(w,h,14,20),p=paper.attributes.position
  for(let k=0;k<p.count;k++)p.setZ(k,lift(p.getX(k),p.getY(k)))
  paper.computeVertexNormals()
  sheet.geometry.dispose();sheet.geometry=paper
  const tape=new T.MeshStandardMaterial({color:'#8a6a3c',roughness:.3,transparent:true,opacity:.78})
  for(const [sx,sy,turn] of [[-1,1,.75],[1,1,-.8],[-1,-1,-.7]]){
    const strip=new T.Mesh(new T.PlaneGeometry(.075,.022),tape)
    const x=sx*(w/2-.012),y=sy*(h/2-.012)
    strip.position.set(x,y,lift(x,y)+.003);strip.rotation.z=turn
    sheet.add(strip)
  }
}

function barberBoard(g:T.Group){
  const r=random(97)
  const map=canvasMap(896,402,c=>{
    c.fillStyle='#d8cfb4'
    c.fillRect(0,0,896,402)
    c.textAlign='center'
    c.fillStyle='#231c17'
    c.font='bold 181px KaiTi,serif'
    for(const [i,ch] of [...'\u6c38\u5b89\u8a18'].entries()){
      c.save()
      c.translate(172+i*274,222+12*r())
      c.rotate(.06*r()-.03)
      c.fillText(ch,0,0)
      c.restore()
    }
    c.font='bold 91px KaiTi,serif'
    c.fillText('\u7406  \u9aee',452,353)
    for(let i=0;i<3400;i++){
      c.fillStyle=i%3?'#563f242a':'#eae2c66b'
      const y=i%4 ? (i%2 ? 400 : 0)+(i%2 ? -1 : 1)*45*r()**3 : r()*400
      c.fillRect(r()*896,y,1+6*r(),1+7*r())
    }
  })
  const frame=new T.Group()
  frame.position.set(-.34,2.471,2.217)
  frame.rotation.z=.026
  const iron='#483a2f'
  box(frame,[0,0,0],[.69,.32,.066],iron)
  const paint=new T.MeshLambertMaterial({map})
  for(const side of [-1,1]){
    const face=new T.Mesh(new T.PlaneGeometry(.662,.294),paint)
    face.position.z=side*.034
    if(side<0) face.rotation.y=Math.PI
    frame.add(face)
    box(frame,[-.338,.107*side,0],[.034,.038,.133],iron)
  }
  notice(g,frame,'lane-sign-wing-on-barber','Wing On Hair Salon',.69,.32)
  g.add(tag(frame,'lane-sign-wing-on-barber'))
}
