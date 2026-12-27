import * as T from 'three'
import { patina } from './patina'

// Render on the upper storeys of a tenement, laid over a wall finish from world position: each household's own
// coat, trowel grain, run-off under every floor slab, damp on top of it, hairline cracks and places where the
// render has dropped off the hollow blocks. Worked into the colour, so baked light keeps it.
// floor: height of the first added storey; storey: floor to floor. Metres. Invented wear, not surveyed.
export function upperRender<M extends T.MeshStandardMaterial>(material: M, floor: number, storey: number) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-upper-render'
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.renderNoise = { value: patina }
    shader.uniforms.renderLevel = { value: new T.Vector2(floor, storey) }
    shader.vertexShader = 'varying vec3 renderPoint;\n' + shader.vertexShader.replace('#include <project_vertex>',
      `#include <project_vertex>
      renderPoint = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    // After the roughness chunk, so the colour and gloss are both set.
    shader.fragmentShader = head + shader.fragmentShader.replace('#include <metalnessmap_fragment>',
      '#include <metalnessmap_fragment>\n' + body)
  }
  return material
}

const head = `
uniform sampler2D renderNoise; uniform vec2 renderLevel; varying vec3 renderPoint;
float renderAt(vec2 p) { return texture2D(renderNoise, p).r; }
// Above zero where the coat has fallen away.
float renderLost(vec2 p) {
  // Blurred by two or three mip levels, or the patches break up into speckle.
  float patchy = texture2D(renderNoise, p * vec2(.13, .17) + .63, 2.).r;
  return patchy + (texture2D(renderNoise, p * .8 + .29, 2.).r - .5) * .35 - .695;
}
`

const body = `
  {
    vec3 n = normalize(cross(dFdx(renderPoint), dFdy(renderPoint)));
    float upright = 1. - smoothstep(.3, .6, abs(n.y));
    vec2 p = vec2(abs(n.x) > abs(n.z) ? renderPoint.z + renderPoint.x * .31 : renderPoint.x + renderPoint.z * .31, renderPoint.y);
    float h = renderPoint.y - renderLevel.x;
    float level = floor(h / renderLevel.y), up = h - level * renderLevel.y;
    float broad = renderAt(p * .21 + .17), mid = renderAt(p * .83 + .41), fine = renderAt(p * 3.3);
    float px = length(fwidth(p));
    vec3 coat = diffuseColor.rgb;

    // One household's coat stops where the next one's starts, never on a straight line.
    vec2 home = vec2(floor(p.x / 2.3 + level * .43 + (mid - .5) * .12), level);
    float pick = fract(sin(dot(home, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 wash = pick < .2 ? vec3(.68, .71, .72) : pick < .36 ? vec3(1.1, .98, .74) :
      pick < .5 ? vec3(1.2, 1.19, 1.12) : pick < .62 ? vec3(.8, .94, .92) : pick < .72 ? vec3(1.04, .86, .76) : vec3(1.);
    coat *= mix(vec3(1.), wash, .8 + .4 * (broad - .5)) * (.86 + .28 * broad);

    // Trowel and float grain, lit from above.
    vec2 q = p * 1.9;
    float grain = renderAt(q + vec2(.002, .006)) - renderAt(q);
    float near = 1. - smoothstep(.006, .02, px);
    coat *= 1. - clamp(grain * 1.5, -.22, .26) * near;

    // Hairline cracks wander in patches.
    float line = abs(renderAt(p * vec2(.47, .36) + .77) + (fine - .5) * .05 - .5);
    float crack = (1. - smoothstep(.0, .004 + px * .25, line)) * smoothstep(.5, .66, renderAt(p * .39 + .08));
    coat *= 1. - .55 * crack * (1. - smoothstep(.008, .03, px));

    // Where the coat has gone: hollow blocks in running bond, their mortar, and the shadow of the broken edge.
    float lost = renderLost(p);
    float bare = smoothstep(-.004, .004, lost);
    float course = floor(p.y / .2);
    vec2 cell = vec2(p.x / .4 + mod(course, 2.) * .5, p.y / .2);
    vec2 joint = (.5 - abs(fract(cell) - .5)) * vec2(.4, .2);
    float mortar = 1. - smoothstep(.006, .009 + px, min(joint.x, joint.y));
    float tone = fract(sin(dot(floor(cell), vec2(41.3, 17.7))) * 9631.7);
    vec3 block = mix(vec3(.17, .15, .125) * (.75 + .55 * tone), vec3(.38, .355, .29), mortar) * (.65 + .7 * fine);
    coat = mix(coat, block, bare);
    float lip = bare * (1. - smoothstep(-.004, .004, renderLost(p + vec2(0., .028))));
    float ledge = (1. - bare) * smoothstep(-.004, .004, renderLost(p + vec2(0., .012)));
    coat *= 1. - .55 * lip;
    coat *= 1. + .3 * ledge;

    // Water leaves each slab edge in tongues of different length.
    float under = renderLevel.y - .15 - up;
    float column = renderAt(vec2(p.x * .91 + level * .37, .31 + p.y * .025));
    float reach = .15 + 2.6 * smoothstep(.35, .7, renderAt(vec2(p.x * .43 + level * .19, .72)));
    float run = smoothstep(.55, .7, column + (fine - .5) * .1) * (1. - smoothstep(reach * .3, reach, under));
    float soak = 1. - smoothstep(.01, .12 + .3 * smoothstep(.4, .65, mid), under);
    coat *= mix(vec3(1.), vec3(.44, .39, .3), max(run * .85, soak * .7));
    // Grit and damp lie on top of the slab below, with a tide of salt over them.
    float tide = .04 + .2 * smoothstep(.35, .68, mid);
    coat *= mix(vec3(1.), vec3(.5, .52, .4), (1. - smoothstep(tide - .03, tide, up)) * smoothstep(.4, .62, renderAt(p * .29 + .55)));
    coat += vec3(.09, .085, .07) * (1. - smoothstep(.0, .035, abs(up - tide - .015))) * smoothstep(.45, .65, fine) * smoothstep(.45, .6, broad);

    diffuseColor.rgb = mix(diffuseColor.rgb, coat, upright);
    roughnessFactor = mix(roughnessFactor, .98, bare * upright);
  }
`
