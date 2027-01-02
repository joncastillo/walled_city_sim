// The blocks that computers draw from, for engine/squeezed-picture.ts: half a byte a point, as with ETC2 on phones.
// Each block of 4 x 4 points keeps two colours and says for every point how far it lies between them.
export const bc1Shader = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D picture; out vec4 bytes;
const vec3 fine = vec3(31, 63, 31);
// Green has a step more than the others. Rounded by itself it tints what is dark and grey, so it takes the same steps.
int in565(vec3 colour) { ivec3 c = ivec3(clamp(colour, 0., 1.) * 31. + .5); return c.r << 11 | (c.g << 1 | c.g >> 4) << 5 | c.b; }
vec3 opened(int c) { return vec3(c >> 11, c >> 5 & 63, c & 31) / fine; }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), corner = ivec2(at.x >> 1, at.y) * 4;
  vec3 points[16], middle = vec3(0);
  for (int i = 0; i < 16; i++) { points[i] = texelFetch(picture, corner + ivec2(i & 3, i >> 2), 0).rgb; middle += points[i] / 16.; }
  // The direction in which the colours of the block differ most.
  mat3 spread = mat3(0);
  for (int i = 0; i < 16; i++) { vec3 off = points[i] - middle; spread += outerProduct(off, off); }
  vec3 way = vec3(.577);
  for (int i = 0; i < 6; i++) { vec3 next = spread * way; float reach = length(next); if (reach > 1e-9) way = next / reach; }
  float low = 1e9, high = -1e9;
  for (int i = 0; i < 16; i++) { float along = dot(points[i] - middle, way); low = min(low, along); high = max(high, along); }
  int a = in565(middle + way * high), b = in565(middle + way * low);
  // The larger number stands first, or the card reads the last step as black.
  if (a < b) { int c = a; a = b; b = c; }
  if ((at.x & 1) == 0) { bytes = vec4(a & 255, a >> 8, b & 255, b >> 8) / 255.; return; }
  vec3 one = opened(a), two = opened(b), steps[4] = vec3[4](one, two, (2. * one + two) / 3., (one + 2. * two) / 3.);
  ivec4 rows = ivec4(0);
  for (int i = 0; i < 16; i++) {
    int best = 0;
    float least = 1e9;
    for (int k = 0; k < 4; k++) {
      vec3 off = steps[k] - points[i];
      float far = dot(off * off, vec3(3, 5, 2));
      if (far < least) { least = far; best = k; }
    }
    rows[i >> 2] |= best << 2 * (i & 3);
  }
  bytes = a == b ? vec4(0) : vec4(rows) / 255.;
}`
