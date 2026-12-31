import * as T from 'three'

// Many finishes work out their colour in a patched shader: a scan divided by its mean brightness, a glaze, a wash of
// dirt. A chunk keeps only the picture and the colour, so without help such a surface comes out up to 36 times too
// dark. Here each one is drawn twice, with its patch and without, and the export's colour makes up the difference.
type Any = Record<string, any>
export type Tone = [number, number, number]

const plainPatch = T.Material.prototype.onBeforeCompile
export const tones = new Map<T.Material, Tone>()

// Shades and cement have pictures of their own that already allow for their shaders (pictures.ts).
export const needsTone = (material: T.Material) => {
  const m = material as Any
  return !m.isShaderMaterial && !!m.color && m.visible && m.onBeforeCompile.toString() !== plainPatch.toString()
    && !m.userData.shadeInRed && !m.userData.chunkCement && !m.userData.chunkGauze
}

// How far the patched colour stands from the plain one, for each of red, green and blue. 'pixels' are RGBA, empty
// where alpha is 0. A pixel counts only where both drew something, as a patch may cut holes.
export function toneBetween(patched: ArrayLike<number>, plain: ArrayLike<number>): Tone | undefined {
  const a = [0, 0, 0], b = [0, 0, 0]
  let seen = 0
  for (let i = 0; i < plain.length; i += 4) {
    if (!(patched[i + 3] > 0) || !(plain[i + 3] > 0)) continue
    if (![0, 1, 2].every(k => Number.isFinite(patched[i + k]) && Number.isFinite(plain[i + k]))) continue
    seen++
    for (let k = 0; k < 3; k++) {
      a[k] += Math.max(0, patched[i + k])
      b[k] += Math.max(0, plain[i + k])
    }
  }
  if (seen < 12) return
  return a.map((v, k) => b[k] / seen < 1e-5 ? 1 : Math.min(250, Math.max(.05, v / b[k]))) as Tone
}

// The finish's own colour and nothing else: no light, fog or tone curve.
export function colourOnly(source: T.Material, patched: boolean) {
  // Not clone(): moving water and steam answer that with themselves, and this must never change the original.
  const copy = new (source.constructor as new () => T.Material)().copy(source) as Any
  Object.assign(copy, { transparent: false, opacity: 1, side: T.DoubleSide, depthWrite: true, depthTest: true, blending: T.NoBlending,
    polygonOffset: false, toneMapped: false, fog: false })
  copy.onBeforeCompile = (shader: Any, renderer: T.WebGLRenderer) => {
    if (patched) source.onBeforeCompile.call(copy as T.Material, shader as never, renderer)
    // The export stores such a scan in grey (pictures.ts), so it is the grey picture that has to be made up for.
    else if (source.userData.chunkGrey) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      '#include <map_fragment>\n#ifdef USE_MAP\ndiffuseColor.rgb = diffuse * dot(sampledDiffuseColor.rgb, vec3(.31, .57, .12));\n#endif')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <opaque_fragment>', 'gl_FragColor = vec4(diffuseColor.rgb, 1.);')
      .replace(/#include <(tonemapping|colorspace|fog|premultiplied_alpha|dithering)_fragment>/g, '')
  }
  const key = patched ? source.customProgramCacheKey() : ''
  copy.customProgramCacheKey = () => key + '-colour-only-' + patched + !!source.userData.chunkGrey
  return copy as T.Material
}

const size = 128

type Area = { x: number, z: number, radius: number }

