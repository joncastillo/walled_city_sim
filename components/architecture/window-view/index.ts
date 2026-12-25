// What shows out of an upper window: the face of a block close across a narrow lane, floor slabs, barred windows,
// downpipes, stains and washing, lit from the strip of sky overhead. It is drawn where the line of sight would
// strike that face, so it shifts as the walker moves. The face itself is inferred, not a recorded building.
// Make one view for each wall: card() fills an opening from behind, glaze() shows the same view through old glass.
import * as T from 'three'

// How far the block across stands from the card, metres.
const gap = 2.4
// How far behind the casement the card hangs: clear of a leaf swung out.
const behind = .44

const glsl = `
  uniform vec3 viewSky;
  uniform vec3 viewOut;
  uniform float viewPlane;
  float vHash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vNoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(vHash(i), vHash(i + vec2(1, 0)), f.x), mix(vHash(i + vec2(0, 1)), vHash(i + 1.), f.x), f.y);
  }
  // 1 between a and b, its edges s wide.
  float vBand(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) - smoothstep(b - s, b + s, x); }
  // Light reaching the eye along the line to 'at'. soft blurs it, metres; bent moves the point struck.
  vec3 viewAcross(vec3 at, float soft, vec2 bent) {
    vec3 ray = normalize(at - cameraPosition);
    float far = (viewPlane - dot(cameraPosition, viewOut)) / max(dot(ray, viewOut), .08);
    vec3 hit = cameraPosition + ray * far;
    vec2 p = vec2(dot(hit, vec3(-viewOut.z, 0., viewOut.x)), hit.y) + bent;
    float s = soft + .001 + .7 * max(fwidth(p.x), fwidth(p.y));
    // Storeys as the plan has them, and flats of one width with their windows set unevenly.
    vec2 size = vec2(1.34, 2.72), cell = floor((p - vec2(0., .16)) / size), q = p - vec2(0., .16) - cell * size;
    float a = vHash(cell), b = vHash(cell + 17.), c = vHash(cell + 41.), d = vHash(cell + 73.);
    // Render patched flat by flat, linear colour.
    vec3 wall = a < .4 ? vec3(.2, .19, .165) : a < .65 ? vec3(.27, .215, .125) : a < .85 ? vec3(.13, .17, .14) : vec3(.22, .145, .11);
    wall *= .75 + .5 * vNoise(p * 2.3);
    wall *= 1. - .45 * smoothstep(.45, .85, vNoise(vec2(p.x * 11., p.y * .7))) - .2 * vNoise(p * 14.) * (1. - min(s * 12., 1.));
    // The slab edge and the shadow and drip under it.
    wall = mix(wall, vec3(.24, .23, .2) * (.7 + .5 * vNoise(p * 7.)), vBand(q.y, -.01, .17, s));
    wall *= 1. - .55 * vBand(q.y, 2.56, 2.73, s + .03);
    // A window: dark room, painted timber, a curtain or a lamp in some.
    float left = .14 + .2 * b, right = left + .72 + .22 * c, sill = .95, head = 2.05 + .2 * d;
    float open = vBand(q.x, left, right, s) * vBand(q.y, sill, head, s);
    float frame = vBand(q.x, left - .05, right + .05, s) * vBand(q.y, sill - .07, head + .05, s) - open;
    vec3 room = vec3(.012, .013, .014);
    if (c > .55) room = mix(room, (b < .5 ? vec3(.16, .06, .045) : vec3(.12, .15, .16)) * (.7 + .5 * vNoise(vec2(p.x * 30., p.y))),
      vBand(q.x, left, mix(left, right, .3 + .4 * d), s));
    wall = mix(wall, b > .5 ? vec3(.09, .17, .14) : vec3(.34, .32, .26), clamp(frame, 0., 1.));
    wall = mix(wall, room, open);
    float timber = vBand(q.x, (left + right) * .5 - .018, (left + right) * .5 + .018, s) + vBand(q.y, head - .34, head - .3, s);
    wall = mix(wall, vec3(.13, .15, .12), clamp(timber, 0., 1.) * open);
    // Iron cages over most: bars fade to their average when too fine to draw.
    if (d > .3) {
      float bar = mix(vBand(fract(p.x / .13) * .13, .05, .068, s), .14, clamp(s / .05, 0., 1.));
      bar = max(bar, vBand(q.y, sill + .02, sill + .05, s) + vBand(q.y, head - .5, head - .47, s));
      wall = mix(wall, vec3(.045, .03, .022), clamp(bar, 0., 1.) * vBand(q.x, left - .08, right + .08, s) * vBand(q.y, sill - .1, head + .08, s));
    }
    // Washing hung under the sill.
    if (b > .62) {
      float piece = floor(q.x / .27), h = vHash(cell + piece * 5.3);
      float cloth = vBand(fract(q.x / .27) * .27, .025, .22, s) * vBand(q.y, sill - .25 - .45 * h, sill - .1, s) * vBand(q.x, left - .05, right + .1, s);
      vec3 dye = h < .3 ? vec3(.45, .43, .38) : h < .55 ? vec3(.05, .09, .18) : h < .8 ? vec3(.3, .05, .04) : vec3(.12, .14, .11);
      wall = mix(wall, dye * (.75 + .4 * vNoise(vec2(p.x * 40., p.y * 3.))), cloth);
    }
    // Downpipes, each with its lit side and the rust run beside it.
    float run = mod(p.x + .06, 3.9);
    wall *= 1. - .35 * vBand(run, .08, .24, .04 + s) * vNoise(vec2(p.x * 20., p.y * 2.));
    wall = mix(wall, vec3(.11, .075, .05) * (1.6 - 12. * abs(run - .03)), vBand(run, 0., .085, s));
    // Daylight falls from above and thins going down. Over the roofs, the sky.
    vec3 seen = wall * viewSky * (.35 + 1.5 * smoothstep(17., 32., p.y));
    seen += open * step(.72, a) * step(c, .55) * vec3(.22, .13, .05);
    return mix(seen, viewSky * .9, smoothstep(32.6, 32.9, p.y));
  }
`

