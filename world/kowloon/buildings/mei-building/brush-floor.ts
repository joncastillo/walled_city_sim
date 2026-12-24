// The brush works' floor on 9 / F: an old trowelled screed, patched and cracked, worn pale where people walk, black
// with oil by the wheels and glue by the benches, with fibre dust and clippings trodden into drifts where the work
// is done. Painted onto the building's own slab, so its baked light stays; the litter lies on it. Inferred.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { weathered } from '../../../../components/architecture/b1-parts/weather'
import { random } from '../../../../engine/objects'
import { floorY, inner, stair } from './plan'

// Plan positions, metres in building coordinates: the benches, the two wheels and the tester.
const work = [[-5.35, -1.08], [-3.9, -1.08], [-7.75, 1.37], [-4.7, -1.5], [-2.3, -.1]]
const oil = [[-1.95, 1.7, .3], [-6.3, -1.72, .26], [-5.7, -.75, .12], [-3.5, -.6, .09], [-7.3, 1.9, .14]]

const vec = (list: number[][]) => list.map(v => 'vec' + v.length + '(' + v.map(n => n.toFixed(2)).join(',') + ')')
const array = (name: string, type: string, list: number[][]) =>
  type + ' ' + name + '[' + list.length + '];' + vec(list).map((v, i) => name + '[' + i + '] = ' + v + ';').join('')

const glsl = `
  if (wearUp.y > .7) {
    vec2 p = wearAt.xz;
    float broad = wFbm(wearAt * 1.7 + 3.), middle = wFbm(wearAt * 6.5 + 19.), fine = wFbm(wearAt * 34.);
    float grit = wNoise(wearAt * 190.);
    ${array('work', 'vec2', work)}
    ${array('oil', 'vec3', oil)}
    // Trowel arcs left in the screed, and its pitted sand.
    float arcs = wNoise(vec3(length(p - vec2(-6.5, 3.6)) * 26., broad * 3., 1.));
    diffuseColor.rgb *= (.8 + .45 * broad) * (.9 + .22 * arcs) * (.84 + .34 * grit);
    // Squares of newer cement let in where pipes were buried.
    float patched = 0.;
    vec4 made[3];
    made[0] = vec4(-6.2, .9, .42, .3); made[1] = vec4(-3.0, 2.0, .55, .24); made[2] = vec4(-4.6, -.2, .2, .2);
    for (int i = 0; i < 3; i++) {
      vec2 d = abs(p - made[i].xy) / made[i].zw;
      patched = max(patched, 1. - smoothstep(.96, 1., max(d.x, d.y) + (middle - .5) * .35));
    }
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .072, .064) * (.7 + .6 * fine), patched * .75);
    // The way walked from the stair to the benches and the far wall.
    vec2 way[10];
    way[0] = vec2(-2.2, -2.); way[1] = vec2(-2.9, .1);
    way[2] = vec2(-2.9, .1); way[3] = vec2(-6.4, .1);
    way[4] = vec2(-6.4, .1); way[5] = vec2(-7.1, 1.7);
    way[6] = vec2(-2.9, .1); way[7] = vec2(-3.1, 1.9);
    way[8] = vec2(-4.6, .1); way[9] = vec2(-4.9, 2.3);
    float away = 9.;
    for (int i = 0; i < 10; i += 2) {
      vec2 a = way[i], b = way[i + 1];
      away = min(away, length(p - a - (b - a) * clamp(dot(p - a, b - a) / dot(b - a, b - a), 0., 1.)));
    }
    float walked = 1. - smoothstep(.1, .6, away + (middle - .5) * .45);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.38, 1.26) + .012, walked * .8);
    // Fibre dust trodden to a brown felt round each place of work.
    float near = 9.;
    for (int i = 0; i < 5; i++) near = min(near, length((p - work[i]) * vec2(.8, 1.)));
    float felt = (1. - smoothstep(.2, 1.05, near + (broad - .5) * .7)) * smoothstep(.3, .7, middle + .2 * fine);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .095, .045) * (.6 + 1.1 * grit), felt * .8);
    // Grime banked along the walls where no broom reaches.
    float side = min(min(p.x + ${(-inner.west).toFixed(2)}, ${inner.east.toFixed(2)} - p.x),
      min(p.y - ${stair.south.toFixed(2)}, ${inner.south.toFixed(2)} - p.y));
    float bank = 1. - smoothstep(.03, .46, side + (middle - .5) * .4);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.032, .026, .018) * (.6 + fine), bank * .8);
    float black = 0., glue = 0.;
    for (int i = 0; i < 5; i++) {
      float d = length(p - oil[i].xy) + (middle - .5) * oil[i].z * 1.5;
      black = max(black, 1. - smoothstep(oil[i].z * .45, oil[i].z, d));
    }
    diffuseColor.rgb *= 1. - .68 * black;
    // Spots dropped from brushes and pots.
    float spot = step(.79, wNoise(wearAt * 23. + 7.)) * (1. - smoothstep(.3, 1.2, near));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.035, .02, .01), spot * .7);
    // Cracks that wander and die out: a contour of slow noise, kept only in a few stretches.
    float ridge = abs(wFbm(vec3(p * 1.15, 31.)) - .5 + (wNoise(vec3(p * 24., 1.)) - .5) * .008);
    float crack = (1. - smoothstep(.0007, .0028, ridge)) * smoothstep(.57, .68, wNoise(vec3(p * .9, 5.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .01, .007), crack * .9);
    wearBump = -.004 * crack + .0012 * patched + .0007 * grit + .0012 * arcs + .0015 * felt * fine;
    wearRough = mix(.82, .42, max(walked * .7, black));
  }
`

