import * as T from 'three'
import type { Person } from '../../../../../../components/characters/people'

// Small alterations to a figure's clothes, made in the unposed mesh by height above the sole (metres).
// The shared figures tint their shoes with the shirt colour and have no shorts; a blue jacket would give blue
// shoes and a schoolboy would wear jeans. Both are put right here without touching the shared models.
type Cut = { vertex?: (p: T.Vector3) => void, paint: string, key: string }

// Give one garment (the mesh whose name ends with part) its rest height in the shader, then run paint, a piece of
// fragment code that may read vRest (height) and vSide (distance from the middle) and change diffuseColor.
function alter(body: Person, part: 'Top' | 'Bottom' | 'Limbs', cut: Cut) {
  body.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.name.endsWith(part)) return
    const geometry = mesh.geometry = mesh.geometry.clone(), at = geometry.attributes.position, rest = new Float32Array(at.count * 2), p = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i)
      rest.set([p.y, Math.abs(p.x)], i * 2)
      if (cut.vertex) { cut.vertex(p); at.setXYZ(i, p.x, p.y, p.z) }
    }
    geometry.setAttribute('rest', new T.BufferAttribute(rest, 2))
    const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.customProgramCacheKey = () => key + cut.key
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.vertexShader = 'attribute vec2 rest; varying float vRest; varying float vSide;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest.x; vSide = rest.y;')
      shader.fragmentShader = 'varying float vRest; varying float vSide;\n' + shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + cut.paint)
    }
  })
}

const glsl = (hex: string) => { const c = new T.Color(hex); return 'vec3(' + c.r.toFixed(4) + ',' + c.g.toFixed(4) + ',' + c.b.toFixed(4) + ')' }

// Shoes of their own colour, whatever the shirt: below top (metres) the shirt's tint is taken out again.
// Some figures keep their shoes with the shirt and some with the skin, so both are done.
export function shoes(body: Person, color: string, top = .115) {
  for (const part of ['Top', 'Limbs'] as const) alter(body, part, { key: 'shoes' + color + top, paint: `if (vRest < ${top.toFixed(3)}) diffuseColor.rgb = diffuseColor.rgb / max(diffuse, vec3(.02)) * ${glsl(color)};` })
}

// School shorts: the trouser leg is drawn in to a bare leg below the hem, with a white sock above the shoe.
// hem and sock are heights in the unposed figure; leg is how far each leg's middle is from the body's.
export function shorts(body: Person, hem: number, sock: number, leg: number) {
  alter(body, 'Bottom', {
    key: 'shorts' + hem,
    vertex: p => {
      if (p.y > hem) return
      const side = Math.sign(p.x) * leg, slim = .26 * T.MathUtils.smoothstep(hem - p.y, 0, .05)
      p.x = side + (p.x - side) * (1 - slim); p.z *= 1 - slim * .8
    },
    // The same skin tone the shared rolled sleeves paint (components/characters/people/sleeves.ts).
    paint: `if (vRest < ${hem.toFixed(3)}) {
      float fold = diffuseColor.g / max(diffuse.g, .02);
      diffuseColor.rgb = vRest < ${sock.toFixed(3)} ? vec3(.78,.77,.72) * (.86 + .14 * step(.5, fract(vSide * 160.))) : vec3(.37,.22,.155) * (.92 + .1 * fold);
      diffuseColor.rgb *= mix(.55, 1., smoothstep(0., .02, ${hem.toFixed(3)} - vRest));
    }`,
  })
  // The trouser folds would show on the bare leg.
  body.model.traverse(o => { const mesh = o as T.SkinnedMesh; if (mesh.isSkinnedMesh && mesh.name.endsWith('Bottom')) (mesh.material as T.MeshPhysicalMaterial).normalMap = null })
}
