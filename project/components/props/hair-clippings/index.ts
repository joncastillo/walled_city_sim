import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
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

// Curled locks heaped where the broom left them: cut hair falls and is swept in bunches, not single hairs.
// Metres; the pivot is the middle of the heap on the floor.
export function hairHeap(width = .42, depth = .28, height = .035, count = tier === 'low' ? 600 : 1600, seed = 625) {
  const r = random(seed), strands: T.BufferGeometry[] = []
  const BUNCH = 8
  for (let n = 0; n < count / BUNCH; n++) {
    const a = r() * Math.PI * 2, d = r() ** .95
    const x = Math.cos(a) * d * width / 2, z = Math.sin(a) * d * depth / 2
    // Higher in the middle, thinning to flat locks at the edge.
    const y = .0012 + (.4 + r() * .6) * height * Math.max(0, 1 - d * d)
    const turn = r() * Math.PI * 2, long = .028 + r() * .038, curl = (r() - .5) * .055, dip = r() * .007
    for (let i = 0; i < BUNCH; i++) {
      // The strands of a lock were cut together: they lie side by side and part towards one end.
      const side = (i / BUNCH - .5) * .008 + (r() - .5) * .004, fray = (r() - .5) * .024, own = long * (.75 + r() * .4)
      const at = (t: number, bend: number, lift: number) => {
        const off = bend + side + fray * Math.max(0, t) * 2
        return new T.Vector3(x + Math.cos(turn) * own * t - Math.sin(turn) * off,
          Math.max(.0007, y + lift + side * .2), z + Math.sin(turn) * own * t + Math.cos(turn) * off)
      }
      const path = new T.CatmullRomCurve3([at(-.5, 0, -dip), at(-.1, curl * .7, r() * .003), at(.25, curl * .55, .001), at(.5, -curl * .2, -dip)])
      strands.push(new T.TubeGeometry(path, 4, .0003 + r() * .0003, 3))
    }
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
  const heap = new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ map, roughness: .42, metalness: 0 }))
  heap.add(shade(width, depth))
  return heap
}

// The floor darkens under a heap, fading to nothing at its edge. It lies 3 mm below the pivot, so set the heap at
// least 4 mm above its floor.
function shade(width: number, depth: number) {
  const map = canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 6, 64, 64, 63)
    fade.addColorStop(0, '#000000a0')
    fade.addColorStop(.55, '#00000060')
    fade.addColorStop(1, '#00000000')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(width * 1.1, depth * 1.1),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -.003
  return mesh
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