export function windowView() {
  const uniforms = { viewSky: { value: new T.Color('#b7c4ca') }, viewOut: { value: new T.Vector3(1, 0, 0) }, viewPlane: { value: 0 } }
  const finish = new T.MeshBasicMaterial()
  finish.name = 'window-view'
  finish.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = 'varying vec3 viewAt;\n' + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      viewAt = (modelMatrix * vec4(transformed, 1.)).xyz;`)
    shader.fragmentShader = 'varying vec3 viewAt;\n' + glsl + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = viewAcross(viewAt, 0., vec2(0.));`)
  }
  finish.customProgramCacheKey = () => 'window-view'
  const facing = new T.Vector3()

  return {
    /** The view behind a casement `wide` by `high` whose foot is at y = 0, the room on +z. Unseen from outside. */
    card(wide: number, high: number) {
      // Wider than the opening, so a slanting look still lands on it.
      const mesh = new T.Mesh(new T.PlaneGeometry(wide + 1.2, high + .9), finish)
      mesh.position.set(0, high / 2, -behind)
      // The wall it hangs on and the hour's sky are read from the scene.
      mesh.onBeforeRender = (_renderer, scene) => {
        mesh.getWorldDirection(facing)
        uniforms.viewOut.value.copy(facing).negate()
        uniforms.viewPlane.value = uniforms.viewOut.value.dot(facing.setFromMatrixPosition(mesh.matrixWorld)) + gap
        const sky = (scene as T.Scene).background
        if (sky instanceof T.Color) uniforms.viewSky.value.copy(sky)
      }
      return mesh
    },
    /** Puts the view behind pressed glass made by grimyGlass(), blurred and broken by the pattern. */
    glaze<M extends T.Material>(glass: M) {
      const before = glass.onBeforeCompile, key = glass.customProgramCacheKey()
      const flat = 'vec3(.05, .085, .095) * (.35 + 1.3 * sky)'
      glass.onBeforeCompile = (shader, renderer) => {
        before.call(glass, shader, renderer)
        Object.assign(shader.uniforms, uniforms)
        // A thin, uneven scatter off the soot stays.
        shader.fragmentShader = glsl + shader.fragmentShader.replace(flat, `(.8 * viewAcross(paneAt, .032,
            (vec2(gSoft(pane * 26.), gSoft(pane * 26. + 11.)) - .5) * .09)
          + viewSky * (.015 + .04 * sky))`)
          .replace(' * (1. - .45 * across)', '')
          // The soot at the foot of a light starts softly, without a ruled line under it.
          .replace('fract((pane.y - .15) / .62)))', 'fract((pane.y - .15) / .62))) * smoothstep(0., .12, fract((pane.y - .15) / .62))')
      }
      glass.customProgramCacheKey = () => key + '-view'
      return glass
    },
  }
}
