import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { box, rod, wire } from '../../../../engine/objects'
import url from './trade-props-noodle.glb?url'

// Shapes cleaned from drafts by tools-project/blender/b1/draft-props.py. Until loaded, the box-and-rod machines stand.
const shapes = new Map<string, T.Object3D>()
export async function loadNoodleMachines() {
  if (shapes.size) return
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const shape of [...scene.children]) shapes.set(shape.name, shape)
}
function machine(name: string, cast: T.Material, steel: T.Material) {
  const shape = shapes.get(name)
  if (!shape) return null
  const paint = (color: string, roughness: number, metalness: number) => new T.MeshStandardMaterial({ color, roughness, metalness, map: (cast as T.MeshStandardMaterial).map })
  const materials: Record<string, T.Material> = { 'draft-cast': cast, 'draft-steel': steel, 'draft-rust': paint('#7a4a34', .6, .5), 'draft-cream': paint('#e8d8a8', .55, 0), 'draft-wood': paint('#8a4a2c', .5, 0) }
  const piece = shape.clone(), g = new T.Group()
  piece.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.geometry = o.geometry.clone()
    o.material = materials[(o.material as T.Material).name] ?? cast
  })
  piece.rotation.y = -Math.PI / 2 // the draft's front turned to the bench front, -X
  g.add(piece)
  return g
}

// Bench origin in metres, front faces -X. Preview with ?start=workshop.
export function mixer(cast:T.Material,steel:T.Material) {
  const drafted=machine('mixer',cast,steel)
  if(drafted)return drafted
  const g=new T.Group()
  function body(x:number,y:number,w:number,h:number,d:number,r:number){
    const part=new T.Mesh(new RoundedBoxGeometry(w,h,d,3,r),cast)
    part.position.set(x,y,0)
    g.add(part)
  }
  body(0,.039,.51,.078,.328,.023)
  body(.175,.325,.121,.55,.152,.026)
  body(.045,.583,.514,.207,.236,.081)
  body(.045,.59,.519,.014,.24,.006)
  for(const side of [-1,1]){
    rod(g,[.17,.206,side*.052],[-.07,.18,side*.162],.019,cast,10)
    rod(g,[-.07,.18,side*.147],[-.07,.18,side*.184],.026,steel,10)
  }
  rod(g,[-.077,.445,0],[-.077,.49,0],.101,steel,24)
  rod(g,[-.077,.296,0],[-.077,.445,0],.019,steel,12)
  wire(g,[[-.077,.3,0],[-.112,.27,.02],[-.15,.184,.03],[-.089,.14,.056],[-.031,.15,.01]],.011,steel)
  const profile=[[0,.08],[.086,.08],[.117,.106],[.146,.185],[.157,.31],
    [.164,.314],[.157,.319],[.151,.311],[.139,.185],[.108,.11],[0,.09]]
  const bowl=new T.Mesh(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32),steel)
  bowl.position.x=-.077
  g.add(bowl)
  rod(g,[.125,.55,.109],[.125,.55,.132],.052,'#383729',18)
  rod(g,[.125,.55,.136],[.049,.512,.142],.009,steel)
  rod(g,[.045,.501,.14],[.045,.501,.177],.018,'#442b20')
  return g
}

export function cutter(frame:T.Material,steel:T.Material){
  const drafted=machine('cutter',frame,steel)
  if(drafted)return drafted
  const g=new T.Group()
  const brass=new T.MeshStandardMaterial({color:'#b49553',metalness:.36,roughness:.48})
  for(const s of [-1,1]){
    const z=s*.132
    box(g,[0,.015,z],[.218,.03,.041],frame)
    for(const x of [-.086,.086])rod(g,[x,.027,z],[x*.44,.246,z],.017,frame,8)
    box(g,[0,.24,z],[.19,.113,.032],frame)
    box(g,[0,.337,z],[.17,.081,.009],steel)
    box(g,[.074*s,.337,0],[.008,.089,.26],steel).rotation.z=-s*.27
    const x=s*.039
    rod(g,[x,.25,-.153],[x,.25,.153],.037,brass,20)
    rod(g,[x,.25,.15],[x,.25,.169],.035,steel,16)
    for(let i=0;i<12;i++){
      const a=(i+(s<0 ? .5 : 0))*Math.PI/6
      box(g,[x+.037*Math.cos(a),.25+.037*Math.sin(a),.16],[.009,.012,.016],steel).rotation.z=a
    }
  }
  rod(g,[-.039,.25,.17],[-.039,.25,.193],.012,steel)
  rod(g,[-.039,.25,.193],[-.139,.152,.193],.009,steel)
  rod(g,[-.139,.152,.185],[-.139,.152,.279],.017,'#77452c')
  return g
}
