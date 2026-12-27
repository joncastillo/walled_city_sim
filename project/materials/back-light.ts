import * as T from 'three'

// Light from the far side of a thin thing (cloth, a leaf): the same lamps, seen from behind. No second pass over
// them and no extra shadow look-up. The material hands over a uniform 'through', the share that comes through.
const lambert = 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );'

export const backLight = (kind: 'float' | 'vec3' = 'float') => `uniform ${kind} through;\n` +
  T.ShaderChunk.lights_physical_pars_fragment.replace(lambert, lambert +
    '\n\treflectedLight.directDiffuse += through * saturate( -dot( geometryNormal, directLight.direction ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );')
