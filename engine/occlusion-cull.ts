import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { lateAnswers } from './late-answers'
import { restOf, resting, type Rest } from './still-scene'

// Skips objects that cannot show, with no change to the picture. Before a view is drawn, the large still
// surfaces of the scene are drawn alone, depth only, as one mesh. That depth picture is reduced to a small
// pyramid, and one draw tests every object's box on the graphics card: out of the picture, or wholly behind
// those surfaces. The answers are read back at once, so they belong to this very frame. Anything unsure is drawn.
// Reading at once makes the processor wait for the card. With 'late' they come a frame or two later (late-answers.ts).

const levels = 5
// A triangle this large, in square metres, is worth drawing as cover.
const large = .05
// A mesh needs this much of it, in square metres, to serve as cover.
const enough = 1.5
// Answers: 0 draw it, 1 wholly behind cover, 2 out of the picture, 3 in a part of a reflection nothing reads.
export const COVERED = 1, OUTSIDE = 2, UNREAD = 3

const quadVertex = 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }'
// The farthest depth in each block of four by four of the picture above.
const reduceFragment = 'precision highp float; precision highp sampler2D;\n' +
  'uniform sampler2D source; out vec4 color;\n' +
  'void main(){ ivec2 size=textureSize(source,0), base=ivec2(gl_FragCoord.xy)*4; float far=0.;\n' +
  ' for(int y=0;y<4;y++) for(int x=0;x<4;x++) far=max(far,texelFetch(source,min(base+ivec2(x,y),size-1),0).r);\n' +
  ' color=vec4(far,0.,0.,1.); }'
// Cover is stored already placed in the world. A reflection has no cover under the water or beyond its reach.
const coverVertex = 'in vec3 position; uniform mat4 viewProjection; out vec3 at; void main(){ at=position; gl_Position=viewProjection*vec4(position,1.); }'
const coverFragment = 'precision highp float; uniform float floorY, reach; uniform vec3 viewer; in vec3 at; out vec4 color;\n' +
  'void main(){ if(at.y<floorY||distance(at,viewer)>reach) discard; color=vec4(0.); }'
