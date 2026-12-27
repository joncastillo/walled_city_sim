import { alive } from '../../../../../engine/ready-made/alive'
import { tag } from '../../../../../engine/tag'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { crossHead } from '../../../../components/plumbing/bib-tap'
import { impactFilm } from '../../../../materials/impact-film'
import { glossy } from '../../../../materials/shop-reflection'

// The stream leaves a half inch mouth at about 0.7 m/s and thins as gravity speeds it up.
const mouthRadius = .0095, mouthSpeed = .7

function streamShape(height: number) {
  const shape = new T.CylinderGeometry(1, 1, height, 18, Math.ceil(height * 150), true)
  const p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const h = height / 2 - p.getY(i)
    // The same flow through every level: the faster it falls, the narrower it is.
    const r = mouthRadius * (1 + 19.62 * h / mouthSpeed ** 2) ** -.25
    p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r)
  }
  return shape
}

// Keep the centre clear and reflect more light towards the edges. The column is never round: it leaves the
// mouth flattened and twisting, then swells, necks and wanders more the further it falls.
function fallingWater(height: number) {
  const clock = { value: 0 }, drop = { value: height }
  const material = glossy({
    color: '#b4c4c2', transparent: true, depthWrite: false, opacity: .17, shininess: 140, specular: '#d4d8d2',
  }, .58)
  material.onBeforeCompile = shader => {
    shader.uniforms.waterTime = clock
    shader.uniforms.waterDrop = drop
    const vary = 'varying float ridge, fallen; varying vec2 around;\n'
    shader.vertexShader = vary + 'uniform float waterTime, waterDrop;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float h = waterDrop * .5 - position.y;
      // Ripples ride down with the water, so they stretch as it gains speed.
      float age = (sqrt(${(mouthSpeed ** 2).toFixed(2)} + 19.62 * h) - ${mouthSpeed.toFixed(2)}) / 9.81;
      float phase = (age - waterTime) * 135.;
      float wave = sin(phase) + .45 * cos(phase * 1.73 + 1.3);
      float loose = smoothstep(.02, .5, h);
      ridge = wave;
      fallen = h;
      around = uv;
      float twist = h * 16. + .5 * sin(phase * .31);
      vec2 axis = vec2(cos(twist), sin(twist));
      float flat_ = .3 * exp(-h * 3.) * cos(h * 52.) + .12 * loose * sin(phase * .57);
      transformed.xz += flat_ * (axis * dot(transformed.xz, axis) * 2. - transformed.xz);
      transformed.xz *= 1. + (.035 + .27 * loose * loose) * wave;
      transformed.x += .0036 * loose * sin(phase * .43);
      transformed.z += .0027 * loose * cos(phase * .29 + 2.);
    `)
    shader.fragmentShader = vary + 'uniform float waterTime;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = normalize(normal + (.2 + .5 * min(.5, fallen)) * ridge * mat3(viewMatrix)[1]);
    `).replace('#include <opaque_fragment>', `
      float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      // Thin bright threads run down the column, and air drawn in whitens its lower end.
      float thread = pow(max(0., sin(around.x * 31.4 + sin(fallen * 41. - waterTime * 17.) * 1.8)), 10.);
      float air = smoothstep(.12, .55, fallen) * smoothstep(.2, 1.2, ridge);
      outgoingLight += vec3(.13, .15, .15) * thread + vec3(.16, .18, .18) * air;
      diffuseColor.a += .62 * edge * edge + .28 * min(1.0, length(reflectedLight.directSpecular))
        + .2 * thread + .26 * air;
      diffuseColor.a = min(diffuseColor.a, .92);
      #include <opaque_fragment>
    `)
  }
  return { mesh: new T.Mesh(streamShape(height), material), clock }
}

// The bubbles that crowd round the foot of a stream, in one mesh: most small, a few large, thinning outward.
function bubbles() {
  const r = random(419)
  const domes = Array.from({ length: 46 }, () => {
    const size = .0012 + r() ** 3 * .0032, away = .006 + r() ** 1.7 * .03, turn = r() * Math.PI * 2
    return new T.SphereGeometry(size, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)
      .translate(Math.cos(turn) * away, 0, Math.sin(turn) * away)
  })
  return mergeGeometries(domes)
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
  const froth = new T.Mesh(bubbles(), glossy({color:'#d5e2e2',transparent:true,depthWrite:false,opacity:.42},.4))
  froth.position.set(end.x, floor + .0036, end.z)
  scene.add(tag(froth, name))
  // The water heaped up round the foot of the stream.
  const heap = new T.Mesh(new T.LatheGeometry([[.017,0],[.011,.0015],[.0072,.006],[.0054,.012],[.0046,.019]]
    .map(([x,y]) => new T.Vector2(x,y)), 20), spray)
  heap.position.set(end.x, floor + .0038, end.z)
  scene.add(tag(heap, name))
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
    froth.visible = heap.visible = flow>.2
    froth.scale.set(flow, .8 + .35*Math.sin(age*31), flow)
    froth.rotation.y = .5*Math.sin(age*2.3) + .12*Math.sin(age*19)
    heap.scale.set(flow*(1 + .12*Math.sin(age*43)), flow*(1 + .28*Math.sin(age*29)), flow*(1 + .12*Math.cos(age*37)))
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
