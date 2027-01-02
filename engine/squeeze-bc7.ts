// Finer blocks for computers, for engine/squeezed-picture.ts: a byte a point. The coarse ones (squeeze-bc1.ts) round every block
// to 32 steps a colour, which gave grey walls a pink or green tint of its own in each block (2027-01-02).
// This is the format's mode 6: two colours with 7 bits and a shared last bit, and for each point one of 16 steps between them.
export const bc7Shader = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D picture; out vec4 bytes;
const int parts[16] = int[16](0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64);
uvec4 block = uvec4(0);
int end = 0;
// Writes a number behind what is there, its lowest bit first.
void put(int value, int bits) {
  for (int i = 0; i < bits; i++, end++) block[end >> 5] |= uint(value >> i & 1) << uint(end & 31);
}
// The last bit is always 1, as the block holds no see-through points and those need it for a full 255.
ivec3 in7(vec3 colour) { return ivec3(clamp((colour - 1.) / 2. + .5, 0., 127.)); }
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), corner = ivec2(at.x >> 2, at.y) * 4;
  vec3 points[16], middle = vec3(0);
  for (int i = 0; i < 16; i++) { points[i] = texelFetch(picture, corner + ivec2(i & 3, i >> 2), 0).rgb * 255.; middle += points[i] / 16.; }
  // The direction in which the colours of the block differ most.
  mat3 spread = mat3(0);
  for (int i = 0; i < 16; i++) { vec3 off = points[i] - middle; spread += outerProduct(off, off); }
  vec3 way = vec3(.577);
  for (int i = 0; i < 6; i++) { vec3 next = spread * way; float reach = length(next); if (reach > 1e-6) way = next / reach; }
  float low = 1e9, high = -1e9;
  for (int i = 0; i < 16; i++) { float along = dot(points[i] - middle, way); low = min(low, along); high = max(high, along); }
  ivec3 a = in7(middle + way * low), b = in7(middle + way * high);
  int steps[16];
  for (int turn = 0; turn < 2; turn++) {
    vec3 one = vec3(a * 2 + 1), two = vec3(b * 2 + 1);
    for (int i = 0; i < 16; i++) {
      float least = 1e9;
      for (int k = 0; k < 16; k++) {
        vec3 off = floor((one * float(64 - parts[k]) + two * float(parts[k]) + 32.) / 64.) - points[i];
        float far = dot(off * off, vec3(3, 5, 2));
        if (far < least) { least = far; steps[i] = k; }
      }
    }
    // The first point has one bit less, so its step must lie in the lower half. Otherwise the two colours change places.
    if (steps[0] < 8) break;
    ivec3 c = a; a = b; b = c;
  }
  put(64, 7);
  for (int n = 0; n < 3; n++) { put(a[n], 7); put(b[n], 7); }
  put(127, 7); put(127, 7); put(3, 2);
  for (int i = 0; i < 16; i++) put(steps[i], i == 0 ? 3 : 4);
  uint word = block[at.x & 3];
  bytes = vec4(word & 255u, word >> 8 & 255u, word >> 16 & 255u, word >> 24) / 255.;
}`
