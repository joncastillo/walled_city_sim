import { tag } from '../../../../engine/tag'
import { notice } from '../../shops/shared/notices'
import { box } from '../../../../engine/objects'
import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Inferred notices. Arrows follow the wall towards the actual door.
export function directions(g:T.Group,barber:boolean){
  if(barber) barberBoard(g)
  const sites = [
    [-.964,.66,1.62,'\u7406\u9aee',-1],
    [.964,1.23,-4.205,'\u9eb5\u5ee0',1],
    [1.494,1.57,2.795,'\u96dc\u8ca8',-1],
  ] as const
  for(const [i,[x,y,z,text,arrow]] of sites.entries()){
    if(!i && !barber)continue
    const r=random(236+i)
    const map=canvasMap(256,384,c=>{
      c.fillStyle=['#cbb88f','#d4c5a3','#c69873'][i]
      c.fillRect(0,0,256,384)
      c.fillStyle=i===1?'#292927':'#782419'
      c.font='bold 122px KaiTi,serif'
      c.textAlign='center'
      for(let j=0;j<2;j++)c.fillText(text[j],123+7*r(),121+j*126)
      c.translate(128,312)
      c.scale(arrow,1)
      c.lineWidth=21
      c.strokeStyle=c.fillStyle
      c.beginPath()
      c.moveTo(-91,2); c.lineTo(85,-2)
      c.moveTo(28,-43); c.lineTo(83,-2); c.lineTo(27,43)
      c.stroke()
      for(let n=0;n<1800;n++){
        c.fillStyle=n%3?'#39210d28':'#ebdfbf49'
        c.fillRect(256*r()-128,384*r()-312,1+4*r(),1+2*r())
      }
      for(let k=0;k<130;k++)c.clearRect(r()*256-128,72-11*r(),6,12)
    })
    const sheet=new T.Mesh(new T.PlaneGeometry(.252,.378),new T.MeshLambertMaterial({map,alphaTest:.48}))
    sheet.rotation.y=-Math.sign(x)*Math.PI/2
    sheet.rotateZ(.077*r()-.04)
    sheet.position.set(x,y,z)
    const id=['lane-sign-haircut','lane-sign-noodle-arrow','lane-sign-groceries'][i]
    notice(g,sheet,id,['Hair salon','Noodle workshop','Provisions shop'][i],.252,.378)
    g.add(tag(sheet,id))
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
