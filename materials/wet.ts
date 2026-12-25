import { patchConcrete } from './patches'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { depressions, rainOnConcrete, rainFilm } from './pools'
import { concreteFloor } from './concrete'
import { reflectGround } from '../engine/batch-visibility'
import { storeLikeScreen } from '../engine/reflection-format'

// How far the water's shader reads from the mirrored point, as a share of the reflection's picture:
// the relief bends the ray by up to half of 'bend' times 1.15, and the blur adds up to 1.24 times 'soften'.
const bend = [.045, .16], soften = [.0018, .006]
export const filmSpread = new T.Vector2(bend[0] * .5 * 1.15 + soften[0] * 1.24, bend[1] * .5 * 1.15 + soften[1] * 1.24)

// Poured floor worn into shallow pits and slow dips, as in the alley photographs (study-0, moma96).
// Only ever lowers the surface, so the reflection film above stays clear of it.
const hash = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) }
// Deep holes broken out of the slab, one candidate per 1.1 m cell. Plane coordinates: x across, y along.
const deepCell = 1.1
function deepPits(y0: number, y1: number) {
  const out: { x: number, y: number, r: number, depth: number }[] = []
  for (let gx = -2; gx <= 1; gx++) for (let gy = Math.floor(y0 / deepCell); gy <= Math.ceil(y1 / deepCell); gy++) {
    if (hash(gx + 40, gy + 9) > .42) continue
    out.push({ x: (gx + hash(gx + 3, gy)) * deepCell + .4, y: (gy + hash(gy + 8, gx)) * deepCell, r: .13 + hash(gx, gy + 21) * .2, depth: .045 + hash(gy, gx + 17) * .07 })
  }
  return out.filter(p => Math.abs(p.x) < 1.35)
}

function pitFloor(geo: T.PlaneGeometry, y0: number, y1: number) {
  const soft = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
    return hash(ix, iy) * (1 - u) * (1 - v) + hash(ix + 1, iy) * u * (1 - v) + hash(ix, iy + 1) * (1 - u) * v + hash(ix + 1, iy + 1) * u * v
  }
  const pos = geo.attributes.position
  const deep = deepPits(y0, y1)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i)
    let drop = (soft(x * 1.3, y * 1.3) - .3) * .04 + soft(x * 5, y * 5) * .008 + soft(x * 3, y * 11) * .012
    const cell = .32
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell)
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const gx = cx + dx, gy = cy + dy
      if (hash(gx, gy + 7) > .55) continue
      const px = (gx + hash(gx, gy)) * cell, py = (gy + hash(gy, gx + 3)) * cell
      const r = .035 + hash(gx + 5, gy) * .07, d = Math.hypot(x - px, y - py)
      if (d < r) drop += (1 - d / r) ** 1.6 * (.008 + hash(gy, gx) * .014)
    }
    for (const p of deep) { const d = Math.hypot(x - p.x, y - p.y) / p.r; if (d < 1) drop += (1 - d * d) ** 1.3 * p.depth }
    // Level out at both ends, so the joint with the next slab does not open into a straight dark line.
    pos.setZ(i, -Math.max(0, drop) * Math.min(1, (y - y0) / .35, (y1 - y) / .35))
  }
  geo.computeVertexNormals()
}

export function paving(scene: T.Scene, low: boolean, from: number, to: number) {
  const concrete = patchConcrete(concreteFloor())
  const mask=depressions()
  rainOnConcrete(concrete,mask,(to-from)/3,low?6:0)
  concrete.color.set('#aba79d')
  concrete.roughness = .94
  const geo = new T.PlaneGeometry(3, to - from, low ? 1 : 50, low ? 1 : Math.ceil((to - from) / .06))
  if (!low) pitFloor(geo, -(to - from) / 2, (to - from) / 2)
  const uv = geo.attributes.uv
  for(let i=0;i<uv.count;i++) uv.setY(i,uv.getY(i)*(to-from)/3)
  const floor = new T.Mesh(geo, concrete)
  floor.rotation.x = -Math.PI / 2
  floor.position.z = (from + to) / 2
  scene.add(floor)
  if (low) return floor
  const mirror = waterFilm(geo, mask, (to - from) / 3, concrete.normalMap!, rainFilm)
  mirror.rotation.copy(floor.rotation)
  // Reflections stay off the layer seen by other reflection cameras.
  mirror.layers.set(1)
  mirror.position.set(0, 0.003, floor.position.z)
  mirror.name='pavement-reflection'
  reflectGround(mirror as typeof mirror & { camera: T.Camera }, 26, .45, filmSpread)
  scene.add(mirror)
  const before = scene.onBeforeRender
  scene.onBeforeRender = function (...args) {
    if (mirror.visible && mirror.parent) mirror.userData.ahead(args[0], scene, args[2])
    before.apply(this, args)
  }
  return floor
}

