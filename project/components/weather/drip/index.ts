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

// Beads of water strung under a wet lip, unevenly sized and spaced, between successive points of the edge.
export function wetLip(edge: T.Vector3Tuple[], bead: T.BufferGeometry, material: T.Material, random: () => number) {
  const at: T.Vector3[] = []
  for (let i = 1; i < edge.length; i++) {
    const a = new T.Vector3(...edge[i - 1]), b = new T.Vector3(...edge[i])
    for (let t = random() * .03; t < a.distanceTo(b); t += .022 + random() * .05) at.push(a.clone().lerp(b, t / a.distanceTo(b)))
  }
  const beads = new T.InstancedMesh(bead, material, at.length), pose = new T.Object3D()
  at.forEach((p, i) => {
    const size = .35 + random() ** 2 * .85
    pose.position.set(p.x, p.y - .006 - size * .008, p.z)
    pose.scale.set(size, size * (.8 + random() * .7), size)
    pose.updateMatrix()
    beads.setMatrixAt(i, pose.matrix)
  })
  beads.computeBoundingSphere()
  return beads
}

// The crown thrown up where a drop lands: a few beads on short arcs. Call with the seconds since impact.
export function splash(at: T.Vector3, bead: T.BufferGeometry, material: T.Material, random: () => number) {
  const beads = Array.from({ length: 9 }, (_, i) => {
    const mesh = new T.Mesh(bead, material)
    mesh.scale.setScalar(.32 + random() * .24)
    mesh.visible = false
    return { mesh, angle: i * .7 + random(), out: .12 + random() * .2, up: .45 + random() * .65 }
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
