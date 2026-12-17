import * as T from 'three'
import { random } from '../engine/objects'
import { canvasMap } from './canvas-map'
import { scan } from './scans'

const cache=new Map<number,T.MeshStandardMaterial>()

export function reclaimed(variant=0) {
  const existing=cache.get(variant)
  if(existing) return existing
  const rand=random(819+variant)
  const map=canvasMap(768,384,c=>{
    const bases=['#a38664','#88715a','#aa9073','#937153']
    for(let i=0;i<4;i++){
      const y=i*96
      c.fillStyle=bases[(variant+i)%4]
      c.fillRect(0,y,768,96)
      for(let j=0;j<680;j++){
        const x=rand()*768,b=y+rand()*96
        c.strokeStyle=rand()<.46?'#45271024':'#ebd4a827'
        c.lineWidth=.4+rand()*1.3
        c.beginPath()
        c.moveTo(x,b)
        c.quadraticCurveTo(x-48,b+rand()*8-4,x-rand()*243,b+rand()*5-2)
        c.stroke()
      }
      c.fillStyle='#341b1266'
      c.fillRect(0,y,768,2)
      for(const x of [22+rand()*18,728+rand()*15]){
        const v=y+15+rand()*60
        const stain=c.createRadialGradient(x,v,0,x,v,13)
        stain.addColorStop(0,'#211606df')
        stain.addColorStop(1,'#60270700')
        c.fillStyle=stain
        c.fillRect(x-13,v-13,26,26)
        c.fillStyle='#31251f'
        c.beginPath()
        c.arc(x,v,2.6,0,7)
        c.fill()
      }
    }
  })
  const mat=new T.MeshStandardMaterial({
    map,normalMap:scan('wood_table_001').normalMap,normalScale:new T.Vector2(.35,.35),
    roughness:.98,metalness:0,envMapIntensity:.15,
  })
  mat.name='reclaimed timber'
  cache.set(variant,mat)
  return mat
}

// A board with grain at its true scale along its longest side.
export function board(parent: T.Object3D, at: [number, number, number], size: [number, number, number], wood: T.Material) {
  const geometry = new T.BoxGeometry(...size)
  const { position, normal, uv } = geometry.attributes
  const shift = Math.abs(Math.sin(at[0] * 7 + at[1] * 13 + at[2] * 29))
  for (let i = 0; i < uv.count; i++) {
    const face = [normal.getX(i), normal.getY(i), normal.getZ(i)].findIndex(v => Math.abs(v) > .5)
    const [long, short] = [0, 1, 2].filter(axis => axis !== face).sort((a, b) => size[b] - size[a])
    const point = [position.getX(i), position.getY(i), position.getZ(i)]
    uv.setXY(i, point[long] / 1.1 + shift, point[short] / .55 + shift * 3)
  }
  const made = new T.Mesh(geometry, wood)
  made.position.set(...at)
  parent.add(made)
  return made
}
