import * as T from 'three'

// Squeezes pictures on the graphics chip into ETC2 blocks, which phones and Apple computers draw from as they are:
// half a byte a point in place of four. The files stay small WebP pictures, and no copy is needed for each kind of device.
// Each block of 4 x 4 points is either two halves with one colour each and a brightness for every point, or one smooth
// slope of colour, which is finer in the dark. So keep things that lie side by side in one picture four points apart.
const shader = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D picture; out vec4 bytes;
const ivec2 steps[8] = ivec2[8](ivec2(2,8),ivec2(5,17),ivec2(9,29),ivec2(13,42),ivec2(18,60),ivec2(24,80),ivec2(33,106),ivec2(47,183));
ivec3 points[16];
int far_(ivec3 off) { return off.x * off.x * 3 + off.y * off.y * 5 + off.z * off.z * 2; }
// The best brightness steps for one half: how far off it is, the row of steps, and the bits of its points.
ivec4 half_(ivec3 base, bool flip, int side) {
  ivec4 best = ivec4(1 << 30, 0, 0, 0);
  for (int row = 0; row < 8; row++) {
    ivec4 now = ivec4(0, row, 0, 0);
    for (int i = 0; i < 16; i++) {
      int x = i >> 2, y = i & 3;
      if ((flip ? y : x) >> 1 != side) continue;
      int least = 1 << 30, code = 0;
      for (int k = 0; k < 4; k++) {
        int by = (k & 1) == 0 ? steps[row].x : steps[row].y;
        ivec3 off = clamp(base + (k > 1 ? -by : by), 0, 255) - points[i];
        int far = far_(off);
        if (far < least) { least = far; code = k; }
      }
      now.x += least; now.z |= (code >> 1) << i; now.w |= (code & 1) << i;
    }
    if (now.x < best.x) best = now;
  }
  return best;
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), corner = ivec2(at.x >> 1, at.y) * 4;
  for (int i = 0; i < 16; i++) points[i] = ivec3(texelFetch(picture, corner + ivec2(i >> 2, i & 3), 0).rgb * 255. + .5);
  int least = 1 << 30; ivec4 head = ivec4(0), tail = ivec4(0);
  for (int turn = 0; turn < 2; turn++) {
    bool flip = turn == 1;
    vec3 sum[2] = vec3[2](vec3(0), vec3(0));
    for (int i = 0; i < 16; i++) sum[(flip ? i & 3 : i >> 2) >> 1] += vec3(points[i]) / 8.;
    ivec3 a = ivec3(sum[0] * 31. / 255. + .5), b = ivec3(sum[1] * 31. / 255. + .5), step_ = b - a;
    // Colours close together are kept finer.
    bool close = all(greaterThanEqual(step_, ivec3(-4))) && all(lessThanEqual(step_, ivec3(3)));
    ivec3 colours, one, two;
    if (close) { colours = a << 3 | (step_ & 7); one = a << 3 | a >> 2; two = b << 3 | b >> 2; }
    else {
      a = ivec3(sum[0] * 15. / 255. + .5); b = ivec3(sum[1] * 15. / 255. + .5);
      colours = a << 4 | b; one = a * 17; two = b * 17;
    }
    ivec4 left = half_(one, flip, 0), right = half_(two, flip, 1);
    if (left.x + right.x >= least) continue;
    least = left.x + right.x;
    head = ivec4(colours, left.y << 5 | right.y << 2 | (close ? 2 : 0) | turn);
    int high = left.z | right.z, low = left.w | right.w;
    tail = ivec4(high >> 8, high & 255, low >> 8, low & 255);
  }
  // The smooth slope: the colours at the first point, four to the right and four down.
  vec3 middle = vec3(0), along = vec3(0), down = vec3(0);
  for (int i = 0; i < 16; i++) {
    vec3 p = vec3(points[i]);
    middle += p / 16.; along += p * (float(i >> 2) - 1.5) / 20.; down += p * (float(i & 3) - 1.5) / 20.;
  }
  vec3 first = middle - 1.5 * (along + down), fine = vec3(63, 127, 63) / 255.;
  ivec3 o = ivec3(clamp(first * fine, vec3(0), vec3(63, 127, 63)) + .5);
  ivec3 h = ivec3(clamp((first + 4. * along) * fine, vec3(0), vec3(63, 127, 63)) + .5);
  ivec3 v = ivec3(clamp((first + 4. * down) * fine, vec3(0), vec3(63, 127, 63)) + .5);
  ivec3 up = ivec3(2, 1, 2), back = ivec3(4, 6, 4), O = o << up | o >> back, H = h << up | h >> back, V = v << up | v >> back;
  int slope = 0;
  for (int i = 0; i < 16; i++) slope += far_(clamp((i >> 2) * (H - O) + (i & 3) * (V - O) + 4 * O + 2 >> 2, 0, 255) - points[i]);
  if (slope < least) {
    // A block says that it is a slope by a blue that runs over, while red and green must not.
    bool under = (o.z >> 3 & 3) + (o.z >> 1 & 3) < 4;
    head = ivec4((o.x >> 1 & 1) << 7 | o.x << 1 | o.y >> 6, (o.y >> 1 & 1) << 7 | (o.y & 63) << 1 | o.z >> 5,
      (under ? 4 : 224) | (o.z >> 3 & 3) << 3 | (o.z >> 1 & 3), (o.z & 1) << 7 | (h.x >> 1) << 2 | 2 | h.x & 1);
    tail = ivec4(h.y << 1 | h.z >> 5, (h.z & 31) << 3 | v.x >> 3, (v.x & 7) << 5 | v.y >> 2, (v.y & 3) << 6 | v.z);
  }
  bytes = vec4((at.x & 1) == 0 ? head : tail) / 255.;
}`

const cover = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`