// Standing water that mirrors the scene where the basin mask is low. The geometry is flat in its own XY plane, its uv.y
// runs over the same range the mask repeats by `tiles`, and `film` scales how much water there is.
export function waterFilm(geo: T.BufferGeometry, mask: T.Texture, tiles: number, detail: T.Texture, film: { value: number }) {
  const mirror = new Reflector(geo, {
    textureWidth: 768,
    textureHeight: 512,
    multisample: 0,
    clipBias: 0.002,
  })
  const mat = mirror.material as T.ShaderMaterial
  mat.transparent = true
  mat.depthWrite = false
  mat.uniforms.grit = { value: mask }
  mat.uniforms.rainFilm=film
  mat.uniforms.detail = { value: detail }
  mat.vertexShader =
    'varying vec2 tile; varying vec3 surfacePoint;\n' +
    mat.vertexShader.replace('void main() {', 'void main() { tile = uv; surfacePoint=(modelMatrix*vec4(position,1.)).xyz;')
  mat.fragmentShader =
    'varying vec2 tile; varying vec3 surfacePoint; uniform float rainFilm; uniform sampler2D grit, detail;\n' +
    mat.fragmentShader.replace(
      /vec4 base = texture2DProj[^;]+;\s*gl_FragColor = [^;]+;/,
      `float hollow=texture2D(grit,tile/vec2(1.,${tiles.toFixed(5)})).r;
     float pool=smoothstep(.545,.60,hollow)*rainFilm;
     vec4 ref=vUv;
     vec2 relief=texture2D(detail,tile).rg-.5;
     ref.xy+=relief*vec2(${bend[0]},${bend[1]})*ref.w*(1.15-pool*.83);
     vec2 coord=ref.xy/ref.w;
     vec2 blur=vec2(${soften[0]},${soften[1]})*(.24+1.-pool);
     vec3 reflected=.4*texture2D(tDiffuse,coord).rgb
       +.15*(texture2D(tDiffuse,coord+blur).rgb+texture2D(tDiffuse,coord-blur).rgb
       +texture2D(tDiffuse,coord+vec2(blur.x,-blur.y)).rgb
       +texture2D(tDiffuse,coord+vec2(-blur.x,blur.y)).rgb);
     float cosine=abs(normalize(cameraPosition-surfacePoint).y);
     float fresnel=.02+.98*pow(1.-cosine,5.);
     float coverage=pool*(.6+.4*pool);
     gl_FragColor=vec4(reflected,min(.56,fresnel)*coverage);`,
    )
  storeLikeScreen(mirror)
  const reflect = mirror.onBeforeRender
  function draw(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
    // The view being drawn has just placed every object. Do not walk the whole scene a second time.
    const placing = scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate = false
    try { (reflect as (...view: unknown[]) => void).call(mirror, renderer, scene, camera) } finally { scene.matrixWorldAutoUpdate = placing }
  }
  // Drawn from inside the view, the reflection has its own list of lights, and Three then checks every
  // material again in both passes of every frame. So a view that showed the water last frame gets its
  // reflection drawn first, before the view starts. Only the first frame draws it from inside.
  let wanted: T.Camera | null = null, ready: T.Camera | null = null
  mirror.userData.ahead = (renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) => {
    ready = null
    if (wanted !== camera) return
    wanted = null
    draw(renderer, scene, camera)
    ready = camera
  }
  mirror.onBeforeRender = function (renderer, scene, camera) {
    if (ready !== camera) draw(renderer, scene as T.Scene, camera)
    ready = null
    wanted = camera
    this.userData.reflectedCamera = camera.uuid
    this.userData.reflectedAt = renderer.info.render.frame
  }
  return mirror
}
