import * as T from 'three'

// The stair seen through a window that has no room behind it. The pane stays flat on its wall; each pixel follows
// the line of sight on into a small stairwell (concrete flight, iron rail, one bare bulb), so the steps shift
// against the window bars as a walker passes. Nothing is built behind the wall.
const stairwell = `
  uniform vec2 svSize;
  varying vec2 svUv;
  varying vec3 svAt;
  float svHash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float svNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(svHash(i), svHash(i + vec3(1,0,0)), f.x), mix(svHash(i + vec3(0,1,0)), svHash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(svHash(i + vec3(0,0,1)), svHash(i + vec3(1,0,1)), f.x), mix(svHash(i + vec3(0,1,1)), svHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
  // Where a ray enters a box, and the face it enters by.
  float svBox(vec3 o, vec3 d, vec3 lo, vec3 hi, out vec3 n){
    vec3 a = (lo - o) / d, b = (hi - o) / d, near = min(a, b), far = max(a, b);
    float t0 = max(max(near.x, near.y), near.z), t1 = min(min(far.x, far.y), far.z);
    n = -sign(d) * step(near.yzx, near) * step(near.zxy, near);
    return t0 < t1 && t0 > 0. ? t0 : 1e5;
  }
  // The flight climbs from the lower right to the upper left, against the back wall.
  float svFlight(vec3 o, vec3 d, out vec3 n, out float tread){
    float best = 1e5; n = vec3(0.); tread = 0.;
    for (int i = 0; i < 9; i++) {
      float k = float(i), x = svSize.x + .1 - k * .14, y = -.2 + k * .115;
      vec3 face;
      float t = svBox(o, d, vec3(x - .14, -.8, -.82), vec3(x, y, -.34), face);
      if (t < best) { best = t; n = face; tread = y; }
    }
    return best;
  }
  // How near a ray passes to a length of rail or a baluster, and how far along the ray.
  vec2 svRod(vec3 o, vec3 d, vec3 a, vec3 b){
    vec3 u = b - a, w = o - a;
    float du = dot(d, u), uu = dot(u, u), dw = dot(d, w), uw = dot(u, w);
    float s = clamp((uw - du * dw) / max(uu - du * du, 1e-5), 0., 1.);
    float t = max(dot(a + u * s - o, d), 0.);
    return vec2(length(o + d * t - a - u * s), t);
  }
  vec3 svLook(vec3 o, vec3 d){
    vec3 lo = vec3(-.3, -.6, -.95), hi = vec3(svSize.x + .3, svSize.y + .45, .01);
    vec3 far = max((lo - o) / d, (hi - o) / d);
    float t = min(min(far.x, far.y), far.z), tread;
    vec3 n = -sign(d) * step(far, far.yzx) * step(far, far.zxy), face;
    float steps = svFlight(o, d, face, tread);
    bool onStair = steps < t;
    if (onStair) { t = steps; n = face; }
    vec3 p = o + d * t;
    float blot = svNoise(p * 7.) * .6 + svNoise(p * 29.) * .4, grit = svNoise(p * 140.);
    // Limewash above a painted dado, both gone yellow and streaked.
    vec3 wall = mix(vec3(.42, .34, .22), vec3(.09, .14, .11), step(p.y, .12 + p.x * -.1));
    wall *= .55 + blot * .75;
    wall *= 1. - .45 * smoothstep(.55, .8, svNoise(vec3(p.x * 30., p.y * 2.5, p.z * 30.)));
    vec3 tone = wall;
    if (onStair) {
      tone = vec3(.2, .17, .13) * (.45 + blot * .8 + grit * .35);
      // The nosing is rubbed pale by feet.
      if (p.y > tread - .022) tone *= n.y > .5 ? 1.2 : 2.5;
      // The stringer: a band of shadowed concrete along the foot of the flight's open side.
      tone *= 1. - .5 * n.z * step(p.y, tread - .11);
    }
    vec3 bulb = vec3(svSize.x * .34, svSize.y + .02, -.16), toBulb = bulb - p;
    float reach = length(toBulb);
    vec3 l = toBulb / reach;
    float unused;
    float lit = max(dot(n, l), 0.) * step(reach, svFlight(p + n * .004, l, face, unused));
    float corner = smoothstep(0., .22, p.z - lo.z + abs(n.z)) * smoothstep(0., .2, p.y - lo.y + abs(n.y));
    vec3 colour = tone * vec3(1.5, 1.08, .66) * (lit * 2.6 / (1. + reach * reach * 3.) + .2 * (.45 + .55 * corner));
    // Iron handrail on the open side of the flight.
    vec3 foot = vec3(svSize.x + .1, .13, -.33), head = foot + vec3(-1.26, 1.035, 0.);
    vec2 rail = svRod(o, d, foot, head);
    float cover = 1. - smoothstep(.014, .019, rail.x), at = rail.y;
    for (int i = 0; i < 8; i++) {
      float k = float(i) * .14 + .07;
      vec3 top = foot + vec3(-k, k * .821, 0.);
      vec2 bar = svRod(o, d, top, top - vec3(0., .33, 0.));
      float c = 1. - smoothstep(.006, .009, bar.x);
      if (c > cover) { cover = c; at = bar.y; }
    }
    if (at < t) colour = mix(colour, vec3(.028, .018, .01) * (1. + 2. * smoothstep(.01, 0., rail.x)), cover);
    // The bulb itself, its flex and the glow round it.
    float near = svRod(o, d, bulb, bulb).x;
    colour += vec3(1., .62, .28) * (.014 / (near * near * 90. + .05)) * step(length(bulb - o), t + .05);
    colour = mix(colour, vec3(5., 3.6, 1.9), 1. - smoothstep(.022, .03, near));
    vec2 flex = svRod(o, d, bulb + vec3(0., .03, 0.), bulb + vec3(0., .6, 0.));
    if (flex.y < t) colour = mix(colour, vec3(.02), 1. - smoothstep(.004, .006, flex.x));
    return colour;
  }
`

// width and height are the pane's size in metres; `glass` is its film of grease and dust.
export function stairViewMaterial(width: number, height: number, glass: T.Texture) {
  const material = new T.MeshBasicMaterial({ map: glass })
  material.onBeforeCompile = shader => {
    shader.uniforms.svSize = { value: new T.Vector2(width, height) }
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 svUv;\nvarying vec3 svAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nsvUv = uv;\nsvAt = mvPosition.xyz;')
    // The pane's own directions come from how its picture runs over the screen, so they survive mesh merging.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\n' + stairwell)
      .replace('#include <map_fragment>', `
        vec3 px = dFdx(svAt), py = dFdy(svAt);
        vec2 ux = dFdx(svUv), uy = dFdy(svUv);
        float det = ux.x * uy.y - uy.x * ux.y;
        vec3 right = normalize((px * uy.y - py * ux.y) * sign(det)), up = normalize((py * ux.x - px * uy.x) * sign(det));
        vec3 sight = normalize(svAt);
        vec3 ray = vec3(dot(sight, right), dot(sight, up), dot(sight, cross(right, up)));
        ray.z = min(ray.z, -.05);
        ray += vec3(equal(ray, vec3(0.))) * 1e-4;
        vec3 film = texture2D(map, svUv).rgb;
        diffuseColor.rgb = svLook(vec3(svUv * svSize, 0.), ray) * mix(vec3(1.), film * 1.5, .6) + film * .035;`)
  }
  material.customProgramCacheKey = () => 'stair-view'
  return material
}
