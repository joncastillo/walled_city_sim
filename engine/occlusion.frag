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

// These four small depth maps contain only nearby moving silhouettes.
// The lens averages the rotating sample pattern using the scene depth.
uniform sampler2D castDepth[4];
uniform mat4 castMatrix[4];
uniform vec4 castSettings[4];
uniform vec3 castFrom[4];
float shadow(sampler2D map, mat4 matrix, vec4 light, vec3 from, vec3 p, vec3 normal, vec2 axis) {
  if (light.x <= 0.) return 0.;
  vec4 q = matrix * vec4(p, 1.);
  vec3 uvz = q.xyz / q.w;
  vec2 edge = abs(uvz.xy - .5);
  float extent = max(edge.x, edge.y);
  if (q.w <= 0. || extent >= .5 || uvz.z <= 0. || uvz.z >= 1.) return 0.;
  float z = uvz.z - light.y / (q.w*q.w);
  vec2 a = axis * light.w, b = vec2(-a.y, a.x);
  float count = float(z > textureLod(map, uvz.xy + a, 0.).r) + float(z > textureLod(map, uvz.xy - a, 0.).r)
              + float(z > textureLod(map, uvz.xy + b, 0.).r) + float(z > textureLod(map, uvz.xy - b, 0.).r);
  float facing = smoothstep(-.05, .15, dot(normal, normalize(from - p)));
  float fade = (1. - smoothstep(.43, .5, extent)) * (1. - smoothstep(.78, 1., q.w / light.z));
  return count * .25 * light.x * facing * fade;
}

void main() {
  // Turn the samples through a 4 pixel tile. The lens averages one whole tile.
  vec2 tile = mod(floor(gl_FragCoord.xy), 4.);
  float turn = mod(tile.x * 5. + tile.y * 7. + floor(tile.y * .5) * 2., 16.) / 16.;
  vec3 p = viewPoint(screen);
  vec3 n = normalize(cross(dFdx(p), dFdy(p)));
  vec2 axis = vec2(cos(6.28*turn),sin(6.28*turn));
  float dark = 0.;
  #pragma unroll_loop_start
  for (int i = 0; i < 4; i++) {
    dark = max(dark, shadow(castDepth[i], castMatrix[i], castSettings[i], castFrom[i], p, n, axis));
  }
  #pragma unroll_loop_end
  gl_FragColor = vec4(occlusion(p, turn) * (1. - dark), 0., 0., 1.);
}
