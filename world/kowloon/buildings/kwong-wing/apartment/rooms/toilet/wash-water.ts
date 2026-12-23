import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { tier } from '../../../../../../../engine/quality'
import { random, rod } from '../../../../../../../engine/objects'
import { metal } from '../../../../../../../components/household/fittings'

let surface: T.Material
function storedWater() {
  if (surface) return surface
  const map = canvasMap(192, 192, c => {
    const r = random(90)
    const gradient = c.createRadialGradient(96, 96, 20, 96, 96, 96)
    gradient.addColorStop(0, '#c8d3cf')
    gradient.addColorStop(.86, '#a5babb')
    gradient.addColorStop(.96, '#889d9c')
    gradient.addColorStop(1, '#f0f1e8')
    c.fillStyle = gradient
    c.fillRect(0, 0, 192, 192)
    for (let i = 0; i < 17; i++) {
      c.strokeStyle = i % 2 ? '#e7ece92d' : '#52686b29'
      const a = r() * 6
      c.beginPath()
      c.arc(127, 86, 37 + r() ** 2 * 99, a, a + r() * .76)
      c.stroke()
    }
  })
  surface = new T.MeshPhongMaterial({
    map, transparent: true, opacity: .24, depthWrite: false,
    shininess: 85, specular: '#dae4e8',
  })
  // Map coordinates span the 282 mm waterline. At either contact edge,
  // bend the reflection up towards the plastic over the last few mm.
  surface.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec2 at = (vMapUv - 0.5) * 0.282;
      vec2 fromCup = at - vec2(0.045, 0.015);
      float edge = 0.141 - length(at);
      float gap = length(fromCup) - 0.054;
      float rim = 1.0 - smoothstep(0.0, 0.0035, min(edge, gap));
      vec2 slope = 0.035 * cos(340.0 * gap) * normalize(fromCup) * exp(-gap * 18.0);
      slope += rim * 0.52 * (edge < gap ? -normalize(at) : normalize(fromCup));
      vec3 n = normalize(normal + mat3(viewMatrix) * vec3(slope.x, 0.0, -slope.y));
      vec3 eye = normalize(vViewPosition);
      float grazing = 1.0 - clamp(dot(n, eye), 0.0, 1.0);
      float fresnel = 0.02 + 0.98 * pow(grazing, 5.0);
      float shine = smoothstep(0.82, 0.98, dot(reflect(-eye, n), normalize(vec3(-0.8,0.7,0.3))));
      outgoingLight += vec3(0.54, 0.63, 0.68) * (fresnel + shine * 0.34 + rim * 0.12);
      diffuseColor.a = min(0.94, 0.14 + fresnel + shine * 0.27 + rim * 0.33);
      #include <opaque_fragment>
    `)
  }
  return surface
}

// Water meets the floating dipper at 21 mm up its sloping side. Leave the
// inside of the dipper dry and keep a meniscus visible along the bucket.
export function pailWater(g: T.Group, x: number, y: number, z: number) {
  const sides = tier === 'low' ? 10 : 28
  const water = new T.Shape()
  const cup = new T.Path()
  const radius = .05 + .013 * .021 / .068
  for (let i = 0; i < sides; i++) {
    const angle = i * Math.PI * 2 / sides
    const dx = Math.sin(angle), dz = Math.cos(angle)
    water[i ? 'lineTo' : 'moveTo'](.141 * dx, -.141 * dz)
    cup[i ? 'lineTo' : 'moveTo'](.045 - radius * dx, .015 - radius * dz)
  }
  water.closePath()
  cup.closePath()
  water.holes.push(cup)
  const geo = new T.ShapeGeometry(water)
  const { position, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + position.getX(i) / .282, .5 + position.getY(i) / .282)
  const pool = new T.Mesh(geo, storedWater())
  pool.rotation.x = -Math.PI / 2
  pool.position.set(x, y + .244, z)
  pool.name = 'Stored water'
  g.add(pool)
  for (const side of [-1, 1]) {
    rod(g, [x + .145 * side, y + .25, z], [x + .157 * side, y + .25, z], .014, '#913625')
    rod(g, [x + .157 * side, y + .25, z], [x + .161 * side, y + .25, z], .008, metal('#7b705e'))
  }
}
