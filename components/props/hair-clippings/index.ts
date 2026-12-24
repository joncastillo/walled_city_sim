import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

type Scatter = (random: () => number) => [x: number, z: number]

// Offsets in metres from the patch centre. Preview with ?start=sweep.
export function clippings(width:number, depth:number, count:number, seed:number, scatter:Scatter) {
  const r=random(seed)
  const px=420
  const map=canvasMap(Math.ceil(width*px),Math.ceil(depth*px),c=>{
    c.translate(width*px/2,depth*px/2)
    c.scale(px,px)
    c.lineCap='round'
    for(let i=0;i<count;i++){
      const [x,z]=scatter(r)
      c.save()
      c.translate(x,z)
      c.rotate(r()*Math.PI*2)
      const bundle=1+Math.floor(r()**3*16)
      const length=.012+r()*.052, curl=(r()-.5)*.04
      for(let j=0;j<bundle;j++){
        const a=(r()-.5)*.022, b=(r()-.5)*.017
        c.beginPath()
        c.moveTo(a,b)
        c.quadraticCurveTo(a+length*.55,b+curl,a+length*(.55+.6*r()),b+(r()-.5)*.02)
        c.strokeStyle=j%3?'#201712cc':'#372920b0'
        c.lineWidth=.001+r()*.002
        c.stroke()
      }
      c.restore()
    }
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth),
    new T.MeshLambertMaterial({map,transparent:true,depthWrite:false}))
  mesh.rotation.x=-Math.PI/2
  return mesh
}

// Curled locks heaped where the broom left them. Metres; the pivot is the middle of the heap on the floor.
export function hairHeap(width = .42, depth = .28, height = .035, count = 520, seed = 625) {
  const r = random(seed), strands: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = r() ** .9
    const x = Math.cos(a) * d * width / 2, z = Math.sin(a) * d * depth / 2
    // Higher in the middle, thinning to single hairs at the edge.
    const y = .0012 + r() * height * Math.max(0, 1 - d * d)
    const turn = r() * Math.PI * 2, long = .018 + r() * .035, curl = (r() - .5) * .04
    const at = (t: number, bend: number, lift: number) => new T.Vector3(x + Math.cos(turn) * long * t - Math.sin(turn) * bend,
      Math.max(.001, y + lift), z + Math.sin(turn) * long * t + Math.cos(turn) * bend)
    const path = new T.CatmullRomCurve3([at(-.5, 0, -.003), at(-.1, curl, r() * .006), at(.25, curl * .6, 0), at(.5, -curl * .4, -.004)])
    strands.push(new T.TubeGeometry(path, 6, .00045 + r() * .0005, 3))
  }
  const map = canvasMap(64, 64, c => {
    c.fillStyle = '#1c130e'
    c.fillRect(0, 0, 64, 64)
    const q = random(seed + 1)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = q() < .5 ? '#3d2a1c' : q() < .9 ? '#080605' : '#8a7a68'
      c.fillRect(q() * 64, q() * 64, 4 + q() * 20, 1)
    }
  })
  return new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ map, roughness: .42, metalness: 0 }))
}

// One snipped pinch of hair to scatter as instances: a few fine strands curling from nearly the same cut.
// It lies flat on y = 0, about 45 mm across.
export function hairTuft(seed = 7, strands = 9) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  for (let i = 0; i < strands; i++) {
    const turn = (r() - .5) * 1.3, long = .022 + r() * .03, curl = (r() - .3) * .02, aside = (r() - .5) * .009
    const at = (t: number, bend: number, y: number) => new T.Vector3(Math.cos(turn) * long * (t - .5) - Math.sin(turn) * bend,
      y, Math.sin(turn) * long * (t - .5) + Math.cos(turn) * bend + aside)
    const path = new T.CatmullRomCurve3([at(0, 0, .0008), at(.35, curl * .7, .0009 + r() * .003), at(.7, curl, .0009),
      at(1, curl * .4 + (r() - .5) * .008, .0008 + r() * .004)])
    parts.push(new T.TubeGeometry(path, 6, .00045 + r() * .00035, 3))
  }
  return mergeGeometries(parts)
}
