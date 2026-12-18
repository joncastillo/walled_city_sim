uniform sampler2D image;
uniform sampler2D depth;
uniform sampler2D shade;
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

// Average one noise tile without crossing an edge in depth.
float contact(float z) {
  float sum = 0., weight = .0001;
  for (int y=-2; y<2; ++y) for (int x=-2; x<2; ++x) {
    vec2 uv = screen + vec2(x,y) / size;
    float w = max(.0005, 1. - abs(viewPoint(uv).z - z) / (.03 - z*.012));
    sum += texture2D(shade,uv).r * w;
    weight += w;
  }
  return sum / weight;
}

// AgX display response, after Troy Sobotka. Bright color drifts to white like film.
vec3 film(vec3 color) {
  const mat3 inset = mat3(.84248, .04233, .04238, .07843, .87847, .07843, .07922, .07917, .87914);
  const mat3 outset = mat3(1.19688, -.0529, -.05297, -.09802, 1.1519, -.09804, -.09903, -.09896, 1.15107);
  vec3 x = clamp((log2(max(inset * color, 1e-10)) + 12.47393) / 16.5, 0., 1.);
  vec3 x2 = x*x, x4 = x2*x2;
  x = 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + .4298*x2 + .1191*x - .00232;
  float grey = dot(x, vec3(.2126,.7152,.0722));
  x = mix(vec3(grey), x, .92);
  x = mix(x, x * x * (3. - 2. * x), .4);
  return pow(max(outset * x, 0.), vec3(2.2));
}

void main() {
  float grain = hash(gl_FragCoord.xy);
  vec3 color = textureLod(image,screen,0.).rgb;
  float ao = contact(viewPoint(screen).z);
  color *= mix(ao,1.,smoothstep(.7,2.,max(color.r,max(color.g,color.b))));
  vec3 spill = textureLod(image,screen,2.6).rgb*.05
             + textureLod(image,screen,4.2).rgb*.06;
  color += max(vec3(0.),spill-.07);
  gl_FragColor = vec4(min(film(color * exposure * vec3(1.5,1.62,1.95)), 1.), 1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (grain-.5)*.011;
}
