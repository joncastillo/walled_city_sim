import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { corridor, lot } from '../plan'
import { washer } from './layouts/washer'

const start = corridor + .05
const width = lot.east - start
const height = 1.1

// 1B south wall. The wear is inferred. Keep the rendered band within the
// original 12 mm allowance, with no hidden faces against the slab or plaster.
function renderProfile() {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const rand = random(118)
  const columns = Math.ceil(width / .016)
  for (let i = 0; i <= columns; i++) {
    const x = .0005 + (width - .001) * i / columns
    const nick = (at: number, radius: number) => Math.max(0, 1 - Math.abs(x - at) / radius)
    const loss = Math.max(nick(.21, .057), nick(.32, .022), nick(1.59, .04), nick(3.72, .075), nick(4.92, .036))
    const chip = loss * (.45 + .55 * rand())
    const top = height - .001 * rand() - .009 * chip
    const bevel = .0025 + .005 * chip
    const profile = [
      [.0006, .0115],
      [top - bevel, .0115],
      [top - bevel * .28, .0115 - bevel * .26],
      [top, .0115 - bevel],
      [top, .0005],
    ]
    for (const [j, [up, depth]] of profile.entries()) {
      const k = positions.length / 3
      positions.push(x, up, -depth)
      // Unroll the lip so the scan runs continuously over the top.
      uv.push(x / width, (up + .0115 - depth) / (height + .011))
      if (i && j) {
        const prev = k - profile.length
        indices.push(prev - 1, prev, k - 1, k - 1, prev, k)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return shape
}

// Use the flat's oil paint and scan. The worn edge loses gloss, while
// repeated contact beside the open door polishes the surviving paint.
function enamel(base: T.MeshStandardMaterial) {
  const finish = base.clone()
  const machine = washer.items.find(([name]) => name === 'washer')!
  finish.customProgramCacheKey = () => base.customProgramCacheKey() + '-washer-dado'
  finish.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer)
    shader.uniforms.bandSize = { value: new T.Vector2(width, height + .011) }
    shader.uniforms.machineX = { value: machine[1] }
    shader.vertexShader = 'uniform vec2 bandSize;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vMapUv = panelUV * bandSize * vec2(-.5, .5);
      vNormalMapUv = vMapUv;
      vRoughnessMapUv = vMapUv;
    `)
    shader.fragmentShader = 'uniform vec2 bandSize; uniform float machineX;\n' +
      shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
        #include <metalnessmap_fragment>
        float along = panelUV.x * bandSize.x;
        float wash = 1. - smoothstep(.26, .78, abs(along - machineX));
        float tide = .045 + .17 * wash + .08 * (age - .5) + .06 * (streaks - .5);
        float soil = 1. - smoothstep(tide - .06, tide + .055, flatHeight);
        float rub = (1. - smoothstep(.08, .56, along)) * smoothstep(.63, 1., flatHeight);
        float lip = smoothstep(1.083, 1.099, flatHeight);
        float worn = .37 * age + .28 * grit + .35 * scratch + .13 * rub + .12 * soil + .1 * lip;
        float bare = smoothstep(.72, .76, worn);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.64,.59,.49), soil);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.38,.31,.22) * (.61 + .56 * grit), bare);
        roughnessFactor = mix(roughnessFactor * (.83 - .24 * rub), .94, bare);
      `)
  }
  return finish
}

export function washerDado(floor: number, plaster: number, paint: T.MeshStandardMaterial) {
  const mesh = new T.Mesh(renderProfile(), enamel(paint))
  mesh.position.set(start, floor, plaster)
  return mesh
}
