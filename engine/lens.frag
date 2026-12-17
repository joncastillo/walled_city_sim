uniform sampler2D image;
uniform sampler2D depth;
uniform mat4 inverseProjection;
uniform vec2 size;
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

void main() {
  float grain = hash(gl_FragCoord.xy);
  vec3 p = viewPoint(screen);
  vec3 color = textureLod(image,screen,0.).rgb;
  float ao = occlusion(p, grain);
  color *= mix(ao,1.,smoothstep(.7,2.,max(color.r,max(color.g,color.b))));
  vec3 spill = textureLod(image,screen,3.4).rgb*.12
             + textureLod(image,screen,5.1).rgb*.23
             + textureLod(image,screen,6.5).rgb*.17;
  color += max(vec3(0.),spill-.085);
  // Meter the central field so a sliver of sky does not black out a shaded room.
  vec3 field = textureLod(image,vec2(.5),7.).rgb;
  float luminance = dot(field, vec3(.2126,.7152,.0722));
  float exposure = clamp(.088/(luminance+.006),1.32,5.6);
  color *= exposure;
  color = color * (1. + color*.11) / (1. + color);
  color = pow(color, vec3(1.09,1.05,1.03));
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (grain-.5)*.024;
}
