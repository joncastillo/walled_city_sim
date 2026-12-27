import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random, type XYZ } from '../../../../engine/objects'

// A weathered bamboo scaffold pole from one end to the other, in metres: swollen nodes, a slight taper,
// hollow cut ends and optional twine lashings at the given fractions of its length.
const skins: T.Material[] = []

function skin(tone: number) {
  return skins[tone] ??= (() => {
    const r = random(311 + tone)
    const map = canvasMap(64, 512, c => {
      c.fillStyle = ['#9c8a54', '#86703f', '#8d8660'][tone]; c.fillRect(0, 0, 64, 512)
      for (let i = 0; i < 420; i++) { c.fillStyle = i % 3 ? 'rgba(48,34,14,.3)' : 'rgba(232,214,150,.25)'; c.fillRect(r() * 64, r() * 512, .7 + r() * 1.6, 8 + r() * 60) }
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,22,12,.45)'; c.beginPath(); c.ellipse(r() * 64, r() * 512, 1 + r() * 5, 2 + r() * 18, 0, 0, 7); c.fill() }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1, roughness: .5 })
  })()
}

export function bambooPole(o: T.Object3D, from: XYZ, to: XYZ, radius: number, { seed = 1, lash = [] as number[] } = {}) {
  const r = random(seed), a = new T.Vector3(...from), b = new T.Vector3(...to), length = a.distanceTo(b)
  const g = new T.Group()
  g.position.copy(a)
  g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  o.add(g)
  const profile: T.Vector2[] = [new T.Vector2(radius * .72, 0)]
  const at = (y: number, k: number) => profile.push(new T.Vector2(radius * k * (1.08 - .16 * y / length), y))
  at(0, 1)
  for (let y = .08 + r() * .2; y < length - .06; y += .22 + r() * .12) {
    at(y - .018, .96); at(y - .004, 1.14); at(y, 1.02); at(y + .004, 1.16); at(y + .02, .97)
  }
  at(length, 1)
  profile.push(new T.Vector2(radius * .68, length))
  g.add(new T.Mesh(new T.LatheGeometry(profile, 16), skin(seed % 3)))
  const pith = new T.MeshStandardMaterial({ color: '#2a2012', roughness: 1, side: T.DoubleSide })
  for (const [y, turn] of [[.004, Math.PI / 2], [length - .004, -Math.PI / 2]]) {
    const end = new T.Mesh(new T.CircleGeometry(radius * .7, 16).rotateX(turn), pith)
    end.position.y = y
    g.add(end)
  }
  const twine = new T.MeshStandardMaterial({ color: '#2f2a20', roughness: .9 })
  for (const t of lash) for (let i = 0; i < 6; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(radius * 1.12, radius * .13, 5, 18).rotateX(Math.PI / 2), twine)
    turn.position.y = t * length + (i - 2.5) * radius * .27
    turn.rotation.set((r() - .5) * .16, 0, (r() - .5) * .16)
    g.add(turn)
  }
  return g
}
