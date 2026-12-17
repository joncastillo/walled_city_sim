uniform sampler2D image;
uniform sampler2D depth;
uniform mat4 inverseProjection;
uniform vec2 size;
uniform float exposure;
varying vec2 screen;

vec3 viewPoint(vec2 uv) {
  vec4 p = inverseProjection * vec4(uv * 2. - 1., texture2D(depth,uv).x * 2. - 1., 1.);
  return p.xyz / p.w;
}

float hash(vec2 p) {
  return fract(52.982 * fract(dot(p, vec2(.06711,.00583))));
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

// AgX display response, after Troy Sobotka. Bright color drifts to white like film.
vec3 film(vec3 color) {
  const mat3 inset = mat3(.84248, .04233, .04238, .07843, .87847, .07843, .07922, .07917, .87914);
  const mat3 outset = mat3(1.19688, -.0529, -.05297, -.09802, 1.1519, -.09804, -.09903, -.09896, 1.15107);
  vec3 x = clamp((log2(max(inset * color, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = x*x, x4 = x2*x2;
  x = 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + .4298*x2 + .1191*x - .00232;
  float grey = dot(x, vec3(.2126,.7152,.0722));
  x = mix(vec3(grey), x, 1.08);
  return pow(max(outset * x, 0.), vec3(2.2));
}

void main() {
  float grain = hash(gl_FragCoord.xy);
  vec3 p = viewPoint(screen);
  vec3 color = textureLod(image,screen,0.).rgb;
  float ao = occlusion(p, grain);
  color *= mix(ao,1.,smoothstep(.7,2.,max(color.r,max(color.g,color.b))));
  vec3 spill = textureLod(image,screen,2.6).rgb*.05
             + textureLod(image,screen,4.2).rgb*.06;
  color += max(vec3(0.),spill-.07);
  gl_FragColor = vec4(min(film(color * exposure * vec3(1.5,1.62,1.95)), 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (grain-.5)*.011;
}