// Clippings of fibre, curls of shaving and offcuts of the wooden backs, thickest under the benches.
function litter(g: T.Group, y: number) {
  const rng = random(1989)
  const curl = new T.TorusGeometry(.012, .0022, 3, 10, 4.6).rotateX(Math.PI / 2).toNonIndexed()
  const clip = new T.CylinderGeometry(.0011, .0011, .045, 3, 1, true).rotateZ(Math.PI / 2).toNonIndexed()
  const chip = new T.BoxGeometry(.03, .006, .014).toNonIndexed()
  const kinds: [T.BufferGeometry, string, number, number][] = [
    [clip, '#a98a50', 1500, .0014], [clip, '#4e361e', 700, .0016], [curl, '#b9935c', 190, .0024], [chip, '#8f6a42', 70, .0032]]
  for (const [shape, color, count, lift] of kinds) {
    const pieces: T.BufferGeometry[] = []
    for (let i = 0; i < count; i++) {
      const [x, z] = work[i % work.length], a = rng() * Math.PI * 2, far = rng() ** 1.7 * .9, size = .55 + rng() * .8
      const px = Math.min(inner.east - .05, Math.max(inner.west + .05, x + Math.cos(a) * far))
      const pz = Math.max(stair.south + .14, z + Math.sin(a) * far * .8)
      pieces.push(shape.clone().scale(size, 1, size).rotateY(rng() * Math.PI * 2).translate(px, y + lift + rng() * .0016, pz))
    }
    const mesh = new T.Mesh(mergeGeometries(pieces), new T.MeshStandardMaterial({ color, roughness: .9, side: T.DoubleSide }))
    mesh.userData.excludeFromBake = true
    mesh.receiveShadow = true
    g.add(mesh)
  }
}

export function brushFloor(shell: T.Group) {
  const y = floorY(9)
  for (const part of shell.children) {
    if (part.userData.storey !== 9) continue
    part.traverse(o => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.geometry.type !== 'BoxGeometry') return
      const { width, height, depth } = (o.geometry as T.BoxGeometry).parameters
      // The room's own slab, south of the stair.
      if (Math.abs(height - .2) < .001 && Math.abs(o.position.y - y + .1) < .001 && width > 6 && depth > 4)
        o.material = weathered(o.material, 'brushfloor', glsl)
    })
  }
  const g = new T.Group()
  g.userData.storey = 9
  g.userData.excludeFromBake = true
  litter(g, y)
  shell.add(g)
}
