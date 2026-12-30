import * as T from 'three'
import { Node, type LightingModel, type MeshStandardNodeMaterial, type NodeBuilder, type NodeMaterial } from 'three/webgpu'
import {
  attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, diffuseColor, expression, frontFacing, mat4,
  materialLightMap, modelNormalMatrix, modelViewMatrix, modelWorldMatrix, nodeObject, normalLocal, normalView, normalViewGeometry,
  positionLocal, positionView, positionViewDirection, screenCoordinate, screenSize,
  select, varyingProperty, vec3, vec4,
} from 'three/tsl'
import type { LightingContext } from 'three/src/nodes/lighting/LightingContextNode.js'
import { changes } from './changes.ts'
import { crossings, PartCall, type Inputs } from './parts.ts'
import { definesOf, takeApart, type Finish } from './source.ts'
import { outside, patchedShader, stockOf } from './values.ts'

// Draws the project's WebGL finishes on WebGPU. A finish is written once, as a patch of the Three.js shader
// ('onBeforeCompile'), and is translated here when it is first drawn, so a new one needs nothing extra. What cannot be
// translated is drawn with its plain material and listed in 'untranslated'.
export const untranslated = new Map<string, string>()
const stockPatch = T.Material.prototype.onBeforeCompile
export const isPatched = (material: T.Material) => material.onBeforeCompile !== stockPatch && !!stockOf(material)

const known = new Map<string, Finish | null>()
function finishOf(material: T.Material, { object, geometry, renderer }: NodeBuilder) {
  const defines = definesOf(material, object!, geometry!, renderer.getRenderTarget()?.samples ?? renderer.samples)
  const key = material.type + material.customProgramCacheKey() + JSON.stringify(defines)
  let finish = known.get(key)
  if (finish !== undefined) return finish
  try {
    const { vertexShader, fragmentShader } = patchedShader(material), stock = stockOf(material)
    finish = takeApart(vertexShader, fragmentShader, { vertex: stock.vertexShader, fragment: stock.fragmentShader }, defines)
  } catch (error) {
    untranslated.set(material.name || material.customProgramCacheKey().slice(0, 60), String(error))
    finish = null
  }
  known.set(key, finish)
  return finish
}

// Nothing is known of the thing to draw until its shader is built, so the finish is put on then.
export function wearPatch(node: NodeMaterial, source: T.Material) {
  const setup = node.setup.bind(node)
  node.setup = builder => {
    const finish = finishOf(source, builder)
    if (finish) {
      try { putOn(node as MeshStandardNodeMaterial, source, finish, builder) } catch (error) {
        untranslated.set(source.name || source.customProgramCacheKey().slice(0, 60), String(error))
      }
    }
    return setup(builder)
  }
}

const shared = (name: string, type: string) => expression('g_' + name, type)
const has = (finish: Finish, name: string) => finish.fragment.globals.some(one => one.name === name)

