import * as T from 'three'

// Local X is metres aft of the intake. Each strip twists from root to tip.
// Keep the existing blade count as an estimate, with clearance inside the duct.
function rotor() {
  const count = 38, pitch = 2 * Math.PI / count
  const blades = new T.PlaneGeometry(1, 1, 2, 4)
  const p = blades.attributes.position
  for (let row = 0; row <= 4; row++) {
    const span = row / 4, radius = .341 + .697 * span
    for (let col = 0; col <= 2; col++) {
      const chord = col / 2
      const a = span * span * .22 + pitch * chord * (.5 + .38 * span)
      const x = .81 + .07 * span + chord * (.31 - .13 * span) - (col === 1 ? .035 : 0)
      p.setXYZ(row * 3 + col, x, radius * Math.cos(a), radius * Math.sin(a))
    }
  }
  blades.computeVertexNormals()
  return Array.from({ length: count }, (_, i) => blades.clone().rotateX(i * pitch))
}

export function engineParts(cowl: T.Material, bare: T.Material, dark: T.Material) {
  const titanium = new T.MeshStandardMaterial({ color: '#586168', roughness: .48, metalness: .55, side: T.DoubleSide })
  const parts: [T.BufferGeometry, T.Material][] = []
  const shell = (material: T.Material, profile: number[][]) => {
    const rings = profile.map(([radius, aft]) => new T.Vector2(radius, aft))
    parts.push([new T.LatheGeometry(rings, 48).rotateZ(-Math.PI / 2), material])
  }

  // Follow one continuous section from the spinner, behind the fan and around the rolled lip.
  shell(titanium, [[0, .14], [.085, .18], [.21, .34], [.315, .61], [.34, .76], [.34, 1.22]])
  for (const blade of rotor()) parts.push([blade, titanium])
  shell(dark, [[.34, 1.22], [1.05, 1.22], [1.05, .72], [1.08, .31], [1.12, .15]])
  shell(bare, [[1.12, .15], [1.16, .065], [1.22, .012], [1.28, 0], [1.34, .045], [1.39, .16], [1.42, .45]])
  shell(cowl, [[1.42, .45], [1.45, 1.4], [1.3, 2.9], [1.08, 3.7]])

  // Separate rolled bypass and core nozzles. Turn both walls back into
  // the shadow of the duct so the wing cannot show through the exhaust.
  shell(bare, [[1.08, 3.7], [1.055, 3.735], [1.02, 3.72]])
  shell(dark, [[1.02, 3.72], [1.04, 3.42], [1.04, 3.15], [.76, 3.15]])
  shell(titanium, [[.76, 3.15], [.75, 3.7], [.71, 4.2], [.57, 4.94]])
  shell(bare, [[.57, 4.94], [.54, 5.09], [.505, 5.105], [.485, 5.08]])
  shell(dark, [[.485, 5.08], [.51, 4.56], [.31, 4.56], [.3, 4.93], [.253, 5.25], [.115, 5.69], [0, 5.9]])
  return parts
}