const sampler = Array.from({ length: levels }, (_, i) => 'uniform sampler2D level' + i + ';').join(' ')
const pick = Array.from({ length: levels }, (_, i) => 'if(l==' + i + ') return texelFetch(level' + i + ',min(p,textureSize(level' + i + ',0)-1),0).r;').join('\n ')
const testVertex = 'precision highp float; precision highp sampler2D;\n' +
  'in vec3 position; in vec3 extent;\n' +
  'uniform mat4 viewProjection; uniform vec2 screen, slots, spread; uniform float clipY, clip, read;\n' +
  'uniform vec3 eye, side, rise, ahead; uniform vec4 wet; uniform vec2 wetY;\n' +
  sampler + '\nout float gone;\n' +
  'float fetch(int l, ivec2 p){\n ' + pick + '\n return 1.; }\n' +
  'void main(){\n' +
  ' int id=gl_VertexID; float columns=slots.x;\n' +
  ' gl_Position=vec4((mod(float(id),columns)+.5)/columns*2.-1.,(floor(float(id)/columns)+.5)/slots.y*2.-1.,0.,1.); gl_PointSize=1.;\n' +
  ' gone=0.;\n' +
  ' vec3 lo=position-extent, hi=position+extent;\n' +
  // A reflection shows nothing below the water.
  ' if(clip>.5){ lo.y=max(lo.y,clipY-.004); if(hi.y<=lo.y){ gone=2.; return; } }\n' +
  // Every corner past the same edge of the picture, or behind the eye: the box is out of it. This holds for a box
  // that reaches behind the eye too, as each edge is one flat plane.
  ' vec4 corner[8]; int past=63;\n' +
  ' for(int i=0;i<8;i++){ vec4 c=viewProjection*vec4((i&1)==0?lo.x:hi.x,(i&2)==0?lo.y:hi.y,(i&4)==0?lo.z:hi.z,1.); corner[i]=c;\n' +
  '  past&=(c.x<-c.w?1:0)|(c.x>c.w?2:0)|(c.y<-c.w?4:0)|(c.y>c.w?8:0)|(c.z>c.w?16:0)|(c.w<1e-4?32:0); }\n' +
  ' if(past!=0){ gone=2.; return; }\n' +
  ' vec2 a=vec2(1e9), b=vec2(-1e9); float nearest=1e9;\n' +
  ' for(int i=0;i<8;i++){ vec4 c=corner[i];\n' +
  // What stands in front of a box that reaches behind the eye cannot be judged.
  '  if(c.w<1e-4) return; vec3 n=c.xyz/c.w; a=min(a,n.xy); b=max(b,n.xy); nearest=min(nearest,n.z); }\n' +
  ' if(b.x<-1.||a.x>1.||b.y<-1.||a.y>1.||nearest>1.){ gone=2.; return; }\n' +
  // The wet ground reads a reflection only where it lies, and at most 'spread' away from the mirrored point.
  // So follow the rays through the box's part of the picture, made wider by that much, to the water. The wet
  // ground dips into pits, so each ray is met at the lowest and at the highest level of that ground.
  ' if(read>.5){ vec2 fa=max(a-spread,-1.), fb=min(b+spread,1.), low=vec2(1e9), high=vec2(-1e9); int hits=0;\n' +
  '  for(int i=0;i<4;i++){ vec3 d=side*((i&1)==0?fa.x:fb.x)+rise*((i&2)==0?fa.y:fb.y)+ahead; if(d.y<=0.) continue;\n' +
  '   vec2 p=eye.xz+d.xz*((wetY.x-eye.y)/d.y), q=eye.xz+d.xz*((wetY.y-eye.y)/d.y); low=min(low,min(p,q)); high=max(high,max(p,q)); hits++; }\n' +
  '  if(hits==0||(hits==4&&(high.x<wet.x||low.x>wet.z||high.y<wet.y||low.y>wet.w))){ gone=3.; return; } }\n' +
  ' float depth=max(0.,nearest*.5+.5)-2e-6;\n' +
  // Two pixels wider all round, for edges that fall between the samples of a pixel.
  ' vec2 from=clamp((a*.5+.5)*screen-2.,vec2(0.),screen-1.), to=clamp((b*.5+.5)*screen+2.,vec2(0.),screen-1.);\n' +
  ' ivec2 i0=ivec2(from)/4, i1=ivec2(to)/4; int l=0;\n' +
  ' for(int s=0;s<' + (levels - 1) + ';s++){ if(max(i1.x-i0.x,i1.y-i0.y)<16) break; i0/=4; i1/=4; l++; }\n' +
  ' for(int y=0;y<16;y++){ if(i0.y+y>i1.y) break; for(int x=0;x<16;x++){ if(i0.x+x>i1.x) break;\n' +
  '  if(fetch(l,i0+ivec2(x,y))>=depth) return; } }\n' +
  ' gone=1.;\n' +
  '}'
const testFragment = 'precision highp float; in float gone; out vec4 color; void main(){ color=vec4(gone/255.,0.,0.,1.); }'

// A reflection in standing water: the water's height, where the real viewer stands, and the rules of what the
// reflection leaves out. 'wet' is the ground that reads the reflection and 'spread' how far off it reads, as a
// share of the picture; without 'wet' nothing is left out for being unread.
export type Mirror = { level: number, viewer: T.Vector3, reach: number, smallest: number, wet: T.Box3 | null, spread: T.Vector2 }
type Volume = T.Box3 | T.Sphere | null | undefined
type Cover = { mesh: T.Mesh, root: T.Object3D, geometry: T.BufferGeometry, position: T.BufferAttribute, version: number, start: number, count: number,
  size: number, twoSided: boolean, corners: number[], from: number, chain: number }
