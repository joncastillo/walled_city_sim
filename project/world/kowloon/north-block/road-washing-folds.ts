import * as T from 'three'
import { suspend } from '../../../../engine/cloth'

// Local Z runs along the pole. Both falls share the same curved top and move as one piece.
export function laundry(low: boolean) {
  const position: number[] = [], uv: number[] = [], tint: number[] = [], index: number[] = []
  const point = new T.Vector3()

  function hang(frame: T.Matrix4, at: number, wide: number, drop: number, kind: number,
    hue: T.Color, phase: number, gust: number, flip: boolean) {
    const flat = kind === 4 || kind === 7
    const cols = low ? 6 : Math.max(9, Math.ceil(wide / .07))
    const rows = 1 + (low ? 4 : Math.max(5, Math.ceil(drop / .12)))
    const arc = 6, radius = .023
    const base = position.length / 3
    for (let j = -rows; j <= arc + rows; j++) {
      const angle = Math.PI * T.MathUtils.clamp(j / arc, 0, 1)
      // The jaws end 32 mm below the axis. Keep a straight section through them.
      const row = Math.max(-j, j - arc, 0)
      const v = Math.max(0, row - 1) / (rows - 1)
      const back = j > arc / 2
      // One end of a towel or sheet hangs a little lower than the other.
      const length = back && flat ? drop * (.84 + .07 * Math.sin(phase)) : drop
      const down = row ? .04 + v * (length - .04) : 0
      for (let i = 0; i <= cols; i++) {
        const u = i / cols
        const ridge = Math.sin(15 * u + phase + .7 * v)
        const fold = .026 * ridge + .015 * Math.sin(7 * u - phase)
        const billow = v * (gust + fold + .032 * (u - .5) * Math.cos(phase))
        const spread = radius + v * (.012 + .009 * Math.cos(10 * u + phase))
        const hem = .014 * ridge + .009 * Math.sin(4 * u + phase)
        const sag = .018 * Math.sin(Math.PI * u) * Math.sin(v * Math.PI)
        point.set(billow - spread * Math.cos(angle), radius * Math.sin(angle) - down - v * hem - sag,
          at + wide * (u + .045 * (.5 - u) * Math.sin(v * Math.PI))).applyMatrix4(frame)
        position.push(point.x, point.y, point.z)
        // Sample inside the dyed edge all the way over the pole, including both vest straps.
        const s = flip ? 1 - u : u
        uv.push((kind % 4 + .012 + s * .976) / 4, 1 - (Math.floor(kind / 4) + .032 + down / length * .96) / 2)
        const shade = (.83 + .17 * Math.min(1, v * 4)) * (1 - .06 * v * (1 - ridge))
        tint.push(hue.r * shade, hue.g * shade, hue.b * shade)
        if (i && j > -rows) {
          const a = base + (j + rows) * (cols + 1) + i
          index.push(a - cols - 2, a, a - 1, a - cols - 2, a - cols - 1, a)
        }
      }
    }
  }

  function build(map: T.Texture) {
    const cloth = new T.BufferGeometry()
    cloth.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    cloth.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    cloth.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
    cloth.setIndex(index)
    cloth.computeVertexNormals()
    const hung = new T.Mesh(cloth, new T.MeshStandardMaterial({
      map, vertexColors: true, roughness: .95, side: T.DoubleSide, alphaTest: .45,
    }))
    hung.name = 'estate-washing'
    hung.castShadow = hung.receiveShadow = true
    if (!low && position.length) suspend(hung, 0, 0, .115, .004, 1.5)
    return hung
  }
  return { hang, build }
}
