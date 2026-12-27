// Steam off a pot: soft cards that turn to the eye, rise, spread and thin out. The graphics card moves them, so
// nothing has to call an update and a copy of the piece keeps steaming. Metres.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

const time = { value: 0 }
let vapour: T.MeshBasicMaterial | undefined

function material() {
  if (vapour) return vapour
  const map = canvasMap(128, 128, c => {
    const r = random(419)
    // A ragged wisp: many faint dabs, clear at the edge of the card.
    for (let i = 0; i < 70; i++) {
      const turn = r() * Math.PI * 2, out = r() * 34, x = 64 + Math.cos(turn) * out, y = 64 + Math.sin(turn) * out, size = 8 + r() * 20
      const dab = c.createRadialGradient(x, y, 0, x, y, size)
      dab.addColorStop(0, 'rgba(255,255,255,.13)'); dab.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = dab; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  vapour = new T.MeshBasicMaterial({ map, color: '#bdbab0', transparent: true, opacity: .34, depthWrite: false })
  vapour.onBeforeCompile = shader => {
    shader.uniforms.steamTime = time
    shader.vertexShader = 'uniform float steamTime;\nattribute vec3 puff;\nvarying float vFade;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
float seed = puff.z;
float life = fract(steamTime * .3 * (.8 + .4 * fract(seed * 7.3)) + seed);
vec3 at = transformed;
at.y += life * (.24 + .14 * fract(seed * 3.7));
at.x += life * (.045 * sin(steamTime * .9 + seed * 31. + life * 4.) + .08 * (fract(seed * 13.1) - .5));
at.z += life * (.035 * cos(steamTime * .7 + seed * 17. + life * 3.) + .05 * (fract(seed * 9.7) - .5));
vec4 mvPosition = modelViewMatrix * vec4(at, 1.);
float roll = seed * 6.283 + life * (fract(seed * 5.1) - .5) * 3.;
mvPosition.xy += mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * puff.xy * (.022 + .062 * life);
vFade = smoothstep(0., .14, life) * (1. - smoothstep(.3, 1., life));
gl_Position = projectionMatrix * mvPosition;`)
    shader.fragmentShader = 'varying float vFade;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vFade;')
  }
  vapour.customProgramCacheKey = () => 'stove-steam'
  vapour.onBeforeRender = () => { time.value = performance.now() / 1000 % 3600 }
  // A copy would lose the shader.
  vapour.clone = () => vapour!
  return vapour
}

/** Where steam leaves: [x, y, z, how many puffs]. */
export type Vent = [number, number, number, number]

export function potSteam(vents: Vent[], seed: number) {
  const r = random(seed + 77), position: number[] = [], uv: number[] = [], puff: number[] = [], index: number[] = []
  const box = new T.Box3()
  for (const [x, y, z, count] of vents) {
    box.expandByPoint(new T.Vector3(x - .13, y - .03, z - .1)).expandByPoint(new T.Vector3(x + .13, y + .46, z + .13))
    for (let i = 0; i < count; i++) {
      const phase = (i + r() * .6) / count, base = position.length / 3
      // All four corners sit on the vent; the shader opens the card out, so nothing can be tapped by mistake.
      for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        position.push(x, y, z)
        uv.push(cx * .5 + .5, cy * .5 + .5)
        puff.push(cx, cy, phase)
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('puff', new T.Float32BufferAttribute(puff, 3))
  geometry.setIndex(index)
  geometry.boundingBox = box
  geometry.boundingSphere = box.getBoundingSphere(new T.Sphere())
  const mesh = new T.Mesh(geometry, material())
  // Kept out of the merge and the light bake.
  mesh.userData.live = true
  mesh.userData.excludeFromBake = true
  return mesh
}
