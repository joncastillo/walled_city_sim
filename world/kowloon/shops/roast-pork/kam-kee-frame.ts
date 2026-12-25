import * as T from 'three'
import { frameGilt, frameLacquer } from './kam-kee-finish'

// A mitred moulding round the board. Each profile point is [how far out from the painted face, how far from the
// board's middle plane]. A point written twice makes a crisp arris; the rest shade round.
type Profile = [number, number][]
// The front half of the lacquered section, from the gilt bead out to the rounded back arris.
const crown: Profile = [[.009, .044], [.009, .044], [.012, .0425], [.012, .0425], [.016, .0432], [.021, .047], [.027, .0505],
  [.032, .051], [.036, .0495], [.039, .046], [.041, .041]]
const mirror = (p: Profile) => p.map(([r, z]) => [r, -z] as [number, number]).reverse()
// The rebate the painted boards sit in: clear of their edges, the raised gold and the film of dirt.
const lip = -.004, seat = .0008, under = .0398
const body: Profile = [...crown, ...mirror(crown), [.009, -under], [.009, -under], [seat, -under], [seat, -under],
  [seat, under], [seat, under], [.009, under], [.009, under], [.009, .044]]
// The bead is only the surface that shows: its back beds on the lacquer's rebate, so neither draws that face.
const bead: Profile = [[seat, under], [lip, under], [lip, under], [lip, .0415], [lip + .0015, .045], [lip + .0045, .0475],
  [lip + .008, .0482], [lip + .0112, .0466], [.009, .044]]

// One rail of length 2 * half, running along x with the board's edge at y = out.
function rail(profile: Profile, half: number, out: number) {
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const lengths = [0]
  for (let i = 1; i < profile.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]))
  profile.forEach(([r, z], i) => {
    for (const end of [-1, 1]) {
      position.push(end * (half + r), out + r, z)
      uv.push(end * (half + r) / 1.3 + out * 3, lengths[i] / lengths[lengths.length - 1])
    }
    if (i) {
      const a = i * 2 - 2
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  })
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  made.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}

export function boardFrame(g: T.Group, x: number, y: number, z: number, w: number, h: number) {
  const lacquer = frameLacquer(), gilt = frameGilt()
  for (const [turn, half, out] of [[0, w / 2, h / 2], [Math.PI, w / 2, h / 2], [Math.PI / 2, h / 2, w / 2], [-Math.PI / 2, h / 2, w / 2]]) {
    for (const [profile, skin] of [[body, lacquer], [bead, gilt], [mirror(bead), gilt]] as const) {
      const part = new T.Mesh(rail(profile, half, out), skin)
      part.position.set(x, y, z)
      part.rotation.z = turn
      part.receiveShadow = true
      g.add(part)
    }
  }
}
