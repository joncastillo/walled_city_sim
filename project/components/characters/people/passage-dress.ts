// The tucked shirt and white sneakers of the young man walking past in city2. Worked from the unposed body, so
// they stay put on the figure as it moves.
import * as T from 'three'

type Shader = Parameters<T.Material['onBeforeCompile']>[0]

function meshes(model: T.Object3D, slot: RegExp) {
  const found: T.SkinnedMesh[] = []
  model.traverse(o => { if (o instanceof T.SkinnedMesh && slot.test(o.name)) found.push(o) })
  return found
}

// Adds to a mesh's shader after whatever it already does, with the unposed position in vRest.
function patch(mesh: T.SkinnedMesh, key: string, fragment: string) {
  const material = mesh.material as T.MeshPhysicalMaterial, before = material.onBeforeCompile, was = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: Shader, renderer) => {
    before.call(material, shader, renderer)
    shader.vertexShader = 'varying vec3 vRest;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;')
    shader.fragmentShader = 'varying vec3 vRest;\n' + shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      ${fragment}`)
  }
  material.customProgramCacheKey = () => was + key
}

// The man's top carries his shoes as well as his shirt. The shirt is tucked at the waist, so its tail is left out
// and the trousers show; the shoes are white leather sneakers with a grey sole and a dark heel tab.
export function tuckedWithSneakers(model: T.Object3D) {
  for (const mesh of meshes(model, /Top$/)) patch(mesh, '-sneakers', `
    if (vRest.y < .875 && vRest.y > .17) discard;
    if (vRest.y < .985 && vRest.y > .5) diffuseColor.rgb = vec3(.052, .13, .29);
    if (vRest.y <= .17) {
      vec3 leather = vec3(.74, .73, .69);
      if (vRest.y < .024) leather = vec3(.3, .29, .26);
      if (vRest.y > .05 && vRest.y < .105 && vRest.z > .035) leather = vec3(.03, .035, .06);
      // Scuffed grey towards the welt.
      diffuseColor.rgb = leather * (.82 + .18 * smoothstep(.02, .07, vRest.y));
      totalEmissiveRadiance = leather * .06;
    }`)
}
