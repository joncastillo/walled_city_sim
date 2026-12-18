import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { glossy } from '../../../../materials/shop-reflection'

// Keep the centre clear and reflect more light towards the edges.
// Move small ridges down the stream without a second scene render.
function fallingWater(height: number) {
  const clock = { value: 0 }
  const material = glossy({
    color: '#d9edf1', transparent: true, depthWrite: false, opacity: .095, shininess: 110,
  }, .34)
  material.onBeforeCompile = shader => {
    shader.uniforms.waterTime = clock
    shader.vertexShader = 'uniform float waterTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float fall = 1.0 - uv.y;
      float wave = sin(fall * 51.0 - waterTime * 16.0);
      transformed.xz *= 1.0 + fall * .095 * wave;
      transformed.x += .0015 * fall * sin(fall * 17.0 - waterTime * 7.0);
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      diffuseColor.a += .72 * edge * edge + .28 * min(1.0, length(reflectedLight.directSpecular));
      #include <opaque_fragment>
    `)
  }
  return { mesh: new T.Mesh(new T.CylinderGeometry(.009,.005,height,12,36),material), clock }
}

// Both taps use the same turn, falling water, and ripples at the impact point.
export function runningWater(scene:T.Scene, at:T.Vector3, end:T.Vector3, floor:number, open:boolean) {
  const handle = new T.Group()
  handle.position.copy(at)
  scene.add(handle)
  rod(handle,[-.052,0,0],[.052,0,0],.012,'#a58955',16)
  rod(handle,[0,-.012,0],[0,.012,0],.015,'#bc8755',16)
  const height = end.y - floor
  const { mesh: stream, clock } = fallingWater(height)
  stream.position.copy(end)
  scene.add(stream)
  const puddle = new T.Group()
  puddle.position.set(end.x,floor+.003,end.z)
  scene.add(puddle)
  const pool = new T.Mesh(new T.CircleGeometry(1,64), new T.MeshPhongMaterial({
    color:'#628d9b', transparent:true, opacity:.27, depthWrite:false, shininess:100, specular:'#e1e8e9',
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
  const spray = glossy({color:'#e4f2f4',transparent:true,depthWrite:false,opacity:.52},.3)
  const bead = new T.SphereGeometry(.003,5,4)
  const drops = Array.from({length:12},() => {
    const drop = new T.Mesh(bead,spray)
    scene.add(drop)
    return drop
  })
  const basin = floor > .1
  let flow = open ? 1 : 0, level = open ? .38 : 0, age = 0
  function update(dt:number) {
    age += dt
    clock.value = age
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
      const t = (age*(3.2 + (i%4)*.32)+i/12)%1
      const radius = (.054+.07*(i%3)/2)*t*(basin ? .54 : 1)
      drop.visible = flow > (i + .5) / drops.length
      drop.position.set(end.x+radius*Math.cos(i*2.4),floor+.004+(.11+.035*(i%4))*t*(1-t),end.z+radius*Math.sin(i*2.4))
    })
  }
  update(0)
  handle.name = basin ? 'basin-tap' : 'street-tap'
  handle.userData = { update, toggle:()=>{open=!open}, isOpen:()=>open }
}
