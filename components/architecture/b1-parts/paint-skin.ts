// Painted pictures laid over a part's own finish by world position. 'tone' keeps the part's colour and takes only the
// picture's wear (each pixel against the picture's average); 'shade' takes only its light and dark; 'colour' replaces
// the colour with the picture's.
import * as T from 'three'
import { weather, weathered } from './weather'
import { mirroredMap } from '../../../materials/painted'

// The average colour of each picture, linear.
const means = {
  stairtread: [.463, .466, .457], stairsoffit: [.582, .52, .274], stairrender: [.446, .41, .398], stairmosaic: [.477, .353, .299],
  stairpipe: [.61, .601, .592], basinglaze: [.684, .684, .662], doorpaint: [.316, .479, .485], toiletscreed: [.49, .491, .481],
  squatglaze: [.711, .71, .668], cisternscale: [.716, .688, .646], wallpeel: [.34, .422, .347], cornerceil: [.668, .673, .661],
  layerpaint: [.363, .424, .213], windowglass: [.295, .308, .286], canvasstripe: [.443, .514, .622], fanrust: [.628, .634, .629],
  ceillint: [.776, .767, .747], threadcone: [.404, .299, .236], veneer: [.403, .136, .053], dresssilk: [.467, .262, .243],
  plyboard: [.316, .369, .428], benchtop: [.501, .374, .277], stooltop: [.334, .305, .299], sewwall: [.455, .661, .658],
  clockdial: [.644, .643, .625], greentile: [.34, .631, .473], shelfplank: [.665, .497, .364], traybamboo: [.495, .341, .233],
  halfcurtain: [.284, .37, .463],
}
export type Painting = {
  picture: keyof typeof means,
  // Metres one copy covers, across and up; the world point where one starts.
  span: number | [number, number], origin?: [number, number],
  // How much of the picture shows, 0 to 1.
  mix: number, mode?: 'tone' | 'colour' | 'shade',
  // GLSL multiplying mix, to keep the picture to part of the surface.
  where?: string,
  // GLSL run afterwards, to tint or soil what the picture left.
  then?: string,
}

const n = (v: number) => v.toFixed(3)
function program({ picture, span, origin = [0, 0], mix, mode = 'tone', where = '1.', then = '' }: Painting) {
  const [sx, sy] = Array.isArray(span) ? span : [span, span], sampler = 'painted_' + picture
  const glsl = `{
    vec3 facing = abs(wearUp);
    vec2 on = facing.y >= facing.x && facing.y >= facing.z ? wearAt.xz : facing.x >= facing.z ? wearAt.zy : wearAt.xy;
    vec3 pic = texture2D(${sampler}, (on - vec2(${origin.map(n)})) / vec2(${n(sx)}, ${n(sy)})).rgb;
    float share = ${n(mix)} * clamp(${where}, 0., 1.);
    ${mode === 'colour' ? 'diffuseColor.rgb = mix(diffuseColor.rgb, pic, share);'
    : mode === 'shade' ? `diffuseColor.rgb *= mix(1., clamp(dot(pic, vec3(.2126, .7152, .0722)) / ${n(means[picture][0] * .2126 + means[picture][1] * .7152 + means[picture][2] * .0722)}, .15, 1.7), share);`
    : `diffuseColor.rgb *= mix(vec3(1.), clamp(pic / vec3(${means[picture].map(n)}), .15, 1.9), share);`}
    ${then}
  }`
  return { key: ['paint', picture, sx, sy, origin, mix, mode, where, then].join(' '), glsl, uniforms: { [sampler]: mirroredMap(picture) } }
}

/** Lays a picture on every mesh under root whose material passes the test. */
export function paint(root: T.Object3D, painting: Painting, test: (name: string) => boolean = () => true) {
  const { key, glsl, uniforms } = program(painting)
  weather(root, key, glsl, test, uniforms)
}

/** The same picture laid on one finish. */
export function paintedFinish<M extends T.Material>(source: M, painting: Painting): M {
  const { key, glsl, uniforms } = program(painting)
  return weathered(source, key, glsl, uniforms)
}