function putOn(node: MeshStandardNodeMaterial, source: T.Material, finish: Finish, builder: NodeBuilder) {
  const object = builder.object as T.InstancedMesh, lit = !(source as T.MeshBasicMaterial).isMeshBasicMaterial
  const back = source.side === T.BackSide ? -1 : 1
  const given = { vNormal: normalViewGeometry.mul(back), vViewPosition: positionView.negate() }
  const crossing = crossings(finish, Object.keys(given))
  const from = { vertex: outside(finish.vertex, source), fragment: outside(finish.fragment, source) }
  const text = { vertex: { parts: finish.vertex, pictures: from.vertex.pictures, crossing, holder: new Node('void') },
    fragment: { parts: finish.fragment, pictures: from.fragment.pictures, crossing, holder: new Node('void') } }
  const camera = { viewMatrix: cameraViewMatrix, cameraPosition }
  const call = (stage: 'vertex' | 'fragment', part: number, inputs: Inputs) => builder.stack.add(new PartCall(text[stage], part,
    inputs) as never)

  const place = node.setupPosition.bind(node)
  node.setupPosition = own => {
    const { attributes } = builder.geometry!, shape: Inputs = { position: attribute('position', 'vec3') }
    if (attributes.normal) shape.normal = attribute('normal', 'vec3')
    for (const name of ['uv', 'uv1', 'uv2', 'uv3']) if (attributes[name]) shape[name] = attribute(name, 'vec2')
    if (attributes.color) shape.color = attribute('color', attributes.color.itemSize === 4 ? 'vec4' : 'vec3')
    // The renderer places copies itself, before the second part. To the parts each looks like a thing of its own.
    call('vertex', 0, { ...from.vertex.inputs, ...shape, ...camera, modelMatrix: modelWorldMatrix, modelViewMatrix,
      projectionMatrix: cameraProjectionMatrix, normalMatrix: modelNormalMatrix, instanceMatrix: mat4(new T.Matrix4()),
      instanceColor: vec3(1) })
    if (finish.moves) {
      positionLocal.assign(shared('transformed', 'vec3'))
      if (finish.vertex.globals.some(({ name }) => name === 'objectNormal')) normalLocal.assign(shared('objectNormal', 'vec3'))
    }
    const placed = place(own)
    const after: Inputs = { transformed: positionLocal }, painted = finish.vertex.globals.find(({ name }) => name === 'vColor')
    if (object.instanceColor && painted) {
      const own = varyingProperty('vec3', 'vInstanceColor')
      after.vColor = shared('vColor', painted.type).mul(painted.type === 'vec4' ? vec4(own, 1) : own)
    }
    call('vertex', 1, after)
    return placed
  }
  if (finish.places) node.vertexNode = shared('gl_Position', 'vec4')

  node.setupDiffuseColor = () => {
    call('fragment', 0, { ...from.fragment.inputs, ...given, ...camera, gl_FrontFacing: select(frontFacing, 1, 0),
      // WebGL counts rows from the bottom. Match its ordered coverage pattern even on offscreen targets.
      gl_FragCoord: vec4(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y), 0, 1) })
    diffuseColor.assign(shared('diffuseColor', 'vec4'))
    // The translated alpha test already ran. Some finishes replace it with their own sample coverage.
    if (!node.transparent && node.blending === T.NormalBlending && !node.alphaToCoverage) diffuseColor.a.assign(1)
  }
  if (has(finish, 'normal') && lit) node.normalNode = shared('normal', 'vec3')
  if (has(finish, 'roughnessFactor')) node.roughnessNode = shared('roughnessFactor', 'float')
  if (has(finish, 'metalnessFactor')) node.metalnessNode = shared('metalnessFactor', 'float')
  if (has(finish, 'totalEmissiveRadiance')) node.emissiveNode = shared('totalEmissiveRadiance', 'vec3')
  if (!finish.fogged) node.fog = false

  const gathered = Object.fromEntries(['directDiffuse', 'indirectDiffuse', 'directSpecular', 'indirectSpecular']
    // Three.js gathers the light in variables of these names.
    .map(name => ['reflected_' + name, lit ? expression(name, 'vec3') : vec3(0)]))
  if (finish.bends || finish.dyes || finish.backlit || finish.wrapWidth) {
    const model = node.setupLightingModel.bind(node)
    node.setupLightingModel = () => {
      const lamps = model()
      if (finish.backlit || finish.wrapWidth) {
        const direct = lamps.direct.bind(lamps)
        const width = finish.wrapWidth && vec3(...finish.wrapWidth)
        lamps.direct = (light, own) => {
          direct(light, own)
          // Add only the difference to Three's diffuse term. Keep its shadows and specular response.
          const cosine = normalView.dot(light.lightDirection)
          const extra = width ? width.add(cosine).div(width.add(1)).saturate().sub(cosine.saturate())
            : cosine.negate().saturate().mul(from.fragment.inputs.through)
          const reflected = nodeObject(light.reflectedLight.directDiffuse)
          reflected.addAssign(diffuseColor.rgb.mul(light.lightColor).mul(extra).mul(1 / Math.PI))
        }
      }
      if (!finish.bends && !finish.dyes) return lamps
      const indirect = (lamps as LightingModel).indirect.bind(lamps)
      lamps.indirect = given => {
        const context = (given as unknown as { context: LightingContext }).context as unknown as Record<string,
          unknown> & { reflectedLight: object }
        const arriving = { irradiance: context.irradiance, iblIrradiance: context.iblIrradiance, radiance: context.radiance } as Inputs
        const back = (values: object, before = '') => {
          for (const [name, value] of Object.entries(values)) {
            if (has(finish, before + name)) nodeObject(value as ReturnType<typeof vec3>).assign(shared(before + name, 'vec3'))
          }
        }
        if (finish.bends) {
          call('fragment', 2, { ...arriving, ...gathered, geometryNormal: normalView, geometryViewDir: positionViewDirection,
            geometryPosition: positionView,
            lightMapIrradiance: (source as T.MeshStandardMaterial).lightMap ? materialLightMap : vec3(0) })
          back(arriving)
          back(context.reflectedLight, 'reflected_')
        }
        indirect(given)
        if (finish.dyes) {
          call('fragment', 3, gathered)
          back(context.reflectedLight, 'reflected_')
        }
      }
      return lamps
    }
  }

  if (finish.tints) {
    const output = node.setupOutput.bind(node)
    node.setupOutput = (own, light) => {
      call('fragment', 1, { outgoingLight: (light as ReturnType<typeof vec4>).xyz, ...gathered })
      return output(own, shared('gl_FragColor', 'vec4').max(0))
    }
  }
  // Three.js sends the values of a thing again when its material changed. It does not know those of the finish.
  const observe = node.setupObserver.bind(node), changed = changes(finish)
  node.setupObserver = own => {
    const observer = observe(own), needs = observer.needsRefresh.bind(observer)
    observer.needsRefresh = (thing, frame) => {
      const ours = changed(thing as never, (frame as unknown as { renderId: number }).renderId)
      return needs(thing, frame) || ours
    }
    return observer
  }
}
