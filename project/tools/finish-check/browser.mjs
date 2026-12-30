import * as T from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { isPatched, wearPatch, untranslated } from '../../../engine/gpu-shaders/index.ts'
import { patchedShader } from '../../../engine/gpu-shaders/values.ts'
import { difference } from './compare.mjs'
import { references, packed, exportNotes } from './materials.mjs'

const size = 192
const views = [
  { name: 'near', scale: .075, light: [1, .3, 1] },
  { name: 'far', scale: .8, light: [1, .3, 1] },
  { name: 'backlit', scale: .45, light: [.2, .15, -1] },
]

function card(material, shader) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-.5, .5, .5, -.5, .1, 4)
  const lamp = new T.DirectionalLight(0xffffff, 2.3)
  const geometry = new T.PlaneGeometry(1, 1, 4, 4)
  const uv = geometry.attributes.uv.clone()
  for (const name of ['uv1', 'uv2', 'uv3']) geometry.setAttribute(name, uv.clone())
  geometry.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(uv.count * 3).fill(1), 3))
  const plane = new T.Mesh(geometry, material)
  if (material.side === T.BackSide) plane.rotation.y = Math.PI
  camera.position.z = 2
  // Water projects the eye into the horizontal surface of a bowl using a derivative of world XZ.
  // On a vertical card that transform is singular, giving a false mismatch.
  const bowl = shader?.uniforms.waterRadius && shader.vertexShader.includes('attribute vec2 waterAt')
  if (bowl) {
    const radius = shader.uniforms.waterRadius.value, aspect = shader.uniforms.waterAspect.value
    const positions = geometry.attributes.position, offsets = uv.clone()
    geometry.rotateX(-Math.PI / 2).scale(2 * radius, 1, 2 * radius * aspect)
    for (let i = 0; i < positions.count; i++) offsets.setXY(i, positions.getX(i) / radius, positions.getZ(i) / radius)
    geometry.setAttribute('waterAt', offsets)
    camera.up.set(0, 0, -1)
    camera.position.set(.1, 1.2, .43)
    camera.lookAt(0, 0, 0)
  }
  scene.add(plane, lamp, new T.AmbientLight(0xffffff, .28))
  function set({ light, scale }) {
    if (bowl) {
      lamp.position.set(light[0], light[2], -light[1])
      camera.zoom = (scale < .1 ? 1 : .5) / shader.uniforms.waterRadius.value
      camera.updateProjectionMatrix()
    } else lamp.position.set(...light)
    const coords = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) coords.setXY(i, uv.getX(i) * scale, uv.getY(i) * scale)
    coords.needsUpdate = true
  }
  return { scene, camera, set, dispose: () => geometry.dispose() }
}

// Resolve multisampling into a linear byte target. WebGL and WebGPU read it from opposite corners.
async function reader(gpu) {
  const args = { antialias: true }
  const renderer = gpu ? new WebGPURenderer(args) : new T.WebGLRenderer(args)
  if (gpu) {
    await renderer.init()
    if (!renderer.backend.isWebGPUBackend) throw Error('Native WebGPU required')
    const convert = renderer.library.fromMaterial.bind(renderer.library)
    renderer.library.fromMaterial = material => {
      const node = convert(material)
      if (isPatched(material)) wearPatch(node, material)
      return node
    }
  } else {
    renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
      const reason = gl.getShaderInfoLog(fragment) || gl.getShaderInfoLog(vertex) || gl.getProgramInfoLog(program)
      throw Error('WebGL shader failed: ' + reason)
    }
  }
  const Target = gpu ? T.RenderTarget : T.WebGLRenderTarget
  const target = new Target(size, size, { samples: 4 })
  renderer.setClearColor(0x0f1931)
  async function draw({ scene, camera }) {
    // Rebind after each read. WebGL reads the resolve buffer, not the multisampled draw buffer.
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    if (gpu) return renderer.readRenderTargetPixelsAsync(target, 0, 0, size, size)
    const reverse = new Uint8Array(size * size * 4), upright = new Uint8Array(reverse.length)
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, size, size, reverse)
    for (let y = 0; y < size; y++) {
      upright.set(reverse.subarray(y * size * 4, (y + 1) * size * 4), (size - 1 - y) * size * 4)
    }
    return upright
  }
  return { draw, device: gpu && renderer.backend.device, dispose() { target.dispose(); renderer.dispose() } }
}

const srgb = Uint8ClampedArray.from({ length: 256 }, (_, i) =>
  255 * (i <= .0031308 * 255 ? i / 255 * 12.92 : 1.055 * (i / 255) ** (1 / 2.4) - .055))
function preview(pixels) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const rgba = Uint8ClampedArray.from(pixels, (n, i) => i % 4 === 3 ? 255 : srgb[n])
  canvas.getContext('2d').putImageData(new ImageData(rgba, size, size), 0, 0)
  return canvas.toDataURL('image/png')
}

window.compareFinishes = async examples => {
  const gl = await reader(false), gpu = await reader(true), results = []
  try {
    const entries = [...references(), ...examples]
    for (const entry of entries) {
      const { name, file, index } = entry
      const row = { name, file, index, key: entry.shader?.key, views: [], score: 0 }
      if (results.length && results.length % 50 === 0) console.info('Checked ' + results.length + '/' + entries.length)
      results.push(row)
      let material, sample
      gpu.device.pushErrorScope('validation')
      try {
        material = entry.make ? entry.make() : await packed(entry)
        const shader = isPatched(material) ? patchedShader(material) : undefined
        row.export = exportNotes(material, shader && { fragment: shader.fragmentShader })
        sample = card(material, shader)
        if (shader) {
          const attributes = [...shader.vertexShader.matchAll(/attribute\s+\w+\s+(\w+)\s*;/g)]
          const missing = attributes.map(m => m[1]).filter(name => !sample.scene.children[0].geometry.hasAttribute(name))
          if (missing.length) row.context = 'Needs scene attributes ' + missing.join(', ')
        }
        untranslated.clear()
        let control
        for (const view of views) {
          sample.set(view)
          const a = await gl.draw(sample), b = await gpu.draw(sample)
          if (entry === entries[0]) {
            if (view.name === 'near') control = [a[0], b[0]]
            if (view.name === 'backlit' && (a[0] >= control[0] || b[0] >= control[1])) {
              throw Error('A renderer did not update the lighting control')
            }
          }
          if (untranslated.size) throw Error([...untranslated.values()][0])
          const scores = difference(a, b, size)
          row.views.push({ name: view.name, ...scores })
          const score = Math.max(scores.colour, scores.detail)
          if (!row.images || score > row.score) {
            row.score = score
            row.worst = view.name
            row.images = [preview(a), preview(b)]
          }
        }
      } catch (error) {
        row.error = String(error).slice(0, 250)
      } finally {
        const validation = await gpu.device.popErrorScope()
        if (validation && !row.error) row.error = validation.message.slice(0, 250)
        sample?.dispose()
        if (!entry.make) material?.dispose()
      }
    }
    results.sort((a, b) => Number(!!b.error) - Number(!!a.error) || b.score - a.score)
    // Keep the numeric report for all, plus the most informative examples for quick visual review.
    let pairs = 0
    for (const row of results) if (row.file && row.images && ++pairs > 16) delete row.images
    return results
  } finally {
    gl.dispose()
    gpu.dispose()
  }
}
