import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import * as T from 'three'
import { box, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { coupling, saddle } from '../../../../../components/plumbing/pipe-fittings'
import { tag } from '../../../../../../engine/tag'
import { corners, turn } from '../../../survey/south'
import { turnWear } from './turn-wear'

export function passageTurn(g: T.Group, paving: T.Material, wall: T.Material) {
  const outline = new T.Shape(corners.map(p => new T.Vector2(p.x,-p.z)))
  for (const [y,depth,id] of [[-.08,.08,'lane-arrival-floor'],[3.18,.14,'lane-arrival-ceiling']] as const) {
    const geo = new T.ExtrudeGeometry(outline,{depth,bevelEnabled:false})
    geo.rotateX(-Math.PI/2)
    geo.translate(0,y,0)
    g.add(tag(new T.Mesh(geo,y<0 ? paving : wall),id))
  }
  let streak: T.MeshStandardMaterial | undefined
  const weep = () => streak ??= new T.MeshStandardMaterial({ roughness: .7, transparent: true, depthWrite: false, map: canvasMap(64,256,c => {
    const r = random(57)
    for (let i = 0; i < 70; i++) {
      const x = 32+(r()-.5)*(r()*56), long = 30+r()*r()*220, width = .6+r()*r()*5
      const fade = c.createLinearGradient(0,0,0,long)
      fade.addColorStop(0,`rgba(${96+r()*40},${48+r()*24},18,${.25+r()*.5})`)
      fade.addColorStop(1,'rgba(110,62,24,0)')
      c.fillStyle = fade
      c.fillRect(x-width/2,r()*14,width,long)
    }
  }) })
  for (const side of [-1,1]) {
    const path = turn(side)
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], dx=b.x-a.x, dz=b.z-a.z, length=Math.hypot(dx,dz)
      const face = new T.Group()
      face.position.set((a.x+b.x)/2,0,(a.z+b.z)/2)
      face.rotation.y = -Math.atan2(dz,dx)
      g.add(face)
      // Keep the return beside No. 4 below the pipes. Split at the elbow
      // and clip the plaster wear with the two remaining pieces of wall.
      const toe = side < 0 && i === 2 ? (12.34-a.x)/dx : 0
      const heel = side < 0 && i === 1 ? (11.10-a.x)/dx : 1
      const solid = length * (heel-toe)
      const offset = length * (toe+heel-1)/2
      const pier = new T.Group()
      pier.position.x = offset
      face.add(pier)
      tag(box(pier,[0,1.6,side*.1],[solid+.018,3.2,.2],wall),'lane-arrival-wall')
      if (side < 0) tag(box(face,[i === 1 ? solid/2 : -solid/2,2.75,side*.1],
        [length-solid+.018,.9,.2],wall),'lane-arrival-wall')
      for (const [y,tone] of [[2.4,'#6b4a35'],[2.52,'#5d665c']] as const) {
        const material = aged(tone), out = -side*.048, from = face.children.length
        rod(face,[-length/2,y,out],[length/2,y,out],.035,material,16)
        coupling(face,[(y-2.46)*length*3,y,out],'x',.035,material)
        for (let x = -length/2+.14; x < length/2-.05; x += .85) saddle(face,[x,y,out],'x',.035,side*Math.PI/2)
        // At the two ends of the run the pipe turns into the wall through a collar, not stopping in a cut disc.
        for (const [end,way] of [...(i===1?[[-length/2,1]]:[]),...(i===path.length-1?[[length/2,-1]]:[])]) {
          const curve = new T.QuadraticBezierCurve3(new T.Vector3(end+way*.07,y,out),new T.Vector3(end+way*.002,y,out),new T.Vector3(end+way*.002,y,side*.03))
          face.add(new T.Mesh(new T.TubeGeometry(curve,14,.035,16),material))
          coupling(face,[end+way*.085,y,out],'x',.035,material)
          const collar = new T.Mesh(new T.CylinderGeometry(.062,.07,.012,20).rotateX(Math.PI/2),material)
          collar.position.set(end+way*.002,y,-side*.005)
          face.add(collar)
        }
        // Rust run down the plaster from the coupling and the clamps, where the joints weep.
        for (const x of [(y-2.46)*length*3, ...(y<2.5 ? [-length/2+.14+.85] : [])]) if (Math.abs(x) < length/2-.08) {
          if (Math.abs(x-offset) > solid/2-.06) continue
          const run = new T.Mesh(new T.PlaneGeometry(.14,y<2.5?.62:.4),weep())
          run.position.set(x,y-(y<2.5?.34:.23),-side*(y<2.5?.0025:.0035))
          if (side>0) run.rotation.y = Math.PI
          face.add(run)
        }
        for (const part of face.children.slice(from)) tag(part,'lane-passage-pipes')
      }
      turnWear(pier, solid, -side, 7 + i * 2 + (side > 0 ? 1 : 0))
    }
    const post = side < 0 ? { x: 10.98, z: path[1].z-.11 } : path[1]
    tag(rod(g,[post.x,0,post.z],[post.x,3.18,post.z],.065,'#634739',10),'pipe')
  }
}
