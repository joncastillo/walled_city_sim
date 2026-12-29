import * as T from 'three'
import type { PortraitFit } from './fit-surface'

// Blocked light at each vertex in the bind pose. The same vertices move
// with the eyelids and jaw. Preserve some red light under shallow skin.
export function shade(material: T.MeshPhysicalMaterial, geometry: T.BufferGeometry, map: Uint8Array, boy: boolean, warmth: number) {
  if (geometry.attributes.position.count !== map.length) return
  const colour = new Float32Array(map.length * 3)
  const point = geometry.attributes.position
  const bell = (d: number) => Math.exp(-d * d)
  for (let i = 0; i < map.length; i++) {
    const depth = Math.min(192, map[i])
    // Align the two child rigs at the eye line. The lips and nose
    // still sit a little higher on the shorter head.
    const x = Math.abs(point.getX(i)), y = point.getY(i) + (boy ? .146 : 0), z = point.getZ(i) + (boy ? .037 : 0)
    const cheek = bell((x - .03) / .016) * bell((y - 1.184) / .013)
    const lip = bell(x / .019) * bell((y - (boy ? 1.165 : 1.159)) / .007)
    const nose = bell(x / .009) * bell((y - (boy ? 1.182 : 1.176)) / .008)
    const ear = T.MathUtils.smoothstep(x, .054, .062) * bell((y - 1.194) / .024)
    const front = 1 - T.MathUtils.smoothstep(z, -.015, .001)
    const flush = warmth * (front * (.7 * cheek + .48 * nose + 1.2 * lip) + .54 * ear)
    colour[i * 3] = (1 - depth * (.68 / 255)) * (1 + .154 * flush)
    colour[i * 3 + 1] = (1 - depth * (.82 / 255)) * (1 - .05 * flush)
    colour[i * 3 + 2] = (1 - depth * (.86 / 255)) * (1 + .075 * flush)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
  material.vertexColors = true
  material.needsUpdate = true
}

// Spread the diffuse term near grazing angles, with a little more travel in
// red. Specular reflections and shadows still follow the unmodified light.
export function skinLight(fragment: string) {
  const light = T.ShaderChunk.lights_physical_pars_fragment.replace(
    'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
    `
      vec3 width = vec3(.55, .47, .41);
      vec3 wrap = clamp((dot(geometryNormal, directLight.direction) + width) / (1. + width), 0., 1.);
      reflectedLight.directDiffuse += wrap * directLight.color * BRDF_Lambert(material.diffuseColor);
    `,
  )
  return fragment.replace('#include <lights_physical_pars_fragment>', light)
}

export function softenPaint(shader: Parameters<T.Material['onBeforeCompile']>[0], amount: number) {
  // Filter coarse pigment in the Krea paintings before applying
  // individual brow strokes, moving skin relief and pore detail.
  shader.uniforms.castPigment = { value: amount }
  shader.fragmentShader = 'uniform float castPigment;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
    #include <map_fragment>
    vec2 pigmentUV = abs(vMapUv * 1200. - vec2(600.,140.));
    float brow = 1. - smoothstep(.66,1.,length((pigmentUV - vec2(82.,156.)) / vec2(68.,27.)));
    float cheeks = 1. - smoothstep(.57,1.,length((pigmentUV - vec2(75.,254.)) / vec2(115.,166.)));
    float rim = smoothstep(.61,1.,length((pigmentUV - vec2(83.,197.)) / vec2(52.,24.)));
    float lips = smoothstep(.63,1.,length((pigmentUV - vec2(0.,346.)) / vec2(87.,39.)));
    float nasal = smoothstep(.45,.84,length((pigmentUV - vec2(0.,274.)) / vec2(68.,55.)));
    float nearView = 1. - smoothstep(1.4,3.5,length(vViewPosition));
    float amount = max(.89 * brow, castPigment * cheeks * rim * lips * nasal);
    float size = float(textureSize(map,0).x);
    vec3 pigment = textureLod(map, vMapUv, log2(size / 384.) + brow * .63).rgb;
    diffuseColor.rgb = mix(diffuseColor.rgb, pigment * diffuse, amount * nearView);
  `)
}

// Coordinates on the shared 1200 pixel atlas.
export function browStrokes(pen: CanvasRenderingContext2D, next: () => number,
  shape: NonNullable<PortraitFit['krea']>['brow'], side: number, eye: number) {
  const [height, arch, tilt, density] = shape
  for (let i = 0; i < 243; i++) {
    const u = next() * 2 - 1, end = (u + 1) * .5
    const spread = (next() + next() - 1) * (8.5 - 4 * u)
    const x = eye + side * (u * 45 - 4)
    const y = height + arch * u * u + tilt * u + spread
    const length = 3 + next() * 8 + 3.6 * end
    const high = 2.4 + 3 * next() - 5.4 * end ** 2
    pen.lineWidth = .41 + next() * .86
    pen.strokeStyle = 'rgba(204,161,0,' + density * (.9 - .58 * Math.abs(u) ** 3) + ')'
    pen.beginPath()
    pen.moveTo(x, y)
    pen.quadraticCurveTo(x + side * length * .45, y - high * .83 - 1, x + side * length, y - high)
    pen.stroke()
  }
}
