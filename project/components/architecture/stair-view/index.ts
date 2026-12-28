import * as T from 'three'

// The stair seen through a window that has no room behind it. The pane stays flat on its wall; each pixel follows
// the line of sight on into a small stairwell (tiled flight with grooved nosings, as on P38; iron rail; drain pipe
// and cables; the underside of the flight above; one low-wattage fluorescent tube), so the steps shift against the
// window bars as a walker passes. Nothing is built behind the wall.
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
  float svFlight(vec3 o, vec3 d, out vec3 n, out vec2 tread){
    float best = 1e5; n = vec3(0.); tread = vec2(0.);
    for (int i = 0; i < 9; i++) {
      float k = float(i), x = svSize.x + .1 - k * .14, y = -.2 + k * .115;
      vec3 face;
      float t = svBox(o, d, vec3(x - .14, -.8, -.82), vec3(x, y, -.34), face);
      if (t < best) { best = t; n = face; tread = vec2(x, y); }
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
  // A round run fixed in the well: laid over what is behind it, shaded darker toward its sides.
  void svPipe(inout vec3 colour, vec3 o, vec3 d, vec3 a, vec3 b, float radius, float far, vec3 tone){
    vec2 hit = svRod(o, d, a, b);
    if (hit.y > far) return;
    float side = hit.x / radius;
    colour = mix(colour, tone * (1.15 - .85 * side * side), 1. - smoothstep(.85, 1.1, side));
  }
  // How much of the tube's light reaches a point: nearest part of the tube, the face turned to it, the flight's shadow.
  float svLit(vec3 p, vec3 n){
    vec3 lamp = vec3(clamp(p.x, .08, svSize.x - .1), svSize.y * .9, -.87), to = lamp - p, face;
    float reach = length(to);
    vec3 l = to / reach;
    vec2 tread;
    float open = step(reach, svFlight(p + n * .004, l, face, tread));
    // The tube is long, so faces turned a little away still catch some of it.
    return max(dot(n, l) * .85 + .15, 0.) * mix(.25, 1., open) / (1. + reach * reach * 3.4);
  }
  vec3 svLook(vec3 o, vec3 d){
    vec3 lo = vec3(-.3, -.6, -.95), hi = vec3(svSize.x + .3, svSize.y + .45, .01);
    vec3 far = max((lo - o) / d, (hi - o) / d);
    float t = min(min(far.x, far.y), far.z);
    vec3 n = -sign(d) * step(far, far.yzx) * step(far, far.zxy), face;
    vec2 tread;
    float steps = svFlight(o, d, face, tread);
    bool onStair = steps < t;
    if (onStair) { t = steps; n = face; }
    // The flight above crosses the front half of the well, its underside sloping up to the right.
    vec3 soffit = normalize(vec3(.5, -1., 0.));
    float over = (dot(soffit, vec3(0., svSize.y + .1, 0.)) - dot(soffit, o)) / dot(soffit, d);
    bool onSoffit = dot(soffit, d) < 0. && over > 0. && over < t && (o + d * over).z > -.5;
    if (onSoffit) { t = over; n = soffit; onStair = false; }
    vec3 p = o + d * t;
    float blot = svNoise(p * 7.) * .6 + svNoise(p * 29.) * .4, grit = svNoise(p * 140.);
    // Height above the line of the nosings, so the painted dado climbs with the stair.
    float rise = p.y - (-.2 + (svSize.x + .1 - p.x) * .821);
    // Limewash gone yellow above an oil painted dado; a dark line where one was cut in against the other.
    float high = smoothstep(.27, .278, rise + (blot - .5) * .012);
    vec3 wall = mix(vec3(.088, .11, .086), vec3(.31, .29, .22), high);
    wall *= (.6 + blot * .65) * (.86 + grit * .28);
    wall *= 1. - .5 * (1. - smoothstep(.004, .012, abs(rise - .274)));
    // Damp has run down it in narrow tracks.
    wall *= 1. - .4 * smoothstep(.56, .82, svNoise(vec3(p.x * 34., p.y * 2.2, p.z * 34.)));
    // Flakes of paint have come away to grey render, each with a shadow under its upper lip.
    float flake = svNoise(p * 11. + 3.) * .6 + svNoise(p * 37.) * .25 + svNoise(p * 113.) * .15;
    float above = svNoise((p + vec3(0., .008, 0.)) * 11. + 3.) * .6 + svNoise((p + vec3(0., .008, 0.)) * 37.) * .25 + svNoise((p + vec3(0., .008, 0.)) * 113.) * .15;
    wall = mix(wall, vec3(.17, .16, .135) * (.7 + grit * .6), smoothstep(.645, .655, flake));
    wall *= 1. - .4 * smoothstep(.645, .655, above) * (1. - smoothstep(.645, .655, flake));
    // Black mould blooms under the flight, and a greasy band where shoulders have rubbed past for years.
    float mould = smoothstep(.52, .78, svNoise(p * 5.3 + 11.) * .65 + svNoise(p * 23.) * .35);
    wall = mix(wall, vec3(.028, .032, .022), mould * .75 * smoothstep(.1, .55, p.y / svSize.y));
    wall *= 1. - .45 * (1. - smoothstep(.02, .11, abs(rise - .36 + (blot - .5) * .09)));
    wall *= 1. - .14 * smoothstep(.78, .92, svNoise(p * 70.));
    vec3 tone = wall;
    float shade = 1.;
    if (onStair) {
      // Small fired tiles on tread and riser, each a shade of its own, set in dirty grout.
      vec2 at = n.y > .5 ? vec2(p.x, p.z) : n.x > .5 ? vec2(p.z, p.y - tread.y) : vec2(p.x, p.y - tread.y);
      vec2 cell = at / .055, seam = abs(fract(cell) - .5);
      float grout = smoothstep(.45, .48, max(seam.x, seam.y));
      tone = vec3(.23, .12, .075) * (.65 + svHash(vec3(floor(cell), 1.)) * .55) * (.6 + blot * .7 + grit * .2);
      tone = mix(tone, vec3(.07, .062, .048), grout);
      // The open side is rendered concrete.
      if (abs(n.z) > .5) tone = vec3(.19, .17, .13) * (.5 + blot * .75 + grit * .35);
      // A grooved nosing, worn pale at the middle of the step, with dirt left in the grooves.
      bool nose = n.y > .5 ? p.x > tread.x - .032 : p.y > tread.y - .018;
      if (nose) {
        float along = n.y > .5 ? tread.x - p.x : tread.y - p.y;
        float worn = 1. - smoothstep(.04, .22, abs(p.z + .58));
        tone = vec3(.17, .15, .11) * (.55 + blot * .7 + grit * .45) * (1. + worn * .6);
        tone *= 1. - .65 * (1. - smoothstep(.0015, .003, abs(mod(along, .01) - .005)));
      }
      // Dirt and shade gather where tread meets riser.
      if (n.y > .5) shade = .4 + .6 * smoothstep(0., .05, p.x - (tread.x - .14));
      else if (n.x > .5) shade = .5 + .5 * smoothstep(0., .045, p.y - (tread.y - .115));
      else shade = .45 + .55 * smoothstep(-.01, .12, p.y - tread.y + .13);
    } else {
      // Corners of the well, and the shade the flight throws on the wall close behind it.
      shade *= .45 + .55 * smoothstep(0., .2, p.z - lo.z + abs(n.z));
      shade *= .5 + .5 * smoothstep(0., .18, min(p.x - lo.x, hi.x - p.x) + abs(n.x));
      shade *= 1. - .4 * (1. - smoothstep(-.02, .16, abs(rise + .04))) * step(p.z, -.82);
      if (onSoffit) tone = vec3(.25, .22, .16) * (.45 + blot * .9 + grit * .2) * (1. - .5 * smoothstep(.5, .75, svNoise(p * 4.5)));
    }
    vec3 lamp = vec3(1.35, 1.55, 1.28);
    vec3 colour = tone * lamp * (svLit(p, n) * 1.85 + .2) * shade;
    // What daylight the lane gives comes in through the window and falls on the faces turned to it.
    colour += tone * vec3(.55, .58, .62) * max(n.z, 0.) * smoothstep(-.95, 0., p.z) * (.5 + .5 * shade);
    // A cast drain pipe in the corner, its collars and two slack cables.
    vec3 pipe = vec3(.075, .07, .058) * (.7 + svNoise(o * 90. + d * 40.) * .6);
    float px = svSize.x * .84;
    svPipe(colour, o, d, vec3(px, -.6, -.9), vec3(px, svSize.y + .45, -.9), .028, t, pipe);
    for (int i = 0; i < 3; i++) {
      float y = -.06 + float(i) * .27;
      svPipe(colour, o, d, vec3(px, y, -.895), vec3(px, y + .03, -.895), .037, t, pipe * 1.5);
    }
    for (int i = 0; i < 2; i++) {
      float drop = float(i) * .06;
      vec3 a = vec3(-.3, svSize.y * .76 - drop, -.93), b = vec3(svSize.x * .42, svSize.y * .64 - drop * 1.7, -.93), c = vec3(px, svSize.y * .74 - drop, -.92);
      svPipe(colour, o, d, a, b, .006, t, vec3(.018, .017, .014));
      svPipe(colour, o, d, b, c, .006, t, vec3(.018, .017, .014));
    }
    // Iron handrail on the open side of the flight.
    vec3 foot = vec3(svSize.x + .1, .13, -.33), head = foot + vec3(-1.26, 1.035, 0.);
    vec3 iron = vec3(.045, .032, .022);
    svPipe(colour, o, d, foot, head, .017, t, iron * (1. + 3. * smoothstep(.45, .8, svNoise(o * 20. + d * 20.))));
    for (int i = 0; i < 8; i++) {
      float k = float(i) * .14 + .07;
      vec3 top = foot + vec3(-k, k * .821, 0.);
      svPipe(colour, o, d, top, top - vec3(0., .33, 0.), .008, t, iron);
    }
    // The tube in its tin trough, with a dark cap at each end and a little glare about it.
    vec3 a = vec3(.08, svSize.y * .9, -.91), b = vec3(svSize.x - .1, svSize.y * .9, -.91), up = vec3(0., .028, -.012);
    svPipe(colour, o, d, a + up, b + up, .022, t + .03, vec3(.2, .21, .17));
    vec2 tube = svRod(o, d, a, b);
    if (tube.y < t + .03) {
      colour += lamp * .0016 / (tube.x * tube.x * 14. + .012);
      // Grey with dust, mottled, and blackened toward each cap, as an old tube is.
      float along = dot(o + d * tube.y - a, vec3(1., 0., 0.)) / (b.x - a.x);
      float ends = .25 + .75 * smoothstep(0., .2, min(along, 1. - along));
      float dust = .62 + .38 * svNoise(vec3(along * 38., tube.x * 190., 3.));
      colour = mix(colour, lamp * 1.45 * ends * dust, 1. - smoothstep(.009, .013, tube.x));
    }
    svPipe(colour, o, d, a - vec3(.025, 0., 0.), a, .019, t + .03, vec3(.05));
    svPipe(colour, o, d, b, b + vec3(.025, 0., 0.), .019, t + .03, vec3(.05));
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
        vec2 m = svUv * svSize;
        // Dust and cooking grease lie thickest along the foot of the lights and up their sides, run down in
        // streaks, and speckle the rest.
        float silt = 1. - smoothstep(0., .12, m.y + (svNoise(vec3(m.x * 31., 0., 1.)) - .5) * .07);
        float side = 1. - smoothstep(0., .07, min(m.x, svSize.x - m.x));
        float run = smoothstep(.55, .85, svNoise(vec3(m.x * 85., m.y * 5., 2.))) * smoothstep(0., svSize.y, m.y);
        float fly = step(.8, svNoise(vec3(m * 260., 5.)));
        float dirt = clamp(silt * .75 + side * .45 + run * .6 + fly * .3, 0., .85);
        vec3 seen = svLook(vec3(m, 0.), ray) * mix(vec3(1.), film * 1.6, .7) + film * .018;
        diffuseColor.rgb = mix(seen, vec3(.052, .044, .028) * (.6 + svNoise(vec3(m * 40., 7.))), dirt);`)
  }
  material.customProgramCacheKey = () => 'stair-view'
  return material
}
