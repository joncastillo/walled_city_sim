import * as T from 'three'

// Measured in bind millimetres. The two curves share a horizontal
// coordinate, 0 at the middle of the eye and 1 at 11 mm towards the ear.
export type LidShape = {
  lower: [centreX: number, baseY: number, tilt: number, rise: number]
  upper: [height: number, tilt: number, fall: number, fold: number]
}

// Let the upper rim just cover the lower. The old blink overshot on
// fitted faces, producing sharp triangles on the cheek when fully shut.
export function closeLid(shape: LidShape, x: number, y: number, travel: number) {
  const [centre, base, tilt, rise] = shape.lower
  const u = (Math.abs(x) * 1000 - centre) / 11
  if (Math.abs(u) >= 1.26 || travel > -.0003) return travel
  const stop = (base + (tilt + rise * u) * u - .8) / 1000
  return Math.min(0, Math.max(travel, stop - y))
}

export function lidCoordinates(shader: Parameters<T.Material['onBeforeCompile']>[0], shape: LidShape) {
  shader.uniforms.lowerRim = { value: new T.Vector4(...shape.lower) }
  shader.uniforms.upperRim = { value: new T.Vector4(...shape.upper) }
  const varying = 'varying vec3 lidPoint;\n'
  shader.vertexShader = varying + shader.vertexShader.replace('#include <morphtarget_vertex>', `
    #include <morphtarget_vertex>
    lidPoint = vec3(position.xy, transformed.y) * 1000.;
  `)
  shader.fragmentShader = varying + 'uniform vec4 lowerRim, upperRim;\n' + shader.fragmentShader
}

// The crease stays attached to the skin. The lash follows the moving
// margin. Both soften when narrower than a pixel.
export const fittedLid = `
  float x = (abs(lidPoint.x) - lowerRim.x) / 11.;
  vec2 y = lidPoint.yz - lowerRim.y;
  float cover = (1. - smoothstep(1.04, 1.34, abs(x))) * (1. - smoothstep(8., 12., abs(y.x - 5.)));
  cover *= 1. - smoothstep(32., 55., abs(p.y - 192.));
  float lower = (lowerRim.z + lowerRim.w * x) * x;
  float upper = upperRim.x + x * (upperRim.y - upperRim.z * x);
  float arc = upper + .83 + upperRim.w * smoothstep(-.6, 1., x);
  float width = max(.28, fwidth(y.x - arc) * .62);
  float d = (y.x - arc) / width;
  float ends = smoothstep(-.65, .08, x) * (1. - smoothstep(.85, 1.2, x));
  float creaseLight = (1. - smoothstep(.06, .81, lidClosure)) * cover * ends * (.28 / width);
  float valley = creaseLight * exp(-d * d);
  slope += vec2(.56 * x * sign(lidPoint.x), 1.) * (.57 * d * valley);

  // Sample adjacent skin below the eye instead of stretching the
  // open eye's painted detail into stripes as the fold rolls down.
  float shut = smoothstep(.03, .75, lidClosure);
  float dist = y.y - lower + .24;
  float outer = smoothstep(.55, .98, x) * (1. - smoothstep(1.1, 1.43, x));
  float oldFold = outer * (1. - smoothstep(.46, 1.6, abs(y.x - 9.1)));
  vec2 patchUv = vec2(vMapUv.x, (365. - .29 * dist) / 1200.);
  vec3 patchTone = textureLod(map, patchUv, 4.).rgb * diffuse;
  float shadow = .13 * (1. - smoothstep(0., 6., abs(dist)));
  float fill = shut * (.45 + .55 * smoothstep(-2., .8, dist));
  vec3 skin = patchTone * vec3(.997, .96, .946) * (1. - shadow);
  diffuseColor.rgb = mix(diffuseColor.rgb, skin, cover * max(.76 * oldFold, fill));
  diffuseColor.rgb *= 1. - vec3(.49, .57, .64) * valley;

  float edge = y.y - mix(upper, lower - .24, lidClosure);
  float stepSize = max(.23, fwidth(edge) * .65);
  float lash = 1. - smoothstep(.02, .5 + stepSize, abs(edge));
  float span = smoothstep(-1.1, -.78, x) * (1. - smoothstep(.78, 1.04, x));
  diffuseColor.rgb *= 1. - lash * (.8 + .11 * x) * span * shut * cover;
`
