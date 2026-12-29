import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import test from 'node:test'
import { BoxGeometry, Group, InstancedMesh, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three'
import { webgpuPictures } from '../../tools/webgpu-patch.ts'

const dataModule = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const webgpuPath = fileURLToPath(import.meta.resolve('three/webgpu'))
const core = pathToFileURL(join(dirname(webgpuPath), 'three.core.js')).href
const source = webgpuPictures().transform(readFileSync(webgpuPath, 'utf8'), webgpuPath).code
const { RenderObject } = await import(dataModule(source.replaceAll("'./three.core.js'", "'" + core + "'")
  + '\nexport { RenderObject }'))
const bundled = await build({ entryPoints: ['engine/let-go.ts'], bundle: true, external: ['three'], format: 'esm', write: false })
const { letGo } = await import(dataModule(bundled.outputFiles[0].text.replaceAll('"three"', JSON.stringify(import.meta.resolve('three')))))

test('repeated area eviction releases each render object while the same material remains in another area', () => {
  const material = new MeshBasicMaterial()
  const scene = new Scene(), camera = new PerspectiveCamera()
  const nodes = { getCacheKey: () => 0 }
  const rendered = mesh => new RenderObject(nodes, {}, {}, mesh, material, scene, camera, {}, {}, null)
  const nearby = new Mesh(new BoxGeometry(), material)
  scene.add(nearby)
  const kept = rendered(nearby)
  let keptDisposals = 0
  kept.onDispose = () => keptDisposals++

  for (let i = 0; i < 25; i++) {
    const chunk = new Group()
    const mesh = new InstancedMesh(new BoxGeometry(), material, 2)
    const draw = rendered(mesh)
    let freed = 0, buffersFreed = false, instancesFreed = false
    draw.onDispose = () => {
      assert(buffersFreed)
      assert(instancesFreed)
      freed++
    }
    mesh.geometry.addEventListener('dispose', () => { buffersFreed = true })
    mesh.addEventListener('dispose', () => { instancesFreed = true })
    chunk.add(mesh)
    scene.add(chunk)
    assert(material.hasEventListener('dispose', draw.onMaterialDispose))
    letGo(chunk, true)
    assert.equal(freed, 1)
    assert.equal(chunk.parent, null)
    assert(!material.hasEventListener('dispose', draw.onMaterialDispose))
    assert(!mesh.hasEventListener('kowloon-evict', draw.onMaterialDispose))
  }

  assert.equal(keptDisposals, 0)
  assert(material.hasEventListener('dispose', kept.onMaterialDispose))
  material.dispose()
  assert.equal(keptDisposals, 1)
})