const look = `#version 300 es
precision highp float; uniform sampler2D picture; uniform float size; out vec4 colour;
void main() { colour = textureLod(picture, gl_FragCoord.xy / 16., size); }`

function link(gl: WebGL2RenderingContext, text: string) {
  const program = gl.createProgram()!
  for (const [kind, words] of [[gl.VERTEX_SHADER, cover], [gl.FRAGMENT_SHADER, text]] as const) {
    const part = gl.createShader(kind)!
    gl.shaderSource(part, words)
    gl.compileShader(part)
    gl.attachShader(program, part)
  }
  gl.linkProgram(program)
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

// Some say that they know the format and then draw noise, as Apple's iPhone simulator does. So two pictures with known colours
// go to the card, each in two sizes, and are drawn and read back. Every row of blocks has a colour of its own.
function drawsTrue(gl: WebGL2RenderingContext, format: number) {
  const program = link(gl, look)
  if (!program) return false
  const colour = (picture: number, size: number, row: number) => [(picture * 9 + row * 2) % 32, (size * 13 + row) % 32, (row * 5 + 3) % 32]
  const maps = [0, 1].map(picture => {
    const map = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, map)
    gl.texStorage2D(gl.TEXTURE_2D, 2, format, 64, 64)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST_MIPMAP_NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    for (const size of [0, 1]) {
      const side = 64 >> size, across = side / 4, data = new Uint8Array(across * across * 8)
      for (let i = 0; i < across * across; i++)
        data.set([...colour(picture, size, Math.floor(i / across)).map(part => part << 3), 2], i * 8)
      gl.compressedTexSubImage2D(gl.TEXTURE_2D, size, 0, 0, side, side, format, data)
    }
    return map
  })
  const paper = gl.createRenderbuffer(), frame = gl.createFramebuffer(), seen = new Uint8Array(16 * 16 * 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
  gl.bindRenderbuffer(gl.RENDERBUFFER, paper)
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 16, 16)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, paper)
  gl.viewport(0, 0, 16, 16)
  gl.useProgram(program)
  let right = true
  for (const [picture, map] of maps.entries()) for (const size of [0, 1]) {
    gl.bindTexture(gl.TEXTURE_2D, map)
    gl.uniform1f(gl.getUniformLocation(program, 'size'), size)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.readPixels(0, 0, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, seen)
    for (let i = 0; i < 256; i++) {
      const wanted = colour(picture, size, (i >> 4) >> size)
      // Five bits a colour, plus the smallest brightness step.
      if (wanted.some((part, k) => Math.abs((part << 3 | part >> 2) - seen[i * 4 + k]) > 6)) right = false
    }
  }
  for (const map of maps) gl.deleteTexture(map)
  gl.deleteFramebuffer(frame)
  gl.deleteRenderbuffer(paper)
  gl.deleteProgram(program)
  return right
}

