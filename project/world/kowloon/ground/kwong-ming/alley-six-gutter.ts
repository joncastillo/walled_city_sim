import * as T from 'three'

// The narrow drain in moma96. The paving falls away under the cable, so sample the
// grade along the run. The widths and the worn section of the lip are inferred.
export function alleyGutter(
  group: T.Group,
  rest: (x: number, z: number) => number,
  cement: T.MeshStandardMaterial,
  water: T.MeshStandardMaterial,
) {
  const rows = 156
  const banks: number[] = [], tones: number[] = [], uv: number[] = [], film: number[] = []
  const bankFaces: number[] = [], waterFaces: number[] = []

  // Each pair of successive sections shares an edge. Increasing x and decreasing z face up.
  function join(index: number[], start: number, stride: number, count: number) {
    for (let a = start; a < start + count - 1; a++) {
      const b = a + stride
      index.push(a, a + 1, b, a + 1, b + 1, b)
    }
  }

  for (let i = 0; i <= rows; i++) {
    const z = -8.15 - 4.29 * i / rows
    const bend = .026 * Math.exp(-(((z + 9.25) / .27) ** 2))
    const x = .56 + .022 * Math.sin(z * 2.7) + .012 * Math.sin(z * 7.1) + bend
    const grade = rest(x, z)
    const end = T.MathUtils.smoothstep(Math.min(i, rows - i), 0, 6)
    const clearance = T.MathUtils.smoothstep(Math.abs(z + 10.82), .05, .15)
    const wear = end * clearance
    const left = x - (.009 + end * (.014 + .003 * Math.sin(i * .47)))
    const right = x + .008 + end * (.015 + .004 * Math.sin(i * .33 + 2))
    const level = grade + .001 + end * .0015
    film.push(left, level, z, right, level, z)

    // Dark wet toes meet the film exactly. The brighter broken crown rolls off
    // into the paving. Keep the two banks separate so no face spans the water.
    function point(px: number, y: number, tone: number) {
      banks.push(px, y, z)
      tones.push(tone, tone, tone)
      uv.push(px * 2, z * 2)
    }
    const chip = Math.max(0, Math.sin(i * .73) + .55 * Math.cos(i * 2.4) - .8)
    const crest = level + wear * (.009 + .002 * Math.sin(i * .39) - .008 * chip)
    const heel = right + .042 + .005 * Math.cos(i * .61)
    point(left - .019, rest(left - .019, z) + .001, .6)
    point(left - .008, level + wear * .003, .85)
    point(left, level, .22)
    point(right, level, .19)
    point(right + .006, level + (crest - level) * .7, .55)
    point(right + .012 + chip * .006, crest, 1.18 - chip * .45)
    point(right + .024, level + (crest - level) * .84, .98)
    point(heel, rest(heel, z) + .001, .58)
    if (i) {
      join(bankFaces, (i - 1) * 8, 8, 3)
      join(bankFaces, (i - 1) * 8 + 3, 8, 5)
      join(waterFaces, (i - 1) * 2, 2, 2)
    }
  }

  function surface(points: number[], faces: number[]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    return geo
  }
  const bed = surface(banks, bankFaces)
  bed.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  bed.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  cement.vertexColors = true
  group.add(new T.Mesh(bed, cement), new T.Mesh(surface(film, waterFaces), water))
}
