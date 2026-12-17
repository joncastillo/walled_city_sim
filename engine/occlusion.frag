uniform sampler2D depth;
uniform mat4 inverseProjection;
uniform vec2 size;
varying vec2 screen;

vec3 viewPoint(vec2 uv) {
  vec4 p = inverseProjection * vec4(uv * 2. - 1., texture2D(depth,uv).x * 2. - 1., 1.);
  return p.xyz / p.w;
}

// Measure how much nearby geometry blocks the hemisphere above a surface.
float occlusion(vec3 p, float seed) {
  vec3 n = normalize(cross(dFdx(p),dFdy(p)));
  float sum = 0.;
  float radius = clamp(.29 / -p.z, .006, .17);
  vec2 axis = vec2(cos(6.28*seed),sin(6.28*seed));
  for (int i=0; i<14; ++i) {
    float t = (float(i)+.8)/14.;
    vec2 uv = screen + radius * vec2(size.y/size.x,1.) * axis * t*t;
    vec3 delta = viewPoint(uv) - p;
    float dist = max(.001,length(delta));
    sum += max(0., (dot(n,delta)-.002)/dist-.065) * (1.-smoothstep(.06,.44,dist));
    axis = mat2(-.737,.676,-.676,-.737) * axis;
  }
  return mix(max(.24, 1. - sum*.235),1.,smoothstep(9.,16.,-p.z));
}

void main() {
  // Turn the samples through a 4 pixel tile. The lens averages one whole tile.
  vec2 tile = mod(floor(gl_FragCoord.xy), 4.);
  float turn = mod(tile.x * 5. + tile.y * 7. + floor(tile.y * .5) * 2., 16.) / 16.;
  vec3 p = viewPoint(screen);
  gl_FragColor = vec4(occlusion(p, turn), 0., 0., 1.);
}
