import { canvasMap } from '../../../../materials/canvas-map'
import { runningWater } from './running-water'
import { waterCan } from '../../../../components/household/water-can'
import * as T from 'three'
import { box, rod, wire, random } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'

export function standpipe(shell: T.Group, z: number, scene:T.Scene) {
  const g = new T.Group()
  g.position.z = z
  shell.add(g)
  const wall = wallFinish('cement', 87, '#ada693', 1.16)
  box(g,[0,1.59,.99],[4.14,3.18,.2],wall)
  box(g,[0,-.063,.45],[4.14,.126,.9],wall)
  for(const side of [-1,1])
    box(g,[side*2.008,1.59,.46],[.126,3.175,.884],wall)
  box(g,[0,3.088,.445],[3.89,.18,.89],wall)
  const gate=aged('#544c38')
  box(g,[.12,1.176,.836],[2.47,2.352,.09],'#292820')
  for(let i=0;i<23;i++){
    const strip=box(g,[-1.06+.108*i,1.181,.751],[.115,2.349,.033],gate)
    strip.rotation.y=.41
  }
  for(const y of [.167,2.32]) box(g,[.123,y,.689],[2.54,.053,.065],gate)
  box(g,[.13,.04,.53],[2.59,.08,.325],wall)
  const iron = aged('#8e8774')
  const cement = wallFinish('cement', 91, '#b7afa0',1.4)
  const post = new T.Mesh(new T.CapsuleGeometry(.214,.58,5,20),cement)
  post.position.set(0,.342,-.257)
  g.add(post)
  box(g,[0,.052,-.25],[.49,.104,.486],cement)
  rod(g,[-.98,.765,-.26],[.99,.765,-.26],.028,iron,16)
  for (const x of [-.96,.98]) rod(g,[x,0,-.26],[x,.765,-.26],.024,iron)
  const rng = random(33)
  for (const [i,x] of [-.84,-.52,.35,.66,.89].entries()) {
    rod(g,[x,.765,-.26],[x,.765,-.43],.022,iron)
    rod(g,[x,.77,-.43],[x,.68,-.43],.019,iron)
    rod(g,[x,.765,-.36],[x,.855,-.36],.009,iron)
    if (i === 1) runningWater(scene,new T.Vector3(x,.854,z-.36),new T.Vector3(x,.68,z-.43),0,true)
    else rod(g,[x-.047,.854,-.36],[x+.047,.854,-.36],.011,iron)
    if (i !== 1) wire(g,[[x,.69,-.43],[x,.105,-.423],[x+.12,.036,-.31],
      [-1.06-i*.08,.06,-.19],[-1.22-i*.08,1.8,-.133],[-1.27,2.85,-1.13]],.015,'#384840')
  }
  // Hoses pass through their own sleeve, separate from the overhead pipes.
  rod(g,[-1.27,2.85,-1.13],[-1.27,3.22,-1.13],.071,'#37443b',14)
  rod(g,[-1.27,3.116,-1.13],[-1.27,3.184,-1.13],.104,iron,14)
  const colors = ['#374b46','#925042','#a59872','#405c64','#343432']
  for (let i=0;i<15;i++) {
    const x = -.87 - rng()*.73
    const bottom = .04 + rng()**2*1.19
    const depth = -.06 - rng()*.21
    wire(g,[[x,3.18,depth],[x-.06,bottom+.21,depth],[x-.21,bottom,depth],
      [x-.34,bottom+.2,depth],[x-.23,2.18+rng()*.52,depth],
      [x*.4,2.57+rng()*.38,-.75],[-1.27,2.85,-1.13]],.009+.008*rng(),colors[i%5])
  }
  for (const [i,id] of ['A','B','C'].entries()) {
    const can = waterCan(['#99382a','#847348','#3d736c'][i])
    can.name = 'can-'+id
    can.position.set(1.14-i*.48,0,z-.65)
    const map = canvasMap(96,96,c=>{
      c.fillStyle = '#f3dfb2'
      c.font = 'bold 82px sans-serif'
      c.textAlign = 'center'
      c.fillText(id,48,80)
    })
    const tag = new T.Mesh(new T.PlaneGeometry(.16,.16),new T.MeshBasicMaterial({map,transparent:true}))
    const bounds = new T.Box3().setFromObject(can)
    tag.position.set(0,.24,bounds.min.z-can.position.z-.002)
    tag.rotation.y = Math.PI
    can.add(tag)
    scene.add(can)
  }
  for(let i=0;i<8;i++){
    const x=-1.72+rng()*.61
    const stone=new T.Mesh(new T.DodecahedronGeometry(.052+.08*rng()),cement)
    stone.position.set(x,.042,rng()*.33-.18)
    stone.rotation.set(rng(),rng(),rng())
    g.add(stone)
  }
  for(let i=0;i<5;i++){
    const v=1.74+i*.17
    wire(g,[[-2.03,v,.517],[-1.5,v-.237,.38],[-.88,v-.123,.23],
      [.69,v+.12,.18],[1.88,v+.35,.19],[1.89,3.04,.24]],.011,colors[i])
  }
}
