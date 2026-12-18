import * as T from 'three'
import { rod } from '../../../../engine/objects'

// Both taps use the same turn, falling water, and ripples at the impact point.
export function runningWater(scene:T.Scene, at:T.Vector3, end:T.Vector3, floor:number, open:boolean) {
  const handle = new T.Group()
  handle.position.copy(at)
  scene.add(handle)
  rod(handle,[-.052,0,0],[.052,0,0],.012,'#a58955',16)
  rod(handle,[0,-.012,0],[0,.012,0],.015,'#bc8755',16)
  const height = end.y - floor
  const stream = new T.Mesh(new T.CylinderGeometry(.01,.006,height,9),
    new T.MeshPhongMaterial({ color:'#cce5ed',transparent:true,opacity:.72,shininess:90 }))
  stream.position.copy(end)
  scene.add(stream)
  const puddle = new T.Group()
  puddle.position.set(end.x,floor+.003,end.z)
  scene.add(puddle)
  const pool = new T.Mesh(new T.CircleGeometry(1,64), new T.MeshPhongMaterial({
    color:'#628d9b', transparent:true, opacity:.56, depthWrite:false, shininess:100, specular:'#e1e8e9',
  }))
  pool.rotation.x = -Math.PI/2
  puddle.add(pool)
  const p = pool.geometry.attributes.position
  for (let i=1;i<p.count;i++) {
    const a = Math.atan2(p.getY(i),p.getX(i))
    const r = .9+.06*Math.sin(5*a)+.04*Math.cos(9*a)
    p.setXY(i,p.getX(i)*r,p.getY(i)*r)
  }
  const ripples = [0,1,2].map(() => {
    const ring = new T.Mesh(new T.RingGeometry(.96,1,40),
      new T.MeshBasicMaterial({color:'#e9fcff',transparent:true,depthWrite:false}))
    ring.rotation.x = -Math.PI/2
    ring.position.y = .002
    puddle.add(ring)
    return ring
  })
  const drops = Array.from({length:12},() => {
    const drop = new T.Mesh(new T.SphereGeometry(.003,5,4),stream.material)
    scene.add(drop)
    return drop
  })
  const basin = floor > .1
  let flow = open ? 1 : 0, level = open ? .38 : 0, age = 0
  function update(dt:number) {
    age += dt
    flow = T.MathUtils.damp(flow,open ? 1 : 0,14,dt)
    level = T.MathUtils.clamp(level + (flow>.12 ? .16 : -.24)*dt,0,1)
    handle.rotation.y = (1-flow)*1.54 + (basin ? Math.PI/2 : 0)
    stream.visible = flow>.012
    stream.scale.set(Math.sqrt(flow),1,Math.sqrt(flow))
    stream.position.y = end.y-height/2
    puddle.visible = level>.001
    const size = Math.sqrt(level)
    puddle.scale.set(basin ? .108*size : .44*size,1,basin ? .135*size : .58*size)
    ripples.forEach((ring,i)=>{
      const t = (age*1.34+i/3)%1
      ring.scale.setScalar(.04+.78*t)
      ring.material.opacity = flow*.76*(1-t)
    })
    drops.forEach((drop,i)=>{
      const t = (age*4+i/12)%1
      const radius = (.054+.07*(i%3)/2)*t*(basin ? .54 : 1)
      drop.visible = stream.visible
      drop.position.set(end.x+radius*Math.cos(i*2.4),floor+.014+.18*t*(1-t),end.z+radius*Math.sin(i*2.4))
    })
  }
  update(0)
  handle.name = basin ? 'basin-tap' : 'street-tap'
  handle.userData = { update, toggle:()=>{open=!open}, isOpen:()=>open }
}
