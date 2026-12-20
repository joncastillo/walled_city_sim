import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { runningWater } from './running-water'
import { waterCan } from '../../../../components/household/water-can'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire, random } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'

function warning() {
  const canvas = document.createElement('canvas')
  canvas.width = 560
  canvas.height = 860
  const c = canvas.getContext('2d')!
  c.fillStyle = '#c4230f'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  // Read from the right: the warning, then the department that signs it.
  const columns = [['此井水', 470, 130, 118], ['不適宜', 335, 130, 118], ['飲用', 200, 130, 118], ['市政總署', 70, 300, 82]] as const
  for (const [text, x, top, size] of columns) {
    c.font = size + 'px "KaiTi", "DFKai-SB", "Noto Serif TC", serif'
    for (const [i, char] of [...text].entries()) c.fillText(char, x, top + i * size * 1.12)
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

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
  for (const part of g.children) tag(part, 'lane-standpipe-wall')
  // P26: the Urban Services warning in red on the plaster beside the taps.
  const notice = new T.Mesh(new T.PlaneGeometry(.62,1.02), new T.MeshStandardMaterial({ map: warning(), transparent: true, depthWrite: true, alphaTest: .1, roughness: .9 }))
  notice.position.set(1.66,1.66,.884)
  notice.rotation.y = Math.PI
  g.add(tag(notice, 'lane-sign-well-water'))
  const gateFrom = g.children.length
  const gate=aged('#544c38')
  box(g,[.12,1.176,.836],[2.47,2.352,.09],'#292820')
  for(let i=0;i<23;i++){
    const strip=box(g,[-1.06+.108*i,1.181,.751],[.115,2.349,.033],gate)
    strip.rotation.y=.41
  }
  for(const y of [.167,2.32]) box(g,[.123,y,.689],[2.54,.053,.065],gate)
  box(g,[.13,.04,.53],[2.59,.08,.325],wall)
  for (const part of g.children.slice(gateFrom)) tag(part, 'lane-standpipe-gate')
  const iron = aged('#8e8774')
  const cement = wallFinish('cement', 91, '#b7afa0',1.4)
  // P26: a squared pale block with rounded shoulders stands between the taps.
  const post = new T.Mesh(new RoundedBoxGeometry(.4,.74,.34,4,.07),cement)
  post.position.set(0,.47,-.257)
  g.add(tag(post, 'lane-standpipe-post'))
  tag(box(g,[0,.052,-.25],[.49,.104,.486],cement), 'lane-standpipe-post')
  const taps = g.children.length
  rod(g,[-.98,.765,-.26],[.99,.765,-.26],.028,iron,16)
  for (const x of [-.96,.98]) rod(g,[x,0,-.26],[x,.765,-.26],.024,iron)
  const rng = random(33)
  for (const [i,x] of [-.84,-.52,.35,.66,.89].entries()) {
    rod(g,[x,.765,-.26],[x,.765,-.43],.022,iron)
    rod(g,[x,.77,-.43],[x,.68,-.43],.019,iron)
    rod(g,[x,.765,-.36],[x,.855,-.36],.009,iron)
    if (i === 1) runningWater(scene,new T.Vector3(x,.854,z-.36),new T.Vector3(x,.68,z-.43),0,true)
    else rod(g,[x-.047,.854,-.36],[x+.047,.854,-.36],.011,iron)
    if (i !== 1) tag(wire(g,[[x,.69,-.43],[x,.105,-.423],[x+.12,.036,-.31],
      [-1.06-i*.08,.06,-.19],[-1.22-i*.08,1.8,-.133],[-1.27,2.85,-1.13]],.015,'#384840'), 'lane-hoses')
  }
  for (const part of g.children.slice(taps)) tag(part, 'tap')
  const sleeve = g.children.length
  // Hoses pass through their own sleeve, separate from the overhead pipes.
  rod(g,[-1.27,2.85,-1.13],[-1.27,3.22,-1.13],.071,'#37443b',14)
  rod(g,[-1.27,3.116,-1.13],[-1.27,3.184,-1.13],.104,iron,14)
  for (const part of g.children.slice(sleeve)) tag(part, 'lane-hose-sleeve')
  const loops = g.children.length
  const colors = ['#374b46','#925042','#a59872','#405c64','#343432']
  for (let i=0;i<15;i++) {
    const x = -.87 - rng()*.73
    const bottom = .04 + rng()**2*1.19
    const depth = -.06 - rng()*.21
    wire(g,[[x,3.18,depth],[x-.06,bottom+.21,depth],[x-.21,bottom,depth],
      [x-.34,bottom+.2,depth],[x-.23,2.18+rng()*.52,depth],
      [x*.4,2.57+rng()*.38,-.75],[-1.27,2.85,-1.13]],.009+.008*rng(),colors[i%5])
  }
  for (const part of g.children.slice(loops)) tag(part, 'lane-hoses')
  for (const [i,id] of ['A','B','C'].entries()) {
    const can = waterCan(['#99382a','#847348','#3d736c'][i])
    can.name = 'can-'+id
    can.position.set(1.14-i*.48,0,z-.65)
    // Uneven masking tape and permanent marker. Keep the puzzle IDs on the cans.
    const map = canvasMap(256,212,c=>{
      const wear = random(381+i)
      c.fillStyle = ['#d6c49d','#e2d2ab','#c7b994'][i]
      c.beginPath()
      c.moveTo(12,18)
      c.lineTo(242,13)
      for(let y=14;y<198;y+=4) c.lineTo(240+wear()*10,y)
      c.lineTo(12,192)
      for(let y=192;y>18;y-=4) c.lineTo(8+wear()*10,y)
      c.fill()
      c.clip()
      c.strokeStyle = '#201e1be6'
      c.lineWidth = 15
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.stroke(new Path2D([
        'M75 165 L123 43 Q127 36 133 53 L173 167 M90 121 L165 117',
        'M88 45 L94 169 M87 51 C160 18 191 79 101 106 C204 82 186 180 92 163',
        'M171 62 C134 8 69 77 87 138 Q103 192 176 142',
      ][i]))
      for(let k=0;k<3000;k++){
        c.fillStyle = k%2 ? '#60401824' : '#fff4d32a'
        c.fillRect(wear()*256,wear()*212,wear()*5,1)
      }
    })
    const label = new T.Mesh(new T.PlaneGeometry(.146,.121),
      new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.92,emissiveMap:map,emissive:0x383123}))
    const bounds = new T.Box3().setFromObject(can)
    label.position.set(0,.24,bounds.min.z-can.position.z-.002)
    label.rotation.y = Math.PI
    label.rotation.z = [.073,-.046,.105][i]
    label.position.y += [.006,-.009,.021][i]
    can.add(label)
    scene.add(tag(can, 'can'))
  }
  const stones = g.children.length
  for(let i=0;i<8;i++){
    const x=-1.72+rng()*.61
    const stone=new T.Mesh(new T.DodecahedronGeometry(.052+.08*rng()),cement)
    stone.position.set(x,.042,rng()*.33-.18)
    stone.rotation.set(rng(),rng(),rng())
    g.add(stone)
  }
  for (const part of g.children.slice(stones)) tag(part, 'lane-stones')
  const high = g.children.length
  for(let i=0;i<5;i++){
    const v=1.74+i*.17
    wire(g,[[-2.03,v,.517],[-1.5,v-.237,.38],[-.88,v-.123,.23],
      [.69,v+.12,.18],[1.88,v+.35,.19],[1.89,3.04,.24]],.011,colors[i])
  }
  for (const part of g.children.slice(high)) tag(part, 'wires')
}
