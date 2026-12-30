import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { corridor, lot } from '../plan'
import { bath } from './layouts/bath'

const start = corridor + .05
const width = lot.east - start
const tub = bath.items.find(([name]) => name === 'tub')!
const bunk = bath.items.find(([name]) => name === 'tubebunk')!

// Inferred knocks along the ruled render edge. Keep the entire profile
// inside the old 12 mm band, including the rounded turn back to plaster.
function lining() {
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  const rand = random(173)
  const columns = Math.ceil(width / .009)
  for (let i = 0; i <= columns; i++) {
    const x = .0005 + (width - .001) * i / columns
    const dent = (at: number, span: number) => Math.max(0, 1 - Math.abs(x - at) / span)
    const knocks = Math.max(dent(.24, .05), dent(bunk[1] - bunk[4] / 2, .036), dent(bunk[1] + bunk[4] / 2, .077),
      dent(tub[1] - .14, .064), dent(tub[1] - .045, .023), dent(tub[1] + .32, .04))
    const loss = knocks * (.4 + .6 * rand())
    const top = 1.099 - .0006 * Math.sin(17 * x) - .0004 * rand() - .013 * loss
    const bevel = .0026 + .005 * loss
    const toe = .002 + .004 * rand() * Math.max(dent(.33, .19), dent(tub[1], .63))
    const profile = [
      [.0006, .0115 - toe],
      [toe, .011],
      [toe + .004, .0115],
      [top - bevel - .005, .0115],
      [top - bevel, .0115],
      [top - bevel * .34, .0115 - bevel * .24],
      [top - bevel * .06, .0115 - bevel * .65],
      [top, .0115 - bevel],
      [top, .0005],
    ]
    for (const [j, [up, depth]] of profile.entries()) {
      const k = points.length / 3
      points.push(x, up, -depth)
      // Continue the enamel scan over the lip without stretching it.
      uv.push(x / width, (up + (up > 1 ? .0115 - depth : 0)) / 1.111)
      if (i && j) {
        const prev = k - profile.length
        indices.push(prev - 1, prev, k - 1, k - 1, prev, k)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function oilPaint(base: T.MeshStandardMaterial) {
  const finish = base.clone()
  finish.customProgramCacheKey = () => base.customProgramCacheKey() + '-bath-dado'
  finish.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer)
    shader.uniforms.liningSize = { value: new T.Vector2(width, 1.111) }
    shader.uniforms.tubX = { value: tub[1] }
    shader.vertexShader = 'uniform vec2 liningSize;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vMapUv = panelUV * liningSize * vec2(-.5, .5);
      vNormalMapUv = vMapUv;
      vRoughnessMapUv = vMapUv;
    `)
    shader.fragmentShader = 'uniform vec2 liningSize; uniform float tubX;\n' +
      shader.fragmentShader.replace('#include <metalnessmap_fragment>', `
        #include <metalnessmap_fragment>
        float along = panelUV.x * liningSize.x;
        float splash = 1. - smoothstep(.19, .78, abs(along - tubX));
        float reach = .045 + splash * (.14 + .24 * streaks) + .11 * (age - .5) + .05 * (grit - .5);
        float wet = 1. - smoothstep(reach - .05, reach + .07, flatHeight);
        float foot = 1. - smoothstep(.0, .024, flatHeight);
        float shoulder = smoothstep(1.075, 1.099, flatHeight + .014 * (grit - .5));
        float worn = .42 * age + .32 * grit + .26 * scratch + .16 * shoulder + .08 * wet + .13 * foot;
        // The turned edge starts lower where a knock has broken through to render.
        float turn = panelUV.y * liningSize.y - flatHeight;
        float broken = smoothstep(.0002, .0016, turn) * (1. - smoothstep(1.092, 1.098, flatHeight));
        float exposed = smoothstep(.715, .754, worn + .31 * broken);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.39,.33,.24) * (.5 + .7 * grit), exposed);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.58,.55,.44), wet) * (1. - .48 * foot);
        roughnessFactor = mix(roughnessFactor * (.79 - .16 * shoulder), .96, max(exposed, wet * .75));
      `)
  }
  return finish
}

export function bathDado(floor: number, plaster: number, paint: T.MeshStandardMaterial) {
  const mesh = new T.Mesh(lining(), oilPaint(paint))
  mesh.position.set(start, floor, plaster)
  return mesh
}