type View = { scene: T.Scene, shape: T.BufferGeometry, index: T.BufferAttribute, flags: Uint8Array, cover: T.WebGLRenderTarget, pyramid: T.WebGLRenderTarget[],
  result: T.WebGLRenderTarget, width: number, height: number, answers: Uint8Array,
  late?: ReturnType<typeof lateAnswers> }

export type Occlusion = ReturnType<typeof create>
let active: Occlusion | null = null
// Null where the graphics card cannot draw into the number pictures the test needs.
export function enableOcclusion(renderer: T.WebGLRenderer, late = false) {
  if (!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float')) return null
  return active ??= create(renderer, late)
}

const solid = (m: T.Material) => m.visible && !m.transparent && m.opacity >= 1 && !m.alphaTest && !m.alphaToCoverage && m.depthWrite && m.depthTest && m.colorWrite

function create(renderer: T.WebGLRenderer, late: boolean) {
  const columns = 256
  const fixed: T.Box3[] = []
  // 'part' is the part of the scene it stands in, and 'looked' when its place was last compared (still-scene.ts).
  const loose: { mesh: T.Object3D, local: () => Volume, seen: Float64Array, open: boolean, part?: Rest, looked: number }[] = []
  let sorted = -1
  const covers: Cover[] = [], points: number[] = []
  // Meshes with the same parent share one walk up to the scene each time.
  const chains: { parent: T.Object3D | null, root: T.Object3D, shown: boolean }[] = []
  let sealed = false, centres: T.BufferAttribute, extents: T.BufferAttribute, rows = 1, count = 0, placed = 0
  let master = new Uint32Array(0), world: T.BufferAttribute
  const views = new WeakMap<T.Camera, View>()
  const reduce = new FullScreenQuad(new T.RawShaderMaterial({
    glslVersion: T.GLSL3, vertexShader: quadVertex, fragmentShader: reduceFragment, depthTest: false, depthWrite: false, uniforms: { source: { value: null } },
  }))
  const viewProjection = { value: new T.Matrix4() }
  const uniforms: Record<string, T.IUniform> = {
    viewProjection, screen: { value: new T.Vector2() }, slots: { value: new T.Vector2(columns, 1) }, spread: { value: new T.Vector2() },
    clipY: { value: 0 }, clip: { value: 0 }, read: { value: 0 }, eye: { value: new T.Vector3() }, side: { value: new T.Vector3() },
    rise: { value: new T.Vector3() }, ahead: { value: new T.Vector3() }, wet: { value: new T.Vector4() }, wetY: { value: new T.Vector2() },
  }
  for (let i = 0; i < levels; i++) uniforms['level' + i] = { value: null }
  const dots = new T.Points(new T.BufferGeometry(), new T.RawShaderMaterial({
    glslVersion: T.GLSL3, vertexShader: testVertex, fragmentShader: testFragment, uniforms, depthTest: false, depthWrite: false, blending: T.NoBlending,
  }))
  dots.frustumCulled = false
  const stage = new T.Scene(), still = new T.Camera()
  stage.add(dots)
  stage.matrixWorldAutoUpdate = false
  const veil = { viewProjection, floorY: { value: -1e9 }, reach: { value: 1e9 }, viewer: { value: new T.Vector3() } }
  const coverSide = (side: T.Side) => new T.RawShaderMaterial({
    glslVersion: T.GLSL3, vertexShader: coverVertex, fragmentShader: coverFragment, colorWrite: false, side, uniforms: veil })
  const sides = [coverSide(T.FrontSide), coverSide(T.DoubleSide)]
  const box = new T.Box3(), centre = new T.Vector3(), half = new T.Vector3(), corner = new T.Vector3(), lens = new T.Matrix4()
  const eye = new T.Vector3(), ahead = new T.Vector3(), step = new T.Matrix4()

  function write(slot: number, bounds: T.Box3, grow: number) {
    bounds.getCenter(centre)
    bounds.getSize(half).multiplyScalar(.5).addScalar(grow)
    centres.setXYZ(slot, centre.x, centre.y, centre.z)
    extents.setXYZ(slot, half.x, half.y, half.z)
  }
  // Moves the boxes of the objects that moved since the last look.
  function place() {
    let from = Infinity, to = -1
    placed = 0
    if (sorted !== resting.version) {
      sorted = resting.version
      for (const item of loose) item.part = restOf(item.mesh)
    }
    for (let i = 0; i < loose.length; i++) {
      const item = loose[i]
      // Nothing in its part has been placed since. One in eight is compared anyway, in case its own shape changed.
      if (item.part && item.part.placedAt < item.looked && (i + resting.frame) % 8) continue
      item.looked = resting.frame
      const e = item.mesh.matrixWorld.elements, seen = item.seen, volume = item.local(), slot = fixed.length + i
      if (!volume) {
        // Its shape is not known just now, so nothing may hide it.
        if (item.open) continue
        item.open = true
        seen.fill(NaN)
        extents.setXYZ(slot, 1e4, 1e4, 1e4)
        from = Math.min(from, slot)
        to = Math.max(to, slot)
        continue
      }
      item.open = false
      const ball = volume instanceof T.Sphere, p = ball ? volume.center : volume.min, q = ball ? null : (volume as T.Box3).max
      const r = ball ? volume.radius : q!.x, s = q ? q.y : 0, t = q ? q.z : 0
      let same = seen[16] === p.x && seen[17] === p.y && seen[18] === p.z && seen[19] === r && seen[20] === s && seen[21] === t
      for (let k = 0; same && k < 16; k++) same = seen[k] === e[k]
      if (same) continue
      seen.set(e)
      seen[16] = p.x; seen[17] = p.y; seen[18] = p.z; seen[19] = r; seen[20] = s; seen[21] = t
      write(slot, (ball ? volume.getBoundingBox(box) : box.copy(volume as T.Box3)).applyMatrix4(item.mesh.matrixWorld), .02)
      from = Math.min(from, slot)
      to = Math.max(to, slot)
      placed++
    }
    if (to < 0) return
    for (const attribute of [centres, extents]) {
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(from * 3, (to - from + 1) * 3)
      attribute.needsUpdate = true
    }
  }
  // Cover counts only while the mesh it was taken from is drawn in this view, solid and unchanged.
  function usable(c: Cover, camera: T.Camera, smallest: number) {
    const mesh = c.mesh, finish = mesh.material
    if (!mesh.visible || !(mesh.layers.mask & camera.layers.mask) || c.size < smallest || Array.isArray(finish) || !solid(finish)) return false
    if (mesh.geometry !== c.geometry || c.geometry.attributes.position !== c.position || c.position.version !== c.version ||
        c.geometry.drawRange.start !== c.start || c.geometry.drawRange.count !== c.count) return false
    const chain = chains[c.chain]
    return mesh.parent === chain.parent && chain.shown
  }
  function walk() {
    for (const chain of chains) {
      let top: T.Object3D | null = null, shown = true
      for (let p = chain.parent; p; p = p.parent) { if (!p.visible) { shown = false; break } top = p }
      chain.shown = shown && top === chain.root
    }
  }
  function viewOf(camera: T.Camera) {
    let view = views.get(camera)
    if (view) return view
    const small = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }
    const shape = new T.BufferGeometry(), index = new T.BufferAttribute(new Uint32Array(Math.max(3, master.length)), 1)
    index.setUsage(T.DynamicDrawUsage)
    shape.setAttribute('position', world)
    shape.setIndex(index)
    const mesh = new T.Mesh(shape, sides), scene = new T.Scene()
    mesh.frustumCulled = false
    scene.add(mesh)
    scene.matrixWorldAutoUpdate = false
    views.set(camera, view = {
      scene, shape, index, flags: new Uint8Array(covers.length).fill(2),
      cover: new T.WebGLRenderTarget(1, 1, { ...small, depthTexture: new T.DepthTexture(1, 1) }),
      pyramid: Array.from({ length: levels }, () => new T.WebGLRenderTarget(1, 1, { ...small, format: T.RedFormat, type: T.FloatType, depthBuffer: false })),
      result: new T.WebGLRenderTarget(columns, 1, { ...small, depthBuffer: false }),
      width: 0, height: 0, answers: new Uint8Array(4),
    })
    return view
  }
  // Lists the cover this view may use, one-sided first. Only rebuilt when some mesh was shown, hidden or changed.
  function cloak(view: View, camera: T.Camera, smallest: number) {
    let changed = false
    walk()
    for (let i = 0; i < covers.length; i++) {
      const on = usable(covers[i], camera, smallest) ? 1 : 0
      if (view.flags[i] !== on) { view.flags[i] = on; changed = true }
    }
    if (!changed) return
    const array = view.index.array as Uint32Array
    let at = 0
    view.shape.clearGroups()
    for (let pass = 0; pass < 2; pass++) {
      const start = at
      for (let i = 0; i < covers.length; i++) {
        const c = covers[i]
        if (!view.flags[i] || c.twoSided !== (pass === 1)) continue
        array.set(master.subarray(c.from, c.from + c.corners.length), at)
        at += c.corners.length
      }
      view.shape.addGroup(start, at - start, pass)
    }
    view.index.clearUpdateRanges()
    view.index.addUpdateRange(0, at)
    view.index.needsUpdate = true
  }

  return {
    // List an object once, before seal(). A still object gives its box in the world; a moving one gives a way to
    // get its box or ball in its own frame.
    add(mesh: T.Object3D, bounds: T.Box3 | (() => Volume)) {
      if (sealed) return NaN
      if (bounds instanceof T.Box3) return fixed.push(bounds) - 1
      loose.push({ mesh, local: bounds, seen: new Float64Array(22).fill(NaN), open: true, looked: -1 })
      return -loose.length
    },
    // The place of an object's answer, from what add() returned: still objects come first.
    slot: (index: number) => index >= 0 ? index : fixed.length - index - 1,
    // A still, solid mesh under 'root' may serve as cover. 'bounds' is its box in the world.
    cover(mesh: T.Mesh, root: T.Object3D, bounds: T.Box3) {
      const finish = mesh.material as T.MeshStandardMaterial, geometry = mesh.geometry, position = geometry.attributes.position
      if (sealed || Array.isArray(mesh.material) || !(position instanceof T.BufferAttribute) || position.itemSize !== 3 ||
          (position.normalized && !(position.array instanceof Int16Array)) ||
          !solid(finish) || finish.side === T.BackSide || finish.alphaMap || finish.displacementMap || finish.wireframe ||
          geometry.morphAttributes.position || geometry.groups.length > 1) return false
      const index = geometry.index, start = geometry.drawRange.start, total = index ? index.count : position.count
      const to = Math.min(total, start + geometry.drawRange.count), p = position.array, e = mesh.matrixWorld
      // A phone stores corners as whole numbers (packBatchPositions), and most of its walls are stored that way.
      const scale = (e.getMaxScaleOnAxis() * (position.normalized ? 1 / 32767 : 1)) ** 2, flip = e.determinant() < 0
      const remap = new Map<number, number>(), corners: number[] = [], base = points.length / 3
      let area = 0
      for (let i = start; i + 2 < to; i += 3) {
        const i0 = index ? index.getX(i) : i, i1 = index ? index.getX(i + 1) : i + 1, i2 = index ? index.getX(i + 2) : i + 2
        const ax = p[i0 * 3], ay = p[i0 * 3 + 1], az = p[i0 * 3 + 2]
        const ux = p[i1 * 3] - ax, uy = p[i1 * 3 + 1] - ay, uz = p[i1 * 3 + 2] - az, vx = p[i2 * 3] - ax, vy = p[i2 * 3 + 1] - ay, vz = p[i2 * 3 + 2] - az
        const size = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2 * scale
        if (!(size >= large)) continue
        area += size
        corners.push(i0, flip ? i2 : i1, flip ? i1 : i2)
      }
      if (area < enough) return false
      for (let i = 0; i < corners.length; i++) {
        let at = remap.get(corners[i])
        if (at === undefined) {
          remap.set(corners[i], at = points.length / 3)
          corner.fromBufferAttribute(position, corners[i]).applyMatrix4(e)
          points.push(corner.x, corner.y, corner.z)
        }
        corners[i] = at
      }
      bounds.getSize(half)
      covers.push({ mesh, root, geometry, position, version: position.version, start, count: geometry.drawRange.count,
        size: Math.max(half.x, half.y, half.z), twoSided: finish.side === T.DoubleSide, corners, from: base, chain: 0 })
      return true
    },
    // After every object is listed. A still object's box never changes again.
    seal() {
      sealed = true
      count = fixed.length + loose.length
      rows = Math.max(1, Math.ceil(count / columns))
      centres = new T.BufferAttribute(new Float32Array(Math.max(1, count) * 3), 3)
      extents = new T.BufferAttribute(new Float32Array(Math.max(1, count) * 3), 3)
      centres.setUsage(T.DynamicDrawUsage)
      extents.setUsage(T.DynamicDrawUsage)
      for (const [slot, bounds] of fixed.entries()) write(slot, bounds, 0)
      // Until it is first placed, a moving object has a box nothing can hide.
      for (let i = 0; i < loose.length; i++) extents.setXYZ(fixed.length + i, 1e4, 1e4, 1e4)
      dots.geometry.setAttribute('position', centres)
      dots.geometry.setAttribute('extent', extents)
      dots.geometry.setDrawRange(0, count)
      ;(uniforms.slots.value as T.Vector2).set(columns, rows)
      world = new T.BufferAttribute(new Float32Array(points), 3)
      points.length = 0
      master = new Uint32Array(covers.reduce((sum, c) => sum + c.corners.length, 0))
      let at = 0
      const known = new Map<T.Object3D | null, number>()
      for (const c of covers) {
        master.set(c.corners, at); c.from = at; at += c.corners.length
        let chain = known.get(c.mesh.parent)
        if (chain === undefined || chains[chain].root !== c.root) known.set(c.mesh.parent, chain = chains.push({ parent: c.mesh.parent, root: c.root, shown: false }) - 1)
        c.chain = chain
      }
    },
    // For tests: the meshes whose large surfaces are cover in this camera's view just now.
    sources: (camera: T.Camera) => { const view = views.get(camera); return view ? covers.filter((_, i) => view.flags[i] === 1).map(c => c.mesh) : [] },
    info: () => ({ objects: count, moving: loose.length, moved: placed, covers: covers.length, triangles: master.length / 3 }),
    // The box last tested for a slot, in the world.
    box(slot: number, out: T.Box3) {
      const c = centres.array, h = extents.array, i = slot * 3
      out.min.set(c[i] - h[i], c[i + 1] - h[i + 1], c[i + 2] - h[i + 2])
      out.max.set(c[i] + h[i], c[i + 1] + h[i + 1], c[i + 2] + h[i + 2])
      return out
    },
    // Before a view is drawn into a picture of this size. Returns one answer for each slot, in every fourth
    // byte: 0 means draw it. Null when nothing can be said. 'moved' false: nothing moved since the last test.
    test(camera: T.PerspectiveCamera, width: number, height: number, mirror?: Mirror, moved = true) {
      if (!sealed || !count || width < 16 || height < 16) return null
      const view = viewOf(camera)
      if (view.width !== width || view.height !== height) {
        view.width = width; view.height = height
        view.cover.setSize(width, height)
        let w = width, h = height
        for (const target of view.pyramid) { w = Math.max(1, Math.ceil(w / 4)); h = Math.max(1, Math.ceil(h / 4)); target.setSize(w, h) }
      }
      if (view.result.height !== rows) { view.result.setSize(columns, rows); view.answers = new Uint8Array(columns * rows * 4) }
      cloak(view, camera, mirror ? mirror.smallest : 0)
      lens.copy(camera.projectionMatrix)
      const e = lens.elements, m = camera.matrixWorld.elements
      // A reflection is drawn with a slanted near plane, which makes its depths useless here. Its cover and its
      // boxes use the same eye with a plain lens, and what the slant cuts away is cut by height instead.
      if (mirror) { const near = .1, far = 1e5; e[2] = 0; e[6] = 0; e[10] = -(far + near) / (far - near); e[14] = -2 * far * near / (far - near) }
      viewProjection.value.multiplyMatrices(lens, camera.matrixWorldInverse)
      if (moved) place()
      const waits = late ? view.late ??= lateAnswers(renderer.getContext() as WebGL2RenderingContext, columns) : undefined
      waits?.begin(eye.setFromMatrixPosition(camera.matrixWorld), ahead)
      const settled = waits?.settled(count, viewProjection.value, centres.array, extents.array)
      if (waits?.busy()) return settled ?? null
      // Asked for the place where the eye will be: the world moves the other way.
      if (waits) viewProjection.value.multiply(step.makeTranslation(-ahead.x, -ahead.y, -ahead.z))
      veil.floorY.value = mirror ? mirror.level + .004 : -1e9
      veil.reach.value = mirror ? mirror.reach : 1e9
      if (mirror) veil.viewer.value.copy(mirror.viewer)
      const target = renderer.getRenderTarget(), clear = renderer.autoClear
      renderer.autoClear = true
      renderer.setRenderTarget(view.cover)
      renderer.render(view.scene, still)
      renderer.autoClear = false
      const pass = reduce.material as T.RawShaderMaterial
      for (const [i, level] of view.pyramid.entries()) {
        pass.uniforms.source.value = i ? view.pyramid[i - 1].texture : view.cover.depthTexture
        renderer.setRenderTarget(level)
        reduce.render(renderer)
        uniforms['level' + i].value = level.texture
      }
      ;(uniforms.screen.value as T.Vector2).set(width, height)
      uniforms.clip.value = mirror ? 1 : 0
      uniforms.clipY.value = mirror ? mirror.level : 0
      // The rule needs the mirror's eye below all of the wet ground.
      const read = mirror?.wet && m[13] < mirror.wet.min.y - .05 ? mirror.wet : null
      uniforms.read.value = read ? 1 : 0
      if (mirror && read) {
        // The ray through a point of the picture: side * x + rise * y + ahead, x and y from -1 to 1.
        ;(uniforms.eye.value as T.Vector3).setFromMatrixPosition(camera.matrixWorld)
        ;(uniforms.side.value as T.Vector3).set(m[0], m[1], m[2]).divideScalar(e[0])
        ;(uniforms.rise.value as T.Vector3).set(m[4], m[5], m[6]).divideScalar(e[5])
        ;(uniforms.ahead.value as T.Vector3).set(-m[8], -m[9], -m[10]).addScaledVector(uniforms.side.value, e[8]).addScaledVector(uniforms.rise.value, e[9])
        ;(uniforms.wet.value as T.Vector4).set(read.min.x, read.min.z, read.max.x, read.max.z)
        ;(uniforms.wetY.value as T.Vector2).set(read.min.y, read.max.y)
        // As a share of the picture on each side, plus two of its pixels for filtering.
        ;(uniforms.spread.value as T.Vector2).set(mirror.spread.x * 2 + 4 / width, mirror.spread.y * 2 + 4 / height)
      }
      renderer.setRenderTarget(view.result)
      renderer.render(stage, still)
      if (waits) waits.ask(rows, ahead)
      else renderer.readRenderTargetPixels(view.result, 0, 0, columns, rows, view.answers)
      renderer.setRenderTarget(target)
      renderer.autoClear = clear
      return waits ? settled ?? null : view.answers
    },
  }
}
