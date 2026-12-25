import { alive } from '../../../../engine/ready-made/alive'
import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { crossHead } from '../../../../components/plumbing/bib-tap'
import { impactFilm } from '../../../../materials/impact-film'
import { glossy } from '../../../../materials/shop-reflection'

// Keep the centre clear and reflect more light towards the edges.
// Move small ridges down the stream without a second scene render.
function fallingWater(height: number) {
  const clock = { value: 0 }
  const material = glossy({
    color: '#9baba9', transparent: true, depthWrite: false, opacity: .16, shininess: 110,
  }, .53)
  material.onBeforeCompile = shader => {
    shader.uniforms.waterTime = clock
    shader.vertexShader = 'varying float ridge; uniform float waterTime;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float fall = 1.0 - uv.y;
      float phase = sqrt(.06 + fall) * 54. - waterTime * 24.;
      float wave = sin(phase) + .45 * cos(phase * 1.73);
      ridge = wave;
      transformed.xz *= 1.0 + fall * .095 * wave;
      transformed.x += .0015 * fall * sin(fall * 17.0 - waterTime * 7.0);
    `)
    shader.fragmentShader = 'varying float ridge;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = normalize(normal + .16 * ridge * mat3(viewMatrix)[1]);
    `).replace('#include <opaque_fragment>', `
      float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      diffuseColor.a += .72 * edge * edge + .28 * min(1.0, length(reflectedLight.directSpecular));
      #include <opaque_fragment>
    `)
  }
  return { mesh: new T.Mesh(new T.CylinderGeometry(.009,.005,height,12,36),material), clock }
}

// A spout that is left running, with no handle and no splash: from the mouth down to the given height. It moves only
// while it is in view.
export function fallingStream(mouth: T.Vector3, floor: number) {
  const height = mouth.y - floor, { mesh, clock } = fallingWater(height)
  mesh.position.copy(mouth).y -= height / 2
  // Its ripple moves points in its own space, so batching must not bake it into the world.
  mesh.userData.live = true
  mesh.onBeforeRender = () => { clock.value = performance.now() / 1000 }
  return mesh
}

// Both taps use the same turn, falling water, and ripples at the impact point.
// floor is the surface the water strikes. Give vessel, its radius, when that is water standing in a bucket.
export const runningWater = alive('running-water', (scene:T.Object3D, at:T.Vector3, end:T.Vector3, floor:number, open:boolean,
  vessel:number = 0) => {
  const basin = floor > .1 && !vessel
  const name = basin ? 'lane-basin-tap' : 'tap'
  const handle = new T.Group()
  handle.position.copy(at)
  scene.add(tag(handle, name))
  crossHead(handle)
  const height = end.y - floor
  const { mesh: stream, clock } = fallingWater(height)
  stream.position.copy(end)
  scene.add(tag(stream, name))
  const puddle = new T.Group()
  puddle.position.set(end.x,floor+.003,end.z)
  scene.add(tag(puddle, name))
  // Standing water in a vessel cannot mirror the pavement, so it takes the basin's film.
  const { mesh: pool, impact } = impactFilm(basin || vessel > 0, clock)
  puddle.add(pool)
  const spray = glossy({color:'#e4f2f4',transparent:true,depthWrite:false,opacity:.34},.3)
  const bead = new T.SphereGeometry(.002,6,5)
  const drops = Array.from({length:12},() => {
    const drop = new T.Mesh(bead,spray)
    scene.add(tag(drop, name))
    return drop
  })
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
    puddle.scale.set(basin ? .108*size : vessel || .44*size,1,basin ? .135*size : vessel || .58*size)
    impact.value = T.MathUtils.damp(impact.value,flow,6,dt)
    drops.forEach((drop,i)=>{
      const period = .165 + .066 * Math.sin(i * 17.7)
      const cycle = age / period + i * .618
      const t = (cycle % 1) * period
      const angle = i * 2.4 + Math.floor(cycle) * 1.72
      const radius = (.21 + .17 * Math.cos(i * 3.7)) * t * (basin || vessel ? .68 : 1)
      drop.visible = flow > (i + .5) / drops.length
      drop.position.set(end.x + radius * Math.cos(angle),floor + .004 + 4.905*t*(period-t),end.z + radius * Math.sin(angle))
    })
  }
  update(0)
  handle.name = basin ? 'basin-tap' : 'street-tap'
  handle.userData = { update, toggle:()=>{open=!open}, isOpen:()=>open }
}, { always: true })
