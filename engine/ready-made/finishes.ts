import * as T from 'three'

// The kinds of material that a file can hold, and the shader that Three.js starts from for each.
export const finishes = {
  MeshStandardMaterial: { make: () => new T.MeshStandardMaterial(), shader: T.ShaderLib.physical },
  MeshPhysicalMaterial: { make: () => new T.MeshPhysicalMaterial(), shader: T.ShaderLib.physical },
  MeshLambertMaterial: { make: () => new T.MeshLambertMaterial(), shader: T.ShaderLib.lambert },
  MeshPhongMaterial: { make: () => new T.MeshPhongMaterial(), shader: T.ShaderLib.phong },
  MeshBasicMaterial: { make: () => new T.MeshBasicMaterial(), shader: T.ShaderLib.basic },
}
export type FinishName = keyof typeof finishes
// A finish class of the project's own has another constructor and stays with the code.
export function finishName(material: T.Material): FinishName | undefined {
  const name = material.type as FinishName
  return finishes[name] && material.constructor === finishes[name].make().constructor ? name : undefined
}
// Set by Three.js or by the code that made it, and not part of how it looks.
export const notLook = new Set(['uuid', 'name', 'version', '_listeners', 'userData', 'onBeforeCompile', 'customProgramCacheKey', 'type',
  'onBeforeRender', 'id', 'isMaterial'])