// Null where the graphics card does not know the format, or draws it wrong. Works in a worker as well.
export function squeezer() {
  const sheet = typeof document === 'undefined' ? new OffscreenCanvas(1, 1) : document.createElement('canvas')
  const gl = (sheet as HTMLCanvasElement).getContext('webgl2', { antialias: false, depth: false })
  // A card without this format cannot draw from the blocks.
  const known = gl?.getExtension('WEBGL_compressed_texture_etc')
  if (!gl || !known || !drawsTrue(gl, known.COMPRESSED_RGB8_ETC2)) return null
  // three.js is not used for the squeezing: a context of its own is thrown away with all that it held.
  const program = link(gl, shader)
  if (!program) return null
  gl.useProgram(program)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  const paper = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, paper)
  return {
    blocks(image: ImageBitmap) {
      const wide = image.width / 2, high = image.height / 4, out = new Uint8Array(wide * high * 4)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, wide, high)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, paper)
      gl.viewport(0, 0, wide, high)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, out)
      return out
    },
    done: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
  }
}

// The cards of most computers do not know the blocks, and have room for the picture as it is. S3TC tells a computer's card
// from a phone's, which would run out of memory.
const ofComputer = () => {
  const gl = document.createElement('canvas').getContext('webgl2'), known = !!gl?.getExtension('WEBGL_compressed_texture_s3tc')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return known
}
async function plainPicture(strips: string[]) {
  const images = await Promise.all(strips.map(async strip => createImageBitmap(await (await fetch(strip)).blob(),
    { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })))
  const sheet = document.createElement('canvas'), paper = sheet.getContext('2d')!
  sheet.width = images[0].width
  sheet.height = images.reduce((sum, image) => sum + image.height, 0)
  let y = 0
  for (const image of images) { paper.drawImage(image, 0, y); y += image.height; image.close() }
  const map = new T.Texture(sheet)
  map.flipY = false
  map.generateMipmaps = false
  // The graphics card has it then.
  map.onUpdate = () => { sheet.width = sheet.height = 0; map.onUpdate = null }
  return map
}

// One picture from strips that lie under each other. Sides are whole blocks of 4 points. One strip at a time is held in full.
// Gives null where a phone does not know the format or draws it wrong.
export async function squeezedPictures(lists: string[][], spaces: T.ColorSpace[]) {
  const own = squeezer()
  if (!own) return ofComputer() ? Promise.all(lists.map(async (strips, i) => {
    const map = await plainPicture(strips)
    map.colorSpace = spaces[i]
    map.userData.keepSize = true
    map.minFilter = map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return map
  })) : null
  const out: T.Texture[] = []
  for (const [i, strips] of lists.entries()) {
    const parts: Uint8Array[] = []
    let width = 0, height = 0
    for (const strip of strips) {
      const blob = await (await fetch(strip)).blob()
      const image = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      parts.push(own.blocks(image))
      width = image.width
      height += image.height
      image.close()
    }
    const data = new Uint8Array(width * height / 2)
    let at = 0
    for (const part of parts) { data.set(part, at); at += part.length }
    const map = new T.CompressedTexture([{ data, width, height }], width, height, T.RGB_ETC2_Format)
    map.colorSpace = spaces[i]
    map.userData.keepSize = true
    map.minFilter = map.magFilter = T.LinearFilter
    // The graphics card has it then.
    map.onUpdate = () => { map.mipmaps = []; map.onUpdate = null }
    map.needsUpdate = true
    out.push(map)
  }
  own.done()
  return out
}