// With 'around', only finishes that touch that part of the city are measured. Drawing one sends its pictures and shape
// to the graphics card, so both are taken off again: the whole city's at once do not fit in this PC's memory.
export async function measureTones(root: T.Object3D, renderer: T.WebGLRenderer, note: (line: string) => void = () => {}, around?: Area) {
  if (!(renderer as Any)?.isWebGLRenderer) throw Error('The colours of patched finishes are measured with WebGL.')
  // The mesh that shows the most of each finish.
  const shown = new Map<T.Material, { mesh: T.Mesh, slot: number, area: number }>(), box = new T.Box3(), span = new T.Vector3()
  root.updateMatrixWorld(true)
  root.traverse(o => {
    const mesh = o as T.Mesh & Any
    if (!mesh.isMesh || mesh.isSkinnedMesh || !mesh.geometry?.attributes.position) return
    for (const [slot, material] of [mesh.material].flat().entries()) {
      if (!material || !needsTone(material)) continue
      box.setFromObject(mesh)
      if (around) {
        const { x, z, radius } = around, dx = Math.max(box.min.x - x, 0, x - box.max.x), dz = Math.max(box.min.z - z, 0, z - box.max.z)
        if (Math.hypot(dx, dz) > radius) continue
      }
      box.getSize(span)
      const area = span.x * span.y + span.y * span.z + span.x * span.z
      if (!(area > (shown.get(material)?.area ?? 0))) continue
      shown.set(material, { mesh, slot, area })
    }
  })
  const target = new T.WebGLRenderTarget(size, size, { type: T.FloatType, colorSpace: T.NoColorSpace })
  const scene = new T.Scene(), camera = new T.OrthographicCamera(), centre = new T.Vector3(), none = new T.MeshBasicMaterial({ visible: false })
  const before = { target: renderer.getRenderTarget(), clear: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha(),
    auto: renderer.autoClear, shadows: renderer.shadowMap.autoUpdate }
  renderer.setClearColor(0, 0)
  renderer.autoClear = true
  renderer.shadowMap.autoUpdate = false
  let done = 0, failed = 0
  function draw(source: T.Mesh & Any, slot: number, material: T.Material) {
    const materials = Array.isArray(source.material) ? source.material.map((_: unknown, i: number) => i === slot ? material : none) : material
    let probe: T.Mesh
    if (source.isInstancedMesh) {
      const copies = new T.InstancedMesh(source.geometry, materials as T.Material, 0)
      Object.assign(copies, { instanceMatrix: source.instanceMatrix, instanceColor: source.instanceColor, count: source.count })
      probe = copies
    } else probe = new T.Mesh(source.geometry, materials)
    probe.matrixAutoUpdate = probe.matrixWorldAutoUpdate = false
    probe.matrixWorld.copy(source.matrixWorld)
    probe.frustumCulled = false
    scene.add(probe)
    const all = new Float32Array(size * size * 4 * 3)
    // From the side, from above and from the front, each filling the picture.
    for (const [i, from] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]].entries()) {
      const wide = (i === 0 ? span.z : span.x) / 2 + .01, high = (i === 1 ? span.z : span.y) / 2 + .01, deep = span.length() + 1
      Object.assign(camera, { left: -wide, right: wide, top: high, bottom: -high, near: .1, far: deep * 2 })
      camera.up.set(0, i === 1 ? 0 : 1, i === 1 ? -1 : 0)
      camera.position.set(from[0], from[1], from[2]).multiplyScalar(deep).add(centre)
      camera.lookAt(centre)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld(true)
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      const part = new Float32Array(size * size * 4)
      renderer.readRenderTargetPixels(target, 0, 0, size, size, part)
      all.set(part, i * part.length)
    }
    scene.remove(probe)
    if (probe instanceof T.InstancedMesh) probe.dispose()
    material.dispose()
    return all
  }
  // Pictures and shapes that the game itself had already sent stay where they are.
  const sent = (texture: T.Texture) => !!((renderer.properties as Any).get(texture) as Any).__webglTexture
  const pause = () => new Promise(done => setTimeout(done))
  try {
    for (const [material, { mesh, slot }] of shown) {
      box.setFromObject(mesh).getSize(span)
      box.getCenter(centre)
      const fresh = Object.values(material).filter((one): one is T.Texture => one instanceof T.Texture && !sent(one))
      const tone = toneBetween(draw(mesh, slot, colourOnly(material, true)), draw(mesh, slot, colourOnly(material, false)))
      if (tone) tones.set(material, tone)
      else failed++
      for (const texture of fresh) texture.dispose()
      mesh.geometry.dispose()
      if (++done % 10 === 0) await pause()
      if (done % 50 === 0) note('measured ' + done + '/' + shown.size + ' finishes')
    }
  } finally {
    target.dispose()
    none.dispose()
    renderer.setRenderTarget(before.target)
    renderer.setClearColor(before.clear, before.alpha)
    renderer.autoClear = before.auto
    renderer.shadowMap.autoUpdate = before.shadows
  }
  note('measured ' + done + ' finishes, ' + failed + ' without a result')
  return { done, failed }
}
