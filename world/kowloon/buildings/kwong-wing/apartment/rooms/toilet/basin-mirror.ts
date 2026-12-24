import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { reflectThrough } from '../../../../../../../engine/batch-visibility'
import { storeLikeScreen } from '../../../../../../../engine/reflection-format'
import { tier, lightGraphics } from '../../../../../../../engine/quality'

export function reflectBathroom(g: T.Group, pane: T.Mesh, stains: T.Texture) {
  // Keep the dull silver backing on phones and beyond the bathroom doorway.
  if (lightGraphics || tier === 'low') return
  const glass = new Reflector(pane.geometry.clone(), {
    color: 0xffffff, textureWidth: 1, textureHeight: 1, multisample: 2, clipBias: .001,
  })
  // Static batching rewrites the backing geometry and drops render callbacks.
  glass.userData.live = true
  glass.layers.set(1)
  glass.name = 'Basin reflection'
  glass.rotation.copy(pane.rotation)
  glass.position.copy(pane.position)
  glass.position.x -= .0005
  reflectThrough(glass)
  const shader = glass.material as T.ShaderMaterial
  shader.uniforms.foxing = { value: stains }
  shader.vertexShader = 'varying vec2 surfaceUv;\n' + shader.vertexShader.replace(
    'vUv = textureMatrix', 'surfaceUv = uv; vUv = textureMatrix')
  shader.fragmentShader = 'uniform sampler2D foxing; varying vec2 surfaceUv;\n' + shader.fragmentShader.replace(
    'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', `
      vec3 film = texture2D(foxing, surfaceUv).rgb;
      float loss = 1.0 - smoothstep(.016, .058, film.g);
      vec3 silver = base.rgb * vec3(.78, .83, .79) + .18 * film;
      gl_FragColor = vec4(mix(silver, film, loss), 1.0);
    `)
  storeLikeScreen(glass)
  const reflect = glass.onBeforeRender.bind(glass)
  const eye = new T.Vector3()
  const target = glass.getRenderTarget()
  glass.onBeforeRender = (renderer, scene, camera, geometry, material, group) => {
    glass.worldToLocal(camera.getWorldPosition(eye))
    const active = eye.z > 0 && eye.lengthSq() < 3.24
    material.colorWrite = material.depthWrite = active
    if (!active) return
    const limit = tier === 'high' ? 1920 : 1600
    const canvas = renderer.domElement
    const scale = Math.min(1, limit / Math.max(canvas.width, canvas.height))
    target.setSize(Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale)))
    reflect(renderer, scene, camera, geometry, material, group)
  }
  g.add(glass)
}
