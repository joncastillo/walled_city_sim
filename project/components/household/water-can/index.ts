import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { footShade, paintedMark, polythene } from './finish'
import url from './water-can.glb?url'
import { mouth, neckGeometry, sunkAt, tankGeometry } from './tank'

let model:T.Group
// The dark inside the neck, seen when the cap is off.
const inside=new T.MeshStandardMaterial({color:'#170d0a',roughness:.15})

// The grip and cap come from the model file; tank.ts takes the place of its body and neck.
export async function loadWaterCan(){
  if(model) return
  const {scene}=await new GLTFLoader().loadAsync(url)
  ;(scene.getObjectByName('Tank') as T.Mesh).geometry=tankGeometry()
  ;(scene.getObjectByName('Spout') as T.Mesh).geometry=neckGeometry()
  model=scene
}

// The mark follows the face, over the ridges of the cross, a hair proud of it.
function brushed(text:string){
  const shape=new T.PlaneGeometry(.098,.037,64,24).translate(0,.214,0)
  const at=shape.attributes.position
  for(let i=0;i<at.count;i++) at.setZ(i,.083-sunkAt(at.getX(i),at.getY(i))+.0007)
  shape.computeVertexNormals()
  return new T.Mesh(shape,paintedMark(text))
}

// Floor origin, front faces +Z. mark is brushed above the moulded cross. water is its height inside, in metres.
export function waterCan(color = '#a63926', mark = '', water = .15, grounded = true) {
  const g=model.clone()
  const plastic=polythene(color,water), cap=polythene('#3a342b',0)
  g.traverse(obj=>{
    if(!(obj instanceof T.Mesh)) return
    obj.geometry=obj.geometry.clone()
    obj.material=obj.name.startsWith('Cap') ? cap : plastic
  })
  const opening = new T.CircleGeometry(mouth.radius, mouth.sides).rotateX(-Math.PI / 2)
  const throat = new T.Mesh(opening, inside)
  throat.position.set(mouth.x, mouth.height, 0)
  g.add(throat)
  if (mark) g.add(brushed(mark))
  if (!grounded) return g
  const placed = new T.Group()
  g.position.y = .0006
  placed.add(g, footShade())
  return placed
}
