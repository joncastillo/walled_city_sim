import * as T from 'three'

// A falling drop in metres: round below, drawn to a neck above. About 16 mm across and 24 mm long.
export function dropGeometry(radius = .008) {
  const profile = [[0, -1], [.5, -.9], [.84, -.6], [1, -.15], [.9, .3], [.6, .75], [.3, 1.2], [.12, 1.65], [0, 2]]
  return new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * radius, y * radius)), 14)
}

// Water is seen by its rim and one glint. The middle stays clear, whatever colour the caller animates.
export function waterFilm(material: T.MeshBasicMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dropNormal, dropView;')
      .replace('#include <project_vertex>', '#include <project_vertex>\ndropNormal = normalize(normalMatrix * normal);\ndropView = -mvPosition.xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 dropNormal, dropView;')
      .replace('#include <opaque_fragment>', `
        vec3 dn = normalize(dropNormal), dv = normalize(dropView);
        float rim = pow(1.0 - abs(dot(dn, dv)), 1.6);
        float glint = pow(max(0.0, dot(reflect(-dv, dn), normalize(vec3(-.35, .75, .55)))), 24.0);
        outgoingLight = outgoingLight * (.55 + 1.3 * rim) + vec3(glint * .7);
        diffuseColor.a = min(1.0, diffuseColor.a * (.3 + 1.9 * rim) + glint);
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'water-film'
  return material
}

// The crown thrown up where a drop lands: a few beads on short arcs. Call with the seconds since impact.
export function splash(at: T.Vector3, bead: T.BufferGeometry, material: T.Material, random: () => number) {
  const beads = Array.from({ length: 6 }, (_, i) => {
    const mesh = new T.Mesh(bead, material)
    mesh.scale.setScalar(.22 + random() * .16)
    mesh.visible = false
    return { mesh, angle: i * 1.05 + random(), out: .09 + random() * .14, up: .35 + random() * .45 }
  })
  return {
    meshes: beads.map(b => b.mesh),
    update(age: number) {
      for (const b of beads) {
        const y = b.up * age - 4.905 * age * age
        b.mesh.visible = age > 0 && y > 0
        b.mesh.position.set(at.x + Math.cos(b.angle) * b.out * age, at.y + y, at.z + Math.sin(b.angle) * b.out * age)
      }
    },
  }
}
