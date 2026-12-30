import * as T from 'three'

// Cut in bind millimetres, with the cloth, placket and buttons on the
// same skeleton. The two sleeve folds can respond independently to a reach.
export function shirtPanel(skeleton: T.Skeleton, colour = '#629888') {
  const positions: number[] = [], colours: number[] = [], uv: number[] = []
  const skin: number[] = [], weights: number[] = [], indices: number[] = []
  const folds: number[][] = [[], [], []]
  const joint = (name: string) => skeleton.bones.findIndex(b => b.name === name)
  const torso = joint('torso'), hips = joint('hips')
  const elbows = [joint('elbowL'), joint('elbowR')]
  const arms = [joint('armL'), joint('armR')], legs = [joint('hipL'), joint('hipR')]
  const { smoothstep } = T.MathUtils
  const dye = new T.Color(colour), button = new T.Color('#e1d8b6')

  function point(p: T.Vector3, u: number, v: number, shade: number, arm = 0, motion = 0, pearl = false, elbow = 0) {
    const { x, y, z } = p, side = x < 0 ? 0 : 1
    const at = positions.length / 3
    positions.push(x * .001, y * .001, z * .001)
    const tone = pearl ? button : dye
    colours.push(tone.r * shade, tone.g * shade, tone.b * shade)
    uv.push(u / 92, v / 92)
    const chest = smoothstep(y, 822, 1105) * (1 - arm)
    const hem = (1 - smoothstep(y, 795, 884)) * (1 - smoothstep(z, -94, 121))
    const thigh = hem * (1 - arm) * (.43 + .25 * smoothstep(Math.abs(x), 36, 136))
    skin.push(torso, hips, arms[side], elbow ? elbows[side] : legs[side])
    // Subtract the arm share first. At the shoulder the entire remainder belongs to the chest.
    weights.push(chest, (1 - arm) - chest - thigh, arm - elbow, elbow + thigh)
    const waist = Math.exp(-(((y - 932) / 84) ** 2))
    const wave = waist * 2.7 * Math.sin(y * .061 + x * .009 + z * .014)
    folds[0].push(x * wave * .000006, waist * .0019, z * wave * .000008)
    for (const i of [0, 1]) {
      const d = i === side ? motion * .001 : 0
      folds[i + 1].push((i ? 1 : -1) * .53 * d, d, d * Math.sin(v * .019))
    }
    return at
  }
  const at = (i: number) => new T.Vector3().fromArray(positions, i * 3).multiplyScalar(1000)
  function join(a: number[], b: number[], reverse = false) {
    for (let j = 1; j < a.length; j++) {
      const x = a[j - 1], y = b[j - 1], z = b[j], w = a[j]
      if (reverse) indices.push(x, z, y, x, w, z)
      else indices.push(x, y, z, x, z, w)
    }
  }
  function finish() {
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    mesh.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    mesh.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
    mesh.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    mesh.morphTargetsRelative = true
    mesh.morphAttributes.position = folds.map(values => new T.Float32BufferAttribute(values, 3))
    return mesh
  }
  return { point, at, join, finish }
}

export type Panel = ReturnType<typeof shirtPanel>

// Plain cotton with fine cross threads, filtered down to a quiet colour
// at reading distance. Keep the tile on the cloth as it bends.
let woven: T.DataTexture | undefined
function thread() {
  if (woven) return woven
  const n = 256, pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = (y * n + x) * 4
    const warp = Math.cos(x * Math.PI + .44 * Math.sin(y * Math.PI / 2))
    const weft = Math.cos(y * Math.PI / 2 + .34 * Math.cos(x * Math.PI / 2))
    const v = 235 + 9 * warp + 7 * weft + 3 * Math.sin((x + y) * Math.PI / 16)
    pixels.set([v, v, v, 255], k)
  }
  const map = new T.DataTexture(pixels, n, n)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return woven = map
}

export function cotton(map = thread()) {
  return new T.MeshStandardMaterial({
    vertexColors: true, map, bumpMap: map, bumpScale: .058, side: T.DoubleSide, roughness: .86,
  })
}
